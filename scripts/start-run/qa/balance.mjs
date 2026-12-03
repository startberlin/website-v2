// Balance of the crossroad set over every answer combination (compact and full run).
//
//   node scripts/start-run/qa/balance.mjs [--json]
import { analyse, loadScenarios } from '../scenarios.mjs';

const S = loadScenarios();
const pct = (v) => `${(v * 100).toFixed(1)} %`;
const out = {};
for (const [mode, list] of [['compact', S.COMPACT], ['full', S.FULL]]) {
	const r = analyse(S, list);
	const b = S.balanceOf(list);
	out[mode] = { forks: list, weightsBalanced: b.ok, perDept: b.per, ...r };
	if (process.argv.includes('--json')) continue;
	console.log(`${mode}: ${list.join(' > ')}`);
	console.log(`  weights balanced: ${b.ok} (${S.IDS.map((i) => `${i} +2x${b.per[i].prim} +${b.per[i].pos} ${b.per[i].neg}`).join(', ')})`);
	console.log(`  combinations: ${r.combos}, with bonus crossroad: ${pct(r.bonusShare)}, pairs reached: ${r.pairsReached} of 20`);
	console.log(`  rank 1: ${S.IDS.map((i) => `${i} ${pct(r.rank1Share[i])}`).join(', ')}`);
	console.log(`  rank 1 without the bonus crossroad: ${S.IDS.map((i) => `${i} ${pct(r.rank1ShareNoBonus[i])}`).join(', ')}`);
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
