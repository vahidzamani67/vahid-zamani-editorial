const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export function buildMarketReportSeo(report, lang = 'fa') {
  const fa = lang === 'fa';
  const publishedAt = report.published_at || report.created_at;
  const date = new Date(publishedAt);
  const dateLabel = Number.isNaN(date.valueOf()) ? '' : new Intl.DateTimeFormat(fa ? 'fa-IR-u-ca-persian' : 'en-US', { day: 'numeric', month: fa ? 'long' : 'short', year: 'numeric', timeZone: 'Asia/Tehran' }).format(date);
  const sourceTitle = normalize(fa ? report.title_fa : report.title_en) || (fa ? 'گزارش تحلیل بازار' : 'Market analysis report');
  const asset = normalize(report.asset);
  const timeframe = normalize(report.timeframe);
  const localizedTimeframe = fa && /^4H$/i.test(timeframe) ? '۴ساعته' : timeframe;
  const conciseTitle = asset && timeframe
    ? (fa ? 'گزارش بازار ' + localizedTimeframe + ' ' + asset : timeframe + ' ' + asset + ' Market Report')
    : sourceTitle;
  const displayTitle = [conciseTitle, dateLabel].filter(Boolean).join(' | ');
  let title = displayTitle;
  if (title.length > 58 && dateLabel) {
    const maxSourceTitle = Math.max(12, 58 - dateLabel.length - 4);
    title = sourceTitle.slice(0, maxSourceTitle).trimEnd() + '… | ' + dateLabel;
  } else if (title.length > 58) {
    title = title.slice(0, 57).trimEnd() + '…';
  }
  const sourceDescription = normalize(fa ? report.summary_fa : report.summary_en);
  const suffix = fa ? ' این گزارش با تمرکز بر ساختار بازار و سناریوهای مشروط تهیه شده است.' : ' This report focuses on market structure, conditional scenarios and risk context.';
  let description = sourceDescription;
  if (description.length < 120) description += suffix;
  if (description.length < 120) description += fa ? ' داده‌ها در زمان انتشار ثبت شده‌اند.' : ' Data reflects the publication snapshot.';
  if (description.length > 155) { description = description.slice(0, 155); const boundary = description.lastIndexOf(' '); if (boundary >= 120) description = description.slice(0, boundary); }
  return { title, displayTitle, description };
}
