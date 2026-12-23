// Build content/ from the Macro revision pack (read-only input).
//   node tools/build.mjs [--pack <dir>] [--editorial <dir>] [--out <dir>]
// Paths default to tools/local.config.json (gitignored: it holds machine paths).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, copyFileSync, statSync } from 'node:fs';
import { dirname, join, posix, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc, applyFixes } from './lib/doc.mjs';
import { indexSections, linkRefs } from './lib/refs.mjs';
import { FIXES } from './pack-fixes.mjs';

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');

// page number -> source file, lines used (1-based, inclusive) and the short name for navigation.
// Chapters 1 and 2 share one file; the lines of the other chapter are blanked, so line numbers hold.
const PART1 = 'Revision/01_Part_I_Foundations.md';
const CHAPTERS = [
  { num: '01', file: PART1, until: /^# CHAPTER 2\./, short: 'Introduction to Macroeconomic Models' },
  { num: '02', file: PART1, from: /^# CHAPTER 2\./, short: 'Mathematical Foundations' },
  { num: '03', file: 'Revision/03_The_Solow_Swan_Growth_Model.md', short: 'Solow–Swan Growth Model' },
  { num: '04', file: 'Revision/04_The_Ramsey_Cass_Koopmans_Model.md', short: 'Ramsey–Cass–Koopmans Model' },
  { num: '05', file: 'Revision/05_Two_Period_Intertemporal_Models.md', short: 'Two-Period Models' },
  { num: '06', file: 'Revision/06_The_Overlapping_Generations_Diamond_Model.md', short: 'OLG / Diamond Model' },
  { num: '07', file: 'Revision/07_Endogenous_Growth_Models.md', short: 'Endogenous Growth' },
  { num: '08', file: 'Revision/08_Dynamic_Macroecon_Applications.md', short: 'Dynamic Applications' },
  { num: '09', file: 'Revision/09_Real_Business_Cycle_RBC_Model.md', short: 'Real Business Cycles' },
  { num: '10', file: 'Revision/10_Part_IV_Comparative_Synthesis.md', short: 'Comparative Synthesis' },
];
const APPENDICES = [
  ['a', 'Notation', 'Ký hiệu'], ['b', 'Key_Equations', 'Phương trình trọng tâm'], ['c', 'Derivations', 'Các bước biến đổi'],
  ['d', 'Lagrangian_Bellman', 'Lagrangian và Bellman'], ['e', 'Stability', 'Giản đồ pha, ổn định'], ['f', 'Practice', 'Bài tập có lời giải'],
  ['g', 'Glossary', 'Thuật ngữ Anh–Việt'], ['h', 'Reading', 'Tìm đề, bài giảng, sách'],
].map(([id, name, short]) => ({ id, page: `ap${id}`, file: `Revision/Appendix_${id.toUpperCase()}_${name}.md`, short }));
const GUIDE = 'review/READING_GUIDE.md';

const PAGE_OF = {
  ...Object.fromEntries(CHAPTERS.map((c) => [c.file, `#ch${c.num}`])),
  ...Object.fromEntries(APPENDICES.map((a) => [a.file, `#${a.page}`])),
  [PART1]: '#ch01', [GUIDE]: '#guide', 'Revision/00_Table_of_Contents.md': '#home',
  // Appendix H names Chapter 8 by a file name that does not exist (PROGRESS.md, Pack issues).
  'Revision/08_Dynamic_Macroeconomic_Applications_and_Extensions.md': '#ch08',
};

function makeResolver(file, figures) {
  const dir = posix.dirname(file);
  return (href) => {
    if (/^https?:\/\//.test(href)) return { href, external: true };
    const [path, anchor] = href.split('#');
    if (anchor || !path) throw new Error(`${file}: anchors are not used in this pack ("${href}")`);
    const target = posix.normalize(posix.join(dir, decodeURI(path)));
    if (PAGE_OF[target]) return { href: PAGE_OF[target] };
    // Lecture notes, exam papers and books are not part of the site: their links become citations.
    if (/^(lectures-notes|exercises|references|supplement|review)(\/|$)/.test(target)) return { unlink: true };
    const f = target.match(/^Revision\/figures\/([\w.-]+\.png)$/);
    if (f) {
      if (!figures[f[1]]) throw new Error(`${file}: missing figure ${f[1]}`);
      return { figure: figures[f[1]] };
    }
    throw new Error(`${file}: unmapped relative link "${href}"`);
  };
}

const sha = (s) => createHash('sha256').update(s).digest('hex');
const plainOf = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const NUMBERED = (n) => (t) => t.startsWith(`${n}.`) || t.startsWith(`${n} `);

/** Keep only one chapter of a shared file, without moving any line. */
function slice(raw, { from, until }) {
  const lines = raw.split('\n');
  const a = from ? lines.findIndex((l) => from.test(l)) : 0;
  const b = until ? lines.findIndex((l) => until.test(l)) : lines.length;
  if (a < 0 || b < 0) throw new Error('chapter boundary not found');
  return lines.map((l, i) => (i < a || i >= b ? '' : l)).join('\n');
}
// "# PART I" above "# CHAPTER 1" would become the page title; a later h1 becomes a section.
function oneTitle(text) {
  let fence = false, seen = false;
  return text.split('\n').map((l) => {
    if (l.startsWith('```')) fence = !fence;
    if (fence || !l.startsWith('# ')) return l;
    if (/^# PART /.test(l)) return '';
    if (seen) return `#${l}`;
    seen = true; return l;
  }).join('\n');
}

/** Blocks under a numbered heading (h2 or h3), up to the next heading of the same or higher level. */
function under(doc, heading) {
  const hit = NUMBERED(heading);
  for (const s of doc.sections) {
    if (hit(s.title)) return { title: s.title, titleHtml: s.titleHtml, blocks: s.blocks };
    const i = s.blocks.findIndex((b) => b.type === 'heading' && hit(b.text));
    if (i < 0) continue;
    const h = s.blocks[i];
    let j = i + 1;
    while (j < s.blocks.length && !(s.blocks[j].type === 'heading' && s.blocks[j].level <= h.level)) j++;
    return { title: h.text, titleHtml: h.html.replace(/^<h\d[^>]*>|<\/h\d>$/g, ''), blocks: s.blocks.slice(i + 1, j) };
  }
  throw new Error(`no heading "${heading}"`);
}
/** Blocks from the first one matching `a` up to (not including) the first later one matching `b`. */
function between(blocks, a, b, where) {
  const i = a ? blocks.findIndex((x) => a.test(plainOf(x.html))) : 0;
  if (i < 0) throw new Error(`${where}: start ${a} not found`);
  let j = b ? blocks.findIndex((x, k) => k > i && b.test(plainOf(x.html))) : blocks.length;
  if (j < 0) throw new Error(`${where}: end ${b} not found`);
  return blocks.slice(i, j).filter((x) => x.type !== 'hr');
}

export function build({ pack, editorial, out, quiet = false }) {
  if (!pack || !existsSync(join(pack, 'Revision'))) throw new Error(`pack not found: ${pack}`);
  const log = quiet ? () => {} : console.log;
  rmSync(out, { recursive: true, force: true });
  for (const d of ['chapters', 'appendices', 'figures']) mkdirSync(join(out, d), { recursive: true });

  // Figures: lossless WebP when cwebp is installed (same pixels, a third of the bytes), else the PNG.
  const pngs = readdirSync(join(pack, 'Revision/figures')).filter((f) => f.endsWith('.png')).sort();
  let webp = true;
  try { execFileSync('cwebp', ['-version'], { stdio: 'ignore' }); } catch { webp = false; }
  const figures = Object.fromEntries(pngs.map((f) => [f, webp ? f.replace(/\.png$/, '.webp') : f]));
  const cacheDir = join(ROOT, 'node_modules/.cache/figures');
  mkdirSync(cacheDir, { recursive: true });
  for (const [src, dst] of Object.entries(figures)) {
    const a = join(pack, 'Revision/figures', src), st = statSync(a);
    const hit = join(cacheDir, `${st.size}-${Math.round(st.mtimeMs)}-${dst}`);
    if (!existsSync(hit)) {
      if (webp) execFileSync('cwebp', ['-quiet', '-lossless', '-exact', '-z', '6', a, '-o', hit]); else copyFileSync(a, hit);
    }
    copyFileSync(hit, join(out, 'figures', dst));
  }

  const report = { files: {}, lint: [], fixes: [], links: [], figures: Object.values(figures), refs: { n: 0 } };
  const sources = {};
  const load = (rel, { key = rel, cut } = {}) => {
    const raw = readFileSync(join(pack, rel), 'utf8');
    sources[rel] = sha(raw);
    const fixed = applyFixes(cut ? slice(raw, cut) : raw, cut?.until ? [] : FIXES, rel);
    const text = oneTitle(fixed.text);
    report.fixes.push(...fixed.applied);
    const doc = renderDoc(text, { file: rel, resolve: makeResolver(rel, figures) });
    report.files[key] = {
      inline: doc.spans.filter((s) => !s.display).length,
      display: doc.spans.filter((s) => s.display).length,
      spans: doc.spans.map(({ tex, display, open, start, end }) => ({ tex, display, open, start, end })),
      fixedSource: text,
    };
    report.lint.push(...doc.lint);
    report.links.push(...doc.links);
    return doc;
  };
  const strip = ({ spans, lint, links, tables, anchors, ...rest }) => rest;
  const write = (rel, obj) => writeFileSync(join(out, rel), JSON.stringify(obj));

  // 1. Parse everything, 2. index section numbers, 3. link the references, 4. write.
  const docs = {};
  for (const c of CHAPTERS) docs[`ch${c.num}`] = load(c.file, { key: `${c.file}@${c.num}`, cut: c.from || c.until ? c : null });
  for (const a of APPENDICES) docs[a.page] = load(a.file);
  docs.guide = load(GUIDE);
  const map = {};
  for (const [page, doc] of Object.entries(docs)) if (page !== 'guide') indexSections(doc, page, map);
  for (const [page, doc] of Object.entries(docs)) {
    for (const s of doc.sections) for (const b of s.blocks) {
      if (b.type !== 'heading') b.html = linkRefs(b.html, map, { bare: page === 'guide', count: report.refs });
    }
  }
  report.sections = map;

  const chapters = CHAPTERS.map((c) => {
    const doc = docs[`ch${c.num}`];
    write(`chapters/${c.num}.json`, { num: c.num, file: c.file, shortTitle: c.short, ...strip(doc) });
    return { num: c.num, shortTitle: c.short, title: doc.title, sections: doc.sections.map((s) => ({ id: s.id, title: s.title })) };
  });
  const appendices = APPENDICES.map((a) => {
    write(`appendices/${a.id}.json`, { id: a.id, file: a.file, shortTitle: a.short, ...strip(docs[a.page]) });
    return { id: a.id, page: a.page, shortTitle: a.short, title: docs[a.page].title };
  });
  write('guide.json', strip(docs.guide));

  // ---- flashcards
  const cards = [];
  // Appendix B: "**Lead.** text" starts a card; everything up to the next lead is its back.
  const B_CH = { 'B.1': 4, 'B.2': 6, 'B.3': 6, 'B.4': 6, 'B.5': 1, 'B.6': 2, 'B.7': 3, 'B.8': 5, 'B.9': 7, 'B.10': 8, 'B.11': 9, 'B.12': 10 };
  for (const s of docs.apb.sections) {
    const ch = B_CH[s.title.split(' ')[0]];
    if (!ch) continue;
    let cur = null, k = 0;
    for (const b of s.blocks) {
      const lead = b.type === 'paragraph' && b.html.match(/^<p><strong>([\s\S]*?)<\/strong>\s*([\s\S]*)<\/p>$/);
      if (lead) {
        cur = { id: `fb:${s.id.split('-').slice(0, 2).join('-')}:${++k}`, kind: 'formula', chapters: [ch], section: s.title, lang: 'vi',
          front: `<p class="card-sec">${s.titleHtml}</p><p><strong>${lead[1]}</strong></p>`, back: `<p>${lead[2]}</p>`, src: b.src };
        cards.push(cur);
      } else if (cur) cur.back += b.html;
    }
  }
  // Question banks of the chapters.
  const qa = (id, ch, front, back, src, section) => cards.push({ id, kind: 'concept', chapters: [ch], section, lang: 'en', front, back, src });
  {
    const items = (b) => [...b.html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    const q = under(docs.ch03, '3.16.4').blocks.find((b) => b.type === 'ordered_list');
    const a = under(docs.ch03, '3.16.6').blocks.find((b) => b.type === 'ordered_list');
    const Q = items(q), A = items(a);
    if (Q.length !== 10 || A.length !== 10) throw new Error('3.16 question bank changed shape');
    const table = under(docs.ch03, '3.16.6').blocks.filter((b) => b.type === 'table').map((b) => b.html).join('');
    Q.forEach((x, i) => qa(`cc:03:${i + 1}`, 3, `<p>${x}</p>`, `<p>${A[i]}</p>${i === 9 ? table : ''}`, q.src, '3.16.4'));
    let front = null;
    for (const b of under(docs.ch03, '3.16.5').blocks) {
      const m = b.html.match(/^<p><strong>(Question|Answer):<\/strong>\s*([\s\S]*)<\/p>$/);
      if (m?.[1] === 'Question') front = m[2]; else if (m) qa(`sa:03:${cards.filter((c) => c.id.startsWith('sa:03')).length + 1}`, 3, `<p>${front}</p>`, `<p>${m[2]}</p>`, b.src, '3.16.5');
    }
  }
  for (const b of under(docs.ch05, '5.10.6').blocks) {
    const m = b.html.match(/^<p><strong>Q(\d+)\.\s*([\s\S]*?)<\/strong>\s*(?:<br>)?\s*([\s\S]*)<\/p>$/);
    if (m) qa(`cc:05:${m[1]}`, 5, `<p>${m[2]}</p>`, `<p>${m[3]}</p>`, b.src, '5.10.6');
  }
  for (const b of under(docs.ch06, '6.14.12').blocks) {
    const m = b.html.match(/^<p><strong>Q(\d+)\.<\/strong>\s*([\s\S]*?)<br>\s*<strong>Answer:<\/strong>\s*([\s\S]*)<\/p>$/)
      || b.html.match(/^<p><strong>Q(\d+)\.<\/strong>\s*([\s\S]*?)\s*<strong>Answer:<\/strong>\s*([\s\S]*)<\/p>$/);
    if (m) qa(`cc:06:${m[1]}`, 6, `<p>${m[2]}</p>`, `<p>${m[3]}</p>`, b.src, '6.14.12');
  }
  {
    const s = docs.ch10.sections.find((x) => x.title.startsWith('10.12'));
    let cur = null;
    for (const b of s.blocks) {
      const m = b.type === 'heading' && b.text.match(/^Question (\d+)\./);
      if (b.type === 'heading') { cur = m && +m[1] < 11 ? { n: +m[1], front: `<p>${b.html.replace(/^<h\d[^>]*>|<\/h\d>$/g, '').replace(/^Question \d+\.\s*/, '')}</p>`, back: '', src: b.src } : null; if (cur) (s.qs ||= []).push(cur); continue; }
      if (cur && b.type !== 'hr') cur.back += b.html;
    }
    for (const q of s.qs) qa(`cc:10:${q.n}`, 10, q.front, q.back, q.src, '10.12');
  }
  // Appendix G: every glossary row.
  const G_CH = { 'G.1': [], 'G.2': [4, 5], 'G.3': [6], 'G.4': [1, 2], 'G.5': [3, 5], 'G.6': [7, 8], 'G.7': [9, 10] };
  {
    let t = 0;
    for (const s of docs.apg.sections) for (const b of s.blocks) {
      if (b.type !== 'table') continue;
      docs.apg.tables[t++].rows.slice(1).forEach((r, k) => cards.push({ id: `gl:${s.title.split(' ')[0].toLowerCase()}:${k + 1}`, kind: 'term', chapters: G_CH[s.title.split(' ')[0]] || [], section: s.title, lang: 'vi',
        front: `<p lang="en"><strong>${r[0]}</strong></p>`, back: `<p>${linkRefs(r.slice(1).join(' · '), map)}</p>`, src: b.src }));
    }
  }
  write('cards.json', { cards });

  // ---- practice problems: statement and solution are the pack's own blocks; hints and answers are editorial
  const edPath = editorial && join(editorial, 'problems.json');
  const ed = edPath && existsSync(edPath) ? JSON.parse(readFileSync(edPath, 'utf8')) : { problems: [], groups: [] };
  if (editorial) sources['editorial/problems.json'] = sha(JSON.stringify(ed));
  report.editorialSpans = [];
  const snippet = (str, where) => {
    const d = renderDoc(str, { file: `editorial/problems.json#${where}`, resolve: (h) => { throw new Error(`editorial ${where}: links not allowed (${h})`); } });
    report.editorialSpans.push(...d.spans);
    report.lint.push(...d.lint);
    return linkRefs(d.sections.flatMap((s) => s.blocks).map((b) => b.html).join(''), map);
  };
  const SPLIT = /^(Solution|Model answer|Step 1|Part \(a\)|Part A)(?=\W|$)/;
  const re = (s) => (s ? new RegExp(s) : null);
  const problems = ed.problems.map((e, i) => {
    const id = `P${String(i + 1).padStart(2, '0')}`;
    if (e.id !== id) throw new Error(`editorial: expected ${id}, got ${e.id}`);
    const where = `${id} (${e.page} ${e.at})`;
    let statement, solution, titleHtml;
    try {
      const u = under(docs[e.page], e.at);
      titleHtml = u.titleHtml;
      if (e.sol) {
        statement = between(u.blocks, re(e.from), re(e.to), where);
        solution = between(under(docs[e.page], e.sol.at).blocks, re(e.sol.from), re(e.sol.to), where);
      } else {
        const inner = e.from || e.to ? between(u.blocks, re(e.from), re(e.to), where) : u.blocks.filter((x) => x.type !== 'hr');
        const cut = inner.findIndex((b) => (re(e.split) || SPLIT).test(plainOf(b.html)));
        if (cut < 1) throw new Error('no statement/solution split');
        statement = inner.slice(0, cut); solution = inner.slice(cut);
      }
    } catch (x) { throw new Error(`editorial ${where}: ${x.message}`); }
    if (!statement.length || !solution.length) throw new Error(`editorial ${where}: empty statement or solution`);
    return {
      id, num: i + 1, title: e.title, titleHtml: snippet(e.title, `${id}.title`).replace(/^<p>|<\/p>$/g, ''), packTitle: plainOf(titleHtml),
      setup: e.setup ? snippet(e.setup, `${id}.setup`) : null, ...(e.paper ? { paper: e.paper } : {}),
      statement, solution, chapter: e.chapter, level: e.level, group: e.group, lang: e.page.startsWith('ap') ? 'vi' : 'en',
      hints: e.hints.map((h, k) => snippet(h, `${id}.hint${k + 1}`)),
      answer: e.answer ? snippet(e.answer, `${id}.answer`) : null,
      href: map[e.at] || `#${e.page}`, src: statement[0].src,
    };
  });
  write('problems.json', { groups: ed.groups, problems });

  // ---- manifest
  const outputs = {};
  for (const d of ['', 'chapters', 'appendices', 'figures']) {
    for (const f of readdirSync(join(out, d))) if (f.includes('.')) outputs[posix.join(d, f)] = sha(readFileSync(join(out, d, f)));
  }
  const kinds = cards.reduce((a, c) => ((a[c.kind] = (a[c.kind] || 0) + 1), a), {});
  writeFileSync(join(out, 'manifest.json'), JSON.stringify({
    app: 'mk14macro', builtAt: new Date().toISOString(), cacheVersion: sha(JSON.stringify(outputs)).slice(0, 12),
    chapters, appendices, counts: { problems: problems.length, cards: cards.length, ...kinds }, sources,
    figures: Object.values(figures), files: Object.keys(outputs).concat('manifest.json').sort(),
  }));

  log(`build: ${chapters.length} chapters, ${appendices.length} appendices, ${pngs.length} figures (${webp ? 'lossless webp' : 'png'}), ${problems.length} problems, ${cards.length} cards ${JSON.stringify(kinds)}`);
  log(`build: ${Object.values(report.files).reduce((a, f) => a + f.inline + f.display, 0)} math spans; ${Object.keys(map).length} numbered sections, ${report.refs.n} section references linked; ${report.fixes.length} pack fixes; ${report.lint.length} lint findings; ${report.links.filter((l) => l.kind === 'unlinked').length} links rendered as citations`);
  for (const l of report.lint) log(`  LINT ${l.file}:${l.line} ${l.msg}: ${l.text}`);
  return report;
}

// CLI
if (process.argv[1] && resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const cfgPath = join(ROOT, 'tools/local.config.json');
  const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, 'utf8')) : {};
  try {
    const report = build({ pack: opt('--pack') || cfg.pack, editorial: opt('--editorial') || cfg.editorial, out: opt('--out') || join(ROOT, 'content') });
    if (report.lint.length) { console.error(`build: FAILED, ${report.lint.length} formula(s) look like they lost their $ delimiters. Add them to tools/pack-fixes.mjs.`); process.exit(1); }
  } catch (e) {
    console.error(`build: FAILED: ${e.message}`);
    process.exit(1);
  }
}
