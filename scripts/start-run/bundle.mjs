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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const args = process.argv.slice(2);
	const out = args[args.indexOf('-o') + 1];
	if (!args.includes('-o') || !out) {
		console.error('usage: node scripts/start-run/bundle.mjs [--team] [--offline] -o <file>');
		process.exit(2);
	}
	mkdirSync(dirname(resolve(out)), { recursive: true });
	writeFileSync(out, buildStandalone({ team: args.includes('--team'), offline: args.includes('--offline') }));
	console.log(`wrote ${out}`);
}
