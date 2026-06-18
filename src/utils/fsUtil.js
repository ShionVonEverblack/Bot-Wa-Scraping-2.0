const fs = require('fs');
const path = require('path');

const fsp = fs.promises;

async function ensureDir(dir) {
  await fsp.mkdir(dir, { recursive: true });
}

async function writeJson(filePath, data) {
  const payload = JSON.stringify(data, null, 2);
  await writeFileAtomic(filePath, payload, 'utf8');
}

async function readJson(filePath) {
  const raw = await fsp.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

async function readJsonSafe(filePath) {
  try {
    return await readJson(filePath);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function listFiles(dirPath) {
  try {
    return await fsp.readdir(dirPath);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function fileExists(filePath) {
  try {
    await fsp.access(filePath);
    return true;
  } catch (err) {
    return false;
  }
}

async function writeFileAtomic(filePath, data, encoding = 'utf8') {
  await ensureDir(path.dirname(filePath));
  const tempPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  if (Buffer.isBuffer(data)) {
    await fsp.writeFile(tempPath, data);
  } else {
    await fsp.writeFile(tempPath, data, encoding);
  }
  try {
    await fsp.rename(tempPath, filePath);
  } catch (err) {
    if (err.code === 'EPERM' || err.code === 'EEXIST') {
      try {
        await fsp.unlink(filePath);
      } catch (unlinkErr) {
        // ignore
      }
      await fsp.rename(tempPath, filePath);
    } else {
      throw err;
    }
  }
}

async function writeFile(filePath, data, encoding = 'utf8') {
  await writeFileAtomic(filePath, data, encoding);
}

async function readFile(filePath, encoding = 'utf8') {
  return fsp.readFile(filePath, encoding);
}

async function statSafe(filePath) {
  try {
    return await fsp.stat(filePath);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

module.exports = {
  ensureDir,
  writeJson,
  readJson,
  readJsonSafe,
  listFiles,
  fileExists,
  writeFileAtomic,
  writeFile,
  readFile,
  statSafe
};
