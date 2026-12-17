// DailyJamm home page (v4.0.0 Mixtape): today's mix.
//
// Disc 1  - our ten games in release order, each with today's status
//           (not played / in progress / played) from DJToday, which reads
//           what the games themselves saved. Nothing here records anything.
// Disc 3  - the daily games we love. Following a link marks it played
//           (today.js does that for every data-linked link); the Played
//           tag clears it.
// Up next - the first of our games not finished today.
// Disc 2  - the player's favorites, in their order, when they have any.
//
// Everything is built with createElement/textContent from the static catalog
// and the favorites list (whose user text never reaches innerHTML).
(function () {
  'use strict';

  var CAT = window.DJ_CATALOG;
  if (!CAT || !document.getElementById('side-a')) return;
  var ORIG = CAT.originals, LINKED = CAT.linked;

  // The played mark: a check, in the row's green (currentColor).
  var DONE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
  var CHECK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  var OUT = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  var HALF = '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function svg(parent, markup) { parent.insertAdjacentHTML('beforeend', markup); }   // static icons only

  function status(id) {
    return window.DJToday ? DJToday.status(id) : 'none';
  }
  function linkedPlayed(id) {
    return window.DJToday ? DJToday.isLinkedPlayed(id) : false;
  }
  function pad(n) { return String(n).padStart(2, '0'); }

  function cover(g, size) {
    if (window.DJFav && DJFav.art) return DJFav.art(g.id, size);
    var s = el('span', 'dj-cover dj-s-' + size);
    var img = document.createElement('img');
    img.src = '/assets/img/covers/' + g.id + '.svg'; img.alt = ''; img.width = size; img.height = size;
    s.appendChild(img);
    return s;
  }

  function heart(g) {
    if (window.DJFav && DJFav.heartButton) return DJFav.heartButton(g.id, g.name);
    return el('span', 'dj-heart-placeholder');
  }

  // ── hero ───────────────────────────────────────────────────────────────

  function weekday() {
    // The PUZZLE day (Chicago), so the heading always names the day whose
    // puzzles are on the page - even late in the evening on the West Coast.
    var day = window.DJToday ? DJToday.puzzleDay() : null;
    var d = day ? new Date(day + 'T12:00:00Z') : new Date();
    return d.toLocaleDateString('en-US', { weekday: 'long', timeZone: day ? 'UTC' : undefined });
  }

  // Each weekday has its own cassette colours (cover, pattern, dots, label
  // stripe). The colours live in styles.css under #mix-cover[data-wd]; this
  // and the first-paint script tools/build.py writes only set the weekday.
  function weekdayIndex() {
    var day = window.DJToday ? DJToday.puzzleDay() : null;
    return day ? new Date(day + 'T12:00:00Z').getUTCDay() : new Date().getDay();
  }

  function resetPhrase() {
    if (!window.DJToday) return 'midnight CT';
    var t = DJToday.resetTimeLabel();
    // Same clock as Chicago: just say midnight.
    return /^12:00\s?(AM|am)$/.test(t) ? 'midnight' : t + ' your time';
  }

  function renderHero(playedOrig, playedLinked) {
    var wd = weekday();
    document.getElementById('mix-title').textContent = wd + ' Jamm';
    document.title = wd + ' Jamm | DailyJamm';
    var cover = document.getElementById('mix-cover');
    if (cover) cover.setAttribute('data-wd', String(weekdayIndex()));
    var cas = document.getElementById('mix-cassette');
    if (cas) {
      cas.textContent = wd.toUpperCase() + ' JAMM';
      // WEDNESDAY JAMM is two letters wider than the label; squeeze, do not overflow.
      // Natural width at 14px; squeeze only a day that genuinely does not
      // fit the label (WEDNESDAY). Forcing every day to one width stretched
      // the short ones.
      cas.setAttribute('font-size', '14');
      cas.removeAttribute('textLength');
      cas.removeAttribute('lengthAdjust');
      if (cas.getComputedTextLength && cas.getComputedTextLength() > 124) {
        cas.setAttribute('textLength', '124');
        cas.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    }
    var reset = resetPhrase();
    document.getElementById('mix-reset').textContent = 'New puzzles at ' + reset;
    document.getElementById('side-a-note').textContent =
      'Made by us · new puzzles at ' + reset;
  }

  // ── Disc 1 ─────────────────────────────────────────────────────────────

  var LABEL = { complete: 'Played', in_progress: 'In progress', next: 'Up next', none: 'Not played yet' };
  // "Not played yet" is long for what it says; it is shown as an empty dotted
  // circle, the words kept for screen readers. Same markup tools/build.py
  // writes for the first paint.
  var EMPTY = '<svg class="st-empty" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.6 3.6" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/></svg>';
  // Appends a status to a node: the dotted circle for 'none', else the word.
  // sep is what goes before it (' · ' in a meta line).
  function putStatus(node, key, sep) {
    if (key === 'none') {
      node.appendChild(document.createTextNode(sep ? ' ' : ''));
      svg(node, EMPTY);
      node.appendChild(el('span', 'sr-only', LABEL.none));
    } else {
      node.appendChild(document.createTextNode((sep || '') + LABEL[key]));
    }
    return node;
  }

  function originalRow(g, i, nextIdx) {
    var s = status(g.id);
    var isNext = i === nextIdx;
    var key = s === 'complete' ? 'complete' : s === 'in_progress' ? 'in_progress' : isNext ? 'next' : 'none';
    var li = el('li', 'row' + (s === 'complete' ? ' is-played' : '') + (s === 'in_progress' ? ' is-progress' : '') +
                       (isNext ? ' is-next' : ''));
    li.setAttribute('data-game', g.id);
    var a = el('a', 'row-link');
    a.href = g.href;
    a.appendChild(el('span', 'row-num', pad(i + 1)));

    var cell = el('span', 'game-cell');
    cell.appendChild(cover(g, 60));
    var txt = el('span', 'row-text');
    var title = el('span', 'row-title');
    if (s === 'complete') svg(title, DONE);
    title.appendChild(document.createTextNode(g.name));
    if (g.isNew) title.appendChild(el('span', 'badge-new', 'NEW'));
    txt.appendChild(title);
    txt.appendChild(putStatus(el('span', 'row-meta', g.genre), key, ' · '));
    txt.appendChild(el('span', 'row-desc', g.desc));
    cell.appendChild(txt);
    a.appendChild(cell);

    a.appendChild(el('span', 'row-genre-col', g.genre));
    var st = el('span', 'row-status-col');
    if (s === 'complete') svg(st, DONE);
    if (s === 'in_progress') svg(st, HALF);
    putStatus(st, key);
    a.appendChild(st);
    a.setAttribute('aria-label', g.name + ', ' + g.genre + ', ' + LABEL[key]);

    li.appendChild(a);
    li.appendChild(heart(g));
    return li;
  }

  // ── Disc 3 ─────────────────────────────────────────────────────────────

  function linkedRow(g, i) {
    var played = linkedPlayed(g.id);
    var li = el('li', 'row' + (played ? ' is-played' : ''));
    var a = el('a', 'row-link');
    a.href = g.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('data-linked', g.id);
    a.appendChild(cover(g, 48));
    var txt = el('span', 'row-text');
    var title = el('span', 'row-title', g.name);
    title.appendChild(el('span', 'sr-only', ' (opens ' + g.site + ' in a new tab)'));
    txt.appendChild(title);
    var meta = el('span', 'row-meta', g.genre + ' · ' + g.site + ' ');
    svg(meta, OUT);
    txt.appendChild(meta);
    // Shown on Disc 3 only (CSS); a favorite needs no introduction.
    if (g.desc) txt.appendChild(el('span', 'row-desc', g.desc));
    a.appendChild(txt);
    li.appendChild(a);

    if (played) {
      var tag = el('button', 'played-tag');
      tag.type = 'button';
      svg(tag, CHECK);
      tag.appendChild(document.createTextNode(' Played'));
      tag.setAttribute('aria-pressed', 'true');
      tag.setAttribute('aria-label', g.name + ' is marked played today. Mark as not played');
      tag.title = 'Mark as not played';
      tag.addEventListener('click', function () { DJToday.setLinkedPlayed(g.id, false); });
      li.appendChild(tag);
    }
    li.appendChild(heart(g));
    return li;
  }

  // ── Disc 2: your favorites (only when there are any) ─────────────────
  //
  // Same row shapes as the other discs, so a favorite reads the same here as
  // where it came from: our games show today's status, games on other sites
  // keep their Played mark, custom links show their site. The order is the
  // player's own, and it can be changed right here: the drag handles reorder
  // the same list as the ones in the menu, so the two always match.

  var BYID = {};
  ORIG.forEach(function (g) { BYID[g.id] = { g: g, ours: true }; });
  LINKED.forEach(function (g) { BYID[g.id] = { g: g, ours: false }; });

  function favRow(x) {
    var hit = !x.custom && BYID[x.id];
    if (hit && hit.ours) {
      var s = status(x.id);
      var key = s === 'complete' ? 'complete' : s === 'in_progress' ? 'in_progress' : 'none';
      var li = el('li', 'row' + (s === 'complete' ? ' is-played' : '') + (s === 'in_progress' ? ' is-progress' : ''));
      var a = el('a', 'row-link');
      a.href = hit.g.href;
      a.appendChild(cover(hit.g, 48));
      var txt = el('span', 'row-text');
      var title = el('span', 'row-title');
      if (s === 'complete') svg(title, DONE);
      title.appendChild(document.createTextNode(hit.g.name));
      txt.appendChild(title);
      txt.appendChild(putStatus(el('span', 'row-meta', 'DailyJamm original'), key, ' · '));
      a.appendChild(txt);
      li.appendChild(a);
      li.appendChild(heart(hit.g));
      return li;
    }
    if (hit) {
      // Another site's game, drawn exactly like ours above: played turns the
      // title green with the same mark, and the status sits in the meta line
      // ("nytimes.com · Played"). No Played tag here - beside a grip, a title
      // and a remove button it squeezed the title onto two lines. The tag that
      // clears a mark is on the same game's Disc 3 row, just below.
      var g = hit.g, played = linkedPlayed(g.id);
      var li3 = el('li', 'row' + (played ? ' is-played' : ''));
      var a3 = el('a', 'row-link');
      a3.href = g.url;
      a3.target = '_blank';
      a3.rel = 'noopener noreferrer';
      a3.setAttribute('data-linked', g.id);
      a3.appendChild(cover(g, 48));
      var t3 = el('span', 'row-text');
      var ti3 = el('span', 'row-title');
      if (played) svg(ti3, DONE);
      ti3.appendChild(document.createTextNode(g.name));
      ti3.appendChild(el('span', 'sr-only', ' (opens ' + g.site + ' in a new tab)'));
      t3.appendChild(ti3);
      var m3 = el('span', 'row-meta', g.site + ' ');
      svg(m3, OUT);
      putStatus(m3, played ? 'complete' : 'none', ' · ');
      t3.appendChild(m3);
      a3.appendChild(t3);
      li3.appendChild(a3);
      li3.appendChild(heart(g));   // removed below like every favorite's heart
      return li3;
    }
    // A link the player added themselves.
    var li2 = el('li', 'row');
    var a2 = el('a', 'row-link');
    DJFav.linkTo(a2, x);
    a2.appendChild(DJFav.art(x, 48));
    var t2 = el('span', 'row-text');
    var tt = el('span', 'row-title', x.title);
    tt.appendChild(el('span', 'sr-only', ' (opens in a new tab)'));
    t2.appendChild(tt);
    var m2 = el('span', 'row-meta', 'Your link · ' + x.tag + ' ');
    svg(m2, OUT);
    t2.appendChild(m2);
    a2.appendChild(t2);
    li2.appendChild(a2);
    return li2;
  }

  function renderFavDisc() {
    var sec = document.getElementById('side-fav');
    var favs = window.DJFav && DJFav.list ? DJFav.list() : [];
    sec.hidden = !favs.length;
    // Disc numbers follow what is actually on the page: with no favorites
    // there is no Disc 2, and the games we love become Disc 2 rather than
    // leaving a gap.
    document.querySelector('[data-disc="b"]').textContent = favs.length ? 'DISC 3' : 'DISC 2';
    if (!favs.length) return;
    document.getElementById('side-fav-count').textContent = favs.length + (favs.length === 1 ? ' game' : ' games');
    var tracked = favs.filter(function (x) { return !x.custom && BYID[x.id]; });
    discProgress('fav', tracked.filter(function (x) {
      return BYID[x.id].ours ? status(x.id) === 'complete' : linkedPlayed(x.id);
    }).length, tracked.length);
    var ul = document.getElementById('side-fav-list');
    ul.textContent = '';
    var X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    favs.forEach(function (x, i) {
      var li = favRow(x);
      li.classList.add('fav-disc-row');
      li.setAttribute('data-id', x.id);
      // Already a favorite, so no heart here - a red x removes it instead.
      li.querySelectorAll('.dj-heart').forEach(function (h) { h.remove(); });
      li.insertBefore(DJFav.makeGrip(x, i, favs.length, 'side-fav-list'), li.firstChild);
      var rm = el('button', 'fav-disc-remove');
      rm.type = 'button';
      svg(rm, X);
      rm.setAttribute('aria-label', 'Remove ' + x.title + ' from your favorites');
      rm.title = 'Remove from favorites';
      rm.addEventListener('click', function () { DJFav.remove(x.id); });
      li.appendChild(rm);
      ul.appendChild(li);
    });
  }

  document.getElementById('fav-add').addEventListener('click', function () { if (window.DJFav) DJFav.openModal(); });

  // ── up next ────────────────────────────────────────────────────────────

  function renderUpNext(nextIdx, playedOrig) {
    var bar = document.getElementById('up-next');
    var label = bar.querySelector('.label');
    var title = bar.querySelector('.title');
    var img = bar.querySelector('.up-next-art img');
    if (nextIdx === -1) {
      label.textContent = 'Today’s mix complete';
      title.textContent = 'All ' + ORIG.length + ' originals played. See you tomorrow!';
      img.src = '/assets/img/covers/todays-mix.svg';
      bar.setAttribute('href', '#side-b');
      bar.classList.add('is-done');
    } else {
      var g = ORIG[nextIdx];
      var going = status(g.id) === 'in_progress';
      label.textContent = (going ? 'Keep going' : 'Up next') + ' · Game ' + pad(nextIdx + 1);
      title.textContent = g.name;
      img.src = '/assets/img/covers/' + g.id + '.svg';
      bar.setAttribute('href', g.href);
      bar.classList.remove('is-done');
    }
    bar.querySelector('.count').textContent = playedOrig + ' / ' + ORIG.length;
    bar.querySelector('.progress > span').style.width = (playedOrig / ORIG.length * 100) + '%';
    var pb = bar.querySelector('.progress');
    pb.setAttribute('aria-valuenow', String(playedOrig));
    pb.setAttribute('aria-valuemax', String(ORIG.length));
    bar.setAttribute('aria-label', label.textContent + ': ' + title.textContent + '. ' +
                     playedOrig + ' of ' + ORIG.length + ' originals played today');
  }

  // Each disc shows its own progress - "3 of 10 played" over a thin bar in
  // the disc's colour - in place of one split count in the hero.
  function discProgress(k, done, total) {
    var box = document.getElementById('side-' + k + '-progress');
    if (!box) return;
    box.hidden = !total;
    box.classList.toggle('is-done', !!total && done === total);
    box.querySelector('.disc-count').textContent = done + ' of ' + total + ' played';
    box.querySelector('.disc-bar > span').style.width = (total ? Math.round(done / total * 100) : 0) + '%';
  }

  // ── render ─────────────────────────────────────────────────────────────

  function render() {
    // Never rebuild under a drag - the row under the finger would vanish.
    // The drop itself triggers a render once the new order is saved.
    if (window.DJFav && DJFav.isDragging && DJFav.isDragging()) return;
    // "Up next" is the first game not finished; one in progress counts, so
    // the bar points back at a game the player walked away from.
    var nextIdx = ORIG.findIndex(function (g) { return status(g.id) !== 'complete'; });
    var playedOrig = ORIG.filter(function (g) { return status(g.id) === 'complete'; }).length;
    var playedLinked = LINKED.filter(function (g) { return linkedPlayed(g.id); }).length;

    renderHero(playedOrig, playedLinked);

    var a = document.getElementById('side-a-list');
    a.textContent = '';
    ORIG.forEach(function (g, i) { a.appendChild(originalRow(g, i, nextIdx)); });

    // Keep focus on the same control across a re-render (a Played tag that
    // was just cleared disappears; focus moves to that row's link instead).
    var focusedLinked = document.activeElement && document.activeElement.closest &&
                        document.activeElement.closest('#side-b-list .row');
    var focusId = focusedLinked ? focusedLinked.querySelector('[data-linked]').getAttribute('data-linked') : null;

    var b = document.getElementById('side-b-list');
    b.textContent = '';
    LINKED.forEach(function (g, i) { b.appendChild(linkedRow(g, i)); });
    if (focusId) {
      var again = b.querySelector('[data-linked="' + focusId + '"]');
      if (again) again.focus();
    }
    discProgress('a', playedOrig, ORIG.length);
    discProgress('b', playedLinked, LINKED.length);

    renderFavDisc();
    renderUpNext(nextIdx, playedOrig);
  }


  var queued = false;
  function soon() {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; render(); }, 0);
  }

  function boot() {
    render();
    if (window.DJToday) { DJToday.onChange(soon); DJToday.ready(soon); }
    if (window.DJFav && DJFav.onChange) DJFav.onChange(soon);
    // Midnight passes with the page open: re-check every minute.
    setInterval(soon, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
