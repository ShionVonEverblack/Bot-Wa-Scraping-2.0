const config = require('../../config');
const { normalizeType, normalizeDelivery, parseLimit } = require('../../utils/validators');
const { validateProviderSelection } = require('../../engine/providers');
const { newWatchId } = require('../../utils/id');
const { nowIso } = require('../../utils/time');
const watchStore = require('../../services/watch/watchStore');
const identityService = require('../../services/identity/identityService');

module.exports = async function watchHandler({ message, client, chat, args }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const chatContext = await identityService.getChatContext(chat);
  if (config.watchDisabled) {
    await client.sendMessage(chat.id._serialized, 'Watch mode sedang dinonaktifkan.');
    return;
  }

  const keyword = args._.join(' ').trim();
  if (!keyword) {
    await client.sendMessage(chat.id._serialized, 'Keyword kosong. Contoh: !watch "graph neural networks" --type papers --every weekly');
    return;
  }

  const type = normalizeType(args.type || args.t);
  if (!type || !['papers', 'datasets'].includes(type)) {
    await client.sendMessage(chat.id._serialized, 'Type harus papers atau datasets.');
    return;
  }

  const schedule = String(args.every || args.schedule || '').toLowerCase() || 'daily';
  if (!['daily', 'weekly'].includes(schedule)) {
    await client.sendMessage(chat.id._serialized, 'Schedule tidak valid. Pilih: daily atau weekly.');
    return;
  }

  const limit = parseLimit(args.limit || config.resultLimitDefault, config.resultLimitMax) || config.resultLimitDefault;
  const provider = (args.provider || '').toString().toLowerCase() || 'auto';
  const delivery = normalizeDelivery(args.delivery || args.d) || 'dm';

  if (provider !== 'auto') {
    const validation = validateProviderSelection({ type, providerId: provider });
    if (!validation.ok) {
      await client.sendMessage(chat.id._serialized, validation.error);
      return;
    }
  }

  const existing = await watchStore.listWatchesByUser(userPhone);
  if (existing.length >= config.watchMaxPerUser) {
    await client.sendMessage(chat.id._serialized, `Batas watch tercapai (${config.watchMaxPerUser}). Hapus dengan !unwatch <watchId>.`);
    return;
  }

  const watch = {
    watchId: newWatchId(),
    createdAt: nowIso(),
    userPhone,
    chatType: chatContext.chatType,
    groupHash: chatContext.groupHash || null,
    groupName: chatContext.groupName || '',
    type,
    keyword,
    provider,
    limit,
    schedule,
    delivery,
    lastRunAt: null,
    lastSeenKeys: [],
    isActive: true
  };

  await watchStore.saveWatch(watch);
  await client.sendMessage(chat.id._serialized, `Watch dibuat: ${watch.watchId}\nType: ${type}\nKeyword: "${keyword}"\nSchedule: ${schedule}\nDelivery: ${delivery}`);
};
