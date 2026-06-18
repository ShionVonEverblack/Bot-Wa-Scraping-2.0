const config = require('../../config');

const lastAccess = new Map();
const CLEANUP_INTERVAL_MS = Math.max(config.userCooldownMs, 30000);
const RATE_LIMITER_IDLE_MS = Math.max(
  config.rateLimiterIdleMs || config.userCooldownMs * 20,
  config.userCooldownMs
);
let lastCleanupAt = 0;

function cleanupStale(now) {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
  lastCleanupAt = now;
  for (const [userId, lastSeenAt] of lastAccess.entries()) {
    if (now - lastSeenAt > RATE_LIMITER_IDLE_MS) {
      lastAccess.delete(userId);
    }
  }
}

function checkCooldown(userId) {
  const now = Date.now();
  cleanupStale(now);
  const last = lastAccess.get(userId) || 0;
  const remaining = config.userCooldownMs - (now - last);
  if (remaining > 0) {
    return { ok: false, retryInMs: remaining };
  }
  lastAccess.set(userId, now);
  return { ok: true, retryInMs: 0 };
}

function resetCooldown(userId) {
  lastAccess.delete(userId);
}

function snapshot() {
  return {
    size: lastAccess.size,
    cleanupIntervalMs: CLEANUP_INTERVAL_MS,
    idleMs: RATE_LIMITER_IDLE_MS
  };
}

module.exports = {
  checkCooldown,
  resetCooldown,
  snapshot
};
