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
  var SIDE_B_PREVIEW = 8;   // rows shown on mobile before "Show all"
  var showAllB = false;

  var EQ = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="1" y="5" width="3" height="8" fill="currentColor"/><rect x="5.5" y="1" width="3" height="12" fill="currentColor"/><rect x="10" y="7" width="3" height="6" fill="currentColor"/></svg>';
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
    var cas = document.getElementById('mix-cassette');
    if (cas) {
      cas.textContent = wd.toUpperCase() + ' JAMM';
      // WEDNESDAY JAMM is two letters wider than the label; squeeze, do not overflow.
      // Fit the label whatever the day: SUNDAY JAMM and WEDNESDAY JAMM differ
      // by three letters, and Syne is a wide face.
      cas.setAttribute('font-size', cas.textContent.length > 12 ? '13' : '14');
      cas.setAttribute('textLength', cas.textContent.length > 12 ? '122' : '112');
      cas.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
    document.getElementById('mix-sub').textContent =
      playedOrig + ' of ' + ORIG.length + ' originals played · ' +
      playedLinked + (playedLinked === 1 ? ' game we love played' : ' games we love played');
    var reset = resetPhrase();
    document.getElementById('mix-reset').textContent = 'New puzzles at ' + reset;
    document.getElementById('side-a-note').textContent =
      'Made by us · new puzzles at ' + reset;
  }

  // ── Disc 1 ─────────────────────────────────────────────────────────────

  var LABEL = { complete: 'Played', in_progress: 'In progress', next: 'Up next', none: 'Not played yet' };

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
    if (s === 'complete') svg(title, EQ);
    title.appendChild(document.createTextNode(g.name));
    if (g.isNew) title.appendChild(el('span', 'badge-new', 'NEW'));
    txt.appendChild(title);
    txt.appendChild(el('span', 'row-meta', g.genre + ' · ' + LABEL[key]));
    txt.appendChild(el('span', 'row-desc', g.desc));
    cell.appendChild(txt);
    a.appendChild(cell);

    a.appendChild(el('span', 'row-genre-col', g.genre));
    var st = el('span', 'row-status-col');
    if (s === 'complete') svg(st, EQ);
    if (s === 'in_progress') svg(st, HALF);
    st.appendChild(document.createTextNode(LABEL[key]));
    a.appendChild(st);
    a.setAttribute('aria-label', g.name + ', ' + g.genre + ', ' + LABEL[key]);

    li.appendChild(a);
    li.appendChild(heart(g));
    return li;
  }

  // ── Disc 3 ─────────────────────────────────────────────────────────────

  function linkedRow(g, i) {
    var played = linkedPlayed(g.id);
    var li = el('li', 'row' + (played ? ' is-played' : '') +
                      (!showAllB && i >= SIDE_B_PREVIEW ? ' is-hidden-mobile' : ''));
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
  // player's own - it is changed with the drag handles in the menu.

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
      if (s === 'complete') svg(title, EQ);
      title.appendChild(document.createTextNode(hit.g.name));
      txt.appendChild(title);
      txt.appendChild(el('span', 'row-meta', 'DailyJamm original · ' + LABEL[key]));
      a.appendChild(txt);
      li.appendChild(a);
      li.appendChild(heart(hit.g));
      return li;
    }
    if (hit) return linkedRow(hit.g, 0);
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
    var rm = el('button', 'dj-heart');
    rm.type = 'button';
    rm.setAttribute('aria-pressed', 'true');
    rm.setAttribute('aria-label', 'Remove ' + x.title + ' from your favorites');
    svg(rm, '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>');
    rm.addEventListener('click', function () { DJFav.remove(x.id); });
    li2.appendChild(rm);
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
    var ul = document.getElementById('side-fav-list');
    ul.textContent = '';
    favs.forEach(function (x) { ul.appendChild(favRow(x)); });
  }

  function openReorder() {
    // Mobile: the handles live in the drawer. Desktop: in the sidebar, which
    // is always there - just bring it into view and put focus on a handle.
    if (window.matchMedia('(max-width: 1023px)').matches && window.toggleMenu) window.toggleMenu();
    var sec = document.getElementById('fav-menu-sec');
    if (!sec) return;
    sec.scrollIntoView({ block: 'start' });
    var grip = sec.querySelector('.fav-grip');
    if (grip) setTimeout(function () { try { grip.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  document.getElementById('fav-reorder').addEventListener('click', openReorder);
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

  // ── render ─────────────────────────────────────────────────────────────

  function render() {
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
    document.getElementById('side-b-count').textContent = playedLinked + ' played';
    var btn = document.getElementById('show-all');
    btn.textContent = showAllB ? 'Show fewer' : 'Show all ' + LINKED.length + ' games';
    btn.setAttribute('aria-expanded', String(showAllB));

    renderFavDisc();
    renderUpNext(nextIdx, playedOrig);
  }

  document.getElementById('show-all').addEventListener('click', function () {
    showAllB = !showAllB;
    render();
  });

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
