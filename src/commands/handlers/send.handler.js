const path = require('path');
const { MessageMedia } = require('whatsapp-web.js');
const jobStore = require('../../jobs/jobStore');
const config = require('../../config');
const { statSafe } = require('../../utils/fsUtil');
const logger = require('../../services/monitor/logger');
const identityService = require('../../services/identity/identityService');

module.exports = async function sendHandler({ message, client, chat, args }) {
  const jobId = (args._[0] || '').trim();
  if (!jobId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan jobId. Contoh: !send J12345');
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
  const pending = job.meta && job.meta.pendingSend ? job.meta.pendingSend : null;
  const filePath = pending && pending.filePath ? pending.filePath : path.join(outputDir, 'paper.pdf');
  const stat = await statSafe(filePath);
  if (!stat) {
    await client.sendMessage(chat.id._serialized, 'File tidak ditemukan untuk job ini.');
    return;
  }

  const sizeMb = stat.size / (1024 * 1024);
  if (config.maxSendMb && sizeMb > config.maxSendMb) {
    await client.sendMessage(chat.id._serialized, `Mengirim file ${sizeMb.toFixed(2)} MB...`);
  }

  try {
    const media = MessageMedia.fromFilePath(filePath);
    await client.sendMessage(chat.id._serialized, media, { sendMediaAsDocument: true, caption: path.basename(filePath) });
    if (pending) {
      await jobStore.updateJob(jobId, (current) => {
        if (current.meta) delete current.meta.pendingSend;
        return current;
      });
    }
  } catch (err) {
    logger.warn('Send file failed', err);
    await client.sendMessage(chat.id._serialized, 'Gagal mengirim file. Coba lagi nanti.');
  }
};
