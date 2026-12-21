import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = (import.meta.env.SITE || 'https://www.vzamani1988.ir').replace(/\/$/, '');
const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.adminManaged);
  const items = posts
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .map((post) => {
      const fileName = post.id.split('/').pop() || post.id;
      const slug = post.data.slug || fileName.replace(/\.mdx?$/, '');
      const url = SITE + '/' + post.data.lang + '/articles/' + slug + '/';
      const date = (post.data.updatedAt || post.data.date).toUTCString();
      return '<item><title>' + escapeXml(post.data.title) + '</title><link>' + url + '</link><guid isPermaLink="true">' + url + '</guid><description>' + escapeXml(post.data.description) + '</description><pubDate>' + date + '</pubDate><category>' + escapeXml(post.data.category) + '</category></item>';
    });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0"><channel><title>Vahid Zamani — Journal</title>' +
    '<link>' + SITE + '/</link><description>Independent perspectives on financial markets, trading and risk.</description>' +
    '<language>fa</language>' + items.join('') + '</channel></rss>';
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' } });
};
