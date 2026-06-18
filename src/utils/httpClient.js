const fs = require('fs');
const axios = require('axios');
const config = require('../config');
const logger = require('../services/monitor/logger');

const client = axios.create({
  timeout: config.httpTimeoutMs,
  headers: {
    'User-Agent': 'WA-Data-Assistant/1.0'
  }
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(error) {
  if (!error || !error.response) return true;
  const status = error.response.status;
  return status === 429 || status >= 500;
}

async function request(options, retries = config.httpRetry) {
  let attempt = 0;
  while (true) {
    try {
      return await client(options);
    } catch (err) {
      attempt += 1;
      if (attempt > retries || !isRetryable(err)) {
        throw err;
      }
      const delay = config.httpRetryDelayMs * attempt;
      logger.warn('HTTP retry', { url: options.url, attempt, delay });
      await sleep(delay);
    }
  }
}

async function get(url, options = {}) {
  return request({ ...options, method: 'GET', url });
}

async function post(url, data, options = {}) {
  return request({ ...options, method: 'POST', url, data });
}

async function downloadToFile(url, filePath, options = {}) {
  const response = await request({
    ...options,
    method: 'GET',
    url,
    responseType: 'stream'
  });

  await new Promise((resolve, reject) => {
    const stream = fs.createWriteStream(filePath);
    response.data.pipe(stream);
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

module.exports = {
  request,
  get,
  post,
  downloadToFile
};
