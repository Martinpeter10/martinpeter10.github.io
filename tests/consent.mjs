// Consent: no analytics before Accept, on every page.
//
//   node tests/consent.mjs            (serves the working tree as dailyjamm.com)
//
// Analytics only ever run on dailyjamm.com, so testing on dev or localhost
// proves nothing - the hostname gate alone would keep them off. This test
// serves the LOCAL files under https://dailyjamm.com (page.route), so the gate
// is open and only consent stands in the way. Every analytics request is
// ABORTED (recorded, never sent), so nothing reaches Google or Microsoft.
//
// Checks, per page: the banner shows on a first visit; nothing from
// googletagmanager / google-analytics / doubleclick / clarity / bing is even
// requested before a choice; Decline keeps it that way across a reload;
// Accept loads both tools; Global Privacy Control counts as Decline; and the
// "Cookies & your data" panel opens from the drawer and closes on Escape.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = ['/', '/404.html', '/about/', '/blackjackdle/', '/chainlink/', '/holdle/', '/leaderboards/',
  '/liarsdice/', '/netzero/', '/privacy/', '/releases/', '/roulettedle/', '/shutthebox/', '/spelldle/',
  '/terms/', '/themedle/', '/yachtdle/'];
const TRACKERS = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|clarity\.ms|bing\.com|cloudflareinsights/;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) fails++; };

async function context(browser, { gpc = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const seen = [];
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (TRACKERS.test(u.hostname)) { seen.push(u.hostname); return route.abort(); }
    if (u.hostname === 'dailyjamm.com') {
      let p = decodeURIComponent(u.pathname);
      if (p.endsWith('/')) p += 'index.html';
      try {
        const body = await readFile(path.join(ROOT, p));
        return route.fulfill({ body, contentType: TYPES[path.extname(p)] || 'application/octet-stream' });
      } catch { return route.fulfill({ status: 404, body: 'nf' }); }
    }
    if (u.hostname.endsWith('supabase.co') || u.hostname === 'accounts.google.com') return route.abort();
    return route.continue();   // Tailwind CDN
  });
  if (gpc) await ctx.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true }));
  // Keep the one-time intros out of the way; they are not under test here.
  await ctx.addInitScript(() => {
    ['dj_seen_favs_intro', 'dj_seen_boards_intro', 'td_seen_howto', 'cl_seen_howto', 'spd_seen_howto', 'bj_seen_howto',
     'rl_seen_howto', 'hd_seen_howto', 'bf_seen_howto', 'sb_seen_howto', 'stb_seen_howto', 'yc_seen_howto']
      .forEach((k) => { if (!localStorage.getItem(k)) localStorage.setItem(k, '1'); });
    if (!localStorage.getItem('dj_seen_release')) localStorage.setItem('dj_seen_release', '99.0.0');
  });
  return { ctx, seen };
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });

for (const p of PAGES) {
  const { ctx, seen } = await context(browser);
  const page = await ctx.newPage();
  await page.goto('https://dailyjamm.com' + p, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const banner = await page.locator('#dj-consent').isVisible();
  ok(banner, `${p}: banner shows on a first visit`);
  ok(seen.length === 0, `${p}: no analytics requested before a choice${seen.length ? ' (' + [...new Set(seen)] + ')' : ''}`);
  await ctx.close();
}

{ // Decline sticks across a reload.
  const { ctx, seen } = await context(browser);
  const page = await ctx.newPage();
  await page.goto('https://dailyjamm.com/holdle/', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Decline' }).click();
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
  ok(!(await page.locator('#dj-consent').isVisible()), 'Decline: banner gone after reload');
  ok(seen.length === 0, 'Decline: still no analytics after reload');
  await ctx.close();
}

{ // Accept loads both tools, and the banner does not come back.
  const { ctx, seen } = await context(browser);
  const page = await ctx.newPage();
  await page.goto('https://dailyjamm.com/', { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Accept' }).click();
  await page.waitForTimeout(1500);
  ok(seen.some((h) => /googletagmanager/.test(h)), 'Accept: Google Analytics requested');
  ok(seen.some((h) => /clarity/.test(h)), 'Accept: Clarity requested');
  await page.goto('https://dailyjamm.com/themedle/', { waitUntil: 'load' }); await page.waitForTimeout(800);
  ok(!(await page.locator('#dj-consent').isVisible()), 'Accept: banner stays gone on the next page');
  await ctx.close();
}

{ // Global Privacy Control = Decline, without asking.
  const { ctx, seen } = await context(browser, { gpc: true });
  const page = await ctx.newPage();
  await page.goto('https://dailyjamm.com/', { waitUntil: 'load' }); await page.waitForTimeout(1200);
  ok(!(await page.locator('#dj-consent').isVisible()) && seen.length === 0, 'GPC: no banner, no analytics');
  await ctx.close();
}

{ // The panel: from the drawer, Escape closes it, focus comes back.
  const { ctx } = await context(browser);
  const page = await ctx.newPage();
  await page.goto('https://dailyjamm.com/about/', { waitUntil: 'load' }); await page.waitForTimeout(800);
  const item = page.locator('#drawer [data-consent-open]');
  ok(await item.count() === 1, 'drawer has "Cookies & your data"');
  await item.focus(); await page.keyboard.press('Enter');
  ok(await page.locator('.dj-cpanel.is-open').isVisible(), 'panel opens from the drawer');
  ok(await page.getByRole('button', { name: 'Clear DailyJamm data on this device' }).isVisible(), 'panel offers clearing this device');
  await page.keyboard.press('Escape');
  ok(!(await page.locator('.dj-cpanel.is-open').count()), 'Escape closes the panel');
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
