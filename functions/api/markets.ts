interface Instrument {
  id: string;
  symbol: string;
  name: string;
  assetClass: 'crypto' | 'forex' | 'commodity' | 'index';
}

const instruments: Instrument[] = [
  { id: 'bitcoin', symbol: 'BTC-USD', name: 'Bitcoin', assetClass: 'crypto' },
  { id: 'ethereum', symbol: 'ETH-USD', name: 'Ethereum', assetClass: 'crypto' },
  { id: 'bnb', symbol: 'BNB-USD', name: 'BNB', assetClass: 'crypto' },
  { id: 'eurusd', symbol: 'EURUSD=X', name: 'EUR/USD', assetClass: 'forex' },
  { id: 'gold-futures', symbol: 'GC=F', name: 'Gold Futures', assetClass: 'commodity' },
  { id: 'sp500', symbol: '^GSPC', name: 'S&P 500', assetClass: 'index' },
  { id: 'nasdaq', symbol: '^IXIC', name: 'NASDAQ Composite', assetClass: 'index' }
];

type MarketStatus = 'delayed' | 'stale' | 'unavailable';

function unavailable(instrument: Instrument) {
  return {
    id: instrument.id,
    symbol: instrument.symbol,
    name: instrument.name,
    assetClass: instrument.assetClass,
    price: null,
    quoteCurrency: null,
    changeAbsolute: null,
    changePercent: null,
    timestamp: null,
    provider: 'Yahoo Finance',
    status: 'unavailable' as MarketStatus,
    sourceUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(instrument.symbol)}`
  };
}

async function fetchInstrument(instrument: Instrument) {
  const endpoint = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(instrument.symbol)}?range=1d&interval=1d`;
  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; VZMarketObservatory/1.0)'
      }
    });
    if (!response.ok) return unavailable(instrument);
    const payload = await response.json() as {
      chart?: {
        result?: Array<{ meta?: Record<string, unknown> }>;
        error?: unknown;
      };
    };
    const meta = payload.chart?.result?.[0]?.meta;
    const price = meta?.regularMarketPrice;
    const previous = meta?.chartPreviousClose ?? meta?.previousClose;
    const epoch = meta?.regularMarketTime;
    if (typeof price !== 'number' || !Number.isFinite(price) || typeof epoch !== 'number' || !Number.isFinite(epoch)) {
      return unavailable(instrument);
    }
    const previousClose = typeof previous === 'number' && Number.isFinite(previous) ? previous : null;
    const timestamp = new Date(epoch * 1000).toISOString();
    const age = Date.now() - epoch * 1000;
    const status: MarketStatus = age > 24 * 60 * 60 * 1000 ? 'stale' : 'delayed';
    return {
      id: instrument.id,
      symbol: instrument.symbol,
      name: instrument.name,
      assetClass: instrument.assetClass,
      price,
      quoteCurrency: typeof meta?.currency === 'string' ? meta.currency : null,
      changeAbsolute: previousClose === null ? null : price - previousClose,
      changePercent: previousClose === null || previousClose === 0 ? null : ((price - previousClose) / previousClose) * 100,
      timestamp,
      provider: 'Yahoo Finance',
      status,
      sourceUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(instrument.symbol)}`
    };
  } catch {
    return unavailable(instrument);
  }
}

export async function onRequestGet({ request }: { request: Request }) {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }
  const data = await Promise.all(instruments.map(fetchInstrument));
  return new Response(JSON.stringify({ provider: 'Yahoo Finance', fetchedAt: new Date().toISOString(), data }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=15, s-maxage=60, stale-while-revalidate=120',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
