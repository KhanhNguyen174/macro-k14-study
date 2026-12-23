// Poverty traps (chapter 8): three maps with thresholds, drawn as cobwebs.
import * as m from '../models/traps.js';
import { makeLab, frame, clipped, polyline, line, point, sample, seg, f } from './kit.js';

const H = (S) => S.m === 'human', I = (S) => S.m === 'imp', E = (S) => S.m === 'ext';
export const mount = makeLab({
  presets: {
    low: { name: 'Dưới ngưỡng', set: { m: 'human', nu: 1.2, dH: 1, gamma: 5, x0: 0.29 }, why: 'Bài 4–5 Chương 8: ν = 1.2, γ = 5. Bắt đầu từ 0.29, ngay dưới ngưỡng 0.2999.' },
    high: { name: 'Trên ngưỡng', set: { m: 'human', nu: 1.2, dH: 1, gamma: 5, x0: 0.31 }, why: 'Cùng nền kinh tế, bắt đầu từ 0.31. Chênh 0.02 mà kết cục khác hẳn.' },
    imp: { name: 'Thiếu kiên nhẫn', set: { m: 'imp', alpha: 0.33, b1: 0.1, b2: 0.6, cbar: 0.1828, x0: 0.035 }, why: 'Mục 8.7: β₁ = 0.10, β₂ = 0.60, ngưỡng tiêu dùng 0.1828.' },
    ext: { name: 'Ngoại ứng vốn', set: { m: 'ext', alphaE: 0.5, gbar: 1, betaE: 1, x0: 18 }, why: 'Bài 11 Chương 8: ngưỡng không ổn định tại k = 16.' },
  },
  init: { m: 'human', nu: 1.2, dH: 1, gamma: 5, alpha: 0.33, b1: 0.1, b2: 0.6, cbar: 0.1828, alphaE: 0.5, gbar: 1, betaE: 1 },
  controls: seg('m', [['human', 'Vốn nhân lực'], ['imp', 'Thiếu kiên nhẫn'], ['ext', 'Ngoại ứng vốn']]),
  specs: [
    { k: 'x0', label: 'Điểm xuất phát', min: 0.01, max: 1.7, step: 0.01, fmt: (v) => f(v, 3) },
    { k: 'gamma', label: 'Hiệu quả giáo dục γ', min: 2, max: 8, step: 0.1, when: H }, { k: 'nu', label: 'Vốn nhân lực nền ν', min: 1.02, max: 2, step: 0.02, when: H }, { k: 'dH', label: 'Quan tâm tới con δ_H', min: 0.4, max: 1.5, step: 0.05, when: H },
    { k: 'b1', label: 'β₁ khi nghèo', min: 0.05, max: 0.6, step: 0.01, when: I }, { k: 'b2', label: 'β₂ khi giàu', min: 0.1, max: 0.95, step: 0.01, when: I }, { k: 'cbar', label: 'Ngưỡng tiêu dùng', min: 0.05, max: 0.3, step: 0.002, fmt: (v) => f(v, 4), when: I },
    { k: 'gbar', label: 'Độ mạnh ngoại ứng γ̄', min: 0.55, max: 1.2, step: 0.05, when: E }, { k: 'betaE', label: 'β', min: 0.5, max: 1, step: 0.05, when: E },
  ],
  plots: [{ label: 'Bản đồ chuyển động và đường đi', H: 470 }],
  legendItems: [['l-blue', 'Mức kỳ sau theo mức kỳ này'], ['l-ic', 'Đường 45°'], ['l-orange', 'Đường đi từ điểm xuất phát']],
  notices: ['Điểm dừng ổn định khi đường cong cắt 45° <b>từ trên xuống</b> (độ dốc nhỏ hơn 1). Chấm rỗng là điểm không ổn định.', 'Số nghiệm chưa nói lên điều gì về ổn định. Phải tính độ dốc tại từng điểm.', 'Một cú hích tạm thời đủ đưa nền kinh tế qua ngưỡng có tác dụng vĩnh viễn.'],
  draw(S, ui) {
    const F = H(S) ? m.human(S) : I(S) ? m.impatience(S) : m.externality({ alpha: S.alphaE, gbar: S.gbar, beta: S.betaE });
    const X = H(S) ? 1.8 : I(S) ? 0.2 : Math.min(200, Math.max(20, (F.threshold || 20) * 2.2)), name = H(S) ? 'h' : 'k';
    const x0 = Math.min(S.x0, X * 0.98);
    // the start slider spans the current model's range
    const r = document.getElementById(`${ui.id}-x0`); if (r) { r.max = X; r.step = X / 200; if (document.activeElement !== r) r.value = x0; }
    const fp = m.fixedPoints(F, X * 1e-4, X), o = m.orbit(F, x0, 60), G = frame({ H: 470, x: [0, X], y: [0, X], xLabel: `${name}ₜ`, yLabel: `${name}ₜ₊₁` });
    let g = line(0, 0, X, X, 'l-ic', G.sx, G.sy) + polyline(sample(F, 0, X, 500), 'l-blue', G.sx, G.sy) + polyline(m.cobweb(o), 'l-orange', G.sx, G.sy);
    fp.forEach((p) => { g += point(p.x, p.x, p.stable ? 'p-ink' : 'p-open', f(p.x, 3), `độ dốc ${f(p.slope, 3)}`, G.sx, G.sy, 10, 18); });
    ui.plot(0, clipped(G, `${ui.id}a`, g + point(x0, 0, 'p-orange', '', '', G.sx, G.sy)));
    const end = o.at(-1), goal = fp.filter((p) => p.stable).find((p) => Math.abs(p.x - end) < 0.02 * X);
    ui.read([H(S) && ['Ngưỡng đi học h̄', f(S.nu / (S.dH * S.gamma), 4)], ...fp.map((p) => [`Điểm dừng ${f(p.x, 4)}`, `dốc ${f(p.slope, 3)}, ${p.stable ? 'ổn định' : 'không ổn định'}`, p.stable ? '' : 'warn']), ['Kết cục', E(S) ? (end > x0 ? 'tăng mãi' : 'co về 0') : goal ? `về ${f(goal.x, 4)}` : f(end, 4), E(S) && end < x0 ? 'warn' : 'ok']]);
  },
});
