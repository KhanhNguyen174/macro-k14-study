// Reading views: chapters, appendices and the reading guide.
// Block HTML comes from the build (markdown-it with raw HTML disabled), so it is escaped text.
import { figureUrl } from '../loader.js';
import { progress, notes } from '../store.js';
import { LAB_SLOTS } from '../slots.js';
import { partOf } from '../parts.js';
import { plate } from '../plates.js';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function blockHtml(b, page, cls = '') {
  const attrs = `class="blk${cls}" data-bid="${esc(b.id)}" data-src="${esc(b.src)}" data-page="${esc(page)}"`;
  if (b.type === 'hr') return '';
  if (b.type === 'heading') {
    const tag = `h${Math.min(b.level, 4)}`;
    return `<${tag} id="${esc(b.id)}" ${attrs}>${b.html.replace(/^<h\d[^>]*>|<\/h\d>$/g, '')}</${tag}>`;
  }
  const tools = `<div class="blk-tools"><button class="icon-btn" data-note="${esc(b.id)}" aria-label="Ghi chú cho đoạn này" title="Ghi chú (n)"><svg><use href="#i-note"/></svg></button><button class="icon-btn" data-ask="${esc(b.id)}" aria-label="Hỏi Claude về đoạn này" title="Ask Claude"><svg><use href="#i-ask"/></svg></button></div>`;
  return `<div ${attrs}>${tools}${b.html}</div>`;
}

/** A figure with its caption paragraph and the "what to look at" list becomes one plate. */
function blocksHtml(blocks, page) {
  let out = '';
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== 'figure') { out += blockHtml(b, page); continue; }
    const notesOf = [];
    let j = i + 1;
    if (/^<p><strong>(Figure|Hình) /.test(blocks[j]?.html || '')) {
      notesOf.push(blocks[j++]);
      if (blocks[j]?.type === 'bullet_list') notesOf.push(blocks[j++]);
    }
    out += `<figure class="fig${notesOf.length ? '' : ' bare'}">${blockHtml(b, page, ' sheet')}${notesOf.length ? `<figcaption>${notesOf.map((x) => blockHtml(x, page)).join('')}</figcaption>` : ''}</figure>`;
    i = j - 1;
  }
  return out;
}

const labEmbed = (x) => `<section class="lab-embed" data-lab="${x.lab}" aria-label="${esc(x.title)}">
  <header><h3>${esc(x.title)}</h3><a href="#labs-${x.lab}">Mở toàn trang</a></header>
  <div class="lab-mount"><p class="quiet">Đang tải lab…</p></div></section>`;

export function sectionsHtml(doc, page, { slots = [] } = {}) {
  return doc.sections.map((s) => `<section class="sec" data-sec="${esc(s.id)}">${s.title ? `<h2 id="${esc(s.id)}">${s.titleHtml}</h2>` : ''}${blocksHtml(s.blocks, page)}${slots.filter((x) => x.after === s.id).map(labEmbed).join('')}</section>`).join('');
}

const rail = (doc, label) => {
  const secs = doc.sections.filter((s) => s.title);
  return secs.length < 3 ? '' : `<nav class="rail" aria-label="${label}"><ol>${secs.map((s) => {
    const m = s.title.match(/^([\dA-H]+\.\d+)\.?\s*[·.]?\s*(.*)$/);
    return `<li><a href="#${doc.page}/${esc(s.id)}" data-sec="${esc(s.id)}">${m ? `<span class="n">${m[1]}</span>${esc(m[2])}` : esc(s.title)}</a></li>`;
  }).join('')}</ol></nav>`;
};

export function chapterView(ch, { manifest, problems, labs }) {
  const page = `ch${ch.num}`, n = Number(ch.num);
  const idx = manifest.chapters.findIndex((c) => c.num === ch.num);
  const prev = manifest.chapters[idx - 1], next = manifest.chapters[idx + 1];
  const read = progress.isRead(page);
  const title = ch.title === ch.title.toUpperCase() ? esc(ch.shortTitle) : ch.titleHtml.replace(/^Chapter \d+\.\s*/i, '');
  const mine = problems.filter((p) => p.chapter === n), lab = labs.filter((l) => l.ch === n);
  const figs = ch.sections.reduce((a, s) => a + s.blocks.filter((b) => b.type === 'figure').length, 0);
  return `<article data-page="${page}">
    <header class="ch-band"><div class="ch-band-in">
      <div class="ch-title"><h1><span class="ch-n">${n}</span><span lang="en">${title}</span></h1>
        <p class="ch-part" lang="en">${esc(partOf(n).title)}</p>
        <p class="ch-facts">${ch.sections.filter((s) => s.title).length} mục · ${figs} hình${mine.length ? ` · <a href="#practice/ch-${n}">${mine.length} bài luyện</a>` : ''}${lab.map((l) => ` · <a href="#labs-${l.id}">Lab ${l.title}</a>`).join('')}</p></div>
      <div class="ch-plate">${plate(n)}</div>
    </div></header>
    <div class="reader">${rail({ ...ch, page }, 'Các mục của chương')}
      <div class="text prose" lang="en">${sectionsHtml(ch, page, { slots: LAB_SLOTS[ch.num] || [] })}
        <footer class="ch-foot" lang="vi">
          <button class="btn read-done" data-read="${page}" aria-pressed="${read}"><svg aria-hidden="true"><use href="#i-check"/></svg>${read ? 'Đã đọc xong' : 'Đánh dấu đã đọc'}</button>
          ${mine.length ? `<a class="btn" href="#practice/ch-${n}">Luyện bài Chương ${n}</a>` : ''}
          <p class="src">Nguồn: <code>${esc(ch.file)}</code></p>
          <div class="turn">${prev ? `<a href="#ch${prev.num}"><small>Chương ${Number(prev.num)}</small><span lang="en">${esc(prev.shortTitle)}</span></a>` : '<span></span>'}${next ? `<a class="fwd" href="#ch${next.num}"><small>Chương ${Number(next.num)}</small><span lang="en">${esc(next.shortTitle)}</span></a>` : ''}</div>
        </footer></div>
    </div>
  </article>`;
}

export function docView(doc, { page }) {
  return `<article data-page="${page}">
    <header class="ch-band slim"><div class="ch-band-in"><div class="ch-title"><h1>${doc.titleHtml}</h1></div></div></header>
    <div class="reader">${rail({ ...doc, page }, 'Các mục của trang')}
      <div class="text prose" lang="vi">${sectionsHtml(doc, page)}<footer class="ch-foot"><p class="src">Nguồn: <code>${esc(doc.file || 'review/READING_GUIDE.md')}</code></p></footer></div></div>
  </article>`;
}

// After insertion: set figure sources, mark blocks that already have notes.
export function hydrate(root) {
  for (const img of root.querySelectorAll('img[data-figure]')) { img.loading = 'lazy'; img.decoding = 'async'; img.src = figureUrl(img.dataset.figure); }
  markNotes(root);
}

export function markNotes(root) {
  const page = root.querySelector('[data-page]')?.dataset.page;
  if (!page) return;
  const ids = new Set(notes.forPage(page).map((n) => n.blockId));
  for (const el of root.querySelectorAll('.blk[data-bid]')) el.classList.toggle('has-note', ids.has(el.dataset.bid));
}
