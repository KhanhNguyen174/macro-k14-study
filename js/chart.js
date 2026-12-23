// The chart of the Ramsey phase plane, computed from the model with the parameters of §4.16.2.
// Depth at (k, c) = periods until a plan that starts there fails: above the saddle path
// capital runs out, below it capital passes the Golden Rule stock. The saddle path is the
// channel that never fails. Everything drawn here comes from js/models/ramsey.js.
import { steady, step, saddlePath, nullK, resources } from './models/ramsey.js';

export const P = { alpha: 0.3, beta: 0.96, delta: 0.05, sigma: 2 };
const S = steady(P);
const f = (v, d = 2) => v.toFixed(d);

/** Follow a plan until it fails or `max` periods pass. */
export function voyage(k0, c0, max = 90) {
  const pts = [[k0, c0]];
  let k = k0, c = c0;
  for (let t = 1; t <= max; t++) {
    const s = step(k, c, P);
    if (!s) return { pts, end: 'empty', t: t - 1 }; // t - 1 = last period the plan could pay for
    if (s.k > S.kGR && s.k > k && s.c < nullK(s.k, P)) { pts.push([s.k, s.c]); return { pts, end: 'golden', t }; }
    k = s.k; c = s.c; pts.push([k, c]);
    if (Math.abs(k - S.k) < 0.12 && Math.abs(c - S.c) < 0.012) return { pts, end: 'arrive', t };
  }
  return { pts, end: 'time', t: max };
}

/** Capital after T periods, or -1 when it has run out. */
function capitalAt(k0, c0, T) {
  let k = k0, c = c0;
  for (let t = 0; t < T; t++) { const s = step(k, c, P); if (!s) return -1; k = s.k; c = s.c; }
  return k;
}
/** Lowest c above the saddle path that empties the economy within T periods. */
function upper(k, cs, T) {
  let lo = cs, hi = resources(k, P);
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (capitalAt(k, m, T) < 0) hi = m; else lo = m; }
  return hi;
}
/** Highest c below the saddle path that leaves capital above the Golden Rule after T periods. */
function lower(k, cs, T) {
  if (capitalAt(k, 1e-6, T) < S.kGR) return 0;
  let lo = 1e-6, hi = cs;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (capitalAt(k, m, T) > S.kGR) lo = m; else hi = m; }
  return lo;
}

/** Initial consumption that reaches the steady state from k0, by bisection on the outcome. */
export function channel(k0) {
  let lo = 0, hi = resources(k0, P);
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2, { end } = voyage(k0, m, 400);
    if (end === 'arrive') return m;
    if (end === 'empty') hi = m; else lo = m;
  }
  return (lo + hi) / 2;
}

const BANDS = [[34, 'd3'], [22, 'd2'], [14, 'd1'], [8, 'land']];
let cached = null;
function survey(kMax) {
  if (cached?.kMax === kMax) return cached;
  const N = 56, ks = Array.from({ length: N + 1 }, (_, i) => 0.12 + ((kMax - 0.12) * i) / N);
  const saddle = saddlePath(P, 0.12, kMax, N);
  const bands = BANDS.map(([T, cls]) => ({ T, cls, up: ks.map((k, i) => [k, upper(k, saddle[i][1], T)]), dn: ks.map((k, i) => [k, lower(k, saddle[i][1], T)]) }));
  return (cached = { kMax, ks, saddle, bands });
}

