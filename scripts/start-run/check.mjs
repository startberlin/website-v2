// Static checks for the START Run builds; plain Node, no dependencies.
//
//   node scripts/start-run/check.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

check('the question sign has no kicker or reason line and the result sheet no placeholder', () => {
	const mod = buildEmbed();
	for (const gone of ['qKick', 'q-kick', 'qSkipNote', 'q-skip-note', 'YOUR STUDENT ENTREPRENEUR JOURNEY']) assert.ok(!mod.includes(gone), `${gone} left in the embed`);
	assert.ok(!gameModules().some((m) => m.code.includes('FIND YOUR START PERSONALITY')), 'title screen subtitle');
	const player = gameModules().find((m) => m.name === '23_player.js').code;
	assert.ok(!player.includes('class="placeholder"'), 'placeholder paragraph in the player result sheet');
});

check('embed CSS scopes the rules inside @container blocks', () => {
	const mod = buildEmbed();
	assert.ok(mod.includes('@container'));
	assert.ok(!mod.includes('.start-run @container'));
	assert.ok(mod.includes('@container (max-width: 520px) { .start-run .tasks { grid-template-columns: minmax(0, 1fr); } }'));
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

check('result screen carries the Credits button and no copyright note on the picture', () => {
	const mod = buildEmbed();
	assert.ok(mod.includes('id=\\"creditsBtn\\"'));
	for (const html of [JSON.parse(mod.match(/const MARKUP = (".*");/)[1]), buildStandalone(), buildStandalone({ offline: true })]) {
		assert.ok(!html.includes('creditNote') && !html.includes('© Leander Neubronner</span>'), 'copyright note on the picture');
	}
});

// Image titles may name BVG; the credits must never present BVG as the owner of the seat pattern.
const BVG_OWNS_PATTERN = /bvg[^.]{0,60}(pattern|design)|(pattern|design)[^.]{0,60}bvg/i;
check('credits sheet: copyright, font, image sources, no BVG pattern ownership claim', () => {
	const html = creditsSheetHtml();
	const text = visibleText(html);
	assert.ok(text.trim().endsWith(COPYRIGHT), 'copyright line closes the sheet');
	assert.ok(text.includes('Press Start 2P') && text.includes('SIL Open Font License'), 'font credit');
	assert.ok((html.match(/<li>/g) || []).length > 300, 'image list');
	assert.ok(!BVG_OWNS_PATTERN.test(text), 'credits present BVG as owner of the pattern');
	for (const name of ['23c_credits.js', '20_godmode.js']) {
		const code = gameModules().find((m) => m.name === name).code;
		const strings = code.match(/`[^`]*`|'[^']*'/g) || [];
		assert.ok(!strings.some((s) => BVG_OWNS_PATTERN.test(s)), `BVG pattern ownership claim in ${name}`);
	}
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

check('result sheet has two own and two shared tasks for every result', () => {
	const read = (f) => readFileSync(join(GAME_ROOT, 'src', 'js', f), 'utf8');
	const { IDS, TASKS, taskCards } = new Function(`${read('01_departments.js')}\n${read('01b_tasks.js')}\nreturn { IDS, TASKS, taskCards };`)();
	const words = (s) => s.split(/\s+/).filter(Boolean).length;
	const card = (where, t) => {
		assert.ok(typeof t === 'string' && t.trim(), `${where}: empty task`);
		assert.ok(!t.includes('['), `${where}: placeholder "${t}"`);
		assert.ok(words(t) <= 16, `${where}: ${words(t)} words (max 16)`);
	};
	const pairs = new Set();
	for (const a of IDS) {
		assert.equal(TASKS.own[a]?.length, 2, `${a}: two own tasks`);
		TASKS.own[a].forEach((t, i) => card(`own ${a} ${i + 1}`, t));
		for (const b of IDS) {
			if (a === b) continue;
			const key = `${a}>${b}`; pairs.add(key);
			assert.equal(TASKS.pair[key]?.length, 2, `${key}: two shared tasks`);
			TASKS.pair[key].forEach((t, i) => card(`shared ${key} ${i + 1}`, t));
			assert.equal(taskCards(a, b).length, 4, `${key}: four cards`);
		}
	}
	assert.equal(Object.keys(TASKS.own).length, IDS.length, 'no own tasks for unknown departments');
	assert.deepEqual(Object.keys(TASKS.pair).sort(), [...pairs].sort(), 'no shared tasks for unknown pairs');
	for (const f of ['19_ui_render.js', '23_player.js']) assert.ok(!/Standard task|Interface task/.test(read(f)), `${f}: no task placeholders`);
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
