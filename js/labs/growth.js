// Romer, Jones and the quality ladder (chapter 7).
import { romer, jones, jonesPath, schumpeter } from '../models/growth.js';
import { makeLab, frame, clipped, polyline, line, point, sample, niceMax, seg, f } from './kit.js';

const R = (S) => S.m === 'romer', J = (S) => S.m === 'jones', Q = (S) => S.m === 'schum', pc = (v, d = 2) => `${f(100 * v, d)}%`;
export const mount = makeLab({
  presets: {
    r: { name: 'Romer 7.4', set: { m: 'romer', alpha: 0.25, theta: 0.1, L: 4, rho: 0.02 }, why: 'Bài 7.4 A: α = 0.25, θ = 0.10, L = 4, ρ = 0.02. Tăng trưởng 6.30%.' },
    r0: { name: 'Romer, góc', set: { m: 'romer', alpha: 0.25, theta: 0.05, L: 2, rho: 0.03 }, why: 'Bài 7.4 B: αθL = 0.025 < ρ nên không ai nghiên cứu.' },
    j: { name: 'Jones', set: { m: 'jones', n: 0.02, phi: 0.5, g0: 0.08 }, why: 'n = 2%, φ = 0.5: tăng trưởng dài hạn 4.04%.' },
    s: { name: 'Schumpeter', set: { m: 'schum', alphaS: 0.5, gammaQ: 1.05, lambda: 1, LS: 1, rho: 0.02 }, why: 'Ví dụ số mục 7.6: xác suất đổi mới z ≈ 0.502.' },
  },
  init: { m: 'romer', alpha: 0.25, theta: 0.1, L: 4, rho: 0.02, n: 0.02, phi: 0.5, g0: 0.08, alphaS: 0.5, gammaQ: 1.05, lambda: 1, LS: 1 },
  controls: seg('m', [['romer', 'Romer'], ['jones', 'Jones'], ['schum', 'Schumpeter']]),
  specs: [
    { k: 'L', label: 'Lao động L', min: 0.5, max: 8, step: 0.1, when: R }, { k: 'theta', label: 'Hiệu quả nghiên cứu θ', min: 0.01, max: 0.2, step: 0.005, fmt: (v) => f(v, 3), when: R }, { k: 'alpha', label: 'α', min: 0.1, max: 0.6, step: 0.01, when: R },
    { k: 'n', label: 'Tăng dân số n', min: 0, max: 0.04, step: 0.002, fmt: (v) => f(v, 3), when: J }, { k: 'phi', label: 'Lan toả ý tưởng φ', min: -0.5, max: 0.9, step: 0.05, when: J }, { k: 'g0', label: 'Tăng trưởng ban đầu', min: 0.01, max: 0.15, step: 0.01, when: J },
    { k: 'gammaQ', label: 'Bậc chất lượng γ', min: 1.02, max: 1.6, step: 0.01, when: Q }, { k: 'lambda', label: 'Hiệu quả nghiên cứu λ', min: 0.2, max: 1.5, step: 0.05, when: Q }, { k: 'LS', label: 'Lao động L', min: 0.4, max: 1.5, step: 0.05, when: Q }, { k: 'alphaS', label: 'α', min: 0.2, max: 0.8, step: 0.01, when: Q },
    { k: 'rho', label: 'Thiếu kiên nhẫn ρ', min: 0.005, max: 0.08, step: 0.005, fmt: (v) => f(v, 3), when: (S) => !J(S) },
  ],
  plots: [{ label: 'Tăng trưởng theo mô hình đang chọn', H: 430 }],
  legendItems: [['l-blue', 'Tốc độ tăng trưởng'], ['l-orange', 'Vị trí hiện tại hoặc giá trị dài hạn', true]],
  notices: ['Romer có <b>hiệu ứng quy mô</b>: L gấp đôi thì tăng trưởng nhanh hơn. Đây là dự báo bị Jones phê phán.', 'Jones: φ &lt; 1 nên tăng trưởng dài hạn chỉ do n và φ. Tăng tỷ trọng nghiên cứu chỉ có tác dụng tạm thời.', 'Schumpeter: tăng trưởng kỳ vọng tính theo log là z ln γ, theo tỷ lệ là z(γ − 1). Nhớ kiểm tra 0 ≤ z ≤ 1.'],
  draw(S, ui) {
    if (R(S)) {
      const e = romer(S), g = (L) => romer({ ...S, L }).g, top = niceMax(Math.max(g(8), 0.02) * 1.05), F = frame({ H: 430, x: [0, 8], y: [0, top], xLabel: 'L', yLabel: 'tăng trưởng g' }), Lc = S.rho / (S.alpha * S.theta);
      ui.plot(0, clipped(F, `${ui.id}a`, line(S.L, 0, S.L, top, 'l-orange dash', F.sx, F.sy) + polyline(sample(g, 0, 8, 400), 'l-blue', F.sx, F.sy) + (Lc < 8 ? point(Lc, 0, 'p-open', 'ngưỡng', '', F.sx, F.sy, 9, -10) : '') + point(S.L, e.g, 'p-orange', pc(e.g), '', F.sx, F.sy, 10, 20)));
      return ui.read([['Điều kiện αθL > ρ', `${f(S.alpha * S.theta * S.L, 4)} ${e.interior ? '>' : '≤'} ${f(S.rho, 3)}`, e.interior ? 'ok' : 'warn'], ['Tăng trưởng g', pc(e.g, 4)], ['Lao động nghiên cứu', f(e.LR, 6)], ['Lao động sản xuất', f(e.LY, 6)], ['Lãi suất r', pc(e.r, 3)]]);
    }
    if (J(S)) {
      const e = jones(S), T = 200, p = jonesPath({ ...S, T }), top = niceMax(Math.max(...p, e.g) * 1.12), F = frame({ H: 430, x: [0, T], y: [0, top], xLabel: 'kỳ', yLabel: 'tăng trưởng ý tưởng' });
      ui.plot(0, clipped(F, `${ui.id}a`, line(0, e.g, T, e.g, 'l-orange dash', F.sx, F.sy) + polyline(p.map((g, t) => [t, g]), 'l-blue', F.sx, F.sy) + point(0, S.g0, 'p-orange', '', '', F.sx, F.sy)));
      return ui.read([['Tăng trưởng dài hạn', pc(e.g, 4)], ['Xấp xỉ n/(1 − φ)', pc(e.approx, 4)], ['Khi n = 0', 'tăng trưởng tắt dần']]);
    }
    const P = { alpha: S.alphaS, gamma: S.gammaQ, lambda: S.lambda, L: S.LS, rho: S.rho }, e = schumpeter(P), h = (g) => { const x = schumpeter({ ...P, gamma: g }); return x.ok ? x.gLog : NaN; };
    const curve = sample(h, 1.0, 1.6, 300), top = niceMax(Math.max(0.02, ...curve.map(([, y]) => y || 0)) * 1.08), F = frame({ H: 430, x: [1, 1.6], y: [0, top], xLabel: 'bậc chất lượng γ', yLabel: 'tăng trưởng log kỳ vọng' });
    ui.plot(0, clipped(F, `${ui.id}a`, line(S.gammaQ, 0, S.gammaQ, top, 'l-orange dash', F.sx, F.sy) + polyline(curve, 'l-blue', F.sx, F.sy) + (e.ok ? point(S.gammaQ, e.gLog, 'p-orange', pc(e.gLog), '', F.sx, F.sy, 10, 20) : '')));
    ui.read([['Lao động sản xuất Lₓ', f(e.Lx, 6)], ['Xác suất đổi mới z', f(e.z, 6), e.ok ? 'ok' : 'warn'], !e.ok && ['Nghiệm nội', 'không hợp lệ, z ngoài [0, 1]', 'warn'], e.ok && ['Tăng trưởng log', pc(e.gLog, 4)], e.ok && ['Tăng trưởng theo tỷ lệ', pc(e.gSimple, 4)]]);
  },
});
