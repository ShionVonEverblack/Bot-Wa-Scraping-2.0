function escapeCsv(value) {
  if (value === null || value === undefined) return '';
  const stringValue = Array.isArray(value) ? value.join('; ') : String(value);
  const escaped = stringValue.replace(/"/g, '""');
  if (/[",\n]/.test(escaped)) {
    return `"${escaped}"`;
  }
  return escaped;
}

function format({ items }) {
  const headers = Array.from(
    items.reduce((set, item) => {
      Object.keys(item || {}).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );

  const lines = [];
  lines.push(headers.join(','));
  for (const item of items) {
    const row = headers.map((key) => escapeCsv(item[key]));
    lines.push(row.join(','));
  }

  return {
    ext: 'csv',
    contentType: 'text/csv',
    isBinary: false,
    content: lines.join('\n')
  };
}

module.exports = {
  format
};
