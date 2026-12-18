#!/usr/bin/env python3
"""Regenerate the markup that is built from the game catalog.

    python3 -I tools/build.py          # rewrite every page
    python3 -I tools/build.py --check  # exit 1 if anything is out of date

Everything here comes from assets/js/catalog.js - the same list favorites.js
and home.js read - so a game added to the catalog appears everywhere at once.
Never hand-edit what this writes.

1. THE DRAWER on every page (<nav id="drawer">), with an empty slot for
   "Your favorites", followed by catalog.js and favorites.js as BLOCKING
   scripts. favorites.js fills the slot the moment it runs, so the sidebar is
   complete before anything below it is painted. (Deferred, they ran after
   first paint and everything below the slot jumped ~270px.)

2. THE HOME PAGE LISTS (Disc 1 and Disc 3 rows). home.js re-renders them with
   today's status, but they are in the HTML at their final size so the page
   does not paint empty lists and then jump. home.js and this file must
   produce the same row shape - change one, change the other.

3. THE HERO's weekday, cassette label and reset time are set by an inline
   script right after the hero, for the same reason.
"""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG = ROOT / 'assets/js/catalog.js'
e = html.escape

HEART = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" '
         'stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>')
OUT = ('<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
       'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>')

# Hero: weekday of the PUZZLE day (Chicago) and the next reset in local time.
# Mirrors home.js weekday()/resetPhrase() and today.js nextReset().
HERO_INIT = '''<script>(function(){try{
  var day=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  var wd=new Date(day+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"long",timeZone:"UTC"});
  document.getElementById("mix-title").textContent=wd+" Jamm";
  var mc=document.getElementById("mix-cover");if(mc)mc.setAttribute("data-wd",new Date(day+"T12:00:00Z").getUTCDay());
  var c=document.getElementById("mix-cassette");c.textContent=wd.toUpperCase()+" JAMM";
  c.setAttribute("font-size","14");if(c.getComputedTextLength&&c.getComputedTextLength()>124){c.setAttribute("textLength","124");c.setAttribute("lengthAdjust","spacingAndGlyphs")}
  var p={};new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",hour12:false,hour:"2-digit",minute:"2-digit",second:"2-digit"}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  var at=new Date(Date.now()+(86400-((+p.hour%24)*3600+(+p.minute)*60+(+p.second)))*1000);at.setSeconds(0,0);
  var t=at.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});var r=/^12:00\\s?(AM|am)$/.test(t)?"midnight":t+" your time";
  document.getElementById("mix-reset").textContent="New puzzles at "+r;
  document.getElementById("side-a-note").textContent="Made by us \\u00b7 __N_ORIG__ games \\u00b7 new puzzles at "+r;
}catch(e){}})()</script>'''


def load_catalog():
    src = CATALOG.read_text()
    return json.loads(src[src.index('{'):src.rindex('}') + 1])


def link(href, text, current, attrs=''):
    cur = ' aria-current="page"' if current else ''
    return f'    <a class="menu-link" href="{href}"{attrs}{cur}>{text}</a>'


def drawer(cat, page_path, ver):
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
           f'      <div class="menu-title"><span>DailyJamm originals</span><span class="menu-count">{len(cat["originals"])}</span></div>']
    for g in cat['originals']:
        out.append(link(g['href'], e(g['name']), page_path == g['href'], f' data-game="{g["id"]}"'))
    out += ['    </div>',
            # Your playlist (favorites). Written here, after our games, where
            # its empty-state hint lives; with anything on it, the script
            # below moves it ABOVE our games before first paint (the home page
            # puts the playlist first too). It also reserves the slot's exact
            # height from the saved count, because a browser can paint before
            # favorites.js arrives. Heights are fixed in styles.css: 118px
            # empty, 74 + 42n. favorites.js keeps the same placement.
            '    <div class="menu-sec fav-sec" id="fav-menu-sec"></div>',
            '    <script>(function(){var n=0;try{var l=JSON.parse(localStorage.getItem("dj_favorites"));if(Array.isArray(l))n=l.length}catch(e){}var s=document.getElementById("fav-menu-sec");if(!s)return;s.style.minHeight=(n?74+42*n:118)+"px";if(n){var o=document.querySelector(\'#drawer [data-sec="originals"]\');if(o)o.parentNode.insertBefore(s,o)}})()</script>',
            '    <div class="menu-sec" data-sec="linked">',
            f'      <div class="menu-title"><span>Daily games we love</span><span class="menu-count">{len(cat["linked"])}</span></div>']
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
            '  </nav>',
            # Blocking on purpose, and right here: favorites.js draws "Your
            # favorites" into the drawer the moment it runs, before anything
            # below is painted. Deferred, it ran after first paint and the
            # sidebar jumped. Both are small and cached.
            f'  <script src="/assets/js/catalog.js?v={ver}"></script>',
            f'  <script src="/assets/js/favorites.js?v={ver}"></script>']
    return '\n'.join(out)


