#!/usr/bin/env python3
"""Build START Run from src/ into a single self-contained HTML file.

    python3 tools/build.py                   # player build -> dist/start-run-player.html
    python3 tools/build.py --team            # team (review) build -> dist/start-run-team.html
    python3 tools/build.py --offline         # also inline the Press Start 2P font (no network needed)
    python3 tools/build.py --check           # rebuild both and compare with the published v1.4 / v5.4 files

The game is one IIFE: src/js/*.js are concatenated in file-name order inside
<script>(function () { 'use strict'; ... })();</script>, after the page head (CSS + DOM).
The player build includes 23_player.js; the team build leaves it out and uses head_team.html.
24_boot.js picks the build at runtime: PLAYER = !!document.getElementById('player').
"""
import argparse, base64, hashlib, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
FONT_LINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">'
# Press Start 2P (SIL OFL 1.1, fonts/OFL-LICENSE.txt), files from the @fontsource/press-start-2p 5.3.0 package
FONT_SUBSETS = [
    ('latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,'
              'U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'),
    ('latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,'
                  'U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'),
]


def read(p):
    return (SRC / p).read_text(encoding='utf-8')


def build(team=False, offline=False):
    mods = sorted((SRC / 'js').glob('*.js'))
    if team:
        mods = [m for m in mods if m.name != '23_player.js']
    head = read('head_team.html' if team else 'head_player.html')
    if offline:
        faces = []
        for sub, rng in FONT_SUBSETS:
            b64 = base64.b64encode((ROOT / 'fonts' / f'press-start-2p-{sub}-400-normal.woff2').read_bytes()).decode('ascii')
            faces.append('@font-face{font-family:"Press Start 2P";font-style:normal;font-weight:400;font-display:swap;'
                         f'src:url(data:font/woff2;base64,{b64}) format("woff2");unicode-range:{rng}}}')
        assert FONT_LINK in head, 'font link not found in head'
        head = head.replace(FONT_LINK, '<style>' + ''.join(faces) + '</style>')
    js = ''.join(m.read_text(encoding='utf-8') for m in mods)
    return (read('shell_top.html') + head + "<script>\n(function () {\n'use strict';\n" + js
            + '})();\n</script>\n' + read('shell_bottom.html'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--team', action='store_true', help='build the team / review version instead of the player version')
    ap.add_argument('--offline', action='store_true', help='inline the pixel font (fonts/*.woff2) instead of loading Google Fonts')
    ap.add_argument('--check', action='store_true', help='verify that src/ rebuilds the published files byte for byte')
    ap.add_argument('-o', '--out', help='output file (default dist/start-run-<player|team>[-offline].html)')
    a = ap.parse_args()
    if a.check:
        ok = True
        for team, ref in ((False, 'start-run-player-v1.4_published.html'), (True, 'start-run-team-v5.4_published.html')):
            p = ROOT / 'reference' / ref
            if not p.exists():
                print('missing', p); ok = False; continue
            same = build(team).encode('utf-8') == p.read_bytes()
            print(('OK   ' if same else 'DIFF ') + ref, hashlib.sha256(p.read_bytes()).hexdigest()[:16])
            ok &= same
        sys.exit(0 if ok else 1)
    name = 'start-run-%s%s.html' % ('team' if a.team else 'player', '-offline' if a.offline else '')
    out = pathlib.Path(a.out) if a.out else ROOT / 'dist' / name
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(build(a.team, a.offline), encoding='utf-8')
    print('wrote', out, f'({out.stat().st_size / 1024:.0f} KB)')


if __name__ == '__main__':
    main()
