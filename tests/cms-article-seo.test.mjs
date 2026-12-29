import test from 'node:test';
import assert from 'node:assert/strict';
import { isSubstantiveCmsArticle } from '../src/lib/cms-article-seo.mjs';

test('published bilingual analysis with real scenario text is eligible for an article page', () => {
  const article = {
    body_fa: 'در ساختار چهارساعته، قیمت زیر کف قبلی بسته شد. در تایم‌فریم پانزده‌دقیقه، واکنش به نقدینگی مشاهده شد و سناریوهای خرید و فروش با شروط ابطال مستقل تعریف شدند.',
    body_en: 'The four-hour structure closed below the prior low. On the fifteen-minute timeframe, liquidity was swept and separate long and short scenarios were defined with explicit invalidation conditions.'
  };
  assert.equal(isSubstantiveCmsArticle(article, 'fa'), true);
  assert.equal(isSubstantiveCmsArticle(article, 'en'), true);
});

test('template-only draft content is not exposed as a published article page', () => {
  const article = {
    body_fa: '## جزئیات تحلیل\n- بازار / نماد:\n- تایم‌فریم:\n- جهت‌گیری فعلی:\n## خلاصه تحلیل\n## سناریوی صعودی\n## سناریوی نزولی',
    body_en: '## Analysis details\n- Market / symbol:\n- Timeframe:\n- Current bias:\n## Analysis summary\n## Bullish scenario\n## Bearish scenario'
  };
  assert.equal(isSubstantiveCmsArticle(article, 'fa'), false);
  assert.equal(isSubstantiveCmsArticle(article, 'en'), false);
});
