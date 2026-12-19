import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = 'https://vahid-zamani-editorial.pages.dev';

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.adminManaged);
  const urls = [
    { path: '/fa/', changefreq: 'weekly', priority: '1.0' },
    { path: '/en/', changefreq: 'weekly', priority: '1.0' },
    { path: '/fa/markets/', changefreq: 'daily', priority: '0.9' },
    { path: '/en/markets/', changefreq: 'daily', priority: '0.9' },
    ...posts.map((post) => ({
      path: `/${post.data.lang}/articles/${post.data.slug || post.id.replace(/\\.mdx?$/, '').split('/').pop()}/`,
      lastmod: post.data.date.toISOString(),
      changefreq: 'monthly',
      priority: '0.7'
    }))
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((item) => `  <url><loc>${SITE}${item.path}</loc>${item.lastmod ? `<lastmod>${item.lastmod}</lastmod>` : ''}<changefreq>${item.changefreq}</changefreq><priority>${item.priority}</priority></url>`).join('\n')}\n</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
