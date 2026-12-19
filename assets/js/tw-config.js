// Tailwind palette for every game page (v4.0.0 Mixtape).
//
// Loaded synchronously right AFTER the Tailwind CDN script. The CDN reads
// window.tailwind.config when it builds styles, so this remaps every
// bg-gray-800 / text-purple-400 / ... already in ten games' markup onto the
// Mixtape palette in one place, instead of editing hundreds of class names.
//
// The game pages use exactly six colour families (gray, purple, green,
// yellow, red, emerald). Each is redefined here; the shades keep their
// relative lightness so contrast between, say, gray-800 on gray-900 stays.
window.tailwind = window.tailwind || {};
window.tailwind.config = {
  theme: {
    extend: {
      // Syne ships 700-800 only; a 900 "font-black" heading would be faked
      // bolder (and wider) by the browser. 800 is the heaviest real cut.
      fontWeight: { black: '800' },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Syne', 'system-ui', '-apple-system', 'sans-serif']
      },
      colors: {
        // Neutral, slightly cool blacks - the panel / panel-2 / line tokens.
        gray: {
          50: '#f7f7f8', 100: '#ececee', 200: '#d4d4d8', 300: '#b3b3ba', 400: '#8e8e95',
          500: '#6e6e76', 600: '#3a3a40', 700: '#2c2c32', 800: '#1a1a1d', 900: '#121214', 950: '#0a0a0b'
        },
        // The key green, #2ecc71, sits at 500.
        green: {
          50: '#eafaf1', 100: '#c9f2da', 200: '#97e6b8', 300: '#65da97', 400: '#45d383',
          500: '#2ecc71', 600: '#27b765', 700: '#1f9d57', 800: '#167a43', 900: '#0d5730', 950: '#062814'
        },
        emerald: {
          400: '#45d383', 500: '#2ecc71', 600: '#27b765', 700: '#1f9d57', 800: '#167a43', 900: '#0d5730'
        },
        // Stats buttons and accents: the sleeve violet (#6b4cff) at 600.
        purple: {
          50: '#f2eeff', 100: '#e2dbff', 200: '#c6b8ff', 300: '#a996ff', 400: '#8f78ff',
          500: '#7c5fff', 600: '#6b4cff', 700: '#5a3de6', 800: '#4730b8', 900: '#33238a'
        },
        // "New" yellow (#ffc93c) at 400.
        yellow: {
          50: '#fff9e6', 100: '#fff0bf', 200: '#ffe48a', 300: '#ffd65c', 400: '#ffc93c',
          500: '#f5b81f', 600: '#d99a0b', 700: '#b07a06', 800: '#7d5704', 900: '#4d3502'
        },
        // Errors and losses, warmed toward the heart pink (#ff5e7e).
        red: {
          50: '#fff0f3', 100: '#ffd9e0', 200: '#ffb3c1', 300: '#ff8aa1', 400: '#ff6f8b',
          500: '#ff5e7e', 600: '#e8445f', 700: '#c4304a', 800: '#8f2236', 900: '#5c1522'
        }
      }
    }
  }
};
