const path = require('path');
const { MessageMedia } = require('whatsapp-web.js');
const jobStore = require('../../jobs/jobStore');
const config = require('../../config');
const { statSafe } = require('../../utils/fsUtil');
const { zipDirectory } = require('../../services/packaging/zipper');
const logger = require('../../services/monitor/logger');
const identityService = require('../../services/identity/identityService');

module.exports = async function compressHandler({ message, client, chat, args }) {
  const jobId = (args._[0] || '').trim();
  if (!jobId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan jobId. Contoh: !compress J12345');
    return;
  }

  const job = await jobStore.getJob(jobId);
  if (!job) {
    await client.sendMessage(chat.id._serialized, 'Job tidak ditemukan.');
    return;
  }

  const { userPhone } = await identityService.getUserKey(message, client);
  if (job.request && job.request.userPhone && job.request.userPhone !== userPhone) {
    await client.sendMessage(chat.id._serialized, 'Job ini milik user lain.');
    return;
  }

  const outputDir = path.join(config.outputsDir, jobId);
  const filePath = path.join(outputDir, 'paper.pdf');
  const stat = await statSafe(filePath);
  if (!stat) {
    await client.sendMessage(chat.id._serialized, 'PDF tidak ditemukan untuk dikompres.');
    return;
  }

  try {
    const zipPath = path.join(outputDir, 'paper.zip');
    await zipDirectory(outputDir, zipPath, ['paper.pdf']);
    const zipStat = await statSafe(zipPath);
    if (!zipStat) {
      await client.sendMessage(chat.id._serialized, 'Gagal membuat ZIP.');
      return;
    }
    const sizeMb = zipStat.size / (1024 * 1024);
    const media = MessageMedia.fromFilePath(zipPath);
    await client.sendMessage(chat.id._serialized, media, {
      sendMediaAsDocument: true,
      caption: `paper.zip (${sizeMb.toFixed(2)} MB)`
    });
  } catch (err) {
    logger.warn('Compress failed', err);
    await client.sendMessage(chat.id._serialized, 'Gagal mengompres file.');
  }
};
