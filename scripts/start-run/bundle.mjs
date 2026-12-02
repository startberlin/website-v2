// Builds START Run from games/start-run/src, the Node counterpart of
// games/start-run/tools/build.py. buildStandalone() reproduces that script's
// output byte for byte; the website uses buildEmbed() (added separately).
//
//   node scripts/start-run/bundle.mjs [--team] [--offline] -o <file>
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const GAME_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../games/start-run');
const SRC = join(GAME_ROOT, 'src');
const FONT_LINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">';
const FONT_SUBSETS = [
	['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,'
		+ 'U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
	['latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,'
		+ 'U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
];

const read = (name) => readFileSync(join(SRC, name), 'utf8');

/** The game modules in build order (file-name order, as in build.py). */
export function gameModules({ team = false } = {}) {
	return readdirSync(join(SRC, 'js'))
		.filter((name) => name.endsWith('.js') && !(team && name === '23_player.js'))
		.sort()
		.map((name) => ({ name, code: readFileSync(join(SRC, 'js', name), 'utf8') }));
}

/** Same output as `python3 tools/build.py [--team] [--offline]`. */
export function buildStandalone({ team = false, offline = false } = {}) {
	let head = read(team ? 'head_team.html' : 'head_player.html');
	if (offline) {
		const faces = FONT_SUBSETS.map(([sub, range]) => {
			const b64 = readFileSync(join(GAME_ROOT, 'fonts', `press-start-2p-${sub}-400-normal.woff2`)).toString('base64');
			return '@font-face{font-family:"Press Start 2P";font-style:normal;font-weight:400;font-display:swap;'
				+ `src:url(data:font/woff2;base64,${b64}) format("woff2");unicode-range:${range}}`;
		});
		if (!head.includes(FONT_LINK)) throw new Error('font link not found in head');
		head = head.replace(FONT_LINK, `<style>${faces.join('')}</style>`);
	}
	const js = gameModules({ team }).map((m) => m.code).join('');
	return `${read('shell_top.html')}${head}<script>\n(function () {\n'use strict';\n${js}})();\n</script>\n${read('shell_bottom.html')}`;
}

// ---------------------------------------------------------------------------
// Embed build: an ES module for the website. The game's own page CSS is scoped
// to the mount element (.start-run) so it cannot style the surrounding page.

const PAGE_SELECTORS = new Map([
	[':root', '.start-run'],
	['html, body', '.start-run'],
	['html', '.start-run'],
	['body', '.start-run'],
	['html.port', 'html.port .start-run'],
	['body.port', 'html.port .start-run'],
	['*', '.start-run, .start-run *'],
]);

function scopeSelectors(selectors) {
	const whole = selectors.trim();
	if (PAGE_SELECTORS.has(whole)) return PAGE_SELECTORS.get(whole);
	return whole.split(',').map((part) => {
		const sel = part.trim();
		return PAGE_SELECTORS.get(sel) ?? `.start-run ${sel}`;
	}).join(', ');
}

/** Prefixes every rule with .start-run; recurses into @media blocks. */
export function scopeCss(css) {
	let out = '';
	let i = 0;
	while (i < css.length) {
		const open = css.indexOf('{', i);
		if (open === -1) { out += css.slice(i); break; }
		const prelude = css.slice(i, open);
		let depth = 1;
		let j = open + 1;
		for (; j < css.length && depth > 0; j++) {
			if (css[j] === '{') depth++;
			else if (css[j] === '}') depth--;
		}
		const body = css.slice(open + 1, j - 1);
		const lead = prelude.match(/^\s*/)[0];
		const head = prelude.trim().replace(/^\/\*[\s\S]*?\*\/\s*/g, '');
		const comment = prelude.trim().slice(0, prelude.trim().length - head.length);
		if (head.startsWith('@media')) out += `${lead}${comment}${head} {${scopeCss(body)}}`;
		else out += `${lead}${comment}${scopeSelectors(head)} {${body}}`;
		i = j;
	}
	return out;
}

/** CSS and markup of the player page, taken from head_player.html. */
export function playerParts() {
	const head = read('head_player.html');
	const css = head.match(/<style>([\s\S]*?)<\/style>/)[1];
	const markupStart = head.indexOf('<div class="play land" id="player">');
	if (markupStart === -1) throw new Error('#player markup not found in head_player.html');
	return { css: scopeCss(css), markup: head.slice(markupStart).trim() };
}

/**
 * ES module exporting createStartRun(root, options). The game code runs inside
 * that call, after its markup is in the page. Inside the game, START_RUN_EMBED
 * holds { root, options }; the game may define START_RUN_API to return
 * (stop/destroy hooks). The standalone builds never define either name.
 */
export function buildEmbed() {
	const { css, markup } = playerParts();
	const js = gameModules().map((m) => m.code).join('');
	return `// Generated by scripts/start-run/bundle.mjs from games/start-run/src. Do not edit.
const CSS = ${JSON.stringify(css)};
const MARKUP = ${JSON.stringify(markup)};
export function createStartRun(root, options = {}) {
	root.classList.add('start-run');
	const style = document.createElement('style');
	style.textContent = CSS;
	root.append(style);
	root.insertAdjacentHTML('beforeend', MARKUP);
	const START_RUN_EMBED = { root, options };
	return (function () {
'use strict';
${js}
return typeof START_RUN_API === 'undefined' ? {} : START_RUN_API;
})();
}
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const args = process.argv.slice(2);
	const out = args[args.indexOf('-o') + 1];
	if (!args.includes('-o') || !out) {
		console.error('usage: node scripts/start-run/bundle.mjs [--embed | --team] [--offline] -o <file>');
		process.exit(2);
	}
	mkdirSync(dirname(resolve(out)), { recursive: true });
	writeFileSync(out, args.includes('--embed')
		? buildEmbed()
		: buildStandalone({ team: args.includes('--team'), offline: args.includes('--offline') }));
	console.log(`wrote ${out}`);
}
