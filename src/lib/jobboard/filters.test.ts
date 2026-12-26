import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JobFilter } from '../../components/jobboard/JobFilter';

function locationFilter(value: string) {
	return renderToStaticMarkup(createElement(JobFilter, {
		name: 'location', label: 'Location', placeholder: 'Anywhere',
		options: [['Berlin', 'Berlin']], value, disabled: true, onChange() {},
	}));
}

test('a stale Jobs link shows its unavailable filter without selecting Anywhere', () => {
	const html = locationFilter('Potsdam');
	assert.match(html, /<option value="">Anywhere<\/option>/);
	assert.match(html, /<option [^>]*disabled=""[^>]*selected=""[^>]*>Unavailable<\/option>/);
});

test('the Jobs page renders the selected native option before hydration', () => {
	for (const [value, label] of [['', 'Anywhere'], ['Berlin', 'Berlin']]) {
		const html = locationFilter(value);
		assert.ok(html.includes(`selected="">${label}</option>`));
		assert.doesNotMatch(html, /Unavailable/);
	}
});
