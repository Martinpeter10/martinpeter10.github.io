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

  // ── chip chart ───────────────────────────────────────────────────────
  // One line per casino game: chips won or lost this year, a running total
  // from 0 on Jan 1. Scores for those games ARE each day's net; the stack
  // itself is not recorded per day (it also moves with the daily bonus), so
  // the chart says "won or lost", never "balance".
  // Colours: validated with the dataviz validator on the dark panel
  // (#121214) - lightness band, chroma, CVD and contrast all pass. Text never
  // wears them; the swatch beside the name carries identity.
  var CHIP_COLOR = { blackjackdle: '#10998C', roulettedle: '#BF8A0E', holdle: '#E94A6E' };
  var CHIP_ORDER = ['#10998C', '#BF8A0E', '#E94A6E'];
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function signed(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString(); }
  function dayNum(iso) { return Math.round(Date.parse(iso + 'T12:00:00Z') / 864e5); }
  function isoOf(dn) { return new Date(dn * 864e5).toISOString().slice(0, 10); }
  function niceStep(span) {
    var raw = span / 4, mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    var f = raw / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  }

  function chipChart(chips, d) {
    var from = dayNum(d.from), to = dayNum(d.to);
    var endOfYear = dayNum(d.year + '-12-31');
    var span = Math.max(1, endOfYear - from);
    var series = chips.map(function (c, i) {
      var pts = c.points.map(function (p) { return { dn: dayNum(p.day), total: p.total, net: p.net }; });
      return { game: c.game, label: c.label || nameOf(c.game), color: CHIP_COLOR[c.game] || CHIP_ORDER[i % 3],
               pts: pts, final: pts.length ? pts[pts.length - 1].total : 0 };
    });
    function at(sr, dn) {   // running total on a given day (0 before the first play)
      var v = 0;
      for (var i = 0; i < sr.pts.length && sr.pts[i].dn <= dn; i++) v = sr.pts[i].total;
      return v;
    }
    var all = [0];
    series.forEach(function (sr) { sr.pts.forEach(function (p) { all.push(p.total); }); });
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    if (lo === hi) { hi += 100; lo -= 100; }
    var step = niceStep(hi - lo);
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    var X = function (dn) { return (dn - from) / span * 1000; };
    var Y = function (v) { return (hi - v) / (hi - lo) * 1000; };

    var fig = el('figure', 'yr-chart yr-chips');
    fig.appendChild(el('figcaption', 'yr-cap', 'Chips won or lost, running total'));
    var legend = el('div', 'yr-legend');
    series.forEach(function (sr) {
      var item = el('span', 'yr-leg');
      var sw = el('span', 'yr-sw'); sw.style.background = sr.color;
      item.appendChild(sw);
      item.appendChild(el('span', 'yr-leg-name', sr.label));
      item.appendChild(el('strong', 'yr-leg-v', signed(sr.final)));
      legend.appendChild(item);
    });
    fig.appendChild(legend);

    var plot = el('div', 'yr-line-plot');
    plot.setAttribute('aria-hidden', 'true');
    var svg = sv('svg', { viewBox: '0 0 1000 1000', preserveAspectRatio: 'none', class: 'yr-line-svg' });
    for (var v = lo; v <= hi + 1e-9; v += step) {
      svg.appendChild(sv('line', { x1: 0, x2: 1000, y1: Y(v), y2: Y(v), class: v === 0 ? 'yr-zero' : 'yr-grid' }));
      var yl = el('span', 'yr-ytick', signed(Math.round(v)));
      yl.style.top = (Y(v) / 10) + '%';
      plot.appendChild(yl);
    }
    series.forEach(function (sr) {
      if (!sr.pts.length) return;
      var dpath = 'M' + X(Math.max(from, sr.pts[0].dn - 1)) + ' ' + Y(0);
      var prev = 0;
      sr.pts.forEach(function (p) { dpath += ' H' + X(p.dn) + ' V' + Y(p.total); prev = p.total; });
      dpath += ' H' + X(to);
      // A ring in the panel colour under each line, so crossings stay legible.
      svg.appendChild(sv('path', { d: dpath, class: 'yr-line-ring' }));
      var path = sv('path', { d: dpath, class: 'yr-line' });
      path.style.stroke = sr.color;
      svg.appendChild(path);
    });
    plot.appendChild(svg);
    var months = el('div', 'yr-xticks');
    MONTH.forEach(function (m, i) {
      var t = el('span', 'yr-xtick', m);
      t.style.left = (X(dayNum(d.year + '-' + String(i + 1).padStart(2, '0') + '-01')) / 10) + '%';
      months.appendChild(t);
    });
    // Hover: a crosshair and every game's total on that day.
    var cross = el('div', 'yr-cross'); cross.hidden = true;
    var tip = el('div', 'yr-ltip'); tip.hidden = true;
    plot.appendChild(cross); plot.appendChild(tip);
    function show(e) {
      var r = plot.getBoundingClientRect();
      var f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      var dn = Math.min(to, Math.round(from + f * span));
      cross.hidden = false; tip.hidden = false;
      cross.style.left = (X(dn) / 10) + '%';
      tip.textContent = '';
      tip.appendChild(el('div', 'yr-ltip-d', niceDate(isoOf(dn))));
      series.forEach(function (sr) {
        var row = el('div', 'yr-ltip-r');
        var sw = el('span', 'yr-sw'); sw.style.background = sr.color;
        row.appendChild(sw);
        row.appendChild(el('span', null, sr.label));
        row.appendChild(el('strong', null, signed(at(sr, dn))));
        tip.appendChild(row);
      });
      // Open toward whichever side has room, so it never runs off a phone.
      var left = X(dn) / 10, px = r.width * left / 100;
      var flip = px + tip.offsetWidth + 10 > r.width;
      tip.style.left = flip ? 'auto' : 'calc(' + left + '% + 10px)';
      tip.style.right = flip ? 'calc(' + (100 - left) + '% + 10px)' : 'auto';
    }
    plot.addEventListener('pointermove', show);
    plot.addEventListener('pointerdown', show);
    plot.addEventListener('pointerleave', function () { cross.hidden = true; tip.hidden = true; });
    fig.appendChild(plot);
    fig.appendChild(months);

    // The same numbers as a table: each game's total at the end of each month.
    // A table refuses to shrink to the 1px of .sr-only and widened the phone
    // page by 150px, so it hides inside a div instead.
    var tableBox = el('div', 'sr-only');
    var table = el('table');
    tableBox.appendChild(table);
    table.appendChild(el('caption', null, 'Chips won or lost in ' + d.year + ', running total at the end of each month'));
    var hr = el('tr'); hr.appendChild(el('th', null, 'Month'));
    series.forEach(function (sr) { hr.appendChild(el('th', null, sr.label)); });
    table.appendChild(hr);
    for (var m = 0; m < 12; m++) {
      var last = dayNum(new Date(Date.UTC(d.year, m + 1, 0)).toISOString().slice(0, 10));
      if (last - 31 > to) break;
      var tr = el('tr'); tr.appendChild(el('th', null, MONTH_LONG[m]));
      series.forEach(function (sr) { tr.appendChild(el('td', null, signed(at(sr, Math.min(last, to))))); });
      table.appendChild(tr);
    }
    fig.appendChild(tableBox);
    return fig;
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
    // Playlist size against the average player who has one (the server leaves
    // avg out until enough players have a playlist to keep it anonymous).
    var pl = d.playlist;
    if (pl && (pl.mine || pl.avg !== null && pl.avg !== undefined)) {
      var note = null;
      if (pl.avg !== null && pl.avg !== undefined) {
        var diff = Math.round((pl.mine - Number(pl.avg)) * 10) / 10;
        note = 'average player: ' + pl.avg + (pl.mine ? ' \u00b7 ' + (diff > 0 ? diff + ' more than most'
          : diff < 0 ? Math.abs(diff) + ' fewer than most' : 'right on average') : '');
      }
      side.appendChild(tile(plural(pl.mine, 'game', 'games'), 'On your playlist', note));
    }
    facts.appendChild(side);
    pat.appendChild(facts);
    root.appendChild(pat);

    // ── chips ────────────────────────────────────────────────────────────
    var chips = (d.chips || []).filter(function (c) { return c.points && c.points.length; });
    if (chips.length) {
      var net = chips.reduce(function (a, c) { return a + c.points[c.points.length - 1].total; }, 0);
      var cs = section('At the tables', (net >= 0 ? 'Up ' : 'Down ') + Math.abs(net).toLocaleString() +
        ' chips across the casino games this year.');
      cs.appendChild(chipChart(chips, d));
      root.appendChild(cs);
    }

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
