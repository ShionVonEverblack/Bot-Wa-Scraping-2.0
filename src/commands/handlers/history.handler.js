const jobManager = require('../../jobs/jobManager');
const identityService = require('../../services/identity/identityService');

module.exports = async function historyHandler({ message, client, chat }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const jobs = await jobManager.listJobsByUser(userPhone);
  if (!jobs.length) {
    await client.sendMessage(chat.id._serialized, 'Belum ada riwayat job.');
    return;
  }

  const lines = jobs.map((job) => `${job.jobId} | ${job.request.type} | ${job.status} | ${job.createdAt}`);
  await client.sendMessage(chat.id._serialized, `Riwayat job terbaru:\n${lines.join('\n')}`);
};
