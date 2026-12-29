import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import adminRoutes from '../data/admin-route-manifest.json';
import { isSubstantiveCmsArticle } from '../lib/cms-article-seo.mjs';

const SITE = (import.meta.env.SITE || 'https://www.vzamani1988.ir').replace(/\/$/, '');

export const GET: APIRoute = async () => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.adminManaged && data.slug !== 'market-context');
  const academyCourses = ['money-and-value', 'investing-basics', 'understanding-markets', 'mindset-and-safety'];
  const academyLessons = ['a1','a2','a3','a4','a5','b1','b2','b3','b4','b5','c1','c2','c3','c4'];
  let marketReportUrls = [];
  let managedArticleUrls = [];
  try {
    const response = await fetch('https://vahid-editorial-admin.nova-e33e2a.workers.dev/api/public/content', { headers: { 'cache-control': 'no-cache' } });
    if (!response.ok) throw new Error('Market content API returned ' + response.status);
    const payload = await response.json();
    const reports = Array.isArray(payload.markets) ? payload.markets : [];
    marketReportUrls = reports.flatMap((report) => ['fa', 'en'].map((lang) => ({
      path: '/' + lang + '/market-report/' + encodeURIComponent(String(report.id)) + '/',
      lastmod: report.published_at || report.created_at,
      changefreq: 'weekly',
      priority: '0.8'
    })));
    const articles = Array.isArray(payload.articles) ? payload.articles : [];
    managedArticleUrls = articles.filter((item) => {
      const slug = String(item.slug || '').toLowerCase();
      return (!item.status || item.status === 'published') &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
        isSubstantiveCmsArticle(item, 'fa') &&
        isSubstantiveCmsArticle(item, 'en');
    }).flatMap((item) => ['fa', 'en'].map((lang) => ({
      path: '/' + lang + '/articles/' + String(item.slug).toLowerCase() + '/',
      lastmod: item.updated_at || item.published_at || item.created_at,
      changefreq: 'weekly',
      priority: '0.8'
    })));
  } catch (error) {
    console.error('Could not include market reports in sitemap:', error);
  }
  const urls = [
    { path: '/fa/', changefreq: 'weekly', priority: '1.0' },
    { path: '/en/', changefreq: 'weekly', priority: '1.0' },
    { path: '/vip/', changefreq: 'weekly', priority: '0.8' },
    { path: '/fa/articles/', changefreq: 'daily', priority: '0.9' },
    { path: '/en/articles/', changefreq: 'daily', priority: '0.9' },
    { path: '/fa/articles/market-context/', changefreq: 'monthly', priority: '0.7' },
    { path: '/en/articles/market-context/', changefreq: 'monthly', priority: '0.7' },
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
    { path: '/fa/academy/trading-plan-workshop/', changefreq: 'weekly', priority: '0.9' },
    { path: '/en/academy/', changefreq: 'monthly', priority: '0.8' },
    ...academyCourses.map((slug) => ({ path: '/fa/academy/courses/' + slug + '/', changefreq: 'monthly', priority: '0.7' })),
    { path: '/fa/academy/money-and-value/', changefreq: 'monthly', priority: '0.8' },
    ...academyLessons.map((slug) => ({ path: '/fa/academy/lessons/' + slug + '/', changefreq: 'monthly', priority: '0.6' })),
    ...marketReportUrls,
    ...managedArticleUrls,
    ...posts.map((post) => {
      const fileName = post.id.split('/').pop() || post.id;
      const slug = post.data.slug || fileName.replace(/\.mdx?$/, '');
      return { path: '/' + post.data.lang + '/articles/' + slug + '/', lastmod: (post.data.updatedAt || post.data.date).toISOString(), changefreq: 'monthly', priority: '0.7' };
    }),
    ...adminRoutes.filter((entry) => !entry.path.startsWith('/luxury')).map((entry) => ({ path: entry.path, lastmod: entry.updatedAt || entry.publishedAt, changefreq: 'weekly', priority: '0.8' }))
  ];
  const unique = [...new Map(urls.map((item) => [item.path, item])).values()];
  const nl = String.fromCharCode(10);
  const entries = unique.map((item) => '  <url><loc>' + SITE + item.path + '</loc>' + (item.lastmod ? '<lastmod>' + new Date(item.lastmod).toISOString() + '</lastmod>' : '') + '<changefreq>' + item.changefreq + '</changefreq><priority>' + item.priority + '</priority></url>');
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>'].join(nl);
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};

