// Real business cycle model (chapter 9): steady state, log-linear policy functions, impulse responses.
export function steady({ alpha, beta, delta, N = 1 / 3, eta = 1, phi = 1 }) {
  const Rk = 1 / beta - 1 + delta, kn = (alpha / Rk) ** (1 / (1 - alpha));
  const w = (1 - alpha) * kn ** alpha, K = kn * N, Y = kn ** alpha * N, I = delta * K, C = Y - I;
  return { Rk, kn, w, K, Y, I, C, theta: w / (C ** eta * N ** phi), invShare: I / Y };
}
/** Solves C = aK + bA, K' = pK + qA (log deviations) with the stable root of the Euler quadratic. */
export function policy({ alpha, beta, delta, eta = 1, phi = 1, rho }) {
  const { Rk } = steady({ alpha, beta, delta });
  const pA = (1 + phi) / (alpha + phi), pK = alpha * pA, pC = ((1 - alpha) * eta) / (alpha + phi);
  const YK = Rk / alpha, CK = YK - delta;
  const gK = 1 - delta + YK * pK, gA = YK * pA, gC = YK * pC + CK, x = beta * Rk;
  // eta a = p [ (eta + x pC) a + x (1 - pK) ],  p = gK - gC a
  const m = eta + x * pC, z = x * (1 - pK);
  const qa = -gC * m, qb = gK * m - gC * z - eta, qc = gK * z, d = Math.sqrt(qb * qb - 4 * qa * qc);
  const roots = [(-qb - d) / (2 * qa), (-qb + d) / (2 * qa)].map((a) => ({ a, p: gK - gC * a }));
  const { a, p } = roots.find((r) => Math.abs(r.p) < 1);
  // eta b = m (a q + b rho) + z q - x pA rho,  q = gA - gC b
  const b = (m * a * gA + z * gA - x * pA * rho) / (eta - m * rho + (m * a + z) * gC);
  const q = gA - gC * b;
  const Y = [pK - pC * a, pA - pC * b], N = [(Y[0] - eta * a) / (1 + phi), (Y[1] - eta * b) / (1 + phi)];
  const YI = YK / delta, CI = CK / delta;
  return {
    gK, gA, gC, roots, a, b, p, q,
    coef: { Y, C: [a, b], N, I: [YI * Y[0] - CI * a, YI * Y[1] - CI * b], w: [Y[0] - N[0], Y[1] - N[1]], R: [Y[0] - 1, Y[1]] },
  };
}
export function irf(P, { shock = 0.01, T = 80 } = {}) {
  const S = policy(P);
  let K = 0, A = shock;
  const out = { A: [], K: [] };
  for (const v of Object.keys(S.coef)) out[v] = [];
  for (let t = 0; t <= T; t++) {
    out.A.push(A); out.K.push(K);
    for (const [v, [ck, ca]] of Object.entries(S.coef)) out[v].push(ck * K + ca * A);
    K = S.p * K + S.q * A; A *= P.rho;
  }
  return out;
}
