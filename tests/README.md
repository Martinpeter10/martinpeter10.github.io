# Browser tests

Drives the real Chrome on this machine against a live environment. Catches the
class of bug `curl` cannot see: CORS preflight rejections, uncaught
`ReferenceError`s from script-ordering assumptions, and a hydration gate that
fails to open.

Not part of the site. `tests` is excluded from the GitHub Pages build by
`_config.yml` and from the Cloudflare upload by `.assetsignore`; `node_modules`
is gitignored.

## Setup

Needs Node. Homebrew's `node` wants an accepted Xcode licence; the prebuilt
tarball does not:

```sh
curl -sSL https://nodejs.org/dist/v24.21.0/node-v24.21.0-darwin-arm64.tar.gz | tar xz
export PATH="$PWD/node-v24.21.0-darwin-arm64/bin:$PATH"
```

Then, once:

```sh
cd tests && npm install
```

Playwright uses the Chrome already installed (`channel: 'chrome'`), so there is
no browser download.

## Running

```sh
node smoke.mjs                        # dev, signed out
node smoke.mjs --signed-in            # dev, with an injected session
node smoke.mjs --base https://tst.dailyjamm.com
node smoke.mjs --headed               # watch it happen
```

`--signed-in` needs a Supabase personal access token:

```sh
export SB_TOKEN=sbp_...
export DJ_PUBLISHABLE=sb_publishable_...
```

## today.mjs - not played / in progress / played, with no new state

```sh
node today.mjs                 # signed out
node today.mjs --signed-in     # also: another device's progress, favorites + marks sync, sign-out restore
```

Opens the **real** games and asks `DJToday` what it thinks, because the trap
is a game that saves a fresh board the moment the page opens (Themedle, Liar's
Dice, Net Zero, Shut the Box): opening one must still read "not played", and
one real move must turn it into "in progress". The signed-in half touches only
the autotest account's rows and deletes them afterwards.

## home.mjs - the v4.0.0 home page, driven like a player

Heading and cassette name the puzzle day; Side A status and Up next; all ten
finished; Side B marks set by following a link (and a drawer link) and cleared
by the Played tag; hearts; **drag-to-reorder by the handle**, arrow-key
reorder, remove; adding a custom link (a `javascript:` one is refused, and a
name with markup is shown as text); the mobile drawer's Escape / backdrop /
focus handling.

## yearreview.mjs - "Your <year> in DailyJamm"

Seeds a small known year for the autotest account (our games as `scores`,
other sites as `linked_marks`, one play 400 days ago that must count only in
the lifetime line) and opens the dev preview (`?yearreview=<this year>`) to
check the page states it exactly: the title's year, totals, streaks,
most-played order, a highlight, January-to-December month bars. Then, with
no preview, the real season: the one-line teaser between seasons, the
season dates (Dec 1 - Jan 15, never before 2027) and the year the teaser
promises. Also hidden signed out, and no sideways scroll on a phone. Needs
`SB_TOKEN`; the preview only works on dev and localhost.

## curated.mjs - the catalog and every drawer agree

No browser. `assets/js/catalog.js` is the one list of games; this checks its
shape (strict JSON, unique slugs, covers exist, alphabetical linked games,
release-ordered originals) and that every page's generated drawer still
matches it - i.e. nobody hand-edited a page or forgot `tools/build.py`.

## games.mjs - plays each game, several ways

```sh
node games.mjs                    # every game, every case
node games.mjs --only chainlink   # one game
node games.mjs --case win         # one case
node games.mjs --headed           # watch it play
```

Per game: a win, a partial/alternative outcome, and a loss - then two cases that
are not game-specific but are where the real bugs lived:

| Case | What it protects |
|---|---|
| outcomes | score stored, matches the screen, stats rolled up, extras counted **once**, day complete |
| replay-after-finish | reloading a finished game does not double-count or reopen the day |
| signed-out | the result is **queued**, not submitted, and never reaches the boards |

### It plays as a dedicated account

`session.mjs` creates and uses `autotest@dailyjamm.invalid`, never the site
owner's account, and every read and wipe is scoped to that user id. `wipe()`
throws if called without one.

