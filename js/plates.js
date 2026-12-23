// One small plate per chapter, drawn from the same models as the labs (illustrative parameters).
import * as solow from './models/solow.js';
import * as ramsey from './models/ramsey.js';
import * as two from './models/twoperiod.js';
import * as olg from './models/olg.js';
import * as traps from './models/traps.js';
import { irf } from './models/rbc.js';

const W = 240, H = 150, X0 = 14, X1 = 230, Y0 = 136, Y1 = 12;
function pen([a, b], [c, d]) {
  const sx = (x) => X0 + ((x - a) / (b - a)) * (X1 - X0), sy = (y) => Y0 - ((y - c) / (d - c)) * (Y0 - Y1);
  const curve = (pts, cls) => `<path class="${cls}" d="${pts.filter(([, y]) => Number.isFinite(y)).map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('')}"/>`;
  const fn = (F, cls, lo = a, hi = b, n = 60) => curve(Array.from({ length: n + 1 }, (_, i) => { const x = lo + ((hi - lo) * i) / n; return [x, F(x)]; }), cls);
  const dot = (x, y, cls = 'pp') => `<circle class="${cls}" cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="4.5"/>`;
  return { sx, sy, curve, fn, dot };
}
const cobweb = (F, x0, T, p) => p.curve(traps.cobweb(traps.orbit(F, x0, T)), 'pm');

