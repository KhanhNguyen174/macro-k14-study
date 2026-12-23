// Practice: problem list (with error log and exam setup), one problem (original or numeric
// variant), and exam mode. Ladder: editorial hints -> steps -> answer. Numbers graded by numparse.
import { attempts, practiceLog, examState } from '../store.js';
import { esc } from './read.js';
import { solveProblem, variant, PROBLEM_SOLVER, isDrill } from '../solvers/index.js';
import { mathHtml } from '../solvers/util.js';
import { grade } from '../numparse.js';
import { renderMath } from '../math.js';
import { modesFor, htmlToText } from '../ask.js';

const LEVEL = { 1: 'cơ bản', 2: 'chuẩn syllabus', 3: 'mức đề thi' };
export const TAGS = {
  sign: 'Sai dấu', 'corner-regime': 'Quên góc / sai chế độ', timing: 'Nhầm kỳ, nhầm chỉ số', tvc: 'Quên TVC / điều kiện biên',
  scaling: 'Nhầm tổng, bình quân, hiệu quả', algebra: 'Đại số', interpretation: 'Diễn giải', 'wrong-model': 'Sai mô hình',
};
const GRADES = { right: 'Đúng', close: 'Gần đúng', wrong: 'Sai' };
const MARK = { correct: ['ok', 'đúng'], close: ['close', 'gần đúng'], wrong: ['bad', 'sai'], invalid: ['bad', 'không đọc được số'] };
const pad2 = (n) => String(n).padStart(2, '0');
const route = (id, seed) => `#practice-${id.toLowerCase()}${seed ? `~${seed}` : ''}`;
const newSeed = () => 1 + Math.floor(Math.random() * 99999);
let timer = null;
export const stopTimers = () => { clearInterval(timer); timer = null; };