This matters: the tests delete rows. An earlier version played as the first user
in the project and destroyed real play data, then left a fake score behind -
and one row per player per game per day means a leftover blocks the real score
for the rest of the day.

### Replicated puzzle rules will drift

`games/*.mjs` recomputes each game's answer using the same rule the game uses.
That duplication is the weak point: the Spelldle module first used canonical
mulberry32 while the game uses a variant (`>>> 0` not `| 0`, and `| 0` not
`^ t`), so every computed answer was wrong. The suite reported it as "nothing
was stored", which looked like an app bug.

`games.mjs` now guards for this: if a winning plan does not end the game, it
fails with *"this test's puzzle rule has drifted from the game"* rather than
the downstream symptom.

## store-stats.mjs - cross-device stats, no credentials needed

```sh
node store-stats.mjs
```

The only suite here that needs neither a token nor a deploy. It loads
`assets/js/store.js` into a `vm` context with stubbed `localStorage`,
`document` and `DJAccount`, and asserts the stats contract: a second device
hydrates the account's blob, a first sign-in seeds its history UP exactly once
(`p_merge`), a stale or freshly installed device cannot overwrite the account,
sign-out leaves nothing behind, consecutive writes coalesce into one round
trip, and **every failure path still opens the gate**.

Run it after touching `store.js`. Two `[DJStore]` warnings in the output are
deliberate - the last cases make the RPC reject on purpose.

## stats.mjs - the same contract, end to end

```sh
node stats.mjs
node stats.mjs --only chainlink --headed
```

