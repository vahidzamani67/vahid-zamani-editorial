import test from 'node:test';
import assert from 'node:assert/strict';
import { isSubstantiveCmsArticle, buildCmsArticleSeo, getCmsArticleTitle, normalizeCmsArticleSlug } from '../src/lib/cms-article-seo.mjs';
import { getCmsAnalysisTitle } from '../src/lib/cms-analysis-title.mjs';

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

test('CMS SEO keeps date suffixes and enforces 120–155 character descriptions', () => {
  const article = {
    title_fa: 'تحلیل طلا XAU/USD با SMC و ICT | ۷ دی ۱۴۰۵',
    title_en: 'Gold Analysis XAU/USD with SMC & ICT | Dec 28, 2026',
    excerpt_fa: 'سناریوهای مشروط طلا بر پایه شکست کف چهار‌ساعته، واکنش به نقدینگی و شکاف ارزش منصفانه؛ با سطوح ابطال روشن و بدون سیگنال قطعی.',
    excerpt_en: 'Conditional gold scenarios based on the 4H low break, liquidity reaction and fair value gap, with clear invalidation levels and no fixed signals.'
  };
  for (const lang of ['fa', 'en']) {
    const seo = buildCmsArticleSeo(article, lang);
    assert.ok(seo.title.includes(lang === 'fa' ? '۷ دی ۱۴۰۵' : 'Dec 28, 2026'));
    assert.ok(seo.title.length <= 58);
    assert.ok(seo.description.length >= 120 && seo.description.length <= 155);
  }
});

test('CMS article links normalize repeated separators to the generated canonical route', () => {
  assert.equal(normalizeCmsArticleSlug('2026-12-28-historic-shift-in-bitcoin-network-first-annual-decline--a'), '2026-12-28-historic-shift-in-bitcoin-network-first-annual-decline-a');
  assert.equal(normalizeCmsArticleSlug('  BTC---market--update  '), 'btc-market-update');
});

test('analysis titles use the first authored heading instead of a generic CMS label', () => {
  assert.equal(getCmsAnalysisTitle('\n## ساختار بیت‌کوین؛ سناریوهای پیش‌رو\n\nمتن تحلیل', 'تحلیل شخصی | 2026-12-30'), 'ساختار بیت‌کوین؛ سناریوهای پیش‌رو');
  assert.equal(getCmsAnalysisTitle('\nمتن تحلیل بدون تیتر', 'عنوان ذخیره‌شده'), 'متن تحلیل بدون تیتر');
  assert.equal(getCmsAnalysisTitle('\n\n', 'عنوان ذخیره‌شده'), 'عنوان ذخیره‌شده');
});

test('analysis article H1 and SEO title use the authored heading and retain the publication date', () => {
  const article = { category: 'analysis', title_fa: 'تحلیل شخصی | 2026-12-30', body_fa: '## ساختار بیت‌کوین؛ سناریوهای پیش‌رو\n\nقیمت در تایم‌فریم چهارساعته به محدوده نقدینگی واکنش نشان داد و سناریوها با شروط ابطال مشخص بررسی می‌شوند.', excerpt_fa: 'بررسی ساختار قیمت بیت‌کوین، محدوده‌های نقدینگی و سناریوهای مشروط بازار با سطوح ابطال روشن.' };
  const title = getCmsArticleTitle(article, 'fa');
  const seo = buildCmsArticleSeo(article, 'fa');
  assert.equal(title, 'ساختار بیت‌کوین؛ سناریوهای پیش‌رو | 2026-12-30');
  assert.ok(seo.title.includes('ساختار بیت‌کوین'));
  assert.ok(seo.title.includes('2026-12-30'));
  assert.ok(!seo.title.includes('تحلیل شخصی'));
});

test('analysis title derivation is idempotent when the authored heading contains pipe-separated labels', () => {
  const article = {
    category: 'analysis',
    title_fa: 'تحلیل شخصی | 2026-12-30',
    body_fa: '📊 اونس طلا | XAU/USD | SMC + ICT\n۳۰ دسامبر ۲۰۲۶، ۱۰:۰۰ تهران | قیمت بسته‌شدن\n\nطلا کف دیروز را زد و از محدوده تقاضا برگشت.'
  };
  const once = getCmsArticleTitle(article, 'fa');
  const expected = '📊 اونس طلا | XAU/USD | SMC + ICT | 2026-12-30';
  assert.equal(once, expected);
  const twice = getCmsArticleTitle({ ...article, title_fa: once }, 'fa');
  assert.equal(twice, expected);
  assert.equal(buildCmsArticleSeo({ ...article, title_fa: once }, 'fa').title, expected);
});
