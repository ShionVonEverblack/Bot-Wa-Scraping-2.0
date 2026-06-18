const fs = require('fs');
const path = require('path');
const config = require('../../config');
const { sanitizeLogObject } = require('./logSanitizer');
const fsp = fs.promises;

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};
const MAX_PENDING_FILE_LINES = 5000;
const fileQueue = [];
let isFlushing = false;
let droppedLines = 0;

function shouldLog(level) {
  const current = levels[config.logLevel] ?? 2;
  return levels[level] <= current;
}

function buildErrorPayload(err) {
  if (!err) return null;
  const payload = {
    message: err.message || String(err),
    code: err.code
  };
  if (config.logLevel === 'debug' && err.stack) {
    payload.stack = err.stack;
  }
  return payload;
}

function normalizeMeta(meta) {
  if (!meta) return {};
  if (meta instanceof Error) {
    return { error: buildErrorPayload(meta) };
  }
  if (typeof meta === 'string') {
    return { msg: meta };
  }
  if (meta.error instanceof Error) {
    return { ...meta, error: buildErrorPayload(meta.error) };
  }
  return meta;
}

function enqueueFileLine(line) {
  if (fileQueue.length >= MAX_PENDING_FILE_LINES) {
    fileQueue.shift();
    droppedLines += 1;
  }
  fileQueue.push(line);
  if (!isFlushing) {
    isFlushing = true;
    setImmediate(flushFileQueue);
  }
}

async function flushFileQueue() {
  const filePath = path.resolve(config.baseDir, config.logFile);
  while (fileQueue.length) {
    const chunk = fileQueue.splice(0, fileQueue.length);
    if (droppedLines > 0) {
      const overflowNotice = JSON.stringify({
        ts: new Date().toISOString(),
        level: 'warn',
        event: 'log_queue_overflow',
        droppedLines
      });
      droppedLines = 0;
      chunk.unshift(overflowNotice);
    }
    try {
      await fsp.mkdir(path.dirname(filePath), { recursive: true });
      await fsp.appendFile(filePath, chunk.join('\n') + '\n', 'utf8');
    } catch (err) {
      console.warn(
        JSON.stringify({
          ts: new Date().toISOString(),
          level: 'warn',
          event: 'log_file_write_failed',
          error: err.message
        })
      );
    }
  }
  isFlushing = false;
  if (fileQueue.length) {
    isFlushing = true;
    setImmediate(flushFileQueue);
  }
}

function writeLog(level, event, meta) {
  if (!shouldLog(level)) return;
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    ...normalizeMeta(meta)
  };
  const safePayload = sanitizeLogObject(payload);
  const line = JSON.stringify(safePayload);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);

  if (config.logFile) {
    enqueueFileLine(line);
  }
}

module.exports = {
  error: (event, meta) => writeLog('error', event, meta),
  warn: (event, meta) => writeLog('warn', event, meta),
  info: (event, meta) => writeLog('info', event, meta),
  debug: (event, meta) => writeLog('debug', event, meta)
};
