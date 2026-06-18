function escapeValue(value) {
  if (value === null || value === undefined) return '';
  const stringValue = Array.isArray(value) ? value.join('; ') : String(value);
  return stringValue.replace(/\t/g, ' ').replace(/\n/g, ' ');
}

function format({ items }) {
  const headers = Array.from(
    items.reduce((set, item) => {
      Object.keys(item || {}).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );

  const lines = [];
  lines.push(headers.join('\t'));
  for (const item of items) {
    const row = headers.map((key) => escapeValue(item[key]));
    lines.push(row.join('\t'));
  }

  return {
    ext: 'tsv',
    contentType: 'text/tab-separated-values',
    isBinary: false,
    content: lines.join('\n')
  };
}

module.exports = {
  format
};
