// DailyJamm "today": where every game stands for the player right now, plus
// the account-synced favorites list. Loaded on every page after store.js.
//
// THREE STATES FOR OUR GAMES - 'none' | 'in_progress' | 'complete'
// Nothing new is recorded. Each game already saves its day to a daily key
// (and, signed in, to game_state via DJStore.saveDaily). This module READS
// those, and applies one rule per game to decide whether the player has
// actually acted. That rule matters: Themedle, Liar's Dice, Net Zero and Shut
// the Box save a fresh board the moment the page opens, so "something is
// saved" does not mean "started".
//
// The same rule runs on the local copy and on the server's copy, so signed in
// and signed out can never disagree about what a given board means. Signed in,
// the server's copy wins - it is the only one that knows about other devices.
//
// GAMES ON OTHER SITES - played or not
// We cannot see Wordle. A click-through marks it played; the player can clear
// the mark. Keyed by the player's LOCAL date because those sites reset at
// local midnight, not Chicago's. Synced to the account when signed in.
//
// FAVORITES
// favorites.js still owns the list and its UI. This module only moves it to
// and from the account: seeded UP on first sign-in, server wins afterwards -
// the same contract as each game's lifetime stats.
//
// Everything here degrades to localStorage. No account, no network, a missing
// RPC: the page still paints from local data, and nothing a game does waits
// on this file.
window.DJToday = (function () {
  'use strict';

  var LINKED_KEY = 'dj_linked_played';   // { day: 'YYYY-MM-DD' (local), ids: [] }
  var FAV_KEY = 'dj_favorites';          // owned by favorites.js
  var FETCH_TIMEOUT = 6000;
  var REFRESH_AFTER = 20000;             // refetch on tab return, at most this often

  // Release order - the order Disc 1 lists them and "Up next" walks them.
  var ORIGINALS = ['themedle', 'chainlink', 'blackjackdle', 'spelldle', 'roulettedle',
                   'holdle', 'liarsdice', 'netzero', 'shutthebox', 'yachtdle'];

  // Daily keys come from store.js so there is one map, not two. This is only
  // the fallback for a page that somehow loaded without it.
  var DAILY_FALLBACK = {
    themedle: 'themedleDailyState', chainlink: 'cl_today', spelldle: 'spd_today',
    blackjackdle: 'bj_today', roulettedle: 'rl_today', holdle: 'hd_today',
    liarsdice: 'bf_today', netzero: 'sb_today', shutthebox: 'stb_today', yachtdle: 'yc_today'
  };

  function len(a) { return Array.isArray(a) ? a.length : 0; }
  function chips(d) { return len(d.results) > 0 || !!d.live; }

  // Per game: which field carries the date, when the day is finished, and when
  // the player has actually done something. Read straight off each game's own
  // saveToday() - if a game's saved shape changes, this table changes with it.
  var RULES = {
    themedle:     { date: 'date',      done: function (d) { return !!d.completed; },
                    started: function (d) { return len(d.guesses) > 0 || d.currentGuess > 1; } },
    chainlink:    { date: 'todayDate', done: function (d) { return !!d.gameOver; },
                    started: function (d) { return d.currentStep > 0 || len(d.results) > 0 ||
                                                   (!!d.clueState && d.clueState !== 'hidden'); } },
    spelldle:     { date: 'todayDate', done: function (d) { return !!d.gameOver; },
                    started: function (d) { return len(d.guesses) > 0; } },
    blackjackdle: { date: 'date', done: function (d) { return !!d.done; }, started: chips },
    roulettedle:  { date: 'date', done: function (d) { return !!d.done; }, started: chips },
    holdle:       { date: 'date', done: function (d) { return !!d.done; }, started: chips },
    liarsdice:    { date: 'date',      done: function (d) { return d.phase === 'done'; },
                    started: function (d) { return d.turnCount > 0 || !!d.curBid || d.round > 1; } },
    netzero:      { date: 'date',      done: function (d) { return d.phase === 'done'; },
                    started: function (d) { return d.turnCount > 0 || d.round > 1; } },
    shutthebox:   { date: 'date',      done: function (d) { return d.phase === 'done'; },
                    started: function (d) { return d.rollIndex > 0 || !!d.curRoll; } },
    yachtdle:     { date: 'date',      done: function (d) { return !!d.done; },
                    started: function (d) { return d.turn > 1 || !!d.rolledThisTurn; } }
  };

  // ── small helpers ──────────────────────────────────────────────────────

  function log(msg, extra) {
    if (window.console && console.warn) console.warn('[DJToday] ' + msg, extra || '');
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function parse(raw) { try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }

  /** The puzzle day: America/Chicago, the same calendar every game seeds from. */
  function puzzleDay() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  }

  /** The player's own calendar date - what other sites' daily games reset on. */
  function localDay() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
           String(d.getDate()).padStart(2, '0');
  }

  /**
   * When the next puzzle drops, as a Date. Chicago midnight, found from how
   * far into its day Chicago is right now - which is DST-correct for every day
   * except the two a year where Chicago's day is 23 or 25 hours long, where it
   * can be an hour off for the one night. The countdowns on the game pages
   * make the same assumption.
   */
  function nextReset() {
    var parts = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    var h = Number(parts.hour) % 24, m = Number(parts.minute), s = Number(parts.second);
    var msLeft = ((24 * 60 * 60) - (h * 3600 + m * 60 + s)) * 1000;
    var at = new Date(Date.now() + msLeft);
    at.setSeconds(0, 0);
    return at;
  }

  /** "10:00 PM" in the player's own timezone and format. */
  function resetTimeLabel() {
    return nextReset().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function dailyKey(id) {
    var k = window.DJStore && DJStore.keysFor && DJStore.keysFor(id);
    return (k && k.daily) || DAILY_FALLBACK[id] || null;
  }

  function judge(id, blob, complete) {
    var rule = RULES[id];
    if (!rule) return 'none';
    if (complete) return 'complete';
    if (!blob || typeof blob !== 'object') return 'none';
    try {
      if (rule.done(blob)) return 'complete';
      return rule.started(blob) ? 'in_progress' : 'none';
    } catch (e) { return 'none'; }
  }

  // ── state ──────────────────────────────────────────────────────────────

  var server = null;        // last get_home_state payload, when signed in
  var mode = 'pending';     // 'pending' | 'local' | 'server'
  var lastFetch = 0;
  var listeners = [];
  var settledFns = [];
  var favDirty = false;     // favorites edited before the server answered
  var favTimer = null;

  function emit() {
    listeners.forEach(function (fn) { try { fn(); } catch (e) { log('listener threw', e); } });
  }

  function settle() {
    var fns = settledFns; settledFns = [];
    fns.forEach(function (fn) { try { fn(); } catch (e) { log('ready callback threw', e); } });
    emit();
  }

  /**
   * DJAccount.rpc hands back supabase-js's query builder, which is thenable
   * but has no .catch - so a bare `.rpc(...).catch(...)` throws on the spot.
   * Every call goes through here and gets a real Promise.
   */
  function call(fn, args) {
    return Promise.resolve().then(function () {
      if (!window.DJAccount || !DJAccount.rpc) throw new Error('no account client');
      return DJAccount.rpc(fn, args);
    }).then(function (res) {
      if (res && res.error) throw res.error;
      return res ? res.data : null;
    });
  }

  function signedIn() {
    return !!(window.DJAccount && DJAccount.signedIn && DJAccount.signedIn());
  }

  // ── our games ──────────────────────────────────────────────────────────

  function localStatus(id) {
    var rule = RULES[id];
    var key = dailyKey(id);
    if (!rule || !key) return 'none';
    var d = parse(lsGet(key));
    if (!d || d[rule.date] !== puzzleDay()) return 'none';
    return judge(id, d, false);
  }

  /** 'none' | 'in_progress' | 'complete' for one of our games. */
  function status(id) {
    if (mode === 'server' && server && server.day === puzzleDay()) {
      var g = server.games && server.games[id];
      return g ? judge(id, g.state, !!g.complete) : 'none';
    }
    return localStatus(id);
  }

  // ── games on other sites ───────────────────────────────────────────────

  function readLinked() {
    var o = parse(lsGet(LINKED_KEY));
    if (!o || o.day !== localDay() || !Array.isArray(o.ids)) return [];
    return o.ids.filter(function (x) { return typeof x === 'string'; });
  }

  function writeLinked(ids) {
    lsSet(LINKED_KEY, JSON.stringify({ day: localDay(), ids: ids }));
  }

  function isLinkedPlayed(id) { return readLinked().indexOf(id) !== -1; }

  /** Mark (true) or clear (false) a game on another site for today. */
  function setLinkedPlayed(id, played) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(id))) return;
    var ids = readLinked().filter(function (x) { return x !== id; });
    if (played) ids.push(id);
    writeLinked(ids);
    if (mode === 'server') {
      call('set_linked_mark', { p_game: id, p_day: localDay(), p_played: !!played })
        .then(function (d) { if (d && d.saved === false) log('set_linked_mark refused', d); })
        .catch(function (err) { log('set_linked_mark failed', err); });
    }
    emit();
  }

  // ── favorites sync ─────────────────────────────────────────────────────

  function localFavorites() {
    var v = parse(lsGet(FAV_KEY));
    return Array.isArray(v) ? v : [];
  }

  function pushFavorites(list, merge) {
    call('save_favorites', { p_favorites: list, p_merge: !!merge })
      .then(function (d) {
        if (d && d.saved === false && d.reason !== 'already_seeded') log('save_favorites refused', d);
      })
      .catch(function (err) { log('save_favorites failed', err); });
  }

  /** favorites.js calls this after every change it writes. */
  function favoritesChanged(list) {
    if (mode === 'pending') { favDirty = true; return; }
    if (mode !== 'server') return;
    clearTimeout(favTimer);
    favTimer = setTimeout(function () { pushFavorites(list, false); }, 500);
  }

  // ── server ─────────────────────────────────────────────────────────────

  function adopt(d, firstLoad) {
    server = d;
    mode = 'server';

    // Before anything of the account's lands, copy this browser's own state
    // for every game aside, so signing out gives it back (see store.js).
    if (window.DJStore && DJStore.snapshotAllGames) DJStore.snapshotAllGames();

    // Linked marks: the server's list is today's truth. On the first adoption
    // in this browser, anything marked here while signed out goes UP first, so
    // a Wordle clicked before signing in is not silently forgotten. After that
    // the server wins outright - otherwise a mark cleared on the phone would be
    // re-added by the laptop's stale cache.
    var serverIds = Array.isArray(d.linked) ? d.linked.slice() : [];
    var firstLinked = window.DJStore && DJStore.snapshotExtra ? DJStore.snapshotExtra(LINKED_KEY) : false;
    if (firstLinked) {
      readLinked().forEach(function (id) {
        if (serverIds.indexOf(id) === -1) {
          serverIds.push(id);
          call('set_linked_mark', { p_game: id, p_day: localDay(), p_played: true })
            .catch(function (err) { log('seeding a linked mark failed', err); });
        }
      });
    }
    writeLinked(serverIds);

    // Favorites: seed up when the account has none; otherwise the account's
    // list replaces this browser's (which store.js keeps for sign-out). If the
    // player edited favorites while we were waiting, their edit wins and goes up.
    //
    // Snapshot FIRST, on every path. Even when the account starts empty and
    // this browser's list is the seed, everything edited from here on is the
    // account's - and sign-out has to hand back the list as it was before.
    if (window.DJStore && DJStore.snapshotExtra) DJStore.snapshotExtra(FAV_KEY);
    if (d.favorites === null || d.favorites === undefined) {
      var mine = localFavorites();
      if (mine.length) pushFavorites(mine, true);
    } else if (favDirty && firstLoad) {
      pushFavorites(localFavorites(), false);
    } else if (Array.isArray(d.favorites)) {
      var next = JSON.stringify(d.favorites);
      if (next !== lsGet(FAV_KEY)) {
        lsSet(FAV_KEY, next);
        if (window.DJFav && DJFav.refresh) DJFav.refresh();
        emit();
      }
    }
    favDirty = false;
  }

  function fetchHome(firstLoad, done) {
    lastFetch = Date.now();
    var finished = false;
    function finish() { if (finished) return; finished = true; if (done) done(); }
    var bail = setTimeout(function () {
      if (mode === 'pending') { mode = 'local'; log('get_home_state timed out; showing local state'); }
      finish();
    }, FETCH_TIMEOUT);

    call('get_home_state', { p_local_day: localDay() }).then(function (d) {
      clearTimeout(bail);
      if (d && d.signed_in) adopt(d, firstLoad);
      else if (mode === 'pending') mode = 'local';
      finish();
      if (!firstLoad) emit();
    }).catch(function (err) {
      clearTimeout(bail);
      // Missing function (an environment without 0016), offline, or refused:
      // local data is still right for this browser, so paint from it.
      log('get_home_state failed; showing local state', err);
      if (mode === 'pending') mode = 'local';
      finish();
    });
  }

  function boot() {
    if (!window.DJAccount || !DJAccount.whenResolved) { mode = 'local'; settle(); return; }
    // Backstop, same reasoning as DJStore's gate: whatever happens below, the
    // page must not sit waiting on us.
    var backstop = setTimeout(function () {
      if (mode === 'pending') { mode = 'local'; settle(); }
    }, FETCH_TIMEOUT + 2000);

    DJAccount.whenResolved(function () {
      if (!signedIn()) { clearTimeout(backstop); mode = 'local'; settle(); return; }
      fetchHome(true, function () { clearTimeout(backstop); settle(); });
    });
  }

  // Back to the tab after playing elsewhere (another site, another device):
  // re-read local, and refetch if signed in. Also catches midnight.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (mode === 'server' && signedIn() && Date.now() - lastFetch > REFRESH_AFTER) {
      fetchHome(false);
    }
    emit();
  });

  // Another tab finished a game, toggled a mark or edited favorites.
  window.addEventListener('storage', function (e) {
    if (!e.key) { emit(); return; }
    if (e.key === LINKED_KEY || e.key === FAV_KEY ||
        ORIGINALS.some(function (id) { return dailyKey(id) === e.key; })) {
      emit();
    }
  });

  // Any link to a game on another site, anywhere on any page (home rows, the
  // sidebar, favorites), carries data-linked="<id>". Using it marks that game
  // played for today. Plain clicks, cmd/ctrl-clicks and middle-clicks all
  // count; the browser still opens the link as usual.
  function onLinkedUse(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var a = e.target.closest && e.target.closest('a[data-linked]');
    if (!a) return;
    var id = a.getAttribute('data-linked');
    if (!isLinkedPlayed(id)) setLinkedPlayed(id, true);
  }
  document.addEventListener('click', onLinkedUse);
  document.addEventListener('auxclick', onLinkedUse);

  // Show today's status beside each of our games in the drawer / sidebar.
  // Games on other sites get the same Played note once marked, in the
  // playlist and in Daily games we love alike.
  function paintDrawer() {
    document.querySelectorAll('#drawer a[data-game]').forEach(function (a) {
      var s = status(a.getAttribute('data-game'));
      if (s === 'none') a.removeAttribute('data-status');
      else a.setAttribute('data-status', s);
    });
    document.querySelectorAll('#drawer a[data-linked]').forEach(function (a) {
      if (isLinkedPlayed(a.getAttribute('data-linked'))) a.setAttribute('data-status', 'complete');
      else a.removeAttribute('data-status');
    });
  }
  listeners.push(paintDrawer);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { paintDrawer(); boot(); });
  else { paintDrawer(); boot(); }

  return {
    ORIGINALS: ORIGINALS.slice(),
    status: status,
    paintDrawer: paintDrawer,
    isLinkedPlayed: isLinkedPlayed,
    setLinkedPlayed: setLinkedPlayed,
    favoritesChanged: favoritesChanged,
    puzzleDay: puzzleDay,
    localDay: localDay,
    nextReset: nextReset,
    resetTimeLabel: resetTimeLabel,
    /** 'pending' until we know whether the server is the source. */
    mode: function () { return mode; },
    /** Run fn once the source is settled (immediately if it already is). */
    ready: function (fn) { if (mode !== 'pending') setTimeout(fn, 0); else settledFns.push(fn); },
    /** fn() on any change that could alter what status() or favorites return. */
    onChange: function (fn) { listeners.push(fn); },
    /** Console helper. */
    debug: function () {
      var o = {};
      ORIGINALS.forEach(function (id) { o[id] = { shown: status(id), local: localStatus(id) }; });
      return { mode: mode, puzzleDay: puzzleDay(), localDay: localDay(),
               resetAt: resetTimeLabel(), games: o, linked: readLinked(), server: server };
    }
  };
})();
