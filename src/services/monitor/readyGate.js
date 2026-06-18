const logger = require('./logger');

const state = {
  ready: false,
  readyReason: null,
  lastEvents: {},
  queue: [],
  queueLimit: 100,
  messagesReceived: 0,
  messagesQueued: 0,
  messagesIgnored: 0,
  ignoreReasons: {},
  restartHistory: []
};

let flushHandler = null;

function markEvent(event, meta) {
  state.lastEvents[event] = Date.now();
  if (meta) {
    state.lastEvents[`${event}_meta`] = meta;
  }
}

function setReady(value, reason) {
  state.ready = Boolean(value);
  state.readyReason = reason || null;
  if (state.ready) {
    markEvent('ready_gate');
    flushQueue().catch((err) => logger.warn('ready_gate_flush_failed', { error: err.message }));
  }
}

function isReady() {
  return state.ready;
}

function recordReceive() {
  state.messagesReceived += 1;
}

function recordIgnore(reason) {
  state.messagesIgnored += 1;
  if (!state.ignoreReasons[reason]) state.ignoreReasons[reason] = 0;
  state.ignoreReasons[reason] += 1;
}

function enqueue(payload) {
  if (state.queue.length >= state.queueLimit) {
    state.queue.shift();
  }
  state.queue.push(payload);
  state.messagesQueued += 1;
}

function setFlushHandler(handler) {
  flushHandler = handler;
}

async function flushQueue() {
  if (!flushHandler) return;
  while (state.queue.length) {
    const payload = state.queue.shift();
    await flushHandler(payload);
  }
}

function setRestartHistory(history) {
  state.restartHistory = history || [];
}

function snapshot() {
  return {
    ready: state.ready,
    readyReason: state.readyReason,
    lastEvents: state.lastEvents,
    queueLength: state.queue.length,
    messagesReceived: state.messagesReceived,
    messagesQueued: state.messagesQueued,
    messagesIgnored: state.messagesIgnored,
    ignoreReasons: state.ignoreReasons,
    restartCountWindow: state.restartHistory.length
  };
}

module.exports = {
  markEvent,
  setReady,
  isReady,
  recordReceive,
  recordIgnore,
  enqueue,
  setFlushHandler,
  flushQueue,
  setRestartHistory,
  snapshot
};
