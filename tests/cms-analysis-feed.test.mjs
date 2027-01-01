import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getTodayTehranAnalysisArticles } from '../src/lib/cms-analysis-feed.mjs';
const now = new Date('2026-12-30T12:00:00.000Z'); // 15:30 in Tehran

test('homepage analysis feed returns every analysis published on the current Tehran day', () => {
  const articles = [
    { slug: 'btc', category: 'analysis', title_fa: 'Bitcoin', published_at: '2026-12-30T10:00:00.000Z' },
    { slug: 'gold', category: 'independent_analysis', title_fa: 'Gold', published_at: '2026-12-30T08:00:00.000Z' },
    { slug: 'eth', content_type: 'market_analysis', title_fa: 'Ethereum', published_at: '2026-12-30T09:00:00.000Z' },
    { slug: 'yesterday', category: 'analysis', title_fa: 'Yesterday', published_at: '2026-12-29T19:00:00.000Z' },
    { slug: 'news', category: 'news', title_fa: 'News', published_at: '2026-12-30T11:00:00.000Z' }
  ];
  assert.deepEqual(getTodayTehranAnalysisArticles(articles, 'fa', now).map((item) => item.slug), ['btc', 'eth', 'gold']);
});

test('homepage analysis feed respects language availability and supports more than two entries', () => {
  const articles = Array.from({ length: 5 }, (_, index) => ({ slug: `analysis-${index}`, category: 'analysis', title_fa: `تحلیل ${index}`, published_at: `2026-12-30T${String(index + 7).padStart(2, '0')}:00:00.000Z` }));
  assert.equal(getTodayTehranAnalysisArticles(articles, 'fa', now).length, 5);
  assert.equal(getTodayTehranAnalysisArticles(articles, 'en', now).length, 0);
});

test('homepage server rendering and live refresh share the same Tehran-day feed selector', async () => {
  const source = await readFile(new URL('../src/pages/[lang]/index.astro', import.meta.url), 'utf8');
  assert.match(source, /getTodayTehranAnalysisArticles\(adminArticles, lang, new Date\(\)\)/);
  assert.match(source, /getTodayTehranAnalysisArticles\(payload\.articles, isFa \? "fa" : "en", new Date\(\)\)/);
  assert.doesNotMatch(source, /\.slice\(0,\s*2\)/);
  assert.match(source, /readLink\.href/);
});
