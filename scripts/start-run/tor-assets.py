#!/usr/bin/env python3
"""Pixel assets for the /join department gate (src/components/start-run/DepartmentGate.astro).

    python3 scripts/start-run/tor-assets.py [--node node] [--out src/assets/start-run/tor]

Needs Python 3 with `playwright` (Chromium) and `pillow`. Run it again after the game's Tor, quadriga, START badge or
department characters change, and commit the PNGs and geometry.json it writes. The website never loads the game for
this section; it only shows these small PNGs.

What it does:
1. Builds the standalone offline game with scripts/start-run/bundle.mjs into a temporary folder and opens it in headless
   Chromium (network blocked). The game's test hook window.__K4.refRaw(key) returns the traced sprites; the department
   characters come from personaSprite(dept) (23b_personas.js), exposed on the hook in the temporary copy only.
2. Composes the gate at the traced size: the night-palette columns re-spaced into five equal passages, the attic, and
   the quadriga with the Victoria and her staff cut out (all four horses kept) at 1.2x.
3. Reduces it 2:1 by majority colour (a block is transparent when more than half of it is), as in the approved sketch,
   and draws the game's START badge (LOGO_BADGE, 05b_logo.js) pixel-exact at 1x onto the reduced grid, unchanged.
4. Reduces each character with the same 2:1 rule and writes the passage geometry in reduced-grid pixels.

Output (all at one pixel per reduced-grid pixel, shown with image-rendering: pixelated):
  gate-back.png      the ground under the gate (behind the characters)
  gate-front.png     columns, attic, quadriga and badge (in front of the characters)
  char-<dept>.png    the five characters
  geometry.json      grid size, passages, tab areas, characters, badge
"""
import argparse
import base64
import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
F = 2                      # reduction factor
PAD = 8                    # traced pixels left and right of the attic
Y_ATTIC = 66               # top of the attic; the cut quadriga starts 2 px below the top edge
GROUND = 11                # traced rows of ground below the columns
QUAD_SCALE = 1.2
QUAD_CUT = (27, 0, 19, 40)  # x, y, w, h in quadriga sprite pixels: the Victoria and her staff
GROUND_COLOUR = (0x14, 0x16, 0x4a, 255)
ROAD_COLOUR = (0x22, 0x26, 0x5e, 255)
DEPTS = [('EV', 'events'), ('GR', 'growth'), ('OD', 'operations-digital'), ('PE', 'people'), ('PA', 'partnerships')]
SPRITES = ['lindenTorHi_cols', 'lindenTorHi_atticNoQ', 'lindenTorHi_quadriga']


def js_round(v):
    """Math.round: halves round up."""
    return int(v + 0.5) if v >= 0 else -int(-v + 0.5)


