#!/usr/bin/env python3
"""Small images for committed evidence.

    python sheets.py grid <capture_subdir> <out.jpg> [--cols 8] [--glob *.png] [--title text]
        a labelled 1x grid of 240x135 game frames (for example every scenery of the baseline)
    python sheets.py shrink <in.jpg|png> <out.jpg> [--max-width 1200]
        a downscaled copy of a contact sheet from compare.py
    python sheets.py shots <e2e shots dir> <out dir> [--height 260]
        one sheet per status / page / state from e2e.py screenshots, all browsers and viewports side by side
"""
import argparse
import pathlib

from PIL import Image, ImageDraw


def grid(src, out, cols, pattern, title):
    files = sorted(pathlib.Path(src).glob(pattern))
    if not files:
        raise SystemExit(f'no images in {src} matching {pattern}')
    w, h = Image.open(files[0]).size
    lh, gap = 12, 4
    rows = (len(files) + cols - 1) // cols
    im = Image.new('RGB', (cols * (w + gap) + gap, 18 + rows * (h + lh + gap)), (18, 18, 30))
    dr = ImageDraw.Draw(im)
    dr.text((gap, 3), title or str(src), fill=(230, 230, 230))
    for i, f in enumerate(files):
        x, y = gap + (i % cols) * (w + gap), 18 + (i // cols) * (h + lh + gap)
        dr.text((x, y), f.stem[:40], fill=(200, 230, 255))
        im.paste(Image.open(f).convert('RGB'), (x, y + lh))
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    im.save(out, quality=82)
    print(out, im.size, len(files))


def shrink(src, out, max_w):
    im = Image.open(src).convert('RGB')
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    im.save(out, quality=80)
    print(out, im.size)


def shots(src, out_dir, height, cols, prefix):
    """e2e.py screenshots (<status>__<page>__<browser>__<vp>__<state>.png) -> one sheet per status/page/state, all
    browsers and viewports side by side, each scaled to `height` px."""
    groups = {}
    for f in sorted(pathlib.Path(src).glob('*.png')):
        parts = f.stem.split('__')
        if len(parts) != 5:
            continue
        status, page, browser, vp, state = parts
        groups.setdefault((status, page, state), []).append((browser, vp, f))
    order = ['320x640', '640x320', '390x844', '844x390', '768x1024', '1024x768', '1180x820', '1280x800', '1440x900', '1920x1080']
    out_dir = pathlib.Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    for (status, page, state), items in sorted(groups.items()):
        items.sort(key=lambda x: (order.index(x[1]) if x[1] in order else 99, x[0]))
        thumbs = []
        for browser, vp, f in items:
            im = Image.open(f).convert('RGB')
            w = round(im.width * height / im.height)
            thumbs.append((f'{browser} {vp}', im.resize((w, height), Image.LANCZOS)))
        gap, lh = 6, 14
        rows, row, x = [], [], 0
        maxw = max(1800, max(t.width for _, t in thumbs) + 2 * gap)
        for lab, t in thumbs:
            if row and x + t.width + gap > maxw:
                rows.append(row)
                row, x = [], 0
            row.append((lab, t))
            x += t.width + gap
        if row:
            rows.append(row)
        W = max(sum(t.width + gap for _, t in r) + gap for r in rows)
        Hh = 22 + len(rows) * (height + lh + gap)
        sheet = Image.new('RGB', (W, Hh), (18, 18, 30))
        dr = ImageDraw.Draw(sheet)
        dr.text((gap, 4), f'{prefix}{status} · /{page} · {state}', fill=(230, 230, 230))
        y = 22
        for r in rows:
            x = gap
            for lab, t in r:
                dr.text((x, y), lab, fill=(200, 230, 255))
                sheet.paste(t, (x, y + lh))
                x += t.width + gap
            y += height + lh + gap
        p = out_dir / f'{status}__{page}__{state}.jpg'
        sheet.save(p, quality=72)
        print(p, sheet.size, len(items))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['grid', 'shrink', 'shots'])
    ap.add_argument('--height', type=int, default=260)
    ap.add_argument('--prefix', default='')
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--cols', type=int, default=8)
    ap.add_argument('--glob', default='*.png')
    ap.add_argument('--title', default=None)
    ap.add_argument('--max-width', type=int, default=1200)
    a = ap.parse_args()
    if a.mode == 'grid':
        grid(a.src, a.out, a.cols, a.glob, a.title)
    elif a.mode == 'shots':
        shots(a.src, a.out, a.height, a.cols, a.prefix)
    else:
        shrink(a.src, a.out, a.max_width)


if __name__ == '__main__':
    main()
