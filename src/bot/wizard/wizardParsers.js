const { normalizeType, normalizeFormat, normalizeDelivery } = require('../../utils/validators');

function isSkip(input) {
  const text = String(input || '').trim().toLowerCase();
  return text === 'skip' || text === 'default';
}

function parseIntent(input, fallback = 'general') {
  if (isSkip(input)) return fallback;
  const text = String(input || '').trim().toLowerCase();
  if (text === '1') return 'images';
  if (text === '2') return 'papers';
  if (text === '3') return 'datasets';
  if (text === '4') return 'general';
  if (text === '5') return 'download';
  if (text.includes('download') || text.includes('pdf')) return 'download';
  return normalizeType(text);
}

function parseFormat(input, fallback = 'json') {
  if (isSkip(input)) return fallback;
  const text = String(input || '').trim().toLowerCase();
  if (text === '1') return 'json';
  if (text === '2') return 'csv';
  if (text === '3') return 'html';
  if (text === '4') return 'excel';
  if (text === '5') return 'sql';
  return normalizeFormat(text);
}

function parseDelivery(input, fallback = 'dm') {
  if (isSkip(input)) return fallback;
  const text = String(input || '').trim().toLowerCase();
  if (text === '1') return 'group';
  if (text === '2') return 'dm';
  return normalizeDelivery(text);
}

function parseProvider(input, fallback = 'auto') {
  if (isSkip(input)) return fallback;
  const text = String(input || '').trim().toLowerCase();
  return text || fallback;
}

function parseLimit(input, fallback) {
  if (isSkip(input)) return fallback;
  const parsed = Number.parseInt(input, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

module.exports = {
  isSkip,
  parseIntent,
  parseFormat,
  parseDelivery,
  parseProvider,
  parseLimit
};
