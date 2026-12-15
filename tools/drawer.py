#!/usr/bin/env python3
"""Regenerate the site drawer (mobile menu / desktop sidebar) on every page.

    python3 -I tools/drawer.py          # rewrite every page
    python3 -I tools/drawer.py --check  # exit 1 if any page is out of date

The drawer was hand-copied into every page and drifted (three variants by
v3.5). It is now generated from assets/js/catalog.js, the same list that
favorites.js and the home page read, so a game added to the catalog appears
everywhere at once. Never edit a page's <nav id="drawer"> by hand.

"Your favorites" is NOT written here - favorites.js injects it at runtime,
because it is per player.
"""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG = ROOT / 'assets/js/catalog.js'


def load_catalog():
    src = CATALOG.read_text()
    body = src[src.index('{'):src.rindex('}') + 1]
    return json.loads(body)


def link(href, text, current, attrs=''):
    cur = ' aria-current="page"' if current else ''
    return f'    <a class="menu-link" href="{href}"{attrs}{cur}>{text}</a>'


def drawer(cat, page_path):
    e = html.escape
    out = ['<nav id="drawer" class="drawer" aria-label="Site">',
           '    <div class="drawer-head">',
           '      <a href="/" class="drawer-logo">DailyJamm</a>',
           '      <button class="drawer-close" type="button" aria-label="Close menu" onclick="closeMenu()">',
           '        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
           '      </button>',
           '    </div>',
           '    <div class="menu-sec menu-main">',
           link('/', 'Home', page_path == '/'),
           link('/leaderboards/', 'Leaderboards', page_path == '/leaderboards/'),
           '    </div>',
           '    <div class="menu-sec" data-sec="originals">',
           '      <div class="menu-title">DailyJamm originals</div>']
    for g in cat['originals']:
        out.append(link(g['href'], e(g['name']), page_path == g['href'],
                        f' data-game="{g["id"]}"'))
    out += ['    </div>',
            '    <div class="menu-sec" data-sec="linked">',
            '      <div class="menu-title">Daily games we love</div>']
    for g in cat['linked']:
        out.append(f'    <a class="menu-link" href="{e(g["url"])}" target="_blank" rel="noopener noreferrer"'
                   f' data-linked="{g["id"]}">{e(g["name"])}<span class="menu-ext" aria-hidden="true">&#8599;</span>'
                   f'<span class="sr-only"> (opens {e(g["site"])} in a new tab)</span></a>')
    out += ['    </div>',
            '    <div class="menu-sec" data-sec="info">',
            '      <div class="menu-title">Info</div>',
            link('/about/', 'About', page_path == '/about/'),
            link('/releases/', 'Releases', page_path == '/releases/'),
            link('/terms/', 'Terms of Service', page_path == '/terms/'),
            link('/privacy/', 'Privacy Policy', page_path == '/privacy/'),
            '    </div>',
            '  </nav>']
    return '\n'.join(out)


def pages():
    yield ROOT / 'index.html', '/'
    for p in sorted(ROOT.glob('*/index.html')):
        if p.parent.name in ('tests', 'tools', 'supabase', 'node_modules'):
            continue
        yield p, '/' + p.parent.name + '/'


def main():
    check = '--check' in sys.argv
    cat = load_catalog()
    stale = []
    pat = re.compile(r'<nav id="drawer".*?</nav>', re.S)
    for path, url in pages():
        src = path.read_text()
        if not pat.search(src):
            continue
        out = pat.sub(lambda m: drawer(cat, url), src, count=1)
        if out != src:
            stale.append(str(path.relative_to(ROOT)))
            if not check:
                path.write_text(out)
    if check:
        if stale:
            print('drawer out of date:', ', '.join(stale))
            sys.exit(1)
        print('drawer up to date on every page')
    else:
        print('rewrote', len(stale), 'pages')


if __name__ == '__main__':
    main()
