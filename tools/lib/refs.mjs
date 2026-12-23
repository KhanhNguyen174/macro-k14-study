// Section numbers ("4.16.2", "B.5") -> route, and links on every reference to them in the text.
const NUM = /^(\d{1,2}\.\d{1,2}(?:\.(?:\d{1,2}|[A-D]))*|[A-H]\.\d{1,2})(?:\.|\s|$)/;

/** Add every numbered heading of a rendered document to `map`. */
export function indexSections(doc, page, map) {
  for (const s of doc.sections) {
    const m = s.title.match(NUM);
    if (m) map[m[1]] ??= `#${page}/${s.id}`;
    for (const b of s.blocks) {
      const h = b.type === 'heading' && b.text.match(NUM);
      if (h) map[h[1]] ??= `#${page}/${b.id}`;
    }
  }
}

const RUN = /§{1,2}\s?(?:\d{1,2}\.\d{1,2}(?:\.(?:\d{1,2}|[A-D])\b)*)(?:(?:[–-]|,\s|\s(?:and|và|or|hoặc|tới|to)\s|,\s(?:and|và)\s)\d{1,2}\.\d{1,2}(?:\.(?:\d{1,2}|[A-D])\b)*)*/g;
const ONE = /\d{1,2}\.\d{1,2}(?:\.(?:\d{1,2}|[A-D])\b)*/g;
const LONG = /(?<![\d.])\d{1,2}\.\d{1,2}\.(?:\d{1,2}|[A-D])\b(?!\d)/g;
const APP = /\b[A-H]\.\d{1,2}\b/g;
/** The sentence so far is about a textbook, so its § numbers are not ours. */
const BOOK = /\b(?:Romer|Acemoglu|Simon|Blume|[Tt]extbooks?|ed\.)\b(?![^]*\b(?:study guide|this guide|this book)\b)[^]*$/;
const TWO = /(?<![\d.])\d{1,2}\.\d{1,2}(?![\d.]*\d)/g;

/**
 * Turn section references in rendered HTML into links. Math, code, headings and existing
 * links are left alone. `bare`: also link two-level numbers without § (the reading guide).
 */
export function linkRefs(html, map, { bare = false, count = { n: 0 } } = {}) {
  const parts = html.split(/(<[^>]+>)/);
  let skip = 0;
  const stack = [];
  let sentence = '';
  const a = (n) => (map[n] ? (count.n++, `<a class="ref" href="${map[n]}">${n}</a>`) : n);
  return parts.map((p) => {
    if (p.startsWith('<')) {
      const m = p.match(/^<(\/?)([a-z0-9]+)/i);
      if (m && /^(p|li|td|th|tr|br|div|h[1-6]|blockquote|figcaption)$/i.test(m[2])) sentence = '';
      if (!m || /\/>$/.test(p) || /^(img|br|hr)$/i.test(m[2])) return p;
      if (m[1]) { if (stack.pop()) skip--; } else {
        const off = /^(a|code|pre|h[1-6]|summary)$/i.test(m[2]) || /class="[^"]*\bm\b/.test(p);
        stack.push(off); if (off) skip++;
      }
      return p;
    }
    const before = sentence;
    sentence = (sentence + p).split(/(?<!ed|vs|cf|Ch|Sec|Fig)[.;]\s/).at(-1);
    if (skip) return p;
    const mine = (at, str) => { const c = (before + str.slice(0, at)).split(/(?<!ed|vs|cf|Ch|Sec|Fig)[.;]\s/).at(-1); if (!BOOK.test(c)) return true; count.book = (count.book || []).concat(`${c.slice(-90)}${str.slice(at, at + 24)}`); return false; };
    let s = p.replace(RUN, (r, at, str) => (mine(at, str) ? r.replace(ONE, a) : r));
    const outside = (re) => { s = s.split(/(<a [^>]*>[^<]*<\/a>)/).map((x) => (x.startsWith('<a ') ? x : x.replace(re, (n, at, str) => (BOOK.test(before) ? n : a(n, at, str))))).join(''); };
    outside(LONG); outside(APP);
    if (bare) outside(TWO);
    return s;
  }).join('');
}
