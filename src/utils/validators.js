const TYPES = ['images', 'papers', 'datasets', 'general'];
const FORMATS = ['json', 'csv', 'tsv', 'jsonl', 'html', 'excel', 'sql', 'txt'];
const DELIVERY = ['group', 'dm'];
const DEDUPES = ['off', 'exact', 'smart'];
const SORTS = ['relevance', 'recency', 'citations'];

function normalizeType(value) {
  if (!value) return null;
  const cleaned = String(value).toLowerCase();
  if (['image', 'img', 'images'].includes(cleaned)) return 'images';
  if (['paper', 'papers', 'journal'].includes(cleaned)) return 'papers';
  if (['dataset', 'datasets', 'data'].includes(cleaned)) return 'datasets';
  if (['general', 'web', 'search'].includes(cleaned)) return 'general';
  return null;
}

function normalizeFormat(value) {
  if (!value) return null;
  const cleaned = String(value).toLowerCase();
  if (['xlsx', 'excel'].includes(cleaned)) return 'excel';
  if (FORMATS.includes(cleaned)) return cleaned;
  return null;
}

function normalizeDelivery(value) {
  if (!value) return null;
  const cleaned = String(value).toLowerCase();
  if (['dm', 'private'].includes(cleaned)) return 'dm';
  if (['group', 'chat'].includes(cleaned)) return 'group';
  if (DELIVERY.includes(cleaned)) return cleaned;
  return null;
}

function normalizeDedupe(value) {
  if (!value) return null;
  const cleaned = String(value).toLowerCase();
  if (DEDUPES.includes(cleaned)) return cleaned;
  return null;
}

function normalizeSort(value) {
  if (!value) return null;
  const cleaned = String(value).toLowerCase();
  if (SORTS.includes(cleaned)) return cleaned;
  return null;
}

function parseLimit(value, max) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return null;
  if (parsed < 1 || parsed > max) return null;
  return parsed;
}

module.exports = {
  TYPES,
  FORMATS,
  DELIVERY,
  DEDUPES,
  SORTS,
  normalizeType,
  normalizeFormat,
  normalizeDelivery,
  normalizeDedupe,
  normalizeSort,
  parseLimit
};
