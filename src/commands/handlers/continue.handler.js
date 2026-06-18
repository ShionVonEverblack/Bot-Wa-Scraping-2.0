const jobManager = require('../../jobs/jobManager');
const { getProviderById, supportsPagination } = require('../../engine/providers');

module.exports = async function continueHandler({ message, client, chat, args }) {
  const jobId = (args._[0] || '').trim();
  if (!jobId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan jobId. Contoh: !continue J12345 --page 3');
    return;
  }

  const job = await jobManager.getJob(jobId);
  if (!job) {
    await client.sendMessage(chat.id._serialized, 'Job tidak ditemukan.');
    return;
  }

  const providerId =
    (job.pagination && job.pagination.providerId) ||
    (job.meta && (job.meta.provider || (job.meta.routing && job.meta.routing.chosen))) ||
    job.request.provider;
  const provider = getProviderById(providerId);
  if (!provider) {
    await client.sendMessage(chat.id._serialized, 'Provider tidak ditemukan untuk pagination.');
    return;
  }

  const page = args.page ? Number.parseInt(args.page, 10) : null;
  const cursor = args.cursor ? String(args.cursor) : null;

  if (!page && !cursor) {
    await client.sendMessage(chat.id._serialized, 'Gunakan --page atau --cursor untuk melanjutkan.');
    return;
  }

  if (page && (!supportsPagination(provider, 'page') || Number.isNaN(page) || page < 1)) {
    await client.sendMessage(chat.id._serialized, 'Provider tidak mendukung pagination berbasis page atau page tidak valid.');
    return;
  }

  if (cursor && !supportsPagination(provider, 'cursor')) {
    await client.sendMessage(chat.id._serialized, 'Provider tidak mendukung pagination berbasis cursor.');
    return;
  }

  const request = {
    ...job.request,
    provider: providerId,
    providerFallback: false,
    page: page || 1,
    cursor: cursor || null
  };

  request.isGroup = chat.isGroup;
  let nextJob;
  try {
    nextJob = await jobManager.createJob({ request, client });
  } catch (err) {
    if (err && err.code === 'ACCESS_DENIED') {
      if (!err.silent) {
        await client.sendMessage(chat.id._serialized, err.message);
      }
      return;
    }
    throw err;
  }
  let ack = `Job dibuat: ${nextJob.jobId}\nType: ${job.request.type}\nKeyword: "${job.request.keyword}"\nStatus: ${nextJob.status}\nCek: !status ${nextJob.jobId}`;
  if (chat.isGroup && job.request.delivery === 'dm') {
    ack += '\nHasil akan dikirim ke DM.';
  }
  await client.sendMessage(chat.id._serialized, ack);
};
