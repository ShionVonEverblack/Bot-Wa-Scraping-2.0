const fs = require('fs');
const config = require('../../config');

function ensureDirSync(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function healthCheck() {
  const details = {};
  try {
    ensureDirSync(config.jobsDir);
    ensureDirSync(config.outputsDir);
    ensureDirSync(config.authDir);
    ensureDirSync(config.cacheDir);
    ensureDirSync(config.reportsDir);
    ensureDirSync(config.watchesDir);
    ensureDirSync(config.localesDir);
    details.directories = [
      config.jobsDir,
      config.outputsDir,
      config.authDir,
      config.cacheDir,
      config.reportsDir,
      config.watchesDir,
      config.localesDir
    ];
  } catch (err) {
    return { ok: false, details: { error: err.message } };
  }

  return { ok: true, details };
}

module.exports = {
  healthCheck
};
