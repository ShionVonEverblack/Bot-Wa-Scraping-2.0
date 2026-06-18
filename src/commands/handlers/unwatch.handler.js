const watchStore = require('../../services/watch/watchStore');
const identityService = require('../../services/identity/identityService');

module.exports = async function unwatchHandler({ message, client, chat, args }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const watchId = (args._[0] || '').trim();
  if (!watchId) {
    await client.sendMessage(chat.id._serialized, 'Masukkan watchId. Contoh: !unwatch W12345');
    return;
  }

  const watch = await watchStore.getWatch(watchId);
  if (!watch) {
    await client.sendMessage(chat.id._serialized, 'Watch tidak ditemukan.');
    return;
  }

  if (watch.userPhone !== userPhone) {
    await client.sendMessage(chat.id._serialized, 'Kamu tidak punya akses ke watch ini.');
    return;
  }

  await watchStore.deleteWatch(watchId);
  await client.sendMessage(chat.id._serialized, `Watch ${watchId} dihapus.`);
};
