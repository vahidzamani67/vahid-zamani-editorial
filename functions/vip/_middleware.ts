export async function onRequest({ next }) {
  const response = await next();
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
    ['تک‌فایل HTML خودبسنده · Three.js (WebGL) و لایه‌های متحرک CSS/کانواس به‌صورت inline · بدون هیچ درخواست بیرونی', 'صفحه مستقل HTML · Three.js (WebGL) و لایه‌های متحرک CSS/Canvas به‌صورت inline؛ داده‌های بازار از APIها و ویجت‌های ذکرشده دریافت می‌شوند.']
  ];
  for (const [before, after] of replacements) html = html.replaceAll(before, after);

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');
  headers.set('x-vip-content-revision', '20261225-fa');
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}
