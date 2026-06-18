const metrics = {
  jobs: {
    queued: 0,
    running: 0,
    completed: 0,
    failed: 0,
    cancelled: 0
  },
  providers: {}
};

function incrementJob(status) {
  const key = status.toLowerCase();
  if (metrics.jobs[key] === undefined) return;
  metrics.jobs[key] += 1;
}

function recordProvider(providerId, success) {
  if (!metrics.providers[providerId]) {
    metrics.providers[providerId] = { success: 0, failure: 0 };
  }
  if (success) metrics.providers[providerId].success += 1;
  else metrics.providers[providerId].failure += 1;
}

function snapshot() {
  return JSON.parse(JSON.stringify(metrics));
}

module.exports = {
  incrementJob,
  recordProvider,
  snapshot
};
