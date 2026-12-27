// Shell: boot (unlock if needed), hash router, contents panel, notes drawer, theme, shortcuts.
import { needsUnlock, getJSON, source } from './loader.js';
import { showUnlock } from './unlock.js';
import { renderMath } from './math.js';
import { notes, progress, onChange, examState, profile } from './store.js';
import { initMarker, paintPage } from './marker.js';
import { chapterView, docView, hydrate, markNotes, esc } from './views/read.js';
import { homeHtml, mountHome } from './views/home.js';
import { drawerHtml, notesPageHtml, quoteOf } from './views/notes.js';
import { renderPracticeList, renderProblem, renderExam, stopTimers } from './views/practice.js';
import { LABS, labById } from './labs/registry.js';
import { renderCards, renderProgress } from './views/study.js';
import { askDrawerHtml, blockText } from './ask.js';
import { PARTS, partOf } from './parts.js';
import { plate } from './plates.js';

const $ = (s) => document.querySelector(s);
const main = $('#main'), nav = $('#nav'), drawer = $('#drawer');
let M; // manifest
let current = { page: 'home', title: '' };
let draft = null;
let drawerMode = null; // 'notes' | 'ask' | null
let askCtx = null, askMode = 'explain', askProvider = null;
let leave = null; // cleanup of the page being left

const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400); };

// ---------------- boot ----------------
async function boot() {
  if (needsUnlock()) return showUnlock($('#unlock'), start);
  start();
}

async function start() {
  try {
    M = await getJSON('manifest.json');
  } catch {
    main.innerHTML = `<div class="page"><p class="banner">Không tải được nội dung (${source}). Chạy <code>npm run build</code> rồi tải lại.</p></div>`;
    $('#app').hidden = false;
    return;
  }
  $('#app').hidden = false;
  renderNav();
  bindShell();
  route();
}

// ---------------- contents panel ----------------
const pageTitles = () => ({
  ...Object.fromEntries(M.chapters.map((c) => [`ch${c.num}`, `Chương ${Number(c.num)} · ${c.shortTitle}`])),
  ...Object.fromEntries(M.appendices.map((a) => [a.page, `Phụ lục ${a.id.toUpperCase()} · ${a.shortTitle}`])),
  guide: 'Hướng dẫn đọc',
});

function renderNav() {
  const read = progress.get().read;
  const tick = (p) => (read[p] ? '<svg class="done" role="img" aria-label="Đã đọc"><use href="#i-check"/></svg>' : '');
  nav.innerHTML = `<div class="nav-in">
    <div class="nav-ch">${PARTS.map((p) => `<section><h2 lang="en">${esc(p.title)}</h2><ol>${M.chapters.filter((c) => p.chapters.includes(Number(c.num))).map((c) => `<li><a href="#ch${c.num}" data-page="ch${c.num}"><span class="num">${Number(c.num)}</span><span lang="en">${esc(c.shortTitle)}</span>${tick(`ch${c.num}`)}</a></li>`).join('')}</ol></section>`).join('')}</div>
    <section class="nav-ap"><h2>Phụ lục</h2><ol>${M.appendices.map((a) => `<li><a href="#${a.page}" data-page="${a.page}"><span class="num">${a.id.toUpperCase()}</span><span>${esc(a.shortTitle)}</span></a></li>`).join('')}</ol></section>
    <section class="nav-tools"><h2>Học và luyện</h2><ul>
      ${[['home', 'Trang đầu'], ['labs', 'Lab tương tác'], ['practice', 'Luyện bài, đề cuối kỳ'], ['cards', 'Thẻ ghi nhớ'], ['progress', 'Tiến độ và dữ liệu'], ['notes', 'Ghi chú'], ['guide', 'Hướng dẫn đọc một trang']].map(([p, t]) => `<li><a href="#${p}" data-page="${p}"><span>${t}</span></a></li>`).join('')}
    </ul><p class="who">Hồ sơ: ${esc(profile())}</p></section>
  </div>`;
  updateNavCurrent();
}

