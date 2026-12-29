const FEED_URL = 'https://showmytrades.com/api/public/calendar/v1';
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'public, max-age=60, s-maxage=900, stale-while-revalidate=1800'
  }
});

export async function onRequestGet({ request, waitUntil }) {
  const cacheKey = new Request(new URL('/__vip_cache/calendar-v1', request.url).toString());
  try {
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;
  } catch (_) {}

  try {
    const upstreamUrl = new URL(FEED_URL);
    upstreamUrl.searchParams.set('currency', 'USD,EUR,GBP,JPY,AUD,NZD,CAD,CHF,CNY');
    upstreamUrl.searchParams.set('impact', 'high,medium');
    upstreamUrl.searchParams.set('days', '7');
    const response = await fetch(upstreamUrl, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      cf: { cacheTtl: 900, cacheEverything: true }
    });
    if (!response.ok) throw new Error('Calendar provider HTTP ' + response.status);
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.events)) throw new Error('Invalid calendar response');

    const events = payload.events.filter((event) =>
      event && Number.isFinite(Number(event.ts)) && typeof event.title === 'string' &&
      typeof event.currency === 'string' && typeof event.impact === 'string'
    ).slice(0, 100);

    const result = json({
      ok: true,
      source: 'ShowMyTrades',
      updatedAt: payload.generated_at || payload.server_time_iso || new Date().toISOString(),
      serverTime: payload.server_time ?? null,
      events,
      attribution: payload.attribution || {
        required: false,
        text: 'Economic calendar by ShowMyTrades',
        url: 'https://showmytrades.com/tools/economic-calendar'
      }
    });
    try { waitUntil(caches.default.put(cacheKey, result.clone())); } catch (_) {}
    return result;
  } catch (_) {
    return json({
      ok: false,
      source: 'ShowMyTrades',
      updatedAt: new Date().toISOString(),
      events: [],
      error: 'Calendar data is temporarily unavailable.'
    }, 503);
  }
}
