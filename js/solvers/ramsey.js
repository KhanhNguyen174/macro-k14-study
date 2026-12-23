// Euler equations, Ramsey steady states, two-period choices (chapters 2, 4, 5).
import { UTIL, steady, transfer } from '../models/ramsey.js';
import { solve as two, adoption } from '../models/twoperiod.js';
import { hours as labour, cake as eat } from '../models/linear.js';
import { n, step, ans } from './util.js';

const U = {
  sg: { tex: (P) => `u(c)=\\ln(c-${n(P.cbar)})`, euler: '$c_{t+1}-\\theta=\\beta R_{t+1}(c_t-\\theta)$', ies: '$\\mathrm{IES}=1-\\theta/c$', d: '$\\Delta c=(\\beta R_{t+1}-1)(c_t-\\theta)$' },
  cara: { tex: (P) => `u(c)=-\\tfrac{1}{${n(P.eta)}}e^{-${n(P.eta)}c}`, euler: '$e^{\\eta(c_{t+1}-c_t)}=\\beta R_{t+1}$', ies: '$\\mathrm{IES}=1/(\\eta c)$', d: '$\\Delta c=\\ln(\\beta R_{t+1})/\\eta$' },
  quad: { tex: (P) => `u(c)=${n(P.a)}c-\\tfrac{${n(P.b)}}{2}c^2`, euler: '$a-bc_t=\\beta R_{t+1}(a-bc_{t+1})$', ies: '$\\mathrm{IES}=a/(bc)-1$', d: '$\\Delta c=(1-1/\\beta R_{t+1})(a/b-c_t)$' },
};
/** Final exam question 1 with numbers: IES, change in consumption, steady state, transfer. */
export const euler = {
  solve(P) {
    const u = U[P.u], M = UTIL[P.u], dp = M.next(P.poor, P.q, P) - P.poor, dr = M.next(P.rich, P.q, P) - P.rich;
    const S = P.alpha ? steady(P) : null, tr = P.T ? transfer(P.T, P.beta) : null;
    return {
      steps: [
        step('Euler', `${u.euler}.`), step('IES', `${u.ies}: hộ nghèo $${n(M.ies(P.poor, P))}$, hộ giàu $${n(M.ies(P.rich, P))}$.`),
        step('Thay đổi tiêu dùng', `${u.d}: hộ nghèo $${n(dp)}$, hộ giàu $${n(dr)}$.`),
        S && step('Trạng thái dừng', `Hữu dụng biên triệt tiêu: $\\alpha A(k^*)^{\\alpha-1}=\\beta^{-1}-1+\\delta=${n(1 / P.beta - 1 + P.delta)}$, nên $k^*=${n(S.k)}$ và $c^*=${n(S.c)}$.`),
        tr && step('Chuyển giao', `Với $\\beta R=1$ và vay được, tiêu dùng tăng đều mỗi kỳ: hôm nay $(1-\\beta)T=${n(tr.dc)}$, để dành $\\beta T=${n(tr.ds)}$. Hộ bị chặn vay tiêu hết $${n(P.T)}$.`),
      ].filter(Boolean),
      answers: [ans('iesP', 'IES hộ nghèo', M.ies(P.poor, P)), ans('iesR', 'IES hộ giàu', M.ies(P.rich, P)), ans('dP', 'Δc hộ nghèo', dp), ans('dR', 'Δc hộ giàu', dr),
        S && ans('k', 'k*', S.k), S && ans('c', 'c*', S.c), tr && ans('t', 'Tiêu thêm hôm nay khi vay được', tr.dc)].filter(Boolean),
    };
  },
  vary(R, base) {
    const P = { u: base.u, q: R.pick([1.05, 1.1, 1.2, 1.25]), alpha: 0.5, beta: 0.8, delta: 0.05, A: R.pick([1.2, 1.5, 1.8]), T: R.pick([1, 2, 5, 10]) };
    if (P.u === 'sg') { P.cbar = R.pick([0.5, 1, 1.5]); P.poor = P.cbar + R.pick([0.2, 0.5]); P.rich = P.cbar + R.pick([3, 4, 6]); }
    if (P.u === 'cara') { P.eta = R.pick([0.4, 0.5, 0.8]); P.poor = R.pick([0.5, 1]); P.rich = R.pick([4, 5]); }
    if (P.u === 'quad') { P.b = 1; P.a = R.pick([6, 8, 10]); P.poor = 1; P.rich = P.a - R.pick([1, 2]); P.T = R.pick([1, 2]); }
    return P;
  },
  statement: (P) => `Planner tối đa hoá $\\sum\\beta^t u(c_t)$ với $${U[P.u].tex(P)}$, $f(k)=${n(P.A)}k^{${n(P.alpha)}}$, $\\beta=${n(P.beta)}$, $\\delta=${n(P.delta)}$.\n\n1. Hai hộ tiêu dùng $c_t=${n(P.poor)}$ (nghèo) và $c_t=${n(P.rich)}$ (giàu), $\\beta R_{t+1}=${n(P.q)}$. Tính IES tại $c_t$ và $c_{t+1}-c_t$ của mỗi hộ.\n2. Tính $k^*$ và $c^*$.\n3. Mỗi hộ nhận $T=${n(P.T)}$ một lần khi $\\beta R=1$ và được vay tự do. Hôm nay tiêu thêm bao nhiêu?`,
};

