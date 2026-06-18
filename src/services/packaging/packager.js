const path = require('path');
const config = require('../../config');
const { zipDirectory } = require('./zipper');
const { statSafe } = require('../../utils/fsUtil');

async function getTotalSize(dir, files) {
  let total = 0;
  for (const file of files) {
    const stat = await statSafe(path.join(dir, file));
    if (stat) total += stat.size;
  }
  return total;
}

async function packageOutputs(outputDir, files) {
  const totalSize = await getTotalSize(outputDir, files);
  const totalSizeMb = totalSize / (1024 * 1024);
  const shouldZip = files.length > config.zipFileThreshold || totalSizeMb > config.zipSizeThresholdMb;

  if (!shouldZip) {
    return { zipped: false, files };
  }

  const zipPath = path.join(outputDir, 'bundle.zip');
  await zipDirectory(outputDir, zipPath, files);
  return { zipped: true, files: ['bundle.zip'] };
}

module.exports = {
  packageOutputs
};
