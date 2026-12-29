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