/** Two parts of appendix F, problem 3. */
export const twoUtilities = {
  solve(P) {
    const d1 = P.x / P.eta, nx = (c) => P.a - (P.a - c) / P.q;
    return { steps: [step('CARA', `$\\Delta c=\\ln(\\beta R)/\\eta=${n(P.x)}/${n(P.eta)}=${n(d1)}$ cho cả hai hộ.`), step('Bậc hai', `$${n(P.a)}-c_t=${n(P.q)}(${n(P.a)}-c_{t+1})$ cho $c_{t+1}=${n(nx(P.c1))}$ và $${n(nx(P.c2))}$.`)],
      answers: [ans('d', 'CARA: Δc của mỗi hộ', d1), ans('q1', `Bậc hai: Δc khi c = ${P.c1}`, nx(P.c1) - P.c1), ans('q2', `Bậc hai: Δc khi c = ${P.c2}`, nx(P.c2) - P.c2)] };
  },
  vary: (R) => ({ eta: R.pick([0.25, 0.5, 0.8]), x: R.pick([0.05, 0.1, 0.2]), a: R.pick([8, 10, 12]), q: R.pick([1.25, 2, 4]), c1: R.int(1, 3), c2: R.int(4, 6) }),
  statement: (P) => `Hai hộ ở mức $c=${P.c1}$ và $c=${P.c2}$.\n\n1. CARA $u(c)=-e^{-\\eta c}/\\eta$ với $\\eta=${n(P.eta)}$ và $\\beta R=e^{${n(P.x)}}$. Tính $\\Delta c$ của mỗi hộ.\n2. $u(c)=${P.a}c-c^2/2$ và $\\beta R=${n(P.q)}$. Tính lại $\\Delta c$.`,
};

export const ramseySteady = {
  solve(P) {
    const S = steady(P);
    return { steps: [step('Mức lợi suất dừng', `$f'(k^*)=\\beta^{-1}-1+\\delta=${n(1 / P.beta - 1 + P.delta, 6)}$.`), step('Vốn và tiêu dùng', `$k^*=${n(S.k)}$, $y^*=${n(S.y)}$, $c^*=y^*-\\delta k^*=${n(S.c)}$.`), step('Golden Rule', `$f'(k)=\\delta$ cho $k^{GR}=${n(S.kGR)}$.`)],
      answers: [ans('k', 'k*', S.k), ans('y', 'y*', S.y), ans('c', 'c*', S.c), ans('g', 'k Golden Rule', S.kGR)] };
  },
  vary: (R) => ({ alpha: R.pick([0.3, 0.35, 0.4]), beta: R.pick([0.94, 0.95, 0.96, 0.97]), delta: R.pick([0.05, 0.06, 0.08, 0.1]) }),
  statement: (P) => `Ramsey với $f(k)=k^{${n(P.alpha)}}$, $\\delta=${n(P.delta)}$, $\\beta=${n(P.beta)}$. Tính $k^*$, $y^*$, $c^*$ và vốn Golden Rule.`,
};

