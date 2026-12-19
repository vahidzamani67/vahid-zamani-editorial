import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';

const SITE = 'https://vahid-zamani-editorial.pages.dev';

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.adminManaged);
  const urls = [
    { path: '/fa/', changefreq: 'weekly', priority: '1.0' },
    { path: '/en/', changefreq: 'weekly', priority: '1.0' },
    { path: '/fa/markets/', changefreq: 'daily', priority: '0.9' },
    { path: '/en/markets/', changefreq: 'daily', priority: '0.9' },
    ...posts.map((post) => {
      const fileName = post.id.split('/').pop() || post.id;
      const slug = post.data.slug || fileName.replace(/\.mdx?$/, '');
      return { path: `/${post.data.lang}/articles/${slug}/`, lastmod: post.data.date.toISOString(), changefreq: 'monthly', priority: '0.7' };
    })
  ];

  try {
    const manifest = JSON.parse(await readFile(new URL('../data/admin-route-manifest.json', import.meta.url), 'utf8'));
    for (const route of manifest) {
      if (typeof route !== 'string') continue;
      const match = route.match(/^src\/pages\/(fa|en)\/articles\/([a-z0-9-]+)\.astro$/);
      if (match) urls.push({ path: `/${match[1]}/articles/${match[2]}/`, changefreq: 'weekly', priority: '0.8' });
    }
  } catch {
    // The manifest is created by the prebuild CMS sync; an absent file in local dev is safe.
  }

  const unique = [...new Map(urls.map((item) => [item.path, item])).values()];
  const nl = String.fromCharCode(10);
  const entries = unique.map((item) => `  <url><loc>${SITE}${item.path}</loc>${item.lastmod ? `<lastmod>${item.lastmod}</lastmod>` : ''}<changefreq>${item.changefreq}</changefreq><priority>${item.priority}</priority></url>`);
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>'].join(nl);
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
