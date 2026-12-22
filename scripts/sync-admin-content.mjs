import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const endpoint = 'https://vahid-editorial-admin.nova-e33e2a.workers.dev/api/public/content';
const manifestPath = path.resolve('src/data/admin-route-manifest.json');
const response = await fetch(endpoint, { headers: { 'cache-control': 'no-cache' } });
if (!response.ok) throw new Error(`Could not sync published admin content: HTTP ${response.status}`);
const payload = await response.json();
const articles = Array.isArray(payload.articles) ? payload.articles : [];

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
  const slug = String(article.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    console.warn('Skipping published article with an invalid slug:', article.slug);
    continue;
  }

  for (const lang of ['fa', 'en']) {
    const title = lang === 'fa' ? article.title_fa : article.title_en;
    if (!title) continue;
    const description = lang === 'fa' ? article.excerpt_fa : article.excerpt_en;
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
      `const articleImage = typeof article.cover_image === 'string' && article.cover_image.startsWith('https://') ? article.cover_image : undefined;`,
      `const canonical = new URL(${JSON.stringify('/' + lang + '/articles/' + slug + '/')}, 'https://vahid-zamani-editorial.pages.dev').href;`,
      `const articleSchema = { '@context': 'https://schema.org', '@type': 'Article', headline: title, description, datePublished: publishedAt.toISOString(), author: { '@type': 'Person', name: 'Vahid Zamani', url: 'https://vahid-zamani-editorial.pages.dev/#person' }, publisher: { '@type': 'Person', name: 'Vahid Zamani', url: 'https://vahid-zamani-editorial.pages.dev/#person' }, mainEntityOfPage: canonical, inLanguage: ${JSON.stringify(lang === 'fa' ? 'fa-IR' : 'en')}, ...(articleImage ? { image: articleImage } : {}) };`,
      '---',
      '<Base lang="' + lang + '" title={title + " | Vahid Zamani"} description={description} ogType="article" ogImage={articleImage} structuredData={articleSchema} alternateFa={new URL("/fa/articles/' + slug + '/", "https://vahid-zamani-editorial.pages.dev").href} alternateEn={new URL("/en/articles/' + slug + '/", "https://vahid-zamani-editorial.pages.dev").href}>',
      '  <AdminArticle article={article} lang="' + lang + '" />',
      '</Base>',
      ''
    ].join('\n');
    await writeFile(routePath, pageSource, 'utf8');
    generatedRoutes.push(relativePath);
  }
}

const cleanText = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const llmsLines = [
  '# Vahid Zamani',
  '',
  '> Independent market research and editorial perspectives on digital assets, foreign exchange, gold, macroeconomics, market structure and risk management.',
  '',
  '## Primary pages',
  '- Persian home: https://vahid-zamani-editorial.pages.dev/fa/',
  '- English home: https://vahid-zamani-editorial.pages.dev/en/',
  '- Persian markets: https://vahid-zamani-editorial.pages.dev/fa/markets/',
  '- English markets: https://vahid-zamani-editorial.pages.dev/en/markets/',
  '- Sitemap: https://vahid-zamani-editorial.pages.dev/sitemap.xml',
  '',
  '## Published articles'
];
for (const article of articles) {
  const slug = String(article.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
  for (const lang of ['fa', 'en']) {
    const title = lang === 'fa' ? article.title_fa : article.title_en;
    if (!title) continue;
    const excerpt = lang === 'fa' ? article.excerpt_fa : article.excerpt_en;
    if (!cleanText(excerpt) || cleanText(excerpt) === cleanText(title)) continue;
    llmsLines.push(`- ${cleanText(title)} — ${cleanText(excerpt)} (${`https://vahid-zamani-editorial.pages.dev/${lang}/articles/${slug}/`})`);
  }
}
const localPostsDir = path.resolve('src/content/posts');
const localPostFiles = (await readdir(localPostsDir)).filter((name) => /\.(md|mdx)$/.test(name));
for (const fileName of localPostFiles) {
  const source = await readFile(path.join(localPostsDir, fileName), 'utf8');
  const match = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!match) continue;
  const frontmatter = match[1];
  const field = (key) => {
    const line = frontmatter.split('\n').find((item) => item.startsWith(`${key}:`));
    return line ? line.slice(key.length + 1).trim().replace(/^['"]|['"]$/g, '') : '';
  };
  const title = field('title');
  const description = field('description');
  const lang = field('lang');
  const slug = field('slug');
  if (!title || !slug || !['fa', 'en'].includes(lang) || field('draft') === 'true') continue;
  llmsLines.push(`- ${cleanText(title)} — ${cleanText(description)} (https://vz-byg.pages.dev/${lang}/articles/${slug}/)`);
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
console.log(`Generated ${generatedRoutes.length} bilingual article pages from ${articles.length} published admin articles.`);
