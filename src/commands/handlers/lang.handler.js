const localeStore = require('../../services/i18n/localeStore');
const { t } = require('../../services/i18n/i18n');
const identityService = require('../../services/identity/identityService');

module.exports = async function langHandler({ message, client, chat, args }) {
  const locale = String(args._[0] || '').toLowerCase().trim();
  const { userKey } = await identityService.getUserKey(message, client);

  if (!locale || !['id', 'en'].includes(locale)) {
    const current = await localeStore.getLocale(userKey);
    await client.sendMessage(chat.id._serialized, `${t(current, 'lang.usage')}\nCurrent: ${current}`);
    return;
  }

  await localeStore.setLocale(userKey, locale);
  await client.sendMessage(chat.id._serialized, t(locale, 'lang.set', { locale }));
};
