// Two-period consumption with a borrowing limit (chapter 5).
import { solve, utility, indifference } from '../models/twoperiod.js';
import { makeLab, frame, clipped, polyline, line, point, sample, niceMax, toggle, f } from './kit.js';

export const mount = makeLab({
  presets: {
    b: { name: 'Bài B: đi vay', set: { y0: 50, y1: 100, beta: 0.9, R: 1.05, sigma: 1, cap: false, lim: 0 }, why: 'Mục 5.10.2: y = (50, 100), R = 1.05, β = 0.9. Hộ vay 26.44.' },
    save: { name: 'Để dành', set: { y0: 100, y1: 60, beta: 0.95, R: 1.1, sigma: 1, cap: false, lim: 0 }, why: 'Ví dụ số Chương 5: y = (100, 60), R = 1.10, β = 0.95. Hộ để dành 20.75.' },
    lim: { name: 'Cấm vay', set: { y0: 30, y1: 90, beta: 0.8, R: 1.05, sigma: 1, cap: true, lim: 0 }, why: 'Mục 5.10.7: y = (30, 90), không được vay nên tiêu đúng thu nhập.' },
    f8: { name: 'Phụ lục F, bài 8', set: { y0: 30, y1: 90, beta: 0.5, R: 2, sigma: 1, cap: false, lim: 0 }, why: 'Phụ lục F, bài 8, nhân thu nhập với 10: tiêu (50, 50), vay 20.' },
  },
  init: { cap: false, lim: 0 },
  controls: toggle('cap', 'Có hạn mức vay'),
  specs: [
    { k: 'lim', label: 'Vay tối đa', min: 0, max: 60, step: 1, when: (S) => S.cap }, { k: 'y0', label: 'Thu nhập hôm nay y₀', min: 5, max: 150, step: 5 }, { k: 'y1', label: 'Thu nhập ngày mai y₁', min: 5, max: 150, step: 5 }, { k: 'R', label: 'Lợi suất gộp R', min: 0.8, max: 2, step: 0.01 }, { k: 'beta', label: 'β', min: 0.4, max: 1, step: 0.01 }, { k: 'sigma', label: 'σ (IES = 1/σ)', min: 0.4, max: 6, step: 0.1 },
  ],
  plots: [{ label: 'Ngân sách hai kỳ và lựa chọn', H: 460 }],
  legendItems: [['l-blue', 'Đường ngân sách, dốc −R'], ['l-orange', 'Đường bàng quan qua điểm chọn'], ['l-ic', 'Đường bàng quan khi được vay tự do', true]],
  notices: ['Điểm thu nhập luôn nằm trên đường ngân sách. Bên phải nó là vay, bên trái là để dành.', 'Khi hạn mức chặn, bất đẳng thức Euler: <b>u′(c₀) > βR·u′(c₁)</b>. Muốn tiêu thêm hôm nay mà không vay được.', 'Với log, thu nhập y₁ = 0 thì c₀ không phụ thuộc R. Có y₁ > 0 thì R còn làm giảm giá trị hiện tại của y₁.'],
  draw(S, ui) {
    const r = solve({ ...S, limit: S.cap ? S.lim : Infinity }), X = niceMax(r.W * 1.08), Y = niceMax(r.W * S.R * 1.08), F = frame({ H: 460, x: [0, X], y: [0, Y], xLabel: 'c₀ hôm nay', yLabel: 'c₁ ngày mai' });
    const U = utility(r.c0, r.c1, S), Uf = utility(r.free.c0, r.free.c1, S), xmax = S.cap ? S.y0 + S.lim : r.W;
    let g = line(0, r.W * S.R, xmax, (r.W - xmax) * S.R, 'l-blue', F.sx, F.sy);
    if (S.cap && xmax < r.W) g += line(xmax, (r.W - xmax) * S.R, r.W, 0, 'l-thin dash', F.sx, F.sy) + line(xmax, 0, xmax, (r.W - xmax) * S.R, 'l-blue', F.sx, F.sy);
    if (r.binds) g += polyline(sample((c) => indifference(c, Uf, S), X * 0.02, X, 300), 'l-ic dash', F.sx, F.sy);
    g += polyline(sample((c) => indifference(c, U, S), X * 0.02, X, 300).filter(([, y]) => y < 3 * Y), 'l-orange', F.sx, F.sy);
    g += point(S.y0, S.y1, 'p-open', 'Thu nhập', `(${S.y0}, ${S.y1})`, F.sx, F.sy, 9, 20) + (r.binds ? point(r.free.c0, r.free.c1, 'p-blue', 'Nếu được vay', '', F.sx, F.sy, 9, 18) : '') + point(r.c0, r.c1, 'p-orange', r.binds && S.lim === 0 ? '' : 'Lựa chọn', `(${f(r.c0)}, ${f(r.c1)})`, F.sx, F.sy);
    ui.plot(0, clipped(F, `${ui.id}a`, g));
    ui.read([['Của cải W', f(r.W, 4)], ['c₀, c₁', `${f(r.c0, 4)}, ${f(r.c1, 4)}`], ['Tài sản a₁', `${f(r.a, 4)} (${r.a < -1e-9 ? 'vay' : r.a > 1e-9 ? 'để dành' : 'không'})`], ['c₁/c₀ theo Euler', f(r.q, 6)], ['Hạn mức vay', !S.cap ? 'không có' : r.binds ? 'chặn' : 'không chặn', r.binds ? 'warn' : '']]);
  },
});
