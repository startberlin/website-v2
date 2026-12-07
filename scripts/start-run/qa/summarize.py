#!/usr/bin/env python3
"""Summary of one or more e2e.py reports: checks per area, failures grouped by check, first-frame times.

    python summarize.py <report.json> [<report.json> ...] [--out summary.json]
"""
import argparse
import json
import pathlib
import statistics

AREAS = [
    ('announcement/header', ['announcement', 'header']),
    ('launcher/page', ['launcher', '/join', '/member-journey', 'overlay rendered', 'page has no', 'one h1']),
    ('lazy loading/fonts', ['chunk', 'font']),
    ('open: dialog/focus/inert/scroll', ['open:', 'bar', 'game fits']),
    ('rotate (phones)', ['portrait', 'rotate', 'turned to landscape']),
    ('keyboard run', ['run:', 'key ', 'Arrow', 'Enter']),
    ('skip to conclusion', ['skip4', 'Skip to conclusion', 'skip button']),
    ('result/CTA/detail', ['result', 'CTA', 'detail', 'characters', 'bubbles', 'Esc', 'Drive again']),
    ('close paths', ['Close button', 'Esc:', 'browser Back', 'still on the page']),
    ('skip from bar', ['Skip game', 'Skip to application', 'back from the form']),
    ('targets >= 44 px', ['controls >= 44']),
    ('errors/requests', ['console', 'failed same-origin', 'runner']),
    ('reduced motion', ['reduced motion']),
    ('forced colours', ['forced colours']),
    ('200 % text', ['200 %']),
    ('no-JS', ['no-JS']),
]


def area_of(name):
    for area, keys in AREAS:
        if any(k in name for k in keys):
            return area
    return 'other'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('reports', nargs='+')
    ap.add_argument('--out', default=None)
    a = ap.parse_args()
    areas, fails, frames, runs = {}, {}, [], 0
    for rp in a.reports:
        rep = json.loads(pathlib.Path(rp).read_text())
        for r in rep['runs']:
            runs += 1
            tag = f"{rep['status']} {r['browser']} {r['viewport']} {r['page']} {r.get('extra', '')}".strip()
            if r.get('firstFrameMs'):
                frames.append((r['browser'], r['firstFrameMs']))
            for c in r['checks']:
                ar = area_of(c['name'])
                s = areas.setdefault(ar, {'pass': 0, 'fail': 0})
                s['pass' if c['ok'] else 'fail'] += 1
                if not c['ok']:
                    fails.setdefault(c['name'], []).append(tag)
    out = {'reports': a.reports, 'runs': runs, 'areas': areas,
           'totals': {'pass': sum(v['pass'] for v in areas.values()), 'fail': sum(v['fail'] for v in areas.values())},
           'failures': {k: {'count': len(v), 'runs': v} for k, v in sorted(fails.items(), key=lambda kv: -len(kv[1]))},
           'firstFrameMs': {b: {'median': round(statistics.median([f for bb, f in frames if bb == b])), 'max': round(max(f for bb, f in frames if bb == b))}
                            for b in sorted({b for b, _ in frames})}}
    print(json.dumps({k: out[k] for k in ['runs', 'totals', 'areas', 'firstFrameMs']}, indent=1))
    for k, v in out['failures'].items():
        print(f"FAIL {v['count']}x {k}: {v['runs'][:4]}")
    if a.out:
        pathlib.Path(a.out).write_text(json.dumps(out, indent=1) + '\n')


if __name__ == '__main__':
    main()
