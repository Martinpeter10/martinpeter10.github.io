// "Your <year> in DailyJamm" - a once-a-year review at the top of the
// leaderboards page (v4.0.0, first shown December 2027).
//
// It is SEASONAL, like a music app's year-end recap: shown Dec 1 - Jan 15 for
// that calendar year, and the rest of the year signed-in players see a
// one-line teaser instead. FIRST_YEAR is 2027 - production only has our games
// from Oct 17 2026 (accounts launched) and no other-site plays at all before
// v4, so 2026 would be a thin first impression.
//
// Preview: on DEV only (DJConfig.env === 'dev', which includes localhost),
// add ?yearreview to the leaderboards URL to see it now, or ?yearreview=2026
// for a given year. Nowhere else does the parameter do anything.
//
// One RPC, get_year_review(p_year) (migration 0018), signed in only. Lifetime
// is just the running total of daily games; everything else is that year.
//
// "Played" means: one of our games FINISHED (a scores row), or a game on
// another site marked played (followed from DailyJamm, or marked by hand).
//
// Everything is built with createElement/textContent. Names and categories
// come from the static catalog; the RPC only returns ids and numbers.
(function () {
  'use strict';

  var root = document.getElementById('lb-year');
  if (!root) return;

  var CAT = window.DJ_CATALOG || { originals: [], linked: [] };
  var INFO = {};
  CAT.originals.forEach(function (g) { INFO[g.id] = { name: g.name, genre: g.genre, ours: true }; });
  CAT.linked.forEach(function (g) { INFO[g.id] = { name: g.name, genre: g.genre, ours: false, site: g.site }; });

  var WEEKDAY = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];
  var WD_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  var MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
                    'September', 'October', 'November', 'December'];
  var TOP = 10;   // most-played rows before "Show all"
  var FIRST_YEAR = 2027;
  var OPEN = { month: 12, day: 1 }, CLOSE = { month: 1, day: 15 };   // Dec 1 - Jan 15

  /** Today's puzzle date (America/Chicago) as [y, m, d]. */
  function today() {
    var iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return iso.split('-').map(Number);
  }

  /** Which year's review is open today, or null between seasons. */
  function openYear(t) {
    if (t[1] === OPEN.month && t[2] >= OPEN.day) return t[0];
    if (t[1] === CLOSE.month && t[2] <= CLOSE.day) return t[0] - 1;
    return null;
  }

  /** The year the teaser promises next. */
  function nextYear(t) {
    var y = t[1] === 12 ? t[0] + 1 : t[0];
    return Math.max(FIRST_YEAR, y);
  }

  /** Dev-only preview: ?yearreview or ?yearreview=YYYY. null when not previewing. */
  function preview() {
    if (!(window.DJConfig && DJConfig.env === 'dev')) return null;
    var q = new URLSearchParams(location.search);
    if (!q.has('yearreview')) return null;
    var y = parseInt(q.get('yearreview'), 10);
    return { year: y >= 2026 && y <= 2100 ? y : null };
  }
  var showAll = false;
  var data = null;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function n(v) { return Number(v || 0).toLocaleString(); }
  function plural(v, one, many) { return n(v) + ' ' + (Number(v) === 1 ? one : many); }
  function nameOf(id) { return (INFO[id] && INFO[id].name) || id; }
  function niceDate(iso) {
    var d = new Date(iso + 'T12:00:00Z');
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }

  /** "Best result" in each game's own terms. */
  function best(h) {
    var b = h.best;
    if (b === null || b === undefined) return '-';
    switch (h.game) {
      case 'themedle':
      case 'spelldle':     return plural(b, 'guess', 'guesses');
      case 'chainlink':    return b + ' / 20';
      case 'blackjackdle':
      case 'roulettedle':
      case 'holdle':       return (b > 0 ? '+' : '') + n(b) + ' chips';
      case 'liarsdice':    return b === 3 ? 'Won the table' : 'Outlasted ' + b;
      case 'netzero':      return b === 0 ? 'Pure Net Zero' : b + ' from zero';
      case 'shutthebox':   return b === 0 ? 'Shut the box' : plural(b, 'tile left', 'tiles left');
      case 'yachtdle':     return n(b) + ' points';
      default:             return n(b);
    }
  }

  function tile(value, label, note) {
    var t = el('div', 'yr-tile');
    t.appendChild(el('div', 'yr-tile-v', value));
    t.appendChild(el('div', 'yr-tile-l', label));
    if (note) t.appendChild(el('div', 'yr-tile-n', note));
    return t;
  }

  /**
   * A single-series bar chart: flat brand bars, rounded at the data end, a
   * hover/focus tooltip per bar, and a visually hidden table for screen
   * readers. No legend - the heading names the one series.
   */
  function bars(items, caption, labelOf, longOf, cls) {
    var wrap = el('figure', 'yr-chart ' + (cls || ''));
    var max = Math.max.apply(null, items.map(function (x) { return x.plays; }).concat([1]));
    var plot = el('div', 'yr-bars');
    plot.setAttribute('aria-hidden', 'true');
    items.forEach(function (x) {
      var col = el('div', 'yr-col');
      var bar = el('div', 'yr-bar' + (x.plays ? '' : ' is-zero'));
      bar.style.height = (x.plays ? Math.max(4, Math.round(x.plays / max * 100)) : 0) + '%';
      col.appendChild(bar);
      col.appendChild(el('div', 'yr-col-l', labelOf(x)));
      var tip = el('div', 'yr-tip', longOf(x) + ': ' + plural(x.plays, 'game', 'games'));
      col.appendChild(tip);
      plot.appendChild(col);
    });
    wrap.appendChild(plot);
    var table = el('table', 'sr-only');
    table.appendChild(el('caption', null, caption));
    items.forEach(function (x) {
      var tr = el('tr');
      tr.appendChild(el('th', null, longOf(x)));
      tr.appendChild(el('td', null, String(x.plays)));
      table.appendChild(tr);
    });
    wrap.appendChild(table);
    return wrap;
  }

  function section(title, sub) {
    var s = el('div', 'yr-sec');
    var h = el('h3', 'yr-h', title);
    s.appendChild(h);
    if (sub) s.appendChild(el('p', 'yr-sub', sub));
    return s;
  }

  function render() {
    var d = data;
    root.textContent = '';

    var Y = d.year;
    var head = el('div', 'yr-head');
    head.appendChild(el('span', 'eyebrow', (previewing ? 'Preview \u00b7 ' : '') + 'Year in review'));
    var h2 = el('h2', 'yr-title', 'Your ' + Y + ' in DailyJamm');
    h2.id = 'yr-title-h';
    head.appendChild(h2);
    var life = d.lifetime || {};
    head.appendChild(el('p', 'yr-life', life.plays
      ? plural(life.plays, 'daily game', 'daily games') + ' played since ' +
        new Date(life.since + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) +
        ', across ' + plural(life.days, 'day', 'days')
      : 'Your year starts with your first game.'));
    if (d.current) head.appendChild(el('p', 'yr-sub', 'So far: January 1 to today. It keeps counting until the year is out.'));
    root.appendChild(head);

    var t = d.totals || {};
    if (!t.plays) {
      root.appendChild(el('p', 'yr-empty', 'Nothing in ' + Y + ' yet. Finish one of our games, or follow a link to one of the daily games we love, and it counts here.'));
      return;
    }

    // ── core totals + streaks ────────────────────────────────────────────
    var s = d.streaks || {};
    var tiles = el('div', 'yr-tiles');
    tiles.appendChild(tile(n(t.plays), 'Games played',
      n(t.ours) + ' of ours, ' + n(t.linked) + ' elsewhere'));
    tiles.appendChild(tile(n(t.days), 'Days played'));
    tiles.appendChild(tile(String(t.per_day), 'Games per day', 'on days you played'));
    tiles.appendChild(tile(n(s.longest), 'Longest streak', s.longest === 1 ? 'day in a row' : 'days in a row'));
    // Only a year still in progress has a current streak (null otherwise).
    if (s.current !== null && s.current !== undefined) {
      tiles.appendChild(tile(n(s.current), 'Current streak', s.current ? 'keep it going today' : 'play today to start one'));
    }
    tiles.appendChild(tile(n(s.full_mix_days), 'Full mix days', 'every one of our games'));
    root.appendChild(tiles);

    // ── most played ──────────────────────────────────────────────────────
    var games = d.games || [];
    var most = section('Most played', 'Our games and the daily games we love, together.');
    var ol = el('ol', 'yr-most');
    var max = games.length ? games[0].plays : 1;
    games.forEach(function (g, i) {
      var li = el('li', 'yr-most-row' + (!showAll && i >= TOP ? ' is-more' : ''));
      li.appendChild(el('span', 'yr-rank', String(i + 1)));
      if (window.DJFav && DJFav.art) li.appendChild(DJFav.art(g.game, 36));
      var mid = el('span', 'yr-most-mid');
      var name = el('span', 'yr-most-name', nameOf(g.game));
      mid.appendChild(name);
      var track = el('span', 'yr-track');
      track.setAttribute('aria-hidden', 'true');
      var fill = el('span', 'yr-fill');
      fill.style.width = Math.max(3, Math.round(g.plays / max * 100)) + '%';
      track.appendChild(fill);
      mid.appendChild(track);
      li.appendChild(mid);
      li.appendChild(el('span', 'yr-count', plural(g.plays, 'game', 'games')));
      ol.appendChild(li);
    });
    most.appendChild(ol);
    if (games.length > TOP) {
      var more = el('button', 'yr-more', showAll ? 'Show fewer' : 'Show all ' + games.length);
      more.type = 'button';
      more.addEventListener('click', function () { showAll = !showAll; render(); });
      most.appendChild(more);
    }
    root.appendChild(most);

    // ── patterns ─────────────────────────────────────────────────────────
    var pat = section('Patterns');
    var months = (d.months || []).map(function (m) {
      var parts = m.month.split('-');
      return { plays: m.plays, m: Number(parts[1]) - 1, y: parts[0] };
    });
    var mfig = bars(months, 'Games played each month, ' + Y,
      function (x) { return MONTH[x.m]; }, function (x) { return MONTH_LONG[x.m] + ' ' + x.y; }, 'yr-months');
    mfig.insertBefore(el('figcaption', 'yr-cap', 'Games each month'), mfig.firstChild);
    pat.appendChild(mfig);

    var wd = d.weekdays || [];
    var top = wd.reduce(function (a, b) { return b.plays > a.plays ? b : a; }, { plays: -1 });
    var genres = {};
    games.forEach(function (g) {
      var gen = INFO[g.game] && INFO[g.game].genre;
      if (gen) genres[gen] = (genres[gen] || 0) + g.plays;
    });
    var favGenre = Object.keys(genres).sort(function (a, b) { return genres[b] - genres[a]; })[0];

    var facts = el('div', 'yr-facts');
    var wfig = bars(wd.map(function (x) { return { plays: x.plays, dow: x.dow }; }), 'Games played by weekday',
      function (x) { return WD_SHORT[x.dow - 1]; }, function (x) { return WEEKDAY[x.dow - 1]; }, 'yr-week');
    wfig.insertBefore(el('figcaption', 'yr-cap', top.plays > 0 ? 'You play most on ' + WEEKDAY[top.dow - 1] : 'By weekday'), wfig.firstChild);
    facts.appendChild(wfig);
    var side = el('div', 'yr-fact-tiles');
    if (favGenre) side.appendChild(tile(favGenre, 'Favorite category', plural(genres[favGenre], 'game', 'games')));
    if (d.first) side.appendChild(tile(nameOf(d.first.game), 'First game of ' + Y, niceDate(d.first.day)));
    facts.appendChild(side);
    pat.appendChild(facts);
    root.appendChild(pat);

    // ── highlights ───────────────────────────────────────────────────────
    var hl = d.highlights || [];
    if (hl.length) {
      var hs = section('Highlights', 'Your best on each of our games.');
      var grid = el('div', 'yr-hl');
      hl.forEach(function (h) {
        var c = el('div', 'yr-hl-card');
        var top = el('div', 'yr-hl-top');
        if (window.DJFav && DJFav.art) top.appendChild(DJFav.art(h.game, 36));
        var nm = el('div', 'yr-hl-name');
        nm.appendChild(el('strong', null, h.label));
        nm.appendChild(el('span', null, plural(h.plays, 'game', 'games')));
        top.appendChild(nm);
        c.appendChild(top);
        var row1 = el('div', 'yr-hl-row');
        row1.appendChild(el('span', null, 'Best result'));
        row1.appendChild(el('strong', null, best(h)));
        c.appendChild(row1);
        var row2 = el('div', 'yr-hl-row');
        row2.appendChild(el('span', null, h.notable_label));
        row2.appendChild(el('strong', null, n(h.notable)));
        c.appendChild(row2);
        grid.appendChild(c);
      });
      hs.appendChild(grid);
      root.appendChild(hs);
    }
  }

  var previewing = false;

  function teaser(t) {
    var y = nextYear(t);
    root.textContent = '';
    root.className = 'yr yr-teaser';
    root.appendChild(el('p', 'yr-teaser-line',
      'Your ' + y + ' in DailyJamm arrives ' + (y > t[0] ? 'next December' : 'in December') + '. Keep playing!'));
    root.hidden = false;
  }

  function load() {
    if (!(window.DJAccount && DJAccount.isReady && DJAccount.isReady())) { root.hidden = true; return; }
    var t = today();
    var pv = preview();
    var year = pv ? (pv.year || null) : openYear(t);
    previewing = !!pv;
    // Between seasons (and every season before FIRST_YEAR), no RPC at all.
    if (!pv && (year === null || year < FIRST_YEAR)) { teaser(t); return; }
    root.className = 'yr';
    var args = year ? { p_year: year } : {};
    Promise.resolve().then(function () { return DJAccount.rpc('get_year_review', args); })
      .then(function (res) {
        if (res && res.error) throw res.error;
        var d = res && res.data;
        if (!d || !d.signed_in || d.error) { root.hidden = true; return; }
        data = d;
        root.hidden = false;
        render();
      })
      .catch(function (err) {
        // Missing function or offline: the rest of the page still works.
        if (window.console && console.warn) console.warn('[year review] unavailable', err);
        root.hidden = true;
      });
  }

  function boot() {
    if (window.DJAccount && DJAccount.whenResolved) DJAccount.whenResolved(load);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.DJYear = { reload: load, openYear: openYear, nextYear: nextYear };
})();
