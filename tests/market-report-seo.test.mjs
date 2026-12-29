import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMarketReportSeo } from '../src/lib/market-report-seo.mjs';

const report = {
  id: 11,
  asset: 'BTC/ETH/BNB',
  timeframe: '4H',
  title_fa: 'گزارش تحلیل بازار ۴ ساعته: بررسی وضعیت BTC، ETH و BNB',
  title_en: '4H Market Analysis Report: BTC, ETH, and BNB Status Review',
  summary_fa: 'بازار در وضعیت مختلط قرار دارد. بیت‌کوین و اتریوم با فشار فروش در نزدیکی میانگین‌های متحرک قرار گرفته‌اند، در حالی که BNB با رشد جزئی اما همچنان زیر میانگین‌های اصلی فعالیت می‌کند. شاخص RSI نشان‌دهنده نزدیکی به نواحی اشباع فروش است.',
  summary_en: 'The market is in a mixed state. BTC and ETH are facing selling pressure near their moving averages, while BNB shows a slight increase but remains below its key EMAs. The RSI indicates proximity to oversold zones.',
  published_at: '2026-12-28T15:31:14.220Z'
};

test('market report SEO titles include a localized publication date and distinguish daily reports', () => {
  const fa = buildMarketReportSeo(report, 'fa');
  const en = buildMarketReportSeo(report, 'en');
  assert.match(fa.title, /۷ دی ۱۴۰۵/);
  assert.ok(fa.title.length <= 58);
  assert.ok(fa.displayTitle.includes('BTC/ETH/BNB'));
  assert.ok(en.displayTitle.includes('BTC/ETH/BNB'));
  assert.match(en.title, /Dec 28, 2026/);
  assert.ok(en.title.length <= 58);
  assert.notEqual(fa.title, buildMarketReportSeo({ ...report, id: 10, published_at: '2026-12-27T15:31:15.703Z' }, 'fa').title);
});

test('market report meta descriptions stay within the 120–155 character target', () => {
  for (const lang of ['fa', 'en']) {
    const description = buildMarketReportSeo(report, lang).description;
    assert.ok(description.length >= 120, lang + ' description too short: ' + description.length);
    assert.ok(description.length <= 155, lang + ' description too long: ' + description.length);
  }
});
