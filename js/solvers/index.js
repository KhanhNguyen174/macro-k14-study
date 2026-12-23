// Solver registry. `params` restate the numbers the pack gives for that problem.
// drill: the original is symbolic, so it has no number to grade; its variants are numeric drills.
import * as ramsey from './ramsey.js';
import * as olg from './olg.js';
import * as growth from './growth.js';
import { rng } from './util.js';

export const SOLVERS = { ...ramsey, ...olg, ...growth };
const R1 = { alpha: 0.5, beta: 0.8, delta: 0.05, A: 1.2, T: 1 };
const O2 = { A: 12, alpha: 0.5, beta: 0.5, gamma: 0.5 };
const RBC = { alpha: 1 / 3, beta: 0.99, delta: 0.02, eta: 1, phi: 1, N: 1 / 3 };
const drill = true;

export const PROBLEM_SOLVER = {
  P01: { solver: 'euler', drill, params: { ...R1, u: 'sg', cbar: 1, q: 1.1, poor: 1.2, rich: 5 } },
  P02: { solver: 'euler', drill, params: { ...R1, u: 'cara', eta: 0.5, q: 1.1, poor: 0.5, rich: 5 } },
  P03: { solver: 'euler', drill, params: { ...R1, u: 'quad', a: 4, b: 1, q: 1.25, poor: 0.5, rich: 3.5 } },
  P04: { solver: 'contraceptive', drill, params: { ...O2, cost: 'time', phi: 0.25, u: 2, kappa: 0.2, kappa2: 0.8 } },
  P05: { solver: 'contraceptive', drill, params: { ...O2, cost: 'goods', phi: 0.25, u: 2, kappa: 0.2, kappa2: 0.8 } },
  P06: { solver: 'brideprice', drill, params: { ...O2, p: [0.25, 4] } },
  P07: { solver: 'hours', drill, params: { alpha: 0.6, beta: 0.4, p: 1, b: 5, w: 10, w2: 20 } },
  P08: { solver: 'cake', params: { beta: 0.9, delta: 0.05, k0: 1 } },
  P09: { solver: 'solow', params: { alpha: 1 / 3, s: 0.2, s2: 0.3, n: 0.02, g: 0.02, delta: 0.05 } },
  P10: { solver: 'accounting', params: { gY: 0.05, gK: 0.06, gL: 0.02, alpha: 0.35 } },
  P11: { solver: 'ces', drill, params: { alpha: 0.3, n: 0.01, delta: 0.05, s: 0.2, sig: [0.5, 1, 2, 5] } },
  P12: { solver: 'ramseySteady', drill, params: { alpha: 0.3, beta: 0.96, delta: 0.05 } },
  P13: { solver: 'ramseySteady', params: { alpha: 0.3, beta: 0.96, delta: 0.05 } },
  P14: { solver: 'tech', drill, params: { beta: 0.9, gamma: 1.2, a: 2, lambda: 1.5, k0: [1, 2] } },
  P15: { solver: 'debtInvest', drill, params: { A: 0.5, delta: 0.1, r: 0.1, beta: 0.9, theta: 0.5, k0: 2, E: 1 } },
  P16: { solver: 'logPolicy', params: { alpha: 0.3, beta: 0.95 } },
  P17: { solver: 'twoPeriod', drill, params: { pv: true, y0: 100, y1: 0, R: 1.05, beta: 0.95 } },
  P18: { solver: 'linear', params: { a: 0.4, b: 0.8, k0: 1 } },
  P19: { solver: 'saddle', params: { M: [[1, -1], [-2, 0]] } },
  P20: { solver: 'twoPeriod', params: { y0: 50, y1: 100, R: 1.05, beta: 0.9 } },
  P21: { solver: 'growthRatio', params: { beta: 0.96, R: 1.05, s1: 2, s2: 1 } },
  P22: { solver: 'diamondSteady', params: { A: 1, alpha: 0.3, beta: 0.95, n: 0.02, delta: 0.1 } },
  P23: { solver: 'diamondSteady', drill, params: { A: 1, alpha: 0.3, beta: 1, n: 1, delta: 1 } },
  P24: { solver: 'diamondSteady', params: { A: 1, alpha: 0.3, beta: 1, n: 1, delta: 1 } },
  P25: { solver: 'romerGrowth', params: { alpha: 0.25, theta: 0.1, L: 4, rho: 0.02 } },
  P26: { solver: 'romerGrowth', drill, params: { alpha: 0.25, theta: 0.1, L: 4, rho: 0.02 } },
  P27: { solver: 'jonesGrowth', drill, params: { n: 0.01, phi: 0.5 } },
  P28: { solver: 'ladder', drill, params: { alpha: 0.5, gamma: 1.05, lambda: 1, L: 1, rho: 0.02 } },
  P29: { solver: 'innovation', params: { z: 0.2, gamma: 1.1 } },
  P30: { solver: 'tech', params: { beta: 0.9, gamma: 1.2, a: 2, lambda: 1.5, k0: [1, 2] } },
  P31: { solver: 'school', params: { nu: 1.2, dH: 1, gamma: 5, h: [0.2] } },
  P32: { solver: 'fertility', params: { gamma: 0.6, tau: 0.6, z: 0.2 } },
  P33: { solver: 'threshold', params: { alpha: 0.5, gbar: 1, beta: 1, k0: 4 } },
  P34: { solver: 'regimes', drill, params: { b1: 0.1, b2: 0.6, cbar: 1, w: 1.4 } },
  P35: { solver: 'rbcSteady', drill, params: RBC },
  P36: { solver: 'rbcSteady', params: RBC },
  P37: { solver: 'stableRoot', params: { gK: 1.025152, gC: 0.115455, a: [0.5622, -0.23187] } },
  P38: { solver: 'impact', params: { x: 0.01, coef: { Y: 1.26, C: 0.48, N: 0.39, I: 4 } } },
  P39: { solver: 'ar1', params: { rho: 0.979, x: 0.01, t: 1 } },
  P40: { solver: 'power', drill, params: { B: 2, alpha: 0.5, k0: 1 } },
  P41: { solver: 'euler', params: { u: 'sg', cbar: 2, q: 1.1, poor: 3, rich: 6, beta: 0.95, T: 20 } },
  P42: { solver: 'twoUtilities', params: { eta: 0.5, x: 0.1, a: 6, q: 2, c1: 2, c2: 4 } },
  P43: { solver: 'twoCosts', params: { A: 2, alpha: 0.5, beta: 0.5, gamma: 0.5, phi: 0.2, u: 1, kappa: 0.5, k: 1 } },
  P44: { solver: 'brideprice', params: { ...O2, p: [1, 4] } },
  P45: { solver: 'investment', params: { K: 100, Y: 40, C: 28, delta: 0.1 } },
  P46: { solver: 'twoPeriod', params: { ban: true, y0: 3, y1: 9, R: 2, beta: 0.5 } },
  P47: { solver: 'jonesGrowth', params: { n: 0.03, phi: 0.5, z: 0.3, gam: 1.2 } },
  P48: { solver: 'school', params: { nu: 2, dH: 1, gamma: 4, h: [0.25, 1] } },
  P49: { solver: 'ar1', params: { rho: 0.8, x: 0.01, t: 2, si: 0.2, c: 0.005, i: 0.03 } },
  P50: { solver: 'twins', params: { alpha: 0.5, delta: 0.1, s: 0.2, beta: 1 / 1.15 } },
};

export const isDrill = (id) => !!PROBLEM_SOLVER[id]?.drill;
export const solveProblem = (id) => { const m = PROBLEM_SOLVER[id]; return m && !m.drill ? SOLVERS[m.solver].solve(m.params) : null; };
/** The solver run on the pack's own numbers, drills included (used by tests). */
export const reference = (id) => { const m = PROBLEM_SOLVER[id]; return SOLVERS[m.solver].solve(m.params); };

/** A numeric variant: new parameters from the seed, a generated statement and its solution. */
export function variant(id, seed) {
  const m = PROBLEM_SOLVER[id];
  if (!m) return null;
  const S = SOLVERS[m.solver], params = S.vary(rng(seed), m.params);
  return { id: `${id}~${seed}`, base: id, seed, params, statement: S.statement(params), ...S.solve(params) };
}
