const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const axios = require('axios');
const config = require('../../config');
const { ensureDir } = require('../../utils/fsUtil');
const { assertSafeUrl } = require('../security/ssrfGuard');

const client = axios.create({
  timeout: config.httpTimeoutMs,
  maxRedirects: 5,
  validateStatus: (status) => status >= 200 && status < 400
});

function getMaxBytes() {
  if (!config.maxDownloadMb || config.maxDownloadMb <= 0) return null;
  return config.maxDownloadMb * 1024 * 1024;
}

function isPdfContentType(contentType) {
  if (!contentType) return false;
  return String(contentType).toLowerCase().includes('pdf');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function unlinkIfExists(filePath, { retries = 4, delayMs = 40 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      await fsp.unlink(filePath);
      return;
    } catch (err) {
      if (err.code === 'ENOENT') return;
      const retryable = ['EPERM', 'EACCES', 'EBUSY'].includes(err.code);
      if (!retryable || attempt === retries) {
        if (retryable) return;
        throw err;
      }
      await sleep(delayMs * (attempt + 1));
    }
  }
}

async function moveFile(tempPath, finalPath) {
  try {
    await fsp.rename(tempPath, finalPath);
  } catch (err) {
    await fsp.copyFile(tempPath, finalPath);
    await unlinkIfExists(tempPath);
  }
}

async function fetchHtmlSafe(url) {
  await assertSafeUrl(url);
  const response = await client.get(url, {
    responseType: 'text',
    maxContentLength: 2 * 1024 * 1024,
    headers: { Accept: 'text/html,application/xhtml+xml' }
  });
  const finalUrl = response.request && response.request.res ? response.request.res.responseUrl : url;
  if (finalUrl && finalUrl !== url) {
    await assertSafeUrl(finalUrl);
  }
  return { html: response.data, finalUrl, contentType: response.headers['content-type'] || '' };
}

async function downloadPdf(url, outputDir, filename = 'paper.pdf') {
  await assertSafeUrl(url);
  await ensureDir(outputDir);
  const maxBytes = getMaxBytes();
  const tempPath = path.join(outputDir, `${filename}.tmp-${Date.now()}`);
  const finalPath = path.join(outputDir, filename);

  const response = await client.get(url, {
    responseType: 'stream',
    headers: { Accept: 'application/pdf' }
  });
  const finalUrl = response.request && response.request.res ? response.request.res.responseUrl : url;
  if (finalUrl && finalUrl !== url) {
    await assertSafeUrl(finalUrl);
  }

  const contentType = response.headers['content-type'] || '';
  if (contentType && contentType.includes('text/html')) {
    throw new Error('PDF not available (HTML response)');
  }

  const total = Number.parseInt(response.headers['content-length'] || '0', 10);
  if (maxBytes && total && total > maxBytes) {
    throw new Error('Download too large');
  }

  let sizeBytes = 0;
  let firstChunk = null;

  await new Promise((resolve, reject) => {
    const stream = fs.createWriteStream(tempPath);
    let settled = false;
    const onReject = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    const onResolve = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    response.data.on('data', (chunk) => {
      if (!firstChunk) firstChunk = chunk;
      sizeBytes += chunk.length;
      if (maxBytes && sizeBytes > maxBytes) {
        response.data.destroy(new Error('Download too large'));
      }
    });
    response.data.pipe(stream);
    response.data.on('error', onReject);
    stream.on('error', onReject);
    stream.on('close', onResolve);
  });

  const header = firstChunk ? firstChunk.slice(0, 5).toString('utf8') : '';
  if (!isPdfContentType(contentType) && header !== '%PDF-') {
    await unlinkIfExists(tempPath);
    throw new Error('Downloaded file is not a PDF');
  }

  await moveFile(tempPath, finalPath);
  return { filePath: finalPath, sizeBytes, contentType };
}

module.exports = {
  downloadPdf,
  fetchHtmlSafe,
  assertSafeUrl
};
