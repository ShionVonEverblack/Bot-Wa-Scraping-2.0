const path = require('path');
const config = require('../../config');
const { ensureDir, readJsonSafe, writeJson } = require('../../utils/fsUtil');

const CACHE = new Map();
const FILE_PATH = path.join(config.localesDir, 'locales.json');

async function loadAll() {
  if (CACHE.size) return CACHE;
  await ensureDir(config.localesDir);
  const data = (await readJsonSafe(FILE_PATH)) || {};
  Object.entries(data).forEach(([userId, locale]) => {
    CACHE.set(userId, locale);
  });
  return CACHE;
}

async function saveAll() {
  const payload = {};
  CACHE.forEach((value, key) => {
    payload[key] = value;
  });
  await ensureDir(config.localesDir);
  await writeJson(FILE_PATH, payload);
}

async function getLocale(userId) {
  await loadAll();
  return CACHE.get(userId) || config.defaultLocale;
}

async function setLocale(userId, locale) {
  await loadAll();
  CACHE.set(userId, locale);
  await saveAll();
  return locale;
}

module.exports = {
  getLocale,
  setLocale
};
