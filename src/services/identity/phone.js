const config = require('../../config');

const MIN_LEN = 8;
const MAX_LEN = 15;

function normalizePhone(input) {
  if (!input) return null;
  let value = String(input).trim();
  if (!value) return null;
  value = value.replace(/[^\d+]/g, '');
  if (value.startsWith('+')) value = value.slice(1);
  value = value.replace(/\D/g, '');
  if (!value) return null;

  const cc = config.phoneCountryCode || '62';
  if (value.startsWith('0')) {
    value = `${cc}${value.slice(1)}`;
  }

  if (config.phoneNormalizeStrict !== false) {
    if (value.length < MIN_LEN || value.length > MAX_LEN) return null;
  }
  return value;
}

function jidToPhone(jid) {
  if (!jid) return null;
  const value = String(jid);
  if (value.includes('@g.us')) return null;
  if (value.includes('@lid')) return null;
  const parts = value.split('@');
  if (!parts[0]) return null;
  const digits = parts[0].replace(/\D/g, '');
  if (!digits) return null;
  return normalizePhone(digits);
}

function displayPhone(phone) {
  if (!phone) return 'unknown';
  if (!config.logMaskPhone) return phone;
  if (phone.length <= 6) return `${phone.slice(0, 2)}***`;
  return `${phone.slice(0, 4)}***${phone.slice(-3)}`;
}

module.exports = {
  normalizePhone,
  jidToPhone,
  displayPhone
};
