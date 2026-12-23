// Solow–Swan (chapter 3): diagram, Golden Rule, CES, transition.
import * as m from '../models/solow.js';
import { makeLab, frame, clipped, polyline, line, point, sample, niceMax, f } from './kit.js';

export const mount = makeLab({
  presets: {
    cased: { name: 'Slide 47', set: { alpha: 1 / 3, s: 0.2, n: 0.02, g: 0.02, delta: 0.05, sigma: 1, k0: 0.5 }, why: 'Mục 3.15.A: α = 1/3, s = 0.20, n = g = 0.02, δ = 0.05.' },
    s30: { name: 's = 0.30', set: { alpha: 1 / 3, s: 0.3, n: 0.02, g: 0.02, delta: 0.05, sigma: 1, k0: 3.29 }, why: 'Mục 3.15.A, bước 5: tăng tiết kiệm từ trạng thái dừng cũ 3.29.' },
    ces2: { name: 'CES σ = 2', set: { alpha: 0.3, s: 0.2, n: 0.01, g: 0, delta: 0.05, sigma: 2, k0: 1 }, why: 'Mục 3.15.C: α = 0.3, n = 0.01, δ = 0.05, s = 0.20.' },
    none: { name: 'Không có dừng', set: { alpha: 0.3, s: 0.3, n: 0.01, g: 0, delta: 0.05, sigma: 5, k0: 2 }, why: 'Mục 3.15.C: σ = 5 và s = 0.30, đầu tư luôn vượt mức hoà vốn.' },
  },
  specs: [
    { k: 's', label: 'Tỷ lệ tiết kiệm s', min: 0.05, max: 0.7, step: 0.01 }, { k: 'alpha', label: 'Tỷ trọng vốn α', min: 0.2, max: 0.6, step: 0.01 }, { k: 'n', label: 'Tăng dân số n', min: 0, max: 0.05, step: 0.005, fmt: (v) => f(v, 3) }, { k: 'g', label: 'Tăng công nghệ g', min: 0, max: 0.05, step: 0.005, fmt: (v) => f(v, 3) }, { k: 'delta', label: 'Khấu hao δ', min: 0.02, max: 0.12, step: 0.005, fmt: (v) => f(v, 3) }, { k: 'sigma', label: 'Độ co giãn thay thế σ', min: 0.4, max: 5, step: 0.1 }, { k: 'k0', label: 'Vốn ban đầu k₀', min: 0.1, max: 15, step: 0.1 },
  ],
  plots: [{ label: 'Giản đồ Solow', H: 420 }, { label: 'Đường chuyển tiếp của vốn và tiêu dùng', H: 240 }],
  legendItems: [['l-ic', 'Sản lượng f(k)'], ['l-blue', 'Đầu tư s·f(k)'], ['l-orange', 'Đầu tư hoà vốn'], ['l-green', 'Tiêu dùng, theo thời gian', true]],
  notices: ['Tăng s đẩy đường đầu tư lên. Sản lượng dừng tăng, nhưng tiêu dùng <b>giảm ngay lập tức</b> rồi mới tăng dần.', 'Golden Rule đạt khi <b>s = α</b> (Cobb–Douglas). Quá mức đó, thêm tiết kiệm làm giảm tiêu dùng dài hạn.', 'Với σ > 1 và tiết kiệm đủ cao, hai đường không cắt nhau: không có trạng thái dừng hữu hạn.'],
  draw(S, ui) {
    const E = m.steady(S), cd = Math.abs(S.sigma - 1) < 1e-9, G = cd ? m.golden(S) : null, phi = m.breakEven(S);
    const X = niceMax(Math.max(E ? E.k * 1.5 : 30, G && G.k < 40 ? G.k * 1.15 : 0, S.k0 * 1.15)), Y = niceMax(m.f(X, S) * 1.05);
    const F = frame({ H: 420, x: [0, X], y: [0, Y], xLabel: 'k (trên lao động hiệu quả)', yLabel: 'sản lượng, đầu tư' });
    let g = polyline(sample((k) => m.f(k, S), 0, X), 'l-ic', F.sx, F.sy) + polyline(sample((k) => S.s * m.f(k, S), 0, X), 'l-blue', F.sx, F.sy) + line(0, 0, X, phi * X, 'l-orange', F.sx, F.sy);
    if (G && G.k < X) g += line(G.k, 0, G.k, G.y, 'l-thin dash', F.sx, F.sy) + point(G.k, G.y, 'p-open', 'Golden Rule', `k = ${f(G.k)}`, F.sx, F.sy, 8, -10);
    if (E) g += line(E.k, 0, E.k, E.y, 'l-thin dash', F.sx, F.sy) + point(E.k, E.i, 'p-ink', 'k*', `k* = ${f(E.k, 3)}`, F.sx, F.sy, 9, 18);
    g += point(S.k0, 0, 'p-orange', 'k₀', 'k₀', F.sx, F.sy, 9, -9);
    ui.plot(0, clipped(F, `${ui.id}a`, g));
    const T = 100, p = m.path(S.k0, S, T), c = p.map((k) => (1 - S.s) * m.f(k, S)), top = niceMax(Math.max(...p, ...c) * 1.04);
    const H = frame({ H: 240, x: [0, T], y: [0, top], xLabel: 'kỳ', yLabel: 'k, c' });
    ui.plot(1, clipped(H, `${ui.id}b`, polyline(p.map((k, t) => [t, k]), 'l-blue', H.sx, H.sy) + polyline(c.map((v, t) => [t, v]), 'l-green dash', H.sx, H.sy) + (E ? line(0, E.k, T, E.k, 'l-thin', H.sx, H.sy) : '')));
    const V = cd ? m.convergence(S) : null;
    ui.read([['Mức hoà vốn', f(phi, 4)], E ? ['k*, y*, c*', `${f(E.k, 3)}, ${f(E.y, 3)}, ${f(E.c, 3)}`] : ['Trạng thái dừng', 'không tồn tại, vốn tăng mãi', 'warn'],
      G && ['Golden Rule: s, k', `${f(G.s, 3)}, ${f(G.k, 3)}`], G && E && ['So với Golden Rule', S.s > S.alpha + 1e-9 ? 'thừa vốn' : Math.abs(S.s - S.alpha) < 0.005 ? 'đúng mức' : 'thiếu vốn', S.s > S.alpha + 0.005 ? 'warn' : ''], V && ['Hội tụ mỗi kỳ', `${f(100 * V.lambda)}%`], V && ['Nửa đường', `${f(V.half, 1)} kỳ`]]);
  },
});
