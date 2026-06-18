function format({ items, meta }) {
  const headers = Array.from(
    items.reduce((set, item) => {
      Object.keys(item || {}).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );

  const rows = items
    .map((item) => {
      const cells = headers
        .map((key) => {
          const value = item[key] === undefined ? '' : Array.isArray(item[key]) ? item[key].join(', ') : String(item[key]);
          return `<td>${value}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('\n');

  const now = new Date().toISOString();
  const source = meta && meta.provider ? meta.provider : 'multiple';

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Results</title>
</head>
<body style="font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <h2>Scrape Results</h2>
  <p>Generated: ${now}</p>
  <p>Source: ${source}</p>
  <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse;">
    <thead>
      <tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;

  return {
    ext: 'html',
    contentType: 'text/html',
    isBinary: false,
    content: html
  };
}

module.exports = {
  format
};