def heart(gid, name):
    return (f'<button type="button" class="dj-heart" data-fav="{gid}" data-fav-name="{e(name)}" '
            f'aria-pressed="false" aria-label="Add {e(name)} to your playlist">{HEART}</button>')


EMPTY_MARK = ('<svg class="st-empty" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
              'stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.6 3.6" aria-hidden="true">'
              '<circle cx="12" cy="12" r="8.5"/></svg><span class="sr-only">Not played yet</span>')


def side_a(cat):
    rows = []
    for i, g in enumerate(cat['originals']):
        nxt = i == 0
        label = 'Up next' if nxt else 'Not played yet'
        # Mirrors putStatus() in home.js: not played is a dotted circle.
        shown = 'Up next' if nxt else EMPTY_MARK
        new = ' <span class="badge-new">NEW</span>' if g.get('isNew') else ''
        rows.append(
            f'<li class="row{" is-next" if nxt else ""}" data-game="{g["id"]}">'
            f'<a class="row-link" href="{g["href"]}" aria-label="{e(g["name"])}, {e(g["genre"])}, {label}">'
            f'<span class="row-num">{i + 1:02d}</span>'
            f'<span class="game-cell"><span class="dj-cover dj-s-48"><img src="/assets/img/covers/{g["id"]}.svg" alt="" width="48" height="48" loading="lazy"></span>'
            f'<span class="row-text"><span class="row-title">{e(g["name"])}{new}</span>'
            f'<span class="row-meta">{e(g["genre"])}{" &middot; " if nxt else " "}{shown}</span>'
            f'<span class="row-desc">{e(g["desc"])}</span></span></span>'
            f'<span class="row-genre-col">{e(g["genre"])}</span>'
            f'<span class="row-status-col">{shown}</span></a>'
            f'{heart(g["id"], g["name"])}</li>')
    return '\n'.join('        ' + r for r in rows)


def side_b(cat):
    rows = []
    for i, g in enumerate(cat['linked']):
        rows.append(
            f'<li class="row"><a class="row-link" href="{e(g["url"])}" target="_blank" rel="noopener noreferrer" data-linked="{g["id"]}">'
            f'<span class="dj-cover is-sleeve dj-s-48"><img src="/assets/img/covers/{g["id"]}.svg" alt="" width="48" height="48" loading="lazy"></span>'
            f'<span class="row-text"><span class="row-title">{e(g["name"])}<span class="sr-only"> (opens {e(g["site"])} in a new tab)</span></span>'
            f'<span class="row-meta">{e(g["genre"])} &middot; {e(g["site"])} {OUT}</span>'
            f'<span class="row-desc">{e(g["desc"])}</span></span></a>'
            f'{heart(g["id"], g["name"])}</li>')
    return '\n'.join('        ' + r for r in rows)


# ── game art ──────────────────────────────────────────────────────────────
# Every game gets a flat tile in its genre family's colour with its icon, from
# tools/art.json. Ours are album covers (concentric rings); other sites' are
# record sleeves (a record sliding out), so the two never look alike. Written
# to /assets/img/covers/<id>.svg - static files, so every <img> and DJFav.art()
# picks them up and the browser caches them.
ART = json.loads((ROOT / 'tools/art.json').read_text())
COVERS = ROOT / 'assets/img/covers'


def family(g):
    fid = ART['genres'].get(g['genre'])
    if not fid:
        sys.exit(f'tools/art.json: no colour family for genre {g["genre"]!r} ({g["id"]})')
    return ART['families'][fid]


def tint(hexc, amt):
    """Mix a colour toward white by amt (0-1). Flat, never a gradient."""
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    return '#' + ''.join(f'{round(c + (255 - c) * amt):02x}' for c in (r, g, b))


def icon(gid, bg, ink):
    s = ART['icons'].get(gid)
    if s is None:
        sys.exit(f'tools/art.json: no icon for {gid}')
    s = re.sub(r'(fill|stroke)="rgba\(255,255,255,([\d.]+)\)"', lambda m: f'{m[1]}="{ink}" {m[1]}-opacity="{m[2]}"', s)
    s = re.sub(r'stroke="rgba\([^"]*\)"', f'stroke="{bg}"', s)
    s = s.replace('"white"', f'"{ink}"')
    for accent in ('#45b7d1', '#16a34a', '#c0392b'):
        s = s.replace(f'"{accent}"', f'"{bg}"')
    return s


def cover_svg(g):
    """An illustrated cover from tools/covers/, recoloured to the genre family."""
    c = ART['covers'][g['id']]
    f = family(g)
    src = (ROOT / 'tools/covers' / f'{g["id"]}.svg').read_text()
    # swap first, so a part that matched the new colour is moved before the
    # background takes it
    for old, new in c.get('swap', {}).items():
        src = re.sub(re.escape(old), new, src, flags=re.I)
    if c.get('tint'):
        src = re.sub(re.escape(c['tint']), tint(f['bg'], .2), src, flags=re.I)
    if c.get('bg_only'):
        # this colour is also the illustration's (red suits): only the backdrop moves
        src = src.replace(f'<rect width="200" height="200" fill="{c["bg"]}"/>',
                          f'<rect width="200" height="200" fill="{f["bg"]}"/>', 1)
    else:
        src = re.sub(re.escape(c['bg']), f['bg'], src, flags=re.I)
    return src


