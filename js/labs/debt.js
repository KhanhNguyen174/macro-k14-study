// Diamond economy, over-accumulation and government debt (§6.8–6.12).
import { diamond, debtMap, sustainable, goldenDebt } from '../models/olg.js';
import { orbit } from '../models/traps.js';
import { makeLab, frame, clipped, polyline, line, point, sample, f } from './kit.js';

export const mount = makeLab({
  presets: {
    over: { name: 'Thừa vốn', set: { alpha: 0.3, beta: 1, n: 1, delta: 1, share: 0 }, why: 'Mục 6.14.6: α = 0.3, β = n = δ = 1. Vốn dừng 0.0829 cao hơn Golden Rule 0.0665.' },
    fix: { name: 'Nợ đưa về Golden Rule', set: { alpha: 0.3, beta: 1, n: 1, delta: 1, share: 1 }, why: 'Mục 6.12.10: nợ b ≈ 0.0111 mỗi người trẻ kéo vốn về đúng Golden Rule.' },
    under: { name: 'Thiếu vốn', set: { alpha: 0.3, beta: 0.95, n: 0.02, delta: 0.1, share: 0 }, why: 'Mục 6.14.3: vốn dừng 0.209 thấp xa Golden Rule 3.70.' },
  },
  specs: [{ k: 'share', label: 'Nợ, so với mức đưa về Golden Rule', min: 0, max: 1.5, step: 0.05, fmt: (v) => `${f(100 * v, 0)}%`, when: (S) => diamond(S).over }, { k: 'alpha', label: 'α', min: 0.15, max: 0.5, step: 0.01 }, { k: 'beta', label: 'β', min: 0.3, max: 1, step: 0.05 }, { k: 'n', label: 'Tăng dân số n (một thế hệ)', min: 0, max: 1.5, step: 0.02 }, { k: 'delta', label: 'Khấu hao δ', min: 0.1, max: 1, step: 0.05 }],
  plots: [{ label: 'Luật chuyển động của vốn', H: 400 }, { label: 'Tiêu dùng bền vững theo vốn', H: 400 }], two: true,
  legendItems: [['l-blue', 'Vốn kỳ sau khi không có nợ; tiêu dùng bền vững'], ['l-orange', 'Vốn kỳ sau khi có nợ', true], ['l-green', 'Golden Rule', true]],
  notices: ['Thừa vốn khi <b>r − δ &lt; n</b>: lợi suất của vốn thấp hơn tốc độ tăng dân số.', 'Khi thừa vốn, chuyển tiền từ người trẻ sang người già có lợi suất 1 + n, cao hơn tiết kiệm bằng vốn.', 'Khi thiếu vốn, nợ công lấn át vốn và làm giảm tiêu dùng dài hạn, nên thanh nợ được ẩn.'],
  draw(S, ui) {
    const E = diamond(S), bG = E.over ? goldenDebt(S) : 0, b = E.over ? S.share * bG : 0, X = Math.max(E.k, Math.min(E.kGR, E.k * 3)) * 1.6;
    const G = (k) => debtMap(k, { ...S, b }), o = orbit(G, E.k, 200), kb = o.at(-1) > 0 && o.length > 190 ? o.at(-1) : null;
    const F = frame({ H: 400, x: [0, X], y: [0, X], xLabel: 'kₜ', yLabel: 'kₜ₊₁' });
    let g = line(0, 0, X, X, 'l-ic', F.sx, F.sy) + polyline(sample((k) => E.B * k ** S.alpha, 0, X, 300), 'l-blue', F.sx, F.sy);
    if (b > 0) g += polyline(sample(G, X / 500, X, 300), 'l-orange dash', F.sx, F.sy) + (kb ? point(kb, kb, 'p-orange', 'có nợ', f(kb, 4), F.sx, F.sy, -52, -8) : '');
    if (E.kGR < X) g += line(E.kGR, 0, E.kGR, X, 'l-green dash', F.sx, F.sy);
    ui.plot(0, clipped(F, `${ui.id}a`, g + point(E.k, E.k, 'p-ink', 'k*', f(E.k, 4), F.sx, F.sy, 9, 18)));
    const cs = (k) => sustainable(k, S), x2 = Math.max(E.k, E.kGR) * 1.5, top = cs(E.kGR) * 1.15, H = frame({ H: 400, x: [0, x2], y: [0, top], xLabel: 'k', yLabel: 'tiêu dùng bền vững' });
    g = polyline(sample(cs, 0, x2, 300), 'l-blue', H.sx, H.sy) + line(E.kGR, 0, E.kGR, cs(E.kGR), 'l-green dash', H.sx, H.sy) + point(E.kGR, cs(E.kGR), 'p-green', 'Golden Rule', '', H.sx, H.sy, -30, -12) + point(E.k, cs(E.k), 'p-ink', 'k*', '', H.sx, H.sy, 9, 20) + (kb && b > 0 ? point(kb, cs(kb), 'p-orange', '', '', H.sx, H.sy) : '');
    ui.plot(1, clipped(H, `${ui.id}b`, g));
    ui.read([['Vốn dừng k*', f(E.k, 6)], ['Vốn Golden Rule', f(E.kGR, 6)], ['r − δ so với n', `${f(E.r - S.delta, 3)} ${E.r - S.delta < S.n ? '<' : '>'} ${f(S.n, 3)}`], ['Kết luận', E.over ? 'thừa vốn, phi hiệu quả động' : 'không thừa vốn', E.over ? 'warn' : 'ok'], E.over && ['Nợ mỗi người trẻ b', f(b, 6)], E.over && b > 0 && ['Vốn dừng khi có nợ', kb ? f(kb, 6) : 'không còn trạng thái dừng', kb ? '' : 'warn'], ['Tiêu dùng bền vững', `${f(cs(E.k), 4)}${kb && b > 0 ? ` → ${f(cs(kb), 4)}` : ''}`]]);
  },
});
