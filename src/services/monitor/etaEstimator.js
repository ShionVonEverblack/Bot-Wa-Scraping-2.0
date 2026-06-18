const config = require('../../config');
const jobQueue = require('../../jobs/jobQueue');

const averages = new Map();
let globalAverage = 15000;

function record(providerId, tookMs) {
  if (!tookMs || Number.isNaN(tookMs)) return;
  const current = averages.get(providerId) || { avg: tookMs, count: 0 };
  const nextAvg = current.count === 0 ? tookMs : current.avg * 0.7 + tookMs * 0.3;
  averages.set(providerId, { avg: nextAvg, count: current.count + 1 });
  globalAverage = globalAverage * 0.7 + tookMs * 0.3;
}

function estimate({ providerId }) {
  const queueSize = jobQueue.getQueueSize();
  const concurrency = config.maxConcurrency || 1;
  const avg = providerId && averages.get(providerId) ? averages.get(providerId).avg : globalAverage;
  const etaMs = avg * (queueSize / Math.max(1, concurrency) + 1);
  const etaSeconds = Math.max(5, Math.ceil(etaMs / 1000));
  return etaSeconds;
}

module.exports = {
  record,
  estimate
};
