require('dotenv').config();

const { createClientManager } = require('./src/bot/clientManager');
const logger = require('./src/services/monitor/logger');
const { healthCheck } = require('./src/services/monitor/health');

function registerProcessHandlers() {
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', reason);
  });

  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', err);
  });
}

async function main() {
  registerProcessHandlers();

  const health = healthCheck();
  if (!health.ok) {
    logger.error('Health check failed', health.details);
    process.exit(1);
  }

  const manager = createClientManager();
  manager.start();
}

main();
