#!/usr/bin/env python3
"""Small images for committed evidence.

    python sheets.py grid <capture_subdir> <out.jpg> [--cols 8] [--glob *.png] [--title text]
        a labelled 1x grid of 240x135 game frames (for example every scenery of the baseline)
    python sheets.py shrink <in.jpg|png> <out.jpg> [--max-width 1200]
        a downscaled copy of a contact sheet from compare.py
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['grid', 'shrink'])
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--cols', type=int, default=8)
    ap.add_argument('--glob', default='*.png')
    ap.add_argument('--title', default=None)
    ap.add_argument('--max-width', type=int, default=1200)
    a = ap.parse_args()
    if a.mode == 'grid':
        grid(a.src, a.out, a.cols, a.glob, a.title)
    else:
        shrink(a.src, a.out, a.max_width)


if __name__ == '__main__':
    main()
