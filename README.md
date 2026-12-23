# DailyJamm

**DailyJamm** is a daily games hub where players can enjoy original games built by us and discover other daily games they might enjoy.

Live site: [dailyjamm.com](https://dailyjamm.com)

---

## Our Games

### Themedle
A daily TV show theme song guessing game inspired by Wordle-style gameplay.

- Listen to a short clip of a TV theme song and guess the show title in up to 6 attempts
- Each wrong guess or skip reveals a longer clip (1 → 2 → 3 → 5 → 10 → 15 seconds)
- Autocomplete suggestions to help narrow down your guess
- Color-coded feedback on each guess (correct, wrong, skipped)
- Streak tracking and best streak saved across sessions
- Countdown timer to the next daily challenge
- All game data stored locally - no account needed
- Library of **138 TV theme songs** spanning cartoons, kids shows, and live-action series from the 80s through 2010s

Play it: [dailyjamm.com/themedle](https://dailyjamm.com/themedle)

<details>
<summary>View full theme song library (138 songs)</summary>

| | | |
|---|---|---|
| Adventure Time | All Grown Up | Arthur |
| As Told by Ginger | Avatar: The Last Airbender | Back at the Barnyard |
| Barney | Baywatch | Bear in the Big Blue House |
| Ben 10 | Between the Lions | Blue's Clues |
| Bob the Builder | Boy Meets World | Buffy the Vampire Slayer |
| Caillou | Camp Lazlo | CatDog |
| Catscratch | Charlie and Lola | Cheers |
| Chip 'n Dale Rescue Rangers | Chowder | Clifford the Big Red Dog |
| Code Lyoko | Codename: Kids Next Door | Cory in the House |
| Courage the Cowardly Dog | Cyberchase | Danny Phantom |
| Degrassi | Dexter's Laboratory | Dora the Explorer |
| Doug | Dragon Tales | Drake & Josh |
| DuckTales | Ed, Edd n Eddy | El Tigre |
| Even Stevens | Everybody Hates Chris | Family Guy |
| Family Matters | Flapjack | Foster's Home for Imaginary Friends |
| Franklin | Friends | Full House |
| Futurama | Game of Thrones | George Lopez |
| Gilligan's Island | Gilmore Girls | Go, Diego, Go! |
| Gravity Falls | Grim Adventures of Billy & Mandy | Hannah Montana |
| Happy Days | Hawaii Five-0 | Hey Arnold! |
| Home Improvement | iCarly | Inspector Gadget |
| Jay Jay the Jet Plane | Jessie | Johnny Bravo |
| Johnny Test | Kim Possible | King of the Hill |
| Law & Order: SVU | Lilo & Stitch: The Series | Little Einsteins |
| Madeline | Malcolm in the Middle | Max & Ruby |
| Mister Rogers' Neighborhood | My Life as a Teenage Robot | Naruto |
| Ned's Declassified School Survival Guide | Phil of the Future | Phineas and Ferb |
| Pokémon | Power Rangers | Recess |
| Rocket Power | Rolie Polie Olie | Rugrats |
| Samurai Jack | Saved by the Bell | Scooby-Doo |
| Seinfeld | Sesame Street | South Park |
| SpongeBob SquarePants | Steven Universe | Stranger Things |
| Teen Titans | Teletubbies | That '70s Show |
| That's So Raven | The Amazing World of Gumball | The Amanda Show |
| The Angry Beavers | The Backyardigans | The Berenstain Bears |
| The Big Bang Theory | The Big Comfy Couch | The Brady Bunch |
| The Fairly OddParents | The Flintstones | The Fresh Prince of Bel-Air |
| The Jeffersons | The Jetsons | The Magic School Bus |
| The Mighty B! | The Penguins of Madagascar | The Powerpuff Girls |
| The Proud Family | The Simpsons | The Suite Life of Zack & Cody |
| The Suite Life on Deck | The Wiggles | The Wild Thornberrys |
| The X-Files | The Xs | Total Drama Island |
| Totally Spies! | Twilight Zone | Unfabulous |
| VeggieTales | Victorious | Walker, Texas Ranger |
| Wizards of Waverly Place | Xiaolin Showdown | X-Men |
| Yu-Gi-Oh! | Zoboomafoo | Zoë 101 |

</details>

### Chain Link
A daily compound word chain puzzle - find the 5 missing words that link the chain.

- A starting word is given; each answer forms a compound word or phrase with the word above it
- The answer then becomes the start of the next link in the chain
- Two-stage hint system per word:
  - Guess with no hints for **3 pts**
  - Press **Hint** (or guess wrong) to reveal the first letter — correct now scores **2 pts**
  - Press **Show Clue** (or guess wrong again) to reveal the phrase clue — correct now scores **1 pt**
  - Guess wrong with the phrase clue showing, or skip at any time, for **0 pts**
- Solve all 5 words with no hints or wrong guesses for a **+5 perfect bonus** (20/20)
- Streak tracking and games played saved across sessions
- All game data stored locally - no account needed
- **30 puzzles** in `assets/data/chainlink-puzzles.json`, cycling indefinitely (one per day)

Play it: [dailyjamm.com/chainlink](https://dailyjamm.com/chainlink)

### BlackJackdle
A daily blackjack game - 3 hands per day, beat the dealer and build your chip stack.

- Start with 1,000 chips and receive a daily bonus (50-100 chips) each session
- Play up to 3 hands per day - bet any amount, then Hit, Stand, Double Down, or Split
- Dealer follows standard blackjack rules (hit on soft 16, stand on 17+)
- Results saved locally - return tomorrow for 3 new hands
- All game data stored locally - no account needed

Play it: [dailyjamm.com/blackjackdle](https://dailyjamm.com/blackjackdle)

### Spelldle
A daily D&D 5E spell guessing game - identify the spell from its attributes in up to 8 tries.

- Guess any spell from a library of **339 D&D 5E spells** (SRD 5.2)
- After each guess, 9 attribute tiles reveal how close you are:
  - **Level** - exact match is green; within ±2 is yellow with arrow showing direction
  - **School** - exact match only (Abjuration, Conjuration, Divination, etc.)
  - **Casting Time** - Action, Bonus Action, or Reaction
  - **Range** - proximity-based tiers (Self → Touch → 30 ft → 60-120 ft → 150+ ft → Special)
  - **Components** - V, S, M or combinations; yellow if at least one component matches
  - **Concentration** - Yes or No
  - **Ritual** - Yes or No
  - **Duration** - proximity-based tiers (Instant through Permanent)
  - **Class** - which D&D classes can cast it; yellow if at least one class matches
- Hover tooltips on each column header explain the D&D rules for that attribute
- Spell data in `assets/data/spelldle-spells.json` - 339 unique spells cycle day-of-year before any repeat
- Streak tracking, share-to-clipboard emoji grid, countdown to next spell

Play it: [dailyjamm.com/spelldle](https://dailyjamm.com/spelldle)

### Roulettedle
A daily American roulette game - 3 spins per day, place your bets and watch the wheel.

- Full animated roulette wheel with a rolling ball that orbits the rim and drops into the winning pocket
- Bet on straight numbers (35:1), red/black, odd/even, low/high (1:1), dozens and columns (2:1)
- Start with 1,000 chips; persistent stack carries over between days with a daily bonus of 50–100 chips
- Spin history modal: last 10 spins, red/black and odd/even split bars, spins since last 0/00, all-time net
- Share results with emoji summary after all 3 spins
- All game data stored locally - no account needed

Play it: [dailyjamm.com/roulettedle](https://dailyjamm.com/roulettedle)

---

## Other Daily Games

DailyJamm also curates a collection of other daily games we love:

- [Akari](https://dailyakari.com/) - Daily logic puzzle, light up each cell
- [Bandle](https://bandle.app/) - Guess the song by progressively adding instruments
- [Bracket City](https://www.theatlantic.com/games/bracket-city/) - Solve the clues nested inside brackets, inside out
- [Circuits](https://www.puzzmo.com/play/circuits/) - Connect compound words with guesses
- [Connections](https://www.nytimes.com/games/connections) - Group words that share a theme
- [Contexto](https://contexto.me/en/) - Find the secret word by semantic guessing
- [Costcodle](https://costcodle.com/) - Guess the price of a Costco item
- [Cross|word](https://www.puzzmo.com/play/crossword/) - Classic daily crossword
- [Daily Dozen](https://dailydozentrivia.com/) - 12 daily trivia questions
- [Framed](https://framed.wtf/) - Identify the movie from a single frame at a time
- [Guess the Game](https://guessthe.game/) - Name the video game from hints
- [Linxicon](https://linxicon.com/) - Link two keywords with guesses
- [Minecraftle](https://minecraftle.zachmanson.com/) - Guess the daily crafted item
- [Pips](https://www.nytimes.com/games/pips) - Place the dominos in the correct orientation
- [Raddle](https://raddle.quest/) - Solve a daily word ladder puzzle
- [Scrandle](https://scrandle.com/) - Pick which dish people rated higher, ten pairs a day
- [Songless](https://lessgames.com/songless) - Guess the song in short clips
- [Spelling Bee](https://www.nytimes.com/puzzles/spelling-bee) - Make as many words as you can
- [Spotle](https://spotle.io/) - Guess the artist using Spotify-style clues
- [Swiftle](https://www.techyonic.co/swiftle) - Guess the Taylor Swift song
- [Wordle](https://www.nytimes.com/games/wordle/index.html) - The OG word-guessing game

---

## Running Locally

Requires Python 3 (comes pre-installed on macOS).

```bash
cd path/to/martinpeter10.github.io
python3 -m http.server 8080
```

Then open your browser to:
- `http://localhost:8080` - DailyJamm home
- `http://localhost:8080/themedle/` - Themedle game
- `http://localhost:8080/chainlink/` - Chain Link game
- `http://localhost:8080/blackjackdle/` - BlackJackdle game
- `http://localhost:8080/spelldle/` - Spelldle game
- `http://localhost:8080/roulettedle/` - Roulettedle game
- `http://localhost:8080/holdle/` - Holdle game
- `http://localhost:8080/about/` - About page
- `http://localhost:8080/privacy/` - Privacy Policy

Press `Ctrl+C` in the terminal to stop the server.

---

## Releases

Full release notes are also available at [dailyjamm.com/releases](https://dailyjamm.com/releases/).

### v4.1.0 - 2026-12-23

**Your privacy, your choice**

- **You choose what we measure.** A new notice on every page explains exactly what our analytics (Google Analytics and Microsoft Clarity) collect and why, with Accept and Decline buttons that carry the same weight. Nothing is loaded until you press Accept, and every game works the same either way. Because the notice is new, you will be asked once more, even if you said yes before.
- **Change your mind any time.** "Cookies & your data" in the menu lets you switch analytics on or off, clear everything DailyJamm has saved on your device, or delete your account. If your browser sends a Global Privacy Control signal, we treat it as a no.
- **Delete your account yourself.** Open your profile and choose Delete account to permanently remove your username, email, scores, stats, chips, playlist and played marks from our database straight away - no email needed.
- **We keep less.** Google's sign-in sends your name and profile picture; we now discard them immediately and keep only your email. We also no longer store your IP address or browser details with your account. Analytics never use advertising features, and the profile window, which shows your email, is hidden from Clarity's recordings.
- **Easier with a keyboard.** Every game's How to Play and Stats window now takes focus when it opens, keeps Tab inside, and closes with Escape (Chain Link's did not). In Net Zero you can now pick a card to swap with the keyboard.
- **A rewritten Privacy Policy** that lists everything we collect, why, who it is shared with and for how long, plus your rights and how we build DailyJamm (two people, with help from Anthropic's Claude AI assistant - your data is never shared with it). The Terms of Service add an age requirement for accounts (13+), a copyright contact, and Kansas as governing law.
- **Credits.** Spelldle now credits the D&D System Reference Document 5.2 it is built on (CC BY 4.0), and our computer opponents are called just that - they are simple rule-based programs, not AI chatbots.

### v4.0.0 - 2026-12-18

**A whole new look: your DailyJamm for today**

> Thank you. 2026 has been our first full year of DailyJamm, and every piece of feedback you sent, every streak you kept and every friend you brought along shaped this release - it is why your playlist now comes first. DailyJamm started as our passion project, and it still is. We will keep building meaningful updates and growing alongside you.

- **A whole new look.** DailyJamm has been redesigned from top to bottom - every page, every game, every pop-up - with a darker, cleaner style, new fonts and new art for every game: illustrated covers for our ten, and an icon on a record sleeve for each game we love elsewhere, coloured by kind of game - pink for music, blue for word puzzles, teal for cards and casino, yellow for dice and so on.
- **Your DailyJamm for today.** The home page is now today's mix, named for the day ("Tuesday Jamm"). Your playlist comes first, whenever you have one; then Disc 1, our ten games in order, with whether you have played each one today; then Disc 2, the daily games we love from around the web, each with a short description. Each day of the week gets its own colour on the cassette.
- **See where you are at a glance.** Each disc shows how many of its games you have played today. Every one of our games shows Played, In progress, or an empty circle if you have not played it yet. A game you only opened does not count - you have to make a move. Signed in, a game you played on another device shows as played here too.
- **Up next.** A bar at the bottom of the home page points at the next game you have not finished - in your playlist's order if you have one, otherwise our ten games - with today's progress. Finish all ten and it says so.
- **Games on other sites get a Played mark.** Open Wordle, Bandle or any of the others from DailyJamm and we mark it played for today. Tapped one by mistake? Tap Played to clear it. These marks reset at your own midnight, the same as those sites.
- **Hearts instead of stars.** Tap the heart on any game to add it to Your playlist.
- **Your playlist, your order.** Drag the handle on any track to move it - on the home page or in the menu; the two stay in step - or use the arrow keys. The red x removes one. You can still add a link to any daily game on the web, from any page now, not just the home page.
- **Your playlist follows you.** Signed in, your playlist is saved to your account and appears on every device. The first time you sign in, the list already in that browser becomes your account's list.
- **A menu that stays put on bigger screens.** On a laptop or desktop the menu is now a sidebar that is always there: your playlist (when you have one), then our games, then the games we love, each section in its own colour, with a note beside each of our games you have already played today.
- **Your year in review is coming.** From now on, every game you finish - ours, and the ones you open elsewhere from DailyJamm - counts toward "Your 2027 in DailyJamm", a look back at your whole year that opens on the leaderboards page in December 2027. It is visible only to you.
- **New puzzles, in your time.** The home page tells you when the next puzzles arrive in your own time zone.
- **Two new games we love: Bracket City and Scrandle.** Bracket City is The Atlantic's puzzle of clues nested inside brackets; in Scrandle you pick which dish people rated higher.
- Taylor Swift Heardle is now Swiftle, at its new home, and Heardle has been removed. If you had Heardle in your playlist, it will drop off.
- **A new icon.** The headphones "dj" logo, in your browser tab and on your home screen if you add DailyJamm to it.
- Fixed: signing in for the first time now carries over the stats this browser already had, so your history follows you to your account instead of starting from zero.
- **A new About page** explaining where DailyJamm is headed: built around you first, with your playlist as the main way to play and a year in review each December from 2027 - while we keep making our own games too.
- Privacy Policy and Terms of Service updated to explain that, signed in, your playlist and the games you have marked as played are stored with your account (visible only to you), and played marks for other sites are now kept for 13 months so they can count in your year in review.

### v3.5.1 - 2026-11-09

**Leaderboard improvements and a Roulettedle fix**

- **Leaderboards are now for signed-in players.** Sign in to see the boards and how you compare. Your own stats in each game work exactly as before, with or without an account.
- **Every game shows its full set of boards**, even ones you have not played yet. Your rows read "-" until you play, and you can still open any board to see who is ahead.
- **The leaderboards page updates itself when you sign in or out** - no more refreshing by hand to see your numbers appear.
- Fixed a block of text that briefly flashed on the leaderboards page before it finished loading.
- **Roulettedle:** fixed a bug where tapping numbers quickly could place a bet before the wheel stopped. The betting board is now locked while the wheel spins and opens again as soon as the ball lands.
- Privacy Policy updated: usernames and scores are now shown only to other signed-in players.

### v3.5.0 - 2026-10-17

**Accounts, leaderboards, and progress that follows you**

- **Sign in with Google.** Every game is still completely free to play without an account - nothing is locked. Signing in saves your scores, keeps your streaks, and puts you on the leaderboards. We never see your password, and your email is never shown to other players.
- **Pick a username.** It is the only thing other players see next to your scores. Names are checked automatically, including attempts to disguise words with numbers or symbols.
- **Leaderboards for all ten games.** A new trophy button in the header opens a page with a board for every game - today's results, longest streaks, most days played, and the thing each game is actually worth bragging about: perfect Chain Links, Yachts rolled, boxes shut, perfect Net Zeros, tables won, and chip stacks.
- **Your games at a glance.** Signed in, the leaderboards page also shows your own numbers for every game you play.
- **Progress follows you between devices.** Signed in, your chip stacks and each day's progress live on your account instead of in one browser. Start a game on your phone, finish it on your laptop.
- **See how everyone else did today.** Every game's stats screen gains an **Everyone** tab showing how today's players did. Themedle and Spelldle show the full guess distribution with your own result highlighted; the chip games show how many players finished up and the biggest win and loss of the day; the rest show the average and what counts as a standout score. Signing in is what unlocks it; your own stats are always there either way.
- **Your stats follow you too.** Every game's stats screen - games played, win rate, streaks, best scores, head-to-head records - now lives on your account. Sign in on a new phone and your history is already there. The first time you sign in, whatever that browser had already recorded becomes your account's history, so nothing is lost.
- **A bell in the header** appears when there is a release you have not seen, and links here. When there is nothing new it stays out of the way.
- **A one-time pointer to the new trophy button**, so the leaderboards are not something you have to stumble across. Dismiss it and it never comes back.
- Privacy Policy and Terms of Service updated to explain what an account stores, what is public, and how to have your account deleted.
- New contact address for questions and feedback: **dailyjammcontactus@gmail.com**, on the About, Privacy and Terms pages.

**Our Favorite Games**

- Added **Magnitudle**, **Krillion** and **Color-Toon** to the curated list.
- Removed Contexto, Linxicon and Spelling Bee. If you had any of those starred, they will drop off your Your Favorite Games list.

**Spelldle fixes**

- **Casting time is now a proper scale** rather than right-or-wrong. Reaction, Bonus, Action, 1 Minute, 10 Minutes, 1 Hour, 8 Hours, 12 Hours and 24 Hours sit in order, and a guess one step away turns yellow with an arrow pointing the way - the same way Range and Duration already worked.
- **Corrected the casting time on 55 spells** and fixed four other details: Otiluke's Resilient Sphere is Abjuration, Forcecage needs concentration, and Protection from Evil and Good and Glyph of Warding do not. Thanks to the reader who wrote in about Create Undead.

**Please note:** the first time you sign in on a chip game, your chip stack resets to the starting amount. Chips kept in a browser cannot be verified, so every account starts level. Your games-played history is not reset - only chips, which are winnings a browser cannot vouch for.

### v3.4.0 - 2026-08-26

**New Game: Yachtdle** - Thirteen boxes, one scorecard a day.

- Launched **Yachtdle** - the classic five-dice game, one scorecard a day
- Thirteen turns, one for each box. Roll five dice, tap any you want to keep, and reroll up to twice
- Commit the hand to any box you have not used yet - and once a box is filled it is locked, so a bad roll sometimes means deliberately taking a zero somewhere
- Every box shows what it would score before you commit, so you can weigh a safe 20 against holding out for something better
- Score **63 or more** in the upper section for a **+35 bonus**, and five of a kind is a 50-point Yacht
- The dice tumble in 3D as they roll, and held dice sit out while the rest come up
- One scorecard per day. Fill the last box and that is your score - stats track your best, your average and your streak

### v3.3.0 - 2026-08-21

**New Game: Shut the Box** - Flip every tile.

- Launched **Shut the Box** - the classic pub dice game, one box a day
- Tiles 1 through 9 start standing. Roll two dice and flip down any tiles that add up to your roll
- The combination is **your choice** - rolled a 7? Take the 7, or 3 and 4, or 1, 2 and 4, whichever leaves the box in better shape
- Pick your tiles, unpick any you change your mind about, then press **Shut** to flip them down
- Once 7, 8 and 9 are all down you may roll a single die instead of two
- When no combination matches your roll the box closes - the tiles left standing are your score, so lower is better, and flipping all nine is a perfect 0

### v3.2.0 - 2026-08-11

**New Game: Net Zero** - Closest to zero wins.

- Launched **Net Zero** - a daily card game where the hand closest to zero wins
- The deck runs A through 10 in all four suits: **black cards add** their value and **red cards subtract** theirs, so every card pulls your total one way or the other
- Everyone starts with 2 cards and gets 3 rounds to improve - each round you Stand, Draw from the deck, or Swap
- There is always one **face-up card** on the table: tap one of your cards and then the face-up card to trade them, and the card you gave up becomes the new face-up card for everyone
- Between rounds the dice come out - **doubles trigger a Shift** and every hand at the table is thrown out and redrawn
- Closest to zero wins. If two hands tie, the positive total takes it, then more cards, then the highest single card - so a pair of 7s beats a pair of 3s even though both make zero
- Land exactly zero for a Pure Net Zero, and play the same 3 daily opponents as the rest of the table

### v3.1.0 - 2026-08-04

**New Game: Liar's Dice** - Bid, bluff, and call Liar.

- Launched **Liar's Dice** - the classic dice bluffing game against 3 AI opponents, once a day
- Everyone shakes a cup of 5 dice and you only see your own; players take turns bidding on how many dice of one face are on the whole table
- Each bid must raise the last: a higher quantity of any face, or the same quantity of a higher face (ones are not wild)
- Call LIAR! to challenge a bid - all dice are revealed, and whoever was wrong is out for the day
- Sudden death: survive every challenge and outlast all 3 opponents to win the table, then come back tomorrow for a new lineup
- The daily opponents are drawn from the same 7 characters as Holdle - each with their own dice personality, from relentless bluffers to cautious mathematicians; the lineup is date-seeded so everyone faces the same table each day
- Full stats with finishes breakdown (won the table, out 2nd/3rd/4th), streaks, head-to-head records for challenges involving you, and share-to-clipboard results

**Quality of Life**

- Added Microsoft Clarity so we can spot bugs and rough edges faster - it shows us where a page breaks, lags, or trips people up, which means quicker fixes and fewer annoyances for you
- Clarity runs only on dailyjamm.com and only after you accept the cookie notice - it is there to improve the games, not to track you ([Privacy Policy](https://dailyjamm.com/privacy/))

### v3.0.0 - 2026-07-31

**Your Games, Your Way** - DailyJamm is now yours to customize. Build your own personal list of daily games.

- New "Your Favorite Games" section on the home page, shown right after Our Games
- Tap the star on any game card to pin it to your favorites; tap again to remove it
- Add your own links to any daily game on the web - pick a name, a link, and one of six icons (star, game controller, globe, link, dice, or trophy)
- Reorder your favorites with the arrow buttons on each card, or remove one anytime with the x button
- Your favorites also appear as a new section in the menu on every page, and both the menu and the home page update instantly as you make changes
- The "Other Daily Games" section is now called "Our Favorite Games"
- Everything is saved on your device - no account needed
- Added a "?" button next to each home page section heading with a quick description of what that section is and how to use it
- A one-time welcome popup on the home page introduces the new section with an animated demo of starring and reordering (re-watch it anytime from the Releases page)
- Menu sections reordered to match the home page: Our Games, Your Favorite Games, Our Favorite Games, then Info
- Past game-launch releases on the Releases page now carry a NEW GAME badge
- The side menu now looks identical on every page - previously the home page menu had slightly different colors and styling than the rest of the site
- Holdle: pot payouts now use proper side pots - an opponent who goes all-in with a short stack can only win the portion of the pot they actually matched, and any uncalled chips are returned to the bettor
- Holdle: fixed hand net results only counting your final-street bet instead of your full contribution (ante plus every street), which skewed session stats
- Holdle: fixed the All In raise option leaving chips behind if you had already bet earlier on the same street
- Holdle: AI raise labels now read "RAISE TO" so the amount clearly means the street total, and the pot and stacks now update the moment a hand is decided
- Fixed a missing Holdle link in the menu on the Releases page

### v2.1.0 - 2026-05-08

**Holdle improvements** - Bug fixes, AI updates, and pot visualization.

- Fixed a bug where the river card was not dealt when the player went all-in on the turn
- Fixed AI bets occasionally using odd chip amounts; AI raises now snap to valid bet sizes (multiples of 5) matching the player's available options
- Fixed a bug where two community cards could be dealt back-to-back when all opponents went all-in, skipping a betting round
- Added a visual pot chip stack - one chip is added per call or raise action, with the stack color scaling with pot size
- Added AI fold tracking to the head-to-head stats table, with separate columns for player folds and AI folds (stats key bumped to `hd_ai_stats_v3`)
- Adjusted AI difficulty - opponents play more aggressively and fold less, particularly when fewer players remain in the hand

### v2.0.0 - 2026-04-21

**New Game: Holdle** - Daily Texas Hold'em poker.

- Launched **Holdle** - daily Texas Hold'em poker against 3 AI opponents per day
- 7 AI opponents to face across your sessions - each with a distinct play style you can learn over time; pay attention to how they bet and react and you may start to predict their next move
- 3 hands per day; the daily lineup of 3 opponents is date-seeded so all players face the same AIs each day
- Choose your ante (10, 25, 50, or 100 chips) before each hand - all opponents match your ante to build the pot before cards are dealt
- Full poker hand evaluator with flop, turn, and river betting; AI hole cards revealed at showdown
- Chip stack persists across days with a daily bonus of 100-500 chips; full stats modal with head-to-head records per opponent and share-to-clipboard support

### v1.9.0 - 2026-04-15

**Stats have been reset across all games.** The stats system was rebuilt to track guess distributions and richer lifetime data. Because previous stats were recorded without this structure, all game stats have been cleared so every player starts on equal footing with accurate numbers from this point forward. Daily game progress (today's puzzle, chip balance) was not affected.

- **Stats reset**: All stats keys bumped to `_v2` — previous counts, streaks, and chip history cleared site-wide
- **Guess distribution charts** now appear in the Stats modal for Themedle and Spelldle, showing how often you win on each attempt
- **Share Stats** button added to every game's Stats modal — copies a shareable text summary to clipboard
- **Game-over result panels redesigned**: after completing any game, a compact panel shows the outcome with two side-by-side action buttons — **Share Results** (green) and **See Stats** (purple) — replacing the old inline streak/played mini-display
- **Themedle**: fixed a crash on page load when previously stored stats data was malformed, which silently prevented the result panel from rendering
- **Themedle**: removed the redundant countdown from the page header; the timer now only appears in the result panel after the game is over
- **Themedle**: result panel now uses the same compact card style as all other games for visual consistency

### v1.8.0 - 2026-04-03
- Launched **Roulettedle** - daily American roulette with 3 spins per day
- Full animated wheel with ball physics: ball orbits the outer rim counter-clockwise then drops into the winning pocket
- Place bets on numbers (35:1), red/black, odd/even, low/high, dozens, and columns before each spin
- Persistent chip stack carries over between days; daily bonus of 50–100 chips each session
- Share results with emoji summary after completing all 3 spins
- Added stats button (bar chart icon) to all game pages — shows lifetime stats modal (streaks, win rate, score averages, and chip history for chip-based games)
- Standardized header layout: stats button and ? (How to Play) button always appear top-right in the fixed header on every game page
- BlackJackdle: improved active hand glow during split (brighter two-layer drop-shadow)
- Roulettedle spin history modal: last 10 spins, red/black and odd/even split bars, spins since last 0/00, and all-time net/best/worst spin

### v1.7.0 - 2026-04-03
- Expanded Themedle song library from **117 to 156 songs** (+39 new shows)
- New additions include: Baywatch, Boy Meets World, Buffy The Vampire Slayer, Cheers, Chip 'n Dale Rescue Rangers, DuckTales, Everybody Hates Chris, Family Guy, Family Matters, Friends, Futurama, Game of Thrones, George Lopez, Gilligan's Island, Gilmore Girls, Gravity Falls, Happy Days, Hawaii Five-0, Home Improvement, Inspector Gadget, King of the Hill, Law and Order SVU, Naruto, Saved By The Bell, Seinfeld, South Park, Steven Universe, Stranger Things, That 70s Show, The Big Bang Theory, The Brady Bunch, The Flintstones, The Jeffersons, The Jetsons, The Simpsons, The X-Files, Twilight Zone, Walker Texas Ranger, X-Men

### v1.6.0 - 2026-03-30
- Launched **Spelldle** - daily D&D 5E spell guessing game with 9 attribute columns
- Spell library sourced from SRD 5.2: 339 unique spells cycling day-of-year before any repeat
- Attributes: Level (proximity ±2), School, Casting Time, Range (tier), Components (partial match), Concentration, Ritual, Duration (tier), Class (partial match)
- Hover tooltips on all column headers with D&D rules descriptions
- Added Spelldle to homepage card grid, nav menus, and sitemap

### v1.5.0 - 2026-03-29
- Chain Link scoring overhaul: two-stage hint system (first letter → phrase clue) replaces single-clue system
- Guessing correctly without any hints: 3 pts; after first-letter hint: 2 pts; after phrase clue: 1 pt; wrong/skip with phrase showing: 0 pts
- Wrong guess with no hints now reveals the first letter (same as pressing Hint once) instead of jumping straight to the phrase clue
- Added **+5 perfect bonus** for solving all 5 words with no hints or wrong guesses (max score 20)
- BlackJackdle: "Out of chips" game-over screen now includes a Share Results button

### v1.4.0 - 2026-03-28
- Added **About** page (`/about/`) and **Privacy Policy** page (`/privacy/`)
- Footer on homepage now links to About and Privacy Policy
- Info section added to hamburger menu on all pages
- BlackJackdle card draw animations: hit, double down, and dealer draws now use flying card animation
- Dealer hole card reveals with a flip animation
- Existing cards slide smoothly (FLIP technique) when a new card is added to a hand
- Chain Link How to Play modal redesigned as a bottom-sheet on mobile (fully scrollable, safe-area aware)

### v1.3.0 - 2026-03-28
- Launched **BlackJackdle** - daily blackjack with 3 hands per day, chip stack, and daily bonus
- Added BlackJackdle to homepage card grid, nav menus (all games), and sitemap

### v1.2.0 - 2026-03-27
- Launched **Chain Link** - daily compound word chain puzzle with 30 puzzles cycling indefinitely
- Chain Link scoring overhaul: clue-based system (3 pts blind / 2 pts with clue / 1 pt after wrong guess / 0 pts auto-fill)
- Puzzle data extracted to `assets/data/chainlink-puzzles.json` - add new puzzles without touching source code
- Added **How to Play** modal to Chain Link (animated demo, shown once on first visit)
- Added **How to Play** modal to Themedle (animated demo with wrong → correct guess flow, shown once on first visit)
- Chain Link submit button renamed from "Go" to "Enter"

### v1.1.0 - 2026-03-27
- Fixed volume slider track not updating visually when dragged (bar was stuck at 50%)
- Changed audio preload from `auto` to `none` - MP3 no longer downloads on page load, only on Play
- Optimized favicon images from ~2.3 MB total down to under 20 KB

### v1.0.0 - Initial Release
- Daily TV theme song guessing game (Wordle-style, 6 attempts)
- Streak tracking and best streak memory
- Autocomplete for known show names
- Countdown timer to next song
- All game data stored in localStorage
