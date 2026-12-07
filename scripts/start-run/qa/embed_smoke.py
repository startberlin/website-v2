#!/usr/bin/env python3
"""Smoke test of the embed module (bundle.mjs --embed) in a blank host page, without the website.

    python embed_smoke.py <start-run-embed.mjs> [--browsers chromium,webkit] [--vps 1280x800,844x390,390x844] [--out report.json]

The host page is served from http://qa.test/ through Playwright routing: /embed.mjs is the module, /fonts/* come
from games/start-run/fonts (the embed loads /fonts/press-start-2p-*.woff2). The test mounts the game into a fixed
full-viewport <div>, drives a run to the result, and checks: the handle (pause / resume / restart / destroy /
remount), keyboard (1-4, arrows, Enter, Esc with and without the detail sheet, keys ignored while paused / hidden /
typing in a host input), embed options (onResult, onExit, applicationsOpen, resultCta, batchNote), no console
errors, html/body untouched, no style leaks onto host elements, every game CSS rule scoped to .start-run.
"""
import argparse
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from k4lib import DRIVER_JS, FONTS_DIR, launch, parse_vp, qa, write_json  # noqa: E402

HOST = """<!doctype html><html lang="en" class="host-html" data-x="1"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>host</title>
<style>body{font-family:Georgia,serif;margin:12px} .probe{color:rgb(10,20,30)} #mount{position:fixed;inset:0;z-index:70;display:none}</style></head>
<body class="host-body" data-y="2"><h1 class="probe">Host page</h1><h2>Sub heading</h2><p>Plain paragraph <a href="#x">link</a></p>
<button type="button" id="hostBtn">Host button</button><input id="hostInput" value="type here"><ul><li>item</li></ul><canvas id="hostCanvas" width="10" height="10"></canvas>
<div id="mount" aria-label="START Run"></div></body></html>"""

PROBE_JS = """() => {
  const props = ['font-family', 'font-size', 'line-height', 'color', 'background-color', 'margin-top', 'margin-left', 'padding-top', 'box-sizing', 'overflow', 'height', 'letter-spacing', 'text-transform', 'border-top-width', 'border-radius', 'image-rendering', 'user-select', 'touch-action', 'position'];
  const sel = ['html', 'body', 'h1', 'h2', 'p', 'a', '#hostBtn', '#hostInput', 'li', 'ul', '#hostCanvas'];
  const out = {};
  for (const s of sel) { const el = document.querySelector(s); const cs = getComputedStyle(el); out[s] = Object.fromEntries(props.map(p => [p, cs.getPropertyValue(p)])); }
  const attrs = el => Object.fromEntries([...el.attributes].map(a => [a.name, a.value]));
  return { styles: out, html: attrs(document.documentElement), body: attrs(document.body), headStyles: document.head.querySelectorAll('style,link').length,
    bodyChildren: [...document.body.children].map(e => e.tagName + (e.id ? '#' + e.id : '')), scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
}"""

SCOPE_JS = """() => {
  const bad = [], seen = { rules: 0, fontFaces: 0 };
  const walk = rules => { for (const r of rules) {
    if (r.type === CSSRule.FONT_FACE_RULE) { seen.fontFaces++; continue; }
    if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
    if (r.selectorText) { seen.rules++; for (const part of r.selectorText.split(',')) { if (!part.trim().startsWith('.start-run')) bad.push(r.selectorText); } }
    else bad.push('unexpected rule: ' + r.cssText.slice(0, 80)); } };
  for (const s of document.querySelectorAll('#mount style')) walk(s.sheet.cssRules);
  return { bad: [...new Set(bad)], seen };
}"""


def diff_probe(a, b):
    d = []
    for k in ('html', 'body', 'headStyles', 'scrollW'):
        if a[k] != b[k]:
            d.append({k: [a[k], b[k]]})
    for s, props in a['styles'].items():
        for p, v in props.items():
            if b['styles'][s][p] != v:
                d.append({f'{s} {p}': [v, b['styles'][s][p]]})
    return d


class Smoke:
    def __init__(self, pg, rep):
        self.pg, self.rep = pg, rep

    def check(self, name, ok, info=None):
        self.rep['checks'].append({'name': name, 'ok': bool(ok), 'info': info})
        if not ok:
            print('  FAIL', name, json.dumps(info)[:300] if info is not None else '')

    def ev(self, js, arg=None):
        return self.pg.evaluate(js, arg) if arg is not None else self.pg.evaluate(js)

    def mount(self, opts_js):
        self.ev(f"""async () => {{ const m = document.getElementById('mount'); m.style.display = 'block';
          window.__log = window.__log || []; const o = {opts_js};
          o.onResult = r => __log.push(['result', r]); o.onExit = (why, d) => __log.push(['exit', why, d]);
          window.__h = window.__createStartRun(m, o); }}""")
        self.ev(DRIVER_JS)


