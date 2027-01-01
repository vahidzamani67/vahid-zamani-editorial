const ANALYSIS_TYPES = new Set([
  'analysis', 'independent_analysis', 'market_analysis',
  'تحلیل', 'تحلیل مستقل'
]);

function tehranDayKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type) => parts.find((entry) => entry.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function getTodayTehranAnalysisArticles(articles, lang = 'fa', now = new Date()) {
  const titleField = lang === 'fa' ? 'title_fa' : 'title_en';
  const today = tehranDayKey(now);
  if (!today || !Array.isArray(articles)) return [];
  return articles
    .filter((item) => {
      const type = String(item?.content_type || item?.article_type || item?.type || item?.category || '').trim().toLowerCase();
      return ANALYSIS_TYPES.has(type) && Boolean(String(item?.[titleField] || '').trim())
        && tehranDayKey(item?.published_at || item?.created_at) === today;
    })
    .sort((a, b) => new Date(b.published_at || b.created_at).valueOf() - new Date(a.published_at || a.created_at).valueOf());
}
