export function getCmsAnalysisTitle(body, fallback = '') {
  const firstLine = String(body ?? '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return String(fallback ?? '').trim();
  const title = firstLine.replace(/^#{1,6}\s+/, '').replace(/\s+#+\s*$/, '').trim();
  return title || String(fallback ?? '').trim();
}
