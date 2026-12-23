// Solow–Swan (chapter 3). All stocks are per effective worker; g = 0 gives the per-worker model.
/** Break-even investment per unit of capital, exact in discrete time: n + g + ng + δ. */
export const breakEven = ({ n = 0, g = 0, delta }) => n + g + n * g + delta;
export const growthFactor = ({ n = 0, g = 0 }) => (1 + n) * (1 + g);

/** CES with elasticity sigma (1 = Cobb–Douglas) and capital weight alpha. */
export function f(k, { alpha, sigma = 1 }) {
  if (Math.abs(sigma - 1) < 1e-9) return k ** alpha;
  const rho = (sigma - 1) / sigma;
  if (k <= 0) return rho > 0 ? (1 - alpha) ** (1 / rho) : 0;
  return (alpha * k ** rho + 1 - alpha) ** (1 / rho);
}

/** Positive finite steady state, or null when saving never meets break-even investment. */
export function steady(P) {
  const { s, alpha, sigma = 1 } = P, phi = breakEven(P);
  let k;
  if (Math.abs(sigma - 1) < 1e-9) k = (s / phi) ** (1 / (1 - alpha));
  else {
    const rho = (sigma - 1) / sigma, d = (phi / s) ** rho - alpha;
    if (d <= 1e-12) return null;
    k = ((1 - alpha) / d) ** (1 / rho);
  }
  const y = f(k, P);
  return { k, y, c: (1 - s) * y, i: s * y };
}

export function golden({ alpha, ...P }) {
  const phi = breakEven(P), k = (alpha / phi) ** (1 / (1 - alpha)), y = k ** alpha;
  return { k, y, c: y - phi * k, s: alpha };
}

export const next = (k, P) => (P.s * f(k, P) + (1 - P.delta) * k) / growthFactor(P);
export function path(k0, P, T = 60) {
  const out = [k0];
  for (let t = 0; t < T; t++) out.push(next(out[t], P));
  return out;
}
/** Local speed of convergence (share of the gap closed each period) and the half-life, Cobb–Douglas. */
export function convergence(P) {
  const lambda = ((1 - P.alpha) * breakEven(P)) / growthFactor(P);
  return { lambda, half: Math.log(2) / -Math.log(1 - lambda) };
}
/** Growth accounting: TFP growth, its share of output growth, labour-augmenting growth. */
export function accounting({ gY, gK, gL, alpha }) {
  const gZ = gY - alpha * gK - (1 - alpha) * gL;
  return { gZ, share: gZ / gY, gA: gZ / (1 - alpha) };
}
