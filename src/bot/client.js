const fs = require('fs');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const config = require('../config');
const logger = require('../services/monitor/logger');
const readyGate = require('../services/monitor/readyGate');
const jobManager = require('../jobs/jobManager');
const { scheduleDailyReport } = require('../services/monitor/dailyReport');
const { startWatchScheduler } = require('../services/watch/watchScheduler');
const { scheduleCleanup, cleanupOutputs } = require('../services/monitor/cleanup');

function resolveBravePath() {
  const envPath = config.braveExecutable;
  if (envPath && fs.existsSync(envPath)) return envPath;
  const candidates = [
    'C:\\\\Program Files\\\\BraveSoftware\\\\Brave-Browser\\\\Application\\\\brave.exe',
    'C:\\\\Program Files (x86)\\\\BraveSoftware\\\\Brave-Browser\\\\Application\\\\brave.exe'
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || undefined;
}

function createClient({ onRestart, forceHeadless } = {}) {
  const bravePath = resolveBravePath();
  const headlessMode = typeof forceHeadless === 'boolean' ? forceHeadless : config.puppeteerHeadless;
  logger.info('Puppeteer browser', { executablePath: bravePath || 'default', headless: headlessMode });
  let isReady = false;
  let readyTimer = null;
  let snapshotTimer = null;
  let fallbackTimer = null;
  const webVersionCacheType = ['local', 'remote', 'none'].includes(config.webVersionCache)
    ? config.webVersionCache
    : 'none';
  const webVersionCache = { type: webVersionCacheType };
  if (webVersionCacheType === 'remote' && config.webVersionRemotePath) {
    webVersionCache.remotePath = config.webVersionRemotePath;
  }
  const client = new Client({
    authStrategy: new LocalAuth({ clientId: config.sessionName, dataPath: config.authDir }),
    webVersion: config.webVersion || undefined,
    webVersionCache,
    authTimeoutMs: config.authTimeoutMs,
    takeoverOnConflict: config.takeOverOnConflict,
    takeoverTimeoutMs: config.takeOverTimeoutMs,
    puppeteer: {
      headless: headlessMode,
      executablePath: bravePath,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-features=site-per-process'
      ]
    }
  });

  client.on('qr', (qr) => {
    readyGate.markEvent('QR_RECEIVED');
    logger.info('QR_RECEIVED');
    qrcode.generate(qr, { small: true });
  });

  client.on('loading_screen', (percent, message) => {
    readyGate.markEvent('LOADING_SCREEN', { percent, message });
    logger.info('LOADING_SCREEN', { percent, message });
  });

  client.on('change_state', (state) => {
    readyGate.markEvent('CHANGE_STATE', { state });
    logger.info('CHANGE_STATE', { state });
  });

  client.on('authenticated', () => {
    readyGate.markEvent('AUTHENTICATED');
    logger.info('AUTHENTICATED');
    if (fallbackTimer) clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(async () => {
      if (readyGate.isReady()) return;
      try {
        const state = await client.getState();
        if (state === 'CONNECTED') {
          const botUser = client.info && client.info.wid ? client.info.wid.user : null;
          if (botUser) {
            try {
              await client.getNumberId(botUser);
              readyGate.setReady(true, 'fallback_connected');
              logger.warn('READY_FALLBACK_CONNECTED');
              return;
            } catch (err) {
              logger.warn('READY_FALLBACK_NUMBER_FAILED', { error: err.message });
            }
          }
          readyGate.setReady(true, 'fallback_connected_state');
          logger.warn('READY_FALLBACK_CONNECTED_STATE');
        }
      } catch (err) {
        logger.warn('READY_FALLBACK_FAILED', { error: err.message });
      }
    }, config.readyFallbackMs);
    const scheduleReadyCheck = () => {
      if (readyTimer) clearTimeout(readyTimer);
      readyTimer = setTimeout(async () => {
        if (isReady) return;
        let state = 'unknown';
        try {
          state = await client.getState();
        } catch (err) {
          state = 'getState_failed';
        }
        if (state === 'CONNECTED') {
          logger.warn('WhatsApp not ready yet, still CONNECTED. Waiting...', { state });
          if (!snapshotTimer) {
            snapshotTimer = setInterval(async () => {
              if (readyGate.isReady()) return;
              let snapState = 'unknown';
              try {
                snapState = await client.getState();
              } catch (err) {
                snapState = 'getState_failed';
              }
              const mem = process.memoryUsage();
              logger.info('READY_SNAPSHOT', {
                state: snapState,
                uptimeSec: Math.floor(process.uptime()),
                mem,
                readyGate: readyGate.snapshot()
              });
            }, 60000);
          }
          scheduleReadyCheck();
          return;
        }
        logger.warn('WhatsApp not ready after timeout, restarting client', { state });
        if (onRestart) {
          onRestart('READY_TIMEOUT', { state });
        } else {
          try {
            await client.destroy();
          } catch (err) {
            logger.warn('Client destroy failed', { error: err.message });
          }
          client.initialize().catch((err) => {
            logger.error('CLIENT_REINIT_FAILED', { error: err.message, code: err.code });
          });
        }
      }, config.readyTimeoutMs);
    };
    scheduleReadyCheck();
  });

  client.on('auth_failure', (msg) => {
    readyGate.markEvent('AUTH_FAILURE');
    logger.error('AUTH_FAILURE', { reason: msg });
  });

  client.on('ready', () => {
    isReady = true;
    readyGate.setReady(true, 'ready_event');
    readyGate.markEvent('READY_EVENT');
    if (readyTimer) clearTimeout(readyTimer);
    logger.info('WhatsApp client ready');
    jobManager.resumePending(client).catch((err) => logger.error('Resume pending jobs failed', err));
    scheduleDailyReport(client);
    startWatchScheduler(client);
    scheduleCleanup();
    cleanupOutputs().catch((err) => logger.warn('outputs_cleanup_failed', { error: err.message }));
  });

  client.on('disconnected', (reason) => {
    readyGate.markEvent('DISCONNECTED', { reason });
    readyGate.setReady(false, 'disconnected');
    logger.warn('DISCONNECTED', { reason });
    if (onRestart) {
      onRestart('DISCONNECTED', { reason });
    }
  });

  const originalSendMessage = client.sendMessage.bind(client);
  client.sendMessage = async (chatId, content, options = {}) => {
    return originalSendMessage(chatId, content, { sendSeen: false, ...options });
  };

  return client;
}

module.exports = {
  createClient
};
