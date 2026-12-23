// Ramsey–Cass–Koopmans in exact discrete time (chapter 4). Production A k^alpha.
// Utility: crra {sigma}, sg (Stone–Geary) {cbar}, cara {eta}, quad {a, b}.
export const output = (k, { A = 1, alpha }) => A * k ** alpha;
export const mpk = (k, { A = 1, alpha }) => alpha * A * k ** (alpha - 1);
export const grossReturn = (k, P) => mpk(k, P) + 1 - P.delta;
export const resources = (k, P) => output(k, P) + (1 - P.delta) * k;
/** Capital nullcline: consumption that keeps capital constant. */
export const nullK = (k, P) => output(k, P) - P.delta * k;

export function steady(P) {
  const { A = 1, alpha, beta, delta } = P;
  const k = ((alpha * A) / (1 / beta - 1 + delta)) ** (1 / (1 - alpha));
  const y = output(k, P);
  return { k, y, c: y - delta * k, kGR: ((alpha * A) / delta) ** (1 / (1 - alpha)) };
}

export const UTIL = {
  crra: { ies: (c, { sigma }) => 1 / sigma, next: (c, q, { sigma }) => c * q ** (1 / sigma), ok: (c) => c > 0 },
  sg: { ies: (c, { cbar }) => 1 - cbar / c, next: (c, q, { cbar }) => cbar + q * (c - cbar), ok: (c, { cbar }) => c > cbar },
  cara: { ies: (c, { eta }) => 1 / (eta * c), next: (c, q, { eta }) => c + Math.log(q) / eta, ok: (c) => c > 0 },
  quad: { ies: (c, { a, b }) => a / (b * c) - 1, next: (c, q, { a, b }) => a / b - (a / b - c) / q, ok: (c, { a, b }) => c > 0 && c < a / b },
};

/** One period: capital from the resource constraint, consumption from the Euler equation. */
export function step(k, c, P, u = 'crra') {
  const k1 = resources(k, P) - c;
  if (!(k1 > 0)) return null;
  return { k: k1, c: UTIL[u].next(c, P.beta * grossReturn(k1, P), P) };
}
export function simulate(k0, c0, P, T = 80, u = 'crra') {
  const out = [{ k: k0, c: c0 }];
  for (let t = 0; t < T; t++) {
    const s = step(out[t].k, out[t].c, P, u);
    if (!s || !UTIL[u].ok(s.c, P)) break;
    out.push(s);
  }
  return out;
}

/** Initial consumption on the saddle path, by bisection on "capital overshoots / turns back". */
export function saddleC(k0, P, u = 'crra') {
  const S = steady(P);
  if (Math.abs(k0 - S.k) < 1e-10) return S.c;
  const below = k0 < S.k;
  let lo = u === 'sg' ? P.cbar : 0, hi = resources(k0, P);
  if (u === 'quad') hi = Math.min(hi, P.a / P.b);
  for (let i = 0; i < 70; i++) {
    const c0 = (lo + hi) / 2;
    let k = k0, c = c0, high = null;
    for (let t = 0; t < 600 && high === null; t++) {
      const s = step(k, c, P, u);
      if (!s) { high = true; break; }
      if (!UTIL[u].ok(s.c, P)) { high = u === 'quad' ? s.c < P.a / P.b : false; break; }
      if (below) { if (s.k > S.k) high = false; else if (s.k <= k) high = true; }
      else if (s.k < S.k) high = true; else if (s.k >= k) high = false;
      k = s.k; c = s.c;
    }
    if (high === null) return c0;
    if (high) hi = c0; else lo = c0;
  }
  return (lo + hi) / 2;
}
export const saddlePath = (P, kMin, kMax, n = 48, u = 'crra') => Array.from({ length: n + 1 }, (_, i) => { const k = kMin + ((kMax - kMin) * i) / n; return [k, saddleC(k, P, u)]; });

/** Jacobian at the steady state (CRRA) and its two eigenvalues. */
export function local(P) {
  const S = steady(P), a = 1 / P.beta, f2 = P.alpha * (P.alpha - 1) * (P.A ?? 1) * S.k ** (P.alpha - 2);
  const b = (P.beta * S.c * f2) / P.sigma, tr = a + 1 - b, d = Math.sqrt(tr * tr - 4 * a);
  return { J: [[a, -1], [a * b, 1 - b]], stable: (tr - d) / 2, unstable: (tr + d) / 2 };
}
/** One-time transfer T at R = 1/beta: free borrowing smooths it, a binding limit spends it all. */
export const transfer = (T, beta, constrained = false) => (constrained ? { dc: T, ds: 0 } : { dc: (1 - beta) * T, ds: beta * T });
