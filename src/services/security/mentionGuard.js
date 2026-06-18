const config = require('../../config');

async function shouldRespond({ message, chat, isCommand, commandName, botId, mentioned }) {
  if (!chat.isGroup) return true;

  if (isCommand) {
    if (['menu', 'how', 'help'].includes(commandName)) return true;
    if (config.groupAllowCommands) return true;
  }

  if (config.groupRequireMention && (botId || mentioned)) {
    if (mentioned) return true;
    const mentions = message.mentionedIds || [];
    if (mentions.includes(botId)) return true;
  }

  if (config.groupRequireReply && message.hasQuotedMsg) {
    try {
      const quoted = await message.getQuotedMessage();
      if (quoted && quoted.fromMe) return true;
    } catch (err) {
      return false;
    }
  }

  return false;
}

module.exports = {
  shouldRespond
};