export const logPolicy = {
  solve(P) {
    const s = P.alpha * P.beta, k = s ** (1 / (1 - P.alpha)), y = k ** P.alpha;
    return { steps: [step('Tỷ lệ tiết kiệm', `$s=\\alpha\\beta=${n(s)}$.`), step('Trạng thái dừng', `$k^*=s^{1/(1-\\alpha)}=${n(k, 5)}$, $y^*=${n(y, 5)}$, $c^*=(1-s)y^*=${n((1 - s) * y, 5)}$.`)],
      answers: [ans('s', 'Tỷ lệ tiết kiệm', s), ans('k', 'k*', k), ans('c', 'c*', (1 - s) * y)] };
  },
  vary: (R) => ({ alpha: R.pick([0.25, 0.3, 0.4, 0.5]), beta: R.pick([0.8, 0.9, 0.95]) }),
  statement: (P) => `Ramsey với $u=\\ln c$, $f(k)=k^{${n(P.alpha)}}$, $\\beta=${n(P.beta)}$ và khấu hao toàn phần. Tìm tỷ lệ tiết kiệm tối ưu, $k^*$ và $c^*$.`,
};

export const twoPeriod = {
  solve(P) {
    const r = two(P), b = P.ban ? two({ ...P, limit: 0 }) : null;
    return { steps: [step('Của cải', `$W=${n(P.y0)}+${n(P.y1)}/${n(P.R)}=${n(r.W)}$.`), step('Euler', `$c_1/c_0=(\\beta R)^{1/\\sigma}=${n(r.q, 6)}$.`), step('Lựa chọn', `$c_0=${n(r.c0)}$, $c_1=${n(r.c1)}$, tài sản $y_0-c_0=${n(r.a)}$.`), b && step('Cấm vay', b.binds ? `Ràng buộc chặn: $(c_0,c_1)=(${n(b.c0)},${n(b.c1)})$.` : 'Hộ để dành nên ràng buộc không chặn, lựa chọn giữ nguyên.')].filter(Boolean),
      answers: [ans('c0', 'c₀', r.c0), ans('c1', 'c₁', r.c1), ans('a', 'Tài sản cuối kỳ 0', r.a), b && ans('b0', 'c₀ khi cấm vay', b.c0), b && ans('b1', 'c₁ khi cấm vay', b.c1)].filter(Boolean) };
  },
  vary: (R, base) => (base.pv ? { pv: true, y0: R.pick([60, 100, 120]), y1: 0, R: R.pick([1.05, 1.1, 1.2]), beta: R.pick([0.8, 0.9, 0.95]) }
    : { ban: base.ban, y0: R.pick([30, 40, 50, 60]), y1: R.pick([80, 100, 120]), R: R.pick([1.05, 1.1, 1.25, 1.5]), beta: R.pick([0.6, 0.8, 0.9]) }),
  statement: (P) => (P.pv ? `Hộ có $B=${n(P.y0)}$ ở kỳ 0 và không có thu nhập kỳ 1, tối đa hoá $\\ln c_0+${n(P.beta)}\\ln c_1$, lợi suất gộp $1+r=${n(P.R)}$. Tính $c_0$, $c_1$ và tài sản.`
    : `Hộ có $\\ln c_0+${n(P.beta)}\\ln c_1$, thu nhập $(${n(P.y0)},${n(P.y1)})$, $R=${n(P.R)}$. Tính $c_0$, $c_1$ và tài sản khi được vay tự do.${P.ban ? ' Giải lại khi cấm vay.' : ''}`),
};

