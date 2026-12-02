#!/usr/bin/env python3
"""Pixel comparison of two capture dirs (from capture.py), with masks for the regions allowed to change.

    python compare.py <baseline_dir> <candidate_dir> <out_dir> [--masks masks.json] [--scale 2] [--rows 10]

Writes out_dir/report.json (per image: differing pixels in total, inside masks, outside masks, bbox outside)
and out_dir/sheets/*.jpg contact sheets (before | after | diff) for every image that differs.
Diff colours: magenta = differs outside the masks, yellow = differs inside a mask, cyan outline = mask.
"""
import argparse
import fnmatch
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import QA_DIR, W, H, write_json  # noqa: E402


def load_boxes(man):
    boxes = {}
    for name, b in (man.get('scenes') or {}).get('boxes', {}).items():
        boxes[f'scenes/{name}.png'] = b
    for spec, r in (man.get('runs') or {}).items():
        sp = spec.replace(':', '-')
        for name, st in r['frames'].items():
            boxes[f'run/{sp}/{name}.png'] = st.get('box')
    return boxes


def match(path, pats):
    return any(fnmatch.fnmatch(path, p) for p in pats or [])


def masks_for(rel, cfg, boxes_a, boxes_b):
    out = []
    for m in cfg.get('rects', []):
        if match(rel, m.get('apply')) and not match(rel, m.get('except')):
            out.append((m['name'], tuple(m['rect'])))
    v = cfg.get('vehicle')
    if v and match(rel, v.get('apply')) and not match(rel, v.get('except')):
        pl, pt, pr, pb = v.get('pad', [0, 0, 0, 0])
        for b in (boxes_a.get(rel), boxes_b.get(rel)):
            if b:
                out.append(('vehicle', (max(0, b[0] - pl), max(0, b[1] - pt), min(W, b[2] + pr), min(H, b[3] + pb))))
    return out


def compare_pair(a, b, masks):
    if a.size != b.size:
        return {'sizeA': a.size, 'sizeB': b.size, 'total': None}
    A = np.asarray(a.convert('RGBA'), dtype=np.int16)
    B = np.asarray(b.convert('RGBA'), dtype=np.int16)
    d = np.any(A != B, axis=2)
    m = np.zeros(d.shape, dtype=bool)
    for _, (x0, y0, x1, y1) in masks:
        m[y0:y1, x0:x1] = True
    outside = d & ~m
    res = {'total': int(d.sum()), 'inMask': int((d & m).sum()), 'outside': int(outside.sum())}
    if res['outside']:
        ys, xs = np.nonzero(outside)
        res['bboxOutside'] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
        res['maxDelta'] = int(np.abs(A - B)[outside].max())
    res['_d'], res['_m'] = d, m
    return res


def diff_image(a, d, m, masks):
    g = np.asarray(a.convert('L'), dtype=np.float32) * 0.35
    rgb = np.stack([g, g, g], axis=2).astype(np.uint8)
    rgb[d & m] = (255, 220, 0)
    rgb[d & ~m] = (255, 0, 200)
    im = Image.fromarray(rgb)
    dr = ImageDraw.Draw(im)
    for _, (x0, y0, x1, y1) in masks:
        dr.rectangle([x0, y0, x1 - 1, y1 - 1], outline=(0, 200, 230))
    return im


