const path = require('path');
const config = require('../../config');
const { writeJson, readJsonSafe, listFiles, ensureDir } = require('../../utils/fsUtil');
const { jidToPhone, normalizePhone } = require('../identity/phone');

function getWatchPath(watchId) {
  return path.join(config.watchesDir, `${watchId}.json`);
}

async function saveWatch(watch) {
  if (watch) {
    if (watch.userId) delete watch.userId;
    if (watch.sourceChatId) delete watch.sourceChatId;
  }
  await ensureDir(config.watchesDir);
  await writeJson(getWatchPath(watch.watchId), watch);
}

async function getWatch(watchId) {
  return readJsonSafe(getWatchPath(watchId));
}

async function updateWatch(watchId, updater) {
  const watch = await getWatch(watchId);
  if (!watch) return null;
  const updated = updater(watch) || watch;
  await saveWatch(updated);
  return updated;
}

async function deleteWatch(watchId) {
  const filePath = getWatchPath(watchId);
  try {
    await require('fs').promises.unlink(filePath);
    return true;
  } catch (err) {
    return false;
  }
}

async function listWatchesByUser(userPhone) {
  const files = await listFiles(config.watchesDir);
  const watches = [];
  const target = normalizePhone(userPhone) || userPhone;
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const watch = await readJsonSafe(path.join(config.watchesDir, file));
    if (watch) {
      if (!watch.userPhone && watch.userId) {
        const normalized = jidToPhone(watch.userId) || normalizePhone(watch.userId);
        if (normalized) watch.userPhone = normalized;
      }
      if (watch.userPhone === target) {
        watches.push(watch);
      }
    }
  }
  return watches;
}

async function listAllWatches() {
  const files = await listFiles(config.watchesDir);
  const watches = [];
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const watch = await readJsonSafe(path.join(config.watchesDir, file));
    if (watch) watches.push(watch);
  }
  return watches;
}

module.exports = {
  getWatchPath,
  saveWatch,
  getWatch,
  updateWatch,
  deleteWatch,
  listWatchesByUser,
  listAllWatches
};
