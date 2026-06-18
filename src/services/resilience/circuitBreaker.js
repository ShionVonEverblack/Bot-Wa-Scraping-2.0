const fs = require('fs');
const path = require('path');
const config = require('../../config');
const fsp = fs.promises;

const states = new Map();

const STATE_FILE = config.cbStateFile;
let persistQueued = false;
let persistRunning = false;

async function loadState() {
  if (!config.cbPersist || !STATE_FILE) return;
  try {
    await fsp.access(STATE_FILE);
    const raw = await fsp.readFile(STATE_FILE, 'utf8');
    const data = JSON.parse(raw);
    Object.entries(data).forEach(([providerId, state]) => {
      states.set(providerId, state);
    });
  } catch (err) {
    return;
  }
}

function schedulePersist() {
  if (!config.cbPersist || !STATE_FILE) return;
  persistQueued = true;
  if (persistRunning) return;
  persistRunning = true;
  setImmediate(runPersistLoop);
}

async function runPersistLoop() {
  if (!config.cbPersist || !STATE_FILE) {
    persistQueued = false;
    persistRunning = false;
    return;
  }
  while (persistQueued) {
    persistQueued = false;
    const payload = Object.fromEntries(states.entries());
    const serialized = JSON.stringify(payload, null, 2);
    const dir = path.dirname(STATE_FILE);
    try {
      await fsp.mkdir(dir, { recursive: true });
      await fsp.writeFile(STATE_FILE, serialized, 'utf8');
    } catch (err) {
      // ignore persistence failures to keep runtime path non-blocking
    }
  }
  persistRunning = false;
  if (persistQueued) {
    persistRunning = true;
    setImmediate(runPersistLoop);
  }
}

function persistState() {
  if (!config.cbPersist || !STATE_FILE) return;
  try {
    schedulePersist();
  } catch (err) {
    return;
  }
}

function getState(providerId) {
  if (!states.has(providerId)) {
    states.set(providerId, {
      state: 'CLOSED',
      failures: [],
      openUntil: null
    });
  }
  return states.get(providerId);
}

function pruneFailures(failures) {
  const windowMs = config.cbWindowSeconds * 1000;
  const now = Date.now();
  return failures.filter((timestamp) => now - timestamp <= windowMs);
}

function canRequest(providerId) {
  const state = getState(providerId);
  if (state.state === 'OPEN') {
    if (state.openUntil && Date.now() >= state.openUntil) {
      state.state = 'HALF_OPEN';
      persistState();
      return { ok: true, state: 'HALF_OPEN' };
    }
    return { ok: false, state: 'OPEN' };
  }
  return { ok: true, state: state.state };
}

function recordSuccess(providerId) {
  const state = getState(providerId);
  state.failures = [];
  state.state = 'CLOSED';
  state.openUntil = null;
  persistState();
}

function recordFailure(providerId) {
  const state = getState(providerId);
  const now = Date.now();
  state.failures = pruneFailures([...(state.failures || []), now]);
  if (state.failures.length >= config.cbFailureThreshold) {
    state.state = 'OPEN';
    state.openUntil = now + config.cbOpenSeconds * 1000;
  }
  persistState();
}

loadState().catch(() => {});

module.exports = {
  canRequest,
  recordSuccess,
  recordFailure
};