/** Tiny Markdown for generated variant statements: paragraphs, numbered lists, pipe tables. */
function mdLite(md) {
  return md.split(/\n\n+/).map((blk) => {
    const lines = blk.split('\n');
    if (lines[0].startsWith('|')) {
      const rows = lines.filter((l) => !/^\|[-\s|]+\|$/.test(l)).map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      return `<table><thead><tr>${rows[0].map((c) => `<th>${mathHtml(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${mathHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    if (lines.every((l) => /^\d+\.\s/.test(l))) return `<ol>${lines.map((l) => `<li>${mathHtml(l.replace(/^\d+\.\s/, ''))}</li>`).join('')}</ol>`;
    return `<p>${mathHtml(blk)}</p>`;
  }).join('');
}

const PART = /^<(?:p|h\d)[^>]*>(?:<strong>)?\s*((?:Part (?:\([a-z]\)|[A-Z])|Step \d+|Question \d+|\([a-z]\))[^<]*)/;
/** Group the pack's solution blocks into steps at "Part (a)", "Step 1", "Question 2"... */
export function rungsOf(p) {
  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  let out = [];
  for (const b of p.solution) {
    const m = b.html.match(PART);
    if (m || !out.length) out.push({ title: m ? plain(m[1]).split(/[.:]\s/)[0].replace(/[.:]$/, '').slice(0, 70) : 'Lời giải', html: '' });
    out.at(-1).html += b.html;
  }
  // a long lead-in or many short steps still opens in at most eight stops
  if (out.length > 8) { const per = Math.ceil(out.length / 8), g = []; for (let i = 0; i < out.length; i += per) { const x = out.slice(i, i + per); g.push({ title: x.length > 1 ? `${x[0].title} … ${x.at(-1).title.split(' — ')[0]}` : x[0].title, html: x.map((y) => y.html).join('') }); } out = g; }
  return out;
}

/** Everything the page needs for one problem, original (seed = null) or variant. */
function model(data, id, seed) {
  const p = data.problems.find((x) => x.id === id);
  if (!p) return null;
  if (seed && PROBLEM_SOLVER[id]) {
    const v = variant(id, seed);
    return { p, key: v.id, seed, lang: 'vi', statement: mdLite(v.statement), stepRungs: v.steps.map((s) => ({ title: s.title, html: `<p>${mathHtml(s.md)}</p>`, note: 'solver', lang: 'vi' })), answers: v.answers, answerHtml: '', solverSteps: null };
  }
  const s = solveProblem(id);
  return {
    p, key: p.id, seed: null, lang: p.lang,
    statement: `${p.setup ? `<div class="setup" lang="vi"><p class="lbl">Tóm tắt đề (biên tập)</p>${p.setup.replace(/\s\(([b-h])\)\s/g, '<br>($1) ')}</div>` : ''}${p.statement.map((b) => b.html).join('')}`,
    stepRungs: rungsOf(p).map((r) => ({ ...r, note: 'nguyên văn tài liệu', lang: p.lang })),
    answers: s?.answers || [], answerHtml: p.answer || '', solverSteps: s?.steps || null,
  };
}

const answersTable = (answers) => `<table class="decomp"><tbody>${answers.map((a) => `<tr><td>${esc(a.label)}</td><td>${esc(fmt(a.value))}</td></tr>`).join('')}</tbody></table>`;
function fmt(v) {
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  for (let d = 2; d <= 64; d++) { const k = Math.round(v * d); if (Math.abs(k / d - v) < 1e-9) return `${k}/${d} ≈ ${(+v.toFixed(4))}`; }
  return String(+v.toFixed(4));
}

const idp = (key) => key.replace(/[^\w-]/g, '_');
function numericHtml(m, saved = {}, { reveal = true } = {}) {
  const px = idp(m.key);
  if (!m.answers.length) return '';
  return `<section class="numeric" aria-label="Trả lời bằng số">
    <h2 class="h-sec">Trả lời bằng số <small>Nhận 80/3, 26.67, 26,67 và cả sqrt(2)/4.</small></h2>
    <div class="num-grid">${m.answers.map((a) => `
      <label class="num-row"><span>${esc(a.label)}</span>
        <input type="text" inputmode="decimal" autocomplete="off" data-ans="${a.key}" value="${esc(saved[a.key] || '')}" aria-describedby="m-${px}-${a.key}">
        <output id="m-${px}-${a.key}" class="mark" aria-live="polite"></output></label>`).join('')}</div>
    ${reveal ? '<button type="button" class="btn small" data-check>Kiểm đáp số</button> <span class="num-summary"></span>' : ''}
  </section>`;
}

function checkNumbers(root, m) {
  let ok = 0, close = 0, filled = 0;
  for (const a of m.answers) {
    const inp = root.querySelector(`[data-ans="${a.key}"]`), out = root.querySelector(`#m-${idp(m.key)}-${a.key}`);
    if (!inp || !out) continue;
    if (!inp.value.trim()) { out.textContent = ''; out.className = 'mark'; out.removeAttribute('aria-label'); continue; }
    filled++;
    const g = grade(inp.value, a.value);
    const [cls, word] = MARK[g];
    out.innerHTML = `<svg aria-hidden="true"><use href="#i-${cls === 'ok' ? 'check' : 'x'}"/></svg>`; out.className = `mark ${cls}`; out.title = word; out.setAttribute('aria-label', word);
    if (g === 'correct') ok++; else if (g === 'close') close++;
  }
  return { ok, close, filled, total: m.answers.length };
}

function selfGradeHtml(key) {
  return `<section class="selfgrade" data-key="${esc(key)}" aria-label="Tự chấm">
    <h2 class="h-sec">Tự chấm</h2>
    <div class="seg" role="group" aria-label="Kết quả">${Object.entries(GRADES).map(([k, t]) => `<button type="button" data-grade="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
    <p class="quiet ask-why">Nếu chưa đúng, lỗi nằm ở đâu? Chọn được nhiều.</p>
    <div class="chips">${Object.entries(TAGS).map(([k, t]) => `<button type="button" class="chip" data-tag="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
    <p class="btn-row"><button type="button" class="btn small primary" data-log disabled>Lưu vào nhật ký</button> <span class="log-msg quiet" role="status"></span></p>
  </section>`;
}

function bindSelfGrade(root, { key, base, chapter }) {
  const box = root.querySelector(`.selfgrade[data-key="${CSS.escape(key)}"]`);
  if (!box) return;
  let g = null; const tags = new Set();
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-grade],[data-tag],[data-log]');
    if (!b) return;
    if (b.dataset.grade) { g = b.dataset.grade; box.querySelectorAll('[data-grade]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
    if (b.dataset.tag) { tags.has(b.dataset.tag) ? tags.delete(b.dataset.tag) : tags.add(b.dataset.tag); b.setAttribute('aria-pressed', String(tags.has(b.dataset.tag))); }
    if (b.hasAttribute('data-log')) {
      const ok = practiceLog.add({ id: key, base, chapter, grade: g, tags: [...tags] });
      box.querySelector('.log-msg').textContent = ok ? `Đã lưu: ${GRADES[g]}${tags.size ? `, ${[...tags].map((t) => TAGS[t]).join(', ')}` : ''}.` : 'Không lưu được (bộ nhớ trình duyệt).';
    }
    box.querySelector('[data-log]').disabled = !g;
  });
}

// ---------------------------------------------------------------- list
function logSummary() {
  const log = practiceLog.all();
  if (!log.length) return '<p>Chưa có lần tự chấm nào. Làm xong một bài, bấm “Lưu vào nhật ký” để thấy mình hay sai ở đâu.</p>';
  const misses = log.filter((x) => x.grade !== 'right'), byTag = {}, byCh = {};
  for (const x of misses) { for (const t of x.tags) byTag[t] = (byTag[t] || 0) + 1; if (x.chapter != null) byCh[x.chapter] = (byCh[x.chapter] || 0) + 1; }
  const worst = Object.entries(byCh).sort((a, b) => b[1] - a[1])[0];
  return `<p>${log.length} lần tự chấm: ${log.length - misses.length} đúng, ${misses.length} chưa đúng.</p>
    ${Object.keys(byTag).length ? `<div class="chips">${Object.entries(byTag).sort((a, b) => b[1] - a[1]).map(([t, k]) => `<span class="chip">${esc(TAGS[t] || t)}: ${k}</span>`).join('')}</div>` : ''}
    ${worst ? `<p>Chương nhiều lỗi nhất: <a href="#ch${pad2(worst[0])}">Chương ${worst[0]}</a> (${worst[1]} lần).</p>` : ''}`;
}

export function renderPracticeList(main, data) {
  const chapters = [...new Set(data.problems.map((p) => p.chapter))].sort((a, b) => a - b);
  const row = (p) => {
    const a = attempts.get(p.id);
    const tag = a.opened?.answer ? '<span class="tag ok">đã xem đáp án</span>' : a.text ? '<span class="tag">đang làm</span>' : '<span class="tag"></span>';
    return `<li><a href="${route(p.id)}"><span class="num">${p.num}</span><span class="t">${p.titleHtml}</span><span class="d">Chương ${p.chapter}, ${LEVEL[p.level]}</span>${tag}</a></li>`;
  };
  const group = (g) => {
    const list = data.problems.filter((p) => p.group === g.id);
    const body = g.id !== 'worked' ? `<ol class="pr-list">${list.map(row).join('')}</ol>`
      : [...new Set(list.map((p) => p.chapter))].sort((a, b) => a - b).map((c) => `<h3 id="ch-${c}w">Chương ${c}</h3><ol class="pr-list">${list.filter((p) => p.chapter === c).map(row).join('')}</ol>`).join('');
    return `<section class="pr-group" data-group="${g.id}"><h2>${esc(g.title)}</h2><p>${esc(g.note)}</p>${body}</section>`;
  };
  const open = examState.get() && !examState.get().submitted;
  main.innerHTML = `<article class="page wide" data-page="practice">
    <header class="page-head"><h1>Luyện bài</h1>
    <p class="lede">${data.problems.length} bài có lời giải của tài liệu. Tự làm trước, rồi mở từng nấc gợi ý. Bài nào cũng đổi được số để luyện lại.</p></header>
    <div class="pr-filter" role="group" aria-label="Lọc theo chương"><button type="button" class="chip" data-ch="" aria-pressed="true">Tất cả</button>${chapters.map((c) => `<button type="button" class="chip" id="ch-${c}" data-ch="${c}" aria-pressed="false">Chương ${c}</button>`).join('')}</div>
    <div class="pr-groups">${data.groups.map(group).join('')}</div>
    <div class="pr-tools">
      <section class="panel-box" id="exam-setup"><h2>Tự thi có tính giờ</h2>
        <p>Gợi ý bị ẩn cho tới khi nộp. Đề mẫu 120 phút gồm một câu Ramsey và một câu OLG, đúng cấu trúc ba đề cuối kỳ.</p>
        <p class="btn-row"><button class="btn primary" type="button" data-mock>Thi thử một đề cuối kỳ</button>${open ? '<a class="btn" href="#exam">Tiếp tục đề đang làm</a>' : ''}</p>
        <details class="fold"><summary>Tự chọn chương và thời gian</summary>
          <form class="exam-form"><fieldset><legend>Chương</legend><div class="chips">${chapters.map((c) => `<label class="chip"><input type="checkbox" name="ch" value="${c}" checked> ${c}</label>`).join('')}</div></fieldset>
            <div class="exam-row"><label class="field"><span>Số bài</span><input type="number" name="n" min="1" max="${data.problems.length}" value="4"></label>
              <label class="field"><span>Số phút</span><input type="number" name="min" min="5" max="240" value="60"></label>
              <label class="toggle"><input type="checkbox" name="variants" checked><span>Đổi số mới mỗi lần</span></label></div>
            <button class="btn">Bắt đầu</button></form></details></section>
      <section class="panel-box"><h2>Nhật ký lỗi</h2>${logSummary()}</section>
    </div>
  </article>`;
  const filter = (c) => {
    main.querySelectorAll('.pr-filter [data-ch]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ch === c)));
    main.querySelectorAll('.pr-list > li').forEach((li, i) => { const p = data.problems.find((x) => li.querySelector('a').getAttribute('href') === route(x.id)); li.hidden = !!c && String(p.chapter) !== c; void i; });
    main.querySelectorAll('.pr-group h3').forEach((h) => { h.hidden = !!c && !h.nextElementSibling.querySelector('li:not([hidden])'); });
    main.querySelectorAll('.pr-group').forEach((g) => { g.hidden = !g.querySelector('li:not([hidden])'); });
  };
  main.querySelector('.pr-filter').addEventListener('click', (e) => { const b = e.target.closest('[data-ch]'); if (b) filter(b.dataset.ch); });
  const want = location.hash.match(/\/ch-(\d+)$/)?.[1];
  if (want) filter(want);
  const begin = (items, minutes) => {
    if (examState.get() && !examState.get().submitted && !confirm('Bỏ đề đang làm và tạo đề mới?')) return;
    examState.set({ startedAt: Date.now(), minutes, items, answers: {}, submitted: false });
    location.hash = '#exam';
  };
  main.querySelector('[data-mock]').addEventListener('click', () => {
    const papers = ['main', 'v1', 'backup'], k = papers[Math.floor(Math.random() * 3)];
    begin(data.problems.filter((p) => p.paper === k).map((p) => ({ id: p.id, seed: null })), 120);
  });
  main.querySelector('.exam-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, chs = [...f.querySelectorAll('[name=ch]:checked')].map((x) => +x.value);
    const pool = data.problems.filter((p) => chs.includes(p.chapter)).map((p) => p.id);
    if (!pool.length) return alert('Chọn ít nhất một chương.');
    const n = Math.max(1, Math.min(pool.length, +f.n.value || 4));
    const pick = [...pool].sort(() => Math.random() - 0.5).slice(0, n).sort();
    begin(pick.map((id) => ({ id, seed: f.variants.checked ? newSeed() : null })), Math.max(5, +f.min.value || 60));
  });
}

// ---------------------------------------------------------------- one problem
export function renderProblem(main, data, id, seed, opts = {}) {
  const m = model(data, id, seed);
  if (!m) throw new Error('no problem');
  const { p } = m;
  const a = attempts.get(m.key);
  const i = data.problems.indexOf(p), prev = data.problems[i - 1], next = data.problems[i + 1];
  const rungs = [
    ...p.hints.map((h, k) => ({ key: `hint${k + 1}`, title: `Gợi ý ${k + 1}`, note: 'biên tập', html: h, lang: 'vi' })),
    ...m.stepRungs.map((r, k) => ({ key: `step${k + 1}`, title: m.stepRungs.length > 1 && !seed ? `Lời giải ${k + 1}/${m.stepRungs.length}` : r.title, note: r.note, html: r.html, lang: r.lang })),
    { key: 'answer', title: 'Đáp án ngắn', note: seed ? 'tính lại theo số mới' : 'biên tập', html: `${m.answerHtml}${m.answers.length ? answersTable(m.answers) : ''}`, lang: 'vi' },
  ];
  const opened = a.opened || {};
  main.innerHTML = `<article class="page problem" data-page="practice-${id.toLowerCase()}">
    <header class="page-head problem-head"><h1>${p.titleHtml}${seed ? ', số mới' : ''}</h1>
      <p class="meta-line"><span>Bài ${p.num}${seed ? `, bộ số ${seed}` : ''}</span><a href="${p.href}">Chương ${p.chapter}</a><span>${LEVEL[p.level]}</span></p>
      <p class="btn-row">${seed ? `<a class="btn small" href="${route(id)}">Về đề gốc</a>` : ''}${PROBLEM_SOLVER[id] ? `<a class="btn small" href="${route(id, newSeed())}">${seed ? 'Đổi số khác' : isDrill(id) ? 'Luyện bằng số' : 'Đổi số mới'}</a>` : ''}</p>
      ${seed ? '<p class="quiet">Đề do máy tạo từ cùng mô hình (biên tập). Gợi ý dùng chung với đề gốc, lời giải và đáp số được tính lại.</p>' : ''}</header>
    <section class="statement prose" lang="${m.lang}" aria-label="Đề bài">${m.statement}</section>
    <section class="attempt field">
      <label for="attempt">Bài làm của bạn <span class="saved" id="saved">${a.text ? 'đã lưu' : ''}</span></label>
      <textarea id="attempt" placeholder="Viết các bước trước khi mở gợi ý. Tự lưu trong trình duyệt này.">${esc(a.text)}</textarea>
    </section>
    <div class="ask-bar" aria-label="Ask Claude"><span class="ask-lbl">Ask Claude</span>
      ${modesFor('problem').map((x) => `<button type="button" class="btn small" data-ask-mode="${x.id}">${esc(x.label)}</button>`).join('')}</div>
    ${numericHtml(m, a.numbers || {})}
    <section class="ladder" aria-label="Thang gợi ý">
      <h2>Gợi ý và lời giải</h2><p>Mở từng nấc khi đã thử. Gợi ý và đáp án ngắn là phần biên tập.</p>
      ${rungs.map((r, k) => {
        const isOpen = !!opened[r.key], canOpen = k === 0 || !!opened[rungs[k - 1].key];
        return `<div class="rung${isOpen ? ' open' : ''}" data-rung="${r.key}"><span class="stop" aria-hidden="true">${k + 1}</span>
          <h3>${mathHtml(isOpen || !seed || !r.key.startsWith('step') ? r.title : `Bước ${r.key.slice(4)}`)}<small>${r.note}</small></h3>
          ${isOpen ? `<div class="content prose" lang="${r.lang}" tabindex="-1">${r.html}</div>` : canOpen ? `<button class="btn small" data-open="${r.key}">Mở</button>` : ''}</div>`;
      }).join('')}
      ${rungs.some((r) => !opened[r.key]) ? '<button class="btn quiet small" data-open-all>Mở hết</button>' : ''}
      ${m.solverSteps && opened.answer ? `<details class="fold"><summary>Tính lại từng bước (biên tập)</summary>
        <ol class="steps">${m.solverSteps.map((s) => `<li><b>${esc(s.title)}.</b> ${mathHtml(s.md)}</li>`).join('')}</ol></details>` : ''}
    </section>
    ${selfGradeHtml(m.key)}
    <footer class="ch-foot"><p class="src">Nguồn: <code>${esc(p.src.replace(/:(\d+)–\1$/, ':$1'))}</code></p><div class="turn">
      ${prev ? `<a href="${route(prev.id)}"><small>Bài ${prev.num}</small><span>${prev.titleHtml}</span></a>` : '<span></span>'}
      ${next ? `<a class="fwd" href="${route(next.id)}"><small>Bài ${next.num}</small><span>${next.titleHtml}</span></a>` : ''}</div>
    </footer>
  </article>`;
  renderMath(main);

  const ta = main.querySelector('#attempt'), saved = main.querySelector('#saved');
  let t;
  ta.addEventListener('input', () => {
    clearTimeout(t); saved.textContent = 'đang lưu…';
    t = setTimeout(() => { saved.textContent = attempts.save(m.key, { text: ta.value }) ? 'đã lưu' : 'không lưu được (bộ nhớ đầy?)'; }, 400);
  });
  const numbers = () => Object.fromEntries([...main.querySelectorAll('[data-ans]')].map((x) => [x.dataset.ans, x.value]));
  main.querySelector('[data-check]')?.addEventListener('click', () => {
    const r = checkNumbers(main, m);
    attempts.save(m.key, { numbers: numbers() });
    main.querySelector('.num-summary').textContent = r.filled ? `${r.ok}/${r.total} đúng${r.close ? `, ${r.close} gần đúng` : ''}` : 'Chưa nhập số nào.';
  });
  if (a.numbers) checkNumbers(main, m);
  main.querySelector('.ladder').addEventListener('click', (e) => {
    const b = e.target.closest('[data-open],[data-open-all]');
    if (!b) return;
    const op = { ...(attempts.get(m.key).opened || {}) }, now = new Date().toISOString();
    if (b.hasAttribute('data-open-all')) rungs.forEach((r) => (op[r.key] ||= now)); else op[b.dataset.open] = now;
    attempts.save(m.key, { opened: op, text: ta.value, numbers: numbers() });
    const y = window.scrollY;
    renderProblem(main, data, id, seed, opts);
    window.scrollTo(0, y);
    main.querySelector(`[data-rung="${b.dataset.open}"] .content`)?.focus({ preventScroll: true });
  });
  bindSelfGrade(main, { key: m.key, base: id, chapter: p.chapter });
  const readAskCtx = () => {
    const typedNums = m.answers
      .map((x) => { const v = main.querySelector(`[data-ans="${x.key}"]`)?.value?.trim(); return v ? `${x.label}: ${v}` : null; })
      .filter(Boolean);
    const solParts = m.stepRungs.map((s) => (s.title ? `${s.title}: ${htmlToText(s.html)}` : htmlToText(s.html)));
    if (m.answerHtml) solParts.push(htmlToText(m.answerHtml));
    return {
      kind: 'problem',
      title: `Bài ${p.num}${seed ? ` · bộ số ${seed}` : ''} · ${p.title}`,
      src: seed ? `${p.src} (bộ số ${seed})` : p.src,
      text: htmlToText(m.statement),
      attempt: ta.value,
      numbers: typedNums,
      solution: solParts.join('\n\n'),
      answers: m.answers.map((x) => `${x.label}: ${fmt(x.value)}`).join('; '),
    };
  };
  opts.setAsk?.(readAskCtx);
  main.querySelector('.ask-bar')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ask-mode]');
    if (b) opts.onAsk?.(b.dataset.askMode, readAskCtx());
  });
}

// ---------------------------------------------------------------- exam
export function renderExam(main, data) {
  stopTimers();
  const st = examState.get();
  if (!st) { main.innerHTML = '<article class="page"><header class="page-head"><h1>Đề thi luyện tập</h1><p class="lede">Chưa có đề nào đang làm.</p></header><p><a class="btn primary" href="#practice/exam-setup">Tạo đề</a></p></article>'; return; }
  const items = st.items.map((it) => ({ ...it, m: model(data, it.id, it.seed) })).filter((x) => x.m);
  const end = st.startedAt + st.minutes * 60000;
  const results = st.submitted ? items.map((it) => {
    let ok = 0, close = 0;
    for (const a of it.m.answers) { const g = grade(st.answers[it.m.key]?.[a.key] || '', a.value); if (g === 'correct') ok++; else if (g === 'close') close++; }
    return { ok, close, total: it.m.answers.length };
  }) : null;
  main.innerHTML = `<article class="page problem${st.submitted ? "" : " sitting"}" data-page="exam">
    <header class="page-head"><h1>Đề thi luyện tập</h1>
      <p class="lede">${items.length} bài trong ${st.minutes} phút. ${st.submitted ? 'Đã nộp: xem lời giải và tự chấm từng câu.' : 'Gợi ý bị ẩn cho tới khi nộp. Bài làm tự lưu.'}</p></header>
    <p class="exam-bar"><span class="timer" aria-live="off"></span></p>
    ${items.map((it, k) => { const r = results?.[k]; return `<section class="exam-item" data-key="${esc(it.m.key)}">
      <h2>Câu ${k + 1}. ${it.m.p.titleHtml}</h2>${r?.total ? `<p class="quiet">Đáp số: ${r.ok}/${r.total} đúng${r.close ? `, ${r.close} gần đúng` : ''}.</p>` : ''}
      <div class="statement prose" lang="${it.m.lang}">${it.m.statement}</div>
      <label class="field attempt"><span>Bài làm</span><textarea data-work="${esc(it.m.key)}" ${st.submitted ? 'readonly' : ''}>${esc(st.answers[it.m.key]?._work || '')}</textarea></label>
      ${numericHtml(it.m, st.answers[it.m.key] || {}, { reveal: false })}
      ${st.submitted ? `<details class="fold" open><summary>Lời giải và đáp án</summary>
        ${it.seed ? `<ol class="steps">${it.m.stepRungs.map((s) => `<li><b>${esc(s.title)}.</b> ${s.html}</li>`).join('')}</ol>` : `<div class="prose" lang="${it.m.lang}">${it.m.stepRungs.map((s) => s.html).join('')}</div>`}
        ${it.m.answers.length ? answersTable(it.m.answers) : ''}</details>${selfGradeHtml(it.m.key)}` : ''}
    </section>`; }).join('')}
    <p class="btn-row">${st.submitted ? '<button class="btn" data-end>Kết thúc và xoá đề</button> <a class="btn quiet" href="#practice">Về Luyện bài</a>' : '<button class="btn primary" data-submit>Nộp bài</button>'}</p>
  </article>`;
  renderMath(main);
  const save = () => {
    const cur = examState.get(); if (!cur || cur.submitted) return;
    for (const sec of main.querySelectorAll('.exam-item')) {
      const k = sec.dataset.key;
      cur.answers[k] = { ...Object.fromEntries([...sec.querySelectorAll('[data-ans]')].map((x) => [x.dataset.ans, x.value])), _work: sec.querySelector('[data-work]').value };
    }
    examState.set(cur);
  };
  const submit = () => { save(); const cur = examState.get(); cur.submitted = true; examState.set(cur); renderExam(main, data); window.scrollTo(0, 0); };
  main.querySelector('article').addEventListener('input', save); // not on <main>: it outlives this render
  main.querySelector('[data-submit]')?.addEventListener('click', () => { if (confirm('Nộp bài? Sau khi nộp không sửa được.')) submit(); });
  main.querySelector('[data-end]')?.addEventListener('click', () => { examState.clear(); location.hash = '#practice'; });
  if (st.submitted) {
    for (const it of items) {
      const sec = main.querySelector(`.exam-item[data-key="${CSS.escape(it.m.key)}"]`);
      checkNumbers(sec, it.m);
      bindSelfGrade(sec, { key: it.m.key, base: it.id, chapter: it.m.p.chapter });
    }
  }
  const tick = () => {
    const el = main.querySelector('.timer');
    if (!el || !el.isConnected) return stopTimers();
    if (st.submitted) { el.textContent = 'Đã nộp'; return stopTimers(); }
    const left = Math.max(0, end - Date.now());
    el.textContent = `Còn ${Math.floor(left / 60000)}:${pad2(Math.floor((left % 60000) / 1000))}`;
    if (left === 0) { stopTimers(); submit(); }
  };
  tick();
  if (!st.submitted) timer = setInterval(tick, 1000);
}
