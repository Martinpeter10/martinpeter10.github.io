# DailyJamm - Project Instructions

## What This Is
DailyJamm (dailyjamm.com) is a daily games hub hosted on GitHub Pages. It features original custom-built games, curates links to external daily games, and lets players build their own ordered favorites list (heart any game or add custom links; see Favorites System below). Since v4.0.0 the home page is "today's mix" - see Home Page Structure. Dark-mode-only and mobile-first.

**Playing needs no account and no network.** localStorage is still the working store and every game
runs exactly as it always did signed out. Since v3.5.0 there is also a **Supabase backend** behind
it: sign in and the server owns your game state, chip stacks, lifetime stats and leaderboard
scores, with localStorage acting as the cache that lets a game paint synchronously. See Game State,
Leaderboards and Account System below.

## Domain & Hosting
- Domain: `dailyjamm.com` (CNAME file)
- Hosting: GitHub Pages (static HTML, no build step), deployed from `main`
- Test environment: Cloudflare Worker `dailyjammtest` from the `tst` branch, at **tst.dailyjamm.com** and `dailyjammtest.*.workers.dev`; dev environment: worker `dailyjammdev` from the `dev` branch, at **dev.dailyjamm.com** and `dailyjammdev.*.workers.dev`. Both hostnames work for each - anything matching on hostname must handle both.
- No framework - vanilla HTML/CSS/JS + Tailwind CDN on game pages

## Release Workflow (dev -> tst -> prod, with approval gates)

| Env | Branch | Hosting | Purpose |
|---|---|---|---|
| Dev | `dev` | Cloudflare Worker `dailyjammdev` | Integration playground: ALL in-progress work merged together. Never merged forward. |
| Test | `tst` | Cloudflare Worker `dailyjammtest` | Exactly ONE approved release candidate at a time - friends play-test exactly what is about to ship |
| Prod | `main` | GitHub Pages (dailyjamm.com) | Live site |

**Golden rules (Claude MUST follow these):**
1. **Everything starts in dev.** ALL work - new games, features, and fixes - is built on a branch off `tst` and merged into `dev` first. Never build or verify anything directly on `tst` or `main`.
2. **Confirm the target environment.** If a request does not clearly state which environment it applies to, ASK ("Is this for dev, or are we promoting to test/prod?") before pushing anywhere. Never assume a change or a test request implies promotion.
3. **Approval gate 1 (dev -> tst):** merging anything into `tst` requires the user's explicit approval of that specific item, given after it has been verified on the dev site. When asking for this approval, name exactly what would ship to test. `tst` holds only the one release candidate currently being play-tested - never stack unapproved work on it.
4. **Approval gate 2 (tst -> main):** merging `tst` into `main` (prod release) requires a second explicit approval after the playtest. Never push release work directly to `main`.

**New games / large features:**
1. Branch from `tst`: `git checkout tst && git checkout -b game/<slug>`
2. Build the game on its branch; merge the branch into `dev` (`git checkout dev && git merge game/<slug> && git push`) whenever you want it visible on the dev site
3. Games ship independently: when the user approves ONE game for testing (gate 1), merge its `game/<slug>` branch (not `dev`) into `tst`; after the playtest is approved (gate 2), merge `tst` into `main`
4. `dev` is disposable - if it gets tangled, rebuild it from `tst` plus the active game branches (`git branch -f dev tst` then re-merge each `game/*`)

**Small fixes/features:** branch from `tst` (`fix/<slug>`), merge the branch into `dev`, and verify on the dev site - same as large work, same two approval gates to reach `tst` and then `main`. Hotfix exception: a trivial, urgent production fix may go straight to `main` only with the user's explicit approval, and still verify it locally first.

Cloudflare setup: both Worker projects are connected to this repo via Workers Builds and configured by `wrangler.jsonc` (+ `.assetsignore` to keep `.git` and non-site files out of the upload). The test project deploys the `tst` branch as worker `dailyjammtest` (name from wrangler.jsonc); the dev project deploys the `dev` branch with deploy command `npx wrangler deploy --name dailyjammdev` (the `--name` override keeps it from clobbering the test worker). **Non-production branch builds are disabled on BOTH projects** - each project builds and deploys only its own branch. If a worker ever serves the other branch's content, re-check that dashboard setting, then push an empty commit to the affected branch to redeploy the correct content.

Notes:
- Google Analytics is **hostname-gated**: `gtag('config', ...)` only fires when `location.hostname === 'dailyjamm.com'`, so test/dev/local traffic never pollutes analytics. Preserve this gate when adding GA snippets to new pages.
- The test site is a full copy of the `tst` branch with its own localStorage (separate from prod), and Cloudflare serves it with `X-Robots-Tag: noindex` so it is not indexed.
- Do not push half-finished work to `tst` while a playtest is in progress (half-finished work belongs on `dev` / game branches).

