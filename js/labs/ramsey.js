// Ramsey phase diagram in exact discrete time (chapter 4).
import * as m from '../models/ramsey.js';
import { makeLab, frame, clipped, polyline, line, point, sample, niceMax, f } from './kit.js';

const base = { alpha: 0.3, beta: 0.96, delta: 0.05, sigma: 2, start: 0.5, dev: 0 };
export const mount = makeLab({
  presets: {
    ok: { name: 'Đúng saddle', set: base, why: 'Mục 4.16.2: α = 0.3, β = 0.96, δ = 0.05, σ = 2, xuất phát từ một nửa k*.' },
    high: { name: 'Tiêu quá nhiều', set: { ...base, dev: 5.7 }, why: 'Hình 4.4: c₀ ≈ 1.105 cao hơn saddle path, vốn cạn sau 16 kỳ.' },
    low: { name: 'Tiêu quá ít', set: { ...base, dev: -5.8 }, why: 'Hình 4.4: c₀ ≈ 0.985 thấp hơn saddle path, vốn vượt Golden Rule.' },
    log: { name: 'δ = 1, log', set: { alpha: 0.3, beta: 0.95, delta: 1, sigma: 1, start: 0.1, dev: 0 }, why: 'Mục 4.16.3: tiết kiệm tối ưu là αβ = 28.5% sản lượng mọi kỳ.' },
  },
  specs: [
    { k: 'dev', label: 'c₀ lệch khỏi saddle path (%)', min: -15, max: 15, step: 0.1, fmt: (v) => `${f(v, 1)}%` }, { k: 'start', label: 'k₀ so với k*', min: 0.1, max: 2.2, step: 0.05, fmt: (v) => `${f(v)} k*` },
    { k: 'beta', label: 'Kiên nhẫn β', min: 0.9, max: 0.99, step: 0.005, fmt: (v) => f(v, 3) }, { k: 'sigma', label: 'σ (IES = 1/σ)', min: 0.5, max: 6, step: 0.1 }, { k: 'alpha', label: 'α', min: 0.2, max: 0.5, step: 0.01 }, { k: 'delta', label: 'Khấu hao δ', min: 0.03, max: 1, step: 0.01 },
  ],
  plots: [{ label: 'Giản đồ pha Ramsey', H: 440 }, { label: 'Tiêu dùng và vốn theo thời gian, so với trạng thái dừng', H: 230 }],
  legendItems: [['l-blue', 'Δk = 0'], ['l-ink', 'Δc = 0'], ['l-green', 'Saddle path', true], ['l-orange', 'Đường đi từ c₀ đã chọn']],
  notices: ['Vốn không nhảy được, tiêu dùng nhảy được. Bài toán là chọn <b>đúng một</b> c₀ cho mỗi k₀.', 'Phương trình Euler vẫn đúng ở cả ba đường. Chỉ TVC và tính khả thi loại hai đường sai.', 'Kéo β: k* di chuyển. Kéo σ: k* đứng yên, chỉ độ dốc saddle path và tốc độ hội tụ đổi.'],
  draw(S, ui) {
    const E = m.steady(S), k0 = S.start * E.k, cs = m.saddleC(k0, S), c0 = cs * (1 + S.dev / 100), run = m.simulate(k0, c0, S, 60);
    const X = niceMax(Math.min(E.kGR * 1.1, Math.max(E.k * 2.4, k0 * 1.15))), ymax = Math.max(m.nullK(Math.min(X, E.kGR), S), E.c) * 1.35, F = frame({ H: 440, x: [0, X], y: [0, niceMax(ymax)], xLabel: 'k', yLabel: 'c' });
    let g = line(E.k, 0, E.k, ymax * 2, 'l-ink', F.sx, F.sy) + polyline(sample((k) => m.nullK(k, S), X / 4000, X, 300), 'l-blue', F.sx, F.sy) + polyline(m.saddlePath(S, X / 60, X, 44), 'l-green dash', F.sx, F.sy);
    if (E.kGR < X) g += line(E.kGR, 0, E.kGR, m.nullK(E.kGR, S), 'l-thin dash', F.sx, F.sy) + point(E.kGR, m.nullK(E.kGR, S), 'p-open', 'Golden Rule', `k = ${f(E.kGR)}`, F.sx, F.sy, -40, -12);
    g += polyline(run.map((x) => [x.k, x.c]), 'l-orange', F.sx, F.sy) + run.slice(1, 30).map((x) => `<circle class="p-orange" cx="${F.sx(x.k).toFixed(1)}" cy="${F.sy(x.c).toFixed(1)}" r="2.4"/>`).join('');
    g += point(E.k, E.c, 'p-ink', 'Dừng', `(${f(E.k)}, ${f(E.c)})`, F.sx, F.sy, 9, 18) + point(k0, c0, 'p-orange', 'k₀, c₀', `(${f(k0)}, ${f(c0, 3)})`, F.sx, F.sy, 9, 18);
    ui.plot(0, clipped(F, `${ui.id}a`, g));
    const T = 60, rel = run.map((x, t) => [t, x.k / E.k, x.c / E.c]), hi = niceMax(Math.min(4, Math.max(1.2, ...rel.map((r) => Math.max(r[1], r[2])) ) * 1.03)), H = frame({ H: 230, x: [0, T], y: [0, hi], xLabel: 'kỳ', yLabel: 'tỷ lệ so với trạng thái dừng' });
    ui.plot(1, clipped(H, `${ui.id}b`, line(0, 1, T, 1, 'l-thin', H.sx, H.sy) + polyline(rel.map((r) => [r[0], r[1]]), 'l-blue', H.sx, H.sy) + polyline(rel.map((r) => [r[0], r[2]]), 'l-orange', H.sx, H.sy)));
    const L = m.local(S), end = run.at(-1), dead = run.length <= T, over = run.some((x) => x.k > E.kGR) && k0 < E.kGR;
    ui.read([['k*, c*', `${f(E.k, 4)}, ${f(E.c, 4)}`], ['Vốn Golden Rule', f(E.kGR, 3)], ['c₀ trên saddle', f(cs, 4)], ['c₀ đã chọn', f(c0, 4)], ['Kết cục', dead ? `hết vốn sau ${run.length - 1} kỳ` : over ? 'vốn vượt Golden Rule' : Math.abs(end.k / E.k - 1) < 0.1 ? 'về trạng thái dừng' : 'chưa ngã ngũ sau 60 kỳ', dead || over ? 'warn' : 'ok'], ['Trị riêng', `${f(L.stable, 4)} và ${f(L.unstable, 4)}`]]);
  },
});
