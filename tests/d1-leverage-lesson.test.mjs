import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('D1 leverage lesson is complete and indexable without changing earlier lesson routing', async () => {
  const route = await read('../src/pages/fa/academy/lessons/[slug].astro');
  assert.match(route, /const isD1=lesson\.code==='D1'/);
  assert.match(route, /'C4','C5','D1'\]\.includes\(lesson\.code\)/);
  assert.match(route, /D1:'اهرم چگونه ارزش اسمی موقعیت/);
  assert.match(route, /<D1Motion \/>/);
  assert.match(route, /data-d1-calculator/);
  assert.match(route, /data-d1-hint-next/);
  assert.match(route, /const notional = collateral \* leverage/);
  assert.match(route, /const loss = notional \* move \/ 100/);
  assert.match(route, /SEC Investor\.gov — Understanding Margin Accounts/);
  assert.match(route, /CFTC — Eight Things You Should Know Before Trading Forex/);
});

test('D1 motion has five scenes, a reduced-motion mode, and a 60-second cycle', async () => {
  const motion = await read('../src/components/D1Motion.astro');
  assert.equal((motion.match(/class="d1-scene d1-scene-/g) || []).length, 5);
  assert.match(motion, /60s linear infinite/);
  assert.match(motion, /prefers-reduced-motion:reduce/);
  assert.match(motion, /aria-label=/);
});

test('D1 is listed in sitemap and generated llms.txt while C4 remains present', async () => {
  const sitemap = await read('../src/pages/sitemap.xml.ts');
  const sync = await read('../scripts/sync-admin-content.mjs');
  assert.match(sitemap, /'c4','c5','d1'/);
  assert.match(sync, /Lesson C4, Cryptocurrency basics/);
  assert.match(sync, /Lesson D1, Leverage and why it is dangerous/);
});
