import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const endpoint = 'https://vahid-editorial-admin.nova-e33e2a.workers.dev/api/public/content';
const outputDir = path.resolve('src/content/posts/admin-generated');

const response = await fetch(endpoint, { headers: { 'cache-control': 'no-cache' } });
if (!response.ok) {
  throw new Error(`Could not sync published admin content: HTTP ${response.status}`);
}
const payload = await response.json();
const articles = Array.isArray(payload.articles) ? payload.articles : [];

await mkdir(outputDir, { recursive: true });
for (const name of await readdir(outputDir)) {
  if (name.endsWith('.md') || name.endsWith('.mdx')) {
    await rm(path.join(outputDir, name), { force: true });
  }
}

const yaml = (value) => JSON.stringify(String(value ?? ''));
let generated = 0;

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
    const body = lang === 'fa' ? article.body_fa : article.body_en;
    const date = article.published_at || article.created_at || new Date().toISOString();
    const cover = article.cover_image;
    const frontmatter = [
      '---',
      `title: ${yaml(title)}`,
      `description: ${yaml(description || title)}`,
      `date: ${yaml(date)}`,
      `lang: ${lang}`,
      `category: ${yaml(lang === 'fa' ? 'یادداشت بازار' : 'Market Journal')}`,
      'featured: false',
      'draft: false',
      `author: ${yaml('Vahid Zamani')}`,
      `slug: ${yaml(slug)}`,
      'adminManaged: true',
      ...(cover ? [`coverImage: ${yaml(cover)}`] : []),
      '---',
      ''
    ].join('\n');
    const filename = `${slug}-${lang}.md`;
    await writeFile(path.join(outputDir, filename), frontmatter + String(body || '') + '\n', 'utf8');
    generated++;
  }
}

console.log(`Synced ${articles.length} published admin articles into ${generated} bilingual content files.`);
