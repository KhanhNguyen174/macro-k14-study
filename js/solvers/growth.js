// Solow, endogenous growth, traps, RBC and small maps (chapters 1–3, 7–10).
import * as S from '../models/solow.js';
import { romer, jones, schumpeter } from '../models/growth.js';
import { schooling, externality } from '../models/traps.js';
import { steady as rbc, policy } from '../models/rbc.js';
import { steady as ramsey } from '../models/ramsey.js';
import { map1, eigen } from '../models/linear.js';
import { n, step, ans } from './util.js';

export const solow = {
  solve(P) {
    const phi = S.breakEven(P), a = S.steady(P), G = S.golden(P), b = S.steady({ ...P, s: P.s2 }), V = S.convergence(P), jump = (1 - P.s2) * a.y;
    return { steps: [step('Mức hoà vốn', `$\\phi=n+g+ng+\\delta=${n(phi, 6)}$.`), step('Trạng thái dừng', `$\\tilde k^*=(s/\\phi)^{1/(1-\\alpha)}=${n(a.k)}$, $\\tilde c^*=${n(a.c)}$.`), step('Golden Rule', `$s=\\alpha=${n(P.alpha)}$, $\\tilde k=${n(G.k)}$, $\\tilde c=${n(G.c)}$.`), step('Tăng tiết kiệm', `$\\tilde k^{*\\prime}=${n(b.k)}$; tiêu dùng tụt ngay xuống $${n(jump)}$ rồi đi tới $${n(b.c)}$.`), step('Hội tụ', `Mỗi kỳ thu hẹp $(1-\\alpha)\\phi/[(1+n)(1+g)]=${n(100 * V.lambda, 3)}\\%$ khoảng cách.`)],
      answers: [ans('k', 'k*', a.k), ans('c', 'c*', a.c), ans('g', 'k Golden Rule', G.k), ans('k2', "k* với s'", b.k), ans('j', "Tiêu dùng ngay khi đổi sang s'", jump), ans('c2', "c* với s'", b.c)] };
  },
  vary: (R) => ({ alpha: R.pick([0.3, 1 / 3, 0.4]), s: R.pick([0.15, 0.2, 0.25]), s2: R.pick([0.3, 0.35]), n: R.pick([0.01, 0.02]), g: R.pick([0.01, 0.02]), delta: R.pick([0.04, 0.05, 0.06]) }),
  statement: (P) => `Solow với $f(\\tilde k)=\\tilde k^\\alpha$, $\\alpha=${n(P.alpha)}$, $s=${n(P.s)}$, $n=${n(P.n)}$, $g=${n(P.g)}$, $\\delta=${n(P.delta)}$.\n\n1. Tính $\\tilde k^*$, $\\tilde c^*$ và vốn Golden Rule.\n2. $s$ tăng lên $${n(P.s2)}$: tính trạng thái dừng mới và tiêu dùng ngay sau khi đổi.`,
};
export const ces = {
  solve(P) {
    const r = P.sig.map((sigma) => S.steady({ ...P, sigma }));
    return { steps: [step('Mức hoà vốn', `$n+\\delta=${n(P.n + P.delta)}$.`), ...r.map((x, i) => step(`σ = ${P.sig[i]}`, x ? `$k^*=${n(x.k)}$, $y^*=${n(x.y)}$.` : 'Không có trạng thái dừng hữu hạn.'))],
      answers: r.map((x, i) => x && ans(`k${i}`, `k* khi σ = ${P.sig[i]}`, x.k)).filter(Boolean) };
  },
  vary: (R) => ({ alpha: 0.3, n: R.pick([0.01, 0.02]), delta: 0.05, s: R.pick([0.15, 0.2]), sig: [0.5, 1, 2] }),
  statement: (P) => `Solow với CES, $\\alpha=${n(P.alpha)}$, $\\delta=${n(P.delta)}$, $n=${n(P.n)}$, không có tiến bộ công nghệ, và $s=${n(P.s)}$. Tính $k^*$ khi $\\sigma=${P.sig.join(',\\ ')}$.`,
};
export const accounting = {
  solve(P) {
    const r = S.accounting(P);
    return { steps: [step('TFP', `$g_Z=g_Y-\\alpha g_K-(1-\\alpha)g_L=${n(100 * r.gZ)}\\%$.`), step('Tỷ phần', `$${n(100 * r.share, 2)}\\%$ tăng trưởng sản lượng.`), step('Công nghệ tăng cường lao động', `$g_A=g_Z/(1-\\alpha)=${n(100 * r.gA)}\\%$.`)],
      answers: [ans('z', 'TFP (%)', 100 * r.gZ), ans('s', 'Tỷ phần của TFP (%)', 100 * r.share), ans('a', 'g_A (%)', 100 * r.gA)] };
  },
  vary: (R) => ({ gY: R.int(4, 7) / 100, gK: R.int(5, 9) / 100, gL: R.int(1, 2) / 100, alpha: R.pick([0.3, 0.35, 0.4]) }),
  statement: (P) => `Sản lượng tăng $${n(100 * P.gY)}\\%$, vốn $${n(100 * P.gK)}\\%$, lao động $${n(100 * P.gL)}\\%$, $\\alpha=${n(P.alpha)}$. Tính tăng trưởng TFP, tỷ phần của TFP trong tăng trưởng, và tăng trưởng công nghệ tăng cường lao động (đơn vị %).`,
};
export const investment = {
  solve(P) { const I = P.Y - P.C, net = I - P.delta * P.K; return { steps: [step('Gộp', `$I=Y-C=${n(I)}$.`), step('Ròng', `$I-\\delta K=${n(net)}$, vốn kỳ sau $${n(P.K + net)}$.`)], answers: [ans('i', 'Đầu tư gộp', I), ans('n', 'Đầu tư ròng', net), ans('k', 'Vốn kỳ sau', P.K + net)] }; },
  vary: (R) => ({ K: R.pick([100, 200, 300]), Y: R.int(50, 80), C: R.int(30, 45), delta: R.pick([0.05, 0.1]) }),
  statement: (P) => `Kinh tế đóng: $K_0=${P.K}$, $Y_0=${P.Y}$, $C_0=${P.C}$, $\\delta=${n(P.delta)}$. Tính đầu tư gộp, đầu tư ròng và vốn kỳ sau.`,
};
export const linear = {
  solve(P) { const r = map1(P), k3 = r.x + P.b ** 3 * (P.k0 - r.x); return { steps: [step('Dừng', `$k^*=a/(1-b)=${n(r.x)}$.`), step('Đường đi', `$k_t=${n(r.x)}+(${n(P.b)})^t(${n(P.k0)}-${n(r.x)})$; ${r.kind === 'stable' ? 'ổn định' : 'không ổn định'}.`)], answers: [ans('k', 'k*', r.x), ans('k3', `k₃ khi k₀ = ${P.k0}`, k3)] }; },
  vary: (R) => ({ a: R.pick([0.5, 1, 2]), b: R.pick([0.5, 0.75, 0.9, -0.5]), k0: R.int(1, 5) }),
  statement: (P) => `$k_{t+1}=${n(P.a)}${P.b < 0 ? '' : '+'}${n(P.b)}k_t$. Tìm trạng thái dừng, xét ổn định và tính $k_3$ khi $k_0=${P.k0}$.`,
};
export const saddle = {
  solve(P) {
    const e = eigen(P.M), [l1, l2] = e.values, m = e.vectors[0][1] / e.vectors[0][0];
    return { steps: [step('Vết và định thức', `$\\tau=${n(e.tr)}$, $\\Delta=${n(e.det)}<0$: saddle.`), step('Trị riêng', `$${n(l2)}$ và $${n(l1)}$.`), step('Hướng ổn định', `Ứng với $${n(l1)}$: $y=${n(m)}x$.`)],
      answers: [ans('u', 'Trị riêng dương', l2), ans('s', 'Trị riêng âm', l1), ans('m', 'Độ dốc hướng ổn định y/x', m)] };
  },
  // built from integer eigenvalues so the roots are clean
  vary(R) { const u = R.int(1, 3), s = -R.int(1, 3), a = R.pick([0, 1, -1]), b = R.pick([-1, 1]), d = u + s - a; return { M: [[a, b], [(a * d - u * s) / b, d]] }; },
  statement: (P) => `Hệ $\\dot z=\\begin{pmatrix}${n(P.M[0][0])}&${n(P.M[0][1])}\\\\${n(P.M[1][0])}&${n(P.M[1][1])}\\end{pmatrix}z$. Phân loại điểm dừng, tìm hai trị riêng và độ dốc của hướng ổn định.`,
};
export const romerGrowth = {
  solve(P) { const r = romer(P); return { steps: [step('Kiểm tra', `$\\alpha\\theta L=${n(P.alpha * P.theta * P.L)}$ ${r.interior ? '>' : '≤'} $\\rho=${n(P.rho)}$.`), step('Kết quả', r.interior ? `$g=\\dfrac{\\alpha\\theta L-\\rho}{1+\\alpha+\\rho}=${n(r.g, 6)}$, $L_R=g/\\theta=${n(r.LR, 6)}$.` : 'Nghiệm góc: $g=L_R=0$.')], answers: [ans('g', 'g (%)', 100 * r.g), ans('r', 'L_R', r.LR), ans('y', 'L_Y', r.LY)] }; },
  vary: (R) => ({ alpha: R.pick([0.25, 0.3, 0.5]), theta: R.pick([0.05, 0.1]), L: R.int(1, 5), rho: R.pick([0.02, 0.03, 0.05]) }),
  statement: (P) => `Romer với $\\alpha=${n(P.alpha)}$, $\\theta=${n(P.theta)}$, $L=${P.L}$, $\\rho=${n(P.rho)}$. Tính $g$ (theo %), $L_R$, $L_Y$. Kiểm tra nghiệm góc.`,
};
export const jonesGrowth = {
  solve(P) {
    const r = jones(P), q = P.z && [100 * P.z * (P.gam - 1), P.z * Math.log(P.gam)];
    return { steps: [step('BGP', `$1+g=(1+n)^{1/(1-\\phi)}$ cho $g=${n(100 * r.g)}\\%$.`), q && step('Bậc thang chất lượng', `$z(\\gamma-1)=${n(q[0])}\\%$, $z\\ln\\gamma=${n(q[1], 5)}$.`)].filter(Boolean), answers: [ans('g', 'g (%)', 100 * r.g), q && ans('s', 'Tăng trưởng tỷ lệ kỳ vọng (%)', q[0]), q && ans('l', 'Tăng trưởng log kỳ vọng', q[1])].filter(Boolean) };
  },
  vary: (R, base) => ({ n: R.pick([0.01, 0.02, 0.03]), phi: R.pick([0, 0.25, 0.5, 0.75]), ...(base.z ? { z: R.pick([0.2, 0.3, 0.5]), gam: R.pick([1.1, 1.2, 1.25]) } : {}) }),
  statement: (P) => `Jones: $\\Delta N=\\theta N^\\phi L_R$ với $\\phi=${n(P.phi)}$ và lao động nghiên cứu tăng $${n(100 * P.n)}\\%$ mỗi kỳ. Tính tốc độ tăng của $N$ trên BGP (theo %).${P.z ? ` Trong mô hình bậc thang chất lượng riêng, xác suất thành công $${n(P.z)}$, mỗi lần nhân chất lượng với $${n(P.gam)}$. Tính tăng trưởng kỳ vọng theo tỷ lệ (%) và theo log.` : ''}`,
};
export const ladder = {
  solve(P) { const r = schumpeter(P); return { steps: [step('Lao động sản xuất', `$L_x=\\dfrac{\\alpha(\\rho+\\lambda L)}{\\lambda[\\alpha+\\gamma(1-\\alpha)]}=${n(r.Lx, 6)}$.`), step('Xác suất', `$z=\\lambda(L-L_x)=${n(r.z, 6)}$, ${r.ok ? 'nằm trong $[0,1]$' : 'ngoài $[0,1]$: nghiệm nội không hợp lệ'}.`)], answers: [ans('x', 'Lₓ', r.Lx), ans('z', 'z', r.z), ans('g', 'Tăng trưởng log kỳ vọng (%)', 100 * r.gLog)] }; },
  vary: (R) => ({ alpha: R.pick([0.4, 0.5, 0.6]), gamma: R.pick([1.05, 1.1, 1.2]), lambda: R.pick([0.5, 0.8, 1]), L: 1, rho: R.pick([0.02, 0.05]) }),
  statement: (P) => `Schumpeter với $\\alpha=${n(P.alpha)}$, $\\gamma=${n(P.gamma)}$, $\\lambda=${n(P.lambda)}$, $L=${P.L}$, $\\rho=${n(P.rho)}$. Dùng $\\alpha(\\rho+z)=\\lambda\\gamma(1-\\alpha)L_x$ và $z=\\lambda(L-L_x)$ để tính $L_x$, $z$ và tăng trưởng log kỳ vọng (%). Nghiệm có hợp lệ không?`,
};
export const innovation = {
  solve(P) { return { steps: [step('Tỷ lệ', `$z(\\gamma-1)=${n(100 * P.z * (P.gamma - 1))}\\%$.`), step('Log', `$z\\ln\\gamma=${n(100 * P.z * Math.log(P.gamma))}\\%$.`)], answers: [ans('s', 'Tăng trưởng tỷ lệ (%)', 100 * P.z * (P.gamma - 1)), ans('l', 'Tăng trưởng log (%)', 100 * P.z * Math.log(P.gamma))] }; },
  vary: (R) => ({ z: R.pick([0.1, 0.25, 0.4]), gamma: R.pick([1.05, 1.15, 1.2, 1.5]) }),
  statement: (P) => `Công nghệ tốt lên gấp $\\gamma=${n(P.gamma)}$ lần với xác suất $z=${n(P.z)}$ mỗi kỳ. Tính tăng trưởng kỳ vọng theo tỷ lệ và theo log (%).`,
};
export const school = {
  solve(P) { const r = P.h.map((h) => schooling(h, P)); return { steps: [step('Ngưỡng', `$\\bar h=\\nu/(\\delta_H\\gamma)=${n(r[0].bar)}$.`), ...r.map((x, i) => step(`h = ${P.h[i]}`, `$e^*=${n(x.e)}$, $h'=\\ln(\\gamma e+\\nu)=${n(x.next)}$.`))], answers: [ans('b', 'Ngưỡng h', r[0].bar), ...r.flatMap((x, i) => [ans(`e${i}`, `e* khi h = ${P.h[i]}`, x.e), ans(`h${i}`, `h' khi h = ${P.h[i]}`, x.next)])] }; },
  vary(R) { const P = { nu: R.pick([1.2, 1.5, 2]), dH: 1, gamma: R.pick([4, 5]) }, b = P.nu / P.gamma; return { ...P, h: [+(b / 2).toFixed(2), +(b * R.pick([2, 3])).toFixed(2)] }; },
  statement: (P) => `Cha mẹ tối đa hoá $\\ln(h-e)+${P.dH === 1 ? '' : n(P.dH)}\\ln(${n(P.gamma)}e+${n(P.nu)})$ với $0\\le e<h$. Tính ngưỡng $h$, rồi $e^*$ và $h'=\\ln(${n(P.gamma)}e+${n(P.nu)})$ khi $h=${P.h.map((x) => n(x)).join('$ và $h=')}$.`,
};
export const fertility = {
  solve(P) { const ns = (P.gamma * (1 - P.tau)) / P.z, nu = P.gamma / P.z, ls = 1 - P.tau - P.z * ns, lu = 1 - P.z * nu; return { steps: [step('Số con', `$n^s=\\gamma(1-\\tau)/z=${n(ns)}$, $n^u=\\gamma/z=${n(nu)}$.`), step('Thời gian làm', `$\\ell^s=${n(ls)}$, $\\ell^u=${n(lu)}$.`)], answers: [ans('ns', 'nˢ', ns), ans('nu', 'nᵘ', nu), ans('ls', 'ℓˢ', ls), ans('lu', 'ℓᵘ', lu)] }; },
  vary: (R) => ({ gamma: R.pick([0.4, 0.5, 0.6]), tau: R.pick([0.2, 0.4, 0.5]), z: R.pick([0.1, 0.2, 0.25]) }),
  statement: (P) => `Chọn nghề và sinh con: $\\gamma=${n(P.gamma)}$, thời gian đi học $\\tau=${n(P.tau)}$, thời gian nuôi mỗi con $z=${n(P.z)}$. Tính số con và thời gian làm việc của người có kỹ năng và không có kỹ năng.`,
};
export const threshold = {
  solve(P) { const F = externality(P); return { steps: [step('Luật vốn', `$k_{t+1}=${n(P.beta / (1 + P.beta) * (1 - P.alpha))}k_t^{${n(F.e)}}$.`), step('Ngưỡng', `$\\bar k=${n(F.threshold)}$, độ dốc $${n(F.e)}>1$: không ổn định.`), step('Từ k₀', `$k_1=${n(F(P.k0))}$: ${F(P.k0) > P.k0 ? 'tăng' : 'giảm'}.`)], answers: [ans('k', 'Ngưỡng k', F.threshold), ans('m', 'Độ dốc tại ngưỡng', F.e), ans('k1', `k₁ khi k₀ = ${P.k0}`, F(P.k0))] }; },
  vary: (R) => ({ alpha: 0.5, gbar: R.pick([1, 1.5]), beta: R.pick([0.5, 1]), k0: R.pick([4, 9, 36, 49]) }),
  statement: (P) => `Ngoại ứng vốn: $k_{t+1}=s(1-\\alpha)k_t^{\\alpha+\\bar\\gamma}$ với $\\alpha=${n(P.alpha)}$, $\\bar\\gamma=${n(P.gbar)}$, $\\beta=${n(P.beta)}$, $s=\\beta/(1+\\beta)$. Tìm điểm dừng dương, độ dốc tại đó, và $k_1$ khi $k_0=${P.k0}$.`,
};
export const regimes = {
  solve(P) { const [a, b] = [(1 + P.b1) * P.cbar, (1 + P.b2) * P.cbar], s = P.w <= a ? (P.b1 * P.w) / (1 + P.b1) : P.w < b ? P.w - P.cbar : (P.b2 * P.w) / (1 + P.b2); return { steps: [step('Hai ngưỡng', `$(1+\\beta_1)\\bar c=${n(a)}$, $(1+\\beta_2)\\bar c=${n(b)}$.`), step('Tiết kiệm', `$w=${n(P.w)}$ nằm ở miền ${P.w <= a ? 'thấp' : P.w < b ? 'giữa, tiêu dùng đứng ở $\\bar c$' : 'cao'}: $s=${n(s)}$.`)], answers: [ans('a', 'Ngưỡng lương dưới', a), ans('b', 'Ngưỡng lương trên', b), ans('s', 's', s)] }; },
  vary: (R) => ({ b1: R.pick([0.1, 0.2]), b2: R.pick([0.6, 0.8]), cbar: R.pick([1, 2]), w: R.pick([1, 1.4, 2.4, 3, 4]) }),
  statement: (P) => `$\\beta_1=${n(P.b1)}$ khi $c<\\bar c$ và $\\beta_2=${n(P.b2)}$ khi $c>\\bar c$, $\\bar c=${n(P.cbar)}$, hữu dụng log. Tính hai ngưỡng lương và tiết kiệm khi $w=${n(P.w)}$.`,
};
export const rbcSteady = {
  solve(P) { const E = rbc(P); return { steps: [step('Vốn trên lao động', `$R^k=1/\\beta-1+\\delta=${n(E.Rk, 5)}$ cho $K/N=${n(E.kn)}$.`), step('Lương và tiêu dùng', `$w=${n(E.w, 5)}$, $C=${n(E.C, 5)}$.`), step('Trọng số', `$\\theta=w/(CN)=${n(E.theta)}$.`)], answers: [ans('kn', 'K/N', E.kn), ans('w', 'w', E.w), ans('t', 'θ', E.theta)] }; },
  vary: (R) => ({ alpha: R.pick([0.3, 1 / 3, 0.36]), beta: R.pick([0.98, 0.985, 0.99]), delta: R.pick([0.02, 0.025]), eta: 1, phi: 1, N: R.pick([0.25, 1 / 3]) }),
  statement: (P) => `RBC với $\\alpha=${n(P.alpha)}$, $\\beta=${n(P.beta)}$, $\\delta=${n(P.delta)}$, $\\eta=\\varphi=1$, $\\bar A=1$, $\\bar N=${n(P.N)}$. Tính $\\bar K/\\bar N$, $\\bar w$ và trọng số $\\theta$.`,
};
export const stableRoot = {
  solve(P) { const p = P.a.map((a) => P.gK - P.gC * a); return { steps: P.a.map((a, i) => step(`a = ${a}`, `$p=${n(P.gK, 6)}-${n(P.gC, 6)}(${a})=${n(p[i], 5)}$, ${Math.abs(p[i]) < 1 ? 'chọn' : 'loại'}.`)), answers: [ans('p1', 'p của nghiệm thứ nhất', p[0]), ans('p2', 'p của nghiệm thứ hai', p[1])] }; },
  vary(R) { const x = policy({ alpha: 1 / 3, beta: R.pick([0.98, 0.99]), delta: R.pick([0.02, 0.025, 0.03]), phi: R.pick([1, 2]), eta: 1, rho: 0.95 }); return { gK: +x.gK.toFixed(6), gC: +x.gC.toFixed(6), a: x.roots.map((r) => +r.a.toFixed(5)).sort((u, v) => v - u) }; },
  statement: (P) => `$p=\\gamma_K-\\gamma_Ca$ với $\\gamma_K=${P.gK}$, $\\gamma_C=${P.gC}$. Euler bậc hai có hai nghiệm $a_1=${P.a[0]}$, $a_2=${P.a[1]}$. Tính $p$ của mỗi nghiệm và chọn nghiệm ổn định.`,
};
export const impact = {
  solve(P) { const x = P.x, v = ['Y', 'C', 'N', 'I'].map((k) => 100 * x * P.coef[k]); return { steps: [step('Nhân hệ số', `$\\hat Y=${n(v[0])}\\%$, $\\hat C=${n(v[1])}\\%$, $\\hat N=${n(v[2])}\\%$, $\\hat I=${n(v[3])}\\%$.`)], answers: ['Y', 'C', 'N', 'I'].map((k, i) => ans(k, `${k} (%)`, v[i])) }; },
  vary: (R) => ({ x: R.pick([-0.02, -0.01, 0.005, 0.02]), coef: { Y: 1.26, C: 0.48, N: 0.39, I: 4 } }),
  statement: (P) => `Tại kỳ 0, $\\hat K_0=0$ và $\\hat A_0=${n(P.x)}$. Hệ số của $\\hat A$ là $1.26$ (Y), $0.48$ (C), $0.39$ (N), $4.00$ (I). Tính phản ứng của bốn biến theo %.`,
};
export const ar1 = {
  solve(P) { const a = 100 * P.x * P.rho ** P.t, y = P.c != null ? (1 - P.si) * P.c + P.si * P.i : null; return { steps: [step('AR(1)', `$\\hat A_{${P.t}}=\\rho^{${P.t}}\\hat A_0=${n(a)}\\%$.`), y != null && step('Thị trường hàng hoá', `$\\hat Y=${n(1 - P.si)}(${n(P.c)})+${n(P.si)}(${n(P.i)})=${n(y)}$.`)].filter(Boolean), answers: [ans('a', `TFP sau ${P.t} kỳ (%)`, a), y != null && ans('y', 'Phản ứng log sản lượng', y)].filter(Boolean) }; },
  vary: (R, base) => ({ rho: R.pick([0.7, 0.8, 0.9, 0.95]), x: R.pick([0.01, 0.02]), t: R.int(1, 4), ...(base.c != null ? { si: R.pick([0.2, 0.25]), c: R.pick([0.004, 0.006]), i: R.pick([0.02, 0.04]) } : {}) }),
  statement: (P) => `Log TFP theo AR(1) với $\\rho=${n(P.rho)}$, cú sốc kỳ 0 là $${n(P.x)}$. Tính phản ứng (theo %) sau ${P.t} kỳ.${P.c != null ? ` Trong kỳ đầu, $\\hat C=${n(P.c)}$, $\\hat I=${n(P.i)}$ và tỷ trọng đầu tư dừng là $${n(P.si)}$: tính $\\hat Y$.` : ''}`,
};
export const power = {
  solve(P) { const k = P.B ** (1 / (1 - P.alpha)); return { steps: [step('Dừng', `$k^*=B^{1/(1-\\alpha)}=${n(k)}$.`), step('Ổn định', `$G'(k^*)=\\alpha=${n(P.alpha)}<1$: ổn định, hội tụ đơn điệu.`)], answers: [ans('k', 'k*', k), ans('m', "G'(k*)", P.alpha), ans('k1', `k₁ khi k₀ = ${P.k0}`, P.B * P.k0 ** P.alpha)] }; },
  vary: (R) => ({ B: R.pick([1.5, 2, 3]), alpha: R.pick([0.25, 0.5, 0.75]), k0: R.pick([1, 16]) }),
  statement: (P) => `$k_{t+1}=${n(P.B)}k_t^{${n(P.alpha)}}$. Tìm điểm dừng dương, độ dốc tại đó và $k_1$ khi $k_0=${P.k0}$.`,
};
export const twins = {
  solve(P) { const a = S.steady(P), b = ramsey(P); return { steps: [step('Solow', `$sk^\\alpha=\\delta k$ cho $k^*=${n(a.k)}$.`), step('Ramsey', `$f'(k^*)=\\beta^{-1}-1+\\delta=${n(1 / P.beta - 1 + P.delta)}$ cho $k^*=${n(b.k)}$.`), step('Kết luận', 'Trùng trạng thái dừng không có nghĩa là trùng đường đi.')], answers: [ans('s', 'k* Solow', a.k), ans('r', 'k* Ramsey', b.k)] }; },
  vary: (R) => ({ alpha: 0.5, delta: R.pick([0.05, 0.1]), s: R.pick([0.2, 0.3, 0.4]), beta: R.pick([0.9, 0.95, 1 / 1.15]) }),
  statement: (P) => `$f(k)=\\sqrt k$, $\\delta=${n(P.delta)}$, dân số và công nghệ cố định. Solow có $s=${n(P.s)}$; Ramsey có hữu dụng log và $1/\\beta=${n(1 / P.beta)}$. Tính hai mức vốn dừng.`,
};
