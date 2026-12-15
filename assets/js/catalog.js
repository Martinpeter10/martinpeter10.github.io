// DailyJamm game catalog - the ONE list of every game on the site (v4.0.0).
//
// favorites.js builds its SITES map from it, the home page renders Disc 1 and
// Disc 3 from it, and tools/drawer.py generates the static drawer markup on
// all pages from it. Add a game here first.
//
// The body is strict JSON so tools/drawer.py can read it without a JS engine:
// keep double quotes, no trailing commas, no comments inside the braces.
//
// originals: release order. That order is Disc 1's track numbering and the
//            order "Up next" walks.
// linked:    alphabetical, as the drawer has always listed them.
window.DJ_CATALOG = {
  "originals": [
    { "id": "themedle", "name": "Themedle", "genre": "Music", "href": "/themedle/",
      "desc": "Guess the TV show from its theme song. A new challenge every day." },
    { "id": "chainlink", "name": "Chain Link", "genre": "Words", "href": "/chainlink/",
      "desc": "Find the missing words to complete the compound word chain." },
    { "id": "blackjackdle", "name": "BlackJackdle", "genre": "Cards", "href": "/blackjackdle/",
      "desc": "Daily Black Jack - 3 hands per day. Beat the dealer and build your stack." },
    { "id": "spelldle", "name": "Spelldle", "genre": "Trivia", "href": "/spelldle/",
      "desc": "Guess the daily D&D 5E spell. Hints on level, school, range & more." },
    { "id": "roulettedle", "name": "Roulettedle", "genre": "Casino", "href": "/roulettedle/",
      "desc": "Daily roulette - 3 spins per day. Place your bets and spin the wheel!" },
    { "id": "holdle", "name": "Holdle", "genre": "Cards", "href": "/holdle/",
      "desc": "Daily Texas Hold'em. Face 3 AI opponents and try to chip up." },
    { "id": "liarsdice", "name": "Liar's Dice", "genre": "Dice", "href": "/liarsdice/",
      "desc": "Bid, bluff, and call Liar to outlast 3 opponents." },
    { "id": "netzero", "name": "Net Zero", "genre": "Cards", "href": "/netzero/",
      "desc": "Daily card game - black adds, red subtracts. Land closest to zero." },
    { "id": "shutthebox", "name": "Shut the Box", "genre": "Dice", "href": "/shutthebox/",
      "desc": "Roll the dice and flip down tiles. Shut all 9 for a perfect game." },
    { "id": "yachtdle", "name": "Yachtdle", "genre": "Dice", "href": "/yachtdle/", "isNew": true,
      "desc": "One scorecard a day. Roll, hold, and fill all 13 boxes." }
  ],
  "linked": [
    { "id": "akari", "name": "Akari", "genre": "Logic", "site": "dailyakari.com",
      "url": "https://dailyakari.com/", "desc": "Daily logic puzzle - light up each cell" },
    { "id": "bandle", "name": "Bandle", "genre": "Music", "site": "bandle.app",
      "url": "https://bandle.app/", "desc": "Guess the song by progressively adding instruments" },
    { "id": "circuits", "name": "Circuits", "genre": "Words", "site": "puzzmo.com",
      "url": "https://www.puzzmo.com/play/circuits/", "desc": "Connect compound words with guesses" },
    { "id": "colortoon", "name": "Color-Toon", "genre": "Colors", "site": "dialed.gg",
      "url": "https://dialed.gg/color2", "desc": "Guess the cartoon's color from memory" },
    { "id": "connections", "name": "Connections", "genre": "Words", "site": "nytimes.com",
      "url": "https://www.nytimes.com/games/connections", "desc": "Group words that share a theme" },
    { "id": "costcodle", "name": "Costcodle", "genre": "Prices", "site": "costcodle.com",
      "url": "https://costcodle.com/", "desc": "Guess the price for a Costco item" },
    { "id": "crossword", "name": "Cross|word", "genre": "Words", "site": "puzzmo.com",
      "url": "https://www.puzzmo.com/play/crossword/", "desc": "Classic daily crossword" },
    { "id": "dailydozen", "name": "Daily Dozen", "genre": "Trivia", "site": "dailydozentrivia.com",
      "url": "https://dailydozentrivia.com/", "desc": "12 daily trivia questions" },
    { "id": "framed", "name": "Framed", "genre": "Movies", "site": "framed.wtf",
      "url": "https://framed.wtf/", "desc": "Identify the movie from a single frame at a time" },
    { "id": "guessthegame", "name": "Guess the Game", "genre": "Video games", "site": "guessthe.game",
      "url": "https://guessthe.game/", "desc": "Name the video game from hints" },
    { "id": "heardle", "name": "Heardle", "genre": "Music", "site": "heardlewordle.io",
      "url": "https://heardlewordle.io/", "desc": "Guess the song from short clips" },
    { "id": "krillion", "name": "Krillion", "genre": "Trivia", "site": "krillion.io",
      "url": "https://krillion.io/", "desc": "The rarer your answer, the deeper you dive" },
    { "id": "magnitudle", "name": "Magnitudle", "genre": "Sizes", "site": "magnitudle.com",
      "url": "https://magnitudle.com/size-it-up", "desc": "Guesstimate an object's size against a reference point" },
    { "id": "minecraftle", "name": "Minecraftle", "genre": "Crafting", "site": "zachmanson.com",
      "url": "https://minecraftle.zachmanson.com/", "desc": "Guess the daily crafted item" },
    { "id": "pips", "name": "Pips", "genre": "Logic", "site": "nytimes.com",
      "url": "https://www.nytimes.com/games/pips", "desc": "Place the dominos in the correct orientation" },
    { "id": "raddle", "name": "Raddle", "genre": "Words", "site": "raddle.quest",
      "url": "https://raddle.quest/", "desc": "Solve a daily word ladder puzzle" },
    { "id": "songless", "name": "Songless", "genre": "Music", "site": "lessgames.com",
      "url": "https://lessgames.com/songless", "desc": "Guess the song in short clips" },
    { "id": "spotle", "name": "Spotle", "genre": "Music", "site": "spotle.io",
      "url": "https://spotle.io/", "desc": "Guess the artist using Spotify-style clues" },
    { "id": "tsheardle", "name": "Taylor Swift Heardle", "genre": "Music", "site": "heardlewordle.io",
      "url": "https://heardlewordle.io/taylor-swift-heardle", "desc": "Guess the Taylor Swift song" },
    { "id": "wordle", "name": "Wordle", "genre": "Words", "site": "nytimes.com",
      "url": "https://www.nytimes.com/games/wordle/index.html", "desc": "The OG word-guessing game" }
  ]
};
