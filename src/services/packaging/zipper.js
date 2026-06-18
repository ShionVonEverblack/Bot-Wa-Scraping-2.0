const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

async function zipDirectory(sourceDir, outPath, files) {
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', resolve);
    archive.on('error', reject);

    archive.pipe(output);

    if (files && files.length) {
      files.forEach((file) => {
        const filePath = path.join(sourceDir, file);
        archive.file(filePath, { name: file });
      });
    } else {
      archive.directory(sourceDir, false);
    }

    archive.finalize();
  });

  return outPath;
}

module.exports = {
  zipDirectory
};