def art_svg(g, ours):
    if ours and g['id'] in ART['covers']:
        return cover_svg(g)
    f = family(g)
    bg, ink = f['bg'], f['ink']
    head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">'
            f'<rect width="100" height="100" fill="{bg}"/>')
    font = 'font-family="Arial,Helvetica,sans-serif"'
    if ours:
        t = tint(bg, .22)
        body = (f'<circle cx="50" cy="50" r="47" fill="{t}"/><circle cx="50" cy="50" r="35" fill="{bg}"/>'
                f'<circle cx="50" cy="50" r="23" fill="{t}"/>'
                f'<g transform="translate(19 19) scale(2.5833)" fill="{ink}" {font}>{icon(g["id"], bg, ink)}</g>')
    else:
        body = ('<circle cx="100" cy="50" r="34" fill="#0a0a0b"/>'
                '<circle cx="100" cy="50" r="27" fill="none" stroke="#2a2a30" stroke-width="1.2"/>'
                '<circle cx="100" cy="50" r="20" fill="none" stroke="#2a2a30" stroke-width="1.2"/>'
                f'<circle cx="100" cy="50" r="10" fill="{bg}"/><circle cx="100" cy="50" r="2" fill="#0a0a0b"/>'
                f'<g transform="translate(7 24) scale(2.1667)" fill="{ink}" {font}>{icon(g["id"], bg, ink)}</g>')
    return head + body + '</svg>\n'


def art_files(cat):
    for g in cat['originals']:
        yield COVERS / f'{g["id"]}.svg', art_svg(g, True)
    for g in cat['linked']:
        yield COVERS / f'{g["id"]}.svg', art_svg(g, False)


def pages():
    yield ROOT / 'index.html', '/'
    for p in sorted(ROOT.glob('*/index.html')):
        if p.parent.name in ('tests', 'tools', 'supabase', 'node_modules'):
            continue
        yield p, '/' + p.parent.name + '/'


def fill(src, start_tag, end_tag, inner):
    """Replace what sits between an opening tag and its closing tag."""
    i = src.index(start_tag) + len(start_tag)
    j = src.index(end_tag, i)
    return src[:i] + '\n' + inner + '\n      ' + src[j:]


def main():
    check = '--check' in sys.argv
    cat = load_catalog()
    stale = []
    nav = re.compile(r'<nav id="drawer".*?</nav>(?:\n  <script src="/assets/js/catalog\.js\?v=[^"]*"></script>\n  <script src="/assets/js/favorites\.js\?v=[^"]*"></script>)?', re.S)
    head_dup = re.compile(r'\n\s*<script src="/assets/js/(?:catalog|favorites)\.js\?v=[^"]*" defer></script>')
    for path, body in art_files(cat):
        if not path.exists() or path.read_text() != body:
            stale.append(str(path.relative_to(ROOT)))
            if not check:
                path.write_text(body)
    for path, url in pages():
        src = path.read_text()
        out = src
        if nav.search(out):
            ver = re.search(r'styles\.css\?v=([0-9a-z]+)', out).group(1)
            out = head_dup.sub('', out)
            out = nav.sub(lambda m: drawer(cat, url, ver), out, count=1)
        if url == '/':
            out = fill(out, '<ol class="list" id="side-a-list">', '</ol>', side_a(cat))
            out = fill(out, '<ul class="list" id="side-b-list">', '</ul>', side_b(cat))
            out = re.sub(r'\n    <script>\(function\(\)\{try\{\n  var day=.*?\}\)\(\)</script>', '', out, flags=re.S)
            out = out.replace('    </section>\n\n    <p class="home-about">',
                              '    </section>\n    ' + HERO_INIT.replace('__N_ORIG__', str(len(cat['originals']))) + '\n\n    <p class="home-about">', 1)
            # Disc notes carry how many games each holds, from the catalog
            # (home.js keeps them current; this is the first paint).
            out = re.sub(r'(<p class="side-note" id="side-a-note">Made by us &middot; )(?:\d+ games &middot; )?',
                         lambda m: m.group(1) + f"{len(cat['originals'])} games &middot; ", out, count=1)
            out = re.sub(r'<span id="side-b-total">\d+ games</span>',
                         f'<span id="side-b-total">{len(cat["linked"])} games</span>', out, count=1)
        if out != src:
            stale.append(str(path.relative_to(ROOT)))
            if not check:
                path.write_text(out)
    if check:
        if stale:
            print('generated markup out of date (run tools/build.py):', ', '.join(stale))
            sys.exit(1)
        print('generated markup up to date on every page')
    else:
        print('rewrote', len(stale), 'files')


if __name__ == '__main__':
    main()
