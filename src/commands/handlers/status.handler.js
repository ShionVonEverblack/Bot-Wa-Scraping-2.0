const jobManager = require('../../jobs/jobManager');

module.exports = async function statusHandler({ message, client, chat, args }) {
  const jobId = (args._[0] || '').trim();
  if (!jobId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan jobId. Contoh: !status J12345');
    return;
  }

  const job = await jobManager.getJob(jobId);
  if (!job) {
    await client.sendMessage(chat.id._serialized, 'Job tidak ditemukan.');
    return;
  }

  const eta = job.progress && job.progress.etaSeconds ? ` | ETA ~${job.progress.etaSeconds}s` : '';
  const phase = job.progress && job.progress.phase ? job.progress.phase : job.progress.step;
  const response = `Status: ${job.status}\nProgress: ${phase} (${job.progress.percent}%)${eta}\nDibuat: ${job.createdAt}`;
  await client.sendMessage(chat.id._serialized, response);
};
