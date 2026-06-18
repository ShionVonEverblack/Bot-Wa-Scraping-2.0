const DOI_REGEX = /10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i;

function detectDoi(text) {
  if (!text) return null;
  const match = String(text).match(DOI_REGEX);
  return match ? match[0] : null;
}

module.exports = {
  detectDoi
};
