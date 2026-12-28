export function normalizeContentSlug(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
