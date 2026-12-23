// OLG problems (chapter 6).
import { contraception, bride, diamond } from '../models/olg.js';
import { n, step, ans } from './util.js';

export const contraceptive = {
  solve(P) {
    const a = contraception(P), b = contraception({ ...P, kappa: P.kappa2 }), t = P.cost === 'time';
    const L = (e, k) => `$H=${n(e.H)}$, $n^d=${n(e.nd)}$, $n=${n(e.n)}$${t ? `, $h=${n(e.h)}$` : ''}, $k^*=${n(e.k)}$, $w^*=${n(e.w)}$ (với $\\kappa=${n(k)}$).`;
    return { steps: [step('Điều kiện', `$\\phi u=${n(P.phi * P.u)}<1$ nên $n^d>0$ với mọi $\\kappa$.`), step('Trước', L(a, P.kappa)), step('Sau', L(b, P.kappa2)), step('Kiểm tra', `$s^*/n^*=${n(a.s / a.n)}=k^*$.`), step('So sánh', '$n^d$ tăng, $n$ giảm, $k^*$ tăng.')],
      answers: [ans('nd', `nᵈ khi κ = ${P.kappa}`, a.nd), ans('n', `n khi κ = ${P.kappa}`, a.n), ans('k', `k* khi κ = ${P.kappa}`, a.k), ans('n2', `n khi κ = ${P.kappa2}`, b.n), ans('k2', `k* khi κ = ${P.kappa2}`, b.k)] };
  },
  vary: (R, base) => ({ cost: base.cost, A: R.pick([6, 10, 12]), alpha: 0.5, beta: R.pick([0.5, 0.8]), gamma: R.pick([0.5, 0.7]), phi: R.pick([0.1, 0.2, 0.25]), u: R.pick([1, 2]), kappa: R.pick([0.2, 0.4]), kappa2: R.pick([0.6, 0.8]) }),
  statement: (P) => `OLG với $Y=${n(P.A)}K^{0.5}L^{0.5}$, khấu hao toàn phần, $\\beta=${n(P.beta)}$, $\\gamma=${n(P.gamma)}$, $\\phi=${n(P.phi)}$, $u=${P.u}$. Mỗi con ${P.cost === 'time' ? 'lấy $\\phi$ đơn vị thời gian' : 'tốn $\\phi w$ hàng hoá'}. $k$ là vốn trên người trẻ.\n\n1. Với $\\kappa=${n(P.kappa)}$, tính $n^d$, $n$ và $k^*$.\n2. Làm lại với $\\kappa=${n(P.kappa2)}$ và giải thích chiều thay đổi.`,
};
/** Appendix F problem 4: next period's capital under both costs, from k = 1. */
export const twoCosts = {
  solve(P) {
    const g = contraception({ ...P, cost: 'goods' }), t = contraception({ ...P, cost: 'time' });
    return { steps: [step('Phần chung', `$H=${n(t.H)}$, $n^d=${n(t.nd)}$, $n=${n(t.n)}$.`), step('Tốn thời gian', `$h=${n(t.h)}$, $w=(1-\\alpha)A(k/h)^\\alpha=${n(t.wage(P.k))}$, $k'=${n(t.map(P.k))}$.`), step('Tốn tiền', `$w=${n(g.wage(P.k))}$, $k'=${n(g.map(P.k))}$.`)],
      answers: [ans('nd', 'nᵈ', t.nd), ans('n', 'n', t.n), ans('kt', 'Vốn kỳ sau, tốn thời gian', t.map(P.k)), ans('kg', 'Vốn kỳ sau, tốn tiền', g.map(P.k))] };
  },
  vary: (R) => ({ A: R.pick([2, 4, 6]), alpha: 0.5, beta: R.pick([0.5, 0.8]), gamma: 0.5, phi: R.pick([0.1, 0.2]), u: R.pick([1, 2]), kappa: R.pick([0.25, 0.5, 0.75]), k: 1 }),
  statement: (P) => `$Y=${P.A}K^{0.5}L^{0.5}$, khấu hao toàn phần, $\\beta=${n(P.beta)}$, $\\gamma=${n(P.gamma)}$, $\\phi=${n(P.phi)}$, $u=${P.u}$, $\\kappa=${n(P.kappa)}$, $k_t=1$ trên người trẻ. Tính $n^d$, $n$ và $k_{t+1}$ khi mỗi con lấy $\\phi$ thời gian, rồi khi tốn $\\phi w_t$ hàng hoá.`,
};
export const brideprice = {
  solve(P) {
    const r = P.p.map((p) => bride({ ...P, p }));
    return { steps: [step('Vốn', '$f=n/\\sqrt p$, chi phí cho con là $2\\sqrt p\\,n$, nên $k^*=2\\beta\\sqrt p/\\gamma$.'), ...r.map((x, i) => step(`p = ${P.p[i]}`, `$k^*=${n(x.k)}$, $w^*=${n(x.w)}$, $n^*=${n(x.n)}$, $f^*=${n(x.f)}$; ngưỡng lương $${n(x.wBar)}$: ${x.poly ? 'đa thê' : 'một vợ'}.`))],
      answers: r.flatMap((x, i) => [ans(`k${i}`, `k* khi p = ${P.p[i]}`, x.k), ans(`n${i}`, `n* khi p = ${P.p[i]}`, x.n), ans(`f${i}`, `f* khi p = ${P.p[i]}`, x.f)]) };
  },
  vary: (R) => ({ A: R.pick([8, 12, 16]), alpha: 0.5, beta: R.pick([0.5, 0.8]), gamma: R.pick([0.5, 1]), p: R.pick([[0.25, 1], [0.25, 4], [1, 4], [1, 2.25]]) }),
  statement: (P) => `OLG với sính lễ: $Y=${P.A}K^{0.5}L^{0.5}$, khấu hao toàn phần, $\\beta=${n(P.beta)}$, $\\gamma=${n(P.gamma)}$, chi phí gia đình $pf+n^2/f$. Tính $k^*$, $n^*$, $f^*$ khi $p=${n(P.p[0])}$ và khi $p=${n(P.p[1])}$. Mỗi trường hợp là đa thê hay một vợ?`,
};
export const diamondSteady = {
  solve(P) {
    const E = diamond(P);
    return { steps: [step('Hệ số chuyển tiếp', `$B=\\dfrac{\\beta(1-\\alpha)A}{(1+\\beta)(1+n)}=${n(E.B, 6)}$.`), step('Trạng thái dừng', `$k=B^{1/(1-\\alpha)}=${n(E.k, 6)}$, $w=${n(E.w, 6)}$, $R=1+r-\\delta=${n(E.R, 6)}$, $s=${n(E.s, 6)}=(1+n)k$.`), step('Golden Rule', `$k^{GR}=${n(E.kGR, 6)}$. $R$ ${E.over ? 'thấp' : 'cao'} hơn $1+n=${n(1 + P.n)}$ nên nền kinh tế ${E.over ? 'thừa vốn, phi hiệu quả động' : 'không thừa vốn'}.`)],
      answers: [ans('k', 'k dừng', E.k), ans('w', 'w', E.w), ans('R', 'R gộp', E.R), ans('g', 'k Golden Rule', E.kGR)] };
  },
  vary: (R) => ({ A: 1, alpha: R.pick([0.25, 0.3, 0.35]), beta: R.pick([0.8, 0.95, 1]), n: R.pick([0.02, 0.2, 0.5, 1]), delta: R.pick([0.1, 0.5, 1]) }),
  statement: (P) => `Diamond với $u=\\ln c+${n(P.beta)}\\ln d$, $f(k)=k^{${n(P.alpha)}}$, $n=${n(P.n)}$, $\\delta=${n(P.delta)}$. Tính $k$, $w$ và lợi suất gộp $R$ ở trạng thái dừng, vốn Golden Rule, và cho biết nền kinh tế có thừa vốn không.`,
};
