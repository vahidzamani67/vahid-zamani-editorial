const CRYPTO = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', krakenPair: 'XBTUSD', krakenKey: 'XXBTZUSD' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', krakenPair: 'ETHUSD', krakenKey: 'XETHZUSD' },
  { id: 'solana', symbol: 'SOL', name: 'Solana', krakenPair: 'SOLUSD', krakenKey: 'SOLUSD' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', krakenPair: 'BNBUSD', krakenKey: 'BNBUSD' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', krakenPair: 'XRPUSD', krakenKey: 'XXRPZUSD' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', krakenPair: 'ADAUSD', krakenKey: 'ADAUSD' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', krakenPair: 'XDGUSD', krakenKey: 'XDGUSD' },
  { id: 'tron', symbol: 'TRX', name: 'TRON', krakenPair: 'TRXUSD', krakenKey: 'TRXUSD' },
  { id: 'chainlink', symbol: 'LINK', name: 'Chainlink', krakenPair: 'LINKUSD', krakenKey: 'LINKUSD' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', krakenPair: 'AVAXUSD', krakenKey: 'AVAXUSD' }
];
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=15, s-maxage=20, stale-while-revalidate=60' }
});
async function getJson(url, ttl = 20) {
  const res = await fetch(url, { headers: { accept: 'application/json' }, cf: { cacheTtl: ttl, cacheEverything: true }, signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' from ' + new URL(url).hostname);
  return res.json();
}
function ema(values, period) {
  if (!values.length) return 0;
  const k = 2 / (period + 1);
  let value = values[0];
  for (let i = 1; i < values.length; i++) value = values[i] * k + value * (1 - k);
  return value;
}
function indicators(rows, symbol, timeframe) {
  const closes = rows.map(x => Number(x[4])).filter(Number.isFinite);
  const highs = rows.map(x => Number(x[2]));
  const lows = rows.map(x => Number(x[3]));
  if (closes.length < 55) return null;
  let gains = 0, losses = 0;
  for (let i = closes.length - 14; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  const avgGain = gains / 14, avgLoss = losses / 14;
  const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  const e20 = ema(closes.slice(-80), 20), e50 = ema(closes.slice(-100), 50);
  const ema12 = [], ema26 = [];
  let a = closes[0], b = closes[0];
  for (const v of closes) { a = v * (2/13) + a * (11/13); b = v * (2/27) + b * (25/27); ema12.push(a); ema26.push(b); }
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const macd = macdLine[macdLine.length - 1] - ema(macdLine.slice(-30), 9);
  let tr = 0;
  for (let i = closes.length - 14; i < closes.length; i++) tr += Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
  const atr = tr / 14;
  const last = closes[closes.length - 1];
  const score = (last > e20 ? 1 : -1) + (e20 > e50 ? 1 : -1) + (macd > 0 ? 1 : -1) + (rsi >= 55 && rsi <= 72 ? 1 : rsi <= 45 ? -1 : 0);
  return { symbol, timeframe, price: last, rsi, ema20: e20, ema50: e50, macd, atr, score, bias: score >= 2 ? 'bullish' : score <= -2 ? 'bearish' : 'neutral' };
}


async function loadCrypto() {
  try {
    const payload = await getJson('https://api.coinlore.net/api/v2/tickers/?start=0&limit=10', 90);
    const rows = Array.isArray(payload.data) ? payload.data : [];
    const items = rows.filter(row => Number(row.rank) > 0 && Number(row.price_usd) > 0 && Number(row.market_cap_usd) > 0).map(row => ({
      id: String(row.id), symbol: String(row.symbol || '').toUpperCase(), name: row.name,
      rank: Number(row.rank), price: Number(row.price_usd),
      change1h: row.percent_change_1h == null ? null : Number(row.percent_change_1h),
      change24h: row.percent_change_24h == null ? null : Number(row.percent_change_24h),
      change7d: row.percent_change_7d == null ? null : Number(row.percent_change_7d),
      volume24h: row.volume_24h_usd == null ? null : Number(row.volume_24h_usd),
      marketCap: Number(row.market_cap_usd), high24h: null, low24h: null,
      updatedAt: payload.meta?.synced_at || null
    }));
    if (items.length < 8) throw new Error('CoinLore returned fewer than 8 ranked assets');
    return { source: 'CoinLore · market-cap ranked', updatedAt: payload.meta?.synced_at || null, items };
  } catch (_) {
    const pairs = CRYPTO.map(x => x.krakenPair).join(',');
    const data = await getJson('https://api.kraken.com/0/public/Ticker?pair=' + pairs, 20);
    if (data.error && data.error.length) throw new Error(data.error.join(', '));
    const items = CRYPTO.map(item => {
      const row = data.result[item.krakenKey];
      if (!row) return null;
      const last = Number(row.c[0]), open = Number(row.o);
      return { id: item.id, symbol: item.symbol, name: item.name, rank: null, price: last,
        change1h: null, change24h: open > 0 ? (last / open - 1) * 100 : null, change7d: null,
        volume24h: Number(row.v[1]) * last, marketCap: null,
        high24h: Number(row.h[1]), low24h: Number(row.l[1]), updatedAt: new Date().toISOString() };
    }).filter(Boolean);
    if (items.length < 5) throw new Error('Kraken fallback returned insufficient assets');
    return { source: 'Kraken Spot · fallback list (not market-cap ranked)', updatedAt: new Date().toISOString(), items };
  }
}
async function loadMetal(symbol, name) {
  const row = await getJson('https://api.gold-api.com/price/' + symbol, 30);
  return { symbol, name, price: Number(row.price), change24h: null, updatedAt: row.updatedAt ?? null };
}
async function loadFx() {
  const rows = await getJson('https://api.frankfurter.dev/v2/rates?base=USD&quotes=EUR,GBP,JPY,CHF,CAD,AUD,CNY', 1800);
  return rows.map(x => ({ pair: 'USD/' + x.quote, rate: Number(x.rate), date: x.date }));
}

function aggregateFourHour(rows) {
  const buckets = new Map();
  for (const row of rows) {
    const key = Math.floor(Number(row[0]) / 14400) * 14400;
    const existing = buckets.get(key);
    if (!existing) buckets.set(key, [key, row[1], row[2], row[3], row[4], row[5]]);
    else {
      existing[2] = Math.max(existing[2], row[2]);
      existing[3] = Math.min(existing[3], row[3]);
      existing[4] = row[4];
      existing[5] += row[5];
    }
  }
  return Array.from(buckets.values()).sort((a,b) => a[0] - b[0]);
}
async function loadSignals() {
  const jobs = [];
  for (const symbol of ['BTC', 'ETH', 'SOL']) {
    const product = symbol + '-USD';
    const url = 'https://api.exchange.coinbase.com/products/' + product + '/candles?granularity=3600';
    jobs.push(getJson(url, 30).then(candles => {
      const rows = candles.map(x => [Number(x[0]), Number(x[3]), Number(x[2]), Number(x[1]), Number(x[4]), Number(x[5])]).reverse();
      return [indicators(rows, symbol, '1h'), indicators(aggregateFourHour(rows), symbol, '4h')].filter(Boolean);
    }).catch(() => []));
  }
  return (await Promise.all(jobs)).flat();
}
export async function onRequestGet({ request, waitUntil }) {
  const cacheKey = new Request(new URL('/__vip_cache/market-v2', request.url).toString());
  try { const cached = await caches.default.match(cacheKey); if (cached) return cached; } catch (_) {}
  const results = await Promise.allSettled([loadCrypto(), loadMetal('XAU', 'Gold'), loadMetal('XAG', 'Silver'), loadFx(), loadSignals()]);
  const errors = [];
  const crypto = results[0].status === 'fulfilled' ? results[0].value.items : (errors.push('crypto'), []);
  const cryptoSource = results[0].status === 'fulfilled' ? results[0].value.source : 'unavailable';
  const metals = [];
  for (let i = 1; i <= 2; i++) {
    if (results[i].status === 'fulfilled') metals.push(results[i].value);
    else errors.push(i === 1 ? 'gold' : 'silver');
  }
  const fx = results[3].status === 'fulfilled' ? results[3].value : (errors.push('fx'), []);
  const signals = results[4].status === 'fulfilled' ? results[4].value : (errors.push('signals'), []);
  const cryptoUpdatedAt = results[0].status === 'fulfilled' ? results[0].value.updatedAt : null;
  const payload = { ok: crypto.length > 0 || metals.length > 0 || fx.length > 0, updatedAt: new Date().toISOString(), cryptoUpdatedAt, crypto, cryptoSource, metals, fx, fxDate: fx.length ? fx[0].date : null, fxSource: 'Frankfurter / central-bank reference rates', indicesSource: 'TradingView widget', signals, errors };
  const response = json(payload);
  try { waitUntil(caches.default.put(cacheKey, response.clone())); } catch (_) {}
  return response;
}
