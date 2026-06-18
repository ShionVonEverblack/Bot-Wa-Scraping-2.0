const fs = require('fs').promises;
const path = require('path');
const cron = require('node-cron');
const config = require('../../config');
const logger = require('./logger');
let scheduled = false;

function parseCronTime(time) {
  const parts = String(time || '').split(':');
  if (parts.length !== 2) return '0 3 * * *';
  const hour = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return '0 3 * * *';
  return `${minute} ${hour} * * *`;
}

async function cleanupOutputs() {
  if (!config.outputCleanupDays || config.outputCleanupDays <= 0) return;
  const now = Date.now();
  const thresholdMs = config.outputCleanupDays * 24 * 60 * 60 * 1000;
  try {
    const entries = await fs.readdir(config.outputsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(config.outputsDir, entry.name);
      const stat = await fs.stat(fullPath);
      if (now - stat.mtimeMs > thresholdMs) {
        await fs.rm(fullPath, { recursive: true, force: true });
        logger.info('outputs_cleanup_removed', { path: fullPath });
      }
    }
  } catch (err) {
    logger.warn('outputs_cleanup_failed', { error: err.message });
  }
}

function scheduleCleanup() {
  if (scheduled) return;
  scheduled = true;
  const cronExp = parseCronTime(config.outputCleanupTime);
  cron.schedule(cronExp, cleanupOutputs);
}

module.exports = {
  cleanupOutputs,
  scheduleCleanup
};
