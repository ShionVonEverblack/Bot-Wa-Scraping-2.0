const watchStore = require('../../services/watch/watchStore');
const identityService = require('../../services/identity/identityService');

module.exports = async function watchesHandler({ message, client, chat }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const watches = await watchStore.listWatchesByUser(userPhone);
  if (!watches.length) {
    await client.sendMessage(chat.id._serialized, 'Belum ada watch aktif.');
    return;
  }

  const lines = watches.map((watch) => `${watch.watchId} | ${watch.type} | ${watch.schedule} | ${watch.keyword}`);
  await client.sendMessage(chat.id._serialized, `Watch aktif:\n${lines.join('\n')}`);
};
