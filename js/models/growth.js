// Endogenous growth (chapter 7): Romer varieties, Jones semi-endogenous growth, Schumpeterian ladder.
export function romer({ alpha, theta, L, rho, delta = 0.06 }) {
  const interior = alpha * theta * L > rho;
  const g = interior ? (alpha * theta * L - rho) / (1 + alpha + rho) : 0;
  const LR = g / theta, LY = L - LR;
  const r = interior ? rho + (1 + rho) * g : rho;
  const x = LY * (alpha ** 2 / (r + delta)) ** (1 / (1 - alpha)), y = LY ** (1 - alpha) * x ** alpha;
  return { interior, g, LR, LY, r, x, y, inv: (g + delta) * x, c: y - (g + delta) * x };
}
export const jones = ({ n, phi }) => ({ g: (1 + n) ** (1 / (1 - phi)) - 1, approx: n / (1 - phi) });
/** Growth of ideas in Jones from any starting stock: g_t = theta N^(phi-1) L_R. */
export function jonesPath({ n, phi, g0, T = 80 }) {
  const out = [g0];
  for (let t = 0; t < T; t++) out.push(out[t] * (1 + out[t]) ** (phi - 1) * (1 + n));
  return out;
}
export function schumpeter({ alpha, gamma, lambda, L, rho }) {
  const D = alpha + gamma * (1 - alpha);
  const zRaw = (lambda * L * gamma * (1 - alpha) - alpha * rho) / D;
  const Lx = (alpha * (rho + lambda * L)) / (lambda * D);
  const ok = zRaw >= 0 && zRaw <= 1 && Lx <= L;
  const z = Math.min(1, Math.max(0, zRaw));
  return { z: zRaw, Lx, ok, gLog: z * Math.log(gamma), gSimple: z * (gamma - 1), profit: alpha * (1 - alpha) * Lx ** alpha, w: alpha ** 2 * Lx ** (alpha - 1), V: (alpha * (1 - alpha) * Lx ** alpha * (1 + rho)) / (rho + z) };
}
