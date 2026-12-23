// Linear dynamics (chapter 2): one-variable map as a cobweb, two-variable system as a phase plane.
import { map1, eigen, classify } from '../models/linear.js';
import { orbit, cobweb } from '../models/traps.js';
import { makeLab, frame, clipped, polyline, line, point, seg, f } from './kit.js';

const one = (S) => S.mode === 'map', two = (S) => S.mode === 'sys';
const KIND = { saddle: 'yên ngựa (saddle)', sink: 'nút hút, ổn định', source: 'nút đẩy, không ổn định', 'spiral-in': 'xoắn vào, ổn định', 'spiral-out': 'xoắn ra, không ổn định', center: 'tâm, quay quanh', degenerate: 'suy biến' };
export const mount = makeLab({
  presets: {
    b: { name: 'Ví dụ B', set: { mode: 'map', a: 0.4, b: 0.8, x0: 0.4 }, why: 'Ví dụ B của Chương 2: k′ = 0.4 + 0.8k, trạng thái dừng 2.' },
    ex3: { name: 'Hội tụ đổi dấu', set: { mode: 'map', a: 1, b: -0.5, x0: 1.8 }, why: 'Bài tập 3, mục 2.19: x′ = 1 − 0.5x, đường đi nhảy qua lại quanh 2/3.' },
    c: { name: 'Ví dụ C', set: { mode: 'sys', m11: 1, m12: -1, m21: -2, m22: 0 }, why: 'Ví dụ C của Chương 2: trị riêng 2 và −1, saddle.' },
    sink: { name: 'Nút hút', set: { mode: 'sys', m11: -1, m12: 0.5, m21: 0.5, m22: -1.5 }, why: 'Số minh hoạ: cả hai trị riêng âm nên mọi đường đều về gốc.' },
  },
  init: { mode: 'map', a: 0.4, b: 0.8, x0: 0.4, m11: 1, m12: -1, m21: -2, m22: 0 },
  controls: seg('mode', [['map', 'Một biến, thời gian rời rạc'], ['sys', 'Hai biến, thời gian liên tục']]),
  specs: [
    { k: 'a', label: 'Hằng số a', min: 0, max: 3, step: 0.1, when: one }, { k: 'b', label: 'Độ dốc b', min: -1.4, max: 1.4, step: 0.05, when: one }, { k: 'x0', label: 'Điểm đầu x₀', min: 0, max: 4, step: 0.1, when: one },
    { k: 'm11', label: 'J₁₁', min: -3, max: 3, step: 0.5, when: two }, { k: 'm12', label: 'J₁₂', min: -3, max: 3, step: 0.5, when: two }, { k: 'm21', label: 'J₂₁', min: -3, max: 3, step: 0.5, when: two }, { k: 'm22', label: 'J₂₂', min: -3, max: 3, step: 0.5, when: two },
  ],
  plots: [{ label: 'Đồ thị động lực: cobweb hoặc giản đồ pha', H: 440 }],
  legendItems: [['l-blue', 'Luật chuyển động, hoặc hướng ổn định'], ['l-orange', 'Đường đi, hoặc hướng không ổn định', true], ['l-ic', 'Đường 45°, hoặc các quỹ đạo']],
  notices: ['Một biến, thời gian rời rạc: hội tụ khi <b>|b| < 1</b>. Dấu của b chỉ quyết định đi thẳng hay nhảy qua lại.', 'Hai biến, thời gian liên tục: xét <b>dấu</b> của trị riêng, không xét trị tuyệt đối so với 1.', 'Định thức âm là đủ để kết luận saddle: một trị riêng dương, một trị riêng âm.'],
  draw(S, ui) {
    if (S.mode === 'map') {
      const r = map1(S), F = frame({ H: 440, x: [0, 4], y: [0, 4], xLabel: 'xₜ', yLabel: 'xₜ₊₁' }), G = (x) => S.a + S.b * x, o = orbit(G, S.x0, 40);
      let g = line(0, 0, 4, 4, 'l-ic', F.sx, F.sy) + polyline([[0, G(0)], [4, G(4)]], 'l-blue', F.sx, F.sy) + polyline(cobweb(o), 'l-orange', F.sx, F.sy);
      if (r.x != null) g += point(r.x, r.x, r.kind === 'stable' ? 'p-ink' : 'p-open', 'x*', `x* = ${f(r.x, 3)}`, F.sx, F.sy, 10, 18);
      ui.plot(0, clipped(F, `${ui.id}c`, g));
      ui.read([['Trạng thái dừng x*', r.x == null ? 'không có' : f(r.x, 4)], ['Độ dốc b', f(S.b, 2)], ['Kết luận', r.kind === 'stable' ? (r.alternates ? 'ổn định, dao động tắt dần' : 'ổn định, đi thẳng') : r.kind === 'edge' ? 'biên, không kết luận' : 'không ổn định', r.kind === 'stable' ? 'ok' : 'warn'], ['x₁, x₂, x₃', o.slice(1, 4).map((x) => f(x, 3)).join(', ')]]);
      return;
    }
    const M = [[S.m11, S.m12], [S.m21, S.m22]], e = eigen(M), F = frame({ H: 440, x: [-3, 3], y: [-3, 3], xLabel: 'x', yLabel: 'y' });
    let g = line(-3, 0, 3, 0, 'l-thin', F.sx, F.sy) + line(0, -3, 0, 3, 'l-thin', F.sx, F.sy);
    const flow = (x, y, h) => { const p = [[x, y]]; for (let i = 0; i < 400; i++) { const dx = M[0][0] * x + M[0][1] * y, dy = M[1][0] * x + M[1][1] * y; x += h * dx; y += h * dy; p.push([x, y]); if (Math.abs(x) > 4 || Math.abs(y) > 4 || Math.hypot(x, y) < 0.01) break; } return p; };
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI + 0.13, s = [1.5 * Math.cos(a), 1.5 * Math.sin(a)]; g += polyline(flow(...s, 0.015), 'l-ic', F.sx, F.sy) + polyline(flow(...s, -0.015), 'l-ic', F.sx, F.sy); const q = flow(...s, 0.015)[8]; if (q) g += `<circle class="p-ink" cx="${F.sx(q[0])}" cy="${F.sy(q[1])}" r="2.6"/>`; }
    if (!e.complex) e.values.forEach((l, i) => { const [u, v] = e.vectors[i], m = 5 / Math.max(Math.abs(u), Math.abs(v), 1e-9); g += line(-u * m, -v * m, u * m, v * m, l < 0 ? 'l-blue' : 'l-orange dash', F.sx, F.sy); });
    ui.plot(0, clipped(F, `${ui.id}c`, g + point(0, 0, 'p-ink', '', 'gốc', F.sx, F.sy)));
    const k = classify(M);
    ui.read([['Vết τ', f(e.tr)], ['Định thức Δ', f(e.det)], ['Trị riêng', e.complex ? `${f(e.re)} ± ${f(e.im)}i` : e.values.map((x) => f(x, 3)).join(', ')], ['Loại', KIND[k], /sink|in/.test(k) ? 'ok' : k === 'saddle' ? '' : 'warn'], !e.complex && k === 'saddle' && ['Hướng ổn định', `y = ${f(e.vectors[0][1] / e.vectors[0][0], 2)}x`]]);
  },
});
