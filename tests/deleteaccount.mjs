// Self-serve account deletion, end to end, through the real UI.
//
//   SB_TOKEN=... node tests/deleteaccount.mjs [--base https://tst.dailyjamm.com] [--schema app_tst]
//
// Uses a THROWAWAY account (deletetest@dailyjamm.invalid), never the shared
// autotest one: this test destroys the account it runs as. It signs in with a
// minted session, opens the profile, presses Delete account, types the
// username, confirms, and then checks the database: no auth user, no profile,
// no sessions - and that the page ends up signed out.
import { chromium } from 'playwright';
import { mintSession } from './session.mjs';
import { argOf, sql } from './lib.mjs';

process.env.DJ_TEST_EMAIL = 'deletetest@dailyjamm.invalid';
const BASE = argOf('base', 'https://tst.dailyjamm.com');
const SCHEMA = argOf('schema', 'app_tst');
process.env.DJ_SCHEMA = SCHEMA;

let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) fails++; };

const s = await mintSession();
await sql(`insert into ${SCHEMA}.profiles (id, username, username_key) values ('${s.userId}', 'DelTest', 'deltest')
           on conflict (id) do update set username = 'DelTest', username_key = 'deltest'`);
await sql(`insert into ${SCHEMA}.user_prefs (user_id, favorites) values ('${s.userId}', '[]'::jsonb) on conflict do nothing`).catch(() => {});

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext();
await ctx.addInitScript(([k, v]) => {
  if (!sessionStorage.getItem('dj_t')) { localStorage.setItem(k, v); sessionStorage.setItem('dj_t', '1'); }
  localStorage.setItem('dj_consent', 'no');
  ['dj_seen_favs_intro', 'dj_seen_boards_intro'].forEach((x) => localStorage.setItem(x, '1'));
  localStorage.setItem('dj_seen_release', '99.0.0');
}, [s.key, s.value]);
const page = await ctx.newPage();
const rpcs = [];
page.on('request', (r) => { if (/\/rpc\/delete_my_account/.test(r.url())) rpcs.push(r.method()); });
await page.goto(BASE + '/about/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);

await page.locator('#dj-account-btn').click();
await page.getByRole('button', { name: 'Delete account' }).click();
const go = page.getByRole('button', { name: 'Delete my account forever' });
ok(await go.isDisabled(), 'confirm button disabled until the username is typed');
await page.locator('#dj-acct-del-input').fill('deltest');
ok(await go.isEnabled(), 'typing the username (any case) enables it');
await go.click();
await page.waitForTimeout(4500);   // the page reloads itself after deleting
ok(rpcs.includes('POST'), 'delete_my_account was called');
const done = await page.locator('#dj-acct-body').textContent().catch(() => '');
ok(/has been deleted/.test(done || ''), 'after the reload, the page confirms the deletion');

const [row] = await sql(`select
  (select count(*) from auth.users where id = '${s.userId}') users,
  (select count(*) from ${SCHEMA}.profiles where id = '${s.userId}') profiles,
  (select count(*) from auth.sessions where user_id = '${s.userId}') sessions`);
ok(+row.users === 0 && +row.profiles === 0 && +row.sessions === 0,
   `database: user ${row.users}, profile ${row.profiles}, sessions ${row.sessions} (all should be 0)`);

const signedIn = await page.evaluate(() => !!(window.DJAccount && DJAccount.signedIn()));
ok(!signedIn, 'signed out after the reload');
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
