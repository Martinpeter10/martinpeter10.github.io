// "Your <year> in DailyJamm" on the leaderboards page - seasonal (Dec 1 -
// Jan 15, first in 2027), previewable on dev with ?yearreview=YYYY.
//
//   node yearreview.mjs                       # needs SB_TOKEN; dev by default
//   node yearreview.mjs --base http://localhost:8080
//
// Seeds a small, KNOWN year for the autotest account - scores rows for our
// games and linked_marks for other sites - then checks the page states it
// exactly through the dev preview: totals, streaks, most-played order, a
// highlight, the 12 calendar months. Also: the teaser between seasons, the
// season dates, hidden signed out, no sideways scroll on a phone. Touches
// only the autotest account and removes what it adds.

import { chromium } from 'playwright';
import { mintSession } from './session.mjs';
import { sql, SCHEMA } from './lib.mjs';
const argOf = (n, d) => { const i = process.argv.indexOf('--' + n); return i === -1 ? d : process.argv[i + 1]; };
const BASE = argOf('base', 'https://dev.dailyjamm.com');
// The ?yearreview preview works on dev and localhost only (by design), so the
// review's own contents can only be checked there. On tst and prod this suite
// checks what IS true there: the teaser between seasons, the season dates, and
// hidden when signed out.
const PREVIEW = /localhost|127\.0\.0\.1|dev\.dailyjamm\.com|dailyjammdev\./.test(BASE);

let pass = 0, fail = 0;
const check = (l, ok, d) => { if (ok) { pass++; console.log(`  ok   ${l}`); }
  else { fail++; console.log(`  FAIL ${l}${d ? ' :: ' + d : ''}`); } };

const S = await mintSession();
const U = S.userId;
const clean = () => sql(`delete from ${SCHEMA}.scores where user_id='${U}' and detail->>'seed'='yr';
                         delete from ${SCHEMA}.linked_marks where user_id='${U}';`);
console.log(`\nyear review  ${BASE}  as ${S.email}${PREVIEW ? '' : '  (no preview here: teaser, season and signed-out checks only)'}\n`);

await clean();
// Days 1-3 ago: Themedle each day (3 plays), a perfect Chain Link 1 day ago,
// Wordle marked 1 and 2 days ago. 6 plays over 3 consecutive days ending
// yesterday. Plus one Themedle 400 days ago: lifetime only, outside the year.
// (Run in the first days of January and "3 days ago" spans two years.)
const T = `${SCHEMA}.dj_today()`;
await sql(`insert into ${SCHEMA}.scores (user_id, game, day, score, detail) values
  ('${U}','themedle', ${T} - 1, 2, '{"seed":"yr"}'),
  ('${U}','themedle', ${T} - 2, 4, '{"seed":"yr"}'),
  ('${U}','themedle', ${T} - 3, 1, '{"seed":"yr"}'),
  ('${U}','themedle', ${T} - 400, 6, '{"seed":"yr"}'),
  ('${U}','chainlink', ${T} - 1, 20, '{"seed":"yr"}')
  on conflict do nothing;
  insert into ${SCHEMA}.linked_marks (user_id, day, game) values
  ('${U}', ${T} - 1, 'wordle'), ('${U}', ${T} - 2, 'wordle') on conflict do nothing;`);

const b = await chromium.launch({ channel: 'chrome', headless: true });
const YEAR = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric' }).format(new Date()));
async function open(width, signedIn, query = '?yearreview=' + YEAR) {
  const ctx = await b.newContext({ viewport: { width, height: 900 } });
  await ctx.addInitScript(([k, v]) => {
    if (sessionStorage.getItem('x')) return;
    localStorage.clear();
    localStorage.setItem('dj_consent', 'no'); ['dj_seen_favs_intro', 'dj_seen_boards_intro'].forEach((x) => localStorage.setItem(x, '1'));
    localStorage.setItem('dj_seen_release', '99.0.0');
    if (k) localStorage.setItem(k, v);
    sessionStorage.setItem('x', '1');
  }, signedIn ? [S.key, S.value] : [null, null]);
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE + '/leaderboards/' + query, { waitUntil: 'networkidle', timeout: 30000 });
  await p.waitForTimeout(2500);
  return { ctx, p, errors };
}

