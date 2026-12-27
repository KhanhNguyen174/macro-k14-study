// Flashcards (Leitner) and the progress page with data export / import.
import { cards as cardStore, attempts, notes, progress, practiceLog, settings, snapshot, restore, profile, profiles, setProfile } from '../store.js';
import { review, isDue, summarize, ymd } from '../srs.js';
import { makeExport, parseExport, mergeData, notesMarkdown } from '../backup.js';
import { renderMath } from '../math.js';
import { hydrate, esc } from './read.js';
import { source } from '../loader.js';
import { TAGS } from './practice.js';

const BOX_NAMES = ['chưa học', 'ôn sau 1 ngày', '2 ngày', '4 ngày', '8 ngày', '16 ngày'];
const KINDS = { formula: 'Công thức', concept: 'Câu hỏi khái niệm', term: 'Thuật ngữ' };
const chLabel = (n) => `Chương ${n}`;

// ------------------------------------------------------------------ flashcards
let sess = null; // { queue: [id], total, right, wrong, revealed, filter }; `{filter}` alone = no session

export function renderCards(main, data, manifest) {
  const byId = new Map(data.cards.map((c) => [c.id, c]));
  const filter = sess?.filter || { chapter: 'all', kind: 'all' };
  const states = cardStore.all();
  const today = ymd(new Date());
  const pool = data.cards.filter((c) => (filter.chapter === 'all' || c.chapters.includes(+filter.chapter)) && (filter.kind === 'all' || c.kind === filter.kind));
  const sum = summarize(states, pool.map((c) => c.id), today);
  const chapters = [...new Set(data.cards.flatMap((c) => c.chapters))].sort((a, b) => a - b);

  const filters = `
    <div class="card-filters">
      <label>Chương <select data-f="chapter"><option value="all">Tất cả</option>${chapters.map((n) => `<option value="${n}"${String(filter.chapter) === String(n) ? ' selected' : ''}>${chLabel(n)}</option>`).join('')}</select></label>
      <label>Loại <select data-f="kind">${[['all', 'Tất cả'], ...Object.entries(KINDS)].map(([v, t]) => `<option value="${v}"${filter.kind === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    </div>`;

  const shell = (inner, busy = false) => `<article class="page${busy ? '' : ' wide'}" data-page="cards">
    ${busy ? '<h1 class="sr-only">Thẻ ghi nhớ</h1>' : `<header class="page-head"><h1>Thẻ ghi nhớ</h1>
    <p class="lede">Nhớ được thì thẻ quay lại thưa dần: 1, 2, 4, 8 rồi 16 ngày. Quên thì về đầu. Nhớ nghĩa là viết ra được, không phải thấy quen.</p></header>${filters}`}${inner}</article>`;

  const start = (queue) => { sess = { queue, total: queue.length, right: 0, wrong: 0, revealed: false, filter }; paint(); };

  const overview = () => { const top = Math.max(1, ...sum.boxes); return `
    <div class="boxes" role="img" aria-label="${sum.boxes.map((n, i) => `${BOX_NAMES[i]}: ${n} thẻ`).join('; ')}">${sum.boxes.map((n, i) => `<div class="bx"><b>${n}</b><i style="height:${((n / top) * 9).toFixed(2)}rem"></i><span>${BOX_NAMES[i]}</span></div>`).join('')}</div>
    <p class="btn-row"><button class="btn primary" data-start="due"${sum.due ? '' : ' disabled'}>Học ${Math.min(20, sum.due)} thẻ đến hạn</button>
      <button class="btn" data-start="all"${sum.total ? '' : ' disabled'}>Học cả ${sum.total} thẻ đang lọc</button></p>
    <p class="quiet">${sum.due} thẻ đến hạn hôm nay. Mỗi lượt 20 thẻ.</p>`; };

  const paint = () => {
    if (!sess?.queue) { main.innerHTML = shell(overview()); return bind(); }
    if (!sess.queue.length) {
      main.innerHTML = shell(`<section class="panel-box"><h2>Xong lượt này</h2>
        <p>${sess.right} lần nhớ, ${sess.wrong} lần chưa nhớ trên ${sess.total} thẻ. Thẻ chưa nhớ sẽ quay lại ngày mai.</p>
        <p><button class="btn primary" data-done>Về tổng quan</button></p></section>`);
      return bind();
    }
    const c = byId.get(sess.queue[0]);
    main.innerHTML = shell(`<section class="deck" aria-live="polite">
        <div class="top"><span>Còn ${sess.queue.length} thẻ</span><span>${KINDS[c.kind]}${c.chapters.length ? `, ${chLabel(c.chapters[0])}` : ''}</span><button class="btn small quiet" data-done>Dừng</button></div>
        <div class="flash-card"><div class="face prose" lang="${c.lang}">${c.front}</div>${sess.revealed ? `<div class="back prose" lang="${c.lang}">${c.back}</div>` : ''}</div>
        <div class="grade">${sess.revealed ? '<button class="btn" data-grade="wrong">Chưa nhớ <kbd>1</kbd></button><button class="btn primary" data-grade="right">Nhớ <kbd>2</kbd></button>' : '<button class="btn primary only" data-reveal>Hiện đáp án <kbd>Space</kbd></button>'}</div>
      </section>`, true);
    hydrate(main); renderMath(main); bind();
    main.querySelector('[data-reveal],[data-grade="right"]')?.focus({ preventScroll: true });
  };

  const answer = (right) => {
    const id = sess.queue.shift();
    cardStore.set(id, review(cardStore.all()[id], right));
    if (right) sess.right++; else { sess.wrong++; sess.queue.push(id); } // a wrong card comes back later this session
    sess.revealed = false;
    paint();
  };

  function bind() {
    main.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.start) {
        const states2 = cardStore.all();
        start(pool.filter((c) => b.dataset.start === 'all' || isDue(states2[c.id], today)).map((c) => c.id).sort(() => Math.random() - .5).slice(0, b.dataset.start === 'due' ? 20 : undefined));
      } else if (b.hasAttribute('data-reveal')) { sess.revealed = true; paint(); }
      else if (b.dataset.grade) answer(b.dataset.grade === 'right');
      else if (b.hasAttribute('data-done')) { sess = { filter }; renderCards(main, data, manifest); }
    };
    main.onchange = (e) => {
      const f = e.target.dataset.f; if (!f) return;
      sess = { filter: { ...filter, [f]: e.target.value } };
      renderCards(main, data, manifest);
    };
  }
  window.__cardKeys?.abort?.();
  const ac = new AbortController(); window.__cardKeys = ac;
  document.addEventListener('keydown', (e) => {
    if (!sess?.queue?.length || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select')) return;
    if (!document.querySelector('[data-page="cards"]')) return ac.abort();
    if (!sess.revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); sess.revealed = true; paint(); }
    else if (sess.revealed && (e.key === '1' || e.key === '2')) { e.preventDefault(); answer(e.key === '2'); }
  }, { signal: ac.signal });
  paint();
}

// ------------------------------------------------------------------ progress + data
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderProgress(main, { manifest, cards, problems, titles, toast }) {
  const read = progress.get().read;
  const log = practiceLog.all();
  const states = cardStore.all();
  const today = ymd(new Date());
  const st = settings.get();
  const countdown = st.examDate ? Math.round((new Date(`${st.examDate}T00:00:00`) - new Date(`${today}T00:00:00`)) / 864e5) : null;
  const sum = summarize(states, cards.map((c) => c.id), today);
  const noteCount = notes.all().length;
  const miss = log.filter((x) => x.grade !== 'right');
  const byTag = {};
  for (const x of miss) for (const t of x.tags) byTag[t] = (byTag[t] || 0) + 1;
  const tried = new Set(log.map((x) => x.base));
  const untried = problems.filter((p) => !tried.has(p.id));

  const rows = manifest.chapters.map((c) => {
    const n = Number(c.num), cc = cards.filter((x) => x.chapters.includes(n));
    const mastered = cc.filter((x) => (states[x.id]?.box ?? 0) >= 4).length, probs = log.filter((x) => x.chapter === n), right = probs.filter((x) => x.grade === 'right').length;
    const pct = cc.length ? Math.round((100 * mastered) / cc.length) : 0;
    return `<li><a href="#ch${c.num}"><span class="num">${n}</span><span class="t" lang="en">${esc(c.shortTitle)}</span>
      <span class="bar" role="img" aria-label="${pct}% thẻ đã vững"><i style="width:${pct}%"></i></span>
      <span class="d">${read[`ch${c.num}`] ? 'đã đọc' : 'chưa đọc'}, vững ${mastered}/${cc.length} thẻ${probs.length ? `, đúng ${right}/${probs.length} bài` : ''}</span></a></li>`;
  }).join('');

  const names = profiles();
  main.innerHTML = `<article class="page wide" data-page="progress">
    <header class="page-head"><h1>Tiến độ và dữ liệu</h1>
    <p class="lede">Mọi thứ lưu trong trình duyệt này, theo hồ sơ. Xuất ra tệp JSON để sao lưu hoặc chuyển máy.</p></header>
    <div class="prog-top">
      <section class="panel-box"><h2>Ngày thi</h2>
        ${countdown == null ? '<p>Chưa có ngày thi Macro được xác nhận. Nhập ngày khi có thông báo để hiện đếm ngược.</p>' : `<p class="big"><strong>${countdown >= 0 ? `Còn ${countdown} ngày` : `Đã qua ${-countdown} ngày`}</strong></p>`}
        <form class="inline" data-exam><label>Ngày thi <input type="date" name="d" value="${esc(st.examDate || '')}"></label>
          <button class="btn small">Lưu</button>${st.examDate ? '<button type="button" class="btn small quiet" data-exam-clear>Xoá</button>' : ''}</form></section>
      <section class="panel-box"><h2>Hôm nay</h2>
        <p>${sum.due} thẻ đến hạn. ${sum.due ? '<a href="#cards">Học thẻ</a>' : ''}</p>
        ${untried.length ? `<p>${problems.length - untried.length}/${problems.length} bài đã tự chấm. Bài tiếp theo: <a href="#practice-${untried[0].id.toLowerCase()}">${untried[0].titleHtml}</a></p>` : `<p>Đã tự chấm cả ${problems.length} bài ít nhất một lần.</p>`}
        ${Object.keys(byTag).length ? `<p>Lỗi hay gặp</p><div class="chips">${Object.entries(byTag).sort((a, b) => b[1] - a[1]).map(([t, k]) => `<span class="chip">${esc(TAGS[t] || t)}: ${k}</span>`).join('')}</div>` : ''}</section>
    </div>
    <h2 class="h-sec">Từng chương</h2>
    <ol class="prog-list">${rows}</ol>
    <section class="panel-box"><h2>Dữ liệu của bạn</h2>
      <p>Hồ sơ <strong>${esc(profile())}</strong>: ${noteCount} ghi chú, ${log.length} lần tự chấm, ${Object.keys(states).length} thẻ đã học, ${Object.keys(attempts.all()).length} bài làm nháp.</p>
      <p class="btn-row"><button class="btn primary" data-export>Xuất JSON</button>
        <label class="btn" tabindex="0" data-import-label>Nhập JSON<input type="file" accept="application/json,.json" data-import hidden></label>
        <button class="btn" data-export-md${noteCount ? '' : ' disabled'}>Xuất ghi chú (Markdown)</button>
        ${source === 'enc' ? '<button class="btn quiet" data-lock>Khoá / đổi tài khoản</button>' : ''}</p>
      <p class="quiet">Nhập sẽ gộp: mục mới hơn thắng, mục chỉ có ở một bên được giữ. Bạn xem số lượng và xác nhận trước khi ghi. Tệp xuất chỉ chứa ghi chú và bài làm của bạn.</p>
      <form class="inline" data-profile><label>Hồ sơ <input type="text" name="p" list="profiles" value="${esc(profile())}" maxlength="24" autocomplete="off"></label>
        <datalist id="profiles">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist><button class="btn small">Chuyển hoặc tạo</button></form>
      <p class="quiet">Mỗi hồ sơ có ghi chú, thẻ và tiến độ riêng. Đổi hồ sơ sẽ tải lại trang.</p>
    </section>
  </article>`;

  const again = { manifest, cards, problems, titles, toast };
  main.onsubmit = (e) => {
    e.preventDefault();
    if (e.target.matches('[data-exam]')) { settings.set({ examDate: e.target.d.value || undefined }); toast('Đã lưu ngày thi.'); renderProgress(main, again); }
    if (e.target.matches('[data-profile]')) {
      const to = e.target.p.value;
      if (!setProfile(to)) return toast('Tên hồ sơ cần ít nhất một chữ hoặc số.');
      location.reload();
    }
  };
  main.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-exam-clear')) { settings.set({ examDate: undefined }); renderProgress(main, again); }
    if (b.hasAttribute('data-export')) {
      const env = makeExport(snapshot(), profile());
      download(`macro-k14-${profile()}-${ymd(new Date())}.json`, JSON.stringify(env, null, 2), 'application/json');
      toast('Đã xuất tệp JSON.');
    }
    if (b.hasAttribute('data-export-md')) download(`macro-k14-ghi-chu-${ymd(new Date())}.md`, notesMarkdown(notes.all(), titles), 'text/markdown');
    if (b.hasAttribute('data-lock')) location.reload();
  };
  main.onchange = async (e) => {
    if (!e.target.matches('[data-import]')) return;
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const env = parseExport(await file.text());
      const { data, stats } = mergeData(snapshot(), env.data);
      const line = (k, t) => (stats[k] ? `${t}: +${stats[k].added} mới, ${stats[k].updated} cập nhật, ${stats[k].kept} giữ bản hiện tại` : null);
      const msg = [`Nhập từ hồ sơ "${env.profile}" (xuất ${String(env.exportedAt).slice(0, 10)}) vào hồ sơ "${profile()}":`,
        line('notes', 'Ghi chú'), line('attempts', 'Bài làm'), line('log', 'Nhật ký chấm'), line('cards', 'Thẻ'), line('progress', 'Chương đã đọc'), line('settings', 'Cài đặt'), line('highlights', 'Đoạn tô màu'),
        '', 'Gộp vào dữ liệu hiện tại?'].filter((x) => x !== null).join('\n');
      if (!confirm(msg)) return toast('Đã huỷ, không thay đổi gì.');
      if (!restore(data)) return toast('Không ghi hết được: bộ nhớ trình duyệt đầy hoặc bị chặn.');
      toast('Đã nhập và gộp dữ liệu.'); renderProgress(main, again);
    } catch (err) { toast(err.message); }
  };
}

