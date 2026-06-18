const { normalizeType, normalizeFormat, normalizeDelivery, parseLimit } = require('../../utils/validators');

function parseIntent(input) {
  const text = String(input || '').trim().toLowerCase();
  if (text === '1') return 'images';
  if (text === '2') return 'papers';
  if (text === '3') return 'datasets';
  if (text === '4') return 'general';
  return normalizeType(text);
}

function parseFormatInput(input) {
  const text = String(input || '').trim().toLowerCase();
  if (text === '1') return 'json';
  if (text === '2') return 'csv';
  if (text === '3') return 'html';
  if (text === '4') return 'excel';
  if (text === '5') return 'sql';
  return normalizeFormat(text);
}

function parseDeliveryInput(input) {
  const text = String(input || '').trim().toLowerCase();
  if (text === '1') return 'group';
  if (text === '2') return 'dm';
  return normalizeDelivery(text);
}

function parseLimitInput(input, max) {
  return parseLimit(input, max);
}

module.exports = {
  parseIntent,
  parseFormatInput,
  parseDeliveryInput,
  parseLimitInput
};
