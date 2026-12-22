import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import adminRoutes from '../data/admin-route-manifest.json';

const SITE = (import.meta.env.SITE || 'https://www.vzamani1988.ir').replace(/\/$/, '');
const escapeXml = (value: string) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.adminManaged);
  const localEntries = posts.map((post) => {
    const fileName = post.id.split('/').pop() || post.id;
    const slug = post.data.slug || fileName.replace(/\.mdx?$/, '');
    const path = '/' + post.data.lang + '/articles/' + slug + '/';
    return { title: post.data.title, description: post.data.description, url: SITE + path, date: post.data.updatedAt || post.data.date, category: post.data.category, lang: post.data.lang };
  });
  const cmsEntries = adminRoutes.map((entry) => ({
    title: entry.title,
    description: entry.description,
    url: SITE + entry.path,
    date: new Date(entry.updatedAt || entry.publishedAt),
    category: entry.category || 'Market Journal',
    lang: entry.lang
  }));
  const seen = new Set<string>();
  const entries = [...localEntries, ...cmsEntries]
    .filter((entry) => {
      if (!entry.title || !entry.url || seen.has(entry.url)) return false;
      seen.add(entry.url);
      return !Number.isNaN(new Date(entry.date).valueOf());
    })
    .sort((a, b) => new Date(b.date).valueOf() - new Date(a.date).valueOf())
    .slice(0, 50);
  const items = entries.map((entry) => {
    const date = new Date(entry.date).toUTCString();
    return '<item><title>' + escapeXml(entry.title) + '</title><link>' + escapeXml(entry.url) + '</link><guid isPermaLink="true">' + escapeXml(entry.url) + '</guid><description>' + escapeXml(entry.description || '') + '</description><pubDate>' + date + '</pubDate><category>' + escapeXml(entry.category || 'Market Journal') + '</category><category>' + escapeXml(entry.lang === 'fa' ? 'Persian' : 'English') + '</category></item>';
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0"><channel><title>Vahid Zamani — Journal</title>' +
    '<link>' + SITE + '/</link><description>Independent perspectives on financial markets, trading and risk.</description>' +
    '<language>fa</language><lastBuildDate>' + new Date().toUTCString() + '</lastBuildDate>' + items.join('') + '</channel></rss>';
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' } });
};
