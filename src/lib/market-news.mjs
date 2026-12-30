export function chooseNewsDescription(...values) {
  const candidates = values
    .map((value) => String(value ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return candidates.reduce((longest, candidate) => candidate.length > longest.length ? candidate : longest, '');
}

export function normalizeNewsSummary(value, maxLength = 900) {
  const normalized = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const truncated = normalized.slice(0, maxLength);
  const boundary = truncated.lastIndexOf(' ');
  return (boundary >= Math.floor(maxLength * 0.75) ? truncated.slice(0, boundary) : truncated).trimEnd();
}
