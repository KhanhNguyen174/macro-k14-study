// Solvers reproduce the pack's published numbers, and every variant is finite and well formed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEM_SOLVER, reference, solveProblem, isDrill, variant } from '../js/solvers/index.js';

const near = (id, want) => {
  const got = Object.fromEntries(reference(id).answers.map((a) => [a.key, a.value]));
  for (const [k, v] of Object.entries(want)) assert.ok(Math.abs(got[k] - v) <= 6e-4 * Math.max(1, Math.abs(v)) * (Math.abs(v) < 0.1 ? 0.2 : 1), `${id}.${k}: ${got[k]} vs ${v}`);
};
const PACK = {
  P01: { iesP: 1 / 6, iesR: 0.8, dP: 0.02, dR: 0.4, k: 4, c: 2.2, t: 0.2 }, P02: { iesP: 4, iesR: 0.4, dP: 0.1906, dR: 0.1906, k: 4 }, P03: { iesP: 7, iesR: 1 / 7, dP: 0.7, dR: 0.1 },
  P04: { nd: 0.6, n: 2.2, k: 0.3719, n2: 1.3, k2: 1.5976 }, P05: { nd: 0.6, n: 2.2, k: 0.1674, n2: 1.3, k2: 1.0784 }, P06: { k0: 1, n0: 1.5, f0: 3, k1: 4, n1: 0.75, f1: 0.375 },
  P07: { l: 0.4, x: 9, l2: 0.5, x2: 15 }, P08: { g: 0.855, c0: 0.095, k1: 0.855, c1: 0.081225, k2: 0.731025 },
  P09: { k: 3.2907, c: 1.1899, g: 7.0805, k2: 6.0455, j: 1.0412, c2: 1.2752 }, P10: { z: 1.6, s: 32, a: 2.4615 }, P11: { k0: 4.3333, k1: 5.5843, k2: 7.9848, k3: 14.6636 },
  P13: { k: 5.4398, y: 1.6622, c: 1.3902, g: 12.9314 }, P16: { s: 0.285, k: 0.16642, c: 0.41751 }, P18: { k: 2 }, P19: { u: 2, s: -1, m: 2 },
  P20: { c0: 76.4411, c1: 72.2368, a: -26.4411 }, P21: { r1: 1.003992, r2: 1.008 }, P22: { k: 0.209058, w: 0.437702, R: 1.797293, g: 3.70242 }, P24: { k: 0.082914, R: 1.714286, g: 0.066525 },
  P25: { g: 6.2992, r: 0.629921, y: 3.370079 }, P27: { g: 2.01 }, P29: { s: 2, l: 1.9062 }, P30: { crit: 1.3194, e0: 0, k0: 0.5684, e1: 0.175, k1: 1.0125 },
  P31: { b: 0.24, e0: 0, h0: 0.1823 }, P32: { ns: 1.2, nu: 3, ls: 0.16, lu: 0.4 }, P33: { k: 16, m: 1.5, k1: 2 }, P36: { w: 2.21849, t: 7.7069 }, P37: { p1: 0.96024, p2: 1.05192 },
  P38: { Y: 1.26, C: 0.48, N: 0.39, I: 4 }, P39: { a: 0.979 }, P41: { iesP: 1 / 3, iesR: 2 / 3, dP: 0.1, dR: 0.4, t: 1 }, P42: { d: 0.2, q1: 2, q2: 1 }, P43: { nd: 1.125, n: 1.625, kt: 0.1685, kg: 0.1385 },
  P44: { k0: 2, n0: (3 * Math.SQRT2) / 4, f0: (3 * Math.SQRT2) / 4, k1: 4, n1: 0.75, f1: 0.375 }, P45: { i: 12, n: 2, k: 102 }, P46: { c0: 5, c1: 5, a: -2, b0: 3, b1: 9 }, P47: { g: 6.09, s: 6, l: 0.0547 },
  P48: { b: 0.5, e0: 0, h0: Math.LN2, e1: 0.25, h1: Math.log(3) }, P49: { a: 0.64, y: 0.01 }, P50: { s: 4, r: 4 },
};
test('solvers match the numbers printed in the pack', () => { for (const [id, w] of Object.entries(PACK)) near(id, w); });

test('symbolic problems have no graded number, the others do', () => {
  for (const id of Object.keys(PROBLEM_SOLVER)) assert.equal(solveProblem(id) === null, isDrill(id), id);
});

test('200 variants per problem: finite answers, unique keys, clean text, reproducible', () => {
  for (const id of Object.keys(PROBLEM_SOLVER)) for (let s = 1; s <= 200; s++) {
    const v = variant(id, s), text = v.statement + v.steps.map((x) => x.title + x.md).join(' ');
    assert.ok(v.answers.length && v.answers.every((a) => Number.isFinite(a.value)), `${id}~${s} ${JSON.stringify(v.params)}`);
    assert.equal(new Set(v.answers.map((a) => a.key)).size, v.answers.length, id);
    assert.ok(!/undefined|NaN|Infinity|\\text\{–\}|\[object/.test(text), `${id}~${s}: ${text}`);
    assert.equal((text.match(/\$/g) || []).length % 2, 0, `${id}~${s} unbalanced $`);
    if (s < 4) assert.deepEqual(variant(id, s).answers, v.answers);
  }
});
