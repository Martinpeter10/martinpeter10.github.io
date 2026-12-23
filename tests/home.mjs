// The v4.0.0 "Mixtape" home page, driven the way a player would.
//
//   node home.mjs
//   node home.mjs --base http://localhost:8080
//
// Signed out. Covers: today's heading, Disc 1 status and Up next, Disc 2
// (favorites, and the renumbering when there are none), Disc 3 (set by following a link, cleared by the Played tag), hearts,
// drag-to-reorder and keyboard reorder in the sidebar, removing, adding a
// custom link (and refusing a javascript: one), and the mobile drawer.

import { chromium } from 'playwright';
const argOf = (n,d) => { const i = process.argv.indexOf('--'+n); return i===-1?d:process.argv[i+1]; };
const BASE = argOf('base', 'https://dev.dailyjamm.com');

let pass = 0, fail = 0;
const check = (l, ok, d) => { if (ok) { pass++; console.log(`  ok   ${l}`); }
  else { fail++; console.log(`  FAIL ${l}${d?' :: '+d:''}`); } };

const b = await chromium.launch({ channel:'chrome', headless:true });
const SEEN = { dj_consent:'no', dj_seen_favs_intro:'1', dj_seen_boards_intro:'1', dj_seen_release:'99.0.0' };
const chicago = new Intl.DateTimeFormat('en-CA', { timeZone:'America/Chicago', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());

async function open(width, seed = {}) {
  const ctx = await b.newContext({ viewport:{ width, height: width < 800 ? 844 : 900 } });
  await ctx.addInitScript((s) => {
    try { if (sessionStorage.getItem('__s')) return; localStorage.clear();
      Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)); sessionStorage.setItem('__s', '1'); } catch (e) {}
  }, { ...SEEN, ...seed });
  await ctx.route(/^https:\/\/(?!.*supabase|.*dailyjamm|localhost).*/, (r) => r.fulfill({ status: 200, body: '' }));
  const p = await ctx.newPage();
  // Outside-game links open a new tab; close those straight away.
  ctx.on('page', (pg) => { if (pg !== p) pg.close().catch(() => {}); });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE + '/', { waitUntil:'domcontentloaded', timeout:30000 });
  await p.waitForFunction(() => window.DJToday && DJToday.mode() !== 'pending' && document.querySelectorAll('#side-a-list .row').length === 10, null, { timeout:15000 });
  return { ctx, p, errors };
}
const favIds = (p) => p.evaluate(() => (JSON.parse(localStorage.getItem('dj_favorites') || '[]')).map((x) => x.id));

console.log(`\nhome page  ${BASE}\n`);

