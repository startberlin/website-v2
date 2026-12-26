import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const tokenPath = 'src/styles/tokens.css';
const selectComponents = new Set(['src/components/NativeSelect.astro', 'src/components/jobboard/NativeSelect.tsx']);
const violations = [];
const definitions = new Set();
const references = [];
let checked = 0;
const spacingProperty = /^(?:(?:margin|padding)(?:-[a-z-]+)?|(?:row-|column-)?gap)$/;
const literalLength = /(?:^|[\s(,+*/-])(?:\d*\.)?\d+(?:px|r?em|ch|[dls]?v[wh])\b/i;
const tokenValue = /^var\(--[\w-]+\)$/;

async function sourceFiles(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const groups = await Promise.all(entries.map(async (entry) => {
		const file = path.join(directory, entry.name);
		if (entry.isDirectory()) return sourceFiles(file);
		return /\.(astro|css|tsx)$/.test(file) ? [file] : [];
	}));
	return groups.flat();
}

function location(file, source, offset) {
	return `${path.relative(root, file)}:${source.slice(0, offset).split('\n').length}`;
}

for (const file of await sourceFiles(path.join(root, 'src'))) {
	const source = await readFile(file, 'utf8');
	const relative = path.relative(root, file).replaceAll(path.sep, '/');
	if (selectComponents.has(relative)) {
		for (const part of ['control-with-icon--end', 'ui-control', 'chevron-down', '<select']) {
			if (!source.includes(part)) violations.push(`${relative} - missing ${part} in the shared native select`);
		}
	} else if (!file.endsWith('.css')) {
		for (const match of source.matchAll(/<select(?=[\s/>])/g)) {
			violations.push(`${location(file, source, match.index)} - use NativeSelect for consistent spacing and a native picker`);
		}
	}
	// Include custom properties passed in Astro's inline style attributes.
	for (const match of source.matchAll(/(--[\w-]+)\s*:/g)) definitions.add(match[1]);
	const regions = file.endsWith('.css')
		? [{ css: source, offset: 0 }]
		: [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)]
			.map((match) => ({ css: match[1], offset: match.index + match[0].indexOf('>') + 1 }));
	for (const { css, offset } of regions) {
		checked++;
		// Preserve comment length so reported line numbers remain correct.
		const clean = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
		for (const match of clean.matchAll(/@property\s+(--[\w-]+)\s*\{/g)) definitions.add(match[1]);
		for (const match of clean.matchAll(/var\(\s*(--[\w-]+)/g)) {
			references.push({ token: match[1], at: location(file, source, offset + match.index) });
		}
		if (relative === tokenPath) continue;
		if (relative !== 'src/styles/primitives.css') {
			for (const match of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
				if (/\.(?:ui-control|control-with-icon(?:--end)?)\b/.test(match[1]) &&
					/(?:^|;)\s*(?:(?:padding|inset)(?:-[\w-]+)?|top|right|bottom|left|(?:-webkit-)?appearance)\s*:/i.test(match[2])) {
					violations.push(`${location(file, source, offset + match.index)} - define control padding, icon position and appearance in primitives.css`);
				}
			}
		}
		for (const match of clean.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=;|})/g)) {
			const [, property, rawValue] = match;
			const value = rawValue.trim();
			const at = location(file, source, offset + match.index);
			if (/#[\da-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(value)) {
				violations.push(`${at} - raw colour in ${property}; use a semantic token from ${tokenPath}`);
			}
			if ((['font-size', 'font-family', 'font-weight'].includes(property) || /^border(?:-[a-z]+)*-radius$/.test(property))
				&& !tokenValue.test(value) && value !== 'inherit' && value !== '0') {
				violations.push(`${at} - ${property}: ${value}; use a documented token`);
			}
			if (spacingProperty.test(property) && literalLength.test(value)) {
				violations.push(`${at} - ${property}: ${value}; use the spacing scale or a documented layout token`);
			}
			if (['box-shadow', 'text-shadow'].includes(property) && !tokenValue.test(value) && value !== 'none') {
				violations.push(`${at} - ${property}: ${value}; use a documented shadow or ring token`);
			}
			if (property === 'transition' && /\ball\b/.test(value)) {
				violations.push(`${at} - transition: all; list the properties that change`);
			}
		}
	}
}

for (const { token, at } of references) {
	if (!definitions.has(token)) violations.push(`${at} - undefined CSS token ${token}`);
}

if (violations.length) {
	console.error(violations.join('\n'));
	process.exitCode = 1;
} else {
	console.log(`Design check passed: ${checked} stylesheets/blocks, ${definitions.size} defined custom properties.`);
}
