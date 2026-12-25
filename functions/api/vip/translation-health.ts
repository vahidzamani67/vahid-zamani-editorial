const json = (data: unknown) => new Response(JSON.stringify(data), {
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export async function onRequestGet() {
  const title = 'Bitcoin taps $50K for first time in two weeks as Santa rally holds';
  const google = async (source: string) => {
    try {
      const endpoint = new URL('https://translate.googleapis.com/translate_a/single');
      endpoint.searchParams.set('client', 'gtx');
      endpoint.searchParams.set('sl', source);
      endpoint.searchParams.set('tl', 'fa');
      endpoint.searchParams.set('dt', 't');
      endpoint.searchParams.set('q', title);
      const response = await fetch(endpoint, {
        headers: {
          accept: 'application/json,text/plain,*/*',
          'user-agent': 'Mozilla/5.0 (compatible; VZMarket/1.0; +https://www.vzamani1988.ir)',
          referer: 'https://translate.google.com/'
        },
        signal: AbortSignal.timeout(15000)
      });
      const payload: any = await response.json();
      const translated = (payload?.[0] || []).map((part: any) => part?.[0] || '').join('').trim();
      return { status: response.status, ok: response.ok, translated, isPersian: /[\\u0600-\\u06FF]/.test(translated) };
    } catch (error) {
      return { error: String(error) };
    }
  };
  const mymemory = async () => {
    try {
      const endpoint = new URL('https://api.mymemory.translated.net/get');
      endpoint.searchParams.set('q', title);
      endpoint.searchParams.set('langpair', 'en|fa');
      const response = await fetch(endpoint, {
        headers: {
          accept: 'application/json',
          'user-agent': 'Mozilla/5.0 (compatible; VZMarket/1.0; +https://www.vzamani1988.ir)'
        },
        signal: AbortSignal.timeout(15000)
      });
      const payload: any = await response.json();
      const translated = String(payload?.responseData?.translatedText || '');
      return { status: response.status, ok: response.ok, responseStatus: payload?.responseStatus, translated, isPersian: /[\\u0600-\\u06FF]/.test(translated) };
    } catch (error) {
      return { error: String(error) };
    }
  };
  const [googleAuto, googleEn, memory] = await Promise.all([google('auto'), google('en'), mymemory()]);
  return json({ diagnostic: true, googleAuto, googleEn, memory });
}