export const growthRatio = {
  solve(P) {
    const q = P.beta * P.R, r = (s) => q ** (1 / s);
    return { steps: [step('So với 1', `$\\beta R=${n(q, 6)}$.`), step('Tỷ lệ', `$(\\beta R)^{1/\\sigma}$ là $${n(r(P.s1), 6)}$ với $\\sigma=${n(P.s1)}$ và $${n(r(P.s2), 6)}$ với $\\sigma=${n(P.s2)}$.`)],
      answers: [ans('r1', `c₁/c₀ khi σ = ${P.s1}`, r(P.s1)), ans('r2', `c₁/c₀ khi σ = ${P.s2}`, r(P.s2))] };
  },
  vary: (R) => ({ beta: R.pick([0.9, 0.95, 0.96]), R: R.pick([1.02, 1.1, 1.2, 1.3]), s1: R.pick([2, 3, 4]), s2: R.pick([0.5, 1]) }),
  statement: (P) => `CRRA với $\\beta=${n(P.beta)}$, $R=${n(P.R)}$. Tính $c_1/c_0$ khi $\\sigma=${n(P.s1)}$, rồi khi $\\sigma=${n(P.s2)}$.`,
};

export const tech = {
  solve(P) {
    const r = P.k0.map((k0) => adoption({ ...P, k0 }));
    return { steps: [step('Ngưỡng', `$k_0^{crit}=\\dfrac{\\lambda(1+\\beta)}{a\\beta\\gamma}=${n(r[0].crit)}$.`), ...r.map((x, i) => step(`k₀ = ${P.k0[i]}`, x.adopt ? `Trên ngưỡng, dùng nghiệm nội: $k_e=${n(x.ke)}$, $k_1=${n(x.k1)}$, $c_0=${n(x.c0)}$.` : `Dưới ngưỡng, nghiệm góc: $k_e=0$, $k_1=\\dfrac{\\beta\\gamma k_0}{1+\\beta}=${n(x.k1)}$.`))],
      answers: [ans('crit', 'Ngưỡng k₀', r[0].crit), ...r.flatMap((x, i) => [ans(`e${i}`, `kₑ khi k₀ = ${P.k0[i]}`, x.ke), ans(`k${i}`, `k₁ khi k₀ = ${P.k0[i]}`, x.k1)])] };
  },
  vary(R) { const P = { beta: R.pick([0.8, 0.9]), gamma: R.pick([1.1, 1.2, 1.5]), a: R.pick([1, 2, 3]), lambda: R.pick([1, 1.5, 2]) }; const c = adoption({ ...P, k0: 1 }).crit; return { ...P, k0: [Math.max(0.1, Math.floor(c * 7) / 10), Math.ceil(c * 15) / 10] }; },
  statement: (P) => `$u=\\ln c$, $f(k)=\\gamma k$, $A(k_e)=1+ak_e$, chi phí công nghệ $\\lambda k_e$. Cho $\\beta=${n(P.beta)}$, $\\gamma=${n(P.gamma)}$, $a=${n(P.a)}$, $\\lambda=${n(P.lambda)}$.\n\n1. Tính ngưỡng $k_0$ để đầu tư công nghệ.\n2. Tìm $k_e$ và $k_1$ khi $k_0=${n(P.k0[0])}$ và khi $k_0=${n(P.k0[1])}$.`,
};

