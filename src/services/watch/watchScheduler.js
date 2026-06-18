const cron = require('node-cron');
const config = require('../../config');
const watchStore = require('./watchStore');
const scrapeEngine = require('../../engine/scrapeEngine');
const { getIdentityKey } = require('../../engine/dedupe/smartDedupe');
const logger = require('../monitor/logger');
const identityService = require('../identity/identityService');
let started = false;

function parseCronTime(time) {
  const parts = String(time || '').split(':');
  if (parts.length !== 2) return { hour: 9, minute: 0 };
  const hour = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return { hour: 9, minute: 0 };
  return { hour, minute };
}

function buildCronForDaily() {
  const { hour, minute } = parseCronTime(config.watchDailyTime);
  return `${minute} ${hour} * * *`;
}

function buildCronForWeekly() {
  const { hour, minute } = parseCronTime(config.watchWeeklyTime);
  const day = config.watchWeeklyDay;
  return `${minute} ${hour} * * ${day}`;
}

function buildWatchMessage(watch, newItems) {
  const top = newItems.slice(0, 3);
  const lines = top.map((item, index) => {
    const title = item.title || item.snippet || 'Untitled';
    const url = item.url ? ` - ${item.url}` : '';
    return `${index + 1}. ${title}${url}`;
  });
  const more = newItems.length - top.length;
  if (more > 0) {
    lines.push(`+${more} lainnya. Gunakan !scrape untuk detail.`);
  }
  return `Update watch ${watch.watchId}\nKeyword: ${watch.keyword}\nType: ${watch.type}\nNew items: ${newItems.length}\n${lines.join('\n')}`;
}

async function runWatch(watch, client) {
  if (!watch.isActive) return;
  const deliveryChatId = await identityService.resolveChatIdForDelivery({
    chatType: watch.delivery === 'group' ? 'group' : 'dm',
    userPhone: watch.userPhone,
    groupHash: watch.groupHash,
    client
  });
  if (!deliveryChatId) {
    logger.warn('watch_delivery_unresolved', { watchId: watch.watchId });
    return;
  }

  try {
    const result = await scrapeEngine.run({
      type: watch.type,
      keyword: watch.keyword,
      limit: watch.limit,
      page: 1,
      cursor: null,
      providerHint: watch.provider,
      providerFallback: true,
      dedupeMode: 'smart',
      sortMode: 'relevance',
      safeMode: true
    });

    const keys = result.items.map((item) => getIdentityKey(watch.type, item));
    const seen = new Set(watch.lastSeenKeys || []);
    const newItems = [];
    const newKeys = [];

    keys.forEach((key, index) => {
      if (!seen.has(key)) {
        newItems.push(result.items[index]);
        newKeys.push(key);
      }
    });

    if (newItems.length > 0) {
      const message = buildWatchMessage(watch, newItems);
      await client.sendMessage(deliveryChatId, message);
    }

    const merged = [...new Set([...(watch.lastSeenKeys || []), ...newKeys])];
    const trimmed = merged.slice(-config.watchHistoryMax);
    await watchStore.updateWatch(watch.watchId, (current) => ({
      ...current,
      lastRunAt: new Date().toISOString(),
      lastSeenKeys: trimmed
    }));
  } catch (err) {
    logger.warn('watch_run_failed', { watchId: watch.watchId, error: err.message });
  }
}

async function runBatch(schedule, client) {
  const watches = await watchStore.listAllWatches();
  for (const watch of watches) {
    if (!watch.isActive) continue;
    if (watch.schedule !== schedule) continue;
    await runWatch(watch, client);
  }
}

function startWatchScheduler(client) {
  if (config.watchDisabled) return;
  if (started) return;
  started = true;
  cron.schedule(buildCronForDaily(), () => runBatch('daily', client));
  cron.schedule(buildCronForWeekly(), () => runBatch('weekly', client));
}

module.exports = {
  startWatchScheduler,
  runWatch
};