def run_one(br, browser, embed_code, vp, rep):
    ctx = br.new_context(viewport={'width': vp[0], 'height': vp[1]})
    pg = ctx.new_page()
    errors, fonts = [], []
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' else None)

    def handler(route):
        url = route.request.url
        path = url.split('qa.test', 1)[1].split('?')[0]
        if path in ('/', '/index.html'):
            return route.fulfill(status=200, content_type='text/html', body=HOST)
        if path == '/embed.mjs':
            return route.fulfill(status=200, content_type='text/javascript', body=embed_code)
        if path.startswith('/fonts/'):
            f = FONTS_DIR / path.rsplit('/', 1)[1]
            fonts.append([path, f.exists()])
            if f.exists():
                return route.fulfill(status=200, content_type='font/woff2', body=f.read_bytes())
        return route.fulfill(status=404, body='not found')
    pg.route('http://qa.test/**', handler)
    pg.route('https://**', lambda r: r.abort())
    pg.goto('http://qa.test/')
    pg.add_script_tag(type='module', content="import { createStartRun } from '/embed.mjs'; window.__createStartRun = createStartRun;")
    pg.wait_for_function('typeof window.__createStartRun === "function"')
    pg.evaluate("() => { window.__pageKeys = []; document.addEventListener('keydown', e => __pageKeys.push(e.key)); }")
    r = {'browser': browser, 'viewport': f'{vp[0]}x{vp[1]}', 'checks': []}
    S = Smoke(pg, r)
    before = S.ev(PROBE_JS)
    S.check('no __K4 before mount', S.ev('() => !window.__K4'))
    S.mount("{ applyUrl: 'https://apply.example.test/form', applicationsOpen: true, batchNote: 'QA batch note.' }")
    pg.wait_for_timeout(600)
    after = S.ev(PROBE_JS)
    # the overlay itself is the site's job; here the mount is shown, so only compare host elements and html/body
    leaks = diff_probe(before, after)
    S.check('host page styles, html and body untouched after mount', not leaks, leaks)
    sc = S.ev(SCOPE_JS)
    S.check('every game CSS rule is scoped to .start-run', not sc['bad'], sc)
    S.check('mount has .start-run and the #player markup', S.ev("() => document.getElementById('mount').classList.contains('start-run') && !!document.querySelector('#mount #player')"))
    S.check('window.__K4 test hook present', S.ev('() => !!window.__K4'))
    S.check('sign title is an h2 (host owns the h1)', S.ev("() => document.querySelectorAll('h1').length === 1 && !!document.querySelector('#mount h2.q-title')"))
    S.check('handle has pause/resume/restart/destroy/fit', S.ev("() => ['pause','resume','restart','destroy','fit'].every(k => typeof __h[k] === 'function')"))
    S.check('no standalone apply link on the start screen', S.ev("() => !document.querySelector('#mount #options a')"),
            S.ev("() => document.querySelector('#mount #options').innerText"))
    port = S.ev("() => ({ mount: document.getElementById('mount').classList.contains('port'), html: document.documentElement.classList.contains('port'), body: document.body.classList.contains('port') })")
    S.check('portrait class only on the mount', not port['html'] and not port['body'] and port['mount'] == (vp[0] < vp[1] * 1.15), port)
    S.check('game fits the viewport (no horizontal overflow)', S.ev('() => document.documentElement.scrollWidth <= innerWidth'))
    pg.wait_for_timeout(300)
    r['fontRequests'] = fonts
    fonts_ok = S.ev("""async () => { await document.fonts.ready; return document.fonts.check('12px "Press Start 2P"'); }""")
    S.check('Press Start 2P loaded from /fonts/', fonts_ok and any(ok for _, ok in fonts), fonts)

    # ---- real loop: pause / resume ----
    pg.keyboard.press('1')
    pg.wait_for_timeout(100)
    S.check('key 1 starts the run', S.ev('() => __K4.G.phase') == 'fork')
    t0 = S.ev('() => __K4.DIR.t')
    pg.wait_for_timeout(500)
    t1 = S.ev('() => __K4.DIR.t')
    S.check('loop advances while running', t1 > t0 + 0.2, [t0, t1])
    S.ev('() => __h.pause()')
    S.check('paused flag', S.ev('() => __h.paused') is True)
    t2 = S.ev('() => __K4.DIR.t')
    pg.wait_for_timeout(500)
    t3 = S.ev('() => __K4.DIR.t')
    S.check('loop halted while paused', t3 == t2, [t2, t3])
    S.ev('() => __h.resume()')
    pg.wait_for_timeout(500)
    t4 = S.ev('() => __K4.DIR.t')
    S.check('loop resumes', t4 > t3 + 0.2 and S.ev('() => __h.paused') is False, [t3, t4])

    # ---- deterministic keyboard at a crossroad ----
    S.ev('() => { __K4.TEST.manual = true; }')
    st = qa(pg, 'until', 'stop', 60 * 60, None)
    S.check('reaches crossroad 1 stop line', st['ok'], st['state'])
    S.ev('() => __h.pause()')
    pg.keyboard.press('2')
    S.check('keys ignored while paused', S.ev('() => __K4.UI.pick') is None)
    S.ev('() => { __h.resume(); __K4.TEST.manual = true; }')
    pg.keyboard.press('3')
    S.check('key 3 picks exit 3', S.ev('() => __K4.UI.pick') == 2)
    pg.keyboard.press('ArrowLeft')
    S.check('ArrowLeft steers one exit left', S.ev('() => __K4.UI.pick') == 1)
    pg.keyboard.press('ArrowRight')
    S.check('ArrowRight steers one exit right', S.ev('() => __K4.UI.pick') == 2)
    pg.focus('#hostInput')
    pg.keyboard.press('1')
    S.check('keys ignored while typing in a host input', S.ev('() => __K4.UI.pick') == 2)
    S.ev('() => document.activeElement.blur()')
    S.ev("() => { document.getElementById('mount').style.display = 'none'; }")
    pg.keyboard.press('1')
    S.check('keys ignored while the mount is hidden', S.ev('() => __K4.UI.pick') == 2)
    S.ev("() => { document.getElementById('mount').style.display = 'block'; }")
    # finish the remaining crossroads through the director with the keyboard
    for _ in range(12):
        r2 = qa(pg, 'until', 'stopOrFinale', 60 * 120, None)
        if r2['state']['kind'] == 'finale' or not r2['ok']:
            break
        pg.keyboard.press('1')
    S.check('reaches the finale', S.ev('() => __K4.G.phase') == 'finale')
    S.check('result not yet revealed on Unter den Linden', S.ev('() => __K4.G.revealed') is False)
    pg.keyboard.press('Enter')
    S.check('Enter reveals the result (skip to the result)', S.ev('() => __K4.G.revealed') is True)
    log = S.ev('() => __log')
    S.check('onResult called once with gate and co-driver', len([x for x in log if x[0] == 'result']) == 1 and log[0][1].get('gate'), log)
    S.check('Apply link uses options.applyUrl', S.ev("() => { const a = document.querySelector('#mount [data-act=\"apply\"]'); return a && a.href; }") == 'https://apply.example.test/form')
    S.ev("() => document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#mount a')) e.preventDefault(); }, true)")
    S.ev("() => document.querySelector('#mount [data-act=\"apply\"]').click()")
    S.check('onExit("apply") on the Apply link', any(x[0] == 'exit' and x[1] == 'apply' for x in S.ev('() => __log')), S.ev('() => __log'))
    pg.click('#mount [data-act="detail"]')
    S.check('detail sheet opens', S.ev("() => !document.querySelector('#mount #sheet').hidden"))
    S.check('batch note from options in the sheet', 'QA batch note.' in S.ev("() => document.querySelector('#mount #sheet').innerText"))
    S.ev('() => { __pageKeys.length = 0; }')
    pg.keyboard.press('Escape')
    S.check('Esc closes the sheet first', S.ev("() => document.querySelector('#mount #sheet').hidden"))
    S.check('that Esc does not reach the host page', 'Escape' not in S.ev('() => __pageKeys'), S.ev('() => __pageKeys'))
    pg.keyboard.press('Escape')
    S.check('Esc without the sheet reaches the host page (site closes the overlay)', 'Escape' in S.ev('() => __pageKeys'))
    S.check('focus returns to the detail button after the sheet', S.ev("() => document.activeElement && document.activeElement.dataset.act") == 'detail')
    pg.screenshot(path=str(rep['shots'] / f'{browser}_{vp[0]}x{vp[1]}_result.png'))

    # ---- restart ----
    S.ev('() => __h.restart()')
    S.check('restart returns to the title', S.ev('() => __K4.G.phase') == 'start' and S.ev("() => document.querySelector('#mount #sheet').hidden"))
    pg.keyboard.press('Enter')
    S.check('Enter starts the run from the title', S.ev('() => __K4.G.phase') == 'fork')
    mid = S.ev(PROBE_JS)
    leaks2 = diff_probe(before, mid)
    S.check('host page still untouched after a full run', not leaks2, leaks2)

    # ---- destroy ----
    S.ev('() => __h.destroy()')
    gone = S.ev("() => ({ children: document.getElementById('mount').children.length, cls: document.getElementById('mount').className, k4: !!window.__K4 })")
    S.check('destroy empties the mount, removes classes and __K4', gone == {'children': 0, 'cls': '', 'k4': False}, gone)
    n_err = len(errors)
    for k in ['1', '2', 'Enter', 'ArrowLeft', 'Escape']:
        pg.keyboard.press(k)
    pg.set_viewport_size({'width': vp[0] + 1, 'height': vp[1]})
    pg.wait_for_timeout(300)
    pg.set_viewport_size({'width': vp[0], 'height': vp[1]})
    S.check('no errors from keys / resize after destroy', len(errors) == n_err, errors[n_err:])
    S.ev('() => { __h.pause(); __h.resume(); __h.restart(); __h.fit(); __h.destroy(); }')
    S.check('handle calls after destroy are no-ops', len(errors) == n_err, errors[n_err:])
    S.ev("() => { document.getElementById('mount').style.display = 'none'; }")
    gone2 = S.ev(PROBE_JS)
    leaks3 = diff_probe(before, gone2)
    S.check('host page identical to before mount after destroy', not leaks3, leaks3)

    # ---- remount with other options ----
    S.ev('() => { __log.length = 0; }')
    S.mount("{ applicationsOpen: false, resultCta: { label: 'Get the newsletter', href: '/newsletter' }, batchNote: '' }")
    pg.wait_for_timeout(300)
    S.check('remount works', S.ev('() => !!window.__K4 && __K4.G.phase === "start"'))
    res = qa(pg, 'driveRun', 11, 'cycle', 'stop', None)
    S.ev('() => __K4.paint()')
    S.check('remounted game drives seed 11 to the Tor', res['finished'] and res['gate'] == 'EV' and res['co'] == 'PE', [res['gate'], res['co'], res['finished']])
    opts = S.ev("() => [...document.querySelectorAll('#mount #options a, #mount #options button')].map(b => (b.dataset.act || '') + ':' + b.textContent.trim())")
    S.check('applications closed: no Apply link, resultCta shown', not any(o.startswith('apply:') for o in opts) and any(o.startswith('cta:Get the newsletter') for o in opts), opts)
    S.ev("() => document.querySelector('#mount [data-act=\"cta\"]').click()")
    S.check('onExit("cta")', any(x[0] == 'exit' and x[1] == 'cta' for x in S.ev('() => __log')), S.ev('() => __log'))
    pg.click('#mount [data-act="detail"]')
    sheet = S.ev("() => document.querySelector('#mount #sheet').innerText")
    S.check('empty batchNote: no outdated batch sentence', 'Batch #11' not in sheet)
    S.ev('() => __h.destroy()')
    r['errors'] = errors
    S.check('no console errors or page errors', not errors, errors)
    ctx.close()
    return r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('embed')
    ap.add_argument('--browsers', default='chromium,webkit')
    ap.add_argument('--vps', default='1280x800,844x390,390x844')
    ap.add_argument('--out', default=None)
    ap.add_argument('--shots', default=None, help='dir for result screenshots (default: next to --out or cwd)')
    a = ap.parse_args()
    code = pathlib.Path(a.embed).read_text()
    shots = pathlib.Path(a.shots or (pathlib.Path(a.out).parent if a.out else '.'))
    shots.mkdir(parents=True, exist_ok=True)
    rep = {'embed': str(pathlib.Path(a.embed).resolve()), 'runs': [], 'shots': shots}
    with sync_playwright() as p:
        for b in a.browsers.split(','):
            br = launch(p, b)
            for v in a.vps.split(','):
                print(b, v)
                rep['runs'].append(run_one(br, b, code, parse_vp(v), rep))
            br.close()
    rep['shots'] = str(shots)
    tot = sum(len(r['checks']) for r in rep['runs'])
    bad = [(r['browser'], r['viewport'], c['name']) for r in rep['runs'] for c in r['checks'] if not c['ok']]
    rep['summary'] = {'checks': tot, 'failed': len(bad), 'failures': bad}
    print(json.dumps(rep['summary'], indent=1))
    if a.out:
        write_json(a.out, rep)


if __name__ == '__main__':
    main()
