const { nowIso } = require('../../utils/time');
const jobStore = require('../../jobs/jobStore');
const etaEstimator = require('./etaEstimator');

const PHASES = {
  queued: { label: '🧾 Queued', percent: 5 },
  fetching: { label: '🕷️ Fetching', percent: 25 },
  cleaning: { label: '🧹 Cleaning', percent: 50 },
  formatting: { label: '🧰 Formatting', percent: 75 },
  packaging: { label: '📦 Packaging', percent: 90 },
  resolving: { label: '🧭 Resolving', percent: 20 },
  downloading: { label: '⬇️ Downloading', percent: 40 },
  verifying: { label: '🧾 Verifying', percent: 60 },
  sending: { label: '📤 Sending', percent: 80 },
  delivered: { label: '✅ Delivered', percent: 100 }
};

const PHASE_ORDER = [
  'queued',
  'fetching',
  'cleaning',
  'formatting',
  'packaging',
  'resolving',
  'downloading',
  'verifying',
  'sending',
  'delivered'
];

function isPhaseProgressed(current, next) {
  if (!current) return false;
  return PHASE_ORDER.indexOf(next) <= PHASE_ORDER.indexOf(current);
}

async function emitPhase({ jobId, phase, client, chatId, job, providerId }) {
  const phaseInfo = PHASES[phase];
  if (!phaseInfo) return job;
  const currentPhase = job && job.progress ? job.progress.phase : null;
  if (isPhaseProgressed(currentPhase, phase)) {
    return job;
  }

  const etaSeconds = etaEstimator.estimate({ providerId });
  const progress = {
    step: phase,
    phase,
    percent: phaseInfo.percent,
    etaSeconds,
    message: phaseInfo.label,
    updatedAt: nowIso()
  };

  const updated = await jobStore.updateJob(jobId, (current) => {
    current.progress = { ...current.progress, ...progress };
    return current;
  });

  const message = `${phaseInfo.label}${etaSeconds ? ` (ETA ~${etaSeconds}s)` : ''}`;
  await client.sendMessage(chatId, message);
  return updated;
}

module.exports = {
  emitPhase,
  PHASES
};
