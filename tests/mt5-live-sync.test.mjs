import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeContentSlug } from '../scripts/normalize-content-slug.mjs';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
test('MT5 summary derives closed trades, period P&L and compound curve from authenticated data', async () => {
 const source=await read('../functions/api/mt5/summary.ts');
 assert.ok(source.includes('hasSession(request, env.MT5_SESSION_SECRET)'));
 assert.ok(source.includes('SUM(profit + commission + swap + fee)'));
 assert.ok(source.includes('mt5_account_snapshots'));assert.ok(source.includes('opening_equity'));assert.ok(source.includes('mt5_account_operations'));
 assert.ok(source.includes('periods'));assert.ok(source.includes('compound_return_pct'));
 assert.ok(source.includes('NOT EXISTS (SELECT 1 FROM mt5_positions'));
});
test('MT5 ingestion stores daily account snapshots and non-trading cash operations', async () => {
 const source=await read('../functions/api/mt5/ingest.ts');
 assert.ok(source.includes('INSERT INTO mt5_account_snapshots'));assert.ok(source.includes('INSERT INTO mt5_account_operations'));
 assert.ok(source.includes('nonTradingTypes.has(normalizedType)'));
});
test('VIP page replaces demo metrics, trades and chart with native MT5 slots', async () => {
 const page=await read('../public/vip/index.html');
 for(const id of ['mt5-hero-equity','mt5-total-return','mt5-period-profit','equityCanvas','tradeRows'])assert.ok(page.includes('id="'+id+'"'));
 for(const marker of ['دموی میز معاملات','دادهٔ نمونه و دموی همین قالب','412.6','63.8','seed = 2021','+1.7R'])assert.ok(!page.includes(marker),marker);
});
test('VIP MT5 renderer updates existing page sections without a separate report card', async () => {
 const page=await read('../public/vip/mt5-live.js');
 assert.ok(page.includes("fetch('/api/mt5/public-summary'"));assert.ok(page.includes('data-mt5-period'));
 assert.ok(page.includes('drawCurve(p.curve||[])'));assert.ok(page.includes('renderTrades(data.closedTrades||[],c)'));
 assert.ok(page.includes('renderOpenPositions(positions,c)'));
 assert.ok(page.includes('setInterval'));assert.ok(!page.includes("document.createElement('section')"));
});

test('public MT5 summary exposes only allowlisted read-only account and trade fields', async () => {
 const source=await read('../functions/api/mt5/public-summary.ts');
 assert.ok(source.includes('export async function onRequestGet'));
 assert.ok(source.includes('balance:a.balance'));assert.ok(source.includes('equity:a.equity'));
 assert.ok(source.includes('positions:results[0].results||[]'));
 assert.ok(source.includes('closedTrades:trades.map'));
 assert.ok(source.includes("'cache-control':'no-store'"));
 assert.ok(source.includes("'cache-control':'public, max-age=10, s-maxage=15, stale-while-revalidate=45'"));
 assert.ok(!source.includes('account_login:'));assert.ok(!source.includes('server:'));assert.ok(!source.includes('ticket:'));
});

test('VIP performance styling stays responsive', async () => {
 const css=await read('../public/vip/mt5-live.css');
 assert.ok(css.includes('.mt5-period-panel'));assert.ok(css.includes('@media(max-width:640px)'));
});
test('private MT5 dashboard continues to refresh automatically and display realized net P&L', async () => {
 const page=await read('../public/vip/mt5/index.html');
 assert.ok(page.includes('setInterval'));assert.ok(page.includes('visibilitychange'));assert.ok(page.includes('realizedNet'));
});
test('admin content slug normalization collapses repeated hyphens only', () => {
 assert.equal(normalizeContentSlug('2026-12-28-historic-shift-in-bitcoin-network-first-annual-decline--a'),'2026-12-28-historic-shift-in-bitcoin-network-first-annual-decline-a');
 assert.equal(normalizeContentSlug('--BTC---Network--'),'btc-network');
});
test('VIP HTML and MT5 widget assets are served without stale caching', async () => {
 const middleware=await read('../functions/vip/_middleware.ts');
 assert.ok(middleware.includes("url.pathname === '/vip/mt5-live.js' || url.pathname === '/vip/mt5-live.css'"));
 assert.ok(middleware.includes("headers.set('Cache-Control', 'no-store, max-age=0, must-revalidate')"));
});

test('localized VIP dashboard URL redirects to the canonical public VIP page', async () => {
 const redirects=await read('../public/_redirects');
 assert.ok(redirects.split(/\r?\n/).some(line=>line.trim()==='/fa/vip/ /vip/ 301'));
 assert.ok(redirects.split(/\r?\n/).some(line=>line.trim()==='/fa/vip /vip/ 301'));
});

test('VIP journal is rendered from verified MT5 closed trades and withholds unverified SMC/ICT claims', async () => {
 const page=await read('../public/vip/mt5-live.js');
 assert.ok(page.includes('function renderJournal('));
 assert.ok(page.includes('renderJournal(data.closedTrades||[],c)'));
 assert.ok(page.includes('SMC/ICT'));
 assert.ok(page.includes('Sweep / MSS / CHoCH / FVG / OB'));
});

test('VIP journal empty state is safe and the analysis status is visually distinct', async () => {
 const page=await read('../public/vip/index.html');
 const renderer=await read('../public/vip/mt5-live.js');
 assert.ok(page.includes('.note .journal-analysis-status'));
 assert.ok(page.includes('در حال دریافت تاریخچهٔ واقعی معاملات از MT5'));
 assert.ok(renderer.includes("renderJournal([], '', message)"));
 assert.ok(renderer.includes("document.createElement('article')"));
 assert.ok(renderer.includes('textContent'));
});
