// Front page: the chart, the final exams, the chapters.
import { progress, profile, settings, attempts } from '../store.js';
import { esc } from './read.js';
import { PARTS } from '../parts.js';
import { plate } from '../plates.js';
import { mountChart } from '../chart.js';
import { ymd } from '../srs.js';
import { source } from '../loader.js';

export function homeHtml(M, probs) {
  const read = progress.get().read;
  const last = localStorage.getItem(`mk14macro.${profile()}.lastChapter`);
  const exam = probs.problems.filter((p) => p.group === 'exam');
  const { examDate } = settings.get();
  const left = examDate ? Math.round((new Date(`${examDate}T00:00:00`) - new Date(`${ymd(new Date())}T00:00:00`)) / 864e5) : null;
  const papers = [['Đề chính', exam.filter((p) => /main/.test(p.paper))], ['Bản 1', exam.filter((p) => /v1/.test(p.paper))], ['Đề dự phòng', exam.filter((p) => /backup/.test(p.paper))]];
  const state = (p) => { const a = attempts.get(p.id); return a.opened?.answer ? 'đã xem đáp án' : a.text ? 'đang làm' : ''; };
  return `<article data-page="home">
    <section class="sea" aria-label="Hải đồ Ramsey">
      <div class="sea-chart" id="chart"></div>
      <div class="cartouche">
        <h1 lang="en">Advanced Macroeconomics</h1>
        <p>Pre-Master K14. ${M.chapters.length} chương, ${M.counts.problems} bài luyện, ${M.counts.cards} thẻ ghi nhớ.</p>
        <p class="btn-row"><a class="btn primary" href="#${last || 'ch01'}">${last ? `Đọc tiếp Chương ${Number(last.slice(2))}` : 'Bắt đầu Chương 1'}</a><a class="btn" href="#practice">Luyện bài</a></p>
        ${left != null && left >= 0 ? `<p class="count-down"><b>${left}</b> ngày tới kỳ thi</p>` : ''}
      </div>
      <div class="helm">
        <p class="log" aria-live="polite"></p>
        <div class="helm-btns" role="group" aria-label="Chọn điểm xuất phát">
          <button type="button" class="btn small" data-c="saddle">Đúng luồng</button>
          <button type="button" class="btn small" data-c="1.105">Tiêu hơi nhiều</button>
          <button type="button" class="btn small" data-c="0.985">Tiêu hơi ít</button>
        </div>
      </div>
    </section>
    <p class="chart-key">Mỗi điểm là một cặp vốn <i>k</i> và tiêu dùng <i>c</i>. Con số là số kỳ trước khi kế hoạch bắt đầu từ đó thất bại: phía trên thì hết vốn, phía dưới thì vốn vượt mức Golden Rule. Chỉ saddle path đi mãi được. Bấm vào một điểm bất kỳ để thả tàu. Tham số theo <a href="#ch04">Chương 4</a>, §4.16.2.</p>

    <div class="page wide home-body">
      <section class="exam-desk" aria-labelledby="h-exam">
        <div><h2 id="h-exam">Ba đề cuối kỳ</h2><p>Mỗi đề có một câu Ramsey và một câu OLG, làm trong 120 phút. Cùng một khung, chỉ đổi hàm hữu dụng hoặc chi phí nuôi con.</p>
          <p class="btn-row"><a class="btn" href="#practice/exam-setup">Tự thi có tính giờ</a></p></div>
        <div class="papers">${papers.map(([t, list]) => `<div class="paper"><h3>${t}</h3><ul>${list.map((p) => `<li><a href="#practice-${p.id.toLowerCase()}">${p.titleHtml}</a>${state(p) ? `<small>${state(p)}</small>` : ''}</li>`).join('')}</ul></div>`).join('')}</div>
      </section>
      ${PARTS.map((part) => `<section class="part"><h2 lang="en">${esc(part.title)}</h2>
        <ol class="folio n${part.chapters.length}">${M.chapters.filter((c) => part.chapters.includes(Number(c.num))).map((c) => {
          const n = Number(c.num), k = probs.problems.filter((p) => p.chapter === n).length;
          return `<li><a href="#ch${c.num}"><span class="plate">${plate(n)}</span><span class="t"><b>${n}</b><span lang="en">${esc(c.shortTitle)}</span></span><span class="d">${c.sections.filter((s) => s.title).length} mục${k ? `, ${k} bài luyện` : ''}${read[`ch${c.num}`] ? '<em>đã đọc</em>' : ''}</span></a></li>`;
        }).join('')}</ol></section>`).join('')}
      <section class="part"><h2>Phụ lục</h2>
        <ol class="index">${M.appendices.map((a) => `<li><a href="#${a.page}"><b>${a.id.toUpperCase()}</b>${esc(a.shortTitle)}</a></li>`).join('')}</ol></section>
      <p class="quiet">Nội dung dựng ngày ${esc(M.builtAt.slice(0, 10))}, ${source === 'enc' ? 'giải mã trong bộ nhớ của tab này' : 'đọc trực tiếp từ máy (chế độ phát triển)'}.</p>
    </div>
  </article>`;
}

const END = {
  empty: (v) => `<b class="bad">Hết vốn</b> sau ${v.t} kỳ: tiêu dùng tăng mãi cho tới khi không còn gì để đầu tư.`,
  golden: (v) => `<b class="bad">Tích luỹ quá mức</b>: sau ${v.t} kỳ vốn vượt Golden Rule mà tiêu dùng cứ giảm.`,
  arrive: (v) => `<b class="ok">Tới trạng thái dừng</b> sau ${v.t} kỳ, tại <i>k*</i> = 5.44 và <i>c*</i> = 1.39.`,
  time: () => '<b class="ok">Vẫn trong luồng</b> sau 90 kỳ.',
};

export function mountHome(main) {
  const box = main.querySelector('#chart'), log = main.querySelector('.log');
  const size = () => (window.innerWidth < 768 ? 's' : window.innerWidth < 1100 ? 'm' : 'l');
  let api, small;
  const mount = () => {
    api?.destroy();
    small = size();
    const view = small === 's'
      ? { k: [0, 14], c: [0.4, 2.2], W: 390, H: 430, dx: 46, dy: 36, uk: 1, uc: 0.2, label: 0.62 }
      : small === 'm' ? { k: [0, 18], c: [0.2, 2.8], W: 900, H: 480, dx: 58, dy: 40, uk: 1, uc: 0.2, label: 0.62 }
      : { k: [0, 18], c: [0.2, 3], W: 1440, H: 660, dx: 66, dy: 45, uk: 1, uc: 0.2, label: 0.62, cTop: 1.98, keep: (x, y) => x < 660 && y < 330 };
    api = mountChart(box, view, { onVoyage: (v) => { log.innerHTML = `<span class="from"><i>k</i>₀ = ${v.k0.toFixed(2)}, <i>c</i>₀ = ${v.c0.toFixed(3)}</span> ${END[v.end](v)}`; } });
  };
  mount();
  main.querySelector('.helm-btns').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (b) api.plot(2.72, b.dataset.c === 'saddle' ? api.saddleAt(2.72) : +b.dataset.c);
  });
  const onResize = () => { if (size() !== small) mount(); };
  window.addEventListener('resize', onResize);
  return () => { api.destroy(); window.removeEventListener('resize', onResize); };
}
