const scrapeHandler = require('./handlers/scrape.handler');
const statusHandler = require('./handlers/status.handler');
const cancelHandler = require('./handlers/cancel.handler');
const historyHandler = require('./handlers/history.handler');
const menuHandler = require('./handlers/menu.handler');
const helpHandler = require('./handlers/help.handler');
const aiHandler = require('./handlers/ai.handler');
const analyzeImageHandler = require('./handlers/analyzeImage.handler');
const nextHandler = require('./handlers/next.handler');
const continueHandler = require('./handlers/continue.handler');
const watchHandler = require('./handlers/watch.handler');
const unwatchHandler = require('./handlers/unwatch.handler');
const watchesHandler = require('./handlers/watches.handler');
const settingsHandler = require('./handlers/settings.handler');
const langHandler = require('./handlers/lang.handler');
const howHandler = require('./handlers/how.handler');
const paperHandler = require('./handlers/paper.handler');
const resolveHandler = require('./handlers/resolve.handler');
const sendHandler = require('./handlers/send.handler');
const compressHandler = require('./handlers/compress.handler');
const healthHandler = require('./handlers/health.handler');

module.exports = {
  scrape: scrapeHandler,
  status: statusHandler,
  cancel: cancelHandler,
  history: historyHandler,
  menu: menuHandler,
  help: helpHandler,
  next: nextHandler,
  continue: continueHandler,
  watch: watchHandler,
  unwatch: unwatchHandler,
  watches: watchesHandler,
  settings: settingsHandler,
  lang: langHandler,
  how: howHandler,
  paper: paperHandler,
  resolve: resolveHandler,
  send: sendHandler,
  compress: compressHandler,
  health: healthHandler,
  ai: aiHandler,
  analyze: analyzeImageHandler,
  analisa: analyzeImageHandler
};
