const ExcelJS = require('exceljs');

async function format({ items }) {
  const headers = Array.from(
    items.reduce((set, item) => {
      Object.keys(item || {}).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Results');

  sheet.columns = headers.map((header) => ({
    header,
    key: header,
    width: Math.min(50, Math.max(header.length + 2, 12))
  }));

  items.forEach((item) => {
    const row = {};
    headers.forEach((header) => {
      const value = item[header];
      row[header] = Array.isArray(value) ? value.join(', ') : value;
    });
    sheet.addRow(row);
  });

  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      if (cell.value) {
        const length = String(cell.value).length + 2;
        if (cell.col && length > sheet.getColumn(cell.col).width) {
          sheet.getColumn(cell.col).width = Math.min(60, length);
        }
      }
    });
  });

  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();

  return {
    ext: 'xlsx',
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    isBinary: true,
    content: buffer
  };
}

module.exports = {
  format
};
