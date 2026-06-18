const sharp = require('sharp');

function decideTargetFormat(meta) {
  const format = String(meta.format || '').toLowerCase();
  const hasAlpha = Boolean(meta.hasAlpha);
  if (hasAlpha) return 'png';
  if (format === 'png') return 'png';
  if (format === 'jpeg' || format === 'jpg') return 'jpg';
  if (format === 'svg' || format === 'gif' || format === 'webp') return 'png';
  return 'jpg';
}

async function getMetadata(buffer) {
  return sharp(buffer, { failOnError: false }).metadata();
}

async function convertAndSave({ buffer, outputPath, targetFormat, quality = 88 }) {
  const pipeline = sharp(buffer, { failOnError: false }).rotate();
  if (targetFormat === 'png') {
    await pipeline.png().toFile(outputPath);
    return 'png';
  }
  await pipeline.jpeg({ quality }).toFile(outputPath);
  return 'jpg';
}

module.exports = {
  decideTargetFormat,
  getMetadata,
  convertAndSave
};
