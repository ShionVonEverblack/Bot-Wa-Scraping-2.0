const config = require('../../config');
const jobManager = require('../../jobs/jobManager');
const { parseIdentifier } = require('../../services/pdf/identifierParser');
const { normalizeDelivery } = require('../../utils/validators');
const identityService = require('../../services/identity/identityService');

module.exports = async function paperHandler({ message, client, chat, args }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const chatContext = await identityService.getChatContext(chat);
  const input = args._.join(' ').trim();
  if (!input) {
    await client.sendMessage(chat.id._serialized, 'Masukkan identifier/link. Contoh: !paper 10.1038/s41586-020-2649-2');
    return;
  }

  const parsed = parseIdentifier(input);
  const delivery = normalizeDelivery(args.delivery || args.d) || (chat.isGroup ? config.groupDeliveryDefault : 'dm');
  const provider = (args.provider || 'auto').toString().toLowerCase();
  const metaOnly = String(args['meta-only'] || args.metaOnly || '').toLowerCase() === 'true';

  const request = {
    jobType: 'DOWNLOAD_PAPER',
    userPhone,
    chatType: chatContext.chatType,
    groupHash: chatContext.groupHash || null,
    groupName: chatContext.groupName || '',
    chatId: chat.id._serialized,
    isGroup: chat.isGroup,
    identifier: input,
    parsedIdentifier: parsed,
    delivery,
    provider,
    metaOnly
  };

  let job;
  try {
    job = await jobManager.createJob({ request, client });
  } catch (err) {
    if (err && err.code === 'ACCESS_DENIED') {
      if (!err.silent) {
        await client.sendMessage(chat.id._serialized, err.message);
      }
      return;
    }
    throw err;
  }

  let ack = `✅ Paper job dibuat: ${job.jobId}\nIdentifier: ${parsed.kind} ${parsed.normalized || parsed.raw}\nStatus: ${job.status}\nCek: !status ${job.jobId}`;
  if (chat.isGroup && delivery === 'dm') {
    ack += '\nHasil akan dikirim ke DM.';
  }
  await client.sendMessage(chat.id._serialized, ack);
};