// ── heading + Side A + Up next ─────────────────────────────────────────────
{
  const { ctx, p, errors } = await open(1440, {
    themedleDailyState: JSON.stringify({ date: chicago, completed: true, guesses: ['x'] }),
    cl_today: JSON.stringify({ todayDate: chicago, currentStep: 2, results: [{}], gameOver: false }),
  });
  const r = await p.evaluate(() => ({
    h1: document.getElementById('mix-title').textContent,
    cas: document.getElementById('mix-cassette').textContent,
    rows: [...document.querySelectorAll('#side-a-list .row')].map((li) => [li.dataset.game, li.className, li.querySelector('.row-status-col').textContent.trim()]),
    up: [document.querySelector('#up-next .label').textContent, document.querySelector('#up-next .title').textContent, document.getElementById('up-next').getAttribute('href')],
    sub: document.querySelector('#side-a-progress .disc-count').textContent, heroSub: !!document.getElementById('mix-sub'),
    hearts: document.querySelectorAll('#side-a-list .dj-heart').length,
  }));
  // Covers below the fold are lazy-loaded; scroll so every one is requested.
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  r.imgsOk = await p.waitForFunction(() => [...document.querySelectorAll('#side-a-list img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 }).then(() => true, () => false);
  const wd = new Date(chicago + 'T12:00:00Z').toLocaleDateString('en-US', { weekday:'long', timeZone:'UTC' });
  check('heading names the puzzle day', r.h1 === wd + ' Jamm', r.h1);
  check('cassette label names it too', r.cas === wd.toUpperCase() + ' JAMM', r.cas);
  check('Side A lists all ten in release order', r.rows.map((x) => x[0]).join() === 'themedle,chainlink,blackjackdle,spelldle,roulettedle,holdle,liarsdice,netzero,shutthebox,yachtdle');
  check('finished game reads Played', r.rows[0][1].includes('is-played') && r.rows[0][2] === 'Played', JSON.stringify(r.rows[0]));
  check('half-played game reads In progress', r.rows[1][1].includes('is-progress') && r.rows[1][2] === 'In progress', JSON.stringify(r.rows[1]));
  check('...and it is Up next, as "Keep going"', /Keep going/.test(r.up[0]) && r.up[1] === 'Chain Link' && r.up[2] === '/chainlink/', r.up.join(' | '));
  check('untouched game reads Not played yet', r.rows[2][2] === 'Not played yet', r.rows[2][2]);
  check('Disc 1 progress counts finished games only', r.sub === '1 of 10 played', r.sub);
  check('the hero no longer carries a split count', !r.heroSub);
  check('every row has a heart', r.hearts === 10, String(r.hearts));
  check('every cover image loaded', r.imgsOk);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── all ten finished ───────────────────────────────────────────────────────
{
  const day = chicago;
  const seed = {
    themedleDailyState: JSON.stringify({ date: day, completed: true }), cl_today: JSON.stringify({ todayDate: day, gameOver: true }),
    bj_today: JSON.stringify({ date: day, done: true }), spd_today: JSON.stringify({ todayDate: day, gameOver: true }),
    rl_today: JSON.stringify({ date: day, done: true }), hd_today: JSON.stringify({ date: day, done: true }),
    bf_today: JSON.stringify({ date: day, phase: 'done' }), sb_today: JSON.stringify({ date: day, phase: 'done' }),
    stb_today: JSON.stringify({ date: day, phase: 'done' }), yc_today: JSON.stringify({ date: day, done: true }),
  };
  const { ctx, p } = await open(390, seed);
  const up = await p.evaluate(() => [document.querySelector('#up-next .label').textContent, document.getElementById('up-next').getAttribute('href'),
    document.querySelector('#up-next .count').textContent]);
  check('all ten played: the bar says the mix is complete', /mix complete/i.test(up[0]) && up[1] === '#side-b', up.join(' | '));
  check('...and counts 10 / 10', up[2] === '10 / 10', up[2]);
  await ctx.close();
}

// ── Side B: following a link marks it, the tag clears it ───────────────────
{
  const { ctx, p, errors } = await open(390);
  const visible = await p.evaluate(() => [...document.querySelectorAll('#side-b-list .row')].filter((li) => li.offsetParent).length);
  check('mobile shows all 21 games, no Show all button', visible === 21 && !(await p.evaluate(() => !!document.getElementById('show-all'))), String(visible));

  await p.locator('#side-b-list a[data-linked="wordle"]').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.click('#side-b-list a[data-linked="wordle"]');
  await p.waitForFunction(() => DJToday.isLinkedPlayed('wordle'), null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(100);
  const marked = await p.evaluate(() => [DJToday.isLinkedPlayed('wordle'), !!document.querySelector('#side-b-list .row.is-played .played-tag'),
    document.querySelector('#side-b-progress .disc-count').textContent]);
  check('following Wordle marks it played', marked[0] && marked[1], JSON.stringify(marked));
  check('...and Disc 3 progress moves', marked[2] === '1 of 21 played', marked[2]);
  await p.click('#side-b-list .played-tag');
  await p.waitForFunction(() => !DJToday.isLinkedPlayed('wordle'), null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(150);   // the page re-renders on the next tick
  check('the Played tag clears the mark', await p.evaluate(() => !DJToday.isLinkedPlayed('wordle') && !document.querySelector('#side-b-list .played-tag')));

  // A link in the drawer counts the same.
  await p.click('.hamburger');
  await p.click('#drawer a[data-linked="bandle"]');
  await p.waitForFunction(() => DJToday.isLinkedPlayed('bandle'), null, { timeout: 5000 }).catch(() => {});
  check('a drawer link to another site marks it too', await p.evaluate(() => DJToday.isLinkedPlayed('bandle')));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── hearts, sidebar list, reorder, remove, add ─────────────────────────────
{
  const { ctx, p, errors } = await open(1440);
  check('no favorites: sidebar shows the hint', await p.evaluate(() => !!document.querySelector('#fav-menu-sec .fav-empty')));
  const navAt = () => p.evaluate(() => { const s = document.getElementById('fav-menu-sec'), o = document.querySelector('#drawer [data-sec="originals"]');
    return { above: !!(s.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING), h: s.offsetHeight }; });
  const nav0 = await navAt();
  check('empty playlist: still ABOVE our games (it never moves), at the reserved 118px', nav0.above && nav0.h === 118, JSON.stringify(nav0));
  check('no favorites: the playlist is still first, saying how to fill it', await p.evaluate(() => !document.getElementById('side-fav').hidden &&
    getComputedStyle(document.getElementById('side-fav-empty')).display !== 'none' && document.querySelector('[data-disc="b"]').textContent === 'DISC 2'));
  check('...and the Up next bar\'s hover text says how to make it follow a playlist', await p.evaluate(() => /Heart any game/.test(document.getElementById('up-next').title)));
  for (const id of ['themedle', 'wordle', 'bandle']) await p.click(`[data-fav="${id}"]`);
  check('hearts add in the order tapped', JSON.stringify(await favIds(p)) === '["themedle","wordle","bandle"]', JSON.stringify(await favIds(p)));
  check('a tapped heart reads pressed', await p.evaluate(() => document.querySelector('[data-fav="wordle"]').getAttribute('aria-pressed')) === 'true');
  check('sidebar lists them', await p.evaluate(() => [...document.querySelectorAll('#fav-menu-sec .fav-row')].map((r) => r.dataset.id).join()) === 'themedle,wordle,bandle');
  const nav3 = await navAt();
  check('with tracks, still above our games, at exactly 74 + 42n', nav3.above && nav3.h === 74 + 42 * 3, JSON.stringify(nav3));
  check('...each track one 40px line, like our games\' links', await p.evaluate(() => [...document.querySelectorAll('#fav-menu-sec .fav-row')].every((r) => r.offsetHeight === 40)));

  check('sidebar tracks are plain links: no drag handles, no x', await p.evaluate(() =>
    !document.querySelector('#fav-menu-sec .fav-grip, #fav-menu-sec .fav-remove') &&
    [...document.querySelectorAll('#fav-menu-sec .fav-row')].every((r) => r.children.length === 1 && r.firstElementChild.matches('a.menu-link'))));
  check('every sidebar section says how many games it holds', await p.evaluate(() => [
    document.querySelector('#drawer [data-sec="originals"] .menu-count')?.textContent,
    document.querySelector('#fav-menu-sec .fav-count')?.textContent,
    document.querySelector('#drawer [data-sec="linked"] .menu-count')?.textContent].join() === '10,3,' + DJ_CATALOG.linked.length));
  check('...and so does each disc', await p.evaluate(() => /· 10 games ·/.test(document.getElementById('side-a-note').textContent) &&
    document.getElementById('side-b-total').textContent === DJ_CATALOG.linked.length + ' games'));
  // Removing is the home playlist's red x now; the sidebar follows.
  await p.click('#side-fav-list [data-id="wordle"] .fav-disc-remove');
  await p.waitForTimeout(150);
  check('the playlist x removes one, and the sidebar follows', JSON.stringify(await favIds(p)) === '["themedle","bandle"]' &&
    await p.evaluate(() => [...document.querySelectorAll('#fav-menu-sec .fav-row')].map((r) => r.dataset.id).join()) === 'themedle,bandle', JSON.stringify(await favIds(p)));
  check('...and its heart un-presses', await p.evaluate(() => document.querySelector('[data-fav="wordle"]').getAttribute('aria-pressed')) === 'false');

  // Add your own: a javascript: link is refused, a real one is added.
  await p.click('#fav-menu-sec .fav-add');
  await p.fill('#yf-name', 'Evil');
  await p.fill('#yf-url', 'javascript:alert(1)');
  await p.click('#yf-save');
  check('a javascript: link is refused', await p.evaluate(() => !document.getElementById('yf-error').hidden && document.getElementById('yf-modal-backdrop').classList.contains('open')));
  await p.fill('#yf-name', '<b>My</b> Puzzle');
  await p.fill('#yf-url', 'example.com/daily');
  await p.click('#yf-save');
  const added = await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('dj_favorites')); return l[l.length - 1]; });
  check('a real link is added, with https:// supplied', added && added.type === 'custom' && added.url === 'https://example.com/daily', JSON.stringify(added));
  check('its name is shown as text, never as markup', await p.evaluate(() => {
    const r = [...document.querySelectorAll('#fav-menu-sec .fav-name')].find((n) => n.textContent.includes('Puzzle'));
    return !!r && r.textContent === '<b>My</b> Puzzle' && !r.querySelector('b');
  }));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── Playlist: a played track looks the same whoever made it ────────────────
{
  const local = new Date(); const ld = local.getFullYear() + '-' + String(local.getMonth() + 1).padStart(2, '0') + '-' + String(local.getDate()).padStart(2, '0');
  for (const w of [1440, 375]) {
    const { ctx, p, errors } = await open(w, {
      dj_favorites: JSON.stringify([{ type:'site', id:'themedle' }, { type:'site', id:'guessthegame' }]),
      themedleDailyState: JSON.stringify({ date: chicago, completed: true, guesses: ['x'] }),
      dj_linked_played: JSON.stringify({ day: ld, ids: ['guessthegame'] }) });
    const r = await p.evaluate(() => [...document.querySelectorAll('#side-fav-list .row')].map((li) => {
      const t = li.querySelector('.row-title');
      // The status is in ONE place: the Status column on desktop, the meta line on a phone.
      const st = li.querySelector(innerWidth >= 1024 ? '.row-status-col .st' : '.row-meta .st');
      return { played: li.classList.contains('is-played'), titleMark: !!t.querySelector('svg'), tag: !!li.querySelector('.played-tag'),
               oneLine: t.getBoundingClientRect().height < 34, status: st && st.className, statusMark: !!(st && st.querySelector('svg')),
               shown: !!st && st.getBoundingClientRect().width > 0 };
    }));
    check(`${w}px: our played track and theirs both read played, the mark beside the word`, r.length === 2 && r.every((x) => x.played && x.shown && x.statusMark && /st-complete/.test(x.status)), JSON.stringify(r));
    check(`${w}px: ...no mark before the title, no Played tag`, r.every((x) => !x.titleMark && !x.tag), JSON.stringify(r));
    check(`${w}px: ...and every playlist title stays on one line`, r.every((x) => x.oneLine), JSON.stringify(r));
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

// ── No jump on load: Disc 1 appears once, where it stays ───────────────────
// It used to paint first and then get shoved down when home.js drew the
// playlist above it. home.js is delayed here to make that window obvious.
for (const [w, n] of [[390, 3], [1440, 3], [390, 0]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  await ctx.route('**/assets/js/home.js*', async (r) => { await new Promise((x) => setTimeout(x, 800)); r.continue(); });
  await ctx.addInitScript((n) => {
    localStorage.setItem('dj_consent', 'no'); ['dj_seen_favs_intro', 'dj_seen_boards_intro'].forEach((k) => localStorage.setItem(k, '1'));
    localStorage.setItem('dj_seen_release', '99.0.0');
    localStorage.setItem('dj_favorites', JSON.stringify(['themedle', 'wordle', 'holdle'].slice(0, n).map((id) => ({ type: 'site', id }))));
    window.__tops = [];
    const tick = () => { const a = document.getElementById('side-a');
      if (a && getComputedStyle(a).visibility === 'visible') window.__tops.push(Math.round(a.getBoundingClientRect().top));
      if (window.__tops.length < 300) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }, n);
  const p = await ctx.newPage();
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(300);
  const tops = [...new Set(await p.evaluate(() => window.__tops))];
  check(`${w}px, ${n} on the playlist: Disc 1 never moves once it is visible`, tops.length === 1, tops.join(' -> '));
  await ctx.close();
}

// ── The playlist and Disc 1 line up, column for column ──────────────────────
for (const w of [1440, 375]) {
  const { ctx, p } = await open(w, { dj_favorites: JSON.stringify([{ type:'site', id:'themedle' }, { type:'site', id:'wordle' }]) });
  const cols = await p.evaluate(() => {
    const L = (sel) => { const e = document.querySelector(sel); const r = e && e.getBoundingClientRect(); return r && r.width ? Math.round(r.left) : null; };
    const k = ['.dj-cover', '.row-title', '.row-genre-col', '.row-status-col'];
    return { fav: k.map((x) => L('#side-fav-list ' + x)), a: k.map((x) => L('#side-a-list ' + x)),
             num: [L('#side-fav-list .row-num'), L('#side-a-list .row-num')] };
  });
  const sameNum = cols.num[0] !== null && cols.num[0] === cols.num[1];   // numbers on a phone too
  check(`${w}px: playlist and Disc 1 share every column edge`, JSON.stringify(cols.fav) === JSON.stringify(cols.a) && sameNum, JSON.stringify(cols));
  await ctx.close();
}

// ── Up next follows the playlist, else our games ────────────────────────────
{
  const local = new Date(); const ld = local.getFullYear() + '-' + String(local.getMonth() + 1).padStart(2, '0') + '-' + String(local.getDate()).padStart(2, '0');
  const bar = (p) => p.evaluate(() => { const b = document.getElementById('up-next');
    return [b.querySelector('.label').textContent, b.querySelector('.title').textContent, b.getAttribute('href'), b.target, b.querySelector('.count').textContent]; });
  {
    const { ctx, p, errors } = await open(1440, {
      dj_favorites: JSON.stringify([{ type:'site', id:'themedle' }, { type:'site', id:'wordle' }, { type:'site', id:'holdle' }]),
      themedleDailyState: JSON.stringify({ date: chicago, completed: true, guesses: ['x'] }) });
    const u = await bar(p);
    check('with a playlist, Up next is its first unplayed track', u[0] === 'Up next · Track 02' && u[1] === 'Wordle' && u[3] === '_blank' && u[4] === '1 / 3', u.join(' | '));
    await p.evaluate((ld) => { localStorage.setItem('dj_linked_played', JSON.stringify({ day: ld, ids: ['wordle'] })); }, ld);
    await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(400);
    const u2 = await bar(p);
    check('...and moves on once that is played', u2[1] === 'Holdle' && u2[2] === '/holdle/' && u2[3] === '' && u2[4] === '2 / 3', u2.join(' | '));
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(1440, { dj_favorites: JSON.stringify([{ type:'custom', id:'c1', title:'Mine', url:'https://example.com/', icon:'star' }]) });
    const u = await bar(p);
    check('a playlist of only custom links falls back to our games', u[0] === 'Up next · Game 01' && u[1] === 'Themedle' && u[4] === '0 / 10', u.join(' | '));
    await ctx.close();
  }
}

// ── Playlist: drag to reorder, and it matches the sidebar ───────────────────
{
  const { ctx, p, errors } = await open(1440, { dj_favorites: JSON.stringify(
    [{ type:'site', id:'themedle' }, { type:'site', id:'wordle' }, { type:'site', id:'holdle' }]) });
  await p.locator('#side-fav-list').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(150);
  const grip = await p.locator('#side-fav-list [data-id="holdle"] .fav-grip').boundingBox();
  const top = await p.locator('#side-fav-list [data-id="themedle"]').boundingBox();
  await p.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await p.mouse.down();
  // One track per row; drag onto the target track.
  const sx = grip.x + grip.width / 2, sy = grip.y + grip.height / 2, tx = top.x + top.width / 2, ty = top.y + top.height / 2;
  for (let i = 1; i <= 14; i++) await p.mouse.move(sx + (tx - sx) * i / 14, sy + (ty - sy) * i / 14);
  await p.mouse.up();
  await p.waitForTimeout(250);
  check('dragging in the playlist reorders and saves', JSON.stringify(await favIds(p)) === '["holdle","themedle","wordle"]', JSON.stringify(await favIds(p)));
  const orders = await p.evaluate(() => [
    [...document.querySelectorAll('#side-fav-list [data-id]')].map((r) => r.dataset.id).join(),
    [...document.querySelectorAll('#fav-menu-sec .fav-row')].map((r) => r.dataset.id).join()]);
  check('...and the sidebar shows the same order', orders[0] === orders[1] && orders[0] === 'holdle,themedle,wordle', orders.join(' vs '));
  await p.focus('#side-fav-list [data-id="holdle"] .fav-grip');
  await p.keyboard.press('ArrowDown');
  await p.waitForTimeout(80);
  check('arrow keys work in the playlist too', JSON.stringify(await favIds(p)) === '["themedle","holdle","wordle"]', JSON.stringify(await favIds(p)));
  check('...focus stays on the playlist handle', await p.evaluate(() => !!document.activeElement.closest('#side-fav-list') && document.activeElement.closest('[data-id]').dataset.id === 'holdle'));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── mobile drawer + favorites strip ────────────────────────────────────────
{
  const { ctx, p, errors } = await open(390, { dj_favorites: JSON.stringify([{ type:'site', id:'holdle' }]) });
  check('the playlist shows the favorite', await p.evaluate(() => getComputedStyle(document.getElementById('side-fav-empty')).display === 'none' && /Holdle/.test(document.getElementById('side-fav-list').textContent)));
  check('...first on the page, above Disc 1', await p.evaluate(() => !!(document.getElementById('side-fav').compareDocumentPosition(document.getElementById('side-a')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  check('...and the discs never renumber: games we love stay Disc 2', await p.evaluate(() => document.querySelector('[data-disc="b"]').textContent) === 'DISC 2');
  await p.click('.hamburger');
  check('menu button opens the drawer', await p.evaluate(() => document.getElementById('drawer').classList.contains('open')));
  check('focus moves into the drawer', await p.evaluate(() => !!document.activeElement.closest('#drawer')));
  await p.keyboard.press('Escape');
  check('Escape closes it', await p.evaluate(() => !document.getElementById('drawer').classList.contains('open')));
  await p.click('.hamburger');
  await p.click('#backdrop', { position: { x: 370, y: 400 } });
  check('tapping outside closes it', await p.evaluate(() => !document.getElementById('drawer').classList.contains('open')));
  check('playlist rows have no heart - they are on it already', await p.evaluate(() => document.querySelectorAll('#side-fav-list .dj-heart').length === 0 && document.querySelectorAll('#side-fav-list .fav-disc-remove').length === 1));
  await p.click('#side-fav-list .fav-disc-remove');
  await p.waitForTimeout(150);
  check('the red x on the last track brings back the empty-playlist prompt', await p.evaluate(() => !document.getElementById('side-fav').hidden &&
    getComputedStyle(document.getElementById('side-fav-empty')).display !== 'none' && !document.querySelector('#side-fav-list .row')));
  check('...and the games we love are still Disc 2', await p.evaluate(() => document.querySelector('[data-disc="b"]').textContent) === 'DISC 2');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await b.close();
console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