Needs `SB_TOKEN` and a dev deploy. Primes `localStorage` directly rather than
playing a game (gameplay is `games.mjs`'s job) and checks the real round trip
through `save_game_stats` / `get_game_state`, including the reported bug as a
case: played on one device, signed in on another, stats must follow.

## header.mjs - header controls stay right-aligned

```sh
node header.mjs
```

Asserts the invariant, not a distance: the rightmost control hugs the edge and
the rest run right-to-left in order (account, bell, trophy). An earlier version
capped every control at 95px from the right edge and reported 14 failures
against a correctly aligned header - with four buttons the leftmost is ~116px
in by construction.

## gis.mjs - the Google sign-in button renders

```sh
node gis.mjs
node gis.mjs --base https://tst.dailyjamm.com
```

Sign-in itself cannot be driven (Google blocks automation - that is why
`session.mjs` mints a JWT). Everything up to the click can be, and that is
where the bugs were: the library loading past the CSP, `renderButton` putting
its iframe in the slot, no CSP violation anywhere, and the fallback link being
present.

The CSP one is worth knowing about: GSI injects `/gsi/style` into the **parent**
document, so a `style-src` without `accounts.google.com` blocks it - and the
button still appears, because that part is an iframe with its own CSP. The
thing you look at works.

A missing **Authorized JavaScript origin** is reported as **PENDING**, not a
failure. It means the code is right and the Google console needs that
environment's hostname.

## globalpanels.mjs - the Everyone panel fits the game

```sh
node globalpanels.mjs
```

`globalstats.mjs` covers the signed-OUT case (the pitch). This covers what a
signed-in player sees, by stubbing `DJAccount` and feeding fixtures shaped
exactly like `get_game_global` returns. It tests the rendering, not the SQL -
the SQL is checked directly against the database.

Three shapes, because one uniform panel was wrong in two places: Chain Link's
0-20 distribution was noise, and the chip games read "Winning days: 1 (100%)"
when the panel only ever covers one day.

The empty buckets are the subtle one. A guess distribution with its zeros
missing reads as though those scores are impossible rather than unachieved,
and the bars stop lining up from one day to the next - so the test asserts the
exact count of empty rows, not just that bars exist.

## boardsintro.mjs - the one-time leaderboards spotlight

```sh
node boardsintro.mjs
```

Most of this test is the cases where it must **not** appear: already
dismissed, a brand-new visitor who should get the favorites intro first, a
game page, and after a reload. A modal that comes back is worse than one
nobody ever saw.

It also asserts the caret lands within 2px of the trophy's centre at both
390px and 375px, because a fixed offset previously pointed at the bell.

## bell.mjs - the release bell glows until acknowledged

```sh
node bell.mjs
```

One rule, and the test exists because the old rule guessed. It used to infer
whether a browser looked "new" and silently mark the release seen for those -
which opted out anyone on a fresh browser or a cleared profile, permanently,
since the flag was written on that first load.

Covers every visitor type plus the part that matters: clicking the bell stops
the glow, and it stays stopped across a reload.

## layout.mjs - nothing pushed off the edge of a phone

```sh
node layout.mjs
```

Every page at 375px and at desktop. What it catches is a control pushed
outside the viewport where it cannot be tapped - Holdle hit exactly this: it
carries a sixth header control (its opponent guide) on top of the five every
game now has, and the account button ended up 9px past the right edge.

Elements inside a deliberately side-scrolling container are **not** flagged.
Spelldle's nine-attribute grid and BlackJackdle's table both overflow on
purpose, identically on production - flagging them would be noise that trains
you to ignore the output. Checking that against prod is what separated the one
real regression from the two false alarms.

## csp.mjs - analytics can actually transmit

```sh
node csp.mjs
node csp.mjs --base https://dailyjamm.com
```

Exists because Google Analytics was blocked by our own CSP for an unknown
stretch and nothing anywhere said so. `connect-src` allowed
`www.google-analytics.com`, which was right for Universal Analytics; current
gtag posts to `analytics.google.com`, `stats.g.doubleclick.net` and the
regional `*.google-analytics.com` hosts instead.

Two things hid it, and both are worth remembering:

- `script-src` allows googletagmanager.com, so **gtag.js loads perfectly**. The
  tag is present, nothing throws, GA looks installed - and simply cannot send.
- `gtag('config')` is hostname-gated to dailyjamm.com, so GA never fires on dev
  or tst. The console violation could only ever appear in **production**.

That gate is why this test probes the policy rather than waiting for a beacon:
it fires a `fetch` at each endpoint from page context and watches for a
`securitypolicyviolation` event. A CSP refusal raises that event; a network or
CORS failure does not - which is what separates *our policy blocked it* from
*Google said no*. Only the first is a bug here.

The negative control carries its weight. A listener that never fires proves
nothing, so a host that is definitely not in `connect-src` must come back
blocked; if it does not, the test fails loudly and says the passes above it are
meaningless.

Run it against production too - that is the only environment where GA is live,
and before the fix it reported 102 failures there against 0 on dev.

## play.mjs - the original single-game script

```sh
node play.mjs            # plays today's Chain Link to a perfect 20
node play.mjs --headed   # watch it type
node play.mjs --keep     # leave the rows for inspection
```

Chain Link is deterministic - the puzzle comes from the day of year - so the
test computes today's answers, types them, and asserts a known 20/20. Then it
reads the database and checks the score landed, matches the screen, rolled up
into lifetime stats, counted the perfect game exactly once, reached the
leaderboard, and marked the day complete.

This is the half `smoke.mjs` cannot reach. It would have caught `submit_score`
failing on every call, extras being double-counted on a first play, and
Spelldle reporting a loss for every win.

**Use `dj_today()`, never `current_date`.** The games stamp rows with the
Chicago date; Postgres `current_date` is UTC. For five hours every evening they
are different days, and a query using the wrong one silently finds nothing -
which is how the first run of this test "failed".

## What smoke.mjs checks

Every page and all ten games:

- HTTP 200, and the page actually rendered text
- **no uncaught errors or console errors** (analytics blocked by consent is ignored)
- the shared header is present
- **the DJStore gate opened** - a gate that does not open is a permanently
  blank game, the worst failure in the state design
- `synced` is true when signed in and false when signed out

## Why sign-in is injected rather than driven

Google actively blocks automated sign-in, so the OAuth click-through cannot be
scripted. `session.mjs` mints a genuine JWT from the real auth server via the
admin API and writes it to the `sb-<ref>-auth-token` key supabase-js reads.
Everything after the redirect is exercised for real; only Google's own page is
skipped.

**Test data lands in `app_dev`.** Delete rows afterwards if a test submits a
score - one row per player per game per day means a leftover blocks the real one.
