// Every number here is printed in the revision pack (section in the test name).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as solow from '../js/models/solow.js';
import * as ramsey from '../js/models/ramsey.js';
import * as two from '../js/models/twoperiod.js';
import * as olg from '../js/models/olg.js';
import * as growth from '../js/models/growth.js';
import * as traps from '../js/models/traps.js';
import * as rbc from '../js/models/rbc.js';
import * as linear from '../js/models/linear.js';

export const near = (got, want, tol, msg = '') => assert.ok(Math.abs(got - want) <= (tol ?? 0.6 * 10 ** -(String(want).split('.')[1]?.length || 0)), `${msg} got ${got}, want ${want}`);

test('Solow: §3.7.6, §3.15.A, §3.15.B', () => {
  near(solow.steady({ alpha: 0.36, s: 0.2, n: 0.05, delta: 0.1 }).k, 1.5675);
  const P = { alpha: 1 / 3, s: 0.2, n: 0.02, g: 0.02, delta: 0.05 };
  near(solow.breakEven(P), 0.0904);
  const S = solow.steady(P); near(S.k, 3.2907); near(S.y, 1.4874); near(S.c, 1.1899);
  const G = solow.golden(P); near(G.k, 7.0805); near(G.y, 1.9202); near(G.c, 1.2802);
  const S2 = solow.steady({ ...P, s: 0.3 }); near(S2.k, 6.0455); near(S2.c, 1.2752);
  const c = solow.convergence(P); near(c.lambda, 0.05793); near(c.half, 11.62);
  const a = solow.accounting({ gY: 0.05, gK: 0.06, gL: 0.02, alpha: 0.35 }); near(a.gZ, 0.016); near(a.share, 0.32); near(a.gA, 0.02462);
});
test('Solow: CES table and the no-steady-state case, §3.15.C', () => {
  const P = { alpha: 0.3, s: 0.2, n: 0.01, delta: 0.05 };
  for (const [sigma, k, y, c] of [[0.5, 4.3333, 1.3, 1.04], [1, 5.5843, 1.6753, 1.3402], [2, 7.9848, 2.3954, 1.9164], [5, 14.6636, 4.3991, 3.5193]]) {
    const S = solow.steady({ ...P, sigma }); near(S.k, k, 6e-5); near(S.y, y, 6e-5); near(S.c, c, 6e-5);
    near(solow.next(S.k, { ...P, sigma }), S.k, 1e-9);
  }
  assert.equal(solow.steady({ ...P, s: 0.3, sigma: 5 }), null, 'σ=5, s=0.30 has no finite steady state');
});
test('Ramsey: steady state, eigenvalues, saddle path, §4.13.3–4.13.4 and §4.16.2', () => {
  const P = { alpha: 0.3, beta: 0.96, delta: 0.05, sigma: 2 };
  const S = ramsey.steady(P); near(S.k, 5.4398); near(S.y, 1.6622); near(S.c, 1.3902); near(S.kGR, 12.9314);
  const L = ramsey.local(P); near(L.stable, 0.93266); near(L.unstable, 1.11688); near(L.J[1][0], -0.0082); near(L.J[1][1], 1.00787);
  near(ramsey.saddleC(S.k / 2, P), 1.045);
  const high = ramsey.simulate(S.k / 2, 1.105, P, 60);
  assert.equal(high.length - 1, 16, 'c0 = 1.105 runs out of capital after 16 periods');
  const low = ramsey.simulate(S.k / 2, 0.985, P, 80);
  assert.ok(low.some((x) => x.k > S.kGR), 'c0 = 0.985 passes the Golden Rule');
  const sp = ramsey.saddlePath(P, 1, 14, 20); assert.ok(sp.every(([, c], i) => !i || c > sp[i - 1][1]), 'saddle path rises');
});
test('Ramsey: the closed-form case δ = 1, log, §4.16.3', () => {
  const P = { alpha: 0.3, beta: 0.95, delta: 1, sigma: 1 };
  const S = ramsey.steady(P); near(S.k, 0.16642); near(S.y, 0.58393); near(S.c, 0.41751);
  near(ramsey.saddleC(0.1 * S.k, P), 0.20925, 1e-4);
});
test('Ramsey: Stone–Geary, CARA, quadratic, transfer, §4.16.4–4.16.6 and Appendix F', () => {
  const U = ramsey.UTIL;
  for (const [c, ies, d] of [[3, 1 / 3, 0.1], [6, 2 / 3, 0.4]]) { near(U.sg.ies(c, { cbar: 2 }), ies, 1e-12); near(U.sg.next(c, 1.1, { cbar: 2 }) - c, d, 1e-12); }
  for (const c of [2, 4]) near(U.cara.next(c, Math.exp(0.1), { eta: 0.5 }) - c, 0.2, 1e-12);
  near(U.quad.next(2, 2, { a: 6, b: 1 }), 4, 1e-12); near(U.quad.next(4, 2, { a: 6, b: 1 }), 5, 1e-12);
  near(U.quad.ies(0.5, { a: 4, b: 1 }), 7, 1e-12);
  assert.deepEqual(ramsey.transfer(20, 0.95).dc.toFixed(6), '1.000000'); assert.equal(ramsey.transfer(20, 0.95, true).dc, 20);
  const S = ramsey.steady({ A: 1.2, alpha: 0.5, beta: 0.8, delta: 0.05 }); near(S.k, 4, 1e-9); near(S.c, 2.2, 1e-9);
});
test('Two periods: §5.6.3, §5.10.2, §5.10.8 Q4, Appendix F 8', () => {
  let r = two.solve({ y0: 100, y1: 60, beta: 0.95, R: 1.1 }); near(r.W, 154.5455); near(r.c0, 79.2541); near(r.c1, 82.8205); near(r.a, 20.7459);
  r = two.solve({ y0: 50, y1: 100, beta: 0.9, R: 1.05 }); near(r.c0, 76.4411); near(r.a, -26.4411);
  r = two.solve({ y0: 30, y1: 90, beta: 0.8, R: 1.05, limit: 0 }); near(r.free.c0, 64.2857); assert.ok(r.binds); assert.deepEqual([r.c0, r.c1], [30, 90]);
  r = two.solve({ y0: 3, y1: 9, beta: 0.5, R: 2 }); near(r.c0, 5, 1e-12); near(r.a, -2, 1e-12);
});
test('Technology adoption: Chapter 8 Exercise 2', () => {
  const P = { beta: 0.9, gamma: 1.2, a: 2, lambda: 1.5 };
  const no = two.adoption({ ...P, k0: 1 }), yes = two.adoption({ ...P, k0: 2 });
  near(no.crit, 1.3194); near(no.k1, 0.5684); assert.equal(no.ke, 0);
  near(yes.c0, 1.125, 1e-12); near(yes.k1, 1.0125, 1e-12); near(yes.ke, 0.175, 1e-12); near(yes.c1, 1.64025, 1e-12);
});
test('Diamond: §6.14.3 and §6.12.10', () => {
  const E = olg.diamond({ alpha: 0.3, beta: 0.95, n: 0.02, delta: 0.1 });
  for (const [k, v] of Object.entries({ B: 0.334339, k: 0.209058, y: 0.625288, w: 0.437702, r: 0.897293, R: 1.797293, c: 0.224462, s: 0.213239, d: 0.383253, kGR: 3.70242 })) near(E[k], v, undefined, k);
  const P = { alpha: 0.3, beta: 1, n: 1, delta: 1 }, F = olg.diamond(P);
  near(F.k, 0.082914); near(F.kGR, 0.066525); near(F.r, 1.714286); assert.ok(F.over);
  const b = olg.goldenDebt(P); near(b, 0.011088);
  let k = F.k; for (let t = 0; t < 200; t++) k = olg.debtMap(k, { ...P, b }); near(k, 0.066525);
  near(olg.sustainable(F.kGR, P), 0.3105); near(olg.sustainable(F.k, P), 0.308);
});
test('Contraception: both exam versions, Appendix F 4', () => {
  const P = { A: 2, alpha: 0.5, beta: 0.5, gamma: 0.5, phi: 0.2, u: 1 };
  const t = olg.contraception({ ...P, kappa: 0.5 }), g = olg.contraception({ ...P, kappa: 0.5, cost: 'goods' });
  near(t.nd, 1.125, 1e-12); near(t.n, 1.625, 1e-12); near(t.h, 0.675, 1e-12); near(t.map(1), 0.1685); near(g.map(1), 0.1385); near(t.k, 0.0284); near(g.k, 0.0192);
  const t2 = olg.contraception({ ...P, kappa: 0.75 }), g2 = olg.contraception({ ...P, kappa: 0.75, cost: 'goods' });
  near(t2.nd, 1.1875, 1e-12); near(t2.n, 1.4375, 1e-12); near(t2.k, 0.0383); near(g2.k, 0.0273);
  for (const x of [t, g, t2, g2]) near(x.map(x.k), x.k, 1e-12);
  assert.equal(olg.contraception({ ...P, phi: 0.6, u: 2, kappa: 0 }).feasible, false);
});
test('Bride price: Appendix F 5', () => {
  const P = { A: 12, alpha: 0.5, beta: 0.5, gamma: 0.5 };
  const a = olg.bride({ ...P, p: 1 }), b = olg.bride({ ...P, p: 4 });
  near(a.k, 2, 1e-12); near(a.w, 6 * Math.SQRT2, 1e-9); near(a.f, (3 * Math.SQRT2) / 4, 1e-9); assert.ok(a.poly);
  near(b.k, 4, 1e-12); near(b.w, 12, 1e-12); near(b.n, 0.75, 1e-12); near(b.f, 0.375, 1e-12); near(b.wBar, 32, 1e-12); assert.ok(!b.poly);
  near(b.s / b.n, b.k, 1e-12);
});
test('Endogenous growth: §7.4.9, Ex 7.4, §7.5.7, §7.6.12, Appendix F 9', () => {
  const r = growth.romer({ alpha: 0.3, theta: 0.08, L: 4, rho: 0.04, delta: 0.06 });
  near(r.g, 0.041791); near(r.LR, 0.522388); near(r.LY, 3.477612); near(r.r, 0.083463); near(r.x, 1.78649); near(r.y, 2.847718); near(r.inv, 0.181849); near(r.c, 2.665869);
  const c = growth.romer({ alpha: 0.25, theta: 0.05, L: 2, rho: 0.03 }); assert.equal(c.interior, false); assert.equal(c.g, 0);
  near(growth.romer({ alpha: 0.25, theta: 0.1, L: 4, rho: 0.02 }).g, 0.062992);
  near(growth.jones({ n: 0.02, phi: 0.5 }).g, 0.0404, 1e-12); near(growth.jones({ n: 0.02, phi: 0.75 }).g, 0.082432); near(growth.jones({ n: 0.03, phi: 0.5 }).g, 0.0609, 1e-12);
  near(growth.jonesPath({ n: 0.02, phi: 0.5, g0: 0.1, T: 1500 }).at(-1), 0.0404, 1e-6);
  const s = growth.schumpeter({ alpha: 0.5, gamma: 1.05, lambda: 1, L: 1, rho: 0.02 });
  near(s.Lx, 0.497561); near(s.z, 0.502439); near(s.gLog, 0.024514); near(s.gSimple, 0.025122); near(s.V, 0.344293); near(s.w, 0.354419, 2e-6);
});
test('Poverty traps: §8.4.9, §8.7.7, Exercise 11', () => {
  const H = traps.human({ nu: 1.2, dH: 1, gamma: 5 }), fp = traps.fixedPoints(H, 0.01, 2);
  assert.equal(fp.length, 3); [0.1823, 0.2999, 1.4278].forEach((v, i) => near(fp[i].x, v)); near(fp[1].slope, 1.8523, 1e-3); near(fp[2].slope, 0.5996, 1e-3);
  assert.deepEqual(fp.map((x) => x.stable), [true, false, true]);
  const I = traps.impatience({ alpha: 0.33, b1: 0.1, b2: 0.6, cbar: 0.1828 }); near(I.k1, 0.0261); near(I.k2, 0.0811);
  const fi = traps.fixedPoints(I, 0.001, 0.3); [0.01535, 0.03169, 0.12724].forEach((v, i) => near(fi[i].x, v, 4e-5)); assert.deepEqual(fi.map((x) => x.stable), [true, false, true]);
  const E = traps.externality({ alpha: 0.5, gbar: 1, beta: 1 }); near(E.threshold, 16, 1e-9); near(E(4), 2, 1e-12); near(E(36), 54, 1e-9);
  near(traps.schooling(1, { nu: 2, dH: 1, gamma: 4 }).e, 0.25, 1e-12);
});
test('RBC: §9.7.8 steady state and §9.12.3 policy functions', () => {
  const P = { alpha: 1 / 3, beta: 0.99, delta: 0.02, rho: 0.979 };
  const S = rbc.steady(P); near(S.Rk, 0.030101); near(S.kn, 36.851, 2e-3); near(S.w, 2.2185, 1e-4); near(S.K, 12.2836, 1e-3); near(S.Y, 1.10925, 2e-5); near(S.C, 0.86357, 2e-5); near(S.theta, 7.7069, 2e-4); near(S.invShare, 0.2215);
  const R = rbc.policy(P);
  near(R.gK, 1.025152); near(R.gA, 0.135455); near(R.gC, 0.115455); near(R.a, 0.5622); near(R.p, 0.96024); near(R.b, 0.48027, 2e-5); near(R.q, 0.08001, 2e-5);
  const other = R.roots.find((x) => x.a !== R.a); near(other.a, -0.23187); near(other.p, 1.05192);
  for (const [v, [k, a]] of Object.entries({ Y: [0.2189, 1.25987], N: [-0.17165, 0.3898], I: [-0.98785, 4.00027], w: [0.39055, 0.87007], R: [-0.7811, 1.25987] })) { near(R.coef[v][0], k, 1e-4, v); near(R.coef[v][1], a, 1e-4, v); }
  const x = rbc.irf(P, { T: 3 }); near(x.C[1], 0.00515); near(x.K[1], 0.0008, 1e-6);
});
test('Linear dynamics: Worked Examples B–E, exercises 1 and 3', () => {
  near(linear.map1({ a: 0.4, b: 0.8 }).x, 2, 1e-12); near(linear.map1({ a: 1, b: -0.5 }).x, 2 / 3, 1e-12); assert.ok(linear.map1({ a: 1, b: -0.5 }).alternates);
  const M = [[1, -1], [-2, 0]]; assert.deepEqual(linear.eigen(M).values, [-1, 2]); assert.deepEqual(linear.eigen(M).vectors, [[1, 2], [1, -1]]); assert.equal(linear.classify(M), 'saddle');
  const h = linear.hours({ alpha: 0.6, beta: 0.4, p: 1, w: 10, b: 5 }); near(h.l, 0.4, 1e-12); near(h.x, 9, 1e-12); assert.equal(linear.hours({ alpha: 1, beta: 1, p: 1, w: 1, b: 2 }).l, 0);
  const c = linear.cake({ beta: 0.9, delta: 0.05, k0: 1 }); near(c[1].c, 0.081225, 1e-12); near(c[2].k1, 0.625026); near(linear.cake({ beta: 0.95, k0: 100 })[1].k1, 90.25, 1e-9);
});
