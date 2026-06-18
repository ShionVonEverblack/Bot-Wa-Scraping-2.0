const jobManager = require('../../jobs/jobManager');
const { getProviderById, supportsPagination } = require('../../engine/providers');
const identityService = require('../../services/identity/identityService');

function buildNextRequest(job) {
  const pagination = job.pagination || {};
  const providerId =
    pagination.providerId ||
    (job.meta && (job.meta.provider || (job.meta.routing && job.meta.routing.chosen))) ||
    job.request.provider;
  const provider = getProviderById(providerId);
  if (!provider) {
    return { error: 'Provider tidak ditemukan untuk pagination.' };
  }

  if (!supportsPagination(provider)) {
    return { error: 'Provider tidak mendukung pagination untuk type ini.' };
  }

  if (pagination.hasMore === false && !pagination.nextCursor) {
    return { error: 'No more results available.' };
  }

  const nextCursor = pagination.nextCursor;
  let nextPage = pagination.page ? Number.parseInt(pagination.page, 10) + 1 : 2;
  let cursor = null;

  if (nextCursor && supportsPagination(provider, 'cursor')) {
    cursor = nextCursor;
  } else if (supportsPagination(provider, 'page')) {
    if (nextCursor && !Number.isNaN(Number.parseInt(nextCursor, 10))) {
      nextPage = Number.parseInt(nextCursor, 10);
    }
  }

  return {
    request: {
      ...job.request,
      provider: providerId,
      providerFallback: false,
      page: supportsPagination(provider, 'page') ? nextPage : 1,
      cursor
    }
  };
}

async function nextHandler({ message, client, chat, args }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const chatContext = await identityService.getChatContext(chat);
  const jobId = (args._[0] || '').trim();
  if (!jobId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan jobId. Contoh: !next J12345');
    return;
  }

  const job = await jobManager.getJob(jobId);
  if (!job) {
    await client.sendMessage(chat.id._serialized, 'Job tidak ditemukan.');
    return;
  }

  const result = buildNextRequest(job);
  if (result.error) {
    await client.sendMessage(chat.id._serialized, result.error);
    return;
  }

  result.request.userPhone = result.request.userPhone || userPhone;
  result.request.chatType = result.request.chatType || chatContext.chatType;
  result.request.groupHash = result.request.groupHash || chatContext.groupHash || null;
  result.request.groupName = result.request.groupName || chatContext.groupName || '';
  result.request.chatId = chat.id._serialized;
  result.request.isGroup = chat.isGroup;
  let nextJob;
  try {
    nextJob = await jobManager.createJob({ request: result.request, client });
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
}

nextHandler.buildNextRequest = buildNextRequest;

module.exports = nextHandler;