function updateNavCurrent() {
  const page = current.page.startsWith('practice') || current.page === 'exam' ? 'practice' : current.page.startsWith('labs') ? 'labs' : current.page;
  nav.querySelectorAll('a[data-page]').forEach((a) => (a.dataset.page === page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const tab = /^(ch|ap|guide)/.test(page) && page !== 'apb' ? 'read' : page;
  document.querySelectorAll('[data-tab]').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const last = localStorage.getItem(`mk14macro.${profile()}.lastChapter`);
  if (last) document.querySelector('.tabbar [data-tab="read"]').href = `#${last}`;
}

// ---------------- router ----------------
async function route() {
  const raw = decodeURIComponent(location.hash.slice(1)) || 'home';
  const [page, target] = raw.split(/\/(.+)/);
  closeNav();
  stopTimers();
  leave?.(); leave = null;
  main.onclick = main.onchange = main.onsubmit = null; // study views set these on <main>
  draft = null; // an unsaved note belongs to the page it was started on
  askProvider = null;
  if (page === current.page && target && main.querySelector('article')) { // same page: only move
    if (goTo(target)) return;
  }
  try {
    await render(page);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<article class="page"><header class="page-head"><h1>Không có trang này</h1>
      <p class="lede">Đường dẫn <code>#${esc(raw)}</code> không dẫn tới trang nào. Mở Mục lục ở góc trên, hoặc chọn một nơi dưới đây.</p></header>
      <p class="btn-row"><a class="btn primary" href="#home">Về trang đầu</a><a class="btn" href="#labs">Lab</a><a class="btn" href="#practice">Luyện bài</a></p></article>`;
    current = { page, title: 'Không tìm thấy' };
  }
  paintPage(main);
  $('#crumb').innerHTML = current.title;
  document.title = `${current.plain || 'Macro K14'} · Ôn tập`;
  document.body.dataset.at = current.page.replace(/[\d-].*$/, '');
  updateNavCurrent();
  if (!drawer.hidden) { if (drawerMode === 'notes') openDrawer(false); else closeDrawer(); }
  updateCount();
  if (!(target && goTo(target))) window.scrollTo(0, 0);
  trackSections();
  main.focus({ preventScroll: true });
}

function goTo(target) {
  const el = document.getElementById(target) || main.querySelector(`[data-bid="${CSS.escape(target)}"]`);
  if (!el) return false;
  el.scrollIntoView({ block: 'start' });
  el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1700);
  return true;
}

async function render(page) {
  let m;
  if (page === 'home') {
    const probs = await getJSON('problems.json');
    current = { page, title: '', plain: 'Macro K14' };
    main.innerHTML = homeHtml(M, probs);
    leave = mountHome(main);
  } else if ((m = page.match(/^ch(\d\d)$/))) {
    const [ch, probs] = await Promise.all([getJSON(`chapters/${m[1]}.json`), getJSON('problems.json')]);
    current = { page, title: `Chương ${Number(m[1])} · <span lang="en">${esc(ch.shortTitle)}</span>`, plain: `Chương ${Number(m[1])}` };
    main.innerHTML = chapterView(ch, { manifest: M, problems: probs.problems, labs: LABS });
    localStorage.setItem(`mk14macro.${profile()}.lastChapter`, page);
    hydrate(main);
    mountLabs(main);
  } else if ((m = page.match(/^ap([a-h])$/)) || page === 'guide') {
    const doc = await getJSON(m ? `appendices/${m[1]}.json` : 'guide.json');
    const name = m ? `Phụ lục ${m[1].toUpperCase()}` : 'Hướng dẫn đọc';
    current = { page, title: m ? `${name} · ${esc(doc.shortTitle)}` : name, plain: name };
    main.innerHTML = docView(doc, { page });
    hydrate(main);
  } else if (page === 'practice') {
    const data = await getJSON('problems.json');
    current = { page, title: 'Luyện bài', plain: 'Luyện bài' };
    renderPracticeList(main, data);
  } else if ((m = page.match(/^practice-p(\d\d)(?:~(\d+))?$/))) {
    const data = await getJSON('problems.json');
    const p = data.problems.find((x) => x.id === `P${m[1]}`);
    if (!p) throw new Error('no problem');
    current = { page, title: `Luyện bài · Bài ${p.num}${m[2] ? ' · luyện bằng số' : ''}`, plain: `Bài ${p.num}` };
    renderProblem(main, data, p.id, m[2] ? +m[2] : null, {
      onAsk: (mode, ctx) => openAsk(ctx, mode),
      setAsk: (fn) => { askProvider = fn; },
    });
    return;
  } else if (page === 'exam') {
    const data = await getJSON('problems.json');
    current = { page, title: 'Đề thi luyện tập', plain: 'Đề thi' };
    askProvider = () => (examState.get()?.submitted
      ? null
      : { blocked: 'Đang làm đề thi, Ask Claude tạm tắt để tránh lộ gợi ý và đáp án. Nộp bài xong bạn có thể hỏi lại.' });
    renderExam(main, data);
    return;
  } else if (page === 'labs') {
    current = { page, title: 'Lab tương tác', plain: 'Lab' };
    main.innerHTML = labsHtml();
  } else if ((m = page.match(/^labs-([a-z]+)$/))) {
    const lab = labById(m[1]);
    if (!lab) throw new Error('no lab');
    const ch = String(lab.ch).padStart(2, '0');
    current = { page, title: `Lab · ${lab.title}`, plain: lab.title };
    askProvider = () => ({ kind: 'block', title: `Lab · ${lab.title}`, src: `Chương ${lab.ch}`, text: `${lab.title}: ${lab.d}` });
    main.innerHTML = `<article class="page wide" data-page="${page}">
      <header class="page-head"><h1>${lab.title}</h1><p class="lede">${lab.d}. Đọc kèm <a href="#ch${ch}">Chương ${lab.ch}</a>${lab.probs ? `, luyện ${lab.probs.map((id) => `<a href="#practice-${id.toLowerCase()}">bài ${Number(id.slice(1))}</a>`).join(', ')}` : ''}.</p></header>
      <section data-lab="${lab.id}"><div class="lab-mount"></div></section></article>`;
    mountLabs(main);
  } else if (page === 'cards') {
    const data = await getJSON('cards.json');
    current = { page, title: 'Thẻ ghi nhớ', plain: 'Thẻ ghi nhớ' };
    renderCards(main, data, M);
  } else if (page === 'progress') {
    const [cardData, probs] = await Promise.all([getJSON('cards.json'), getJSON('problems.json')]);
    current = { page, title: 'Tiến độ và dữ liệu', plain: 'Tiến độ' };
    renderProgress(main, { manifest: M, cards: cardData.cards, problems: probs.problems, titles: pageTitles(), toast });
  } else if (page === 'notes') {
    current = { page, title: 'Ghi chú', plain: 'Ghi chú' };
    main.innerHTML = notesPageHtml(pageTitles());
  } else {
    throw new Error('unknown route');
  }
  renderMath(main);
}

function labsHtml() {
  return `<article class="page wide" data-page="labs">
    <header class="page-head"><h1>Lab tương tác</h1><p class="lede">Kéo tham số và xem mô hình phản ứng. Các nút đặt sẵn dùng đúng số của tài liệu, nên bạn đối chiếu được với lời giải.</p></header>
    <ol class="lab-list">${LABS.map((l) => `<li><a href="#labs-${l.id}"><span class="plate">${plate(['euler', 'bride', 'debt'].includes(l.id) ? l.id : l.ch)}</span><span class="t">${l.title}</span><span class="d">${l.d}</span><span class="tag">Chương ${l.ch}${l.exam ? ' · đề cuối kỳ' : ''}</span></a></li>`).join('')}</ol>
  </article>`;
}

async function mountLabs(root) {
  for (const box of root.querySelectorAll('[data-lab]')) {
    const lab = labById(box.dataset.lab), el = box.querySelector('.lab-mount');
    if (!lab?.load || !el) continue;
    try {
      const mount = await lab.load();
      mount(el, { idPrefix: `${lab.id}${Math.random().toString(36).slice(2, 6)}` });
    } catch (e) {
      console.error(e);
      el.innerHTML = '<p class="banner">Không tải được lab này. Tải lại trang để thử lại.</p>';
    }
  }
}

// Reading track (top bar) and route rail (left): both show where the reader is in the page.
let spy = null;
function trackSections() {
  const track = $('#track'), secs = [...main.querySelectorAll('section.sec[data-sec]')].filter((s) => s.querySelector('h2'));
  spy?.abort(); spy = null; track.innerHTML = '';
  if (secs.length < 3) return;
  const rail = main.querySelector('.rail');
  track.innerHTML = secs.map(() => '<i><b></b></i>').join('');
  const segs = [...track.children], links = rail ? [...rail.querySelectorAll('a[data-sec]')] : [];
  let queued = false, here = -1;
  const paint = () => {
    queued = false;
    const line = window.innerHeight * 0.3, boxes = secs.map((s) => s.getBoundingClientRect());
    let cur = 0;
    boxes.forEach((r, i) => {
      segs[i].style.flexGrow = Math.max(1, r.height);
      segs[i].firstChild.style.transform = `scaleX(${Math.min(1, Math.max(0, (line - r.top) / r.height)).toFixed(3)})`;
      if (r.top <= line) cur = i;
    });
    if (cur !== here) {
      here = cur;
      links.forEach((a, i) => { a.classList.toggle('past', i < cur); a.toggleAttribute('aria-current', i === cur); if (i === cur) a.setAttribute('aria-current', 'true'); });
      const a = links[cur]; // keep the current stop visible without moving the page
      if (a) { const box = rail.getBoundingClientRect(), r = a.getBoundingClientRect(); if (r.top < box.top + 40 || r.bottom > box.bottom - 40) rail.scrollTop += r.top - box.top - box.height / 2; }
    }
  };
  spy = new AbortController();
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  window.addEventListener('scroll', ask, { passive: true, signal: spy.signal });
  window.addEventListener('resize', ask, { signal: spy.signal });
  paint();
}

// ---------------- drawer (notes & Ask Claude) ----------------
function openDrawer(focus = true) {
  const presentIds = new Set([...main.querySelectorAll('.blk[data-bid]')].map((e) => e.dataset.bid));
  drawerMode = 'notes';
  drawer.setAttribute('aria-label', 'Ghi chú');
  drawer.innerHTML = drawerHtml({ page: current.page, pageTitle: current.plain, draft, presentIds: presentIds.size ? presentIds : null });
  drawer.hidden = false;
  $('#drawer-toggle').setAttribute('aria-expanded', 'true');
  $('#ask-toggle').setAttribute('aria-expanded', 'false');
  if (focus) (drawer.querySelector('textarea') || drawer.querySelector('[data-close-drawer]')).focus();
}
function blockContext(el) {
  if (!el) return null;
  const sec = el.closest('section.sec')?.querySelector('h2')?.textContent?.trim();
  const title = sec ? `${current.plain} · ${sec}` : current.plain;
  return { kind: 'block', title, src: el.dataset.src || '', text: blockText(el) };
}
function openAsk(ctx, mode = 'explain') {
  drawerMode = 'ask';
  askCtx = ctx;
  askMode = mode;
  drawer.setAttribute('aria-label', 'Ask Claude');
  drawer.innerHTML = askDrawerHtml({ ctx: askCtx, modeId: askMode });
  drawer.hidden = false;
  $('#ask-toggle').setAttribute('aria-expanded', 'true');
  $('#drawer-toggle').setAttribute('aria-expanded', 'false');
  (drawer.querySelector('[data-ask-copy]') || drawer.querySelector('[data-close-drawer]'))?.focus();
}
function closeDrawer() {
  drawer.hidden = true; drawerMode = null; draft = null;
  $('#drawer-toggle').setAttribute('aria-expanded', 'false');
  $('#ask-toggle').setAttribute('aria-expanded', 'false');
}
function noteFor(el) {
  if (!el) return toast('Không có đoạn nào để ghi chú ở trang này.');
  draft = { blockId: el.dataset.bid, quote: quoteOf(el), src: el.dataset.src };
  openDrawer();
}
function currentBlock() {
  const top = $('.topbar').getBoundingClientRect().bottom + 8;
  return [...main.querySelectorAll('.blk[data-bid]:not(h2,h3,h4)')].find((b) => b.getBoundingClientRect().bottom > top);
}
function updateCount() {
  const n = notes.forPage(current.page).length;
  const c = $('#note-count'); c.hidden = !n; c.textContent = n;
}

// ---------------- table of contents panel ----------------
function openNav() { nav.hidden = false; $('#scrim').hidden = false; $('#nav-open').setAttribute('aria-expanded', 'true'); (nav.querySelector('[aria-current]') || nav.querySelector('a'))?.focus({ preventScroll: true }); }
function closeNav() { nav.hidden = true; $('#scrim').hidden = true; $('#nav-open').setAttribute('aria-expanded', 'false'); }

// ---------------- theme ----------------
function setTheme(t, persist = false) {
  document.documentElement.dataset.theme = t;
  if (persist) try { localStorage.setItem('mk14macro.theme', t); } catch {} // only an explicit choice overrides the OS
  $('#theme-toggle use').setAttribute('href', t === 'dark' ? '#i-sun' : '#i-moon');
  $('#theme-toggle').setAttribute('aria-label', t === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối');
}

function bindShell() {
  setTheme(document.documentElement.dataset.theme);
  window.addEventListener('hashchange', route);
  initMarker({ main, prefKey: 'mk14macro', toast });
  $('#theme-toggle').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true));
  $('#drawer-toggle').addEventListener('click', () => (!drawer.hidden && drawerMode === 'notes' ? closeDrawer() : openDrawer()));
  $('#ask-toggle').addEventListener('click', () => {
    if (!drawer.hidden && drawerMode === 'ask') return closeDrawer();
    if (askProvider) return openAsk(askProvider());
    const blk = currentBlock() || main.querySelector('.blk[data-bid]:not(h2,h3,h4)');
    openAsk(blk ? blockContext(blk) : null);
  });
  $('#nav-open').addEventListener('click', () => (nav.hidden ? openNav() : closeNav()));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) closeNav(); }); // also when the hash does not change
  $('#scrim').addEventListener('click', closeNav);
  onChange(() => { markNotes(main); updateCount(); });

  main.addEventListener('click', (e) => {
    const nb = e.target.closest('[data-note]');
    if (nb) return noteFor(nb.closest('.blk'));
    const ab = e.target.closest('[data-ask]');
    if (ab) return openAsk(blockContext(ab.closest('.blk')));
    const rd = e.target.closest('[data-read]');
    if (rd) {
      const on = rd.getAttribute('aria-pressed') !== 'true';
      progress.setRead(rd.dataset.read, on);
      rd.setAttribute('aria-pressed', String(on));
      rd.lastChild.textContent = on ? 'Đã đọc xong' : 'Đánh dấu đã đọc';
      renderNav();
      toast(on ? 'Đã đánh dấu đọc xong trang này.' : 'Đã bỏ đánh dấu.');
    }
    const del = e.target.closest('[data-del]');
    if (del && confirm('Xoá ghi chú này?')) { notes.remove(del.dataset.del); if (current.page === 'notes') route(); }
  });

  drawer.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-drawer]')) return closeDrawer();
    const sw = e.target.closest('[data-ask-switch]');
    if (sw) {
      askMode = sw.dataset.askSwitch;
      drawer.innerHTML = askDrawerHtml({ ctx: askCtx, modeId: askMode });
      drawer.querySelector(`[data-ask-switch="${askMode}"]`)?.focus();
      return;
    }
    const cp = e.target.closest('[data-ask-copy]');
    if (cp) {
      const ta = drawer.querySelector('#ask-prompt');
      if (!ta) return;
      const done = () => {
        cp.textContent = 'Đã chép ✓';
        setTimeout(() => { if (cp.isConnected) cp.textContent = 'Copy prompt'; }, 1800);
        toast('Đã chép prompt — dán vào Claude.');
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(ta.value).then(done, () => { ta.select(); document.execCommand('copy'); done(); });
      else { ta.select(); document.execCommand('copy'); done(); }
      return;
    }
    if (e.target.closest('[data-cancel]')) { draft = null; return openDrawer(); }
    if (e.target.closest('[data-add-current]')) return noteFor(currentBlock());
    const del = e.target.closest('[data-del]');
    if (del && confirm('Xoá ghi chú này?')) { notes.remove(del.dataset.del); openDrawer(false); }
    const go = e.target.closest('[data-goto]');
    if (go && window.matchMedia('(max-width: 767px)').matches) closeDrawer();
  });
  drawer.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const body = form.body.value.trim();
    if (!body) return form.body.focus();
    const saved = notes.add({ page: current.page, blockId: form.dataset.block, quote: draft?.quote || '', src: form.dataset.src, body });
    if (!saved) return toast('Không lưu được: bộ nhớ trình duyệt đầy hoặc bị chặn.');
    draft = null; openDrawer(false); toast('Đã lưu ghi chú.');
  });
  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.matches('textarea')) e.target.form.requestSubmit();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!nav.hidden) { closeNav(); $('#nav-open').focus(); } else if (!drawer.hidden) closeDrawer(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'n') { e.preventDefault(); noteFor(document.activeElement?.closest?.('.blk[data-bid]') || currentBlock()); }
    if (e.key === 'j' || e.key === 'k') {
      const heads = [...main.querySelectorAll('h2[id]')];
      const top = $('.topbar').getBoundingClientRect().bottom + 2;
      const i = heads.findIndex((h) => h.getBoundingClientRect().top > top + 4);
      const nextIdx = e.key === 'j' ? (i < 0 ? heads.length : i) : (i < 0 ? heads.length : i) - 2;
      const h = heads[Math.max(0, Math.min(heads.length - 1, nextIdx))];
      h?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Không đăng ký được offline cache.', error));
}

boot();
