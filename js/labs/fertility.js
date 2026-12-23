// OLG with unintended births (final exam question 2, main exam and version 1; §§6.14.9–6.14.10).
import { contraception } from '../models/olg.js';
import { orbit, cobweb } from '../models/traps.js';
import { makeLab, frame, clipped, polyline, line, point, sample, niceMax, seg, f } from './kit.js';

export const mount = makeLab({
  presets: {
    f4: { name: 'Phụ lục F, bài 4', set: { cost: 'time', A: 2, alpha: 0.5, beta: 0.5, gamma: 0.5, phi: 0.2, u: 1, kappa: 0.5 }, why: 'A = 2, α = β = γ = 0.5, φ = 0.2, u = 1, κ = 0.5. Bấm “Tốn tiền” để đổi sang bản 1.' },
    k75: { name: 'κ lên 0.75', set: { cost: 'time', A: 2, alpha: 0.5, beta: 0.5, gamma: 0.5, phi: 0.2, u: 1, kappa: 0.75 }, why: 'Cùng số, tránh thai hiệu quả hơn: số con giảm từ 1.625 xuống 1.4375.' },
    ch6: { name: 'Số lớn hơn', set: { cost: 'time', A: 12, alpha: 0.5, beta: 0.5, gamma: 0.5, phi: 0.25, u: 2, kappa: 0.2 }, why: 'Ví dụ số Chương 6: A = 12, φ = 0.25, u = 2. Kéo κ từ 0.2 lên 0.8.' },
  },
  init: { cost: 'time' },
  controls: seg('cost', [['time', 'Tốn thời gian (đề chính)'], ['goods', 'Tốn tiền (bản 1)']]),
  specs: [
    { k: 'kappa', label: 'Hiệu quả tránh thai κ', min: 0, max: 1, step: 0.01 }, { k: 'u', label: 'Số con ngoài ý muốn u', min: 0.2, max: 3, step: 0.1 }, { k: 'phi', label: 'Chi phí mỗi con φ', min: 0.05, max: 0.5, step: 0.01 }, { k: 'gamma', label: 'Trọng số con γ', min: 0.1, max: 0.95, step: 0.05 }, { k: 'beta', label: 'β', min: 0.1, max: 0.95, step: 0.05 }, { k: 'alpha', label: 'α', min: 0.2, max: 0.6, step: 0.05 }, { k: 'A', label: 'Năng suất A', min: 1, max: 15, step: 0.5 },
  ],
  plots: [{ label: 'Luật chuyển động của vốn', H: 400 }, { label: 'Mức sinh theo hiệu quả tránh thai', H: 400 }], two: true,
  legendItems: [['l-blue', 'Vốn kỳ sau theo vốn kỳ này; tổng số con n'], ['l-green', 'Số con mong muốn nᵈ', true], ['l-orange', 'Đường hội tụ; giá trị κ hiện tại', true]],
  notices: ['κ tăng: số con <b>mong muốn tăng</b> vì hộ còn nhiều nguồn lực hơn, nhưng <b>tổng số con giảm</b> vì số ngoài ý muốn giảm nhanh hơn.', 'Vốn dừng tăng ở cả hai đề. Hộ để dành nhiều hơn và chia cho ít người hơn.', 'Hai đề khác nhau ở một chỗ: nuôi con tốn thời gian làm giảm lao động h = 1 − φn, nên lương mỗi đơn vị lao động cao hơn.', 'Cần <b>φu &lt; 1</b> để nᵈ &gt; 0 với mọi κ.'],
  draw(S, ui) {
    const E = contraception(S);
    if (!E.feasible) { ui.plot(0, frame({ H: 400, xLabel: 'kₜ', yLabel: 'kₜ₊₁' }).svg); ui.plot(1, frame({ H: 400, xLabel: 'κ', yLabel: 'số con' }).svg); ui.read([['H = 1 − φ(1 − κ)u', f(E.H, 3), 'warn'], ['Kết luận', 'hộ không còn nguồn lực, bài toán vô nghiệm', 'warn']]); ui.table(''); return; }
    const X = niceMax(E.k * 2), F = frame({ H: 400, x: [0, X], y: [0, X], xLabel: 'kₜ', yLabel: 'kₜ₊₁' });
    ui.plot(0, clipped(F, `${ui.id}a`, line(0, 0, X, X, 'l-ic', F.sx, F.sy) + polyline(sample(E.map, 0, X), 'l-blue', F.sx, F.sy) + polyline(cobweb(orbit(E.map, X * 0.04, 12)), 'l-orange dash', F.sx, F.sy) + point(E.k, E.k, 'p-ink', 'k*', `k* = ${f(E.k, 4)}`, F.sx, F.sy, 9, 18)));
    const all = Array.from({ length: 101 }, (_, i) => { const e = contraception({ ...S, kappa: i / 100 }); return [i / 100, e.feasible ? e.n : NaN, e.feasible ? e.nd : NaN]; }), top = niceMax(Math.max(...all.map((r) => r[1] || 0)) * 1.12), H = frame({ H: 400, x: [0, 1], y: [0, top], xLabel: 'κ', yLabel: 'số con' });
    ui.plot(1, clipped(H, `${ui.id}b`, line(S.kappa, 0, S.kappa, top, 'l-orange dash', H.sx, H.sy) + polyline(all.map((r) => [r[0], r[1]]), 'l-blue', H.sx, H.sy) + polyline(all.map((r) => [r[0], r[2]]), 'l-green dash', H.sx, H.sy) + point(S.kappa, E.n, 'p-blue', 'n', '', H.sx, H.sy) + point(S.kappa, E.nd, 'p-green', 'nᵈ', '', H.sx, H.sy, 9, 18)));
    ui.read([['Nguồn lực còn lại H', f(E.H, 4)], ['Số con mong muốn nᵈ', f(E.nd, 4)], ['Tổng số con n', f(E.n, 4)], ['Lao động h', f(E.h, 4)], ['Vốn dừng k*', f(E.k, 4)], ['Lương w*, tiết kiệm s*', `${f(E.w, 4)}, ${f(E.s, 4)}`], ['φu < 1', S.phi * S.u < 1 ? 'đúng' : 'sai, nᵈ có thể không xác định khi κ thấp', S.phi * S.u < 1 ? 'ok' : 'warn']]);
    const row = (t, c) => { const e = contraception({ ...S, cost: c }); return `<tr${c === S.cost ? ' class="on"' : ''}><td>${t}</td><td>${f(e.nd, 4)}</td><td>${f(e.n, 4)}</td><td>${f(e.h, 4)}</td><td>${f(e.k, 4)}</td></tr>`; };
    ui.table(`<table class="decomp"><thead><tr><th>Cùng tham số</th><th>nᵈ</th><th>n</th><th>h</th><th>k*</th></tr></thead><tbody>${row('Tốn thời gian', 'time')}${row('Tốn tiền', 'goods')}</tbody></table>`);
  },
});
