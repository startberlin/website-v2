#!/usr/bin/env python3
"""Deterministic reference captures of a standalone START Run build.

    python capture.py <build.html> <outdir> [--what scenes,run,ui] [--runs 11:cycle,4:rand] [--browser chromium]

outdir/scenes/*.png   every renderScene key (scenery drive at tsec 4 + stop line, crossroad signs, tiebreak, title, 5 gates), 240x135
outdir/run/<seed>-<pattern>/*.png   a run stepped in frames of 1/60 s (TEST.manual): title, stage entries, every crossroad at the
                       stop line, lane changes, last scenery, finale approach at fixed fractions of the gate distance, gate, result
outdir/ui/<vp>/*.png  player screens at 844x390 and 390x844 (DPR 2, touch), frames stepped the same way
outdir/manifest.json  game state for every captured run frame (sf, km/h, title card, stage kind ...)
"""
import argparse
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import DT, data_url_image, launch, open_game, qa, write_json  # noqa: E402

FRACS = [0.25, 0.5, 0.75, 0.9]


def save(pg_url, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    data_url_image(pg_url).save(path, optimize=True)


def capture_scenes(br, build, out):
    ctx, pg = open_game(br, build)
    qa(pg, 'reset', None)
    keys = [k for k in pg.evaluate('() => __K4.sceneKeys()') if k != 'map']
    boxes, failed = {}, []
    for key in keys:
        base = key.replace(':', '_')
        variants = [('drive', {'tsec': 4}), ('stop', {'at': 'stop'})] if key.startswith('scn:') else [('', {})]
        for tag, opts in variants:
            name = f"{base}{'_' + tag if tag else ''}"
            try:
                r = qa(pg, 'sceneShot', key, opts)
            except Exception as e:  # a scene the build cannot render is itself a finding
                print('scene failed', key, tag, e)
                failed.append([name, str(e)])
                continue
            save(r['url'], out / 'scenes' / f'{name}.png')
            boxes[name] = r['box']
    errs = list(pg.qa_errors)
    ctx.close()
    return {'count': len(boxes), 'boxes': boxes, 'failed': failed, 'errors': errs}


class RunRec:
    def __init__(self, pg, out, prefix):
        self.pg, self.out, self.prefix, self.frames, self.total = pg, out, prefix, {}, 0

    def shot(self, label):
        st = qa(self.pg, 'state')
        tc = '_tc' if st['title'] > 0 else ''
        di = st['di']
        name = f"{di + 1:02d}_{st['kind']}_{label}{tc}" if di >= 0 else f'00_title_{label}'
        r = qa(self.pg, 'frameBox')
        save(r['url'], self.out / f'{name}.png')
        st['frame'] = self.total
        st['box'] = r['box']
        self.frames[name] = st

    def step(self, cond, maxf=60 * 120, arg=None):
        r = qa(self.pg, 'until', cond, maxf, arg)
        self.total += r['frames']
        return r


def capture_run(br, build, out, seed, pattern, skip_at=None):
    ctx, pg = open_game(br, build)
    tag = f'{seed}-{pattern}' + (f'-skip{skip_at}' if skip_at is not None else '')
    if skip_at is not None and not pg.evaluate('() => typeof __K4.skipToConclusion === "function"'):
        ctx.close()
        return {'frames': {}, 'totalFrames': 0, 'summary': {'gate': None, 'co': None, 'duels': None}, 'errors': [], 'unavailable': 'skipToConclusion'}
    rr = RunRec(pg, out / 'run' / tag, tag)
    qa(pg, 'reset', seed)
    pg.evaluate('(a) => { window.__QA.pk = window.__QA.lanePicker(a[0], a[1]); }', [pattern, seed])
    rr.shot('t0')
    rr.step('frames', arg=30)
    rr.shot('f30')
    qa(pg, 'start')
    guard = 0
    while guard < 30:
        guard += 1
        st = qa(pg, 'state')
        kind = st['kind']
        rr.step('frames', arg=30)
        rr.shot('enter_f30')
        rr.step('frames', arg=120)
        rr.shot('enter_f150')
        if kind in ('fork', 'duel'):
            r = rr.step('stop')
            if not r['ok']:
                rr.shot('stuck')
                break
            rr.shot('stop')
            if skip_at is not None and r['state']['curKind'] == 'fork' and r['state']['k'] == skip_at - 1:
                ok = pg.evaluate('() => __K4.skipToConclusion()')
                rr.frames['skip_called'] = {'ok': ok, 'at': skip_at}
                rr.step('frames', arg=1)
                rr.shot('after_skip_f1')
                continue
            lane = pg.evaluate('(n) => window.__QA.pk(n)', r['state']['n'])
            qa(pg, 'pick', lane)
            rr.step('frames', arg=40)
            rr.shot('lane_f40')
            rr.step('frames', arg=50)
            rr.shot('lane_f90')
            rr.step('stage')
            continue
        if kind == 'street':
            rr.step('jfrac', arg=0.5)
            rr.shot('mid')
            rr.step('stage')
            continue
        if kind == 'finale':
            for fr in FRACS:
                rr.step('frac', arg=fr)
                rr.shot(f'frac{int(fr * 100):02d}')
            rr.step('gate')
            rr.shot('gate')
            rr.step('halt')
            rr.shot('halt')
            rr.step('frames', arg=60)
            rr.shot('result_f60')
            break
        break
    summ = qa(pg, 'summary')
    errs = list(pg.qa_errors)
    ctx.close()
    return {'frames': rr.frames, 'totalFrames': rr.total, 'summary': summ, 'errors': errs}


def capture_ui(br, build, out, vp, pattern='cycle'):
    ctx, pg = open_game(br, build, viewport=vp, touch=True, dpr=2)
    d = out / 'ui' / f'{vp[0]}x{vp[1]}'
    d.mkdir(parents=True, exist_ok=True)
    shots = []

    def shot(name):
        qa(pg, 'hideToast')
        pg.evaluate('() => __K4.paint()')
        pg.wait_for_timeout(250)
        pg.screenshot(path=str(d / f'{name}.png'))
        shots.append(name)

    qa(pg, 'reset', None)
    pg.evaluate('(a) => { window.__QA.pk = window.__QA.lanePicker(a[0], a[1]); }', [pattern, 11])
    pg.wait_for_timeout(300)
    shot('1_start')
    pg.click('[data-act="start"]')
    pg.evaluate('() => { __K4.DIR.t = 0; __K4.DIR.skyX = 0; }')
    k = 0
    while k < 10:
        r = qa(pg, 'until', 'stopOrFinale', 60 * 120, None)
        if not r['ok'] or r['state']['kind'] == 'finale':
            break
        st = r['state']
        lab = f"c{k + 1}" if st['curKind'] == 'fork' else f'tiebreak{k + 1}'
        shot(f'2_{lab}_stop')
        lane = pg.evaluate('(n) => window.__QA.pk(n)', st['n'])
        if k == 0:
            pg.locator('button.lane').nth(lane).click()
            qa(pg, 'until', 'frames', 72, 72)
            shot('3_lane_change')
        else:
            qa(pg, 'pick', lane)
        k += 1
    qa(pg, 'until', 'frac', 60 * 200, 0.6)
    shot('4_finale')
    qa(pg, 'until', 'halt', 60 * 200, None)
    qa(pg, 'until', 'frames', 30, 30)
    shot('5_result')
    btn = pg.locator('[data-act="detail"]')
    if btn.count():
        btn.first.click()
        shot('6_result_detail')
    errs = list(pg.qa_errors)
    ctx.close()
    return {'shots': shots, 'errors': errs}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('build')
    ap.add_argument('out')
    ap.add_argument('--what', default='scenes,run,ui')
    ap.add_argument('--runs', default='11:cycle,11:rand,7:first,11:rand:skip4,11:rand:skip5',
                    help='seed:pattern[:skipK]; skipK calls skipToConclusion at crossroad K (candidate builds only)')
    ap.add_argument('--ui-vps', default='844x390,390x844')
    ap.add_argument('--browser', default='chromium')
    a = ap.parse_args()
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    what = set(a.what.split(','))
    mp = out / 'manifest.json'
    man = json.loads(mp.read_text()) if mp.exists() else {}   # a partial re-capture (--what) keeps the other parts
    man.update({'build': str(pathlib.Path(a.build).resolve()), 'browser': a.browser, 'dt': DT})
    with sync_playwright() as p:
        br = launch(p, a.browser)
        if 'scenes' in what:
            man['scenes'] = capture_scenes(br, a.build, out)
            print('scenes', man['scenes']['count'], 'errors', len(man['scenes']['errors']))
        if 'run' in what:
            man.setdefault('runs', {})
            for spec in a.runs.split(','):
                parts = spec.split(':')
                seed, pattern = parts[0], parts[1]
                skip_at = int(parts[2].replace('skip', '')) if len(parts) > 2 else None
                r = capture_run(br, a.build, out, int(seed), pattern, skip_at)
                man['runs'][spec] = r
                s = r['summary']
                print('run', spec, 'frames', len(r['frames']), 'stepped', r['totalFrames'], 'gate', s['gate'], 'co', s['co'], 'duels', s['duels'], 'errors', len(r['errors']))
        if 'ui' in what:
            man.setdefault('ui', {})
            for v in a.ui_vps.split(','):
                w, h = (int(x) for x in v.split('x'))
                man['ui'][v] = capture_ui(br, a.build, out, (w, h))
                print('ui', v, len(man['ui'][v]['shots']), 'errors', len(man['ui'][v]['errors']))
        br.close()
    write_json(out / 'manifest.json', man)


if __name__ == '__main__':
    main()
