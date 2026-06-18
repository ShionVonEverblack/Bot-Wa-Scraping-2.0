function format({ items }) {
  const lines = (items || []).map((item) => JSON.stringify(item));
  return {
    ext: 'jsonl',
    contentType: 'application/x-ndjson',
    isBinary: false,
    content: lines.join('\n')
  };
}

module.exports = {
  format
};
