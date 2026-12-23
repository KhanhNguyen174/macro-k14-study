// Nonlinear one-dimensional maps with thresholds (chapter 8).
/** Human capital: parents maximise ln(h-e) + dH ln(gamma e + nu). */
export const schooling = (h, { nu, dH, gamma }) => { const bar = nu / (dH * gamma); const e = h <= bar ? 0 : (dH * h - nu / gamma) / (1 + dH); return { bar, e, next: Math.log(gamma * e + nu) }; };
export const human = (P) => (h) => schooling(h, P).next;
/** State-dependent patience: saving share s1, then consumption fixed at cbar, then s2. */
export function impatience({ alpha, b1, b2, cbar }) {
  const K = (b) => (((1 + b) * cbar) / (1 - alpha)) ** (1 / alpha), k1 = K(b1), k2 = K(b2);
  const map = (k) => { const w = (1 - alpha) * k ** alpha; return k <= k1 ? (b1 / (1 + b1)) * w : k < k2 ? w - cbar : (b2 / (1 + b2)) * w; };
  return Object.assign(map, { k1, k2 });
}
/** Positive capital externality: k' = s(1-alpha) k^(alpha+gbar). */
export function externality({ alpha, gbar, beta }) {
  const s = beta / (1 + beta), e = alpha + gbar;
  return Object.assign((k) => s * (1 - alpha) * k ** e, { e, threshold: Math.abs(e - 1) < 1e-9 ? null : (s * (1 - alpha)) ** (1 / (1 - e)) });
}

export const slope = (F, x, h = 1e-6) => (F(x + h * Math.max(1e-3, x)) - F(x - h * Math.max(1e-3, x))) / (2 * h * Math.max(1e-3, x));
/** Fixed points of a continuous map on [a, b] by sign changes, with slope and stability. */
export function fixedPoints(F, a, b, n = 4000) {
  const out = [], D = (x) => F(x) - x;
  let x0 = a, d0 = D(a);
  for (let i = 1; i <= n; i++) {
    const x1 = a + ((b - a) * i) / n, d1 = D(x1);
    if (d0 === 0 || d0 * d1 < 0) {
      let lo = x0, hi = x1;
      if (d0 === 0) hi = lo; else for (let j = 0; j < 60; j++) { const m = (lo + hi) / 2; if (D(lo) * D(m) <= 0) hi = m; else lo = m; }
      const x = (lo + hi) / 2, m = slope(F, x);
      if (!out.length || Math.abs(out.at(-1).x - x) > (b - a) * 1e-4) out.push({ x, slope: m, stable: Math.abs(m) < 1 });
    }
    x0 = x1; d0 = d1;
  }
  return out;
}
export function orbit(F, x0, T = 40) { const o = [x0]; for (let t = 0; t < T; t++) { const x = F(o[t]); if (!Number.isFinite(x) || Math.abs(x) > 1e9) break; o.push(x); } return o; }
/** Points of the cobweb x0 -> F(x0) -> ... for drawing. */
export const cobweb = (o) => o.slice(0, -1).flatMap((x, i) => [[x, i ? x : 0], [x, o[i + 1]], [o[i + 1], o[i + 1]]]);