def sprite_image(raw, palette='palN', frame=0):
    pal = raw.get(palette) or raw['pal']
    im = Image.new('RGBA', (raw['w'], raw['h']), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(raw['frames'][frame]):
        for x, ch in enumerate(row[:raw['w']]):
            col = pal.get(ch)
            if ch == '.' or not col:
                continue
            px[x, y] = tuple(int(col[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    return im


def reduce_majority(im):
    """2:1 by majority colour, the first colour to reach the top count wins; transparent if over half is transparent."""
    w, h = im.size
    src = im.load()
    out = Image.new('RGBA', (w // F, h // F), (0, 0, 0, 0))
    dst = out.load()
    for y in range(h // F):
        for x in range(w // F):
            count, best, best_n, transparent = {}, None, 0, 0
            for j in range(F):
                for i in range(F):
                    r, g, b, a = src[x * F + i, y * F + j]
                    if a < 128:
                        transparent += 1
                        continue
                    n = count.get((r, g, b), 0) + 1
                    count[(r, g, b)] = n
                    if n > best_n:
                        best_n, best = n, (r, g, b)
            if best is not None and transparent <= F * F / 2:
                dst[x, y] = best + (255,)
    return out


def logo_badge():
    """LOGO_BADGE exactly as games/start-run/src/js/05b_logo.js defines it."""
    src = (ROOT / 'games/start-run/src/js/05b_logo.js').read_text()
    pal = dict(re.findall(r"(\w): '(#[0-9a-fA-F]{6})'", src.split('rows:')[0]))
    rows = re.findall(r"'([.a-z]+)'", src.split('rows:')[1])
    im = Image.new('RGBA', (len(rows[0]), len(rows)), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                c = pal[ch]
                im.putpixel((x, y), tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


def column_runs(cols):
    """The six column runs of the traced column row (filled x ranges wider than 4 px)."""
    alpha = cols.getchannel('A').load()
    filled = [any(alpha[x, y] for y in range(cols.height)) for x in range(cols.width)]
    runs, start = [], None
    for x in range(cols.width + 1):
        f = x < cols.width and filled[x]
        if f and start is None:
            start = x
        if not f and start is not None:
            runs.append((start, x))
            start = None
    runs = [r for r in runs if r[1] - r[0] > 4][:6]
    if len(runs) != 6:
        sys.exit(f'expected 6 column runs, found {len(runs)}')
    return runs


def extract(node, tmp):
    game = tmp / 'game.html'
    subprocess.run([node, str(ROOT / 'scripts/start-run/bundle.mjs'), '--offline', '-o', str(game)], check=True)
    html = game.read_text()
    hook = 'window.__K4 = K4;'
    if html.count(hook) != 1:
        sys.exit('test hook not found in the game build')
    game.write_text(html.replace(hook, hook + ' K4.personaSprite = personaSprite;'))
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route(re.compile(r'^https?://'), lambda r: r.abort())
        page.goto(game.as_uri())
        page.wait_for_function('() => !!(window.__K4 && window.__K4.refRaw && window.__K4.personaSprite)')
        raws = page.evaluate('keys => keys.map(k => { const R = window.__K4.refRaw(k); return R && { w: R.w, h: R.h, pal: R.pal, palN: R.palN, frames: R.frames }; })', SPRITES)
        chars = page.evaluate("""ids => ids.map(d => { const s = window.__K4.personaSprite(d); const k = document.createElement('canvas');
          k.width = s.width; k.height = s.height; k.getContext('2d').drawImage(s, 0, 0); return k.toDataURL('image/png'); })""", [d for d, _ in DEPTS])
        browser.close()
    for key, raw in zip(SPRITES, raws):
        if not raw:
            sys.exit(f'sprite {key} missing from the game build')
    sprites = [sprite_image(r) for r in raws]
    persona = [Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA') for u in chars]
    return sprites, persona


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--node', default='node', help='Node.js 22 executable')
    ap.add_argument('--out', default=str(ROOT / 'src/assets/start-run/tor'))
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        (cols, attic, quad), persona = extract(a.node, Path(t))

    # ---- geometry at the traced size ----
    W = max(attic.width, cols.width) + 2 * PAD
    W += W % 2
    y_cols = Y_ATTIC + attic.height - 1
    H = y_cols + cols.height + GROUND
    H += H % 2
    mx = W // 2
    runs = column_runs(cols)
    cw = max(r[1] - r[0] for r in runs)
    gap = (cols.width - 6 * cw) // 5
    if (cw + gap) % 2:
        gap -= 1                # an even column pitch keeps the five passages identical after the 2:1 reduction
    pitch = cw + gap
    x0 = (W - (6 * cw + 5 * gap)) // 2
    x0 -= x0 % 2
    col_x = [x0 + i * pitch for i in range(6)]

    # ---- front layer: columns, attic, quadriga ----
    front = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for i, (a0, a1) in enumerate(runs):
        piece = cols.crop((a0, 0, a1, cols.height))
        front.alpha_composite(piece, (col_x[i] + js_round((cw - (a1 - a0)) / 2), y_cols))
    front.alpha_composite(attic, (js_round((W - attic.width) / 2), Y_ATTIC))
    q = quad.copy()
    cx, cy, cw_, ch_ = QUAD_CUT
    q.paste((0, 0, 0, 0), (cx, cy, cx + cw_, cy + ch_))
    qw, qh = js_round(quad.width * QUAD_SCALE), js_round(quad.height * QUAD_SCALE)
    q = q.resize((qw, qh), Image.NEAREST)
    qx, qy = js_round(mx - qw / 2), Y_ATTIC + js_round(13 * QUAD_SCALE) - qh
    if qy < 0:
        sys.exit('quadriga leaves the top edge; raise Y_ATTIC')
    front.alpha_composite(q, (qx, qy))
    front_r = reduce_majority(front)
    badge = logo_badge()
    bx, by = js_round(mx / F - badge.width / 2), js_round((qy + 35) / F - badge.height / 2)
    front_r.alpha_composite(badge, (bx, by))   # on the reduced grid at 1x: never resampled
    front_r.save(out / 'gate-front.png', optimize=True)

    # ---- back layer: the ground with the road through the middle passage ----
    back = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ground_top = y_cols + cols.height - 2
    back.paste(GROUND_COLOUR, (0, ground_top, W, H))
    back.paste(ROAD_COLOUR, (mx - 40, ground_top, mx + 40, H))
    reduce_majority(back).save(out / 'gate-back.png', optimize=True)

    # ---- characters, standing on the ground of their passage ----
    rw, rh = W // F, H // F
    feet = (y_cols + cols.height - 1) // F
    passages, tabs, chars = [], [], []
    for i, (code, dept) in enumerate(DEPTS):
        left, right = col_x[i] + cw, col_x[i + 1]
        img = reduce_majority(persona[i])
        img.save(out / f'char-{dept}.png', optimize=True)
        centre = (left + right) / 2 / F
        chars.append({'id': dept, 'x': js_round(centre - img.width / 2), 'y': feet - img.height, 'w': img.width, 'h': img.height})
        passages.append({'id': dept, 'l': left / F, 'r': right / F})
        tabs.append({'id': dept, 'l': (col_x[i] + cw / 2) / F, 'r': (col_x[i + 1] + cw / 2) / F})
    geometry = {
        'note': 'Generated by scripts/start-run/tor-assets.py; reduced-grid pixels. Do not edit.',
        'w': rw, 'h': rh,
        'passageTop': y_cols / F, 'passageBottom': (y_cols + cols.height) / F,
        'passages': passages, 'tabs': tabs, 'characters': chars,
        'badge': {'x': bx, 'y': by, 'w': badge.width, 'h': badge.height},
    }
    (out / 'geometry.json').write_text(json.dumps(geometry, indent='\t') + '\n')
    print(json.dumps({'grid': [rw, rh], 'columnWidth': cw, 'gap': gap, 'passages': [p['r'] - p['l'] for p in passages], 'badge': geometry['badge']}))


if __name__ == '__main__':
    main()