export const debtInvest = {
  solve(P) {
    const B = P.A + 1 - P.delta, C = (P.beta * B ** P.theta) ** (1 / (1 - P.theta)), m = C / (1 + C), net = P.A - P.r - P.delta;
    return { steps: [step('Lợi ích ròng của nợ', `$A-r-\\delta=${n(net)}$.`), step('Tỷ lệ để dành', `$C=[\\beta(A+1-\\delta)^\\theta]^{1/(1-\\theta)}=${n(C)}$, $C/(1+C)=${n(m)}$.`), step('Vốn kỳ sau', `$k_1=${n(m)}\\,[${n(B)}\\cdot${n(P.k0)}+${n(net)}\\cdot${n(P.E)}]=${n(m * (B * P.k0 + net * P.E))}$, đạo hàm theo $E$ là $${n(m * net)}$.`)],
      answers: [ans('net', 'A − r − δ', net), ans('k1', 'k₁', m * (B * P.k0 + net * P.E)), ans('d', '∂k₁/∂E', m * net)] };
  },
  vary: (R) => ({ A: R.pick([0.2, 0.3, 0.5]), delta: R.pick([0.05, 0.1]), r: R.pick([0.04, 0.1, 0.25]), beta: R.pick([0.8, 0.9]), theta: 0.5, k0: R.int(1, 4), E: R.int(1, 3) }),
  statement: (P) => `$f(k)=${n(P.A)}k$, $\\delta=${n(P.delta)}$, vay $E=${P.E}$ với lãi ròng $r=${n(P.r)}$, $k_0=${P.k0}$, $u(c)=c^\\theta/\\theta$ với $\\theta=${n(P.theta)}$, $\\beta=${n(P.beta)}$. Nợ được trả trong kỳ 0 cùng khấu hao, như mô hình gốc. Tính $k_1$ và $\\partial k_1/\\partial E$.`,
};

export const hours = {
  solve(P) {
    const r = labour(P), r2 = labour({ ...P, w: P.w2 });
    return { steps: [step('Ngưỡng lương', `$\\beta b/\\alpha=${n(r.reservation)}$.`), step(`w = ${P.w}`, `$\\ell=${n(r.l)}$, $x=${n(r.x)}$.`), step(`w = ${P.w2}`, `$\\ell=${n(r2.l)}$, $x=${n(r2.x)}$.`)],
      answers: [ans('res', 'Ngưỡng lương', r.reservation), ans('l', `ℓ* khi w = ${P.w}`, r.l), ans('x', `x* khi w = ${P.w}`, r.x), ans('l2', `ℓ* khi w = ${P.w2}`, r2.l), ans('x2', `x* khi w = ${P.w2}`, r2.x)] };
  },
  vary: (R) => { const alpha = R.pick([0.5, 0.6, 0.75]), w = R.pick([8, 10, 12]); return { alpha, beta: +(1 - alpha).toFixed(2), p: R.pick([1, 2]), b: R.pick([0, 2, 4, 5]), w, w2: 2 * w }; },
  statement: (P) => `$U=${n(P.alpha)}\\log x+${n(P.beta)}\\log(1-\\ell)$, $p=${P.p}$, thu nhập ngoài lao động $b=${P.b}$. Tính mức lương ngưỡng, rồi $\\ell^*$ và $x^*$ khi $w=${P.w}$ và khi $w=${P.w2}$.`,
};

export const cake = {
  solve(P) {
    const o = eat(P, 3);
    return { steps: [step('Policy', `$c_t=(1-\\beta)(1-\\delta)k_t=${n((1 - P.beta) * (1 - P.delta), 6)}k_t$, $k_{t+1}=${n(P.beta * (1 - P.delta), 6)}k_t$.`), step('Hai ngày đầu', `$c_0=${n(o[0].c, 6)}$, $k_1=${n(o[0].k1, 6)}$, $c_1=${n(o[1].c, 6)}$, $k_2=${n(o[1].k1, 6)}$.`)],
      answers: [ans('g', 'cₜ₊₁/cₜ', P.beta * (1 - P.delta)), ans('c0', 'c₀', o[0].c), ans('k1', 'k₁', o[0].k1), ans('c1', 'c₁', o[1].c), ans('k2', 'k₂', o[1].k1)] };
  },
  vary: (R) => ({ beta: R.pick([0.8, 0.9, 0.95]), delta: R.pick([0.05, 0.1, 0.2]), k0: R.pick([1, 10, 100]) }),
  statement: (P) => `Bánh $k_0=${P.k0}$, mỗi ngày hỏng tỷ lệ $\\delta=${n(P.delta)}$ trước khi ăn, $u=\\log c$, $\\beta=${n(P.beta)}$. Tính tốc độ $c_{t+1}/c_t$, rồi $c_0,k_1,c_1,k_2$.`,
};
