import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeContentSlug } from '../scripts/normalize-content-slug.mjs';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
test('MT5 realized P&L aggregates profit, commission, swap and fees', async () => {
  const source = await read('../functions/api/mt5/summary.ts');
  assert.ok(source.includes('SUM(profit + commission + swap + fee)'));
  assert.ok(source.includes('realized: results[3]'));
});
test('VIP page gates MT5 account data behind the authenticated summary endpoint', async () => {
  const page = await read('../public/vip/mt5-live.js');
  assert.ok(page.includes("fetch('/api/mt5/summary'"));
  assert.ok(page.includes("credentials:'same-origin'"));
  assert.ok(page.includes('r.status===401'));
  assert.ok(page.includes('<div class=\"mt5-live-auth\" id=\"mt5-live-auth\">'));
  assert.ok(page.includes('setInterval'));
});
test('private dashboard refreshes in background and on tab focus', async () => {
  const page = await read('../public/vip/mt5/index.html');
  assert.ok(page.includes('setInterval')); assert.ok(page.includes('visibilitychange')); assert.ok(page.includes('realizedNet'));
});

test('admin content slug normalization collapses repeated hyphens only', () => {
  assert.equal(normalizeContentSlug('2026-12-28-historic-shift-in-bitcoin-network-first-annual-decline--a'), '2026-12-28-historic-shift-in-bitcoin-network-first-annual-decline-a');
  assert.equal(normalizeContentSlug('--BTC---Network--'), 'btc-network');
});

test('VIP HTML and MT5 widget assets are served without stale caching', async () => {
  const middleware = await read('../functions/vip/_middleware.ts');
  assert.ok(middleware.includes("url.pathname === '/vip/mt5-live.js' || url.pathname === '/vip/mt5-live.css'"));
  assert.ok(middleware.includes("headers.set('Cache-Control', 'no-store, max-age=0, must-revalidate')"));
  assert.ok(middleware.includes("headers.set('x-vip-content-revision', '20261228-mt5-live')"));
});
