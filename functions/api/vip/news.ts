import { chooseNewsDescription, normalizeNewsSummary } from '../../../src/lib/market-news.mjs';
const FEEDS = [
  { source: 'CNBC Markets', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
  { source: 'Kitco News', url: 'https://www.kitco.com/news/rss/kitconewsfeedextended.xml' },
  { source: 'MarketWatch', url: 'https://feeds.marketwatch.com/marketwatch/topstories/' },
  { source: 'The Block', url: 'https://www.theblock.co/rss.xml' },
  { source: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
  { source: 'Decrypt', url: 'https://decrypt.co/feed/rss' }
];
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300' } });
function clean(value) {
  return String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/gi, ' ').replace(/&rsquo;|&lsquo;/gi, "'").replace(/&ndash;/gi, '–').replace(/&mdash;/gi, '—').replace(/&hellip;/gi, '…').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function tag(block, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp('<' + escaped + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + escaped + '>', 'i'));
  if (match) return clean(match[1]);
  if (name === 'link') return clean((block.match(/<link[^>]+href=["']([^"']+)["']/i) || [])[1] || '');
  return '';
}
async function fetchFeed(feed) {
  const res = await fetch(feed.url, { headers: { accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8' }, cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error(feed.source + ' HTTP ' + res.status);
  const xml = await res.text();
  const blocks = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) || xml.match(/<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi) || [];
  return blocks.slice(0, 20).map(block => {
    const title = tag(block, 'title');
    const url = tag(block, 'link') || tag(block, 'guid');
    const description = chooseNewsDescription(tag(block, 'content:encoded'), tag(block, 'description'), tag(block, 'summary'));
    const published = Date.parse(tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated'));
    return { source: feed.source, title, description: normalizeNewsSummary(description, 900), url, publishedAt: Number.isFinite(published) ? new Date(published).toISOString() : null };
  }).filter(x => x.title && /^https?:\/\//i.test(x.url));
}
const TOPIC_RULES = {
  crypto: /bitcoin|btc|ethereum|eth\b|crypto|cryptocurrency|digital asset|blockchain|token|defi|solana|xrp|stablecoin|crypto exchange|crypto fund|bitcoin etf|ether etf|web3|on.chain|binance|coinbase/i,
  forex: /forex|foreign exchange|currency|currencies|dollar|euro|yen|pound|sterling|usd|eur|gbp|jpy|aud|cad|chf|exchange rate|central bank|federal reserve|ecb|bank of england|bank of japan|rate decision|monetary policy|treasury yield/i,
  gold: /gold|silver|bullion|precious metal|xau|xag|gold miner|silver miner|platinum|palladium|metals market/i,
  macro: /inflation|employment|jobs|payroll|unemployment|gdp|cpi|pce|pmi|interest rate|central bank|federal reserve|treasury|economic|recession|bond|yield|manufacturing|consumer confidence|retail sales|industrial production|fiscal|monetary policy/i
};
function relevance(item, topic) {
  const rule = TOPIC_RULES[topic] || TOPIC_RULES.macro;
  const title = String(item.title || '');
  const description = String(item.description || '');
  const titleMatches = title.match(new RegExp(rule.source, 'ig')) || [];
  if (!titleMatches.length) return 0;
  const descMatches = description.match(new RegExp(rule.source, 'ig')) || [];
  return titleMatches.length * 4 + descMatches.length + (/The Block|Cointelegraph|Decrypt/i.test(item.source) && topic === 'crypto' ? 1 : 0);
}
async function translateFa(value) {
  const text = normalizeNewsSummary(value, 900);
  if (!text) return '';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const url = new URL('https://translate.googleapis.com/translate_a/single');
      url.search = new URLSearchParams({ client: 'gtx', sl: 'en', tl: 'fa', dt: 't', q: text }).toString();
      const response = await fetch(url, { headers: { accept: 'application/json' }, cf: { cacheTtl: 21600, cacheEverything: true }, signal: AbortSignal.timeout(5000) });
      if (!response.ok) continue;
      const data = await response.json();
      const translated = Array.isArray(data?.[0]) ? data[0].map(part => part?.[0] || '').join('').trim() : '';
      if (translated) return translated;
    } catch (_) {}
  }
  try {
    const fallback = new URL('https://api.mymemory.translated.net/get');
    fallback.search = new URLSearchParams({ q: text, langpair: 'en|fa' }).toString();
    const response = await fetch(fallback, { headers: { accept: 'application/json' }, cf: { cacheTtl: 21600, cacheEverything: true }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) return '';
    const data = await response.json();
    const translated = clean(data?.responseData?.translatedText || '');
    if (!translated || /MYMEMORY WARNING|PLEASE SELECT TWO DISTINCT LANGUAGES/i.test(translated)) return '';
    return translated;
  } catch (_) { return ''; }
}
export async function onRequestGet({ request, waitUntil }) {
  const requestedTopic = new URL(request.url).searchParams.get('topic') || 'macro';
  const topic = Object.hasOwn(TOPIC_RULES, requestedTopic) ? requestedTopic : 'macro';
  const cacheKey = new Request(new URL('/__vip_cache/news-fa-v7-' + encodeURIComponent(topic), request.url).toString());
  try { const cached = await caches.default.match(cacheKey); if (cached) return cached; } catch (_) {}
  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  const items = [], errors = [];
  results.forEach((result, i) => { if (result.status === 'fulfilled') items.push(...result.value); else errors.push(FEEDS[i].source); });
  const seen = new Set();
  const unique = items.filter(item => { if (seen.has(item.url)) return false; seen.add(item.url); return true; });
  const freshnessCutoff = Date.now() - 72 * 60 * 60 * 1000;
  const selected = unique.map(item => ({ ...item, relevance: relevance(item, topic) })).filter(item => item.relevance > 0 && (!item.publishedAt || Date.parse(item.publishedAt) >= freshnessCutoff))
    .sort((a, b) => b.relevance - a.relevance || Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0)).slice(0, 8);
  const translatedItems = [];
  for (let i = 0; i < selected.length && translatedItems.filter(item => item.translated).length < 5; i += 3) {
    const batch = await Promise.all(selected.slice(i, i + 3).map(async item => {
      const titleFa = await translateFa(item.title);
      const summaryFa = item.description ? await translateFa(item.description) : '';
      return { source: item.source, title: item.title, titleFa, summary: item.description, summaryFa, url: item.url, publishedAt: item.publishedAt, translated: Boolean(titleFa && summaryFa) };
    }));
    translatedItems.push(...batch);
  }
  const displayItems = translatedItems.filter(item => item.translated).slice(0, 5);
  const response = json({ ok: displayItems.length > 0, topic, updatedAt: new Date().toISOString(), items: displayItems, errors, translation: 'Google Translate with MyMemory fallback (automatic)' });
  try { waitUntil(caches.default.put(cacheKey, response.clone())); } catch (_) {}
  return response;
}
