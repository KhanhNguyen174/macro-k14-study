// Diamond OLG (chapter 6): benchmark, debt, contraception (time or goods cost), bride price.
export function diamond({ A = 1, alpha, beta, n, delta }) {
  const B = (beta * (1 - alpha) * A) / ((1 + beta) * (1 + n));
  const k = B ** (1 / (1 - alpha)), y = A * k ** alpha, w = (1 - alpha) * y, r = alpha * A * k ** (alpha - 1);
  const R = 1 + r - delta, c = w / (1 + beta), s = beta * c;
  const kGR = ((alpha * A) / (n + delta)) ** (1 / (1 - alpha));
  return { B, k, y, w, r, R, c, s, d: R * s, kGR, over: k > kGR };
}
/** Transition k -> k' with constant debt per young worker b, financed as in §6.12.5. */
export function debtMap(k, { A = 1, alpha, beta, n, delta, b = 0 }) {
  const w = (1 - alpha) * A * k ** alpha, tau = (alpha * A * k ** (alpha - 1) - delta - n) * b;
  return ((beta / (1 + beta)) * (w - tau)) / (1 + n) - b;
}
/** Goods left for consumption per young worker when capital stays at k. */
export const sustainable = (k, { A = 1, alpha, n, delta }) => A * k ** alpha - (n + delta) * k;
export function goldenDebt(P) {
  const { kGR } = diamond(P);
  return ((P.beta / (1 + P.beta)) * (1 - P.alpha) * (P.A ?? 1) * kGR ** P.alpha) / (1 + P.n) - kGR; // tax is zero at the Golden Rule
}

/**
 * Contraception. cost 'time': a child takes a share phi of working time (main exam);
 * 'goods': it costs phi*w in goods (version 1). k is capital per young person.
 */
export function contraception({ A, alpha, beta, gamma, phi, u, kappa, cost = 'time' }) {
  const H = 1 - phi * (1 - kappa) * u;
  if (!(H > 0)) return { feasible: false, H };
  const D = 1 + beta + gamma, nd = (gamma * H) / (phi * D), n = nd + (1 - kappa) * u;
  const h = cost === 'time' ? 1 - phi * n : 1;
  const wage = (k) => (1 - alpha) * A * (k / h) ** alpha;
  const saving = (k) => (beta * H * wage(k)) / D;
  const map = (k) => saving(k) / n;
  const k = ((beta * H * (1 - alpha) * A) / (D * n * h ** alpha)) ** (1 / (1 - alpha));
  return { feasible: true, H, D, nd, n, h, k, kTilde: k / h, w: wage(k), s: saving(k), map, wage };
}
/** Bride price: cost p f + n^2/f; capital jumps to its steady state after one period. */
export function bride({ A, alpha, beta, gamma, p }) {
  const D = 1 + beta + gamma, k = (2 * beta * Math.sqrt(p)) / gamma, w = (1 - alpha) * A * k ** alpha;
  const n = (gamma * w) / (2 * D * Math.sqrt(p)), f = n / Math.sqrt(p);
  return { D, k, w, n, f, s: (beta * w) / D, wBar: (2 * D * p) / gamma, poly: f > 1 };
}
