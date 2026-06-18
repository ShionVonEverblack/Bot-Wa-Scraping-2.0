const config = require('../config');
const logger = require('../services/monitor/logger');
const readyGate = require('../services/monitor/readyGate');
const { createClient } = require('./client');
const { attachMessageHandler } = require('./messageHandler');

const RESTART_BACKOFF_MS = 4000;
const STARTUP_HINTS = [
  'Set PUPPETEER_HEADLESS=true for server/sandbox environments.',
  'Verify BRAVE_EXECUTABLE or PUPPETEER_EXECUTABLE points to a valid browser binary.',
  'Ensure the runtime user has permission to spawn browser processes.'
];

function isBrowserSpawnError(err) {
  if (!err) return false;
  const message = String(err.message || '').toLowerCase();
  return err.code === 'EPERM' || message.includes('spawn eperm') || message.includes('failed to launch the browser process');
}

function createClientManager() {
  let client = null;
  let restarting = false;
  let restartHistory = [];
  let useHeadlessFallback = false;

  function canRestart() {
    const now = Date.now();
    const windowMs = config.restartWindowMinutes * 60 * 1000;
    restartHistory = restartHistory.filter((ts) => now - ts < windowMs);
    return restartHistory.length < config.restartMaxCount;
  }

  function makeClient() {
    const next = createClient({
      onRestart: restart,
      forceHeadless: useHeadlessFallback ? true : undefined
    });
    attachMessageHandler(next);
    return next;
  }

  async function initializeClient(reason) {
    try {
      await client.initialize();
      return true;
    } catch (err) {
      const meta = {
        reason,
        error: err.message,
        code: err.code,
        configuredHeadless: config.puppeteerHeadless,
        fallbackHeadless: useHeadlessFallback
      };

      if (isBrowserSpawnError(err) && !config.puppeteerHeadless && !useHeadlessFallback) {
        useHeadlessFallback = true;
        logger.warn('CLIENT_INIT_RETRY_HEADLESS', { ...meta, hints: STARTUP_HINTS });
        try {
          if (client) await client.destroy();
        } catch (destroyErr) {
          logger.warn('CLIENT_DESTROY_FAILED', { error: destroyErr.message });
        }
        client = makeClient();
        try {
          await client.initialize();
          logger.info('CLIENT_INIT_RECOVERED', { reason: 'headless_fallback' });
          return true;
        } catch (retryErr) {
          logger.error('CLIENT_INIT_FAILED', {
            reason: `${reason}:headless_fallback`,
            error: retryErr.message,
            code: retryErr.code,
            hints: STARTUP_HINTS
          });
          return false;
        }
      }

      logger.error('CLIENT_INIT_FAILED', { ...meta, hints: STARTUP_HINTS });
      return false;
    }
  }

  async function restart(reason, meta) {
    if (restarting) return;
    if (!canRestart()) {
      logger.warn('RESTART_THROTTLED', { reason, meta, count: restartHistory.length });
      return;
    }
    restarting = true;
    restartHistory.push(Date.now());
    readyGate.setRestartHistory(restartHistory.slice());
    logger.warn('CLIENT_RESTARTING', { reason, meta });
    try {
      if (client) await client.destroy();
    } catch (err) {
      logger.warn('CLIENT_DESTROY_FAILED', { error: err.message });
    }
    try {
      await new Promise((resolve) => setTimeout(resolve, RESTART_BACKOFF_MS));
      client = makeClient();
      await initializeClient(`restart:${reason}`);
    } finally {
      restarting = false;
    }
  }

  function start() {
    client = makeClient();
    return initializeClient('initial_start');
  }

  return { start };
}

module.exports = {
  createClientManager
};
