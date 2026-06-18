function sanitize(value) {
  if (value === null || value === undefined) return 'NULL';
  const stringValue = Array.isArray(value) ? value.join(', ') : String(value);
  return `'${stringValue.replace(/'/g, "''")}'`;
}

function format({ items, type }) {
  const headers = Array.from(
    items.reduce((set, item) => {
      Object.keys(item || {}).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );

  const table = `results_${type || 'data'}`;
  const create = `CREATE TABLE ${table} (${headers.map((header) => `${header} TEXT`).join(', ')});`;

  const inserts = items.map((item) => {
    const values = headers.map((header) => sanitize(item[header]));
    return `INSERT INTO ${table} (${headers.join(', ')}) VALUES (${values.join(', ')});`;
  });

  return {
    ext: 'sql',
    contentType: 'text/plain',
    isBinary: false,
    content: [create, ...inserts].join('\n')
  };
}

module.exports = {
  format
};
