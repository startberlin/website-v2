// Static checks for the START Run builds; plain Node, no dependencies.
//
//   node scripts/start-run/check.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildEmbed, buildStandalone, gameModules, GAME_ROOT } from './bundle.mjs';
import { analyse, loadScenarios } from './scenarios.mjs';

const REPO = resolve(GAME_ROOT, '../..');
const checks = [];
const check = (name, fn) => checks.push([name, fn]);

check('embed module exports createStartRun', () => {
	const mod = buildEmbed();
	assert.match(mod, /^export function createStartRun\(root, options = \{\}\) \{$/m);
	// parse (without running) the module body as a function to catch syntax errors
	assert.doesNotThrow(() => new Function(mod.replace(/^export function/m, 'function')));
});

check('embed module has no hard-coded application URL', () => {
	assert.ok(!buildEmbed().includes('apply.start-berlin.com'));
});

check('embed module leaves out the tuning UI and the h1', () => {
	const mod = buildEmbed();
	assert.ok(!mod.includes('id=\\"tuneBtn\\"') && !mod.includes('id=\\"tunePanel\\"'));
	assert.ok(!mod.includes('<h1'));
});

check('embed start screen: the picture is a named start button', () => {
	const mod = buildEmbed();
	assert.ok(mod.includes('id=\\"screenStart\\"') && mod.includes('aria-label=\\"Start START Run\\"'));
	assert.ok(mod.includes(".start-run .play.intro .pad { display: none; }"));
});

check('embed CSS scopes the rules inside @container blocks', () => {
	const mod = buildEmbed();
	assert.ok(mod.includes('@container'));
	assert.ok(!mod.includes('.start-run @container'));
	assert.ok(mod.includes('.start-run .q-skip-note { display: block; }'));
});

check('embed fonts are self-hosted and present', () => {
	const mod = buildEmbed();
	assert.ok(!mod.includes('fonts.googleapis.com'));
	for (const sub of ['latin', 'latin-ext']) {
		const file = `press-start-2p-${sub}-400-normal.woff2`;
		assert.ok(mod.includes(`url(\\"/fonts/${file}\\")`), `${file} referenced`);
		assert.ok(existsSync(join(REPO, 'public', 'fonts', file)), `public/fonts/${file} exists`);
	}
});

check('standalone builds still build', () => {
	for (const opts of [{}, { offline: true }, { team: true }]) {
		const html = buildStandalone(opts);
		assert.ok(html.includes("typeof START_RUN_EMBED !== 'undefined'"));
		assert.ok(html.includes('https://apply.start-berlin.com'));
	}
	assert.ok(!buildStandalone({ offline: true }).includes('fonts.googleapis.com'));
});

const COPYRIGHT = 'START Berlin e.V., © Leander Neubronner';
/** The credits sheet as the game renders it: CREDITS (08), esc (19) and the credits module (23c), run without a page. */
function creditsSheetHtml() {
	const code = Object.fromEntries(gameModules().map((m) => [m.name, m.code]));
	const esc = code['19_ui_render.js'].match(/^function esc\(s\) \{.*\}$/m);
	assert.ok(esc && code['23c_credits.js'], 'esc() and 23c_credits.js found');
	return new Function('$', 'PUI', 'G', `${code['08_ref_sprites_data.js']}\n${esc[0]}\n${code['23c_credits.js']}\nreturn creditsHTML();`)(() => null, {}, null);
}
const visibleText = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

check('result screen carries the copyright note and the Credits button', () => {
	const mod = buildEmbed();
	const note = (html) => { const m = html.match(/<p class="credit-note" id="creditNote" hidden>(.*?)<\/p>/); return m && m[1].replace(/<[^>]*>/g, ''); };
	assert.equal(note(JSON.parse(mod.match(/const MARKUP = (".*");/)[1])), COPYRIGHT, 'copyright note in the embed markup');
	assert.ok(mod.includes('id=\\"creditsBtn\\"'));
	for (const opts of [{}, { offline: true }]) assert.equal(note(buildStandalone(opts)), COPYRIGHT, 'standalone note');
});

check('credits sheet: copyright, font, image sources and no BVG in its text', () => {
	const html = creditsSheetHtml();
	const text = visibleText(html);
	assert.ok(text.includes(COPYRIGHT), 'copyright line');
	assert.ok(text.includes('Press Start 2P') && text.includes('SIL Open Font License'), 'font credit');
	assert.ok((html.match(/<li>/g) || []).length > 300, 'image list');
	assert.ok(!/bvg/i.test(text), 'BVG in the visible credits text');
	// the static text of the credits module (its strings and markup, without the name filter itself)
	const module = gameModules().find((m) => m.name === '23c_credits.js').code;
	const strings = module.match(/`[^`]*`|'[^']*'/g) || [];
	assert.ok(!strings.some((s) => /bvg/i.test(s)), 'BVG in a string of 23c_credits.js');
	assert.ok(!/bvg/i.test(visibleText(buildEmbed().match(/const MARKUP = (".*");/)[1])), 'BVG in the embed markup');
});

check('crossroads keep the text limits', () => {
	const S = loadScenarios();
	const words = (s) => s.split(/\s+/).filter(Boolean).length;
	for (const f of S.FORKS) {
		assert.ok(f.sign.length <= 13, `${f.id}: sign "${f.sign}" longer than 13 characters`);
		assert.ok(f.title && f.text, `${f.id}: title and question`);
		const n = words(f.text) + f.answers.reduce((t, a) => t + words(a.t), 0);
		assert.ok(n <= 70, `${f.id}: question and answers have ${n} words (max 70)`);
		for (const a of f.answers) {
			assert.ok(a.lab.length <= 8, `${f.id}: label "${a.lab}" longer than 8 characters`);
			assert.ok(a.f && a.t, `${f.id}/${a.lab}: answer text and facet`);
			assert.equal(Object.values(a.w).filter((v) => v >= 2).length, 1, `${f.id}/${a.lab}: exactly one +2 department`);
			for (const [k, v] of Object.entries(a.w)) if (v === 1) assert.ok(a.p && a.p[k], `${f.id}/${a.lab}: facet phrase for the +1 department ${k}`);
		}
	}
	for (const id of S.IDS) assert.ok(S.DUEL[id] && S.DUEL[id].lab.length <= 8 && S.DUEL[id].f, `tiebreak answer for ${id}`);
});

check('crossroad weights are balanced and every result pair is reachable', () => {
	const S = loadScenarios();
	assert.equal(S.COMPACT.length, 5);
	assert.equal(S.FULL.length, 8);
	for (const list of [S.COMPACT, S.FULL]) {
		assert.ok(S.balanceOf(list).ok, `weights balanced for ${list.join(',')}`);
		const r = analyse(S, list);
		assert.equal(r.pairsReached, 20, `${r.pairsReached} of 20 gate and co-driver pairs reachable`);
		for (const id of S.IDS) assert.ok(Math.abs(r.rank1Share[id] - 0.2) < 0.025, `rank-1 share of ${id}: ${r.rank1Share[id]}`);
	}
});

let failed = 0;
for (const [name, fn] of checks) {
	try {
		fn();
		console.log(`ok   ${name}`);
	} catch (error) {
		failed++;
		console.log(`FAIL ${name}\n     ${error.message}`);
	}
}
process.exitCode = failed ? 1 : 0;