const DRAW = {
  1() { // agents -> markets -> aggregate: the loop of §1.4
    const c = [[52, 40], [188, 40], [188, 110], [52, 110]];
    const box = c.map(([x, y], i) => `<rect class="${i % 2 ? 'pfill2' : 'pfill'}" x="${x - 34}" y="${y - 18}" width="68" height="36" rx="3"/>`).join('');
    return `<path class="pa" d="M86 40H154M188 58V92M154 110H86M52 92V58"/><path class="pm" d="M148 35l7 5-7 5M183 86l5 7 5-7M92 105l-7 5 7 5M47 64l5-7 5 7"/>${box}`;
  },
  2() { // Worked Example C: saddle with eigenvectors (1,2) and (1,-1)
    const p = pen([-3, 3], [-3, 3]);
    const flow = (a, b) => p.curve(Array.from({ length: 60 }, (_, i) => { const t = -1.4 + i * 0.05; return [a * Math.exp(-t) + b * Math.exp(2 * t), 2 * a * Math.exp(-t) - b * Math.exp(2 * t)]; }).filter(([x, y]) => Math.abs(x) < 3 && Math.abs(y) < 3), 'pt');
    return [[0.4, 0.12], [0.4, -0.12], [-0.4, 0.12], [-0.4, -0.12], [0.6, 0.4], [-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4]].map(([a, b]) => flow(a, b)).join('') + p.curve([[-1.5, -3], [1.5, 3]], 'pa') + p.curve([[-3, 3], [3, -3]], 'pm dash') + p.dot(0, 0);
  },
  3() {
    const P = { alpha: 0.36, s: 0.25, n: 0.02, delta: 0.08 }, S = solow.steady(P), p = pen([0, S.k * 1.7], [0, S.y * 1.35]);
    return p.fn((k) => solow.f(k, P), 'pt') + p.fn((k) => P.s * solow.f(k, P), 'pa') + p.fn((k) => solow.breakEven(P) * k, 'pm') + p.dot(S.k, S.i);
  },
  4() {
    const P = { alpha: 0.3, beta: 0.96, delta: 0.05, sigma: 2 }, S = ramsey.steady(P), p = pen([0, 13], [0.6, 2]);
    const run = (k, c) => p.curve(ramsey.simulate(k, c, P, 26).filter((x) => x.k < 13 && x.c > 0.6 && x.c < 2).map((x) => [x.k, x.c]), 'pt');
    return run(2, 0.86) + run(2, 1.08) + run(10, 1.8) + run(10, 1.62) + p.fn((k) => ramsey.nullK(k, P), 'pa', 0.1) + p.curve([[S.k, 0.6], [S.k, 2]], 'pa') + p.curve(ramsey.saddlePath(P, 0.6, 13, 26), 'pm') + p.dot(S.k, S.c);
  },
  5() {
    const Q = { y0: 100, y1: 60, beta: 0.95, R: 1.1 }, r = two.solve(Q), p = pen([0, 165], [0, 180]), U = two.utility(r.c0, r.c1, Q);
    return p.curve([[0, r.W * Q.R], [r.W, 0]], 'pa') + [U - 0.35, U + 0.35].map((u) => p.fn((c) => two.indifference(c, u, Q), 'pt', 20, 165)).join('') + p.fn((c) => two.indifference(c, U, Q), 'pm', 30, 165) + p.dot(100, 60, 'pp2') + p.dot(r.c0, r.c1);
  },
  6() {
    const e = olg.contraception({ A: 12, alpha: 0.5, beta: 0.5, gamma: 0.5, phi: 0.25, u: 2, kappa: 0.8 }), p = pen([0, 2.6], [0, 2.6]);
    return p.curve([[0, 0], [2.6, 2.6]], 'pt') + p.fn(e.map, 'pa', 0.001) + cobweb(e.map, 0.08, 12, p) + p.dot(e.k, e.k);
  },
  7() { // the ladder: quality jumps at random dates around the expected path
    const jumps = [0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1], p = pen([0, 21], [-0.4, 11.5]);
    let q = 0; const pts = [[0, 0]];
    jumps.forEach((j, t) => { pts.push([t + 1, q]); q += j; pts.push([t + 1, q]); });
    return p.fn((t) => 0.524 * t, 'pt') + p.curve(pts, 'pa') + p.dot(21, q);
  },
  8() {
    const F = traps.human({ nu: 1.2, dH: 1, gamma: 5 }), p = pen([0, 1.8], [0, 1.8]);
    return p.curve([[0, 0], [1.8, 1.8]], 'pt') + p.fn(F, 'pa', 0, 1.8, 200) + cobweb(F, 0.36, 12, p) + traps.fixedPoints(F, 0.01, 1.8).map((x) => p.dot(x.x, x.x, x.stable ? 'pp' : 'pp2')).join('');
  },
  9() {
    const r = irf({ alpha: 1 / 3, beta: 0.99, delta: 0.02, rho: 0.979 }, { T: 60 }), p = pen([0, 60], [-0.6, 4.3]);
    const s = (v, cls) => p.curve(r[v].map((x, t) => [t, 100 * x]), cls);
    return p.curve([[0, 0], [60, 0]], 'pt') + s('I', 'pm') + s('Y', 'pa') + s('C', 'pa dash') + p.dot(0, 100 * r.I[0]);
  },
  10() { // same steady state, different paths (Appendix F, exercise 12)
    const R = { alpha: 0.5, beta: 1 / 1.15, delta: 0.1, sigma: 1 }, So = { alpha: 0.5, s: 0.2, n: 0, delta: 0.1 }, p = pen([0, 40], [0.6, 4.4]);
    const c0 = ramsey.saddleC(1, R), a = ramsey.simulate(1, c0, R, 26), b = solow.path(1, So, 40);
    return p.curve([[0, 4], [40, 4]], 'pt') + p.curve(b.map((k, t) => [t, k]), 'pa') + p.curve(a.map((x, t) => [t, Math.min(4, x.k)]), 'pm') + p.dot(40, b[40]);
  },
};
// labs that share a chapter get their own plate
Object.assign(DRAW, {
  euler() { // IES against consumption: Stone–Geary rises, CARA falls, CRRA is flat (§4.3)
    const p = pen([0, 8], [0, 1.25]);
    return p.curve([[0, 0.5], [8, 0.5]], 'pt') + p.fn((c) => 1 - 1 / c, 'pm', 1, 8) + p.fn((c) => 2 / c, 'pa', 1.62, 8) + p.dot(2.9, 1 - 1 / 2.9) ;
  },
  bride() { // wives and children fall with the bride price (Appendix F 5)
    const p = pen([0, 5], [0, 2.4]), n = (x) => 1.06 / x ** 0.25, w = (x) => 1.06 / x ** 0.75;
    return p.curve([[0, 1], [5, 1]], 'pt') + p.fn(w, 'pm', 0.34, 5) + p.fn(n, 'pa', 0.06, 5) + p.dot(1.08, 1);
  },
  debt() { // sustainable consumption against capital, past the Golden Rule (§6.14.6)
    const p = pen([0, 0.13], [0, 0.35]), c = (k) => k ** 0.3 - 2 * k, g = 0.15 ** (1 / 0.7);
    return p.curve([[g, 0], [g, c(g)]], 'pt') + p.fn(c, 'pa') + p.curve([[0.082914, 0], [0.082914, c(0.082914)]], 'pm dash') + p.dot(0.082914, c(0.082914)) + p.dot(g, c(g), 'pp2');
  },
});
export const plate = (n) => `<svg class="plate-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${DRAW[n]()}</svg>`;
