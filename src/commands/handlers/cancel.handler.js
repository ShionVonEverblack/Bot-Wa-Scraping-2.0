const jobManager = require('../../jobs/jobManager');

module.exports = async function cancelHandler({ message, client, chat, args }) {
  const jobId = (args._[0] || '').trim();
  if (!jobId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan jobId. Contoh: !cancel J12345');
    return;
  }

  const job = await jobManager.cancelJob(jobId);
  if (!job) {
    await client.sendMessage(chat.id._serialized, 'Job tidak ditemukan.');
    return;
  }

  await client.sendMessage(chat.id._serialized, `Job ${jobId} dibatalkan.`);
};