def sheet(rows, path, scale, title):
    """rows: [(label, before, after, diff)]; each panel scaled to a common width."""
    if not rows:
        return
    pw = min(rows[0][1].width * scale, 560)
    panels = []
    for lab, *ims in rows:
        sc = pw / ims[0].width
        ph = round(ims[0].height * sc)
        panels.append((lab, [im.convert('RGB').resize((pw, ph), Image.NEAREST if sc >= 1 else Image.LANCZOS) for im in ims], ph))
    gap, lh = 6, 14
    hgt = 22 + sum(ph + lh + gap for *_, ph in panels)
    out = Image.new('RGB', (pw * 3 + gap * 4, hgt), (18, 18, 30))
    dr = ImageDraw.Draw(out)
    dr.text((gap, 4), title + '   [before | after | diff: magenta outside masks, yellow inside masks]', fill=(230, 230, 230))
    y = 22
    for lab, ims, ph in panels:
        dr.text((gap, y), lab, fill=(200, 230, 255))
        y += lh
        for i, im in enumerate(ims):
            out.paste(im, (gap + i * (pw + gap), y))
        y += ph + gap
    path.parent.mkdir(parents=True, exist_ok=True)
    out.save(path, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('base')
    ap.add_argument('cand')
    ap.add_argument('out')
    ap.add_argument('--masks', default=str(QA_DIR / 'masks.json'))
    ap.add_argument('--scale', type=int, default=2)
    ap.add_argument('--rows', type=int, default=10)
    a = ap.parse_args()
    base, cand, out = pathlib.Path(a.base), pathlib.Path(a.cand), pathlib.Path(a.out)
    cfg = json.loads(pathlib.Path(a.masks).read_text())
    ma = json.loads((base / 'manifest.json').read_text()) if (base / 'manifest.json').exists() else {}
    mb = json.loads((cand / 'manifest.json').read_text()) if (cand / 'manifest.json').exists() else {}
    boxes_a, boxes_b = load_boxes(ma), load_boxes(mb)
    ra = {str(p.relative_to(base)) for p in base.rglob('*.png')}
    rb = {str(p.relative_to(cand)) for p in cand.rglob('*.png')}
    report = {'base': str(base), 'cand': str(cand), 'masks': cfg, 'onlyBase': sorted(ra - rb), 'onlyCand': sorted(rb - ra), 'images': {}}
    groups = {}
    for rel in sorted(ra & rb):
        A, B = Image.open(base / rel), Image.open(cand / rel)
        is_game = A.size == (W, H)
        masks = masks_for(rel, cfg, boxes_a, boxes_b) if is_game else []
        r = compare_pair(A, B, masks)
        d, m = r.pop('_d', None), r.pop('_m', None)
        r['masks'] = [n for n, _ in masks]
        report['images'][rel] = r
        if r['total'] is None or r['total'] > 0:
            grp = rel.rsplit('/', 1)[0]
            lab = f"{rel}  total {r['total']}  outside {r.get('outside')}  in-mask {r.get('inMask')}"
            if r['total'] is None:
                lab = f"{rel}  SIZE {r['sizeA']} vs {r['sizeB']}"
                groups.setdefault(grp, []).append((1, lab, A, B, B))
            else:
                groups.setdefault(grp, []).append((0 if r['outside'] else 2, lab, A, B, diff_image(A, d, m, masks)))
    imgs = report['images'].values()
    report['summary'] = {
        'compared': len(report['images']),
        'identical': sum(1 for r in imgs if r['total'] == 0),
        'onlyInMasks': sum(1 for r in imgs if r['total'] and not r['outside']),
        'outsideMasks': sum(1 for r in imgs if r['total'] is None or r['outside']),
        'outsidePixels': sum(r.get('outside') or 0 for r in imgs),
    }
    by_group = {}
    for rel, r in report['images'].items():
        g = by_group.setdefault(rel.rsplit('/', 1)[0], {'compared': 0, 'identical': 0, 'onlyInMasks': 0, 'outsideMasks': 0})
        g['compared'] += 1
        g['identical' if r['total'] == 0 else 'outsideMasks' if (r['total'] is None or r['outside']) else 'onlyInMasks'] += 1
    report['groups'] = by_group
    sheets = []
    for grp, rows in groups.items():
        rows.sort(key=lambda x: (x[0], x[1]))
        for i in range(0, len(rows), a.rows):
            p = out / 'sheets' / f"{grp.replace('/', '__')}_{i // a.rows + 1:02d}.jpg"
            scale = a.scale if rows[0][2].size == (W, H) else 1
            sheet([(lab, A, B, D) for _, lab, A, B, D in rows[i:i + a.rows]], p, scale, grp)
            sheets.append(str(p.relative_to(out)))
    report['sheets'] = sheets
    write_json(out / 'report.json', report)
    print(json.dumps(report['summary']))
    for g, s in sorted(by_group.items()):
        print(f"  {g}: {s}")
    for rel, r in report['images'].items():
        if r['total'] is None or r['outside']:
            print('OUTSIDE', rel, r.get('outside'), r.get('bboxOutside'), r['masks'])
    if report['onlyBase'] or report['onlyCand']:
        print('only in base:', report['onlyBase'])
        print('only in cand:', report['onlyCand'])


if __name__ == '__main__':
    main()
