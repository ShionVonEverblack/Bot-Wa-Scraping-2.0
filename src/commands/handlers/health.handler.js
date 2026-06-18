const config = require('../../config');
const readyGate = require('../../services/monitor/readyGate');
const identityService = require('../../services/identity/identityService');
const accessControl = require('../../services/security/accessControl');

module.exports = async function healthHandler({ message, client, chat }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const isAdmin = accessControl.isAdmin(userPhone);
  const botId = client.info && client.info.wid ? client.info.wid._serialized : null;
  const mentioned = chat.isGroup && botId && (message.mentionedIds || []).includes(botId);

  if (chat.isGroup && !mentioned && !isAdmin) {
    return;
  }

  let state = 'unknown';
  try {
    state = await client.getState();
  } catch (err) {
    state = 'getState_failed';
  }

  const snapshot = readyGate.snapshot();
  const uptimeSec = Math.floor(process.uptime());
  const last = snapshot.lastEvents || {};

  const lines = [
    '*Health*',
    `readyGate: ${snapshot.ready} (${snapshot.readyReason || 'n/a'})`,
    `state: ${state}`,
    `uptime: ${uptimeSec}s`,
    `queue: ${snapshot.queueLength}`,
    `messages: in=${snapshot.messagesReceived}, ignored=${snapshot.messagesIgnored}, queued=${snapshot.messagesQueued}`,
    `restarts(15m): ${snapshot.restartCountWindow}`,
    `last events: auth=${last.AUTHENTICATED ? new Date(last.AUTHENTICATED).toISOString() : '-'} | ready=${last.READY_EVENT ? new Date(last.READY_EVENT).toISOString() : '-'} | state=${last.CHANGE_STATE ? new Date(last.CHANGE_STATE).toISOString() : '-'}`
  ];

  await client.sendMessage(chat.id._serialized, lines.join('\n'));
};
