const path = require('path');
const cron = require('node-cron');
const config = require('../../config');
const jobStore = require('../../jobs/jobStore');
const { ensureDir, writeJson, writeFile } = require('../../utils/fsUtil');
const identityService = require('../identity/identityService');
let scheduled = false;

function toLocalDateString(date) {
  return new Date(date).toLocaleDateString('en-CA');
}

function parseCronTime(time) {
  const parts = String(time || '').split(':');
  if (parts.length !== 2) return '5 0 * * *';
  const hour = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return '5 0 * * *';
  return `${minute} ${hour} * * *`;
}

function buildMarkdown(report) {
  const lines = [];
  lines.push(`# Daily Report ${report.date}`);
  lines.push('');
  lines.push(`- Total jobs: ${report.totals.total}`);
  lines.push(`- Completed: ${report.totals.completed}`);
  lines.push(`- Failed: ${report.totals.failed}`);
  lines.push(`- Cancelled: ${report.totals.cancelled}`);
  lines.push('');
  lines.push('## Avg Duration (ms)');
  Object.entries(report.averageDurationMs).forEach(([type, value]) => {
    lines.push(`- ${type}: ${Math.round(value)}`);
  });
  lines.push('');
  lines.push('## Provider Stats');
  Object.entries(report.providers).forEach(([provider, stats]) => {
    lines.push(`- ${provider}: success ${stats.success}, failure ${stats.failure}`);
  });
  if (report.topKeywords && report.topKeywords.length) {
    lines.push('');
    lines.push('## Top Keywords');
    report.topKeywords.forEach((entry) => {
      lines.push(`- ${entry.keyword}: ${entry.count}`);
    });
  }
  return lines.join('\n');
}

async function generateReport(date = new Date()) {
  const dateStr = toLocalDateString(date);
  const jobs = await jobStore.listAllJobs();
  const totals = { total: 0, completed: 0, failed: 0, cancelled: 0 };
  const durationStats = {};
  const providers = {};
  const keywords = new Map();

  for (const job of jobs) {
    if (!job.createdAt) continue;
    if (toLocalDateString(job.createdAt) !== dateStr) continue;
    totals.total += 1;
    if (job.status === 'COMPLETED') totals.completed += 1;
    if (job.status === 'FAILED') totals.failed += 1;
    if (job.status === 'CANCELLED') totals.cancelled += 1;

    if (job.status === 'COMPLETED' && job.meta && job.meta.provider) {
      const providerId = job.meta.provider;
      if (!providers[providerId]) providers[providerId] = { success: 0, failure: 0 };
      providers[providerId].success += 1;
    }

    if (job.status === 'FAILED' && job.meta && job.meta.provider) {
      const providerId = job.meta.provider;
      if (!providers[providerId]) providers[providerId] = { success: 0, failure: 0 };
      providers[providerId].failure += 1;
    }

    if (job.status === 'COMPLETED' && job.request && job.request.type && job.createdAt && job.updatedAt) {
      const duration = new Date(job.updatedAt).getTime() - new Date(job.createdAt).getTime();
      if (!durationStats[job.request.type]) durationStats[job.request.type] = { total: 0, count: 0 };
      durationStats[job.request.type].total += duration;
      durationStats[job.request.type].count += 1;
    }

    if (config.metricsStoreKeywords && job.request && job.request.keyword) {
      const key = job.request.keyword.toLowerCase();
      keywords.set(key, (keywords.get(key) || 0) + 1);
    }
  }

  const averageDurationMs = {};
  Object.entries(durationStats).forEach(([type, stats]) => {
    averageDurationMs[type] = stats.count ? stats.total / stats.count : 0;
  });

  const topKeywords = config.metricsStoreKeywords
    ? Array.from(keywords.entries())
        .map(([keyword, count]) => ({ keyword, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
    : [];

  const report = {
    date: dateStr,
    totals,
    averageDurationMs,
    providers,
    topKeywords
  };

  await ensureDir(config.reportsDir);
  const jsonPath = path.join(config.reportsDir, `${dateStr}.json`);
  const mdPath = path.join(config.reportsDir, `${dateStr}.md`);
  await writeJson(jsonPath, report);
  await writeFile(mdPath, buildMarkdown(report), 'utf8');

  return { report, jsonPath, mdPath };
}

function scheduleDailyReport(client) {
  if (scheduled) return;
  scheduled = true;
  const cronExp = parseCronTime(config.metricsReportTime);
  cron.schedule(cronExp, async () => {
    const { report } = await generateReport(new Date());
    if (config.adminPhones && config.adminPhones.length) {
      const message = `Daily report ${report.date}: total ${report.totals.total}, completed ${report.totals.completed}, failed ${report.totals.failed}.`;
      try {
        const adminPhone = config.adminPhones[0];
        const chatId = await identityService.resolveChatIdForDelivery({
          chatType: 'dm',
          userPhone: adminPhone,
          groupHash: null,
          client
        });
        if (chatId) {
          await client.sendMessage(chatId, message);
        }
      } catch (err) {
        return;
      }
    }
  });
}

module.exports = {
  generateReport,
  scheduleDailyReport
};
