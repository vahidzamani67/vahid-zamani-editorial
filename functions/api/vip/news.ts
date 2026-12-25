const FEEDS = [
  { source: 'CNBC Markets', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
  { source: 'MarketWatch', url: 'https://feeds.marketwatch.com/marketwatch/topstories/' },
  { source: 'The Block', url: 'https://www.theblock.co/rss.xml' },
  { source: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
  { source: 'Decrypt', url: 'https://decrypt.co/feed/rss' }
];
const decode = value => String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
async function translateTitle(title, requestUrl, waitUntil) {
  const hasPersian = value => /[\\u0600-\\u06FF]/.test(String(value || ''));
  if (hasPersian(title)) return title;

  const cacheKey = new Request(new URL('/__vip_cache/title-fa-v1?text=' + encodeURIComponent(title), requestUrl).toString());
  try {
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      const value = await cached.json();
      if (hasPersian(value?.title)) return value.title;
    }
  } catch (_) {}

  let translated = '';
  try {
    const endpoint = new URL('https://translate.googleapis.com/translate_a/single');
    endpoint.searchParams.set('client', 'gtx');
    endpoint.searchParams.set('sl', 'en');
    endpoint.searchParams.set('tl', 'fa');
    endpoint.searchParams.set('dt', 't');
    endpoint.searchParams.set('q', title);
    const response = await fetch(endpoint, {
      headers: {
        accept: 'application/json,text/plain,*/*',
        'user-agent': 'Mozilla/5.0 (compatible; VZMarket/1.0; +https://www.vzamani1988.ir)',
        referer: 'https://translate.google.com/'
      },
      signal: AbortSignal.timeout(7000)
    });
    if (response.ok) {
      const payload = await response.json();
      translated = (payload?.[0] || []).map(part => part?.[0] || '').join('').trim();
    }
  } catch (_) {}

  if (!hasPersian(translated)) {
    try {
      const endpoint = new URL('https://api.mymemory.translated.net/get');
      endpoint.searchParams.set('q', title);
      endpoint.searchParams.set('langpair', 'en|fa');
      const response = await fetch(endpoint, {
        headers: {
          accept: 'application/json',
          'user-agent': 'Mozilla/5.0 (compatible; VZMarket/1.0; +https://www.vzamani1988.ir)'
        },
        signal: AbortSignal.timeout(7000)
      });
      if (response.ok) {
        const payload = await response.json();
        const candidate = decode(payload?.responseData?.translatedText || '');
        if (Number(payload?.responseStatus) === 200 && hasPersian(candidate)) translated = candidate;
      }
    } catch (_) {}
  }

  if (hasPersian(translated)) {
    const cachedResponse = new Response(JSON.stringify({ title: translated }), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=86400, s-maxage=86400'
      }
    });
    try { waitUntil(caches.default.put(cacheKey, cachedResponse.clone())); } catch (_) {}
    return translated;
  }
  return title;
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
  const cacheKey = new Request(new URL('/__vip_cache/news-fa-v3', request.url).toString());
  try { const cached = await caches.default.match(cacheKey); if (cached) return cached; } catch (_) {}
  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  const items = [], errors = [];
  results.forEach((result, i) => { if (result.status === 'fulfilled') items.push(...result.value); else errors.push(FEEDS[i].source); });
  const seen = new Set();
  const unique = items.filter(x => { if (seen.has(x.url)) return false; seen.add(x.url); return true; }).sort((a,b) => Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0)).slice(0, 12);
  const displayItems = await Promise.all(unique.slice(0, 7).map(async item => ({ ...item, originalTitle: item.title, title: await translateTitle(item.title, request.url, waitUntil) })));
  const response = json({ ok: displayItems.length > 0, updatedAt: new Date().toISOString(), items: displayItems, errors, translation: 'fa' });
  try { waitUntil(caches.default.put(cacheKey, response.clone())); } catch (_) {}
  return response;
}
