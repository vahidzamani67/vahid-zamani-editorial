import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('C5 and D1 storyboard headings follow H1 with H2 without changing their visual selectors', async () => {
  const [c5, d1] = await Promise.all([read('../src/components/C5Motion.astro'), read('../src/components/D1Motion.astro')]);
  assert.equal((c5.match(/<h2>/g) || []).length, 5);
  assert.equal((d1.match(/<h2>/g) || []).length, 5);
  assert.doesNotMatch(c5, /<h3>/);
  assert.doesNotMatch(d1, /<h3>/);
  assert.match(c5, /\.c5-scene h2\{/);
  assert.match(d1, /\.d1-scene h2\{/);
});

test('VIP rules and MT5 journal headings are H3 beneath their H2 sections; footer headings are H2', async () => {
  const [vip, themes, mt5] = await Promise.all([read('../public/vip/index.html'), read('../public/vip/site-themes.css'), read('../public/vip/mt5-live.js')]);
  assert.doesNotMatch(vip, /<h4>|<\/h4>|<h5>|<\/h5>/);
  assert.match(vip, /<h3>\"\+r\[1\]\+\"<\/h3>/);
  assert.match(vip, /\.rule h3\{/);
  assert.match(vip, /\.note h3\{/);
  assert.match(vip, /footer h2\{/);
  assert.match(themes, /footer h2/);
  assert.doesNotMatch(themes, /footer h5/);
  assert.match(mt5, /createElement\('h3'\)/);
  assert.doesNotMatch(mt5, /createElement\('h4'\)/);
});
