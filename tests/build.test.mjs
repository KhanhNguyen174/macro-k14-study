// The built content: complete, lint-free, and every link, slot and reference resolves.
// Needs `node tools/build.mjs` first; skipped on a clone that has only content.enc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { LAB_SLOTS } from '../js/slots.js';
import { LABS } from '../js/labs/registry.js';
import { PROBLEM_SOLVER } from '../js/solvers/index.js';

const C = new URL('../content/', import.meta.url), skip = !existsSync(new URL('manifest.json', C)) && 'no plain content';
const read = (p) => JSON.parse(readFileSync(new URL(p, C), 'utf8'));
const docs = () => ['chapters', 'appendices'].flatMap((d) => (existsSync(new URL(`${d}/`, C)) ? readdirSync(new URL(`${d}/`, C)).map((f) => [f, read(`${d}/${f}`)]) : []));

test('ten chapters, fifty problems, every problem has a statement, solution, hints and solver', { skip }, () => {
  const M = read('manifest.json'), { problems, groups } = read('problems.json');
  assert.equal(M.chapters.length, 10);
  assert.equal(problems.length, 50);
  assert.deepEqual(problems.map((p) => p.id).sort(), Object.keys(PROBLEM_SOLVER).sort());
  for (const p of problems) assert.ok(p.statement.length && p.solution.length && p.hints.length && groups.some((g) => g.id === p.group), p.id);
  for (const k of ['main', 'v1', 'backup']) assert.equal(problems.filter((p) => p.paper === k).length, 2, `paper ${k} has two questions`);
});

test('lab slots point at sections that exist, and at labs that exist', { skip }, () => {
  const all = new Map(docs().map(([f, d]) => [f, d]));
  for (const [num, slots] of Object.entries(LAB_SLOTS)) {
    const d = [...all].find(([f]) => f.includes(num))?.[1];
    for (const s of slots) { assert.ok(d.sections.some((x) => x.id === s.after), `${num}: ${s.after}`); assert.ok(LABS.some((l) => l.id === s.lab), s.lab); }
  }
});

test('internal section links resolve and no figure is missing', { skip }, () => {
  const D = docs(), ids = new Set(D.flatMap(([, d]) => d.sections.flatMap((s) => [s.id, ...s.blocks.map((b) => b.id)])));
  const figs = new Set(readdirSync(new URL('figures/', C)));
  let links = 0;
  for (const [f, d] of D) {
    const html = JSON.stringify(d);
    for (const m of html.matchAll(/href=\\"#(?:ch\d\d|ap[a-h])\/([^"\\]+)\\"/g)) { links++; assert.ok(ids.has(m[1]), `${f}: ${m[1]}`); }
    for (const m of html.matchAll(/data-figure=\\"([^"\\]+)\\"/g)) assert.ok(figs.has(m[1]), `${f}: ${m[1]}`);
  }
  assert.ok(links > 250, `only ${links} links`);
});

test('textbook section numbers are not turned into links to our chapters', { skip }, () => {
  for (const [f, d] of docs()) for (const s of d.sections) for (const b of s.blocks) if (b.html) {
    const t = b.html.replace(/<a class="ref"[^>]*>([^<]*)<\/a>/g, '[[$1]]').replace(/<[^>]+>/g, '');
    assert.doesNotMatch(t, /Romer[^.;]{0,40}, §§?\[\[/, `${f}`);
  }
});
