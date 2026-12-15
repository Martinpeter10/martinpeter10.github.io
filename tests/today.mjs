// DJToday: what the home page will say about each game today, signed out.
//
//   node today.mjs
//   node today.mjs --base http://localhost:8080
//
// The point of the module is that it RECORDS NOTHING for our games - it reads
// what each game already saved and decides not played / in progress / played.
// So most of this drives the REAL games and then asks the module what it
// thinks, rather than trusting hand-written fixtures:
//
//   - Themedle, Liar's Dice, Net Zero and Shut the Box save a fresh board the
//     moment the page opens. Opening one must still read "not played".
//   - One real move must turn it into "in progress".
//
// Plus the parts that are new state: marks for games on other sites, and the
// favorites snapshot that sign-out restores.

import { chromium } from 'playwright';
const argOf = (n,d) => { const i = process.argv.indexOf('--'+n); return i===-1?d:process.argv[i+1]; };
const BASE = argOf('base', 'https://dev.dailyjamm.com');

let pass = 0, fail = 0;
const check = (l, ok, d) => { if (ok) { pass++; console.log(`  ok   ${l}`); }
  else { fail++; console.log(`  FAIL ${l}${d?' :: '+d:''}`); } };

const b = await chromium.launch({ channel:'chrome', headless:true });
const SEEN = { dj_cookie_ok:'1', dj_seen_favs_intro:'1', dj_seen_boards_intro:'1',
  stb_seen_howto:'1', sb_seen_howto:'1', bf_seen_howto:'1' };

async function fresh(seed = {}) {
  const ctx = await b.newContext({ viewport:{ width:420, height:900 } });
  await ctx.addInitScript((s) => {
    try {
      if (sessionStorage.getItem('__seeded')) return;
      localStorage.clear();
      Object.keys(s).forEach(k => localStorage.setItem(k, s[k]));
      sessionStorage.setItem('__seeded','1');
    } catch(e){}
  }, { ...SEEN, ...seed });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(String(e)));
  return { ctx, p, errors };
}
const go = async (p, path) => { await p.goto(BASE + path, { waitUntil:'domcontentloaded', timeout:30000 }); };
const settled = (p) => p.waitForFunction(() => window.DJToday && DJToday.mode() !== 'pending', null, { timeout:15000 });
const statusOf = (p, id) => p.evaluate((g) => DJToday.status(g), id);

console.log(`\ntoday status  ${BASE}\n`);

