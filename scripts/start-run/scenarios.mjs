// The crossroad data and the scoring rules of START Run, loaded from the game source in plain Node, plus an exhaustive
// balance analysis over every answer combination. Used by check.mjs and qa/balance.mjs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_ROOT } from './bundle.mjs';

const CORE = ['01_departments.js', '02_forks_questions.js', '04_engine_helpers_scoring.js'];

export function loadScenarios() {
	const src = CORE.map((f) => readFileSync(join(GAME_ROOT, 'src', 'js', f), 'utf8')).join('\n');
	const names = 'DEPTS, IDS, FORKS, FORK, COMPACT, FULL, DUEL, DUEL_SIGN, balanceOf, ranking, tieInfo, applyW, strongOf, zeroScores';
	return new Function(`${src}\nreturn { ${names} };`)();
}

function permutations(a) {
	if (a.length <= 1) return [a.slice()];
	return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}

// Every combination of answers counts once. A run that ends tied gets the bonus crossroad (at most two); each of its two
// exits is taken with probability 1/2. Ties left after that, and the choice of the tied pair, follow the seeded department
// order, which is averaged over all 120 orders.
export function analyse(S, list) {
	const forks = list.map((id) => S.FORK[id]);
	const orders = permutations(S.IDS);
	const rank1 = Object.fromEntries(S.IDS.map((i) => [i, 0]));
	const pairs = new Map();
	let combos = 0;
	let tied = 0;
	const add = (r1, r2, p) => {
		rank1[r1] += p;
		pairs.set(r1 + r2, (pairs.get(r1 + r2) || 0) + p);
	};
	const resolve = (s, strong, order, duels, p) => {
		const tie = S.tieInfo(s, order, strong);
		if (tie && duels < 2) {
			for (const d of [tie.a, tie.b]) resolve(S.applyW(s, { [d]: 2 }), S.strongOf(strong, { [d]: 2 }), order, duels + 1, p / 2);
			return;
		}
		const rk = S.ranking(s, order, strong);
		add(rk[0], rk[1], p);
	};
	// for comparison: rank 1 by score, then strong answers, then the averaged order, without the bonus crossroad
	const plain = Object.fromEntries(S.IDS.map((i) => [i, 0]));
	const walk = (k, s, strong) => {
		if (k === forks.length) {
			combos++;
			for (const order of orders) plain[S.ranking(s, order, strong)[0]] += 1 / orders.length;
			if (S.tieInfo(s, S.IDS, strong)) {
				tied++;
				for (const order of orders) resolve(s, strong, order, 0, 1 / orders.length);
			} else resolve(s, strong, S.IDS, 0, 1);
			return;
		}
		for (const a of forks[k].answers) walk(k + 1, S.applyW(s, a.w), S.strongOf(strong, a.w));
	};
	walk(0, S.zeroScores(), {});
	return {
		combos,
		bonusShare: tied / combos,
		rank1Share: Object.fromEntries(S.IDS.map((i) => [i, rank1[i] / combos])),
		rank1ShareNoBonus: Object.fromEntries(S.IDS.map((i) => [i, plain[i] / combos])),
		pairsReached: [...pairs.keys()].filter((k) => pairs.get(k) > 0).length,
		pairShare: Object.fromEntries([...pairs].sort().map(([k, v]) => [k, v / combos])),
	};
}
