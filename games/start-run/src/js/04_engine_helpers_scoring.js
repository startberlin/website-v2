// ------------------------------------------------------------------
// Engine helpers
// ------------------------------------------------------------------
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function zeroScores() { return Object.fromEntries(IDS.map(i => [i, 0])); }
function ranking(s, order, strong) { strong = strong || {}; return IDS.slice().sort((a, b) => s[b] - s[a] || (strong[b] || 0) - (strong[a] || 0) || order.indexOf(a) - order.indexOf(b)); }
function strongOf(strong, w) { const n = Object.assign({}, strong); for (const k in w) if (w[k] >= 2) n[k] = (n[k] || 0) + 1; return n; }
function applyW(s, w) { const n = Object.assign({}, s); for (const k in w) n[k] += w[k]; return n; }
function tieInfo(s, order, strong) { strong = strong || {}; const rk = ranking(s, order, strong); const eq = (a, b) => s[a] === s[b] && (strong[a] || 0) === (strong[b] || 0); if (eq(rk[0], rk[1])) return { kind: 'top', a: rk[0], b: rk[1] }; if (eq(rk[1], rk[2])) return { kind: 'second', a: rk[1], b: rk[2] }; return null; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function arrowKind(i, n) { const o = i - (n - 1) / 2; if (o <= -1.5) return 'L'; if (o < 0) return 'UL'; if (o === 0) return 'U'; if (o >= 1.5) return 'R'; return 'UR'; }
const ARROW_CH = { L: '←', UL: '↖', U: '↑', UR: '↗', R: '→' };
const ARROW_PX = {
  U: ['...X...', '..XXX..', '.X.X.X.', 'X..X..X', '...X...', '...X...', '...X...'],
  UL: ['XXXX...', 'XX.....', 'X.X....', 'X..X...', '....X..', '.....X.', '......X'],
  L: ['.......', '..X....', '.X.....', 'XXXXXXX', '.X.....', '..X....', '.......'],
};
ARROW_PX.UR = ARROW_PX.UL.map(r => r.split('').reverse().join(''));
ARROW_PX.R = ARROW_PX.L.map(r => r.split('').reverse().join(''));

