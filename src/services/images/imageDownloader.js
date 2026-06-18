const fs = require('fs');
const path = require('path');
const { request } = require('../../utils/httpClient');
const { assertSafeUrl } = require('../security/ssrfGuard');
const { decideTargetFormat, getMetadata, convertAndSave } = require('./imageConverter');

function slugify(text, maxLength = 30) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim();
  if (!cleaned) return 'image';
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

function pickImageUrl(item) {
  return item.imageUrl || item.thumbnailUrl || item.thumbnail || item.url || '';
}

function isImageContentType(contentType) {
  return String(contentType || '').toLowerCase().startsWith('image/');
}

async function fetchImageBuffer(url, maxBytes) {
  await assertSafeUrl(url);
  const options = {
    method: 'GET',
    url,
    responseType: 'stream',
    headers: {
      Accept: 'image/*'
    }
  };
  if (maxBytes > 0) {
    options.maxContentLength = maxBytes;
    options.maxBodyLength = maxBytes;
  }
  const response = await request(options);
  const finalUrl = response.request && response.request.res ? response.request.res.responseUrl : url;
  if (finalUrl && finalUrl !== url) {
    await assertSafeUrl(finalUrl);
  }

  const contentType = response.headers['content-type'] || '';
  if (!isImageContentType(contentType)) {
    const err = new Error(`Not an image: ${contentType}`);
    err.code = 'NOT_IMAGE';
    throw err;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of response.data) {
    size += chunk.length;
    if (maxBytes > 0 && size > maxBytes) {
      const err = new Error('Image too large');
      err.code = 'IMAGE_TOO_LARGE';
      throw err;
    }
    chunks.push(chunk);
  }

  return { buffer: Buffer.concat(chunks), contentType };
}

async function saveOriginal(buffer, outputPath) {
  await fs.promises.writeFile(outputPath, buffer);
}

async function downloadImages({ items, outputDir, maxImageMb, maxTotalMb }) {
  const maxBytes = maxImageMb > 0 ? maxImageMb * 1024 * 1024 : 0;
  const maxTotalBytes = maxTotalMb > 0 ? maxTotalMb * 1024 * 1024 : 0;
  const files = [];
  const metadata = [];
  let totalBytes = 0;
  let totalLimited = false;

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const imageUrl = pickImageUrl(item);
    if (!imageUrl) continue;

    try {
      if (maxTotalBytes && totalBytes >= maxTotalBytes) {
        totalLimited = true;
        break;
      }

      const { buffer } = await fetchImageBuffer(imageUrl, maxBytes);
      if (maxTotalBytes && totalBytes + buffer.length > maxTotalBytes) {
        totalLimited = true;
        continue;
      }
      const meta = await getMetadata(buffer);

      const isJpeg = ['jpeg', 'jpg'].includes(String(meta.format || '').toLowerCase());
      const isPng = String(meta.format || '').toLowerCase() === 'png';
      const needsRotation = meta.orientation && meta.orientation !== 1;
      const targetFormat = decideTargetFormat(meta);
      const ext = targetFormat === 'png' ? 'png' : 'jpg';
      const slug = slugify(item.title || item.url || 'image');
      const filename = `${index + 1}_${item.source || 'source'}_${slug}.${ext}`;
      const outputPath = path.join(outputDir, filename);

      if ((isJpeg || isPng) && !needsRotation && targetFormat === (isPng ? 'png' : 'jpg')) {
        await saveOriginal(buffer, outputPath);
      } else {
        await convertAndSave({ buffer, outputPath, targetFormat });
      }

      totalBytes += buffer.length;
      files.push(filename);
      metadata.push({
        file: filename,
        originalUrl: imageUrl,
        sourcePageUrl: item.sourcePageUrl || item.url || '',
        provider: item.sourceProvider || item.source || '',
        license: item.license || '',
        author: item.author || '',
        title: item.title || '',
        tags: item.tags || []
      });
    } catch (err) {
      if (err && (err.code === 'IMAGE_TOO_LARGE' || err.code === 'NOT_IMAGE')) {
        continue;
      }
      continue;
    }
  }

  return { files, metadata, totalBytes, totalLimited };
}

module.exports = {
  downloadImages
};
