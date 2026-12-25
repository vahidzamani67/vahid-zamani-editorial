const FEEDS = [
  { source: 'CNBC Markets', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
  { source: 'MarketWatch', url: 'https://feeds.marketwatch.com/marketwatch/topstories/' },
  { source: 'The Block', url: 'https://www.theblock.co/rss.xml' },
  { source: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
  { source: 'Decrypt', url: 'https://decrypt.co/feed/rss' }
];
const decode = value => String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
async function translateTitle(title) {
  const hasPersian = value => /[\u0600-\u06FF]/.test(String(value || ''));
  const cache = caches.default;
  const cacheKey = new Request('https://www.vzamani1988.ir/__vip_cache/translation-fa/' + encodeURIComponent(title));
  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const data = await cached.json();
      if (hasPersian(data?.title)) return data.title;
    }
  } catch (_) {}
  const save = async translated => {
    try {
      const response = new Response(JSON.stringify({ title: translated }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' } });
      await cache.put(cacheKey, response);
    } catch (_) {}
  };
  for (const host of ['translate.google.com', 'translate.googleapis.com']) {
    for (const source of ['auto', 'en']) {
      try {
        const endpoint = new URL('https://' + host + '/translate_a/single');
        endpoint.searchParams.set('client', 'gtx');
        endpoint.searchParams.set('sl', source);
        endpoint.searchParams.set('tl', 'fa');
        endpoint.searchParams.set('dt', 't');
        endpoint.searchParams.set('q', title);
        const response = await fetch(endpoint, { headers: { accept: 'application/json,text/plain,*/*', 'user-agent': 'Mozilla/5.0 (compatible; VZMarket/1.0; +https://www.vzamani1988.ir)', referer: 'https://translate.google.com/' }, signal: AbortSignal.timeout(5000) });
        if (!response.ok) continue;
        const payload = await response.json();
        const translated = (payload?.[0] || []).map(part => part?.[0] || '').join('').trim();
        if (hasPersian(translated)) { await save(translated); return translated; }
      } catch (_) {}
    }
  }
  try {
    const endpoint = new URL('https://api.mymemory.translated.net/get');
    endpoint.searchParams.set('q', title.slice(0, 500));
    endpoint.searchParams.set('langpair', 'en|fa');
    const response = await fetch(endpoint, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; VZMarket/1.0; +https://www.vzamani1988.ir)' }, signal: AbortSignal.timeout(6000) });
    if (response.ok) {
      const payload = await response.json();
      const translated = String(payload?.responseData?.translatedText || '').trim();
      if (hasPersian(translated)) { await save(translated); return translated; }
    }
  } catch (_) {}
  return 'ترجمهٔ فارسی این تیتر موقتاً در دسترس نیست';
}
function tag(block, name) {
  const match = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'i'));
  return match ? decode(match[1]) : '';
}
async function fetchFeed(feed) {
  const res = await fetch(feed.url, { headers: { accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8' }, cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error(feed.source + ' HTTP ' + res.status);
  const xml = await res.text();
  const items = xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) || [];
  return items.slice(0, 10).map(block => {
    const url = tag(block, 'link');
    const title = tag(block, 'title');
    const published = Date.parse(tag(block, 'pubDate'));
    return { source: feed.source, title, url, publishedAt: Number.isFinite(published) ? new Date(published).toISOString() : null };
  }).filter(x => x.title && /^https?:\/\//i.test(x.url));
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=120' } });
export async function onRequestGet({ request, waitUntil }) {
  const cacheKey = new Request(new URL('/__vip_cache/news-fa-v2', request.url).toString());
  try { const cached = await caches.default.match(cacheKey); if (cached) return cached; } catch (_) {}
  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  const items = [], errors = [];
  results.forEach((result, i) => { if (result.status === 'fulfilled') items.push(...result.value); else errors.push(FEEDS[i].source); });
  const seen = new Set();
  const unique = items.filter(x => { if (seen.has(x.url)) return false; seen.add(x.url); return true; }).sort((a,b) => Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0)).slice(0, 12);
  const displayItems = await Promise.all(unique.slice(0, 7).map(async item => ({
    ...item,
    originalTitle: item.title,
    title: await translateTitle(item.title)
  })));
  const response = json({ ok: displayItems.length > 0, updatedAt: new Date().toISOString(), items: displayItems, errors, translation: 'fa' });
  try { waitUntil(caches.default.put(cacheKey, response.clone())); } catch (_) {}
  return response;
}
