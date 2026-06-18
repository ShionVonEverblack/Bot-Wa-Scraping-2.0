const jsonFormatter = require('./json.formatter');
const csvFormatter = require('./csv.formatter');
const htmlFormatter = require('./html.formatter');
const excelFormatter = require('./excel.formatter');
const sqlFormatter = require('./sql.formatter');
const tsvFormatter = require('./tsv.formatter');
const jsonlFormatter = require('./jsonl.formatter');
const txtFormatter = require('./txt.formatter');

function getFormatter(format) {
  switch (format) {
    case 'csv':
      return csvFormatter;
    case 'html':
      return htmlFormatter;
    case 'excel':
      return excelFormatter;
    case 'sql':
      return sqlFormatter;
    case 'tsv':
      return tsvFormatter;
    case 'jsonl':
      return jsonlFormatter;
    case 'txt':
      return txtFormatter;
    case 'json':
    default:
      return jsonFormatter;
  }
}

module.exports = {
  getFormatter
};
