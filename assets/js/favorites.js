// DailyJamm favorites (v4.0.0 Mixtape).
//
// One ordered list, `dj_favorites`, of { type:'site', id } (any game in the
// catalog) and { type:'custom', id, title, url, icon } (a link the player
// added). Runs on every page:
//
//   - the "Your favorites" section of the drawer / desktop sidebar, with a
//     drag handle on each row (pointer events, so touch works; arrow keys on
//     the handle do the same for keyboard users), a remove button, and
//     "Add your own"
//   - every heart button on the page: any element with data-fav="<id>"
//   - the add-a-link dialog and the one-time intro, built on demand
//
// Signed in, today.js mirrors the list to the account. This file never
// talks to the server itself.
//
// SAFETY: user text only ever reaches the page through textContent. The only
// innerHTML is static markup (ICONS, the heart, the intro). Custom URLs must
// parse as http(s) - see safeUrl.
window.DJFav = (function () {
  'use strict';

  var KEY = 'dj_favorites';
  var INTRO_KEY = 'dj_seen_favs_intro';

  // ── catalog ────────────────────────────────────────────────────────────
  var CAT = window.DJ_CATALOG || { originals: [], linked: [] };
  var SITES = {};
  CAT.originals.forEach(function (g) {
    SITES[g.id] = { title: g.name, url: g.href, ext: false, ours: true, cover: '/assets/img/covers/' + g.id + '.svg' };
  });
  CAT.linked.forEach(function (g) {
    SITES[g.id] = { title: g.name, url: g.url, ext: true, ours: false, site: g.site,
                    cover: '/assets/img/covers/' + g.id + '.svg' };
  });

  // Preset icons for custom links. Static strings only - never interpolate
  // user data into these. currentColor so a sleeve can tint them.
  var ICONS = {
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.3 6.1-.8L12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
    controller: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12a4 4 0 0 1 4 4v2a3 3 0 0 1-3 3h-2l-2-2h-6l-2 2H5a3 3 0 0 1-3-3v-2a4 4 0 0 1 4-4zM8 11a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8-1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" fill="currentColor"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3 12h18" stroke="currentColor" stroke-width="2.2"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dice: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="8.7" cy="8.7" r="1.4" fill="currentColor"/><circle cx="15.3" cy="8.7" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="8.7" cy="15.3" r="1.4" fill="currentColor"/><circle cx="15.3" cy="15.3" r="1.4" fill="currentColor"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 6H4v2a4 4 0 0 0 3 3.87M17 6h3v2a4 4 0 0 1-3 3.87" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>'
  };
  var DEFAULT_ICON = 'star';
  var HEART = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  var GRIP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // Only ever return ICONS' own properties - a crafted localStorage value
  // like 'constructor' must not reach innerHTML via the prototype chain.
  function ownIcon(key) {
    return Object.prototype.hasOwnProperty.call(ICONS, key) ? ICONS[key] : null;
  }

  // ── storage ────────────────────────────────────────────────────────────

  function safeUrl(u) {
    try {
      var url = new URL(String(u), window.location.origin);
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
    } catch (e) { /* invalid URL */ }
    return null;
  }

  function load() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(KEY)); }
    catch (e) { raw = null; }
    if (!Array.isArray(raw)) return [];
    var seen = {};
    return raw.filter(function (it) {
      if (!it || typeof it !== 'object' || typeof it.id !== 'string' || seen[it.type + it.id]) return false;
      seen[it.type + it.id] = 1;
      if (it.type === 'site') return !!SITES[it.id];
      if (it.type === 'custom') {
        return typeof it.title === 'string' && it.title.trim().length > 0 && !!safeUrl(it.url);
      }
      return false;
    });
  }

  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    // Signed in, the account keeps a copy. today.js decides whether and when
    // to send it; a missing module just means "local only".
    if (window.DJToday && DJToday.favoritesChanged) DJToday.favoritesChanged(list);
  }

  function isFav(siteId) {
    return load().some(function (it) { return it.type === 'site' && it.id === siteId; });
  }

  function toggleSite(siteId) {
    if (!SITES[siteId]) return;
    var list = load();
    var idx = list.findIndex(function (it) { return it.type === 'site' && it.id === siteId; });
    if (idx >= 0) list.splice(idx, 1);
    else list.push({ type: 'site', id: siteId });
    save(list);
    renderAll();
  }

  function addCustom(title, url, icon) {
    var cleanTitle = String(title || '').trim().slice(0, 40);
    var cleanUrl = safeUrl(url);
    // 500 matches save_favorites' server-side cap, so a link that saves here
    // cannot be the one that makes the whole list fail to sync.
    if (!cleanTitle || !cleanUrl || cleanUrl.length > 500) return false;
    var list = load();
    list.push({
      type: 'custom',
      id: 'c' + Date.now() + Math.floor(Math.random() * 1000),
      title: cleanTitle,
      url: cleanUrl,
      icon: ownIcon(icon) ? icon : DEFAULT_ICON
    });
    save(list);
    renderAll();
    return true;
  }

  function removeItem(id) {
    save(load().filter(function (it) { return it.id !== id; }));
    renderAll();
  }

  function moveItem(id, delta) {
    var list = load();
    var idx = list.findIndex(function (it) { return it.id === id; });
    var to = idx + delta;
    if (idx < 0 || to < 0 || to >= list.length) return false;
    var item = list.splice(idx, 1)[0];
    list.splice(to, 0, item);
    save(list);
    renderAll();
    return true;
  }

  /** Persist a new order from the ids as they now sit on screen. */
  function reorder(ids) {
    var byId = {};
    var list = load();
    list.forEach(function (it) { byId[it.id] = it; });
    var next = ids.map(function (id) { return byId[id]; }).filter(Boolean);
    list.forEach(function (it) { if (next.indexOf(it) === -1) next.push(it); });
    save(next);
    renderAll();
  }

  // ── what each item looks like ──────────────────────────────────────────

  function info(it) {
    if (it.type === 'site') {
      var s = SITES[it.id];
      return { id: it.id, title: s.title, url: s.url, ext: s.ext, ours: s.ours,
               tag: s.ours ? 'DailyJamm original' : s.site, cover: s.cover };
    }
    var host = '';
    try { host = new URL(it.url).hostname.replace(/^www\./, ''); } catch (e) {}
    // A stable colour per custom link, from its id.
    var h = 0;
    for (var i = 0; i < it.id.length; i++) h = (h * 31 + it.id.charCodeAt(i)) >>> 0;
    return { id: it.id, title: it.title, url: safeUrl(it.url), ext: true, ours: false, custom: true,
             tag: host || 'Your link', icon: it.icon, sleeve: (h % 7) + 1 };
  }

  /**
   * Every catalog game has generated art (tools/build.py): an album cover
   * for ours, a record sleeve for everyone else's, coloured by genre. Custom
   * links get a CSS sleeve with their chosen icon. Exported so the home page
   * and the year review draw exactly the same thing.
   */
  function art(it, size) {
    var x = it.title ? it : info(it);
    var el;
    if (x.cover) {
      el = document.createElement('span');
      el.className = 'dj-cover' + (x.ours ? '' : ' is-sleeve') + ' dj-s-' + size;
      var img = document.createElement('img');
      img.src = x.cover; img.alt = ''; img.width = size; img.height = size; img.loading = 'lazy';
      el.appendChild(img);
      return el;
    }
    el = document.createElement('span');
    el.className = 'dj-sleeve dj-s-' + size;
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--sleeve-bg', 'var(--sleeve-' + x.sleeve + ')');
    el.style.setProperty('--sleeve-ink', 'var(--sleeve-' + x.sleeve + '-ink)');
    if (x.custom && ownIcon(x.icon)) {
      el.insertAdjacentHTML('beforeend', ownIcon(x.icon));   // static ICONS string
    } else {
      var s = document.createElement('span');
      s.textContent = (x.title || '?').charAt(0).toUpperCase();
      el.appendChild(s);
    }
    return el;
  }

  /** Attributes for a link to this item: same tab for ours, new tab otherwise. */
  function linkTo(a, x) {
    a.href = x.url;
    if (x.ext) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      // today.js marks a game on another site played when its link is used.
      if (!x.custom) a.setAttribute('data-linked', x.id);
    }
  }

  // ── hearts: any [data-fav] button on the page ──────────────────────────

  function heartButton(id, name) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dj-heart';
    b.setAttribute('data-fav', id);
    b.setAttribute('data-fav-name', name);
    b.innerHTML = HEART;   // static
    paintHeart(b);
    return b;
  }

  function paintHeart(b) {
    var id = b.getAttribute('data-fav');
    var name = b.getAttribute('data-fav-name') || (SITES[id] && SITES[id].title) || id;
    var on = isFav(id);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', (on ? 'Remove ' : 'Add ') + name + (on ? ' from' : ' to') + ' your playlist');
  }

  function refreshHearts() {
    document.querySelectorAll('[data-fav]').forEach(paintHeart);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fav]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    toggleSite(b.getAttribute('data-fav'));
  });

  // ── the drawer / sidebar section ───────────────────────────────────────

  function renderDrawer() {
    var drawer = document.getElementById('drawer');
    if (!drawer) return;
    var sec = document.getElementById('fav-menu-sec');
    if (!sec) {
      sec = document.createElement('div');
      sec.className = 'menu-sec fav-sec';
      sec.id = 'fav-menu-sec';
      drawer.appendChild(sec);
    }
    // Never rebuild mid-drag: the row under the finger would vanish.
    if (dragging) return;
    sec.textContent = '';

    var list = load();
    // With anything on it, the playlist sits ABOVE our games (as on the home
    // page); empty, its hint sits after them. The inline script tools/build.py
    // writes makes the same choice before first paint.
    var originals = drawer.querySelector('[data-sec="originals"]');
    if (originals) {
      if (list.length) { if (sec.nextElementSibling !== originals) drawer.insertBefore(sec, originals); }
      else if (originals.nextElementSibling !== sec) originals.insertAdjacentElement('afterend', sec);
    } else if (!sec.parentNode || sec.parentNode !== drawer) {
      drawer.appendChild(sec);
    }
    var title = document.createElement('div');
    title.className = 'menu-title';
    var t = document.createElement('span'); t.textContent = 'Your playlist';
    var n = document.createElement('span'); n.className = 'fav-count'; n.textContent = String(list.length);
    title.appendChild(t); title.appendChild(n);
    sec.appendChild(title);

    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'fav-empty';
      empty.textContent = 'Tap the heart on any game to pin it here.';
      sec.appendChild(empty);
    }

    var ul = document.createElement('ul');
    ul.className = 'fav-list';
    ul.id = 'fav-menu-list';
    ul.setAttribute('aria-label', 'Your playlist, in order');
    list.forEach(function (it, i) {
      var x = info(it);
      if (!x.url) return;
      var li = document.createElement('li');
      li.className = 'fav-row';
      li.setAttribute('data-id', x.id);

      var grip = makeGrip(x, i, list.length, 'fav-menu-list');

      var a = document.createElement('a');
      a.className = 'fav-link';
      linkTo(a, x);
      // One line, the same size as our games' links below it: a small cover,
      // the name, and (from today.js, via data-game / data-linked) the same
      // Played / In progress note.
      if (x.ours) a.setAttribute('data-game', x.id);
      a.appendChild(art(x, 24));
      var nm = document.createElement('span'); nm.className = 'fav-name'; nm.textContent = x.title;
      a.appendChild(nm);
      if (x.ext) {
        var ex = document.createElement('span'); ex.className = 'menu-ext'; ex.setAttribute('aria-hidden', 'true'); ex.textContent = '\u2197';
        a.appendChild(ex);
      }
      if (x.ext) {
        var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = ' (opens in a new tab)';
        a.appendChild(sr);
      }

      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'fav-remove';
      rm.innerHTML = CLOSE;   // static
      rm.setAttribute('aria-label', 'Remove ' + x.title + ' from your playlist');
      rm.addEventListener('click', function () { removeItem(x.id); });

      li.appendChild(grip); li.appendChild(a); li.appendChild(rm);
      ul.appendChild(li);
    });
    sec.appendChild(ul);

    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'fav-add';
    add.textContent = '+ Add your own link';
    add.addEventListener('click', openModal);
    sec.appendChild(add);
    sec.style.minHeight = '';   // the reservation from build.py has done its job
    if (window.DJToday && DJToday.paintDrawer) DJToday.paintDrawer();
  }

  /**
   * A drag handle for one favorite. Works in ANY list whose rows carry
   * data-id - the sidebar and Disc 2 on the home page both use it, and both
   * reorder the same dj_favorites list, so they always agree.
   * listId: the id of the <ul>, used to put focus back after a keyboard move.
   */
  function makeGrip(x, i, n, listId) {
    var grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'fav-grip';
    grip.innerHTML = GRIP;   // static
    grip.setAttribute('aria-label', 'Reorder ' + x.title + ', position ' + (i + 1) + ' of ' + n +
                      '. Drag, or use the arrow keys.');
    grip.addEventListener('pointerdown', startDrag);
    grip.addEventListener('keydown', function (e) {
      // Left/right too: on the home page the same list is a grid.
      var d = (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : 0;
      if (!d) return;
      e.preventDefault();
      if (moveItem(x.id, d)) {
        // The list was rebuilt; find this item's handle again, in the same list.
        setTimeout(function () {
          var again = document.querySelector('#' + listId + ' [data-id="' + cssEsc(x.id) + '"] .fav-grip');
          if (again) again.focus();
        }, 0);
      }
    });
    return grip;
  }

  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  // ── drag to reorder (pointer events: mouse, touch and pen alike) ───────
  //
  // The item follows the pointer in both directions, so the same code serves
  // the sidebar's single column and the home page's grid. When the pointer
  // is over another item, the dragged one takes that item's place in the DOM
  // (the grid reflows row by row, 1-2-3 then 4-5-6). Items in one list are
  // the same size, so after the move the pointer is over the dragged item's
  // new slot and nothing flickers. On release the order on screen is saved.
  // No HTML5 drag and drop - it does not work with touch.

  var dragging = null;

  function startDrag(e) {
    if (e.button !== undefined && e.button !== 0) return;
    var row = e.currentTarget.closest('[data-id]');
    var ul = row && row.parentNode;
    if (!row || !ul) return;
    e.preventDefault();
    dragging = { row: row, ul: ul, grip: e.currentTarget, startX: e.clientX, startY: e.clientY, moved: false };
    // Listen on the window, not the handle. Moving the item in the DOM
    // releases pointer capture, so handle listeners went quiet after the
    // first swap and the drop was never saved.
    row.classList.add('is-dragging');
    document.documentElement.classList.add('dj-dragging');
    window.addEventListener('pointermove', onDrag);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  function follow(d, e) {
    d.row.style.transform = 'translate(' + (e.clientX - d.startX) + 'px,' + (e.clientY - d.startY) + 'px)';
  }

  function onDrag(e) {
    if (!dragging) return;
    var d = dragging;
    if (Math.abs(e.clientX - d.startX) > 3 || Math.abs(e.clientY - d.startY) > 3) d.moved = true;
    follow(d, e);
    var rows = Array.prototype.slice.call(d.ul.children);
    for (var i = 0; i < rows.length; i++) {
      var t = rows[i];
      if (t === d.row) continue;
      var rr = t.getBoundingClientRect();
      if (e.clientX < rr.left || e.clientX > rr.right || e.clientY < rr.top || e.clientY > rr.bottom) continue;
      // Measure the slot without the drag offset, move, and carry the offset
      // over so the item stays under the pointer.
      d.row.style.transform = '';
      var old = d.row.getBoundingClientRect();
      var before = d.row.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_PRECEDING;
      d.ul.insertBefore(d.row, before ? t : t.nextSibling);
      var now = d.row.getBoundingClientRect();
      d.startX += now.left - old.left;
      d.startY += now.top - old.top;
      follow(d, e);
      break;
    }
  }

  function endDrag() {
    if (!dragging) return;
    var d = dragging;
    window.removeEventListener('pointermove', onDrag);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
    d.row.classList.remove('is-dragging');
    document.documentElement.classList.remove('dj-dragging');
    d.row.style.transform = '';
    var ids = Array.prototype.map.call(d.ul.children, function (li) { return li.getAttribute('data-id'); });
    dragging = null;
    if (d.moved) reorder(ids);
  }

  // ── add-a-link dialog (built on first use, any page) ───────────────────

  var selectedIcon = DEFAULT_ICON;

  var MODAL_HTML =
    '<div class="yf-modal" role="dialog" aria-modal="true" aria-labelledby="yf-modal-title">' +
      '<h3 id="yf-modal-title">Add your own game</h3>' +
      '<p class="yf-modal-sub">Link any daily game on the web and it joins your playlist.</p>' +
      '<label class="yf-label" for="yf-name">Name</label>' +
      '<input id="yf-name" class="yf-input" maxlength="40" placeholder="My favorite game" autocomplete="off">' +
      '<label class="yf-label" for="yf-url">Link</label>' +
      '<input id="yf-url" class="yf-input" inputmode="url" placeholder="https://example.com" autocomplete="off">' +
      '<div class="yf-label" id="yf-icons-label">Icon</div>' +
      '<div id="yf-icons" class="yf-icons" role="group" aria-labelledby="yf-icons-label"></div>' +
      '<p id="yf-error" class="yf-error" hidden></p>' +
      '<div class="yf-modal-btns">' +
        '<button id="yf-cancel" class="yf-btn yf-btn-ghost" type="button">Cancel</button>' +
        '<button id="yf-save" class="yf-btn yf-btn-primary" type="button">Add game</button>' +
      '</div>' +
    '</div>';

  function ensureModal() {
    var bd = document.getElementById('yf-modal-backdrop');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'yf-modal-backdrop';
    bd.className = 'yf-modal-backdrop';
    bd.innerHTML = MODAL_HTML;   // static
    document.body.appendChild(bd);
    var holder = bd.querySelector('#yf-icons');
    Object.keys(ICONS).forEach(function (key) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'yf-icon-btn';
      b.dataset.icon = key;
      b.setAttribute('aria-label', key + ' icon');
      b.innerHTML = ICONS[key];   // static
      b.addEventListener('click', function () { selectIcon(key); });
      holder.appendChild(b);
    });
    bd.addEventListener('click', function (e) { if (e.target === bd) closeModal(); });
    bd.querySelector('#yf-cancel').addEventListener('click', closeModal);
    bd.querySelector('#yf-save').addEventListener('click', submitModal);
    ['yf-name', 'yf-url'].forEach(function (id) {
      bd.querySelector('#' + id).addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submitModal(); }
      });
    });
    return bd;
  }

  function selectIcon(key) {
    selectedIcon = ownIcon(key) ? key : DEFAULT_ICON;
    document.querySelectorAll('.yf-icon-btn').forEach(function (b) {
      var sel = b.dataset.icon === selectedIcon;
      b.classList.toggle('sel', sel);
      b.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
  }

  function showError(msg) {
    var err = document.getElementById('yf-error');
    if (!err) return;
    err.textContent = msg || '';
    err.hidden = !msg;
  }

  var returnFocus = null;

  function openModal() {
    var bd = ensureModal();
    returnFocus = document.activeElement;
    showError('');
    document.getElementById('yf-name').value = '';
    document.getElementById('yf-url').value = '';
    selectIcon(DEFAULT_ICON);
    bd.classList.add('open');
    document.addEventListener('keydown', onModalKey);
    setTimeout(function () { document.getElementById('yf-name').focus(); }, 50);
  }

  function closeModal() {
    var bd = document.getElementById('yf-modal-backdrop');
    if (!bd) return;
    bd.classList.remove('open');
    document.removeEventListener('keydown', onModalKey);
    if (returnFocus && returnFocus.focus) { try { returnFocus.focus(); } catch (e) {} }
  }

  function onModalKey(e) { if (e.key === 'Escape') closeModal(); }

  function submitModal() {
    var title = document.getElementById('yf-name').value.trim();
    var url = document.getElementById('yf-url').value.trim();
    if (!title) { showError('Please enter a name for this game.'); return; }
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!url || !safeUrl(url) || url.indexOf('.') < 0) {
      showError('Please enter a valid link, like https://example.com');
      return;
    }
    if (!addCustom(title, url, selectedIcon)) {
      showError('That link is not valid, or is longer than 500 characters.');
      return;
    }
    closeModal();
  }

  // ── one-time intro (home page only; re-shown via DJFav.showIntro) ──────

  // Static markup only - never interpolate user data into this.
  var INTRO_HTML =
    '<div class="yf-modal" role="dialog" aria-modal="true" aria-labelledby="yf-intro-title">' +
      '<h3 id="yf-intro-title">Your playlist, your order</h3>' +
      '<p class="yf-modal-sub">Build a playlist of the games you play every day, at the top of the home page and one tap away.</p>' +
      '<div class="yf-demo" aria-hidden="true">' +
        '<div class="yfd-row" id="yfd-a"><span class="yfd-grip"></span><span class="yfd-art"></span><span class="yfd-bar"></span><span class="yfd-heart"></span></div>' +
        '<div class="yfd-row" id="yfd-b"><span class="yfd-grip"></span><span class="yfd-art b"></span><span class="yfd-bar"></span><span class="yfd-heart on"></span></div>' +
        '<div class="yfd-pointer"></div>' +
      '</div>' +
      '<ul class="yf-intro-list">' +
        '<li><strong>Tap the heart</strong> on any game to add it to Your playlist</li>' +
        '<li><strong>Drag the &#9776; handle</strong> to put them in your order (or use the arrow keys)</li>' +
        '<li><strong>Add your own links</strong> to any daily game on the web</li>' +
        '<li>Signed in, your list <strong>follows you to every device</strong></li>' +
      '</ul>' +
      '<div class="yf-modal-btns">' +
        '<button id="yf-intro-ok" class="yf-btn yf-btn-primary" type="button">Got it!</button>' +
      '</div>' +
    '</div>';

  function ensureIntro() {
    var bd = document.getElementById('yf-intro-backdrop');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'yf-intro-backdrop';
    bd.className = 'yf-modal-backdrop';
    bd.innerHTML = INTRO_HTML;   // static
    document.body.appendChild(bd);
    bd.addEventListener('click', function (e) { if (e.target === bd) closeIntro(); });
    bd.querySelector('#yf-intro-ok').addEventListener('click', closeIntro);
    return bd;
  }

  function onIntroKey(e) { if (e.key === 'Escape') closeIntro(); }

  function showIntro() {
    ensureIntro().classList.add('open');
    document.addEventListener('keydown', onIntroKey);
    setTimeout(function () {
      var ok = document.getElementById('yf-intro-ok');
      if (ok) ok.focus();
    }, 50);
  }

  function closeIntro() {
    var bd = document.getElementById('yf-intro-backdrop');
    if (bd) bd.classList.remove('open');
    try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
    document.removeEventListener('keydown', onIntroKey);
  }

  // ── boot ───────────────────────────────────────────────────────────────

  var listeners = [];

  function renderAll() {
    renderDrawer();
    refreshHearts();
    listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
  }

  function boot() {
    renderAll();
    // The home page is the one place the intro appears on its own.
    if (document.getElementById('side-a')) {
      var seen = null;
      try { seen = localStorage.getItem(INTRO_KEY); } catch (e) { seen = '1'; }
      if (!seen) setTimeout(showIntro, 600);
    }
  }

  // This file is loaded as a plain (blocking) script straight after the
  // drawer markup, so the drawer already exists: draw "Your favorites" NOW,
  // before the browser paints anything below it. Waiting for DOMContentLoaded
  // painted the sidebar without it and then shoved every link down ~270px.
  // Hearts and the intro live in the page body, which is not parsed yet, so
  // they still wait.
  if (document.getElementById('drawer')) renderDrawer();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Another tab edited the list: repaint rather than show a stale copy.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY || e.key === null) renderAll();
  });

  return {
    openModal: openModal, closeModal: closeModal, showIntro: showIntro,
    /** Repaint from storage - today.js calls this after adopting the account's list. */
    refresh: renderAll,
    list: function () { return load().map(info).filter(function (x) { return !!x.url; }); },
    isFav: isFav,
    remove: removeItem,
    makeGrip: makeGrip,
    /** True while a row is being dragged - do not rebuild lists then. */
    isDragging: function () { return !!dragging; },
    toggle: toggleSite,
    heartButton: heartButton,
    art: function (idOrItem, size) {
      return art(typeof idOrItem === 'string' ? info({ type: 'site', id: idOrItem }) : idOrItem, size);
    },
    linkTo: linkTo,
    /** fn() after any change to the list. */
    onChange: function (fn) { listeners.push(fn); }
  };
})();
