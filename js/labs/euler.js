// Euler equation and the IES for four utility functions (§4.3, §§4.16.4–4.16.6).
import { UTIL, transfer } from '../models/ramsey.js';
import { makeLab, frame, clipped, polyline, line, point, sample, niceMax, seg, f } from './kit.js';

const only = (...u) => (S) => u.includes(S.u);
const hi = (S) => (S.u === 'quad' ? S.a / S.b : 8), lo = (S) => (S.u === 'sg' ? S.cbar : 0);
export const mount = makeLab({
  presets: {
    sg: { name: 'Stone–Geary', set: { u: 'sg', cbar: 2, q: 1.1, poor: 3, rich: 6, beta: 0.95, T: 20 }, why: 'Phụ lục F, bài 2: u = ln(c − 2), hai hộ tiêu dùng 3 và 6, βR = 1.1.' },
    cara: { name: 'CARA', set: { u: 'cara', eta: 0.5, q: 1.105, poor: 2, rich: 4, beta: 0.95, T: 20 }, why: 'Phụ lục F, bài 3: η = 0.5, βR ≈ e^0.1. Hai hộ tăng tiêu dùng cùng một lượng.' },
    quad: { name: 'Bậc hai', set: { u: 'quad', a: 6, b: 1, q: 2, poor: 2, rich: 4, beta: 0.95, T: 20 }, why: 'Phụ lục F, bài 3: u = 6c − c²/2 và βR = 2.' },
    crra: { name: 'CRRA', set: { u: 'crra', sigma: 2, q: 1.1, poor: 2, rich: 6, beta: 0.95, T: 20 }, why: 'Mốc so sánh: IES = 1/σ, giống nhau với mọi hộ.' },
  },
  init: { u: 'sg', sigma: 2, cbar: 2, eta: 0.5, a: 6, b: 1 },
  controls: seg('u', [['sg', 'ln(c − θ)'], ['cara', '−e^(−ηc)/η'], ['quad', 'ac − bc²/2'], ['crra', 'CRRA']]),
  specs: [
    { k: 'cbar', label: 'Mức tối thiểu θ', min: 0, max: 2.5, step: 0.1, when: only('sg') }, { k: 'eta', label: 'η', min: 0.1, max: 1, step: 0.05, when: only('cara') }, { k: 'a', label: 'a', min: 4, max: 10, step: 0.5, when: only('quad') }, { k: 'b', label: 'b', min: 0.5, max: 1.5, step: 0.05, when: only('quad') }, { k: 'sigma', label: 'σ', min: 0.5, max: 6, step: 0.1, when: only('crra') },
    { k: 'q', label: 'βR', min: 0.8, max: 2, step: 0.005, fmt: (v) => f(v, 3) }, { k: 'poor', label: 'Tiêu dùng hộ nghèo', min: 0.2, max: 7, step: 0.1 }, { k: 'rich', label: 'Tiêu dùng hộ giàu', min: 0.2, max: 7.5, step: 0.1 }, { k: 'T', label: 'Khoản trợ cấp một lần T', min: 0, max: 40, step: 1 }, { k: 'beta', label: 'β (cho trợ cấp)', min: 0.8, max: 0.99, step: 0.01 },
  ],
  plots: [{ label: 'IES theo mức tiêu dùng', H: 380 }, { label: 'Mức thay đổi tiêu dùng theo mức tiêu dùng', H: 380 }], two: true,
  legendItems: [['l-blue', 'Đường của hàm hữu dụng đang chọn'], ['l-orange', 'Hộ nghèo và hộ giàu']],
  notices: ['Ba đề cuối kỳ hỏi cùng một chuỗi: Euler, IES, Δc, trạng thái dừng, trợ cấp. <b>Chỉ hình dạng của u đổi.</b>', 'Stone–Geary: hộ nghèo gần mức tối thiểu có IES gần 0. CARA và bậc hai thì ngược lại: hộ nghèo có IES cao hơn.', 'Trợ cấp một lần với βR = 1: hộ vay được chỉ tiêu (1 − β)T. Hộ bị chặn vay tiêu hết T.'],
  draw(S, ui) {
    const U = UTIL[S.u], L = lo(S), R = hi(S), eps = (R - L) * 0.012, inC = (c) => c > L + 1e-9 && c < R - 1e-9;
    const A = [['Nghèo', S.poor], ['Giàu', S.rich]], next = (c) => U.next(c, S.q, S);
    const ies = sample((c) => U.ies(c, S), L + eps, R - eps), top = niceMax(Math.min(6, Math.max(1.05, ...A.filter(([, c]) => inC(c)).map(([, c]) => U.ies(c, S) * 1.25))));
    const F = frame({ H: 380, x: [0, 8], y: [0, top], xLabel: 'c', yLabel: 'IES(c)' });
    let g = polyline(ies, 'l-blue', F.sx, F.sy) + (S.u === 'sg' ? line(S.cbar, 0, S.cbar, top, 'l-thin dash', F.sx, F.sy) : S.u === 'quad' && R < 8 ? line(R, 0, R, top, 'l-thin dash', F.sx, F.sy) : '');
    for (const [t, c] of A) if (inC(c)) g += point(c, U.ies(c, S), 'p-orange', t, `IES = ${f(U.ies(c, S), 3)}`, F.sx, F.sy);
    ui.plot(0, clipped(F, `${ui.id}a`, g));
    const d = sample((c) => next(c) - c, L + eps, R - eps), vals = d.map(([, y]) => y).filter(Number.isFinite), m0 = Math.min(0, ...vals), m1 = Math.max(0.05, ...vals), pad = 0.08 * (m1 - m0), F2 = frame({ H: 380, x: [0, 8], y: [m0 < 0 ? m0 - pad : 0, m1 + pad], xLabel: 'cₜ', yLabel: 'cₜ₊₁ − cₜ' });
    g = line(0, 0, 8, 0, 'l-ic', F2.sx, F2.sy) + polyline(d, 'l-blue', F2.sx, F2.sy);
    for (const [t, c] of A) if (inC(c)) g += point(c, next(c) - c, 'p-orange', t, `Δc = ${f(next(c) - c, 3)}`, F2.sx, F2.sy);
    ui.plot(1, clipped(F2, `${ui.id}b`, g));
    const tr = transfer(S.T, S.beta);
    ui.read([['Miền tiêu dùng', S.u === 'sg' ? `c > ${f(S.cbar)}` : S.u === 'quad' ? `0 < c < ${f(R)}` : 'c > 0'], ...A.map(([t, c]) => (inC(c) ? [`${t}: IES, Δc`, `${f(U.ies(c, S), 3)}, ${f(next(c) - c, 3)}`] : [t, 'ngoài miền', 'warn'])), ['Trợ cấp, vay được', `tiêu ${f(tr.dc)}, để dành ${f(tr.ds)}`], ['Trợ cấp, bị chặn vay', `tiêu ${f(S.T)}, để dành 0`]]);
  },
});
