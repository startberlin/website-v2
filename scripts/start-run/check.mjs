// Static checks for the START Run builds; plain Node, no dependencies.
//
//   node scripts/start-run/check.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildEmbed, buildStandalone, GAME_ROOT } from './bundle.mjs';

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
