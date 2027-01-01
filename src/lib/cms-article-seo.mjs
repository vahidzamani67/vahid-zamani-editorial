import { getCmsAnalysisTitle } from './cms-analysis-title.mjs';

export function normalizeCmsArticleSlug(value) {
  return String(value ?? '').trim().toLowerCase().replace(/-+/g, '-').replace(/^-|-$/g, '');
}

const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export function isSubstantiveCmsArticle(article, lang = 'fa') {
  const body = String((lang === 'fa' ? article?.body_fa : article?.body_en) || '').trim();
  if (!body) return false;
  const substantiveLines = body.split(/\r?\n/).map((line) => line.trim()).filter((line) => {
    if (!line || /^#{1,6}\s/.test(line)) return false;
    if (/^[-*]\s*[^:]+:\s*$/.test(line)) return false;
    return true;
  });
  return substantiveLines.join(' ').replace(/\s+/g, ' ').trim().length >= 140;
}

export function getCmsArticleTitle(article, lang = 'fa') {
  const fa = lang === 'fa';
  const storedTitle = normalize(fa ? article?.title_fa : article?.title_en) || (fa ? 'یادداشت بازار' : 'Market research');
  const type = normalize(article?.content_type || article?.article_type || article?.type || article?.category).toLowerCase();
  if (!['analysis', 'independent_analysis', 'market_analysis', 'تحلیل', 'تحلیل مستقل'].includes(type)) return storedTitle;
  const body = fa ? article?.body_fa : article?.body_en;
  const authoredTitle = getCmsAnalysisTitle(body, storedTitle);
  if (!authoredTitle || authoredTitle === storedTitle) return storedTitle;
  const lastSegment = storedTitle.split(' | ').at(-1)?.trim() || '';
  const isDateSuffix = /^(?:\d{4}-\d{2}-\d{2}|[\p{N}]{1,2}\s+[\p{L}]+\s+[\p{N}]{3,4}|[\p{L}]+\s+[\p{N}]{1,2},?\s+[\p{N}]{4})$/u.test(lastSegment);
  return isDateSuffix ? `${authoredTitle} | ${lastSegment}` : authoredTitle;
}

export function buildCmsArticleSeo(article, lang = 'fa') {
  const fa = lang === 'fa';
  const sourceTitle = getCmsArticleTitle(article, lang);
  const sourceDescription = normalize(fa ? article?.excerpt_fa : article?.excerpt_en);
  const titleParts = sourceTitle.split(' | ');
  let title = sourceTitle;
  if (sourceTitle.length > 60 && titleParts.length > 1) {
    const dateSuffix = titleParts.pop();
    const prefix = titleParts.join(' | ');
    const maxPrefix = Math.max(12, 58 - dateSuffix.length - 4);
    title = prefix.slice(0, maxPrefix).trimEnd() + '… | ' + dateSuffix;
  } else if (sourceTitle.length > 58) {
    title = sourceTitle.slice(0, 57).trimEnd() + '…';
  }
  const suffix = fa
    ? ' این یادداشت ساختار بازار، سناریوهای مشروط و سطوح ابطال را بررسی می‌کند.'
    : ' This research reviews market structure, conditional scenarios and invalidation levels.';
  let description = sourceDescription;
  if (description.length < 120) description = (description + (description ? ' ' : '') + suffix).slice(0, 155);
  if (description.length < 120) description = (description + (fa ? ' داده‌ها در زمان انتشار ثبت شده‌اند.' : ' Data reflects the publication snapshot.')).slice(0, 155);
  if (description.length > 155) {
    description = description.slice(0, 155);
    const boundary = description.lastIndexOf(' ');
    if (boundary >= 120) description = description.slice(0, boundary);
  }
  return { title, description };
}
