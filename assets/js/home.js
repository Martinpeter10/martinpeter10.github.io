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
      'Made by us · ' + ORIG.length + ' games · new puzzles at ' + reset;
    var bt = document.getElementById('side-b-total');
    if (bt) bt.textContent = LINKED.length + ' games';
  }

  // ── Disc 1 ─────────────────────────────────────────────────────────────

  var LABEL = { complete: 'Played', in_progress: 'In progress', next: 'Up next', none: 'Not played yet' };
  // "Not played yet" is long for what it says; it is shown as an empty dotted
  // circle, the words kept for screen readers. Same markup tools/build.py
  // writes for the first paint.
  var EMPTY = '<svg class="st-empty" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.6 3.6" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/></svg>';
  // Appends a status to a node, mark and word together, so a status is always
  // in ONE place (never a mark before the title and the word somewhere else):
  // check + Played, half circle + In progress, Up next as a word, and for
  // not played just the dotted circle (the words for screen readers).
  // sep goes before it (' · ' in a meta line).
  function putStatus(node, key, sep) {
    var wrap = el('span', 'st st-' + key);
    if (key === 'none') {
      svg(wrap, EMPTY);
      wrap.appendChild(el('span', 'sr-only', LABEL.none));
    } else {
      if (key === 'complete') svg(wrap, DONE);
      if (key === 'in_progress') svg(wrap, HALF);
      wrap.appendChild(document.createTextNode(LABEL[key]));
    }
    if (sep) node.appendChild(el('span', 'st-sep', key === 'none' ? ' ' : sep));
    node.appendChild(wrap);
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
    cell.appendChild(cover(g, 48));   // compact, same as the playlist
    var txt = el('span', 'row-text');
    var title = el('span', 'row-title');
    title.appendChild(document.createTextNode(g.name));
    if (g.isNew) title.appendChild(el('span', 'badge-new', 'NEW'));
    txt.appendChild(title);
    txt.appendChild(putStatus(el('span', 'row-meta', g.genre), key, ' · '));
    txt.appendChild(el('span', 'row-desc', g.desc));
    cell.appendChild(txt);
    a.appendChild(cell);

    a.appendChild(el('span', 'row-genre-col', g.genre));
    var st = el('span', 'row-status-col');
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

  // One shape for every track, whoever made the game - the same as a Disc 1
  // row: number, cover, title, a meta line (where it is from, then today's
  // status on a phone), and on desktop Category and Status columns.
  function favRow(x, i) {
    var hit = !x.custom && BYID[x.id];
    var g = hit && hit.g;
    var key = null;                       // custom links have no status
    if (hit && hit.ours) {
      var s = status(x.id);
      key = s === 'complete' ? 'complete' : s === 'in_progress' ? 'in_progress' : 'none';
    } else if (hit) {
      key = linkedPlayed(g.id) ? 'complete' : 'none';
    }
    var li = el('li', 'row' + (key === 'complete' ? ' is-played' : '') + (key === 'in_progress' ? ' is-progress' : ''));
    var a = el('a', 'row-link');
    if (hit && hit.ours) {
      a.href = g.href;
    } else if (hit) {
      a.href = g.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('data-linked', g.id);
    } else {
      DJFav.linkTo(a, x);
    }
    a.appendChild(el('span', 'row-num', pad(i + 1)));
    var cell = el('span', 'game-cell');
    // Compact 48px covers, the same as Disc 1.
    cell.appendChild(g ? cover(g, 48) : DJFav.art(x, 48));
    var txt = el('span', 'row-text');
    var title = el('span', 'row-title', g ? g.name : x.title);
    if (!(hit && hit.ours)) title.appendChild(el('span', 'sr-only', g ? ' (opens ' + g.site + ' in a new tab)' : ' (opens in a new tab)'));
    txt.appendChild(title);
    var meta = el('span', 'row-meta');
    var from = el('span', 'meta-from', hit && hit.ours ? 'DailyJamm' : (g ? g.site : 'Your link · ' + x.tag) + ' ');
    if (!(hit && hit.ours)) svg(from, OUT);
    meta.appendChild(from);
    if (key) putStatus(meta, key, ' · ');
    txt.appendChild(meta);
    // Desktop: one description line under the title, as on Disc 1. Another
    // site's game keeps its site at the front, so it still reads as elsewhere;
    // a custom link has no description, so its line says where it goes.
    var desc = el('span', 'row-desc');
    if (hit && hit.ours) desc.textContent = g.desc || '';
    else {
      var site = el('span', 'desc-site', (g ? g.site : 'Your link · ' + x.tag) + ' ');
      svg(site, OUT);
      desc.appendChild(site);
      if (g && g.desc) desc.appendChild(document.createTextNode(' · ' + g.desc));
    }
    txt.appendChild(desc);
    cell.appendChild(txt);
    a.appendChild(cell);
    a.appendChild(el('span', 'row-genre-col', g ? g.genre : 'Your link'));
    var st = el('span', 'row-status-col');
    if (key) putStatus(st, key);
    a.appendChild(st);
    li.appendChild(a);
    return li;
  }

  function renderFavDisc() {
    var sec = document.getElementById('side-fav');
    var favs = window.DJFav && DJFav.list ? DJFav.list() : [];
    // Always shown now; the classes decide prompt vs tracks (see styles.css).
    var root = document.documentElement;
    root.classList.toggle('pl-has', favs.length > 0);
    // The playlist sits above the discs, so Disc 1 and Disc 2 never renumber.
    document.getElementById('side-fav-count').textContent = favs.length + (favs.length === 1 ? ' game' : ' games');
    if (!favs.length) {
      document.getElementById('side-fav-list').textContent = '';
      root.classList.remove('pl-pending');
      return;
    }
    document.getElementById('side-fav-count').textContent = favs.length + (favs.length === 1 ? ' game' : ' games');
    var tracked = favs.filter(function (x) { return !x.custom && BYID[x.id]; });
    discProgress('fav', tracked.filter(function (x) {
      return BYID[x.id].ours ? status(x.id) === 'complete' : linkedPlayed(x.id);
    }).length, tracked.length);
    var ul = document.getElementById('side-fav-list');
    ul.textContent = '';
    var X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    favs.forEach(function (x, i) {
      var li = favRow(x, i);
      li.classList.add('fav-disc-row');
      li.setAttribute('data-id', x.id);
      // Already on the playlist, so no heart here - a red x removes it instead.
      li.insertBefore(DJFav.makeGrip(x, i, favs.length, 'side-fav-list'), li.firstChild);
      var rm = el('button', 'fav-disc-remove');
      rm.type = 'button';
      svg(rm, X);
      rm.setAttribute('aria-label', 'Remove ' + x.title + ' from your playlist');
      rm.title = 'Remove from playlist';
      rm.addEventListener('click', function () { DJFav.remove(x.id); });
      li.appendChild(rm);
      ul.appendChild(li);
    });
    // Tracks drawn: let the discs below show (they waited, in place).
    root.classList.remove('pl-pending');
  }

  document.getElementById('fav-add').addEventListener('click', function () { if (window.DJFav) DJFav.openModal(); });

  // ── up next ────────────────────────────────────────────────────────────

  // The floating bar walks the player's PLAYLIST when they have one (in their
  // order: the first track not finished, an in-progress one counts), and our
  // ten games when they do not. Custom links have no status, so they are
  // skipped; a playlist of only custom links falls back to our games too.
  function upNextQueue() {
    var favs = window.DJFav && DJFav.list ? DJFav.list() : [];
    var q = [];
    favs.forEach(function (x) {
      var hit = !x.custom && BYID[x.id];
      if (!hit) return;
      var g = hit.g;
      q.push({ id: g.id, name: g.name, ours: hit.ours, href: hit.ours ? g.href : g.url,
               st: hit.ours ? status(g.id) : (linkedPlayed(g.id) ? 'complete' : 'none') });
    });
    if (q.length) return { playlist: true, items: q };
    return { playlist: false, items: ORIG.map(function (g) {
      return { id: g.id, name: g.name, ours: true, href: g.href, st: status(g.id) };
    }) };
  }

  function renderUpNext() {
    var bar = document.getElementById('up-next');
    var label = bar.querySelector('.label');
    var title = bar.querySelector('.title');
    var img = bar.querySelector('.up-next-art img');
    var Q = upNextQueue(), items = Q.items;
    var done = items.filter(function (x) { return x.st === 'complete'; }).length;
    var idx = items.findIndex(function (x) { return x.st !== 'complete'; });
    var unit = Q.playlist ? 'Track ' : 'Game ';
    bar.removeAttribute('target');
    bar.removeAttribute('rel');
    bar.removeAttribute('data-linked');
    if (idx === -1) {
      label.textContent = Q.playlist ? 'Playlist complete' : 'Today’s mix complete';
      title.textContent = Q.playlist
        ? 'All ' + items.length + ' played. See you tomorrow!'
        : 'All ' + ORIG.length + ' originals played. See you tomorrow!';
      img.src = '/assets/img/covers/todays-mix.svg';
      bar.setAttribute('href', Q.playlist ? '#side-a' : '#side-b');
      bar.classList.add('is-done');
    } else {
      var g = items[idx];
      label.textContent = (g.st === 'in_progress' ? 'Keep going' : 'Up next') + ' · ' + unit + pad(idx + 1);
      title.textContent = g.name;
      img.src = '/assets/img/covers/' + g.id + '.svg';
      bar.setAttribute('href', g.href);
      if (!g.ours) {
        // Another site's game: a new tab, and following it marks it played.
        bar.setAttribute('target', '_blank');
        bar.setAttribute('rel', 'noopener noreferrer');
        bar.setAttribute('data-linked', g.id);
      }
      bar.classList.remove('is-done');
    }
    var what = Q.playlist ? 'in your playlist' : 'originals';
    bar.querySelector('.count').textContent = done + ' / ' + items.length;
    document.getElementById('up-next-total').textContent = items.length + ' ' + what;
    bar.querySelector('.progress > span').style.width = (done / items.length * 100) + '%';
    var pb = bar.querySelector('.progress');
    pb.setAttribute('aria-label', Q.playlist ? 'Playlist played today' : 'Originals played today');
    pb.setAttribute('aria-valuenow', String(done));
    pb.setAttribute('aria-valuemax', String(items.length));
    bar.setAttribute('aria-label', label.textContent + ': ' + title.textContent + '. ' +
                     done + ' of ' + items.length + ' ' + what + ' played today');
    // Hover text says what the bar is following - and how to make it follow
    // your own list when there is none yet.
    bar.title = Q.playlist
      ? 'Walking your playlist, in your order. Reorder it above to change what comes next.'
      : 'Walking our ten games. Heart any game, or add your own link, and this bar will walk your playlist instead.';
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
    renderUpNext();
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
