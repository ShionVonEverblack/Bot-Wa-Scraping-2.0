module.exports = async function settingsHandler({ client, chat }) {
  const message = `*Settings*\nDefault settings are managed in .env for now.\nComing soon: user-specific defaults.`;
  await client.sendMessage(chat.id._serialized, message);
};
