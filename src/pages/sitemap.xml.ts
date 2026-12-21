import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = import.meta.env.SITE || 'https://www.vzamani1988.ir';
const generatedAdminPages = import.meta.glob('./{fa,en}/articles/*.astro');

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.adminManaged);
  const urls = [
    { path: '/fa/', changefreq: 'weekly', priority: '1.0' },
    { path: '/en/', changefreq: 'weekly', priority: '1.0' },
    { path: '/fa/markets/', changefreq: 'daily', priority: '0.9' },
    { path: '/en/markets/', changefreq: 'daily', priority: '0.9' },
    ...['crypto', 'forex', 'gold', 'macro'].flatMap((topic) => [
      { path: '/fa/markets/' + topic + '/', changefreq: 'weekly', priority: '0.8' },
      { path: '/en/markets/' + topic + '/', changefreq: 'weekly', priority: '0.8' }
    ]),
    { path: '/fa/risk-management/', changefreq: 'monthly', priority: '0.7' },
    { path: '/en/risk-management/', changefreq: 'monthly', priority: '0.7' },
    { path: '/fa/about/', changefreq: 'monthly', priority: '0.6' },
    { path: '/en/about/', changefreq: 'monthly', priority: '0.6' },
    { path: '/fa/editorial-policy/', changefreq: 'monthly', priority: '0.5' },
    { path: '/en/editorial-policy/', changefreq: 'monthly', priority: '0.5' },
    { path: '/fa/academy/', changefreq: 'monthly', priority: '0.8' },
    { path: '/fa/academy/courses/money-and-value/', changefreq: 'monthly', priority: '0.8' },
    { path: '/fa/academy/lessons/a1/', changefreq: 'monthly', priority: '0.7' },
    { path: '/fa/academy/money-and-value/', changefreq: 'monthly', priority: '0.9' },
    ...posts.map((post) => {
      const fileName = post.id.split('/').pop() || post.id;
      const slug = post.data.slug || fileName.replace(/\.mdx?$/, '');
      return { path: `/${post.data.lang}/articles/${slug}/`, lastmod: (post.data.updatedAt || post.data.date).toISOString(), changefreq: 'monthly', priority: '0.7' };
    }),
    ...Object.keys(generatedAdminPages).flatMap((file) => {
      const match = file.match(/^\.\/(fa|en)\/articles\/([a-z0-9-]+)\.astro$/);
      return match ? [{ path: `/${match[1]}/articles/${match[2]}/`, changefreq: 'weekly', priority: '0.8' }] : [];
    })
  ];

  const unique = [...new Map(urls.map((item) => [item.path, item])).values()];
  const nl = String.fromCharCode(10);
  const entries = unique.map((item) => `  <url><loc>${SITE}${item.path}</loc>${item.lastmod ? `<lastmod>${item.lastmod}</lastmod>` : ''}<changefreq>${item.changefreq}</changefreq><priority>${item.priority}</priority></url>`);
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>'].join(nl);
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
