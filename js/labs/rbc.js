// RBC impulse responses from the log-linear solution (§§9.7–9.12).
import { steady, policy, irf } from '../models/rbc.js';
import { makeLab, frame, clipped, polyline, line, f } from './kit.js';

const base = { alpha: 1 / 3, beta: 0.99, delta: 0.02, eta: 1, phi: 1, rho: 0.979, shock: 1 };
const SER = [['Y', 'l-blue', 'Sản lượng Y'], ['C', 'l-green', 'Tiêu dùng C'], ['I', 'l-orange', 'Đầu tư I'], ['N', 'l-ochre', 'Giờ làm N']];
const range = (rs) => { const v = rs.flat(), lo = Math.min(0, ...v), hi = Math.max(0, ...v), p = 0.08 * (hi - lo || 1); return [lo < -1e-9 ? lo - p : 0, hi + p]; };
export const mount = makeLab({
  presets: {
    base: { name: 'Bài giảng', set: base, why: 'Mục 9.7 và 9.12: α = 1/3, β = 0.99, δ = 0.02, η = φ = 1, ρ = 0.979.' },
    iid: { name: 'Cú sốc một kỳ', set: { ...base, rho: 0 }, why: 'ρ = 0: năng suất về mức cũ ngay kỳ sau (bài 10 Chương 9).' },
    stiff: { name: 'Lao động kém co giãn', set: { ...base, phi: 5 }, why: 'φ = 5: giờ làm gần như không đổi, sản lượng phản ứng yếu hơn.' },
  },
  specs: [{ k: 'rho', label: 'Độ bền cú sốc ρ', min: 0, max: 0.995, step: 0.005, fmt: (v) => f(v, 3) }, { k: 'shock', label: 'Cỡ cú sốc (%)', min: -2, max: 2, step: 0.1, fmt: (v) => `${f(v, 1)}%` }, { k: 'phi', label: 'φ, nghịch đảo co giãn Frisch', min: 0.2, max: 6, step: 0.1 }, { k: 'eta', label: 'η, ngại biến động tiêu dùng', min: 0.5, max: 4, step: 0.1 }, { k: 'delta', label: 'Khấu hao δ', min: 0.01, max: 0.06, step: 0.005, fmt: (v) => f(v, 3) }],
  plots: [{ label: 'Phản ứng của sản lượng, tiêu dùng, đầu tư, giờ làm', H: 400 }, { label: 'Năng suất và vốn', H: 260 }],
  legendItems: [...SER.map(([, c, t]) => [c, t]), ['l-ink', 'Năng suất A', true], ['l-ic', 'Vốn K']],
  notices: ['Đầu tư nhảy mạnh nhất, tiêu dùng mượt nhất. Hộ dùng đầu tư để rải lợi ích của cú sốc ra nhiều kỳ.', 'Vốn <b>không nhảy</b> ở kỳ 0 mà tăng dần rồi lên đỉnh muộn hơn năng suất.', 'Hạ ρ về 0: đầu tư vẫn phản ứng ngay, còn tiêu dùng gần như đứng yên.'],
  draw(S, ui) {
    const E = steady(S), P = policy(S), T = 80, r = irf(S, { shock: S.shock / 100, T }), pct = (v) => r[v].map((x) => 100 * x);
    const F = frame({ H: 400, x: [0, T], y: range(SER.map(([v]) => pct(v))), xLabel: 'kỳ', yLabel: '% lệch khỏi trạng thái dừng' }), put = (Fr, v, c) => polyline(pct(v).map((y, t) => [t, y]), c, Fr.sx, Fr.sy);
    ui.plot(0, clipped(F, `${ui.id}a`, line(0, 0, T, 0, 'l-ic', F.sx, F.sy) + SER.map(([v, c]) => put(F, v, c)).join('')));
    const G = frame({ H: 260, x: [0, T], y: range([pct('A'), pct('K')]), xLabel: 'kỳ', yLabel: '%' });
    ui.plot(1, clipped(G, `${ui.id}b`, line(0, 0, T, 0, 'l-thin', G.sx, G.sy) + put(G, 'A', 'l-ink dash') + put(G, 'K', 'l-ic')));
    const at0 = (v) => `${f(100 * r[v][0], 2)}%`, peak = pct('K').reduce((b, x, t, a) => (Math.abs(x) > Math.abs(a[b]) ? t : b), 0);
    ui.read([['Kỳ 0: Y, C', `${at0('Y')}, ${at0('C')}`], ['Kỳ 0: I, N', `${at0('I')}, ${at0('N')}`], ['Vốn lên đỉnh', `kỳ ${peak}`], ['Luật vốn', `K′ = ${f(P.p, 4)}K + ${f(P.q, 4)}A`], ['Tiêu dùng', `C = ${f(P.a, 4)}K + ${f(P.b, 4)}A`], ['Dừng: K/N, I/Y', `${f(E.kn, 2)}, ${f(E.invShare, 4)}`]]);
  },
});
