// DailyJamm game catalog - the ONE list of every game on the site (v4.0.0).
//
// favorites.js builds its SITES map from it, the home page renders Disc 1 and
// Disc 3 from it, and tools/build.py generates the static drawer markup on
// all pages from it. Add a game here first.
//
// The body is strict JSON so tools/build.py can read it without a JS engine:
// keep double quotes, no trailing commas, no comments inside the braces.
//
// originals: release order. That order is Disc 1's track numbering and the
//            order "Up next" walks.
// linked:    alphabetical, as the drawer has always listed them.
window.DJ_CATALOG = {
  "originals": [
    { "id": "themedle", "name": "Themedle", "genre": "Music", "href": "/themedle/",
      "desc": "Guess the TV show from its theme song. Every miss plays a little more of the tune, up to 15 seconds, and you get six tries to name it." },
    { "id": "chainlink", "name": "Chain Link", "genre": "Word puzzle", "href": "/chainlink/",
      "desc": "Find the five missing words in a compound word chain. Take a hint if you're stuck, or solve every link cold for a perfect 20." },
    { "id": "blackjackdle", "name": "BlackJackdle", "genre": "Cards", "href": "/blackjackdle/",
      "desc": "Three hands of blackjack a day against the dealer. Hit, stand, double or split, and grow a chip stack that carries over day to day." },
    { "id": "spelldle", "name": "Spelldle", "genre": "Trivia", "href": "/spelldle/",
      "desc": "Guess the D&D 5E spell of the day. Every guess shows how close you are on level, school, casting time, range, duration and class." },
    { "id": "roulettedle", "name": "Roulettedle", "genre": "Casino", "href": "/roulettedle/",
      "desc": "Three spins of the wheel a day. Bet on a number, red or black, odd or even or a dozen, and grow a chip stack that carries over." },
    { "id": "holdle", "name": "Holdle", "genre": "Cards", "href": "/holdle/",
      "desc": "Daily Texas Hold'em against three computer opponents, each with their own style. Play three hands, read the table and try to chip up." },
    { "id": "liarsdice", "name": "Liar's Dice", "genre": "Dice", "href": "/liarsdice/",
      "desc": "Bid on the dice hidden under every cup, bluff three computer opponents and call Liar at the right moment. One wrong call and you're out." },
    { "id": "netzero", "name": "Net Zero", "genre": "Cards", "href": "/netzero/",
      "desc": "Black cards add and red cards subtract. Draw, swap or stand over three rounds and finish closest to zero to beat three opponents." },
    { "id": "shutthebox", "name": "Shut the Box", "genre": "Dice", "href": "/shutthebox/",
      "desc": "Roll two dice and flip down tiles that add up to the roll. Everyone gets the same rolls each day, and shutting all nine is perfect." },
    { "id": "yachtdle", "name": "Yachtdle", "genre": "Dice", "href": "/yachtdle/", "isNew": true,
      "desc": "Roll five dice up to three times a turn and fill all 13 boxes on one scorecard. Chase a Yacht and the 35-point upper bonus." }
  ],
  "linked": [
    { "id": "akari", "name": "Akari", "genre": "Logic", "site": "dailyakari.com",
      "url": "https://dailyakari.com/", "desc": "Daily logic puzzle - light up each cell" },
    { "id": "bandle", "name": "Bandle", "genre": "Music", "site": "bandle.app",
      "url": "https://bandle.app/", "desc": "Guess the song by progressively adding instruments" },
    { "id": "bracketcity", "name": "Bracket City", "genre": "Word puzzle", "site": "theatlantic.com",
      "url": "https://www.theatlantic.com/games/bracket-city/", "desc": "Solve the clues nested inside brackets, inside out" },
    { "id": "circuits", "name": "Circuits", "genre": "Word puzzle", "site": "puzzmo.com",
      "url": "https://www.puzzmo.com/play/circuits/", "desc": "Connect compound words with guesses" },
    { "id": "colortoon", "name": "Color-Toon", "genre": "Colors", "site": "dialed.gg",
      "url": "https://dialed.gg/color2", "desc": "Guess the cartoon's color from memory" },
    { "id": "connections", "name": "Connections", "genre": "Word puzzle", "site": "nytimes.com",
      "url": "https://www.nytimes.com/games/connections", "desc": "Group words that share a theme" },
    { "id": "costcodle", "name": "Costcodle", "genre": "Prices", "site": "costcodle.com",
      "url": "https://costcodle.com/", "desc": "Guess the price for a Costco item" },
    { "id": "crossword", "name": "Cross|word", "genre": "Word puzzle", "site": "puzzmo.com",
      "url": "https://www.puzzmo.com/play/crossword/", "desc": "Classic daily crossword" },
    { "id": "dailydozen", "name": "Daily Dozen", "genre": "Trivia", "site": "dailydozentrivia.com",
      "url": "https://dailydozentrivia.com/", "desc": "12 daily trivia questions" },
    { "id": "framed", "name": "Framed", "genre": "Movies", "site": "framed.wtf",
      "url": "https://framed.wtf/", "desc": "Identify the movie from a single frame at a time" },
    { "id": "guessthegame", "name": "Guess the Game", "genre": "Video games", "site": "guessthe.game",
      "url": "https://guessthe.game/", "desc": "Name the video game from hints" },
    { "id": "krillion", "name": "Krillion", "genre": "Trivia", "site": "krillion.io",
      "url": "https://krillion.io/", "desc": "The rarer your answer, the deeper you dive" },
    { "id": "magnitudle", "name": "Magnitudle", "genre": "Sizes", "site": "magnitudle.com",
      "url": "https://magnitudle.com/size-it-up", "desc": "Guesstimate an object's size against a reference point" },
    { "id": "minecraftle", "name": "Minecraftle", "genre": "Crafting", "site": "zachmanson.com",
      "url": "https://minecraftle.zachmanson.com/", "desc": "Guess the daily crafted item" },
    { "id": "pips", "name": "Pips", "genre": "Logic", "site": "nytimes.com",
      "url": "https://www.nytimes.com/games/pips", "desc": "Place the dominos in the correct orientation" },
    { "id": "raddle", "name": "Raddle", "genre": "Word puzzle", "site": "raddle.quest",
      "url": "https://raddle.quest/", "desc": "Solve a daily word ladder puzzle" },
    { "id": "scrandle", "name": "Scrandle", "genre": "Food", "site": "scrandle.com",
      "url": "https://scrandle.com/", "desc": "Pick which dish people rated higher, ten pairs a day" },
    { "id": "songless", "name": "Songless", "genre": "Music", "site": "lessgames.com",
      "url": "https://lessgames.com/songless", "desc": "Guess the song in short clips" },
    { "id": "spotle", "name": "Spotle", "genre": "Music", "site": "spotle.io",
      "url": "https://spotle.io/", "desc": "Guess the artist using Spotify-style clues" },
    { "id": "tsheardle", "name": "Swiftle", "genre": "Music", "site": "techyonic.co",
      "url": "https://www.techyonic.co/swiftle", "desc": "Guess the Taylor Swift song" },
    { "id": "wordle", "name": "Wordle", "genre": "Word puzzle", "site": "nytimes.com",
      "url": "https://www.nytimes.com/games/wordle/index.html", "desc": "The OG word-guessing game" }
  ]
};
