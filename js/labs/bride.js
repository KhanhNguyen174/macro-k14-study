// OLG with a bride price (final exam question 2, backup exam; §6.14.11).
import { bride } from '../models/olg.js';
import { makeLab, frame, clipped, polyline, line, point, niceMax, f } from './kit.js';

export const mount = makeLab({
  presets: {
    p1: { name: 'p = 1', set: { A: 12, alpha: 0.5, beta: 0.5, gamma: 0.5, p: 1 }, why: 'Phụ lục F, bài 5: A = 12, α = β = γ = 0.5, sính lễ 1. Đa thê.' },
    p4: { name: 'p = 4', set: { A: 12, alpha: 0.5, beta: 0.5, gamma: 0.5, p: 4 }, why: 'Phụ lục F, bài 5: sính lễ tăng lên 4. Không còn đa thê.' },
  },
  specs: [{ k: 'p', label: 'Sính lễ p', min: 0.1, max: 6, step: 0.05 }, { k: 'gamma', label: 'Trọng số con γ', min: 0.1, max: 1, step: 0.05 }, { k: 'beta', label: 'β', min: 0.1, max: 1, step: 0.05 }, { k: 'alpha', label: 'α', min: 0.2, max: 0.7, step: 0.05 }, { k: 'A', label: 'Năng suất A', min: 4, max: 20, step: 0.5 }],
  plots: [{ label: 'Vốn dừng theo sính lễ', H: 400 }, { label: 'Số con và số vợ theo sính lễ', H: 400 }], two: true,
  legendItems: [['l-blue', 'Vốn dừng k*; số con n*'], ['l-green', 'Số vợ f*'], ['l-orange', 'Sính lễ hiện tại', true], ['l-ic', 'f = 1', true]],
  notices: ['Luật chuyển động không chứa kₜ: k = 2β√p/γ. Vốn <b>nhảy tới trạng thái dừng ngay sau một kỳ</b>.', 'Sính lễ tăng: con đắt hơn, mức sinh giảm, vốn chia cho ít người hơn nên k* và lương tăng.', 'Đa thê khi lương đủ cao: <b>w &gt; 2Dp/γ</b>, với D = 1 + β + γ.'],
  draw(S, ui) {
    const E = bride(S), xs = Array.from({ length: 119 }, (_, i) => 0.1 + i * 0.05), all = xs.map((p) => ({ p, ...bride({ ...S, p }) }));
    const Y = niceMax(Math.max(...all.map((r) => r.k)) * 1.05), F = frame({ H: 400, x: [0, 6], y: [0, Y], xLabel: 'p', yLabel: 'k*' });
    ui.plot(0, clipped(F, `${ui.id}a`, line(S.p, 0, S.p, Y, 'l-orange dash', F.sx, F.sy) + polyline(all.map((r) => [r.p, r.k]), 'l-blue', F.sx, F.sy) + point(S.p, E.k, 'p-ink', 'k*', f(E.k, 3), F.sx, F.sy, 9, 18)));
    const Z = niceMax(Math.min(5, Math.max(all[8].n, all[8].f, 1.4) * 1.05)), H = frame({ H: 400, x: [0, 6], y: [0, Z], xLabel: 'p', yLabel: 'n*, f*' });
    ui.plot(1, clipped(H, `${ui.id}b`, line(0, 1, 6, 1, 'l-ic dash', H.sx, H.sy) + line(S.p, 0, S.p, Z, 'l-orange dash', H.sx, H.sy) + polyline(all.map((r) => [r.p, r.n]), 'l-blue', H.sx, H.sy) + polyline(all.map((r) => [r.p, r.f]), 'l-green', H.sx, H.sy) + point(S.p, E.n, 'p-blue', 'n*', '', H.sx, H.sy) + point(S.p, E.f, 'p-green', 'f*', '', H.sx, H.sy, 9, 18)));
    ui.read([['Vốn dừng k*', f(E.k, 4)], ['Lương w*', f(E.w, 4)], ['Số con n*', f(E.n, 4)], ['Số vợ f*', f(E.f, 4)], ['Ngưỡng lương 2Dp/γ', f(E.wBar, 3)], ['Chế độ', E.poly ? 'đa thê (f > 1)' : 'một vợ (f ≤ 1)'], ['Kiểm tra s*/n*', f(E.s / E.n, 4)]]);
  },
});
