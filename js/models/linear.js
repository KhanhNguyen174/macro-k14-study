// Linear dynamics (chapter 2): x' = a + b x, and two-dimensional systems by eigenvalues.
export function map1({ a, b }) {
  const x = Math.abs(1 - b) < 1e-12 ? null : a / (1 - b);
  const kind = Math.abs(b) < 1 ? 'stable' : Math.abs(Math.abs(b) - 1) < 1e-12 ? 'edge' : 'unstable';
  return { x, kind, alternates: b < 0 };
}
/** Eigenvalues and eigenvectors of [[a,b],[c,d]]; real ones ordered from small to large. */
export function eigen([[a, b], [c, d]]) {
  const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
  if (disc < 0) return { tr, det, complex: true, re: tr / 2, im: Math.sqrt(-disc) / 2 };
  const vec = (l) => (Math.abs(b) > 1e-12 ? [1, (l - a) / b] : Math.abs(c) > 1e-12 ? [(l - d) / c, 1] : Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1]);
  const l = [(tr - Math.sqrt(disc)) / 2, (tr + Math.sqrt(disc)) / 2];
  return { tr, det, complex: false, values: l, vectors: l.map(vec) };
}
export function classify(M) {
  const e = eigen(M);
  if (e.complex) return e.re < 0 ? 'spiral-in' : e.re > 0 ? 'spiral-out' : 'center';
  if (e.det < 0) return 'saddle';
  return e.values[1] < 0 ? 'sink' : e.values[0] > 0 ? 'source' : 'degenerate';
}
/** Labour supply with log utility over consumption and leisure (Lecture 1 exercise). */
export function hours({ alpha, beta, p, w, b }) {
  const l = Math.max(0, (alpha * w - beta * b) / ((alpha + beta) * w));
  return { l, x: (w * l + b) / p, reservation: (beta * b) / alpha };
}
/** Cake-eating with log utility; a share delta rots before eating. */
export const cake = ({ beta, delta = 0, k0 }, T = 3) => { const o = []; let k = k0; for (let t = 0; t < T; t++) { const c = (1 - beta) * (1 - delta) * k, k1 = beta * (1 - delta) * k; o.push({ k, c, k1 }); k = k1; } return o; };