try {
  if (PREVIEW) {
    const { ctx, p, errors } = await open(1440, true);
    const r = await p.evaluate(() => {
      const root = document.getElementById('lb-year');
      const tiles = {};
      root.querySelectorAll('.yr-tile').forEach((t) => { tiles[t.querySelector('.yr-tile-l').textContent] = t.querySelector('.yr-tile-v').textContent; });
      return {
        hidden: root.hidden,
        title: root.querySelector('.yr-title')?.textContent,
        monthLabels: [...root.querySelectorAll('.yr-months .yr-col-l')].map((x) => x.textContent).join(''),
        life: root.querySelector('.yr-life')?.textContent,
        tiles,
        most: [...root.querySelectorAll('.yr-most-row')].map((li) => li.querySelector('.yr-most-name').textContent + '=' + li.querySelector('.yr-count').textContent),
        chain: [...root.querySelectorAll('.yr-hl-card')].find((c) => /Chain Link/.test(c.textContent))?.textContent,
        months: root.querySelectorAll('.yr-months .yr-col').length,
      };
    });
    check('dev preview: the review is shown', r.hidden === false);
    check('it is titled with the calendar year', r.title === `Your ${YEAR} in DailyJamm`, r.title);
    check('lifetime counts every game ever recorded', /^7 daily games played since /.test(r.life || ''), r.life);
    check('the year: games played', r.tiles['Games played'] === '6', JSON.stringify(r.tiles));
    check('the year: days played', r.tiles['Days played'] === '3', r.tiles['Days played']);
    check('games per day played', r.tiles['Games per day'] === '2', r.tiles['Games per day']);
    check('longest streak', r.tiles['Longest streak'] === '3', r.tiles['Longest streak']);
    check('a run that reached yesterday is still current', r.tiles['Current streak'] === '3', r.tiles['Current streak']);
    check('most played, ours and other sites together, in order',
      JSON.stringify(r.most) === JSON.stringify(['Themedle=3 games', 'Wordle=2 games', 'Chain Link=1 game']), JSON.stringify(r.most));
    check('a highlight uses the game\'s own terms', /20 \/ 20/.test(r.chain || '') && /Perfect games\s*1/.test(r.chain || ''), r.chain);
    check('exactly 12 month bars, January to December', r.months === 12 && r.monthLabels === 'JanFebMarAprMayJunJulAugSepOctNovDec', r.monthLabels);
    check('no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  if (PREVIEW) {
    const { ctx, p } = await open(375, true);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check('phone: no sideways scroll', over <= 1, `${over}px`);
    await ctx.close();
  }
  {
    // No preview parameter: today's real season. Before Dec 2027 (or between
    // seasons) that is the one-line teaser and no RPC.
    const { ctx, p } = await open(1440, true, '');
    const t = await p.evaluate(() => {
      const root = document.getElementById('lb-year');
      const cal = DJYear.openYear, nx = DJYear.nextYear;
      return {
        hidden: root.hidden, teaser: root.querySelector('.yr-teaser-line')?.textContent, panel: !!root.querySelector('.yr-title'),
        season: [cal([2027, 11, 30]), cal([2027, 12, 1]), cal([2028, 1, 15]), cal([2028, 1, 16]), cal([2026, 12, 15])].join(','),
        next: [nx([2026, 12, 15]), nx([2027, 3, 1]), nx([2028, 1, 20]), nx([2028, 12, 20])].join(','),
      };
    });
    const live = YEAR >= 2027 && (new Date().getMonth() === 11 || (new Date().getMonth() === 0 && new Date().getDate() <= 15));
    if (!live) {
      check('between seasons: a one-line teaser, not the review', !t.hidden && /in DailyJamm arrives/.test(t.teaser || '') && !t.panel, t.teaser);
    }
    check('season: Dec 1 - Jan 15, for that calendar year', t.season === ',2027,2027,,2026', t.season);
    check('the teaser promises the right year (never before 2027)', t.next === '2027,2027,2028,2029', t.next);
    await ctx.close();
  }
  if (PREVIEW) {
    // Chip chart: two Holdle days (+300, then -100) read as a running total
    // of +200, one line, and the phone page still does not scroll sideways.
    await sql(`insert into ${SCHEMA}.scores (user_id, game, day, score, detail) values
      ('${U}','holdle', ${T} - 2, 300, '{"seed":"yr"}'), ('${U}','holdle', ${T} - 1, -100, '{"seed":"yr"}')
      on conflict do nothing;`);
    for (const w of [1440, 375]) {
      const { ctx, p, errors } = await open(w, true);
      const c = await p.evaluate(() => {
        const f = document.querySelector('.yr-chips');
        return f && { lines: f.querySelectorAll('path.yr-line').length, legend: f.querySelector('.yr-legend').textContent,
                      rows: f.querySelectorAll('table tr').length, over: document.documentElement.scrollWidth - innerWidth };
      });
      check(`${w}px: chip chart, one line per casino game played`, c && c.lines === 1, JSON.stringify(c));
      check(`${w}px: ...legend shows the running total`, c && /Holdle\+200/.test(c.legend), c && c.legend);
      check(`${w}px: ...a table of the same numbers, and no sideways scroll`, c && c.rows > 1 && c.over <= 1, JSON.stringify(c));
      check('no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  if (PREVIEW) {
    // Playlist size: the test account's own count; the average appears only
    // once at least 5 OTHER players have a playlist (kept anonymous).
    const before = await sql(`select favorites from ${SCHEMA}.user_prefs where user_id='${U}'`);
    await sql(`insert into ${SCHEMA}.user_prefs (user_id, favorites) values ('${U}', '[{"type":"site","id":"themedle"},{"type":"site","id":"wordle"},{"type":"site","id":"holdle"}]')
               on conflict (user_id) do update set favorites = excluded.favorites`);
    const others = (await sql(`select count(*)::int as n from ${SCHEMA}.user_prefs where user_id <> '${U}' and jsonb_typeof(favorites)='array' and jsonb_array_length(favorites) > 0`))[0].n;
    try {
      const { ctx, p } = await open(1440, true);
      const t = await p.evaluate(() => { const x = [...document.querySelectorAll('#lb-year .yr-tile')].find((e) => /On your playlist/.test(e.textContent));
        return x && { v: x.querySelector('.yr-tile-v').textContent, n: x.querySelector('.yr-tile-n')?.textContent || '' }; });
      check('playlist tile: how many games are on yours', t && t.v === '3 games', JSON.stringify(t));
      check(others >= 5 ? '...compared with the average player' : `...no average yet (${others} other players have one; it needs 5)`,
        t && (others >= 5 ? /average player: [0-9.]+/.test(t.n) : t.n === ''), JSON.stringify(t));
      await ctx.close();
    } finally {
      if (before.length) await sql(`update ${SCHEMA}.user_prefs set favorites = '${JSON.stringify(before[0].favorites).replace(/'/g, "''")}' where user_id='${U}'`);
      else await sql(`delete from ${SCHEMA}.user_prefs where user_id='${U}'`);
    }
  }
  {
    const { ctx, p } = await open(1440, false);
    check('signed out: no review (the sign-in bar is the page)', await p.evaluate(() => document.getElementById('lb-year').hidden));
    await ctx.close();
  }
} finally {
  await clean();
  await b.close();
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