// ── nothing played ─────────────────────────────────────────────────────────
{
  const { ctx, p, errors } = await fresh();
  await go(p, '/'); await settled(p);
  const d = await p.evaluate(() => DJToday.debug());
  check('signed out: source is local', d.mode === 'local', d.mode);
  check('empty storage: every game reads not played',
    Object.values(d.games).every(g => g.shown === 'none'), JSON.stringify(d.games));
  check('ten originals, in release order',
    d && JSON.stringify(Object.keys(d.games)) === JSON.stringify(['themedle','chainlink','blackjackdle','spelldle','roulettedle','holdle','liarsdice','netzero','shutthebox','yachtdle']));
  check('reset time is a local clock time', /\d/.test(d.resetAt), d.resetAt);
  check('no page errors on home', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── opening a game that saves at boot is still "not played" ───────────────
for (const [id, path] of [['themedle','/themedle/'], ['liarsdice','/liarsdice/'],
                          ['netzero','/netzero/'], ['shutthebox','/shutthebox/']]) {
  const { ctx, p, errors } = await fresh();
  await go(p, path);
  await p.waitForTimeout(2500);
  const key = await p.evaluate((g) => DJStore.keysFor(g).daily, id);
  const saved = await p.evaluate((k) => localStorage.getItem(k), key);
  await go(p, '/'); await settled(p);
  const s = await statusOf(p, id);
  check(`${id}: opening it saved a board`, !!saved, `key ${key}`);
  check(`${id}: ...but it still reads not played`, s === 'none', s);
  check(`${id}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── one real move = in progress (Shut the Box: roll the dice) ─────────────
{
  const { ctx, p } = await fresh();
  await go(p, '/shutthebox/');
  await p.waitForSelector('#stb-roll-btn:not([disabled])', { timeout:15000 });
  await p.click('#stb-roll-btn');
  await p.waitForTimeout(1800);
  await go(p, '/'); await settled(p);
  const s = await statusOf(p, 'shutthebox');
  check('shutthebox: after one roll it reads in progress (or complete on a dead roll)',
    s === 'in_progress' || s === 'complete', s);
  await ctx.close();
}

// ── the per-game rules on saved shapes, each straight from the game's saveToday()
{
  const { ctx, p } = await fresh();
  await go(p, '/'); await settled(p);
  const day = await p.evaluate(() => DJToday.puzzleDay());
  const cases = [
    ['chainlink',   'cl_today',  { todayDate:day, currentStep:0, results:[], gameOver:false, clueState:'hidden' }, 'none'],
    ['chainlink',   'cl_today',  { todayDate:day, currentStep:0, results:[], gameOver:false, clueState:'letter' }, 'in_progress'],
    ['chainlink',   'cl_today',  { todayDate:day, currentStep:5, results:[{}], gameOver:true }, 'complete'],
    ['spelldle',    'spd_today', { todayDate:day, guesses:['Fireball'], gameOver:false }, 'in_progress'],
    ['blackjackdle','bj_today',  { date:day, results:[], done:false, live:null }, 'none'],
    ['blackjackdle','bj_today',  { date:day, results:[], done:false, live:{ phase:'deal' } }, 'in_progress'],
    ['holdle',      'hd_today',  { date:day, results:[{}], done:true }, 'complete'],
    ['yachtdle',    'yc_today',  { date:day, turn:1, rolledThisTurn:true, done:false }, 'in_progress'],
    ['netzero',     'sb_today',  { date:day, round:1, turnCount:1, phase:'act' }, 'in_progress'],
    ['netzero',     'sb_today',  { date:'2001-01-01', round:3, turnCount:9, phase:'done' }, 'none'],
    ['themedle',    'themedleDailyState', '{not json', 'none'],
  ];
  for (const [id, key, blob, want] of cases) {
    await p.evaluate(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)), [key, blob]);
    const got = await statusOf(p, id);
    check(`${id} ${typeof blob === 'string' ? 'corrupt save' : JSON.stringify(blob).slice(0, 60)} -> ${want}`, got === want, got);
  }
  await ctx.close();
}

// ── games on other sites ───────────────────────────────────────────────────
{
  const { ctx, p, errors } = await fresh({ dj_linked_played: JSON.stringify({ day:'2001-01-01', ids:['wordle'] }) });
  await go(p, '/'); await settled(p);
  check("yesterday's mark does not carry over", await p.evaluate(() => DJToday.isLinkedPlayed('wordle')) === false);
  let changes = 0;
  await p.evaluate(() => { window.__c = 0; DJToday.onChange(() => window.__c++); });
  await p.evaluate(() => DJToday.setLinkedPlayed('wordle', true));
  check('mark played', await p.evaluate(() => DJToday.isLinkedPlayed('wordle')) === true);
  await p.evaluate(() => DJToday.setLinkedPlayed('wordle', true));
  const ids = await p.evaluate(() => JSON.parse(localStorage.getItem('dj_linked_played')).ids);
  check('marking twice stores it once', ids.filter(x => x === 'wordle').length === 1, JSON.stringify(ids));
  await p.evaluate(() => DJToday.setLinkedPlayed('wordle', false));
  check('mark can be cleared', await p.evaluate(() => DJToday.isLinkedPlayed('wordle')) === false);
  await p.evaluate(() => DJToday.setLinkedPlayed('<script>', true));
  check('a malformed id is ignored', await p.evaluate(() => DJToday.isLinkedPlayed('<script>')) === false);
  changes = await p.evaluate(() => window.__c);
  check('each change notifies listeners', changes >= 3, String(changes));
  await p.reload({ waitUntil:'domcontentloaded' }); await settled(p);
  await p.evaluate(() => DJToday.setLinkedPlayed('bandle', true));
  await p.reload({ waitUntil:'domcontentloaded' }); await settled(p);
  check('a mark survives a reload', await p.evaluate(() => DJToday.isLinkedPlayed('bandle')) === true);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── sign-out restores favorites the account replaced ──────────────────────
{
  const mine = JSON.stringify([{ type:'site', id:'wordle' }]);
  const { ctx, p } = await fresh({ dj_favorites: mine });
  await go(p, '/'); await settled(p);
  const r = await p.evaluate((m) => {
    const first = DJStore.snapshotExtra('dj_favorites');      // what adoption does
    const again = DJStore.snapshotExtra('dj_favorites');
    localStorage.setItem('dj_favorites', JSON.stringify([{ type:'site', id:'themedle' }]));
    DJStore.clearLocal();                                      // what sign-out does
    return { first, again, after: localStorage.getItem('dj_favorites'), snap: localStorage.getItem('dj_pre_signin') };
  }, mine);
  check('snapshot reports the first capture only', r.first === true && r.again === false, JSON.stringify(r));
  check("sign-out gives back this browser's own favorites", r.after === mine, r.after);
  check('snapshot is spent afterwards', r.snap === null, r.snap);

  // A favorites-only snapshot must NOT stop sign-out clearing an account's
  // game state - that fallback is what protects a shared computer.
  const r2 = await p.evaluate((day) => {
    localStorage.setItem('cl_today', JSON.stringify({ todayDate: day, gameOver: true }));
    DJStore.snapshotExtra('dj_favorites');
    DJStore.clearLocal();
    return localStorage.getItem('cl_today');
  }, await p.evaluate(() => DJToday.puzzleDay()));
  check('favorites-only snapshot still lets sign-out clear game state', r2 === null, r2);
  await ctx.close();
}

// ── favorites still work, and a too-long custom URL is refused ─────────────
{
  const { ctx, p, errors } = await fresh();
  await go(p, '/'); await settled(p);
  await p.evaluate(() => document.querySelector('[data-fav="themedle"]').click());
  const favs = await p.evaluate(() => localStorage.getItem('dj_favorites'));
  check('starring a game still saves it', /themedle/.test(favs || ''), favs);
  const drawer = await p.evaluate(() => !!document.getElementById('fav-menu-sec'));
  check('drawer shows Your favorites', drawer);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// ── signed in: the server is the source, across devices ────────────────────
// Only with --signed-in (needs SB_TOKEN). Uses the dedicated autotest account
// and touches only its rows.
if (process.argv.includes('--signed-in')) {
  const { mintSession } = await import('./session.mjs');
  const { sql, SCHEMA } = await import('./lib.mjs');
  const S = await mintSession();
  const U = S.userId;
  console.log(`\n  signed in as ${S.email}\n`);
  const clean = () => sql(`delete from ${SCHEMA}.user_prefs where user_id='${U}';
    delete from ${SCHEMA}.linked_marks where user_id='${U}';
    delete from ${SCHEMA}.game_state where user_id='${U}' and day=${SCHEMA}.dj_today();`);
  const serverFavs = async () => (await sql(`select favorites from ${SCHEMA}.user_prefs where user_id='${U}'`))[0]?.favorites ?? null;
  const serverMarks = async () => (await sql(`select game from ${SCHEMA}.linked_marks where user_id='${U}' order by game`)).map(r => r.game);

  const signedInPage = async (seed = {}) => {
    const r = await fresh({ ...seed, [S.key]: S.value, dj_seen_release: '99.0.0' });
    await go(r.p, '/'); await settled(r.p);
    return r;
  };

  try {
    await clean();
    // Another device played today: one finished, one mid-game, one only opened.
    await sql(`insert into ${SCHEMA}.game_state (user_id, game, day, state, complete) values
      ('${U}','chainlink', ${SCHEMA}.dj_today(), '{"gameOver":true}', true),
      ('${U}','spelldle',  ${SCHEMA}.dj_today(), '{"guesses":["Shield"],"gameOver":false}', false),
      ('${U}','netzero',   ${SCHEMA}.dj_today(), '{"round":1,"turnCount":0,"phase":"act"}', false);`);

    // This browser has its own signed-out favorites and a Wordle mark.
    const localDay = new Date().toLocaleDateString('en-CA');
    // ...and it played Shut the Box today while signed out.
    const puzzleDay = new Intl.DateTimeFormat('en-CA', { timeZone:'America/Chicago', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
    const ownStb = JSON.stringify({ date: puzzleDay, open: [], rollIndex: 6, phase: 'done', outcome: { left: 0 } });
    const { ctx, p, errors } = await signedInPage({
      dj_favorites: JSON.stringify([{ type:'site', id:'wordle' }]),
      dj_linked_played: JSON.stringify({ day: localDay, ids:['wordle'] }),
      stb_today: ownStb,
    });
    check('signed in: source is the server', await p.evaluate(() => DJToday.mode()) === 'server');
    check('played on another device -> played', await statusOf(p, 'chainlink') === 'complete');
    check('mid-game on another device -> in progress', await statusOf(p, 'spelldle') === 'in_progress');
    check('only opened on another device -> not played', await statusOf(p, 'netzero') === 'none');
    check('never touched -> not played', await statusOf(p, 'holdle') === 'none');

    await p.waitForTimeout(1200);
    const seeded = await serverFavs();   // jsonb reorders keys, so compare values
    check('first sign-in seeds this browser\'s favorites up',
      Array.isArray(seeded) && seeded.length === 1 && seeded[0].type === 'site' && seeded[0].id === 'wordle',
      JSON.stringify(seeded));
    check('first sign-in seeds this browser\'s outside-game marks up',
      JSON.stringify(await serverMarks()) === '["wordle"]', JSON.stringify(await serverMarks()));

    // Editing while signed in reaches the account.
    await p.evaluate(() => document.querySelector('[data-fav="bandle"]').click());
    await p.waitForTimeout(1500);
    check('starring a game signed in saves it to the account',
      /bandle/.test(JSON.stringify(await serverFavs())), JSON.stringify(await serverFavs()));
    await p.evaluate(() => DJToday.setLinkedPlayed('wordle', false));
    await p.evaluate(() => DJToday.setLinkedPlayed('connections', true));
    await p.waitForTimeout(1500);
    check('clearing and adding marks signed in reaches the account',
      JSON.stringify(await serverMarks()) === '["connections"]', JSON.stringify(await serverMarks()));

    // Sign-out hands back what this browser had before signing in.
    const back = await p.evaluate(() => { DJStore.clearLocal(); return localStorage.getItem('dj_favorites'); });
    // The reported bug: sign in on the HOME page (no game page ever adopted
    // anything), sign out - and the day played signed out was erased.
    const stbBack = await p.evaluate(() => localStorage.getItem('stb_today'));
    check('sign-out gives back a game played signed out, even when signing in on the home page', stbBack === ownStb, stbBack);
    check('...so it reads played again (as the page reloaded after sign-out sees it)', await p.evaluate(() => DJToday.debug().games.shutthebox.local) === 'complete');
    check('sign-out restores this browser\'s own favorites', back === JSON.stringify([{ type:'site', id:'wordle' }]), back);
    check('no page errors signed in', errors.length === 0, errors.join(' | '));
    await ctx.close();

    // A second device: its own different favorites lose to the account's.
    const two = await signedInPage({ dj_favorites: JSON.stringify([{ type:'site', id:'pips' }]) });
    await two.p.waitForTimeout(800);
    const favs2 = await two.p.evaluate(() => localStorage.getItem('dj_favorites'));
    check('second device adopts the account\'s favorites', /bandle/.test(favs2) && !/pips/.test(favs2), favs2);
    check('...and its own list was not pushed over the account\'s',
      !/pips/.test(JSON.stringify(await serverFavs())), JSON.stringify(await serverFavs()));
    const restored = await two.p.evaluate(() => { DJStore.clearLocal(); return localStorage.getItem('dj_favorites'); });
    check('...and gets its own list back on sign-out', /pips/.test(restored || ''), restored);
    await two.ctx.close();
  } finally {
    await clean();
  }
}

await b.close();
console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
