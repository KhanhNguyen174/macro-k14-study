// Two-period choice (chapter 5) and the technology-adoption problem (chapters 5 and 8).
/** CRRA (sigma = 1: log). `limit` = largest debt allowed (Infinity: free borrowing). */
export function solve({ y0, y1, beta, R, sigma = 1, limit = Infinity }) {
  const W = y0 + y1 / R, q = (beta * R) ** (1 / sigma);
  const u0 = W / (1 + q / R);
  const free = { c0: u0, c1: q * u0, a: y0 - u0 };
  const binds = free.a < -limit - 1e-12;
  const a = binds ? -limit : free.a;
  return { W, q, free, binds, c0: y0 - a, c1: y1 + R * a, a };
}
export const utility = (c0, c1, { beta, sigma = 1 }) => {
  const u = (c) => (Math.abs(sigma - 1) < 1e-9 ? Math.log(c) : (c ** (1 - sigma) - 1) / (1 - sigma));
  return u(c0) + beta * u(c1);
};
/** c1 on the indifference curve of level U at c0. */
export function indifference(c0, U, { beta, sigma = 1 }) {
  if (Math.abs(sigma - 1) < 1e-9) return Math.exp((U - Math.log(c0)) / beta);
  const v = ((U - (c0 ** (1 - sigma) - 1) / (1 - sigma)) / beta) * (1 - sigma) + 1;
  return v > 0 ? v ** (1 / (1 - sigma)) : NaN;
}
export function adoption({ beta, gamma, a, lambda, k0 }) {
  const crit = (lambda * (1 + beta)) / (a * beta * gamma), S = gamma * k0;
  if (k0 <= crit) { const k1 = (beta * S) / (1 + beta); return { crit, adopt: false, ke: 0, k1, c0: S - k1, c1: gamma * k1 }; }
  const c0 = (S + lambda / a) / (1 + 2 * beta), k1 = beta * c0, ke = (beta * c0) / lambda - 1 / a;
  return { crit, adopt: true, ke, k1, c0, c1: gamma * k1 * (1 + a * ke) };
}
