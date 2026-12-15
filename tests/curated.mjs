// The game catalog, and everything generated from it, checked for agreement.
//
//   node curated.mjs
//
// No browser and no credentials - it reads the repo.
//
// Since v4.0.0 there is ONE list of games: assets/js/catalog.js. favorites.js
// builds its SITES map from it, the home page renders Side A and Side B from
// it, and tools/drawer.py writes the drawer on every page from it. So this
// checks the catalog itself, and that no page's drawer has drifted from it
// (someone hand-edited a page, or added a game without re-running the tool).

import fs from 'fs';
import path from 'path';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

let pass = 0, fail = 0;
const check = (l, ok, d) => { if (ok) { pass++; console.log(`  ok   ${l}`); }
  else { fail++; console.log(`  FAIL ${l}${d ? ' :: ' + d : ''}`); } };

// ── the catalog parses, as strict JSON (tools/drawer.py needs that) ──────
const src = read('assets/js/catalog.js');
let cat = null;
try { cat = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1)); } catch (e) { /* below */ }
check('catalog.js body is strict JSON', !!cat);
if (!cat) { console.log(`\n  ${pass} passed, ${fail} failed\n`); process.exit(1); }

const { originals, linked } = cat;
const all = [...originals, ...linked];

// ── 1. shape ─────────────────────────────────────────────────────────────
check('ten originals', originals.length === 10, String(originals.length));
check('ids are unique', new Set(all.map((g) => g.id)).size === all.length);
check('ids are lower-case slugs', all.every((g) => /^[a-z0-9]{2,40}$/.test(g.id)),
  all.filter((g) => !/^[a-z0-9]{2,40}$/.test(g.id)).map((g) => g.id).join(','));
check('every original has name, genre, desc and a /<id>/ route',
  originals.every((g) => g.name && g.genre && g.desc && g.href === `/${g.id}/`),
  originals.filter((g) => !(g.name && g.genre && g.desc && g.href === `/${g.id}/`)).map((g) => g.id).join(','));
check('every original has its page', originals.every((g) => fs.existsSync(path.join(ROOT, g.id, 'index.html'))));
check('every original has its cover art',
  originals.every((g) => fs.existsSync(path.join(ROOT, 'assets/img/covers', g.id + '.svg'))),
  originals.filter((g) => !fs.existsSync(path.join(ROOT, 'assets/img/covers', g.id + '.svg'))).map((g) => g.id).join(','));
check('every linked game has name, genre, site and an https url',
  linked.every((g) => g.name && g.genre && g.site && /^https:\/\//.test(g.url)),
  linked.filter((g) => !(g.name && g.genre && g.site && /^https:\/\//.test(g.url))).map((g) => g.id).join(','));
check('every game has a real description', all.every((g) => (g.desc || '').trim().length >= 8),
  all.filter((g) => (g.desc || '').trim().length < 8).map((g) => g.id).join(','));

// ── 2. ordering ──────────────────────────────────────────────────────────
const names = linked.map((g) => g.name);
const sorted = [...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
check('linked games are alphabetical', JSON.stringify(names) === JSON.stringify(sorted), names.join(', '));
check('originals are in release order (Themedle first, Yachtdle last)',
  originals[0].id === 'themedle' && originals[originals.length - 1].id === 'yachtdle');

// ── 3. every page's drawer matches the catalog, in order ─────────────────
const pages = fs.readdirSync(ROOT)
  .filter((d) => fs.existsSync(path.join(ROOT, d, 'index.html')) && !['tests', 'tools', 'supabase'].includes(d))
  .map((d) => `${d}/index.html`)
  .concat(['index.html'])
  .filter((p) => read(p).includes('<nav id="drawer"'))
  .sort();
check('every page with the drawer was found', pages.length >= 16, `${pages.length} pages`);

const wantExt = linked.map((g) => g.url);
const wantOurs = originals.map((g) => g.href);
let navOk = 0;
for (const p of pages) {
  const nav = read(p).match(/<nav id="drawer"[\s\S]*?<\/nav>/)[0].replace(/&amp;/g, '&');
  const ext = [...nav.matchAll(/class="menu-link" href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  const ours = [...nav.matchAll(/class="menu-link" href="(\/[a-z]+\/)" data-game=/g)].map((m) => m[1]);
  if (JSON.stringify(ext) === JSON.stringify(wantExt) && JSON.stringify(ours) === JSON.stringify(wantOurs)) { navOk++; continue; }
  check(`${p}: drawer matches the catalog (run tools/drawer.py)`, false,
    `missing=[${wantExt.concat(wantOurs).filter((u) => !ext.concat(ours).includes(u)).join(' ')}]`);
}
check(`all ${pages.length} pages' drawers match the catalog exactly`, navOk === pages.length, `${navOk}/${pages.length}`);

// ── 4. favorites.js reads the catalog rather than keeping its own list ───
const fav = read('assets/js/favorites.js');
check('favorites.js builds SITES from DJ_CATALOG', /DJ_CATALOG/.test(fav));
check('favorites.js has no hand-kept external URLs', !/https:\/\/(www\.)?nytimes\.com/.test(fav));
const pagesWithFav = pages.filter((p) => read(p).includes('/assets/js/favorites.js'));
check('every page that loads favorites.js loads catalog.js before it',
  pagesWithFav.every((p) => { const s = read(p); const c = s.indexOf('/assets/js/catalog.js'); return c > -1 && c < s.indexOf('/assets/js/favorites.js'); }),
  pagesWithFav.filter((p) => { const s = read(p); const c = s.indexOf('/assets/js/catalog.js'); return !(c > -1 && c < s.indexOf('/assets/js/favorites.js')); }).join(','));

// ── 5. nothing removed is still linked anywhere ──────────────────────────
const GONE = ['contexto.me', 'linxicon.com', 'puzzles/spelling-bee'];
const stale = [];
for (const p of pages) GONE.forEach((g) => { if (read(p).includes(g)) stale.push(`${p}:${g}`); });
GONE.forEach((g) => { if (src.includes(g)) stale.push(`catalog.js:${g}`); });
check('no links to removed games remain', stale.length === 0, stale.join(' '));

// ── 6. house style: no em dashes in player-visible catalog text ──────────
const emDash = all.filter((g) => /—/.test(g.name + g.desc + g.genre)).map((g) => g.id);
check('no em dashes in catalog text', emDash.length === 0, emDash.join(','));

console.log(`\n  ${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