/** Mounts the chart. `view`: {k:[a,b], c:[a,b], W, H}. Returns {plot(k0,c0), destroy()}. */
export function mountChart(root, view, { onVoyage = () => {}, start = [2.72, null] } = {}) {
  const { k: [k0, k1], c: [c0, c1], W, H } = view;
  const M = 22, L = M, R = W - M, T = M, B = H - M;
  const sx = (k) => L + ((k - k0) / (k1 - k0)) * (R - L), sy = (c) => B - ((c - c0) / (c1 - c0)) * (B - T);
  const D = survey(k1);
  const path = (pts) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${sx(a).toFixed(1)} ${sy(b).toFixed(1)}`).join('');
  const area = (pts, edge) => `${path(pts)}L${sx(pts.at(-1)[0]).toFixed(1)} ${edge}L${sx(pts[0][0]).toFixed(1)} ${edge}Z`;
  let g = `<rect class="deep" x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>`;
  for (const b of D.bands) g += `<path class="${b.cls}" d="${area(b.up, T - 400)}"/><path class="${b.cls}" d="${area(b.dn, B + 400)}"/>`;
  // nullclines
  const nk = Array.from({ length: 80 }, (_, i) => { const k = 0.02 + (k1 * i) / 79; return [k, nullK(k, P)]; });
  g += `<path class="null" d="${path(nk)}"/><line class="null" x1="${sx(S.k)}" y1="${sy(view.cTop ?? c1)}" x2="${sx(S.k)}" y2="${B}"/>`;
  g += `<path class="fairway" d="${path(D.saddle)}"/>`;
  const kc = k0 + (k1 - k0) * (view.label ?? 0.7), iL = D.ks.findIndex((k) => k >= kc);
  const [a0, a1] = [D.saddle[iL], D.saddle[Math.min(iL + 6, D.saddle.length - 1)]];
  const ang = (Math.atan2(sy(a1[1]) - sy(a0[1]), sx(a1[0]) - sx(a0[0])) * 180) / Math.PI;
  // soundings: periods until failure, on a staggered grid
  let n = '';
  const dx = view.dx || 62, dy = view.dy || 44;
  for (let j = 0, y = B - 24; y > T + 14; y -= dy, j++) for (let x = L + 26 + (j % 2 ? dx / 2 : 0); x < R - 16; x += dx) {
    const k = k0 + ((x - L) / (R - L)) * (k1 - k0), c = c0 + ((B - y) / (B - T)) * (c1 - c0);
    if (k < 0.15 || c < 0.05) continue;
    const v = voyage(k, c, 99);
    if (v.end === 'arrive' || v.end === 'time' || v.t < 3) continue;
    if (Math.abs(x - sx(S.k)) < 16 || Math.abs(y - sy(nullK(k, P))) < 13) continue;
    if (view.keep?.(x, y)) continue;
    if (x > sx(a0[0]) - 12 && x < sx(a0[0]) + 84 && Math.abs(y - (sy(a0[1]) - 20)) < 22) continue; // the path's name
    n += `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}">${v.t}</text>`;
  }
  g += `<g class="sound">${n}</g>`;
  g += `<g class="name"><text x="${sx(S.k) + 8}" y="${sy(view.cTop ?? c1) + 18}">Δc = 0</text><text x="${R - 10}" y="${sy(nullK(k1, P)) + 18}" text-anchor="end">Δk = 0</text></g>`;
  g += `<text class="fair-name" transform="translate(${sx(a0[0]).toFixed(1)} ${(sy(a0[1]) - 9).toFixed(1)}) rotate(${ang.toFixed(1)})">saddle path</text>`;
  // neatline: graduated border that doubles as both axes
  let nl = '';
  const uk = view.uk || 1, uc = view.uc || 0.25;
  for (let k = Math.ceil(k0 / uk) * uk, i = 0; k < k1 - 1e-9; k += uk, i++) {
    const w = sx(Math.min(k + uk, k1)) - sx(k);
    if (i % 2 === 0) nl += `<rect x="${sx(k)}" y="${B + 3}" width="${w}" height="4"/><rect x="${sx(k)}" y="${T - 7}" width="${w}" height="4"/>`;
    if (i && i % 2 === 0) nl += `<text x="${sx(k)}" y="${B + 19}" text-anchor="middle">${k}</text>`;
  }
  for (let c = Math.ceil(c0 / uc) * uc, i = 0; c < c1 - 1e-9; c += uc, i++) {
    const h = sy(c) - sy(Math.min(c + uc, c1));
    if (i % 2 === 0) nl += `<rect x="${L - 7}" y="${sy(c) - h}" width="4" height="${h}"/><rect x="${R + 3}" y="${sy(c) - h}" width="4" height="${h}"/>`;
    if (i && i % 2 === 0) nl += `<text x="${L - 11}" y="${sy(c)}" transform="rotate(-90 ${L - 11} ${sy(c)})" text-anchor="middle">${f(c, 1)}</text>`;
  }
  const id = `cc${Math.random().toString(36).slice(2, 7)}`;
  root.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Hải đồ mặt phẳng pha Ramsey: trục ngang là vốn k, trục dọc là tiêu dùng c. Các con số là số kỳ trước khi kế hoạch thất bại.">
    <clipPath id="${id}"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/></clipPath>
    <g clip-path="url(#${id})">${g}<g class="course"></g></g>
    <rect class="frame" x="${L}" y="${T}" width="${R - L}" height="${B - T}"/><rect class="frame outer" x="${L - 10}" y="${T - 10}" width="${R - L + 20}" height="${B - T + 20}"/>
    <g class="neat">${nl}</g>
    <g class="port"><circle cx="${sx(S.k)}" cy="${sy(S.c)}" r="11"/><circle class="in" cx="${sx(S.k)}" cy="${sy(S.c)}" r="4"/></g></svg>`;
  const svg = root.querySelector('svg'), layer = svg.querySelector('.course');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  function plot(a, b, animate = true) {
    cancelAnimationFrame(raf);
    const v = voyage(a, b);
    const xy = v.pts.map(([k, c]) => [sx(k), sy(c)]);
    layer.innerHTML = `<path class="trail"/><g class="ticks"></g><circle class="origin" cx="${xy[0][0]}" cy="${xy[0][1]}" r="6"/><circle class="ship" r="5"/>`;
    const trail = layer.querySelector('.trail'), tk = layer.querySelector('.ticks'), ship = layer.querySelector('.ship');
    const show = (n) => {
      const vis = xy.slice(0, n + 1);
      trail.setAttribute('d', vis.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''));
      tk.innerHTML = vis.slice(1, -1).map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8"/>`).join('');
      ship.setAttribute('cx', vis.at(-1)[0]); ship.setAttribute('cy', vis.at(-1)[1]);
      ship.classList.toggle('lost', n >= xy.length - 1 && v.end !== 'arrive' && v.end !== 'time');
    };
    onVoyage({ ...v, k0: a, c0: b });
    if (calm || !animate) return show(xy.length - 1);
    const t0 = performance.now(), per = Math.min(90, 2200 / xy.length);
    const tick = (now) => { const n = Math.max(0, Math.min(xy.length - 1, Math.floor((now - t0) / per))); show(n); if (n < xy.length - 1 && svg.isConnected) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  const at = (e) => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    if (p.x < L || p.x > R || p.y < T || p.y > B) return null;
    return [Math.max(0.15, k0 + ((p.x - L) / (R - L)) * (k1 - k0)), Math.max(0.03, c0 + ((B - p.y) / (B - T)) * (c1 - c0))];
  };
  let drag = false;
  svg.addEventListener('pointerdown', (e) => { const p = at(e); if (!p) return; drag = e.pointerType === 'mouse'; plot(...p, !drag); });
  svg.addEventListener('pointermove', (e) => { if (!drag) return; const p = at(e); if (p) plot(...p, false); });
  const up = () => { drag = false; };
  window.addEventListener('pointerup', up);
  const saddleAt = channel;
  plot(start[0], start[1] ?? saddleAt(start[0]));
  return { plot, saddleAt, steady: S, fit: () => svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'), destroy: () => { cancelAnimationFrame(raf); window.removeEventListener('pointerup', up); } };
}
