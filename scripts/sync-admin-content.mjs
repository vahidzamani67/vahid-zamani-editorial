import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizeContentSlug } from './normalize-content-slug.mjs';
import { buildCmsArticleSeo, getCmsArticleTitle, isSubstantiveCmsArticle } from '../src/lib/cms-article-seo.mjs';
import { getCmsAnalysisTitle } from '../src/lib/cms-analysis-title.mjs';

const endpoint = 'https://vahid-editorial-admin.nova-e33e2a.workers.dev/api/public/content';
const manifestPath = path.resolve('src/data/admin-route-manifest.json');
const response = await fetch(endpoint, { headers: { 'cache-control': 'no-cache' } });
if (!response.ok) throw new Error(`Could not sync published admin content: HTTP ${response.status}`);
const payload = await response.json();
const allArticles = Array.isArray(payload.articles) ? payload.articles : [];
const articles = allArticles.filter((article) => {
  const category = String(article.category || '').trim().toLowerCase();
  // Validate analysis content independently per language when generating routes below.
  return !['analysis', 'independent_analysis'].includes(category) ||
    isSubstantiveCmsArticle(article, 'fa') || isSubstantiveCmsArticle(article, 'en');
});

let previousRoutes = [];
try {
  previousRoutes = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch {
  previousRoutes = [];
}
for (const relativePath of previousRoutes) {
  if (typeof relativePath === 'string' && /^src\/pages\/(fa|en)\/articles\/[a-z0-9-]+\.astro$/.test(relativePath)) {
    await rm(path.resolve(relativePath), { force: true });
  }
}

const generatedRoutes = [];
for (const article of articles) {
  if (typeof article.cover_image === 'string') article.cover_image = article.cover_image.replace(/&amp;/g, '&');
  const originalSlug = String(article.slug || '').trim().toLowerCase();
  const slug = normalizeContentSlug(originalSlug);
  if (slug !== originalSlug) {
    console.warn(`Normalized repeated separators in article slug: ${originalSlug} -> ${slug}`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`Published article has an invalid slug after normalization: ${article.slug || '(empty)'}`);
  }

  for (const lang of ['fa', 'en']) {
    const title = getCmsArticleTitle(article, lang);
    if (!title) continue;
    article[lang === 'fa' ? 'title_fa' : 'title_en'] = title;
    if (['analysis', 'independent_analysis'].includes(String(article.category || '').trim().toLowerCase()) && !isSubstantiveCmsArticle(article, lang)) continue;
    const description = lang === 'fa' ? article.excerpt_fa : article.excerpt_en;
    const normalizedDescription = String(description || title).replace(/\s+/g, ' ').trim();
    const { title: seoTitle, description: seoDescription } = buildCmsArticleSeo(article, lang);
    const routeDir = path.resolve(`src/pages/${lang}/articles`);
    await mkdir(routeDir, { recursive: true });
    const relativePath = `src/pages/${lang}/articles/${slug}.astro`;
    const routePath = path.resolve(relativePath);
    const pageSource = [
      '---',
      "import Base from '../../../layouts/Base.astro';",
      "import AdminArticle from '../../../components/AdminArticle.astro';",
      `const article = ${JSON.stringify(article)};`,
      `const title = ${JSON.stringify(title)};`,
      `const description = ${JSON.stringify(description || title)};`,
      `const publishedAt = new Date(article.published_at || article.created_at);`,
      `const modifiedAt = new Date(article.updated_at || article.published_at || article.created_at);`,
      `const chartUrl = (() => { try { const url = new URL(String(article.cover_image || '')); const parts = url.pathname.split('/').filter(Boolean); return url.protocol === 'https:' && url.hostname === 'www.tradingview.com' && parts.length >= 2 && parts[0] === 'x' && /^[A-Za-z0-9]+$/.test(parts[1]) ? url.href : ''; } catch { return ''; } })();`,
      `article.chart_url = chartUrl;`,
      `const isImageUrl = (value) => {
        if (typeof value !== 'string') return false;
        try {
          const url = new URL(value);
          const pathname = url.pathname.toLowerCase();
          const hasImageExtension = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg'].some((extension) => pathname.endsWith(extension));
          const isLocalAsset = url.origin === 'https://www.vzamani1988.ir' && (pathname.startsWith('/images/') || pathname.startsWith('/uploads/'));
          return url.protocol === 'https:' && (hasImageExtension || url.hostname === 'images.unsplash.com' || isLocalAsset);
        } catch { return false; }
      };
      const optimizeCoverImage = (value) => {
        if (typeof value !== 'string') return value;
        try {
          const url = new URL(value);
          if (url.hostname === 'www.tbstat.com' && url.pathname.includes('/cdn-cgi/image/')) return value.replace('width=1600,height=900,fit=cover,format=jpeg,quality=80', 'width=960,height=540,fit=cover,format=jpeg,quality=72');
          if (['cryptoslate.com', 'bitcoinmagazine.com', 's3-images.ctmedia.io'].includes(url.hostname)) return 'https://i0.wp.com/' + url.host + url.pathname + '?w=960&quality=72&ssl=1';
          return value;
        } catch { return value; }
      };
      const articleImage = isImageUrl(article.cover_image) ? optimizeCoverImage(article.cover_image) : (String(article.slug || '').toLowerCase().includes('bitcoin') ? 'https://www.vzamani1988.ir/images/bitcoin-editorial.svg' : 'https://www.vzamani1988.ir/images/vahid-market-globe.avif');

      article.cover_image = articleImage;`,
      `const canonical = new URL(${JSON.stringify('/' + lang + '/articles/' + slug + '/')}, 'https://www.vzamani1988.ir').href;`,
      `const articleSchema = { '@context': 'https://schema.org', '@graph': [ { '@type': 'Article', '@id': canonical + '#article', headline: title, description, datePublished: publishedAt.toISOString(), dateModified: modifiedAt.toISOString(), wordCount: String(${JSON.stringify(lang === 'fa' ? article.body_fa : article.body_en)} || '').trim().split(/\\s+/).filter(Boolean).length, keywords: [article.category || 'Financial markets'], about: [{ '@type': 'Thing', name: article.category || 'Financial markets' }], articleSection: article.category || 'Financial markets', image: articleImage, author: { '@id': 'https://www.vzamani1988.ir/#person' }, publisher: { '@id': 'https://www.vzamani1988.ir/#person' }, mainEntityOfPage: canonical, inLanguage: ${JSON.stringify(lang === 'fa' ? 'fa-IR' : 'en')} }, { '@type': 'BreadcrumbList', '@id': canonical + '#breadcrumb', itemListElement: [ { '@type': 'ListItem', position: 1, name: ${JSON.stringify(lang === 'fa' ? 'خانه' : 'Home')}, item: ${JSON.stringify('https://www.vzamani1988.ir/' + lang + '/')} }, { '@type': 'ListItem', position: 2, name: ${JSON.stringify(lang === 'fa' ? 'یادداشت‌ها' : 'Journal')}, item: ${JSON.stringify('https://www.vzamani1988.ir/' + lang + '/#journal')} }, { '@type': 'ListItem', position: 3, name: title, item: canonical } ] } ] };`,
      '---',
      '<Base lang="' + lang + '" title={' + JSON.stringify(seoTitle) + '} description={' + JSON.stringify(seoDescription) + '} ogType="article" ogImage={new URL(articleImage, "https://www.vzamani1988.ir").href} ogImageAlt={title} structuredData={articleSchema} alternateFa={new URL("/fa/articles/' + slug + '/", "https://www.vzamani1988.ir").href} alternateEn={new URL("/en/articles/' + slug + '/", "https://www.vzamani1988.ir").href}>',
      '  <AdminArticle article={article} lang="' + lang + '" />',
      '</Base>',
      ''
    ].join('\n');
    await writeFile(routePath, pageSource, 'utf8');
    generatedRoutes.push({ path: '/' + lang + '/articles/' + slug + '/', slug, lang, title, description: description || title, publishedAt: article.published_at || article.created_at, updatedAt: article.updated_at || article.published_at || article.created_at, category: article.category || 'Market Journal' });
  }
}

const cleanText = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const llmsLines = [
  '# Vahid Zamani',
  '',
  '> Independent market research and editorial perspectives on digital assets, foreign exchange, gold, macroeconomics, market structure and risk management.',
  '',
  '## Primary pages',
  '- Persian home: https://www.vzamani1988.ir/fa/',
  '- English home: https://www.vzamani1988.ir/en/',
  '- Persian markets: https://www.vzamani1988.ir/fa/markets/',
  '- English markets: https://www.vzamani1988.ir/en/markets/',
  '- Sitemap: https://www.vzamani1988.ir/sitemap.xml',
  '- Persian articles index: https://www.vzamani1988.ir/fa/articles/',
  '- English articles index: https://www.vzamani1988.ir/en/articles/',
  '- Persian About: https://www.vzamani1988.ir/fa/about/',
  '- English About: https://www.vzamani1988.ir/en/about/',
  '- Persian editorial policy: https://www.vzamani1988.ir/fa/editorial-policy/',
  '- English editorial policy: https://www.vzamani1988.ir/en/editorial-policy/',
  '',
  '## Academy and learning',
  '- Persian academy: https://www.vzamani1988.ir/fa/academy/',
  '- English academy: https://www.vzamani1988.ir/en/academy/',
  '- Money and value course: https://www.vzamani1988.ir/fa/academy/courses/money-and-value/',
  '- Investing basics course: https://www.vzamani1988.ir/fa/academy/courses/investing-basics/',
  '- Understanding markets course: https://www.vzamani1988.ir/fa/academy/courses/understanding-markets/',
  '- Mindset and safety course: https://www.vzamani1988.ir/fa/academy/courses/mindset-and-safety/',
  '- Interactive money and value course: https://www.vzamani1988.ir/fa/academy/money-and-value/',
  '- Lesson A1, What is money: https://www.vzamani1988.ir/fa/academy/lessons/a1/',
  '- Lesson A2, Inflation and purchasing power: https://www.vzamani1988.ir/fa/academy/lessons/a2/',
  '- Lesson A3, Interest rates and time value: https://www.vzamani1988.ir/fa/academy/lessons/a3/',
  '- Lesson A4, Budgeting: https://www.vzamani1988.ir/fa/academy/lessons/a4/',
  '- Lesson A5, Emergency fund: https://www.vzamani1988.ir/fa/academy/lessons/a5/',
  '- Lesson B1, Saving vs investing: https://www.vzamani1988.ir/fa/academy/lessons/b1/',
  '- Lesson B2, Risk and return: https://www.vzamani1988.ir/fa/academy/lessons/b2/',
  '- Lesson B3, Diversification: https://www.vzamani1988.ir/fa/academy/lessons/b3/',
  '- Lesson B4, Compound interest: https://www.vzamani1988.ir/fa/academy/lessons/b4/',
  '- Lesson B5, Time horizon: https://www.vzamani1988.ir/fa/academy/lessons/b5/',
  '- Lesson C1, Stock market basics: https://www.vzamani1988.ir/fa/academy/lessons/c1/',
  '- Lesson C2, Foreign exchange market basics: https://www.vzamani1988.ir/fa/academy/lessons/c2/',
  '- Lesson C3, Gold and commodities basics: https://www.vzamani1988.ir/fa/academy/lessons/c3/',
  '- Lesson C4, Cryptocurrency basics: https://www.vzamani1988.ir/fa/academy/lessons/c4/',
  '- Lesson D1, Leverage and why it is dangerous: https://www.vzamani1988.ir/fa/academy/lessons/d1/',
  '',
  '## Analysis tools and market guides',
  '- Persian analysis tools: https://www.vzamani1988.ir/fa/analysis-tools/',
  '- English analysis tools: https://www.vzamani1988.ir/en/analysis-tools/',
  '- Persian market guides: https://www.vzamani1988.ir/fa/markets/',
  '- English market guides: https://www.vzamani1988.ir/en/markets/',
  '- Risk management: https://www.vzamani1988.ir/fa/risk-management/',
  '',
  '## Local editorial articles',
  '- برای خواندن بازار، اول زمینه را بشناسیم — https://www.vzamani1988.ir/fa/articles/market-context/',
  '- Read the Context Before Reading the Chart — https://www.vzamani1988.ir/en/articles/market-context/',
  '',
  '## Published articles'
];
for (const article of articles) {
  const slug = normalizeContentSlug(article.slug);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
  for (const lang of ['fa', 'en']) {
    const title = lang === 'fa' ? article.title_fa : article.title_en;
    if (!title) continue;
    const excerpt = lang === 'fa' ? article.excerpt_fa : article.excerpt_en;
    if (!cleanText(excerpt) || cleanText(excerpt) === cleanText(title)) continue;
    llmsLines.push(`- ${cleanText(title)} — ${cleanText(excerpt)} (${`https://www.vzamani1988.ir/${lang}/articles/${slug}/`})`);
  }
}
llmsLines.push('', '## Editorial principles', '- Content is informational and scenario-based; it does not promise certain market outcomes.', '- Market widgets are provided by TradingView; data timing and availability vary by instrument and venue.', '- Attribute claims to their cited sources and distinguish reported facts from editorial interpretation.', '');
await mkdir(path.resolve('public'), { recursive: true });
const headersPath = path.resolve('public/_headers');
if (process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'main') {
  await writeFile(headersPath, `/*
  X-Robots-Tag: noindex, nofollow
`, 'utf8');
} else {
  await rm(headersPath, { force: true });
}
await writeFile(path.resolve('public/llms.txt'), llmsLines.join('\n'), 'utf8');

await mkdir(path.dirname(manifestPath), { recursive: true });
await writeFile(manifestPath, JSON.stringify(generatedRoutes, null, 2), 'utf8');
const categoryCount = (names) => articles.filter((article) => names.includes(String(article.category || '').trim().toLowerCase())).length;
console.log(`Generated ${generatedRoutes.length} bilingual article pages from ${articles.length} published admin articles (${categoryCount(['news', 'ai-editorial'])} news, ${categoryCount(['analysis', 'independent_analysis'])} analysis, ${categoryCount(['education', 'journal'])} education).`);
