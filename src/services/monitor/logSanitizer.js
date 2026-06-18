const config = require('../../config');

function maskPhone(value) {
  const text = String(value);
  if (text.length <= 6) return `${text.slice(0, 2)}***`;
  return `${text.slice(0, 4)}***${text.slice(-3)}`;
}

function sanitizeString(value) {
  if (!value) return value;
  const text = String(value);
  if (text.includes('@lid') || text.includes('@c.us') || text.includes('@g.us') || text.includes('@s.whatsapp.net')) {
    return '[REDACTED_ID]';
  }
  if (/^\d+@\w+/.test(text)) {
    return '[REDACTED_ID]';
  }
  if (config.logMaskPhone && /^\d{8,15}$/.test(text)) {
    return maskPhone(text);
  }
  return value;
}

function sanitizeLogObject(input) {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') return sanitizeString(input);
  if (typeof input === 'number' || typeof input === 'boolean') return input;
  if (Array.isArray(input)) return input.map((item) => sanitizeLogObject(item));
  if (input instanceof Error) {
    return {
      message: sanitizeString(input.message),
      code: input.code
    };
  }
  const output = {};
  Object.entries(input).forEach(([key, value]) => {
    output[key] = sanitizeLogObject(value);
  });
  return output;
}

module.exports = {
  sanitizeLogObject
};
