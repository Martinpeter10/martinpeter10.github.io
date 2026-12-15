// "Your year in DailyJamm" - the top of the leaderboards page (v4.0.0).
//
// One RPC, get_year_review (migration 0018), signed in only. Lifetime is just
// the running total of daily games; everything else is the rolling last 12
// months, so the section is worth coming back to all year rather than once in
// December.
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

    var head = el('div', 'yr-head');
    head.appendChild(el('span', 'eyebrow', 'Last 12 months'));
    var h2 = el('h2', 'yr-title', 'Your year in DailyJamm');
    h2.id = 'yr-title-h';
    head.appendChild(h2);
    var life = d.lifetime || {};
    head.appendChild(el('p', 'yr-life', life.plays
      ? plural(life.plays, 'daily game', 'daily games') + ' played since ' +
        new Date(life.since + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) +
        ', across ' + plural(life.days, 'day', 'days')
      : 'Your year starts with your first game.'));
    root.appendChild(head);

    var t = d.totals || {};
    if (!t.plays) {
      root.appendChild(el('p', 'yr-empty', 'Nothing in the last 12 months yet. Finish one of our games, or follow a link to one of the daily games we love, and it counts here.'));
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
    tiles.appendChild(tile(n(s.current), 'Current streak', s.current ? 'keep it going today' : 'play today to start one'));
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
    var mfig = bars(months, 'Games played each month, last 12 months',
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
    if (d.first) side.appendChild(tile(nameOf(d.first.game), 'First game of the 12 months', niceDate(d.first.day)));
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

  function load() {
    if (!(window.DJAccount && DJAccount.isReady && DJAccount.isReady())) { root.hidden = true; return; }
    Promise.resolve().then(function () { return DJAccount.rpc('get_year_review'); })
      .then(function (res) {
        if (res && res.error) throw res.error;
        var d = res && res.data;
        if (!d || !d.signed_in) { root.hidden = true; return; }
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

  window.DJYear = { reload: load };
})();
