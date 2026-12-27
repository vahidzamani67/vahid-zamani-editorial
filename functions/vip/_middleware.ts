export async function onRequest({ request, next }) {
  const response = await next();
  const url = new URL(request.url);
  if (url.pathname === '/vip/vendor/three-r160.min.js') {
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;

  let html = await response.text();
  const replacements = [
    ['<title>VIP | Vahid Zamani</title>', '<title>VIP | وحید زمانی</title>'],
    ['VIP / MARKET INTELLIGENCE', 'VIP / هوشمندی بازار'],
    ['01 / DIGITAL ASSETS', '۰۱ / دارایی‌های دیجیتال'],
    ['02 / PRECIOUS METALS', '۰۲ / فلزات گران‌بها'],
    ['03 / FOREIGN EXCHANGE', '۰۳ / بازار ارز'],
    ['04 / GLOBAL MARKETS', '۰۴ / بازارهای جهانی'],
    ['05 / QUANT SIGNALS', '۰۵ / تحلیل کمی'],
    ['06 / MARKET BRIEF', '۰۶ / خلاصه بازار'],
    ['LONG XAU', 'موقعیت خرید XAU'],
    ['سیستماتیک • قاعده‌محور • از ۲۰۲۱', 'بازارهای مالی • رویکرد قاعده‌محور • از ۱۳۹۷'],
    ['محاسبه از کندل‌های واقعی Binance', 'محاسبه از کندل‌های واقعی Coinbase'],
    ['تنها داورِ بااهمیت، منحنی سرمایه است. اعداد زیر دادهٔ نمونه و دموی همین قالب‌اند.', 'منحنی سرمایه مهم‌ترین معیار ارزیابی است. تمام اعداد، معاملات و ژورنال این بخش دادهٔ نمونه‌اند و عملکرد واقعی وحید زمانی را نشان نمی‌دهند.'],
    ['© ۲۰۲۶ وحید زمانی — دموی قالب با دادهٔ نمونه. توصیهٔ سرمایه‌گذاری نیست.', '© ۲۰۲۶ وحید زمانی — آمار عملکرد و ژورنال این صفحه نمونه‌اند؛ داده‌های زندهٔ بازار از منابع درج‌شده دریافت می‌شوند. توصیهٔ سرمایه‌گذاری نیست.'],
    ['صفحه مستقل HTML · صحنه WebGL با بارگذاری مشروط Three.js و fallback دوبعدی؛ داده‌های بازار از منابع درج‌شده دریافت می‌شوند.', 'صفحه مستقل HTML · Three.js (WebGL) و لایه‌های متحرک CSS/Canvas به‌صورت inline؛ داده‌های بازار از APIها و ویجت‌های ذکرشده دریافت می‌شوند.']
  ];
  for (const [before, after] of replacements) html = html.replaceAll(before, after);

  const translationBootstrap = `<script>
(() => {
  const nativeFetch = window.fetch.bind(window);
  const translations = new Map();
  const hasPersian = value => /[\u0600-\u06FF]/.test(String(value || ''));
  async function translateItem(item) {
    const original = String(item.originalTitle || item.title || '').trim();
    if (!original) return item;
    if (hasPersian(item.title) && !String(item.title).includes('ترجمهٔ فارسی این تیتر')) return item;
    if (translations.has(original)) return { ...item, title: translations.get(original) };
    try {
      const endpoint = new URL('https://translate.googleapis.com/translate_a/single');
      endpoint.searchParams.set('client', 'gtx');
      endpoint.searchParams.set('sl', 'auto');
      endpoint.searchParams.set('tl', 'fa');
      endpoint.searchParams.set('dt', 't');
      endpoint.searchParams.set('q', original);
      const translatedResponse = await nativeFetch(endpoint.toString(), { headers: { accept: 'application/json' } });
      if (translatedResponse.ok) {
        const payload = await translatedResponse.json();
        const translated = (payload?.[0] || []).map(part => part?.[0] || '').join('').trim();
        if (hasPersian(translated)) {
          translations.set(original, translated);
          return { ...item, title: translated };
        }
      }
    } catch (_) {}
    return { ...item, title: 'ترجمهٔ فارسی در دسترس نیست — عنوان اصلی: ' + original };
  }
  window.fetch = async (input, init) => {
    const response = await nativeFetch(input, init);
    const target = typeof input === 'string' ? input : (input && input.url) || '';
    if (!String(target).includes('/api/vip/news')) return response;
    try {
      const data = await response.clone().json();
      if (!Array.isArray(data.items)) return response;
      const translatedItems = [];
      for (let i = 0; i < data.items.length; i += 3) {
        const batch = await Promise.all(data.items.slice(i, i + 3).map(translateItem));
        translatedItems.push(...batch);
      }
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      headers.set('content-type', 'application/json; charset=utf-8');
      return new Response(JSON.stringify({ ...data, items: translatedItems, translation: 'fa-browser' }), { status: response.status, statusText: response.statusText, headers });
    } catch (_) { return response; }
  };
})();
</script>`;
  if (html.includes('</head>')) html = html.replace('</head>', translationBootstrap + '</head>');
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');
  headers.set('x-vip-content-revision', '20261225-fa');
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}