## Branding & Theme (v4.0.0 "Mixtape")
- **Tokens** live at the top of `styles.css` as `--dj-*`: `--dj-bg:#0a0a0b` (page), `--dj-bg-deep:#000` (desktop canvas), `--dj-panel:#121214`, `--dj-panel-2:#1a1a1d`, `--dj-panel-3:#1e1e22`, `--dj-line:#26262b`, `--dj-ink:#f2f2f2`, `--dj-muted:#8e8e95`, `--dj-muted-2:#b3b3ba`, `--dj-brand:#2ecc71` (the ONE key colour, ink `#062814`), `--dj-heart:#ff5e7e`, `--dj-new:#ffc93c`, plus `--sleeve-1..7` (+`-ink`) for record sleeves. The old `--panel/--brand/--muted/--line` names still resolve to these.
- **No gradients anywhere.** Hard-stop patterns are fine (card-back stripes, a slider's filled/unfilled split) because they read as flat colour; anything that blends is not.
- **Fonts are self-hosted** in `/assets/fonts/` (CSP `font-src 'self'`): **Syne 700-800** for display and **DM Sans 400-700** for everything else (`--dj-font-body`). **Syne is a WIDE face and is used ONLY where named explicitly** - the logo, the home hero, disc badges, sleeve letters. **Disc headings are DM Sans**: Syne's g and y end in a flat cut that reads as clipped at heading size. It is NOT applied to `h1`/`h2` globally: in-game headings like Themedle's "Game Over" and every modal title read as stretched in it. Syne is preloaded on every page, and its fallback is the narrow system face, not Arial Black - a wide fallback pushed Holdle's account button off a 375px screen until the font arrived. Both are variable fonts, one woff2 each. Syne stops at 800, so `tw-config.js` maps Tailwind's `font-black` to 800 - a 900 would be faked wider by the browser.
- **Logo**: "DailyJamm" in Syne, in the brand green `--dj-brand` (header and sidebar alike). No gradient.
- **Game pages are restyled through `/assets/js/tw-config.js`**, loaded synchronously right after the Tailwind CDN tag. It redefines the six colour families the games use (gray, green, emerald, purple, yellow, red) onto the palette, so `bg-gray-800` everywhere becomes `--dj-panel-2` without touching a class. A new game page must load it.
- **Favicon**: round headphones "dj" logo, green #2ECC71 on a plain round #0B1A22 disc (no outer ring; apple-touch and maskable are full-bleed squares). Source: /assets/img/favicon.svg. Every page carries the four icon/manifest links (see the head template); `/site.webmanifest` points at the app icons.
- **Theme color meta**: `#0a0a0b`.
- **Game art is GENERATED, coloured by genre family**: `python3 -I tools/build.py` writes `/assets/img/covers/<game-id>.svg` for all 31 games from `tools/art.json` - a flat tile in the family colour with the game's icon (the icons from the v3 site, recoloured). Seven families: Music `#ff5e9a`, Word puzzles `#2f6bff` (the "Word puzzle" genre - it was "Words", which read oddly as a category), Cards & casino `#2ec4b6`, Dice `#ffc93c`, Trivia `#c9a8ff`, Logic & numbers `#ff7a2e` (Logic, Prices, Sizes, Food), Screen `#f2ead8` (Movies, Video games, Colors, Crafting); `genres` in art.json maps each catalog genre to one, and the build fails on an unmapped genre. **Ours are the illustrated album covers**, kept as sources in `tools/covers/<id>.svg`: the build swaps each one's own background and pattern colour (`covers` in art.json) for its family colour, and `swap` moves any part that would vanish on the new background. **Other sites' are icon tiles on record sleeves** (a record sliding out the right edge, `.dj-cover.is-sleeve`), so a game on someone else's site never looks like ours. Never hand-edit a cover - change art.json and rebuild. Custom links keep the CSS sleeve (`--sleeve-1..7`) with their chosen icon. Seven hues cannot all separate under colour blindness; the icon and the genre text beside every tile carry identity, so colour is never the only cue.

## Writing Style
- **No em dashes**: Never use em dashes (—) in any public-facing text (game pages, release notes, about, privacy, terms, etc.). Use a regular hyphen with spaces around it (` - `) instead.
- **No en dashes as separators**: En dashes (–) are acceptable only for numeric ranges (e.g. "50–100 chips", "60–120 ft"). Do not use them as sentence separators.
- This applies to all HTML content, release notes, card descriptions, modal copy, and any other player-visible text.

---

## Checklist: Adding a New Custom Game

When building or adding a new game to DailyJamm, complete ALL of the following steps:

### 1. Create the Game Directory & Page
- Create `/<game-slug>/index.html`
- Follow the existing game page structure (see Chain Link or Themedle as templates)
- Title format: `Game Name | DailyJamm`
- Open the page with `<html lang="en" class="dj-game">`. That class turns off double-tap zoom on phones (`touch-action: manipulation` in `styles.css`), so quick taps on game controls don't zoom the page. Pinch-to-zoom stays on for low-vision players: never add `user-scalable=no` or `maximum-scale` to the viewport.

### 2. Required `<head>` Tags (copy from existing game page and update)
Every game page MUST include all of these in the `<head>`:

```html
<!-- Viewport & charset -->
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">

<!-- SEO -->
<title>Game Name | DailyJamm</title>
<meta name="description" content="Play Game Name on DailyJamm - [game description].">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://dailyjamm.com/<game-slug>/">
<link rel="icon" href="/assets/img/favicon.ico?v=2" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg?v=2">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=2">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/assets/css/styles.css">

<!-- Open Graph -->
<meta property="og:site_name" content="DailyJamm" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://dailyjamm.com/<game-slug>/" />
<meta property="og:title" content="Game Name | DailyJamm" />
<meta property="og:description" content="[Short game description for social sharing]" />
<meta property="og:image" content="/assets/img/favicon.png" />

<!-- iOS / Theme -->
<meta name="theme-color" content="#0a0a0b" />
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0b" />
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#0a0a0b" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

<!-- Security headers -->
<meta name="referrer" content="strict-origin-when-cross-origin" />
<!-- Copy this from an existing page rather than from here, and diff it against one.
     It is long because it carries Supabase, Clarity and Google Identity Services as
     well as analytics, and every entry is load-bearing. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://cdn.tailwindcss.com https://*.clarity.ms https://accounts.google.com; style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://accounts.google.com; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://stats.g.doubleclick.net https://www.googletagmanager.com https://*.clarity.ms https://accounts.google.com; font-src 'self' https://cdn.tailwindcss.com; frame-src https://accounts.google.com;" />

<!-- NO analytics in the markup. Google Analytics and Microsoft Clarity are injected by
     /assets/js/consent.js, and only after the player presses Accept (see "Cookie Consent
     & Analytics Gating"). Never add a gtag.js or Clarity <script> tag to a page: a static
     tag loads before consent, which is exactly what the Dec 2026 privacy patch removed. consent.js is the
     FIRST of the deferred shared scripts on every page, 404.html included. -->

<!-- Tailwind CDN -->
<script src="https://cdn.tailwindcss.com"></script>

```

> **Note on Themedle** (`media-src`): Themedle's clips are NOT in the repo. They live in the Cloudflare R2 bucket `themedle`, served at `https://audio.dailyjamm.com/<file>.mp3`, so Themedle's CSP carries `media-src https://audio.dailyjamm.com;`. Upload with `node tools/r2-upload.mjs themedle <dir>` (keys from the Keychain: `dailyjamm-r2-endpoint`, `dailyjamm-r2-access-key-id`, `dailyjamm-r2-secret-key`). Clips are trimmed to 15 seconds, the longest the game plays (`ffmpeg -t 15 -map 0:a -map_metadata -1 -c copy`).

### 3. Header + Drawer / Sidebar (must be identical on every page)

**CRITICAL:** All header and drawer CSS lives exclusively in `/assets/css/styles.css`. Never define `.site-header`, `.site-brand`, `.hamburger`, `.hamburger-box`, `.hamburger-line`, `.backdrop`, `.drawer`, `.drawer-*`, `.menu-sec`, `.menu-title`, `.menu-link` or `.fav-*` inline in any page's `<style>` block.

Every page uses this header - no Tailwind classes on the `<header>` or brand link, and **no inner wrapper div**:

```html
<header class="site-header">
  <button class="hamburger" aria-label="Open menu" onclick="toggleMenu()">
    <span class="hamburger-box">
      <span class="hamburger-line"></span>
      <span class="hamburger-line"></span>
      <span class="hamburger-line"></span>
    </span>
  </button>
  <a href="/" class="site-brand">DailyJamm</a>
  <div class="flex-1"></div>
  <!-- stats + help buttons go here (game pages only) -->
</header>
<div class="backdrop" id="backdrop" onclick="closeMenu()"></div>
<nav id="drawer" class="drawer" aria-label="Site"></nav>   <!-- GENERATED, see below -->
```

**One element, two layouts.** Under 1024px `#drawer` is an off-canvas drawer opened by the menu button (Escape, the close button and the backdrop close it; focus moves in and back). At 1024px and wider the same element is a **permanent left sidebar**: `--dj-side` becomes 306px, the menu button and backdrop are hidden, the header becomes the strip across the top of the main panel **and scrolls away with the page** (`position:absolute` - pinned, it left an empty band with three icons over scrolling content; fixed game boards never scroll, so their header stays put), and the logo in the header is hidden because the sidebar carries it. The main panel is painted by `body::before`, so no page needs a wrapper. **Every fixed game board reads `left: var(--dj-side)` and `top: 64px` on desktop from one rule in `styles.css`** - a new fixed board must be added to that selector list or the sidebar will cover it.

**The drawer markup is GENERATED - never edit it by hand.** `python3 -I tools/build.py` rewrites `<nav id="drawer">` on every page from `/assets/js/catalog.js` (and the home page's static Disc 1 / Disc 2 rows and hero script); `--check` exits 1 if any page drifted (and `tests/curated.mjs` fails).

**The sidebar must not move while a page loads.** It used to jump ~270px when favorites.js inserted "Your favorites" after first paint. Three things prevent it, all needed: `catalog.js` + `favorites.js` load as **blocking** scripts straight after `</nav>` (not deferred in `<head>`), and favorites.js draws the section the moment it runs; an inline script in the empty `#fav-menu-sec` slot **reserves its exact height** from the saved count, because a browser can paint while waiting for a blocking script (Tailwind pages are slow to start); and every part of that section has a **fixed height** in styles.css (118px empty, 74 + 42 per row) so the reservation is exact. The slot is written in its final place - above our games - so nothing ever moves it; an earlier version kept an empty playlist below our games and jumped it up on the first heart. The drawer sets its own `line-height:1.5` - inherited, it was 8px different on the home page (no Tailwind) and the sidebar hopped between pages. Order:

1. Logo + close button
2. Home, Leaderboards
3. **Your playlist** (the favorites; the heading says playlist) - **always here, empty or not**, matching the home page where it always comes first (an empty one shows the "tap the heart" hint). NOT in the markup; `favorites.js` fills the empty `#fav-menu-sec` slot at runtime (it is per player). Each track is **a plain `menu-link`, one 40px line like our games' links**: a 24px cover, the name (+ arrow for other sites) and the same status mark as our games (a check or a half circle, icon only in the sidebar, with the word as CSS alt text). **No drag handles and no x in the sidebar** - reordering and removing are the home page playlist's job, which has the room. "+ Add your own link" stays, since it is the only way to add one from a game page.
4. **DailyJamm originals** (each link has `data-game`, and `today.js` adds `data-status` so the sidebar shows Played / In progress).
5. **Daily games we love** (each link has `data-linked`, so following it marks it played; `today.js` gives a marked one the same Played note)
6. **Info** (About / Releases / Terms / Privacy) - always last

**Every section heading shows how many games it holds** on the right (`.menu-count`, written by `tools/build.py` from the catalog; the playlist's is `.fav-count`). The home page's disc notes say the same ("Made by us · 10 games · ...", `#side-b-total`). Each section heading is coloured with a small ring before it (`--menu-accent`): originals green, favorites pink, games we love yellow, Info grey, with a hairline between sections. **The home page's disc badges use the same three colours** (playlist pink, Disc 1 green, Disc 2 yellow), so a section reads the same in both places. The ring and hairline are drawn so they add no height - the favorites slot's reserved height must stay exact.

`tools/` is excluded from both deploys (`.assetsignore`, `_config.yml`).

Every page loads the shared scripts in this order, all `defer`: `consent.js` -> `menu.js` -> `catalog.js` -> `favorites.js` -> `vendor/supabase.js` -> `dj-config.js` -> `account.js` -> (`globalstats.js`) -> `store.js` -> `today.js` -> (`home.js` on the home page) -> `notify.js`.

### 4. Header Buttons — Stats & Instructions (REQUIRED on every game page)

Every game page **must** have two icon buttons in the **top-right of the fixed header**, to the left of the hamburger menu area. The standard order is: **Stats button** (bar-chart icon) → **? button** (How to Play), both sitting after the `<div class="flex-1"></div>` spacer.

Two further controls sit to the right of both, and **neither is written into the page** - they are
injected at runtime. Do not hardcode either one anywhere. Full order as rendered:
**stats → help → bell → account**.

- The **account button** is injected by `account.js` and is always present (when the backend is reachable).
- The **release bell** is injected by `notify.js` and is **always present**. Only its glow is
  conditional. Do not make it conditional on unread state - a control that appears and disappears
  shifts the buttons beside it and is harder to find a second time.

**Header width at 375px is the real constraint.** Five controls plus the brand are tight, which is
why `styles.css` shrinks the buttons under 420px and tightens padding and gaps under 400px.
**Holdle has a sixth** - its opponent guide - and at 375px that pushed the account button 9px off
the right edge where it could not be tapped. Space was reclaimed from padding and gaps, not from
the buttons: they are already 30px and shrinking a tap target to fit one more control is the wrong
trade. **Adding a seventh header control would overflow again** - check `tests/layout.mjs`.

```html
<!-- Place these immediately after <div class="flex-1"></div> inside the header -->
<button id="XX-stats-btn" aria-label="Stats"
  class="w-8 h-8 rounded-full border border-gray-600 bg-transparent text-gray-400 hover:border-gray-400 hover:text-white transition-colors flex items-center justify-center mr-1">
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6"  y1="20" x2="6"  y2="14"/>
  </svg>
</button>
<button id="XX-help-btn" aria-label="How to play"
  class="w-8 h-8 rounded-full border border-gray-600 bg-transparent text-gray-400 text-sm font-bold hover:border-gray-400 hover:text-white transition-colors">
  ?
</button>
```

**Stats modal** — slides up from bottom (same pattern as How to Play). Shows game-specific lifetime stats:
- All games: Games Played, Win Rate (or equivalent), Current Streak, Best Streak
- Chip-based games (Roulettedle, BlackJackdle): also show Current Stack, Best/Worst single round, All-Time Net
- Score-based games (Chain Link): also show Average Score, Perfect Games count

**Stats tracking** — store all-time stats in a dedicated localStorage key (`XX_alltime_v2` or as extra fields on the existing stats key). Update on every game completion. Do **not** rely solely on today's session data.

**Stats key versioning** — stats keys use a `_v2` suffix (e.g. `td_stats_v2`, `cl_stats_v2`). If the stats schema changes in a way that makes old data incompatible (e.g. adding a required new field), bump the suffix to `_v3` so all users start fresh rather than carrying over malformed data.

**Rule:** Never put these buttons inside the game container or content area. They always live in the fixed header, top-right, on every game page.

### 5. Game-Over Result Panel (REQUIRED on every game page)

Every game page must show a result panel when the game is complete. The panel uses a consistent two-button row: **Share Results** (green) and **See Stats** (purple), side by side. Do **not** show inline streak/best/played stats inside this panel — those live in the full Stats modal.

```html
<div class="bg-gray-800/60 border border-gray-700 rounded-xl p-4 text-center flex flex-col items-center gap-2">
  <!-- game-specific result content (heading, score, answer, etc.) -->
  <div class="flex gap-2 mt-1 w-full justify-center">
    <button id="XX-share-btn"
      class="flex-1 px-5 py-2 bg-green-700 hover:bg-green-600 text-white text-xs font-bold rounded-lg transition-colors">
      Share Results
    </button>
    <button onclick="XXGame.showStats()"
      class="flex-1 px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-lg transition-colors">
      See Stats
    </button>
  </div>
  <p class="text-xs text-gray-500">Next [game] in: <span id="XX-countdown" class="font-mono text-yellow-300 tabular-nums">--:--:--</span></p>
</div>
```

To wire the **See Stats** button, expose `showStats()` (or equivalent) on a global object from within the JS IIFE:
```javascript
window.XXGame = { showStats: showStats };
```

### 6. Add to the Catalog (which is how it reaches the home page and every drawer)

Add the game to `originals` in `/assets/js/catalog.js` - release order, so new games go at the END (that order is Disc 1's track numbering and the order "Up next" walks):

```json
{ "id": "<game-slug>", "name": "Game Name", "genre": "Dice", "href": "/<game-slug>/", "isNew": true,
  "desc": "Short one-line description of the game." }
```

The body of `catalog.js` is **strict JSON** (double quotes, no trailing commas) because `tools/build.py` parses it. Then:

- draw its cover in the same flat style as `tools/covers/*.svg` (no scripts, no external refs), add it to `covers` in `/tools/art.json` with its background colour (and its genre to `genres` if new); the build writes the recoloured `/assets/img/covers/<id>.svg`
- move `"isNew": true` off the previous newest game
- run `python3 -I tools/build.py` so every page's drawer lists it
- add it to `RULES` in `/assets/js/today.js` (see "Today's status" below) or it will always read "Not played yet"
- add it to `ORIGINALS` in `today.js`

There is no hand-written card any more: `home.js` renders Disc 1 from the catalog, and `favorites.js` builds its `SITES` map from it, so the heart works automatically.

### 7. Update the Sitemap (`sitemap.xml`)
Add a new `<url>` entry:
```xml
<url>
  <loc>https://dailyjamm.com/<game-slug>/</loc>
  <changefreq>daily</changefreq>
  <priority>0.9</priority>
</url>
```

**Sitemap rule (applies to ALL page work, not just new games):** Any time a page is added, renamed, or has significant content changes, verify `sitemap.xml` is up to date — correct URL, `lastmod` date, and appropriate `changefreq`/`priority`. This applies to info pages (about, releases, privacy, terms) and game pages alike. Never finish a page task without checking the sitemap.

### 8. Update the About Page (`/about/index.html`)
Add a description paragraph in the "DailyJamm originals" section, following the same pattern:
```html
<p><strong style="color:#fff">Game Name</strong> - One sentence describing the game and what makes it fun to play.</p>
```

### 9. Update Home Page Copy - ALL FOUR PLACES
The home page names the games in **four separate spots**, and they drift apart easily:

1. `<meta name="description">` - keep it under ~160 chars and lead with the newest game
2. `<meta property="og:description">` - same text as above
3. The JSON-LD `"description"` field in the `<script type="application/ld+json">` block
4. **The `<p class="home-about">` paragraph** under the hero - it spells out every game by name (it is there for search engines as much as players), so a new game is obvious by its absence.

Search `index.html` for the previous newest game's name; every hit is a place that needs the new one.

### 10. Verify on Dev, Then Pass Both Approval Gates (REQUIRED)
Every game is built on its `game/<slug>` branch and verified on the dev site first. It only reaches the `tst` branch after the user explicitly approves it for testing (gate 1), and only reaches `main` after the playtest is explicitly approved (gate 2). See "Release Workflow" at the top of this file.

### 11. Update Release Notes (REQUIRED for every release)

Every release — whether a new game, feature update, or notable fix — must be documented in **two places**:

1. **`README.md`** — add a new `### vX.Y.Z - YYYY-MM-DD` section at the top of the `## Releases` block
2. **`/releases/index.html`** — add a matching `<div class="release-block">` at the top of the page content (before the previous release's block)
3. **`/assets/js/notify.js`** — bump the `RELEASE` object (`version`, `title`, `summary`). This is what
   drives the header bell. All three places must agree, or the bell announces a version the releases
   page does not mention.

The two should stay in sync with identical content. Release notes should be player-facing (describe the "what" and "why" users care about, not internal implementation details).

**Releases page conventions:**
- A release can open with a short note to players (`<p class="release-thanks">`, a pink-edged panel; a `>` quote in README.md) - v4.0.0 opens with the first-full-year thank you.
- Only the **newest** release is shown expanded (a `<div class="release-block">`). When adding a new release, convert the previously-newest block to the collapsible `<details>` pattern used by all older releases: `<summary><span class="chevron">▶</span><h2>...</h2></summary><div class="release-body">...</div>`
- Any release that launches a new game gets a green **NEW GAME** badge in its `<h2>`: `<span style="background:#10b981;color:#000;font-size:.7em;font-weight:800;padding:2px 8px;border-radius:6px;vertical-align:middle">NEW GAME</span>` (visible even when collapsed)
- The v3.0.0 block has a **View Instructions** button (`onclick="DJFav.showIntro()"`) that re-shows the favorites intro modal

### 12. Game-Specific CSS
- Add game-specific styles to `/assets/css/styles.css` under a clearly commented section (e.g., `/* ── New Game ── */`)
- Use the `--dj-*` tokens, and no gradients (see Branding). Load `tw-config.js` after the Tailwind tag so Tailwind colours match.
- If the board is `position:fixed` under the header, add its wrapper to the desktop selector list in the shell CSS (`left: var(--dj-side)`, `top: 64px`)
- Follow existing animation patterns (shake for errors, fade-up for entrances, pulse-glow for active states)

### 13. Game-Specific JavaScript
- Place game JS in `/assets/js/<game-slug>.js`
- Use `America/Chicago` timezone for daily puzzle rotation (DST-safe)
- Store game state in localStorage with a unique prefix (e.g., `ng_stats`, `ng_today`)
- Include streak tracking, share-to-clipboard, and countdown-to-next-puzzle
- Disable game replay if already completed today

### 14. Wire the game into the backend (REQUIRED since v3.5.0)

**None of this fails loudly.** A game that skips these steps looks perfect signed out and is
quietly missing from the leaderboards, does not sync, and shows an empty Everyone tab. Work
through all of it.

**In the game's JS:**

| Do this | Why |
|---|---|
| `DJStore.ready(boot)` instead of `DOMContentLoaded` | Otherwise it paints before server state arrives |
| `djSubmit(score, extras)` at completion **and on the restore path** | A day played signed-out then signed into never reaches the boards otherwise. `submit_score` is idempotent per player/game/day, so the second call is free |
| `DJStore.saveStats()` after writing any `*_stats_v2` key | Otherwise the stats modal never syncs |
| `DJGlobal.attach({ game, contentId })` in `showStats()` | The Everyone tab |

**In `store.js`:** add the game to **both** `GAMES` (its `daily`, and `chips`/`bonus`/`stats` keys)
and `PATHS`. Miss either and it neither hydrates nor syncs.

**In the page:** load `globalstats.js` alongside the other shared scripts.

**In `game_defs`, in all three schemas** (`public`, `app_tst`, `app_dev`) - a migration template
plus `./generate.sh`:

| Column | What it drives |
|---|---|
| `label`, `score_label` | How the score is named everywhere |
| `min_score` / `max_score` | `submit_score` rejects anything outside - sanity bounds, not scoring rules |
| `sort_mult` | `-1` when **lower is better** |
| `sort_order` | Position on the leaderboards page |
| `notable_op` / `notable_value` / `notable_label` | What counts as a good result, used by both the boards and the Everyone panel |
| `global_dist` | `true` only for guess-count games |
| `global_kind` | `'chips'` for a session-net game, else null |

**If it is a chip game**, also: persist the stake the moment it leaves the stack (`saveChips()` at
ante/call/raise/double/split), and persist the in-progress round to `XX_today.live` so a reload
resumes rather than refunds. See the chip-game section below - this was a real exploit.

**Header budget:** a game page now carries stats, help, trophy, bell and account. **Holdle's sixth
control already overflows 375px**, so a new game adding its own button needs `tests/layout.mjs`
run before you believe it fits.

**Then run** `node tests/smoke.mjs`, `node tests/layout.mjs` and `node tests/globalstats.mjs` -
all three cover every game automatically and will notice a missing one.

---

## Checklist: Adding an External Game Link

1. Add it to `linked` in `/assets/js/catalog.js`, **keeping alphabetical order by name**:
   ```json
   { "id": "<game-id>", "name": "Game Name", "genre": "Words", "site": "example.com",
     "url": "https://example.com/", "desc": "Short description" }
   ```
2. Add its 24x24 icon to `icons` in `/tools/art.json` (and its genre to `genres` if the genre is new).
3. Run `python3 -I tools/build.py` - that writes its sleeve art and puts it in the drawer on every page.
4. Run `node tests/curated.mjs`.

That is all: Disc 2 (games we love), the favorites catalog, the sleeve and the "played" mark all come from the catalog.

**Renaming or moving one keeps its `id`** - favorites, played marks and the year in review are keyed by it. Swiftle is still `tsheardle` (it was Taylor Swift Heardle). **Removing one** drops it from favorites silently (`load()` discards unknown ids); delete its icon from art.json and its `assets/img/covers/<id>.svg`, and say so in the release notes.

## File Structure Reference
```
/
├── index.html                    # Home: today's mix (hero, playlist, Disc 1, Disc 2, Up next) - rendered by home.js
├── 404.html                      # Not-found page (no account.js, no drawer)
├── sitemap.xml / robots.txt / CNAME / site.webmanifest
├── server.py                     # Local dev server (port 8080, no-cache; single-threaded)
├── tools/build.py + art.json     # Generates the drawer, home rows and every game's art (never deployed)
├── assets/
│   ├── css/styles.css            # Tokens, shell (header/drawer/sidebar), home, favorites, every game
│   ├── fonts/                    # Syne + DM Sans, self-hosted variable woff2
│   ├── img/covers/<id>.svg       # Generated art for all 31 games, plus todays-mix.svg
│   ├── img/favicon.svg/.ico/.png, apple-touch-icon.png, icon-192/512(-maskable).png  # favicon + app icons (svg is the source)
│   ├── js/
│   │   ├── catalog.js            # THE list of games (originals + linked). Strict JSON body.
│   │   ├── tw-config.js          # Tailwind palette for game pages (load right after the CDN tag)
│   │   ├── consent.js            # Analytics consent banner + "Cookies & your data" panel (injects GA + Clarity after Accept)
│   │   ├── menu.js               # Drawer open/close, trophy button, leaderboards intro
│   │   ├── favorites.js          # Favorites list, hearts, sidebar list + drag reorder, dialogs
│   │   ├── today.js              # Today's status for every game, linked marks, favorites sync
│   │   ├── home.js               # Home page rendering
│   │   ├── store.js / account.js / notify.js / leaderboards.js / globalstats.js / utils.js
│   │   └── <game>.js             # main.js (Themedle), chainlink, blackjackdle, spelldle, roulettedle,
│   │                             #   holdle, liarsdice, netzero, shutthebox, yachtdle
│   ├── data/                     # chainlink-puzzles.json, spelldle-spells.json
│   (no audio/ - Themedle clips are in the R2 bucket "themedle", at audio.dailyjamm.com)
├── <game>/index.html             # ten game pages
├── leaderboards/ about/ releases/ terms/ privacy/
├── supabase/                     # migrations + Edge Function + run-sql.sh (never deployed)
└── tests/                        # Playwright suites (never deployed)
```

## Tracking IDs (do not change)
- **Google Analytics**: `G-XLRXG28EZV`

## Game Design Conventions
- **Daily reset**: Games use Chicago timezone (`America/Chicago` via `Intl.DateTimeFormat`) for consistent daily rotation
- **Backend is optional, never required**: signed out, all state is in localStorage and nothing is
  sent anywhere. Signed in, the server owns it and localStorage caches it. A game must behave
  identically either way - if an account failure can break a game, that is the bug.
- **Puzzle cycling**: Chain Link uses day-of-year (puzzle #1 = Jan 1, auto-resets each Jan 1). Other games cycle modularly off a fixed epoch. Prefer day-of-year for clean annual resets.
- **Scoring**: Use emoji dots in share text (🟢 = best, 🟡 = partial, 🔴 = missed)
- **Share format**: Copy-to-clipboard with game name, puzzle number, score, and emoji grid
- **Share buttons**: game-over result panels have two side-by-side buttons — **Share Results** (green, `bg-green-700`) and **See Stats** (purple, `bg-purple-600`). Stats modals have a separate **Share Stats** button (green).
- **Streaks**: Track current streak, best streak, total games played
- **localStorage key convention**: stats keys use a `_v2` suffix (`td_stats_v2`, `cl_stats_v2`, `spd_stats_v2`, `bj_stats_v2`, `bj_alltime_v2`, `rl_stats_v2`, `rl_alltime_v2`). Daily state keys have no suffix (`themedleDailyState`, `cl_today`, `spd_today`, `bj_today`, `rl_today`, `hd_today`, `bf_today`). Bump the suffix when resetting stats site-wide.
- **Site-wide localStorage keys** (not game-specific): `dj_seen_boards_intro` (the one-time leaderboards spotlight has been dismissed), `dj_pre_signin` (the browser's own state, copied aside before an account overwrites it, and restored on sign-out), `dj_consent` (analytics choice: `'yes'` | `'no'`; anything else, including the old `dj_cookie_ok` key, which consent.js deletes, means ask again), `dj_favorites` (favorites list), `dj_seen_favs_intro` (favorites intro modal dismissed), `dj_account` (cached username for fast header paint - not the session; supabase-js owns the auth token under its own project-scoped key), `dj_seen_release` (last release version the player acknowledged via the bell), `dj_score_queue` (leaderboard submissions awaiting a working network), `dj_linked_played` (games on other sites marked played today: `{ day, ids }`, local date)
- **How to Play**: Show modal on first visit (check localStorage flag), include animated demo
- **Mobile**: 16px minimum font on inputs (prevents iOS zoom), use `viewport-fit=cover` for notch support
- **Accessibility**: ARIA labels on interactive elements, keyboard navigation (Enter activates role="button", ESC closes modals), screen-reader-only helper text via `.sr-only` class

---

## Home Page Structure (`index.html` + `home.js`, v4.0.0)

The home page is **today's mix**. Top to bottom:

1. **Hero** - the cassette cover (inline SVG so its label can say `TUESDAY JAMM`), eyebrow "Your DailyJamm for today", `<h1>` "<Weekday> Jamm", and when new puzzles arrive. **No counts in the hero** - it used to carry "x of 10 originals played · y games we love played", which crowded it on a phone. Progress lives on each disc instead (see below). **The weekday is the PUZZLE day (America/Chicago), not the player's**: at 10:30pm in California the puzzles on the page are already tomorrow's, and a heading naming today would sit over tomorrow's progress. What is local is the reset time - "New puzzles at 10:00 PM your time" (just "midnight" when the player is on Chicago time). **Each weekday has its own cassette colours** - the cover, its pattern, the two dots, the sparkle and the label stripe (`#mix-cover[data-wd]`, 0 = Sunday). Stripes, Sunday first: pink, orange, yellow, teal, blue, violet, red; each sits on a cover from a different family (teal, blue, violet, pink, yellow, green, orange). **The colours live only in `styles.css`**; `home.js` and the first-paint script `tools/build.py` writes into `index.html` just set `data-wd`.
2. **`home-about`** - the paragraph naming every game (SEO; see checklist step 9).
3. **The playlist** (`#side-fav`): badge **PLAYLIST** (pink) with the heading **"Your daily rotation"** - not "Your playlist", which only repeated the badge (the sidebar, which has no badge, keeps "Your playlist") - the player's favorites, FIRST under the hero and **always on the page** (empty, a dashed prompt - "Tap the heart on any game below, or add your own link..." - replaces its column heads and progress). **No jump on load**: an inline `<head>` script sets `html.pl-has` and `html.pl-pending`, which keeps Disc 1, Disc 2 and the footer `visibility:hidden` - in place, so nothing moves - until `home.js` has drawn the tracks (1.5s backstop); Disc 1 used to paint first and be shoved down ~300px. `tests/home.mjs` delays home.js and asserts Disc 1 never moves once visible. The Up next bar's hover text says whether it walks the playlist or how to make it. In **compact rows** (48px covers, ~55px a row - Disc 1 uses the same) so a long playlist is less scrolling, and only when there are any (the dashed rule then moves to the top of Disc 1). Laid out exactly like Disc 1: one track per row - drag handle, number (at every width - on a phone Disc 1 is indented 34px to keep the columns lined up), cover, title on ONE line, a meta line on a phone (where it is from: "DailyJamm", the site, or "Your link", then the status) and **on desktop the description instead, wrapping like Disc 1's** (another site's game keeps its site at the front of that line: "nytimes.com ↗ · The OG word-guessing game"; a custom link's line is "Your link · host"), and on desktop **Category**, **Status** and **Remove** columns with their own list head; a **red x** instead of a heart. Same row for ours, other sites' and custom links (no status for a custom link). Both the sidebar and this list reorder the one `dj_favorites` list, so they always match; `home.js` skips re-rendering while `DJFav.isDragging()`. Arrow keys move one place. **"Add your own link" is the last row of the list**, not a header button (it crowded the heading on a phone): `.side-add-row`, a dashed "+" tile in the cover column and the words in the title column; it opens the dialog. Player-facing copy says **playlist** everywhere (hearts, sidebar, intro, dialog, privacy, terms); the code, ids and storage keys still say favorites.
**A status is in ONE place, mark and word together** (`putStatus()` in `home.js`): check + Played, half circle + In progress, Up next as a word, and an empty dotted circle for not played. Never a mark before the title - the green title is the only other cue. Desktop: the Status column; phone: the meta line.
4. **Disc 1, "DailyJamm originals"** (`#side-a`) - numbered rows in release order: **compact, the same row as the playlist, and lined up under it column for column** (on desktop Disc 1 is indented 36px by the space the playlist's drag handle takes, so numbers, covers, titles, Category and Status share edges - `tests/home.mjs` measures it; 48px cover, ~56px a row; on desktop the description WRAPS, never cut off: two lines at most from 1280px, and at 1024-1279px the Category column is hidden to give it room - measured, every description fits), cover, name (NEW badge from `isNew`), description (desktop), genre, status (the desktop column is headed **Status**), heart. **"Not played yet" is drawn, not written**: an empty dotted circle (`.st-empty`, `putStatus()` in `home.js`, `EMPTY_MARK` in `tools/build.py` for the first paint), with the words in an `sr-only` span. Played is a green check, In progress a half circle; both keep their word. Favorites use the same marks.
5. **Disc 2, "Daily games we love"** (`#side-b`) - sleeve, name, genre and site, the game's one-line description (at every width; the playlist never shows descriptions - a game you added needs no introduction), heart. Following the link marks it played; a **Played** tag clears the mark. **Every Disc 2 box is the same shape** so titles, sites and descriptions line up across a grid row: top-aligned, a one-line title, and a description that always occupies exactly two lines (clamped; keep new descriptions short enough to fit). The Played tag is pinned to the title line, so it never narrows the description. All 21 show on mobile too - there is no "Show all". **The discs never renumber**: the playlist is not a disc (its badge says PLAYLIST), so Disc 1 and Disc 2 are fixed.
**Each disc has its own progress** under its note - "3 of 10 played" over a thin bar in the disc's badge colour (`.disc-progress`, `#side-a/fav/b-progress`, drawn by `discProgress()` in `home.js`). Disc 2 counts only favorites we can track (ours, and other sites'), since a custom link has no played state, and hides the bar when there are none.
6. **"Up next" bar** - sticky at the bottom. **It walks the playlist when there is one** (`upNextQueue()` in `home.js`): the first track not finished, in the player's order ("Up next · Track 03", count out of the playlist, "Playlist complete" at the end, linking to Disc 1). Another site's game opens in a new tab with `data-linked`, so following it marks it played. Custom links are skipped; with no playlist (or only custom links) it walks our ten games as before: the first original not finished (an in-progress one counts, labelled "Keep going"), with a progress bar. All ten finished: "Today's mix complete", linking to Disc 3.

Each section heading keeps its **"?" help popover** (`.sec-help` / `.sec-desc`, hover on mouse devices, tap on touch, Escape closes; logic inline in `index.html`).

**First-visit intro**: `favorites.js` auto-shows the favorites intro 600ms after load on the home page (detected by `#side-a`) if `dj_seen_favs_intro` is unset.

## Today's status (`/assets/js/today.js`, migration 0016)

Answers "where is the player with each game today" for the home page and the sidebar.

**Our games: `DJToday.status(id)` -> `'none' | 'in_progress' | 'complete'`. Nothing new is recorded.** It reads what each game already saves - its daily key locally, or, signed in, the account's `game_state` row via `get_home_state` - and applies one rule per game in `RULES` (`date` field, `done(blob)`, `started(blob)`). The same rule runs on the local copy and the server copy, so the two can never disagree about what a board means.

**"Started" must mean the player acted.** Themedle, Liar's Dice, Net Zero and Shut the Box save a fresh board the moment the page opens, so "a save exists" is not "in progress". Each `started()` checks for a real move (a guess, a roll, a turn). If a game's saved shape changes, its rule changes with it - `tests/today.mjs` opens the real games to catch exactly this.

**Signed in, the server wins** - it is the only thing that knows about the other device. Local is the fallback when `get_home_state` fails or times out (6s); the page never waits on it.

**Games on other sites** have no state we can see, so the mark is the player's own: set when they follow any `a[data-linked]` link (click, cmd/ctrl-click or middle-click - one delegated listener in `today.js`), cleared with the Played tag. Stored in `dj_linked_played` as `{ day, ids }` keyed by the player's **local** date, because those sites reset at local midnight. Signed in, mirrored to `linked_marks` via `set_linked_mark`; rows older than 400 days are pruned on write (30 until migration 0018 - the year review needs a whole rolling year).

**Favorites sync** also lives here, because it rides the same `get_home_state` call: the account has none -> this browser's list seeds it (`save_favorites(..., p_merge => true)`); the account has one -> it replaces the browser's. Edits are debounced 500ms to `save_favorites`. Same contract as each game's lifetime stats.

**Sign-out restores, as with games.** Before writing the account's favorites or marks, `today.js` calls `DJStore.snapshotExtra(key)`; `clearLocal()` puts those keys back. `snapshotExtra` returns true only on the first capture since sign-in, which is how signed-out marks are seeded up exactly once. **A favorites-only snapshot must not switch off `clearLocal()`'s "no snapshot, clear the games" fallback** - only a snapshot some game took counts there (`gameSnap`).

**`DJAccount.rpc()` returns supabase-js's query builder: thenable, but no `.catch`.** A bare `.rpc(...).catch()` throws synchronously. `today.js` wraps every call in `call()`, which returns a real Promise - do the same anywhere new.

Backend (migration 0016, all `authenticated` only, no client-writable policy): `user_prefs(favorites)`, `linked_marks(day, game)`, `get_home_state(p_local_day)`, `save_favorites(p_favorites, p_merge)`, `set_linked_mark(p_game, p_day, p_played)`. `save_favorites` re-validates every item (100 max, 16KB, ids `^[A-Za-z0-9_-]{1,40}$`, custom URLs http(s) and <= 500 chars); the client caps custom URLs at 500 to match. A local day is accepted only within one day of server UTC.

## Game State (`/assets/js/store.js`)

Signed in, the **server owns game state**. Signed out, localStorage does and nothing changes.

**The constraint**: every game reads its state synchronously at DOMContentLoaded and paints
immediately; a server read cannot be synchronous. Rather than rewrite ten games around promises,
localStorage stays the working store and becomes a *cache* of server state. `store.js` fetches,
writes localStorage, and only then releases the gate.

**Each game changes exactly one line**: `document.addEventListener('DOMContentLoaded', boot)`
becomes `DJStore.ready(boot)`. Its `loadToday()` / `saveToday()` are untouched.

**The gate must always open.** A gate that fails to open is a permanently blank game - the worst
outcome in this design. Every path resolves: signed out, unconfigured, RPC error, timeout. There
is a 6s fetch timeout, an 8s backstop, and `account.js` calls `markResolved()` on **every** exit
from `boot()` including the `!window.DJConfig` early return. **If you add an early return to
`account.boot`, resolve first.**

**Two tables, different lifetimes** (migration 0004). `game_state` is per day and expires;
`progress` is cumulative and holds the chip stack and the lifetime stats blob. Conflating them is
how a stack gets wiped by a date rollover.

**`complete` is a one-way latch.** `save_game_state` refuses to reopen a finished day, which is
what stops a second device resurrecting it and makes a late offline write safe to drop.

**Nothing merges.** On first sign-in the player starts at base values; local chips are discarded
because an imported stack can be whatever devtools says. This is deliberate and one-way. Lifetime
stats are the one exception - see below.

**Each game's stats modal is account state too** (migration 0009, `progress.stats`). This was the
hole: signing in adopted today's board, the chip stack and the daily bonus, but not the numbers in
the bar-chart modal, so a player who played on a desktop and signed in on a phone was correctly
told they had already played today and then shown an empty stats modal.

The blob is **the stats key stored verbatim**, keyed by the real localStorage key:
`{"hd_stats_v2": {...}, "hd_alltime_v2": {...}, "hd_ai_stats_v3": {...}}`. It is deliberately NOT
mapped onto the `game_stats` columns - those hold one shape and the ten games keep ten (guess
distributions, place arrays, per-opponent records, biggest loss, all-time net), so a mapping would
mean ten translations and would still drop the fields with no column. Keying by the real key also
means a stats-key version bump (`_v2` -> `_v3`) lands as a new entry and the stale one is simply
never read, exactly as the localStorage convention already works.

**It is a cache, never a ranking input.** Leaderboards read `scores` rows and the structured
`game_stats` columns that `submit_score` computes server-side. A forged blob changes only what its
own owner sees in their own modal - already true when it lived in localStorage.

**Stats seed UP on first sign-in; everything else resets down.** `save_game_stats(..., p_merge =>
true)` writes only when the account has no blob for that game, so a desktop's existing history
becomes the account's rather than being thrown away, and a freshly installed phone cannot blank it
with zeros because the server already has a row by then. Chips are discarded instead because an
imported stack is unverifiable *winnings*; a games-played count is not a reward. After the seed the
server wins with no merging, like everything else.

**Why `save_game_stats` is its own function** and not another argument on `save_game_state`: an
optional sixth parameter would leave two overloads whose named-argument calls overlap, and
PostgREST answers that with `PGRST203` rather than picking one. Dropping the old signature was not
an option either - `DROP` is refused through the MCP tooling.

**Each game calls `DJStore.saveStats()` right after writing its stats key** - 15 call sites across
the ten games, because some write two or three keys (Holdle writes session stats, all-time net and
the head-to-head record). `saveStats()` is debounced only 400ms, enough to coalesce those
consecutive writes into one round trip but short enough to survive a game that ends and is closed;
`flush()` and `visibilitychange` force it out.

**All ten games are gated.** No game listens for `DOMContentLoaded` any more - every boot goes
through `DJStore.ready()`. If you add a game, use `DJStore.ready(boot)` and register it in the
`GAMES` and `PATHS` maps in `store.js`, or it will neither hydrate nor sync.

**The restore-path leaderboard submissions were deliberately KEPT.** The original plan said to
retire them once the server owned "played today", but they still cover a case server state does
not: a day played signed-out and then signed into. They are idempotent, so keeping them costs an
RPC and removes a whole class of lost score.

**A round in progress is persisted, and a reload RESUMES it.** All three chip games used to deduct
the stake in memory only and write nothing until the round resolved, so reloading on a bad hand
handed the stake back and re-dealt - a free redo, on the games that feed the chip leaderboards.

Two halves, and both are needed:

1. **Persist the stack the moment it changes** - ante, call, raise, double, split. `saveChips()`
   at each. Roulettedle already did this, which is why it had the *other* symptom instead: the
   stack was saved but `rl_today.chips` was stale, so the screen and the save disagreed.
2. **Persist the round itself**, in `XX_today.live`, cleared when it settles. Written at every
   point a reload can interrupt: the deal (decided before it is animated), and every moment the
   player has the action.

**What goes in `live` is the whole of what makes the round that round.** The deck, or the board
comes out differently. For Holdle also the **RNG call count**, because AI decisions draw from a
stateful generator seeded per hand - restore the cards without it and the same opponents make
different decisions. `makeHandRng(seed, skip)` fast-forwards a fresh generator to where the hand
left off.

**Resuming must redraw everything the live hand showed, not just the player's.** Holdle's resume re-rendered each opponent's seat, which CLEARS their cards, and only the original deal draws them - so a resumed hand showed empty seats until the showdown flipped them. `resumeHand` now redraws every opponent's two cards face down (greyed if folded); `tests/redo.mjs` checks it.

**Resuming does not re-animate.** The cards are known; re-dealing them suggests the outcome is
still open. Roulettedle settles the saved pocket immediately rather than re-spinning the wheel -
the ball had already landed as far as the game was concerned.

**Where a resume re-enters**: Roulettedle `resumeSpin` → `settleSpin`; BlackJackdle `resumeHand`
→ `afterDeal` / `showActions` / `dealerThenResolve` / `resolveSplit` by saved phase; Holdle
`resumeHand` → `beginStreet` when interrupted during the deal, else `showActions(toCall)`.
Replaying a street from a deal-time snapshot is safe precisely because the deck and RNG position
are both restored.

`tests/redo.mjs` drives each game to mid-round, reloads, and asserts the stake did not come back
and the same cards did.

**Chip games** (BlackJackdle, Roulettedle, Holdle) keep their stack in `progress.chips` and the
daily bonus in `progress.bonus_day`. Chips are written immediately rather than debounced - only a
handful happen per session and losing one loses real winnings. `loadChips()` in each game already
falls back to `STARTING_CHIPS` when the key is absent, which is what makes reset-to-base on first
sign-in work without touching game code.

**The daily bonus was farmable** and is not any more for signed-in players: it was gated on
`XX_bonus_date` in localStorage, so clearing site data re-granted it indefinitely. Server-side it
is once per day. Signed-out players can still farm it - the only real fix there is requiring an
account, which we deliberately do not.

**Sign-out restores, it does not wipe.** `DJStore.clearLocal()` must remove the account's state -
on a shared computer, leaving it reports "already played today" to the next person and shows them
someone else's board and lifetime stats. But clearing to **nothing** was its own bug: play signed
out, sign in, sign out, and the browser could play the same puzzle a third time, because its own
record had been destroyed along with the account's. The browser ended up knowing less than before
anyone signed in.

`applyServerState()` and `today.js` (on the first server response on ANY page) call
**`snapshotAllGames()`** first, copying EVERY game's keys to `dj_pre_signin`, each once. It used to
copy only the open game's - so signing in on the home page, never opening a game, and signing out left
that game with no entry, and the clear-it fallback erased the day the browser had played signed out
(reported in v4.0.0 testing). Copying all games is safe because a game not yet adopted still holds the
browser's own data; already-copied games are skipped so a later adoption never overwrites an original.
`tests/today.mjs --signed-in` covers exactly that sequence.

`clearLocal()` then takes one of three paths per game:

| Snapshot | Action | Why |
|---|---|---|
| entry for this game | restore it exactly, absences included | it was adopted; this is what the browser had first |
| snapshot exists, no entry | leave it alone | adoption always snapshots, so no entry proves it was never adopted |
| no snapshot at all | clear it | signed in on another device, storage wiped, or a pre-0009 browser - cannot prove the data is the browser's own, so fall back to the old behaviour |

What comes back is always this browser's **own signed-out** progress, never the account's, so the
shared-computer leak stays fixed. The snapshot is deleted once spent; the next sign-in takes a
fresh one. A quota failure while storing it is logged and ignored - the fallback is simply the old
clearing behaviour, and sign-in must never break over a snapshot.

**Playing again right after signing in is NOT this bug.** The account genuinely has no record of
today, so the first signed-in play is allowed by design; the signed-out score reaches the account
through `dj_score_queue` anyway, and `submit_score` keeps one row per player per game per day.

**Writes are debounced** (~2.5s) because games save after every move. Completion, chip changes and
`visibilitychange` force an immediate flush.

---

## Leaderboards (`/leaderboards/`, `/assets/js/leaderboards.js`)

A page, not a modal. Its top slot holds the seasonal **year in review** (see that section) - a one-line teaser most of the year. **Per-game stats modals are unchanged** and stay the place for your own
numbers; the leaderboards page is for comparing against other players.

**The trophy button is injected by `menu.js`**, not hardcoded - same reasoning as the account
button and the bell. `menu.js` runs before `account.js` and `notify.js`, so appending there
produces the intended header order: **stats → help → trophy → bell → account**. The button
hides itself on `/leaderboards/` rather than linking the page to itself.

**The page's job is "my stats, and how I compare" - not "who won today".** A global period filter
(Daily / This week / **Lifetime, the default**) applies to the whole page. One call paints it:
`get_period_summary(period)` returns a row per game with the player's own numbers AND their rank
for each stat. A top-N list is fetched only when a stat's `board` button is pressed.

**Everything is computed from `scores`, not `game_stats`** - same shape for all three periods, and
imported stats never created score rows so they are excluded automatically rather than by a flag.

**Not every stat has all three periods, and the page must not pretend otherwise:**

| Stat | Daily | Weekly | Lifetime |
|---|---|---|---|
| Days played, best, notable count | yes | yes | yes |
| Current / best streak | - | - | yes |
| Chip stack, Yachts rolled (`extras`) | - | - | yes |

Streaks are not a window, and a chip stack is a point-in-time value. Both are lifetime-only and
are simply absent from the other periods.

**"Notable" is per-game and derived from the score**, via `notable_op` / `notable_value` /
`notable_label` on `game_defs` - an operator plus a value, so nothing executable lives in a data
column. That is what lets "perfect games" or "tables won" be counted for *this week* rather than
lifetime-only. **Yachtdle is the exception**: a Yacht is 50 points inside a 375 total, so it cannot
be derived from the score. Its countable brag is `score >= 250`; Yachts rolled stays a lifetime
figure from `extras`.

**`get_game_board(game, metric, limit, period)`** serves one board. Metrics: `played`, `best`,
`notable`, `total`, `cur_streak`, `best_streak`, `extras:<key>`. Period is ignored for streaks and
extras - they have no windowed form.

**`game_stats.extras` is a jsonb bag** of per-game counters, merged by key suffix in
`submit_score`:

| Suffix | Behaviour | Example |
|---|---|---|
| `_total` | accumulates | `perfect_total`, `yachts_total` |
| `_now` | overwrites | `chips_now` - a chip stack must be allowed to fall |
| anything else | keeps the maximum | `biggest_win` - a personal best is never revised down |

**Scoring direction is `sort_mult` in `game_defs`**, not caller logic. Themedle and Spelldle
score on guesses, Shut the Box on tiles left and Net Zero on distance from zero - all four are
**lower is better** and carry `sort_mult = -1`.

**Every game submits on TWO paths: completion and restore.** Each game records its result inside
a "not yet recorded today" guard, so first completion is the only moment the score is known. A day
finished before signing in would otherwise never reach the boards. `submit_score` keeps one row per
player per game per day and returns early on a duplicate *without touching extras*, so repeating
the call is a genuine no-op - which is what makes the restore call safe. When adding a game, wire
both paths or it will silently under-report.

**Test the WRITE path, not just the read path.** `submit_score` had `v_new boolean` receiving
`get diagnostics ... row_count` (an integer), so `if v_new = 0` raised
`operator does not exist: boolean = integer` on **every call**. The function created cleanly and
every read-path check passed, so it looked healthy for days. plpgsql type errors surface at call
time, not creation time - exercise a definer function with a real user JWT before believing it
works. There is a recipe in `supabase/README.md`.

**Submission is fire and forget.** Each game calls `djSubmit()` at its existing completion point.
No game awaits it or branches on the result, so a leaderboard outage can never affect play.
`DJAccount.submitScore` no-ops without an account and queues to `dj_score_queue` when the network
fails, flushing on the next boot. `submit_score` enforces one row per player per game per day, so
a retry cannot double-count.

**Imported stats never rank.** `game_stats.imported` rows are excluded from every board - they
came from a browser and cannot be verified.

---

## Year in review - "Your <year> in DailyJamm" (`/assets/js/yearreview.js`, migration 0018)

A **once-a-year** look back, like a music app's year-end recap, at the top of the leaderboards
page. Signed in only; signed out the section is hidden.

**Seasonal, on purpose.** It covers one **calendar year** and is shown **Dec 1 - Jan 15** (in
January, the year just ended). The rest of the year signed-in players see a **one-line teaser**
("Your 2027 in DailyJamm arrives in December. Keep playing!") and no RPC is made. **The first
one is 2027** (`FIRST_YEAR`): production has our games only from Oct 17 2026, when accounts
launched, and no other-site plays at all before v4.0.0, so a 2026 one would be a thin first
impression. The window and the first year are constants at the top of `yearreview.js`.

**Previewing it any time: dev only.** On dev (`DJConfig.env === 'dev'`, which includes localhost)
add `?yearreview` to `/leaderboards/` for the current year, or `?yearreview=2026` for a given one.
The parameter does nothing on tst or prod. The panel says "Preview" when it is one.
`tests/yearreview.mjs` uses it.

**One RPC, `get_year_review(p_year int default null)`**, reading only `auth.uid()`'s rows;
`authenticated` only. Omitted, `p_year` is the year a review opened today would show; the server
only bounds it to 2026..this year (`bad_year` otherwise). The zero-argument draft of the function
is dropped by the migration - two candidates for a no-argument call is `PGRST203`.

**Lifetime is only the running total** of daily games played (and days, and since when).
**Everything else is that year**, Jan 1 to Dec 31 (to today while it is still running): totals
(games, days played, games per day played), streaks (longest run of days playing anything; the
**current** run only for the year in progress - `null` otherwise, and the tile is left out; days
every one of our games was finished), most played (ours and other sites' together, in order),
**January-to-December** month buckets (empty months included), weekdays, favorite category
(summed client-side from catalog genres), first game of the year, and per-game highlights: best
result in that game's own terms and the game's own `notable_*` count from `game_defs`.

**"Played" = our game FINISHED** (a `scores` row) **or another site's game marked** (`linked_marks`).
That is why migration 0018 changed `linked_marks` pruning from 30 days to **400** - a whole
calendar year of other-site plays must still be there in January - and the privacy policy says 13
months. **The retention change has to ship with v4.0.0** even though the first review is 2027,
or early-2027 marks are gone by December. `scores` was never pruned.

**"On your playlist"** (a fact tile) compares the size of the player's playlist with the **average across players who have one** (`playlist` in the RPC: `mine`, `players`, `avg`). A playlist is current state, not a year's. `avg` is null until **at least 5 OTHER players** have a playlist - fewer and the average all but gives away one person's count - and the privacy policy says so. Aggregate only; no one else's list leaves the server.

**"At the tables"** is a line chart of the casino games (`game_defs.global_kind = 'chips'`, so a new chip game joins by itself): one stepped line per game, the **running total of chips won or lost that year from 0 on Jan 1** (`chips` in the RPC: per game, each day's net and running total). It is NOT the stack - a score row is the day's net and the stack also moves with the daily bonus, so never call it a balance. Line colours (`CHIP_COLOR` in `yearreview.js`: teal, amber, pink) were checked with the dataviz validator on `#121214`; text stays in ink, the swatch carries identity. Lines are a stretching SVG with non-scaling strokes; tick labels are HTML so they keep their size. Hover shows a crosshair and every game's total that day. **Hide a table inside a `div.sr-only`, never `table.sr-only`** - a table will not shrink to 1px and it widened the phone page by 150px.

The month and weekday charts are single-series bars (one hue, no legend) with a hover tooltip per bar
and a visually hidden table. **Tooltips at either end anchor inward** - centred, the invisible ones
on the last bars made the phone page scroll sideways. Best-result wording per game lives in `best()`
in `yearreview.js`; a new game falls back to the raw number until it gets a case there.

## Global Stats (`/assets/js/globalstats.js`, migration 0011)

An **Everyone** tab inside each game's own stats modal. The modal only ever showed the player
their own trend, which says nothing about whether four guesses is good.

**One module and one SQL function serve all ten games**, because everything that differs per game
is already in `game_defs` and comes back in the payload:

| From `game_defs` | Used for |
|---|---|
| `score_label` | "Average guesses" vs "Average session net" |
| `sort_mult` | which end of the range `best` comes from |
| `notable_op` / `notable_value` / `notable_label` | the global success rate, correctly labelled per game |

`notable_*` was added for the leaderboards page and turns out to be exactly the "what fraction
succeeded" rule each game needs - Themedle `lte 6` "Wins", Chain Link `eq 20` "Perfect games", the
chip games `gt 0` "Winning days". **A new game needs no changes to `globalstats.js`.**

**`DJGlobal.attach()` inserts SIBLINGS, never children.** Every game rewrites its stats container
on each open, so anything of ours inside it would be wiped. The tab bar goes before the container
and the panel after it; `attach` is safe to call on every open and only refreshes `mine`.

**Roulettedle is the exception**: its modal is several sibling sections rather than one container,
so `roulettedle/index.html` wraps them in `#rl-hist-own` for the tab to hide as a unit. Its heading
is "Spin History", not "My Stats" - the heading is swapped to "Everyone" and restored to whatever
it was, so never assume the string.

**Three panel shapes, chosen by `game_defs`, not by a list of ids in the JavaScript** (migration
0012). One uniform panel was wrong in two places, and both were reported:

| `global_kind` / `global_dist` | Games | What it shows |
|---|---|---|
| `global_dist = true` | Themedle, Spelldle | Full distribution, **empty buckets included**, losses as **X** |
| `global_kind = 'chips'` | BlackJackdle, Roulettedle, Holdle | Finished up (% of players), biggest win, biggest loss, average net |
| neither | the other five | Players, notable count, average, best - **no distribution** |

**Chain Link's distribution was noise**: a 0-20 score spread across a handful of players is a chart
nobody reads, and the average plus the perfect-game count already say it.

**The chip games read "Winning days: 1 (100%)".** `notable_op gt 0` is the right *sum* - players
who finished up - but "winning days" is a lifetime phrase and this panel is one day. Over a single
day it is a share of players, so it says "Finished up", and both ends of the swing are shown
because "the biggest hit anyone took today" is half the comparison.

**Empty buckets are kept deliberately.** A guess distribution missing its zeros reads as though
those scores are impossible rather than unachieved, and the bars stop lining up from one day to
the next. `generate_series` over `min_score..max_score` does it server-side, so the client never
has to know a game's range.

**A new game sets two columns** and `globalstats.js` does not change.

**TODAY ONLY.** Lifetime and weekly comparisons live on the leaderboards page; repeating them in
the modal would be two places to maintain and two places to disagree. What belongs in a game's own
modal is the thing that is only true right now - how everyone did on today's puzzle. There is no
period toggle, and `plays` is not shown beside `players` because for a single day they are the
same number.

**SIGNED IN ONLY, and that is the point.** The player's own stats work signed out exactly as they
always have; seeing how everyone else did is what an account buys. So:

- the tab is shown to **everyone** - a feature nobody can see is not an incentive - and the
  sign-in pitch is what sits behind it when signed out;
- the client does not call the RPC at all when signed out, so there is no doomed request;
- the grant is **`authenticated` alone**. Granting `anon` would make the gate cosmetic, one curl
  away.

`signedIn()` is checked when the tab is opened, not when it is attached, and the panel reloads on
every switch - so a player who signs in from the pitch comes back to figures rather than to the
pitch they just answered. **Share Stats is hidden on the Everyone tab**, found by `id*="share"`
rather than listed per game, because it shares the player's own stats and means nothing under
everyone else's.

**Rank pills on the leaderboards page are a podium**: `is-first` gold, `is-second` silver,
`is-third` bronze, everything below keeps the neutral pill. All three podium fills carry dark text
because they are light fills on a dark page. What the colour says is "top three", not "ranked" - a
player in 40th still wants to read their number.

**Do not compose "Best" with `score_label`.** It produces "Best guesses", which is the exact
phrase the leaderboards page was pulled up on. The row says **"Best result"**; the unit is already
established by the Average row above it.

`tests/globalstats.mjs` opens all ten modals signed out, switches tabs both ways, and checks the
heading changes and comes back.

---

## Account System (`/assets/js/account.js`)

Loaded on every page except `404.html` (which has no `site-header` to attach to), after
`favorites.js`. Load order matters and all three are `defer`:
`vendor/supabase.js` → `dj-config.js` → `account.js`.

**Backend**: Supabase. The SQL schema and the username Edge Function live in `/supabase/`,
which is excluded from the GitHub Pages build by `_config.yml` and from the Cloudflare
upload by `.assetsignore`. Nothing under `/supabase/` is ever served.

**Deploy the function to NONPROD first, then prod, from the repo source.** The two deployments
had drifted - nonprod ran a condensed variant of `index.ts` and the repo copy had never been
deployed anywhere, so "the repo is what is running" was false. Both now run the repo source, which
the **`ezbr_sha256` in the deploy result proves**: identical hashes mean identical bytes, and that
is the cheapest check that a two-environment deploy actually matched. Compare them after any
deploy.

**Keys - the one thing to get right**: `dj-config.js` holds the **publishable** key
(`sb_publishable_...`), which is meant to be public and ships in every page. It is safe only
because every table has RLS on with **no client-writable policy** - the browser cannot insert,
update or delete anything. All writes go through `security definer` SQL functions. The
**secret** key (`sb_secret_...`) must never appear in this repo, in `/assets`, or in a commit;
it lives only in Supabase Edge Function secrets, injected automatically.

**`revoke ... from PUBLIC` does NOT close a function in the `public` schema** (migration 0010).
Supabase ships `alter default privileges in schema public grant execute on functions to anon,
authenticated`, so every function got an *explicit* `anon` grant when it was created, and revoking
from the `PUBLIC` pseudo-role leaves that grant in place. Production was therefore letting `anon`
execute `save_game_state`, `save_game_stats`, `submit_score`, `get_game_state`, `get_my_stats` and
`get_my_rank` - not exploitable, because each one refuses when `auth.uid()` is null and the read
ones scope to it, but one missing guard away from being so.

**`app_dev` and `app_tst` were correct the whole time**, because a schema we create inherits no
default privileges - which is exactly why this survived every nonprod check. It cannot be
reproduced outside `public`. When adding a function, verify the grant rather than trusting the
revoke:

```sql
select p.proname, has_function_privilege('anon', p.oid, 'execute')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public';
```

Since migration 0015 only `dj_today` keeps `anon` (the keepalive pings it); the boards became
signed-in only. Everything else is `authenticated` only. 0010 also sets the schema default so the next
function added does not repeat it.

**Environments**: `dj-config.js` resolves project + Postgres schema from `location.hostname`,
mirroring the Google Analytics gate. **Each environment answers on two hostnames** - a custom
subdomain and the raw workers.dev one - and both must be listed everywhere a hostname is matched:

| Env | Hostnames | Schema |
|---|---|---|
| prod | `dailyjamm.com`, `www.dailyjamm.com` | `public` |
| tst | `tst.dailyjamm.com`, `dailyjammtest.*.workers.dev` | `app_tst` |
| dev | `dev.dailyjamm.com`, `dailyjammdev.*.workers.dev`, localhost | `app_dev` |

An unrecognised host falls through to dev on purpose, so it can never touch production data - but
that default is a safety net, not a mapping. Matching only the workers.dev form once sent
`tst.dailyjamm.com` to the dev schema, so the test site was writing playtest scores into dev data.

**Four places match hostnames and must stay in sync**: `dj-config.js`, the `ORIGIN_SCHEMA` /
`ORIGIN_PREFIX` maps in `supabase/functions/username/index.ts`, the Supabase redirect
allowlist (Auth → URL Configuration) which needs `/**` on every entry, and the **Authorized
JavaScript origins** on the Google OAuth client.

**`DJ_SCHEMAS` is a required Edge Function secret**, set per project:
`public` on prod, `app_tst,app_dev` on nonprod. The function's origin map is shared by both
deployments, so without it a localhost origin can reach the *production* function and ask for
`app_dev`. The function refuses everything when the secret is missing, so a misconfigured deploy
fails loudly rather than cross-wiring environments. Set it with
`supabase secrets set DJ_SCHEMAS=... --project-ref <ref>`.

**Usernames** are moderated in the `username` Edge Function, never in the browser. `profiles`
has no insert policy, so that function is the only door - a client-side filter would be
bypassable with one `curl`, and shipping a wordlist in `/assets/js` would put it in view-source.
The function derives its target schema from the `Origin` header, never from the request body.
Shape rule is `^[A-Za-z0-9_]{3,16}$`, which rejects masked names like `@$$` at the character set
before any wordlist runs; digit substitution (`a55`, `sh1t`, `f_u_c_k`) is caught by normalising
to a match key first. See `/supabase/README.md` for the test cases.

**Identity is a Google account.** DailyJamm sends no email and stores no password, so there is
no SMTP provider and no sending domain - the address arrives verified and unique from Google.

**There are two sign-in paths, and that is deliberate.**

**Primary: Google Identity Services.** `google.accounts.id.renderButton` delivers an ID token to a
callback, which goes to `supabase.auth.signInWithIdToken`. Nothing redirects through
`<project>.supabase.co`.

**Why it is not `signInWithOAuth`**: the consent screen said *"continue to
uyvozabvh....supabase.co"*. That is not a branding field left blank. Google shows an app's
configured name only after **brand verification**, and verification requires proving ownership in
Search Console of the top private domain of **every** redirect URI and JavaScript origin on
**every** web client in the project. `signInWithOAuth` sends the browser to
`<project>.supabase.co/auth/v1/callback`, so `supabase.co` is one of those domains and cannot be
verified. **Setting the App name on its own does nothing** - that is why the earlier verification
attempt failed. The paid alternative is a Supabase custom domain (a paid plan plus a ~$10/mo
add-on, per project), which the no-cost constraint rules out.

**`renderButton`, not One Tap.** One Tap suppresses itself after a few dismissals, which would
leave a button that silently does nothing. A popup has no such rules. It must be Google's own
button - `renderButton` is what produces the token, and restyling it breaks their branding terms.

**`signInWithOAuth` is KEPT as a fallback and is not dead code.** GIS needs a third-party script, a
popup and the credential APIs; a script blocker, a locked-down iOS profile or an embedded webview
can each remove one. A player who cannot sign in at all is far worse than a consent screen with the
wrong name. `detectSessionInUrl` must therefore stay **true** in `dj-config.js` (the round trip
returns the session in the URL fragment; false breaks it silently), and every origin must stay on
the Supabase redirect allowlist with a `/**` wildcard - players sign in from game pages, not just
the root.

**The one failure mode GIS does not report**: if the page's origin is missing from the client's
**Authorized JavaScript origins**, `renderButton` *succeeds* and the button does nothing when
clicked. The click lands in a cross-origin iframe, and Google reports it only by logging it,
asynchronously, from its own script.

This first shipped as a permanent "Having trouble?" link beside Google's button - which meant
**two sign-in affordances, where the quiet one led to the badly branded consent screen**, the exact
thing the whole change was meant to remove. `watchGsiErrors()` now wraps `console.error` and
watches for Google's own log line, so the redirect button stays hidden until GIS has really
failed. It always chains to the original `console.error`, so nothing is swallowed.

That sniff matches on Google's wording and would go quiet if they reworded it, so it is a
convenience, not the guarantee. **`tests/gis.mjs` is the guarantee** - it fails on an unregistered
origin, and asserts there is exactly one sign-in affordance on the happy path.

**Authorized JavaScript origins must list every environment**: `https://dailyjamm.com`,
`https://www.dailyjamm.com`, `https://tst.dailyjamm.com`, `https://dev.dailyjamm.com`, both
`workers.dev` hosts, and `http://localhost:8080`. This is a **fourth** place that enumerates
hostnames, alongside the three below.

**CSP: GSI needs four allowances, and one of them is not obvious.** `script-src` and `connect-src`
for `accounts.google.com`, a **`frame-src`** (new - `default-src 'self'` would otherwise block the
button's iframe), and **`style-src`**, because GSI injects `/gsi/style` into the **parent**
document, not just into its iframe. Missing `style-src` still renders the button, since that part
is an iframe with its own CSP - the thing you look at works, which is what makes it ship.

**`tests/gis.mjs`** checks everything up to the click and reports a missing origin as PENDING
rather than a failure.

**Sign-out must offer the chooser next time.** `doSignOut()` calls
`google.accounts.id.disableAutoSelect()`, and the `signInWithOAuth` fallback passes
`queryParams: { prompt: 'select_account' }`. Without both, Google silently reuses whichever
account the browser used last - wrong for anyone signing out *in order to* switch, and on a shared
computer it is how one person lands in another's DailyJamm profile. Same reasoning as
`DJStore.clearLocal()`.

**Playing is never gated.** Every game is free without an account; signing in buys saved scores,
cross-device streaks, and a place on the leaderboards. The modal opens on its own in exactly one
case - returning from Google without a username yet - so the round trip is not wasted.

**Username is separate from email.** The username is the only thing shown publicly; the email is
visible only to its owner in their own profile view, and is never stored in `profiles` (it lives
in `auth.users` and is read from the session). Do not duplicate it into a public table.

**CORS: `apikey` must stay in the Edge Function's `Access-Control-Allow-Headers`.** Both
supabase-js and `account.js` send it, and a header missing from that list makes the browser block
the request before it leaves - the fetch throws and reads like a rejected username. **curl ignores
CORS entirely**, so this class of bug passes every command-line test and fails only in a real
browser. Test the preflight explicitly:
`curl -X OPTIONS <fn-url> -H "Origin: https://dev.dailyjamm.com" -H "Access-Control-Request-Headers: content-type,apikey,authorization"`

**Graceful degradation is required.** If `DJConfig` is unconfigured, the vendored bundle fails
to load, or the network is down, `account.js` removes its own button and every game keeps
working exactly as before. Never let an account failure break a game.

**Public API** (`window.DJAccount`): `open`, `close`, `openDelete()`, `username()`, `isReady()`.

**Players delete their own account** (Dec 2026, migration 0019). Profile -> Delete account (or "Cookies & your data" -> Delete my account) shows a confirmation that requires typing the username, then calls `delete_my_account()`, which deletes the caller's `auth.users` row; every player table cascades from it. Then a LOCAL sign-out (the user no longer exists server-side) and `DJStore.clearLocal()`. On nonprod one delete removes the tester from both app_dev and app_tst, since they share auth.users.

**The profile modal carries `data-clarity-mask="true"`** so Clarity recordings never show the email. Anything new that displays personal data needs the same attribute.

**Auth stores only the email** (migration 0020, per PROJECT, not per schema). BEFORE triggers in the unexposed `dj_private` schema strip `name`/`full_name`/`picture`/`avatar_url` (and similar) from `auth.users.raw_user_meta_data` and `auth.identities.identity_data`, and null `ip`/`user_agent` on `auth.sessions`, on every write - Supabase rewrites them on each sign-in and token refresh, so a one-off cleanup would not stay clean. The privacy policy promises this; nothing in the app reads them.

**The Google client ID lives in `dj-config.js`** and is public by design - it identifies the app to
Google and is meant to ship in the page. The client **secret** stays in the Supabase dashboard and
must never appear here. One OAuth client serves both Supabase projects; what differs per
environment is only the authorized origin, which lives on Google's side.

**Supabase side: one field serves both flows.** The Google provider's **Client ID** field is what
`signInWithIdToken` validates the token's audience against, and it is the same field the OAuth
flow already uses - so if the redirect path works, the ID-token path is already configured. It
takes a comma-separated list with the **web client ID first**. The **Client Secret** is not needed
for the ID-token flow but must stay, because the fallback uses it.

**Leave "Skip nonce check" OFF.** `account.js` sends a real nonce: the hex SHA-256 to Google, the
raw value to Supabase, which is the encoding Supabase expects (it also accepts unpadded base64url,
added for Apple). The toggle exists for client libraries that cannot produce a nonce - ours can,
and enabling it would accept a token bearing any nonce. The only case it would help is a browser
with no SubtleCrypto, where `makeNonce()` resolves null and the token carries no nonce claim; that
browser gets the fallback link instead.

**Verify the id_token grant is live without the dashboard** - a garbage token answers
`Bad ID token` (provider enabled, parse failed) rather than `Unsupported provider`:
`curl -s -X POST "$URL/auth/v1/token?grant_type=id_token" -H "apikey: $PUBLISHABLE"
-H 'Content-Type: application/json' -d '{"provider":"google","id_token":"not.a.real.token"}'`

---

## One-time intros (`menu.js`, `favorites.js`)

Two modals that appear once and never again. Both live on the **home page only**: a modal over a
game someone opened deliberately is worse than one they never see.

| Intro | Key | Owner |
|---|---|---|
| Your favorites | `dj_seen_favs_intro` | `favorites.js` |
| Leaderboards | `dj_seen_boards_intro` | `menu.js` (it injects the trophy) |

**Never two at once.** The boards intro checks `dj_seen_favs_intro` and stands down if the
favorites intro is about to run, so a first-ever visitor gets one now and the other next visit.

**It spotlights the REAL trophy, not a picture of one** - "it is up there" is the whole message.
The backdrop sits at **z-index 1000, just under the header's 1001**, so the header stays lit while
the page behind dims. Raising the trophy above a backdrop that covers the header is not possible:
the header's own z-index makes it a stacking context its children cannot escape.

**The caret is positioned from a measurement**, not a fixed offset. A hardcoded `right` looked
correct at one width and pointed at the *bell* at another, because the header carries a different
number of controls per page and tightens under 420px. `showBoardsIntro()` measures the trophy and
sets `--dj-bi-caret`.

`window.DJBoardsIntro.reset()` clears the flag so you can see it again, like `DJNotify.reset()`.
`tests/boardsintro.mjs` covers it, and most of that test is the cases where it must NOT appear.

---

## Release Bell (`/assets/js/notify.js`)

Loaded on every page with a `site-header`, after `account.js` (so it can insert itself to the
left of the account button). No backend - it is a localStorage version comparison.

**Single source of truth** is the `RELEASE` object at the top of the file. Besides `version` / `title` / `summary`, a release may set **`headline`, `tagline` and `points`** (three `[colour, title, line]` rows - `heart`, `brand` or `new` dots): the panel then leads with a **cover band** (flat pink, today's cassette, the headline in Syne, a hard-stop stripe at its foot) and lists the points. Without them it falls back to title + summary. v4.0.0's is "New year, new us". Bump it in the same
commit as the release notes; see step 11 of the new-game checklist.

**The bell is always in the header; only the glow is conditional.** `isUnread()` compares
`dj_seen_release` against `RELEASE.version` and decides whether `.has-news` is applied - an amber
pulsing glow plus a dot. Once acknowledged it reverts to an ordinary header button that still
opens the panel, so "what's new" is always reachable.

**Anything that shows the player the news acknowledges it**: opening the panel, dismissing it, or
clicking through to the releases page. All three route through `acknowledge()`, which writes
`dj_seen_release` and drops the glow without removing the button.

**One rule: it glows until the player acknowledges it.** `isUnread()` is
`read(SEEN_KEY) !== RELEASE.version` and nothing else, and `markSeen()` is reachable only from
`acknowledge()`.

It used to try to be clever: a browser with no `dj_seen_release` is ambiguous - a returning player
who predates the bell, or someone brand new - so `hasPlayedBefore()` looked for any existing
DailyJamm key and, finding none, quietly marked the release seen rather than announce news that
predated them.

**That guessed, and it guessed wrong for anyone on a fresh browser, a cleared profile or a new
device** - they were silently opted out of the only notification the site sends. Worse, because
the flag was written on that first load, the glow never returned even once they started playing.
Found on a real visit to the test site, where a clean browser profile meant the release went
unannounced. **Do not reintroduce the inference**; an extra "what's new" for a first-time visitor
is a far cheaper mistake than a returning player never hearing about a release.

`tests/bell.mjs` covers every visitor type plus the acknowledge-and-reload path.

**Public API** (`window.DJNotify`): `version`, `show()` (force the panel open), `reset()` (clear
the seen flag so the bell returns - useful for testing from the console).

---

## Favorites System (`/assets/js/favorites.js`)

Loaded on **every page**. Exposes `window.DJFav = { openModal, closeModal, showIntro, refresh, list, isFav, remove, makeGrip, isDragging, toggle, heartButton, art, linkTo, onChange }`.

**localStorage**: `dj_favorites` - an ordered array of `{ type:'site', id }` (any catalog game) and `{ type:'custom', id:'c<timestamp><rand>', title, url, icon }`. `load()` validates every item on read (unknown ids, bad shapes, duplicates and non-http(s) URLs are dropped), so corrupt data cannot break boot. Signed in, `today.js` mirrors it to the account.

**`SITES` is built from `DJ_CATALOG`** - never hand-kept. External entries open in a new tab with `noopener noreferrer` and carry `data-linked` so following them marks them played.

**What it renders:**
- **Hearts**: any `button[data-fav="<id>"]` anywhere. One delegated click handler toggles; `aria-pressed` and the label are repainted after every change. `DJFav.heartButton(id, name)` builds one.
- **Your favorites** in the drawer / sidebar (`#fav-menu-sec`, after DailyJamm originals): count, empty hint, and per row a **drag handle**, the art, name and tag, and a remove button, then "+ Add your own link".
- **Drag to reorder** uses **pointer events on the handle** (`touch-action:none`), so mouse, touch and pen all work - HTML5 drag and drop does not work on touch. The item follows the pointer in both directions and takes the slot of whatever item it is over (written for a grid; the sidebar and the home playlist are both one column now), and the order on screen is saved on release. **The arrow keys on the handle** do the same for keyboard users and keeps focus on the moved handle. The section is never rebuilt mid-drag.
- **Add-a-link dialog** and **intro** are built on first use and appended to `<body>`, so both work on any page.
- `DJFav.art(item, size)` returns the generated cover for any catalog game (`/assets/img/covers/<id>.svg` - see Branding) and a CSS record sleeve with the chosen icon for a custom link. The home page and the year in review use it so every place matches.
- **Drag listens on the window, not the handle.** Moving the dragged item in the DOM releases pointer capture, so listeners on the handle went silent after the first swap and the drop was never saved (found in v4.0.0 testing; it had been broken in the one-column version too). `pointermove`/`pointerup`/`pointercancel` go on `window` and come off in `endDrag`.

**URL safety**: `safeUrl()` accepts only `http:`/`https:` (parsed via `new URL`); schemeless input gets `https://`; `javascript:` and other schemes are rejected with an inline error. All user text is rendered via `textContent`. The only `innerHTML` is static strings (`ICONS`, `HEART`, `GRIP`, the dialog and intro markup).

**CSS**: `styles.css` under `/* ── Favorites` (sidebar list, hearts, dialogs, intro demo - an 8s loop of a row being hearted then dragged; honours `prefers-reduced-motion`).

## Game-Specific Notes

**The casino-style games (BlackJackdle, Roulettedle, Holdle) are 18+.** Their pop-ups say "Must be 18+ to play" and the Terms' Entertainment Only section says the same (with 1-800-GAMBLER). A new casino-style game carries both; the 13+ rule is for accounts.

**The chip games' "Welcome Back!" bonus pop-up** (`#bj-daily-modal`, `#hd-daily-modal`, `#rl-daily-modal`) is padded by `--dj-side` on desktop, so it centres in the play area rather than across the sidebar too.

### Themedle (`/themedle/`, `/assets/js/main.js`)

**The whole game fits one screen** - 375x667 phone and 1280x720 laptop, fresh, mid-game and finished (six long wrong guesses is the tallest board). Section headings are `sr-only`, guess rows are 34px, and the filled rows `main.js` writes use the SAME text size as the empty ones (they used to be larger and grew the board). `tests/themedle-restore.mjs` measures it; check it before adding anything above the guess box.

### Chain Link (`/assets/js/chainlink.js`)

**Puzzle selection**: Day-of-year based — puzzle #1 plays on Jan 1 of each year, puzzle #88 on March 29, etc. Resets automatically on Jan 1 every year. Logic is in `getPuzzle()` using `Intl.DateTimeFormat` to get the Chicago date, then computing day-of-year.

**Puzzle data format** (`/assets/data/chainlink-puzzles.json`):
```json
{ "id": 1, "words": ["WORD1","WORD2","WORD3","WORD4","WORD5","WORD6"], "clues": ["clue1","clue2","clue3","clue4","clue5"] }
```
- **No `date` field** — dates were removed; ordering is by `id` only
- `words`: exactly **6 uppercase strings** (start word + 5 answers)
- `clues`: exactly **5 strings** (one phrase clue per link, matching each answer)
- Currently **365 puzzles** (ids 1–365). To add more, append with the next sequential id.

**Two-stage hint system** (per word):
| State | How reached | Points if correct |
|---|---|---|
| `hidden` | Start of word | 3 pts |
| `letter` | Press Hint OR guess wrong | 2 pts |
| `phrase` | Press Show Clue OR guess wrong again | 1 pt |
| auto-fill | Guess wrong with phrase showing, or Skip | 0 pts |

**Perfect bonus**: All 5 words solved from `hidden` state (total 15 pts) earns +5 bonus = **20/20**. Shown as "🌟 +5 perfect bonus!" on the results screen and in share text.

**clueState values**: `'hidden'` | `'letter'` | `'phrase'` — saved to localStorage via `saveTodayState()`.

**Hint button states**:
- Default: "Hint", enabled
- After `clueState === 'letter'`: button text changes to "Show Clue" (still enabled)
- After `clueState === 'phrase'` (no hints left): button text "No hints left", `disabled`, `opacity: 0.4`, `cursor: not-allowed` — **greyed out, not hidden**. Skip button position is unaffected.
- `resetClueUI()` restores button to default state on each new word.

**Active tile first-letter display**: When `clueState !== 'hidden'` (any hint has been used), the active chain tile shows the first letter of the target word instead of `?`. This is handled in `renderChain()`. The clue area still shows the full "Hint 1/2: First letter X" text — both update together.

---

### BlackJackdle (`/assets/js/blackjackdle.js`)

**Two distinct game-over screens**:
- `showFinalResults()` — all 3 hands played (normal end). Shows final chip count, session net, hand breakdown, share button, stats.
- `showBrokeScreen()` — player runs out of chips before completing all 3 hands. Shows "Out of Chips!" panel with hand results, share button, and countdown to next day.
- **Both screens have a Share Results button.** `shareResults()` targets `#bj-share-btn`; `shareBrokeResults()` targets `#bj-broke-share-btn`.

**Public API** (exposed on `window.BJGame`): `closeModal`, `showModal`, `shareResults`, `shareBrokeResults`, `shareStats`, `showStats`, `closeStats`.

**localStorage keys**: `bj_stats_v2`, `bj_alltime_v2`, `bj_today`

---

### Spelldle (`/assets/js/spelldle.js`)

**Spell data** (`/assets/data/spelldle-spells.json`):
```json
{ "id": 1, "name": "Acid Splash", "level": 0, "school": "Evocation", "castingTime": "action", "range": "medium", "components": "VS", "concentration": false, "ritual": false, "duration": "instant", "classes": ["sorcerer", "wizard"] }
```
- **339 spells** (SRD 5.2, the 2024 rules), ids 1–339. Append new spells with the next sequential id.
- **The list is confirmed 2024, not 2014**: it matches the 2024 SRD name-for-name, contains all 22
  spells that exist only in 2024 (Elementalism, Sorcerous Burst, Chromatic Orb, Hex, ...) and
  neither of the two dropped in 2024 (Branding Smite, Feeblemind). So `Produce Flame`, `Jump`,
  `Barkskin` and `Lesser Restoration` being bonus actions is CORRECT - do not "fix" them against
  a 2014 source.
- **Audit against a 2024 source, and not open5e for casting times**: open5e's v2 `casting_time`
  clamps anything over an hour to `1hour`, which would silently corrupt Awaken (8 hours) and
  Hallow (24 hours). `dnd5eapi.co/api/2024/spells/<slug>` is correct.
- `school`: Title Case (e.g. `"Evocation"`)
- `castingTime`: a **tier**, shortest to longest - `"reaction"` | `"bonus"` | `"action"` | `"1min"` |
  `"10min"` | `"1hour"` | `"8hours"` | `"12hours"` | `"24hours"`. It was originally just the first
  three, which forced all 55 spells that really take minutes or hours to be stored as an action -
  a reader reported Create Undead and was right. Compared like Range and Duration: exact tier is
  green, adjacent is yellow with an arrow. **Plant Growth** is the only dual-mode spell
  ("Action or 8 hours") and is stored as `action`, its combat mode.
- `range`: tier string — `"self"` | `"touch"` | `"short"` | `"medium"` | `"long"` | `"special"`
- `components`: uppercase concatenated string — `"V"` | `"S"` | `"VS"` | `"VSM"` etc.
- `duration`: tier string — `"instant"` | `"round"` | `"minute"` | `"10min"` | `"hour"` | `"8hours"` | `"day"` | `"permanent"`
- `classes`: array of lowercase class names — `["bard","cleric","druid","paladin","ranger","sorcerer","warlock","wizard"]`

**Puzzle cycling**: Day-of-year based (same as Chain Link). `(dayIndex - 1) % 339` — 339 unique spells per cycle, no repeats for the first 339 days of the year.

**9 attributes** compared per guess:
| Attribute | Green | Yellow | Red |
|---|---|---|---|
| Level | Exact | Within ±2 (arrow) | >2 off (arrow) |
| School | Exact | — | Wrong |
| Casting Time | Exact tier | Adjacent tier (arrow) | >1 tier off (arrow) |
| Range | Exact tier | Adjacent tier (arrow) | >1 tier off (arrow) |
| Components | Exact | ≥1 letter in common | No overlap |
| Concentration | Exact | — | Wrong |
| Ritual | Exact | — | Wrong |
| Duration | Exact tier | Adjacent tier (arrow) | >1 tier off (arrow) |
| Class | Exact same set | ≥1 class in common | No overlap |

**Column tooltips**: Each column header uses a `data-tip` attribute. CSS `::after` pseudo-element shows a styled tooltip on desktop hover. Tooltip container requires `overflow: visible` on `.spd-container` (do not revert to `overflow: hidden`).

**Class abbreviations** (defined in `CLASS_ABBREVS` constant): Brd/Clr/Drd/Pal/Rgr/Sor/Wlk/Wiz

**localStorage keys**: `spd_stats_v2`, `spd_today`, `spd_seen_howto`

---

### Holdle (`/assets/js/holdle.js`)

Texas Hold'em poker game. Player faces 3 randomly selected AI opponents each day (seeded from date). 3 hands are played per session; chip total carries over. Starting chips: 1,000.

**localStorage keys**: `hd_stats_v2`, `hd_alltime_v2`, `hd_ai_stats_v3`, `hd_today`, `hd_chips`, `hd_seen_howto`, `hd_bonus_date`

**Daily AI selection**: `getDailyAIIndexes(dateStr)` shuffles indices 0-5 using a seeded RNG and returns 3 for the day. Same 3 opponents for all players on a given date.

**AI Personalities:**

| ID | Name | Style | Aggression | Decide fn | Notes |
|---|---|---|---|---|---|
| 0 | David | Bluffer | Very High | `davidDecide` | Raises frequently with weak hands; 55% bluff-raise post-flop; last hand can all-in |
| 1 | Peter | Rock | Very Low | `peterDecide` | Only plays premium hands; never goes all-in (too conservative) |
| 2 | Jon | Math | Medium | `jonDecide` | Calculates pot odds; on last hand with equity > 0.80 will all-in |
| 3 | Caleb | Draw Chaser | Medium | `calebDecide` | Loves suited hands; last hand will all-in on strong draws (oc >= 8) |
| 4 | Mandy | Balanced | Medium | `mandyDecide` | Reads pot odds + mixes in aggression; last hand will all-in with equity > 0.70 |
| 5 | Madelyn | Random | Unpredictable | `madelynDecide` | Completely random; all-in only available on last hand |
| 6 | Josh | Semi-bluffer | Low-Medium | `joshDecide` | Plays decent hands sensibly; ~15% preflop bluff, ~18% post-flop bluff; all-in on last hand with strong hands |

**Hand-awareness rules** (all AIs):
- Hand 1 (`handNum=0`): raises capped at 45% of stack via `safeRaise()`; no all-in actions
- Hand 2 (`handNum=1`): raises capped at 70% of stack; no all-in actions
- Hand 3 (`handNum=2`): no raise cap; all-in allowed for appropriate personalities (David, Jon, Caleb, Mandy, Madelyn, Josh); Peter never goes all-in regardless

**AI chip persistence**: AI stacks start at 1,000 each day and carry over between hands within the day (same as the player). Saved in `hd_today.aiChips[]` and restored on page reload. Each new day `buildAIStates` resets them to 1,000.

**Daily bonus**: Player receives 100-500 chips (in increments of 10, matching BlackJackdle style) each day on their first visit.

**Madelyn peek feature**: On each new hand, there is a 1% chance Madelyn's hole cards briefly appear face-up with a chat bubble ("Is this good??") for ~2.4 seconds before flipping back over and play begins. Implemented in `maybeShowMadelynPeek()`.

**Per-AI head-to-head stats**: `hd_ai_stats_v3` stores `{ [aiId]: { w, l, f } }` - wins, losses, and folds per AI across all sessions. Updated in `recordAIStats(type)` called from `finishHand`. Displayed in the stats modal under "Head-to-Head" with W/L/F columns and win percentage per AI.

**Betting flow:**
- Pre-flop: AIs act first (SB/BB posted), then player acts (button). If player raises, AIs respond again. If an AI re-raises, player gets one more action.
- Post-flop (Flop/Turn/River): Player acts first, then AIs. If an AI raises, player gets another action before street advances.
- `proceedAfterPlayerAction()` handles the re-action loop for both streets.

**Side-pot payouts** (v3.0.0): `doShowdown()` distributes the pot in contribution layers - each contender (player `playerTotalBet`, AIs `ai.totalBet`) can only win pot layers their own contribution reaches. Folded players' chips are dead money won by layer winners; a top layer nobody live matched (an uncalled bet) is refunded to its contributor. Split layers give the floor share to each winner and the remainder to the first, so chips are always conserved exactly. `playerTotalBet` tracks the player's full hand contribution (ante + every street) and is the basis for `playerNet`; do not use `playerStreetBet` for hand results (it resets each street).

**Display conventions**: AI raise bubbles read `RAISE TO <n>` where n is the street total (including ante on preflop). At showdown the pot is zeroed and all stack labels refreshed in the same tick as the payout.

**Card highlighting**: `getRelevantCards(combo)` strips kicker cards from the best 5-card combo, returning only the cards that form the named hand (e.g. for "Pair of Aces" - returns only the 2 aces, not the 3 kickers).

**Sequential dealing**: `dealHoleCardsSequentially()` deals in poker order (P, AI0, AI1, AI2, P, AI0, AI1, AI2) with 190ms gaps. `dealFlop()` deals 3 community cards with 220ms gaps.

---

### Liar's Dice (`/assets/js/liarsdice.js`)

Page lives at `/liarsdice/`; favorites catalog id is `liarsdice`. Internal identifiers keep the original `bf` prefix (localStorage `bf_*`, DOM ids `bf-*`, CSS `.bf-*`, `window.BFGame`) - renaming those would reset playtester stats for no user-visible gain.

Daily Liar's Dice. Player + 3 daily AI opponents (same 7-character cast as Holdle, date-seeded via `getDailyAIIndexes`), 5 dice each, **no wilds**, **sudden death** - one lost challenge eliminates you entirely.

**localStorage keys**: `bf_stats_v2`, `bf_today`, `bf_seen_howto`

**Rules implemented**: bids are (quantity, face) claims about ALL dice on the table. A raise must be `q > curQ` (any face) or `q == curQ && f > curF`. Quantity is capped at total dice on the table; if the current bid is at max (q == totalDice, f == 6) the next player is forced to challenge. Challenge reveals all dice: bid true → challenger out; bid false → bidder out. Player elimination ends the day immediately (AIs do not finish the table). After each elimination, survivors reshake and a new round starts with the seat after the eliminated one; round 1 opens with the player.

**Determinism / anti-refresh**: dice for round r come from `mulberry32(dateSeed + r * 7919)`; AI decisions use `mulberry32(dateSeed + round * 7919 + 131 + turnCount * 97)`. Full game state is saved to `bf_today` after every action and restored mid-round on reload (including mid-reveal).

**AI personalities** (params on `AI_DEFS`: `challenge` = call-liar probability threshold on P(bid true), `bluff` = chance of bidding a face they barely hold, `jump` = chance of a +2 quantity jump): David bluffs heavily and rarely calls; Peter calls early and never bluffs; Jon plays the exact binomial probabilities; Caleb pushes his best face; Mandy is balanced with noise; Madelyn is chaotic with random Liar calls; Josh is a light semi-bluffer. Probability engine is `probAtLeast(need, n)` = P(Binomial(n, 1/6) >= need) over the dice the AI cannot see. All AIs get more suspicious when a bid exceeds half the table's dice.

**Stats** (`bf_stats_v2`): played, wins, streaks, `place[0..3]` (finishes indexed by AIs outlasted; 3 = won the table), and `hh` head-to-head records - only challenges the player was part of count (player eliminated an AI, or an AI eliminated the player).

**Dice rendering**: `makeDie(face, cls)` builds a 3x3 CSS grid with pip cells (`.bf-die`, size variants `bf-die-sm/-bid/-pick`, hidden AI dice use `.bf-die-hidden` with a "?"). Public API on `window.BFGame`: `showStats`, `closeStats`, `shareStats`, `showModal`, `closeModal`.

---

### Net Zero (`/assets/js/netzero.js`)

Page lives at `/netzero/`; favorites catalog id is `netzero`. Internal identifiers keep the original
`sb` prefix (localStorage `sb_*`, DOM ids `sb-*`, CSS `.sb-*`, `window.SBGame`) - the game was built
as "Sabaac" and renamed before it ever shipped, so renaming internals would only churn code.

Daily closest-to-zero card game. Player + 3 daily AI opponents (same 7-character cast as Holdle,
date-seeded via `getDailyAIIndexes`), 3 rounds, then a showdown.

**localStorage keys**: `sb_stats_v2`, `sb_today`, `sb_seen_howto`

**Cards**: A through 10 in all four suits, no face cards. Black (♠ ♣) adds its value, red (♥ ♦)
subtracts. Hand total is the sum; closest to zero wins. Exactly zero is a "Pure Net Zero".

**Tie-breaking** (`betterKey`, applied in order): smaller absolute total wins; then a positive
total beats a negative one of the same size (+2 beats -2); then the hand with **more cards** wins;
then the **highest single positive card** (`seatKey.hi` via `topPositive`) - a pair of 7s and a pair
of 3s both total zero, and the 7s take it. If two hands match on all four, neither beats the other
and `showdown` puts both in `outcome.winnerSeats` - **the win is shared**, and the player counts as
a winner if they are in that list. Keep the how-to modal's tie wording in sync with this order.

**The face-up card**: exactly one card sits face up on the table (`upCard`), dealt from the deck
during `freshGame` and persisted in `sb_today`. **Swap exchanges a hand card with `upCard`** - the
player takes the face-up card and the card they gave up becomes the new face-up card for everyone.
Swap never touches the deck; only Draw does. `aiDecide` evaluates swaps against the actual `upCard`
value rather than guessing, and a Shift discards the face-up card and deals a fresh one. On restore,
a save with no `upCard` (from before the mechanic existed) deals one so swapping cannot be dead for
the rest of the day.

**Rounds**: everyone starts with 2 cards; each turn is Stand, Draw (up to `HAND_MAX`), or Swap.
After rounds 1 and 2 two dice are rolled - **doubles trigger a Shift**, throwing out and redrawing
every hand. Do not call these "spike dice" in player-facing copy; they are just "the dice".


---

### Shut the Box (`/assets/js/shutthebox.js`)

Page lives at `/shutthebox/`; favorites catalog id is `shutthebox`. Internal identifiers use the
`stb` prefix (localStorage `stb_*`, DOM ids `stb-*`, CSS `.stb-*`).

Daily solo dice game. Tiles 1-9 start standing; roll two dice and flip down any set of standing
tiles summing exactly to the roll. Dice are date-seeded via `drawDice(rollIndex)` so the sequence of
rolls is the same for everyone and a refresh cannot re-roll.

**localStorage keys**: `stb_stats_v2`, `stb_today`, `stb_seen_howto`

**Choosing tiles**: any subset that sums to the roll is legal - a 7 can be the 7, or 3+4, or 1+2+4.
`canMake(target)` does a proper subset-sum over the standing tiles to decide whether the roll is
playable at all; a roll with no valid subset ends the game. **Selection is confirmed explicitly with
the Shut button** (`#stb-shut-btn`), enabled only when `selSum() === curRoll.target`. Do not
auto-commit when the running total happens to match - that silently robs the player of the choice
between one tile and an equivalent combination.

**One die**: once 7, 8 and 9 are all shut (`oneDieAllowed()`), the player may roll a single die.

**Scoring**: the sum of tiles left standing when no move is possible; lower is better, and shutting
all nine is a perfect 0.


---

### Yachtdle (`/assets/js/yachtdle.js`)

Page lives at `/yachtdle/`; favorites catalog id is `yachtdle`. Internal identifiers use the `yc`
prefix (localStorage `yc_*`, DOM ids `yc-*`, CSS `.yc-*`, `window.YCGame`). The game was built as
"Yacht" and renamed before it shipped, so internals were left alone.

**The game is Yachtdle; the 50-point hand is still a "Yacht"** - same relationship Yahtzee has with
its own jackpot roll. `CATEGORIES` keeps `{ id: 'yacht', label: 'Yacht' }` and the stats row reads
"Yachts Rolled". Do not blanket-rename these.

Classic five-dice scorecard, 13 turns. Each turn allows up to 3 rolls with holds, then the hand must
be committed to one of the 13 boxes; a used box is locked, so a bad turn may mean scoring a zero.

**localStorage keys**: `yc_stats_v2`, `yc_today`, `yc_seen_howto`

**Dice are rolled per player, not date-seeded.** Full state is therefore persisted after every roll,
hold and assignment - `saveToday()` runs *before* anything paints, so a refresh restores the exact
dice on the table rather than granting a fresh roll. Do not move that save later.

**Scoring**: upper section Ones-Sixes with a **+35 bonus at 63**; lower section three/four of a kind
(sum of dice), full house 25, small straight 30, large straight 40, Yacht 50, chance (sum). Five of a
kind does **not** count as a full house. Max possible is 375.

**Dice rendering**: each die is a 6-face CSS cube (`FACE_PLACE` / `FACE_SHOW`, opposites sum to 7) that
tumbles two full turns onto its face, the same treatment Shut the Box uses. Dice elements are built
once at boot and reused - rebuilding them mid-tumble throws away the transition. Only dice that
actually moved animate, so held dice sit still, and the scorecard stays locked while dice are in the
air so previews cannot be read early.


## Security Practices

### No Advertising (AdSense removed)
DailyJamm does **not** use Google AdSense or any other ad network. The only analytics are Google Analytics (`G-XLRXG28EZV`) and Microsoft Clarity, both consent-gated (below). Do not add ad scripts. **The Google tag for G-XLRXG28EZV must have no other destinations**: in Dec 2026 its container still sent to G-C63RFC2PT5 and G-KVPC20M82F (removed in Google Tag settings -> Destinations). To check, run `curl -s 'https://www.googletagmanager.com/gtag/js?id=G-XLRXG28EZV' | grep -oE 'G-[A-Z0-9]{10}' | sort -u`. Google signals and ad personalisation are off in the GA admin and must stay off.

### Cookie Consent & Analytics Gating (`/assets/js/consent.js`, Dec 2026)
- **No analytics script is fetched and no analytics cookie is set until Accept.** Neither gtag.js nor Clarity is in any page's markup; `consent.js` injects both after consent, on `dailyjamm.com` only (the hostname gate stays).
- The banner (`#dj-consent`) is injected on **every** page (it used to be on 7 of 17) with **Accept and Decline of equal size and weight**. It names both tools and what they collect; the full detail is in the privacy policy.
- **"Cookies & your data"** (`DJConsent.open()`, any `[data-consent-open]`; a button in the drawer's Info section and on the privacy page) changes the choice, clears this device's data, and links to account deletion. Decline after Accept deletes the first-party analytics cookies and reloads.
- **Global Privacy Control** (`navigator.globalPrivacyControl`) counts as Decline when there is no stored choice: no banner, no analytics.
- GA is configured with `allow_google_signals:false` and `allow_ad_personalization_signals:false`, and Clarity gets `consentv2` with `ad_Storage:'denied'` - no advertising features, ever. Google signals should also stay off in the GA admin.
- **Cloudflare Web Analytics must stay OFF** in the Cloudflare dashboard. It injects its own beacon outside our markup (our CSP blocks it), so it bypasses consent entirely if the CSP is ever loosened.
- `tests/consent.mjs` serves the working tree AS dailyjamm.com (so the hostname gate is open), aborts every analytics request, and asserts none is even attempted before Accept, on all 17 pages.
- Do not add "advertising" to the notice; there is none.

### Game pop-ups and the keyboard (`menu.js`, Dec 2026)
Every game overlay (`.fixed.inset-0[id$="-modal"]`, shown by removing `hidden`) gets `role="dialog"`/`aria-modal`, focus moved in on open and returned on close, Tab kept inside, and Escape closing it (by clicking the overlay, so the game's own close logic runs) - all from one MutationObserver in `menu.js`. A new game's modals get it for free as long as they follow that pattern. Game pieces that are clicked must be buttons, or `role="button"` + `tabindex="0"` + Enter/Space (Net Zero's cards).

### DOM Safety — No `innerHTML` with User/External Data
- **Never** assign `innerHTML` with values derived from user input, localStorage strings, or external data fetches.
- For stat rows, use `DJUtils.setStatRows(containerId, rows)` — defined in `/assets/js/utils.js`.
- For suggestion dropdowns and result dots, use `document.createElement` + `textContent`.
- `innerHTML` is acceptable only for clearing a container (`el.innerHTML = ''` → prefer `el.textContent = ''`) or static strings with no variable interpolation.
- The existing `escHtml()` utility in `main.js` is available for Themedle-specific escaping needs.

### Default privileges in `public` are the recurring trap

Supabase's `public` schema ships `alter default privileges ... grant` for **both tables and
functions** to `anon` and `authenticated`. A migration that grants what it needs without revoking
the rest leaves the extra grant in place, and `revoke ... from PUBLIC` does **not** remove it -
`PUBLIC` is a different grantee from `anon`.

It has now bitten twice:

- **0010, functions.** Every definer function was `anon`-executable on production. Not exploitable
  - each refuses when `auth.uid()` is null - but not the stated posture.
- **0013, tables.** `game_defs` had INSERT/UPDATE/DELETE granted to `anon` and `authenticated`.
  RLS blocked the writes because every policy is SELECT-only and no policy for a command means
  deny, which was **verified by actually attempting an UPDATE and an INSERT as a signed-in user**,
  not by reading the policies.

**`app_dev` and `app_tst` are correct by construction** - a schema you create inherits no default
privileges - so neither bug can be reproduced in nonprod. Check `public` explicitly after any
migration:

```sql
select c.relname, has_table_privilege('authenticated','public.'||c.relname,'INSERT')
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relkind='r';
select p.proname, has_function_privilege('anon', p.oid, 'execute')
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public';
```

Supabase's own linter catches some of this: `get_advisors(type: 'security')`. Run it after DDL.

**`name_history` and `name_reports` have RLS on and NO policy, deliberately.** The linter reports
that as INFO; it is the lock, not a gap. Only the Edge Function touches them, as `service_role`,
which bypasses RLS. **Do not "fix" it by adding a policy.**

**Only `dj_today` is `anon`-executable** (verified on prod, December 2026). The boards were
`anon` until migration 0015 made the leaderboards page signed-in only. Everything else is
`authenticated` only, and `get_game_global` is deliberately among them so the Everyone tab is a
real sign-in incentive rather than a cosmetic one.

**`dj_today` must keep `anon`: the nightly keepalive (`.github/workflows/supabase-keepalive.yml`) pings it, signed out, to stop free-tier projects pausing.** It pinged `get_site_stats` until migration 0015 made that signed-in only, and every run then failed (401) on each schema 0015 had reached - GitHub emails the repo owner about each failed run. Revoke anon from `dj_today` and the keepalive must change in the same commit.

**Four functions are dead and should be dropped** when a hand-run SQL session is available:
`get_leaderboard`, the 3-arg `get_game_board`, and in `app_dev` only `get_period_summary` and
`get_my_lifetime`. Nothing in `/assets/js` calls them. `DROP` is refused through the MCP tooling,
which is why they are still there.

### What the write functions already refuse

Verified by calling them with a real role rather than by reading them: a score outside
`game_defs` min/max (`out_of_range`), an unknown game (`unknown_game`), a stats blob over 16KB
(`stats_too_large`), a day state over 32KB (`state_too_large`), and any write at all with no
session (`not_authenticated`). The user id always comes from the verified JWT, never the body.

**What is NOT defended, and is accepted:** a determined player can forge a score for a game whose
outcome is not date-seeded, because the result is computed in the browser. `submit_score` keeps
one row per player per game per day, so it is one forged score per day, and `imported` stats never
rank. Making this airtight means running the games server-side, which would break playing signed
out - a trade deliberately not made.

### Running SQL (`supabase/run-sql.sh`)

`supabase/run-sql.sh nonprod <file | -q "SQL">` runs SQL through the Supabase Management API with the personal access token from the macOS Keychain (service `dailyjamm-supabase-token`; the token is never printed or passed on a command line). **That token is org-wide and can reach production**, so the script refuses `prod` without `--approved`, refuses a `.public.sql` file on nonprod and a nonprod file on prod. Use `--approved` only after gate-2 approval of that specific release. The claude.ai Supabase connector auto-declines destructive SQL in the VS Code session, which is why this exists. Apply a migration to `app_dev` first, `app_tst` at gate 1, `public` at gate 2.

### Privacy policy and terms are part of the release

`/privacy/` and `/terms/` describe what is collected, what is stored, what is **public**, and how
to delete it. Any change to those facts changes those pages, in the same release - not afterwards.
What counts: a new thing stored server-side, a new third-party script, a new field shown next to a
username, a change to retention or deletion.

**Bump `Last updated` whenever the text changes.** The accounts release rewrote both pages -
Google sign-in, email, Supabase, deletion, leaderboard visibility - and shipped them still dated
three weeks earlier, which the privacy policy's own "Changes to This Policy" section promises not
to happen. A stale date on a materially changed policy is worse than an ugly one.

**Describe the mechanism, not the intention.** The policy once said both analytics tools "load
only after you accept", while gtag.js was a static tag that loaded for everyone. Since the Dec 2026 privacy patch it is
true - both are injected by `consent.js` after Accept - and `tests/consent.mjs` keeps it true.
The Dec 2026 audit also found the policy promising "email + Google ID" while Supabase kept the Google
name, picture and every session's IP; migration 0020 fixed the data rather than the wording. When
in doubt, check what is actually stored (`auth.users` metadata keys, `auth.sessions`) and what the
browser actually requests, not the previous wording.

**Third-party content needs its credit.** Spelldle's data is the SRD 5.2 (CC BY 4.0): the
attribution sits in Spelldle's How to Play, on About and in the Terms, and must stay. The fonts'
OFL licence is `/assets/fonts/OFL.txt`. **Themedle's theme-song clips are copyrighted recordings**
and are the site's largest copyright exposure; the Terms carry a copyright-complaint contact. They
were moved out of the repo to R2 so a takedown hits the audio, not the GitHub repo that hosts the
whole site - never add audio back under `/assets`. **The git history was purged of `assets/audio/` on 2026-12-23** (`git filter-repo --invert-paths --path assets/audio`, every branch force-pushed). Never commit audio again: one commit puts it back in the history for good.

**Commitments the public pages make, which code changes must keep true** (Dec 2026 audit):
- **AI disclosure.** About and the privacy policy ("How We Build DailyJamm") say DailyJamm is made by two people with help from Claude, and that **no player data is ever sent to an AI tool**. Never wire player data into an AI API without changing both pages first.
- **Terms**: governed by **Kansas** law. The owner is "DailyJamm". There is a **Copyright Complaints** section with a contact for takedowns. Accounts are 13+, the casino-style games are 18+, and chips have no cash value.
- **Player-facing copy says "computer opponents", not "AI opponents"** (pages and catalog.js), so the AI disclosure is not muddied. Internal names (`AI_DEFS`, `aiChips`) stay as they are.
- **Compliance-only patches carry no release notes or bell bump** (the user's choice for the Dec 2026 privacy patch and the R2 move). Policy and terms changes still bump their `Last updated` dates and the sitemap `lastmod`.

**Store less than the policy allows, and keep the policy honest about what is public.** Only
`scores` and `username` are public. The `progress.stats` blob (migration 0009) is per-player and
owner-visible only - the policy says so explicitly, so a future change that exposes it is a policy
change too.

### Security Headers

The CSP ships as a `<meta http-equiv>` tag on every page. That covers script/style/connect/img
sources, but **`frame-ancestors` is ignored in a meta tag** - framing protection can only come
from a real response header.

- **Test / dev (Cloudflare Workers):** the repo's `_headers` file supplies `X-Robots-Tag: noindex`
  plus `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `frame-ancestors 'none'`, and a
  `Permissions-Policy`. Keep `_headers` out of `.assetsignore` or Cloudflare will not see it.
- **Production (GitHub Pages behind Cloudflare):** Pages cannot set custom headers and **ignores
  `_headers` entirely**. Prod headers must be added as a Cloudflare **Transform Rule ->
  Modify Response Header** on dailyjamm.com. Do not add `X-Robots-Tag: noindex` there.
- If production ever moves onto a Cloudflare Worker, **delete the `X-Robots-Tag` line from
  `_headers` first** - otherwise the live site is deindexed on the next deploy.

**Subresource Integrity:** `cdn.tailwindcss.com` does not send CORS headers, so `integrity` is
not usable on it - adding one forces a CORS-mode fetch whose opaque response fails validation
and blocks the script. The Tailwind URL is therefore **version-pinned** (`/3.4.17`) instead, so a
CDN-side version bump cannot silently change what every page executes. Re-pin deliberately when
upgrading.

### Content Security Policy

All pages carry a `<meta http-equiv="Content-Security-Policy">` tag. `connect-src` is the
directive that has caused real outages, so what each entry is for:

| Entry | Needed by |
|---|---|
| `'self'` | puzzle and spell JSON |
| `https://*.supabase.co` | accounts, game state, leaderboards (**not on `404.html`**, which loads no `account.js`) |
| `https://*.google-analytics.com` | GA4 `/g/collect`, including the regional `region1.` hosts |
| `https://analytics.google.com`, `https://*.analytics.google.com` | GA4 `/g/collect` |
| `https://stats.g.doubleclick.net` | GA4 `/g/collect` |
| `https://www.googletagmanager.com` | gtag container |
| `https://*.clarity.ms` | Microsoft Clarity |
| `https://accounts.google.com` | Google Identity Services |

**GA was blocked by our own CSP and nothing said so.** `connect-src` listed only
`www.google-analytics.com`, correct for Universal Analytics; GA4 posts to
`analytics.google.com`, `stats.g.doubleclick.net` and the regional `*.google-analytics.com` hosts
instead. **Two things hid it**: `script-src` allows googletagmanager.com, so gtag.js loads
perfectly and the tag looks installed while being unable to transmit; and `gtag('config')` is
hostname-gated to `dailyjamm.com`, so no beacon is ever attempted on dev or tst and the console
violation could only appear in **production**. Google Search was unaffected (Search Console reads
Google's crawler, not the page) and Clarity was never blocked.

`https://www.google.com` is deliberately **not** allowed. gtag posts there for ads and the
conversion linker; allowing the whole domain is far broader than analytics needs.

**Themedle** additionally needs `media-src https://audio.dailyjamm.com` for its clips, which come from R2 and not the repo (see the Themedle note under the head template). GSI needs four allowances, one
non-obvious - see the Account System section.

**`tests/csp.mjs` is the guard.** It probes the policy directly rather than waiting for a beacon,
since no beacon happens outside production, and it includes a disallowed host as a control so a
listener that never fires fails loudly instead of passing everything. Run it against production as
well as dev - production is the only place GA is live.

If you add a new external script, font, frame or API endpoint, update the CSP on every affected
page and add it to `tests/csp.mjs` if a request to it has to succeed.

### Referrer Policy
All pages include `<meta name="referrer" content="strict-origin-when-cross-origin" />` to prevent leaking full URLs to third-party sites via the `Referer` header.

---

## Common Pitfalls
- **Info pages (about, privacy, terms, releases) scope their `<style>` under `.page-wrap`.** They load Tailwind, whose preflight is injected AFTER the page's own block, so a bare `h1 {...}` or `p {...}` lost at equal specificity - every heading rendered at 16px with no paragraph spacing, in production too, until v4.0.0. Any rule added there must start `.page-wrap`.
- **An author `display` rule beats `hidden`** - and game pages hide the evidence. `[hidden]` is
  styled by the browser's own stylesheet, and **author CSS outranks user-agent CSS**, so
  `.thing{display:block}` on an element carrying `hidden` renders it anyway. This shipped: the
  account modal's fallback sign-in button appeared beside Google's, giving two "Sign in with
  Google" buttons - **but only on pages without Tailwind**. Tailwind's preflight re-declares
  `[hidden]{display:none}` as author CSS, so all ten game pages masked it and only the home and
  info pages showed it. `styles.css` now opens with `[hidden]{display:none!important}` so the
  class of bug cannot return. **Test the home page, not just a game page** - they have different
  CSS baselines - and assert on rendered height or computed display, never on `el.hidden`, which
  stayed perfectly `true` the whole time the button was on screen.

- **One-line ellipsis text needs a real line-height**: `overflow:hidden` clips to the line box, and with `line-height:normal` DM Sans descenders (g, p, y) hang below it - Safari cut them off. Every `white-space:nowrap;overflow:hidden;text-overflow:ellipsis` element sets `line-height:1.45` (one rule near the end of `styles.css`); add new ones to it.
- **Curly quotes**: Always use straight quotes in JS (`'` and `"`, never `'` `'` `"` `"`). Curly quotes in onclick handlers cause silent JS failures.
- **Nav sync**: The drawer is generated on every page by `tools/build.py` from `catalog.js`. Never hand-edit a page's `<nav id="drawer">` - re-run the tool (`--check` and `tests/curated.mjs` catch drift). "Your favorites" is the exception: `favorites.js` injects it at runtime and it must NOT be in the markup.
- **Inline header CSS**: Never define `.site-header`, `.site-brand`, `.hamburger`, `.backdrop`, `.drawer`, or `.menu-*` CSS inside a page's `<style>` block. All of that lives in `/assets/css/styles.css`. Duplicating it inline causes visual inconsistency across pages (different font sizes, colors, blur values) and was the root cause of the "DailyJamm moves and changes style" bug. Every page must link styles.css and use `class="site-header"` / `class="site-brand"` with no extra Tailwind classes on those elements.
- **Header inner wrapper**: Do not add a wrapper `<div>` inside `<header class="site-header">`. The header is a flex container itself — all children (hamburger, brand link, spacer, buttons) are direct flex children.
- **iOS safe areas**: Always include `viewport-fit=cover` and `apple-mobile-web-app-status-bar-style` metas.
- **GitHub Pages cache mismatch**: After pushing JS + data file changes together, Pages may serve a stale JS with the new data (or vice versa), causing JS errors caught as "Failed to load puzzle." If this happens, a hard refresh or waiting a few minutes resolves it. Ensure JS and data changes are compatible in both old and new states when possible.
- **Version EVERY asset, not just `styles.css`**: all `/assets/js/*.js` and `/assets/css/*.css` tags
  carry a `?v=YYYYMMDD` query. Production serves these with `cache-control: max-age=14400`, so an
  unversioned file can sit in a browser for four hours after a release - long enough for a new game
  to be missing from the favorites catalog while the page that references it is already live. The
  test and dev Workers send `max-age=0, must-revalidate`, so **this class of bug is invisible on
  test and only ever appears in production**. Bump every asset's version together when releasing.
- **`styles.css` cache busting**: All pages link to `styles.css` with a version query string (bumped every release; `grep` for the current one rather than trusting a number written here). Whenever `styles.css` gains new rules (e.g. adding a new game), bump this version on ALL pages - otherwise mobile and desktop browsers serve the old cached CSS and new game elements render unstyled. Update the version in all **17** pages: `index.html`, `404.html`, the 10 game pages, `/leaderboards/`, and `about`/`privacy`/`releases`/`terms`. Bump every asset together, not just `styles.css` - `tests/curated.mjs` and a quick `grep -ro '?v=[0-9a-z]*' --include='*.html' .` will tell you if one drifted.
- **New external resources**: If you add a new CDN, font, or API endpoint, update the CSP meta on every affected page. Forgetting this will silently block the resource in supporting browsers.
- **Bare `JSON.parse` aborts boot**: Never call `JSON.parse(localStorage.getItem(...))` without a try/catch at the top level of a boot function. A malformed stored value will throw, silently aborting `boot()` mid-execution — game state never restores, result panels stay empty, and there is no visible error. Always wrap in try/catch or use `DJUtils.loadJSON()` which handles this safely.
- **Stats key versioning**: When adding fields to a stats object that old saves won't have, bump the key suffix (e.g. `_v2` → `_v3`) rather than trying to migrate. Stale data under the old key is simply ignored and users start fresh. Do not remove the old key proactively — it ages out naturally as players accumulate new data.
