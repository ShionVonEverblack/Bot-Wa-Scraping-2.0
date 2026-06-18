const { route, parseCommand } = require('../commands/router');
const { handleWizard, hasActiveSession } = require('./wizard/wizardHandler');
const { startsWithCommand } = require('../utils/text');
const mentionGuard = require('../services/security/mentionGuard');
const rateLimiter = require('../services/security/rateLimiter');
const aiService = require('../services/ai/aiService');
const accessControl = require('../services/security/accessControl');
const identityService = require('../services/identity/identityService');
const menuHandler = require('../commands/handlers/menu.handler');
const menuSession = require('./menu/menuSessionStore');
const logger = require('../services/monitor/logger');
const readyGate = require('../services/monitor/readyGate');
const prettyInboundLogger = require('../services/monitor/prettyInboundLogger');

function stripMentions(text) {
  return String(text || '').replace(/@\S+/g, '').trim();
}

function attachMessageHandler(client) {
  const processMessage = async ({ message, chat, queued }) => {
    const text = message.body || '';
    const isCommand = startsWithCommand(text);
    const parsed = isCommand ? parseCommand(text) : null;
    const commandName = parsed ? parsed.command : null;
    const botWid = client.info && client.info.wid ? client.info.wid : null;
    const botId = botWid ? botWid._serialized : null;
    const botNumber = botWid ? botWid.user : null;
    const mentionedById = chat.isGroup && botId && (message.mentionedIds || []).includes(botId);
    const mentionedByText = chat.isGroup && botNumber ? text.includes(`@${botNumber}`) : false;
    const mentioned = Boolean(mentionedById || mentionedByText);
    const { userPhone, userKey } = await identityService.getUserKey(message, client);
    const chatContext = await identityService.getChatContext(chat);

    const access = accessControl.isAllowed({ chatId: chat.id._serialized, userPhone, isGroup: chat.isGroup });
    if (!access.allowed) {
      logger.warn('MESSAGE_IGNORED', {
        reason: 'ACCESS_DENIED',
        userPhone,
        chatType: chatContext.chatType,
        groupHash: chatContext.groupHash
      });
      readyGate.recordIgnore('ACCESS_DENIED');
      return;
    }

    const canRespond = await mentionGuard.shouldRespond({ message, chat, isCommand, commandName, botId, mentioned });
    if (!canRespond) {
      logger.warn('MESSAGE_IGNORED', {
        reason: 'NOT_MENTIONED_IN_GROUP',
        userPhone,
        chatType: chatContext.chatType,
        groupHash: chatContext.groupHash
      });
      readyGate.recordIgnore('NOT_MENTIONED_IN_GROUP');
      return;
    }

    const wizardActive = hasActiveSession(chat.id._serialized, userKey);
    const menuActive = menuSession.getSession(chat.id._serialized, userKey);
    if (!wizardActive && !menuActive) {
      const cooldown = rateLimiter.checkCooldown(userKey);
      if (!cooldown.ok) {
        logger.warn('MESSAGE_IGNORED', {
          reason: 'COOLDOWN',
          userPhone,
          chatType: chatContext.chatType,
          groupHash: chatContext.groupHash
        });
        readyGate.recordIgnore('COOLDOWN');
        await client.sendMessage(chat.id._serialized, `Tunggu ${Math.ceil(cooldown.retryInMs / 1000)} detik sebelum request berikutnya.`);
        return;
      }
    }

    if (isCommand) {
      await route({ message, client, chat });
      return;
    }

    const menuReply = await menuHandler.handleMenuReply({ message, client, chat });
    if (menuReply && menuReply.handled) {
      return;
    }

    const wizardResult = await handleWizard({ message, client, chat, forceStart: mentioned });
    if (wizardResult && wizardResult.handled) {
      return;
    }

    if (chat.isGroup && mentioned) {
      const prompt = stripMentions(text);
      if (!prompt) {
        await client.sendMessage(chat.id._serialized, 'Halo! Tulis pertanyaan setelah mention bot, atau ketik `/menu` untuk daftar fitur.');
        return;
      }
      try {
        const reply = await aiService.chat(prompt);
        await client.sendMessage(chat.id._serialized, reply || 'Maaf, belum ada jawaban.');
      } catch (err) {
        await client.sendMessage(chat.id._serialized, err && err.message ? err.message : 'AI gagal merespon.');
      }
    }

    if (!queued) {
      logger.info('MESSAGE_PROCESSED', {
        userPhone,
        chatType: chatContext.chatType,
        groupHash: chatContext.groupHash,
        command: commandName || null
      });
    }
  };

  readyGate.setFlushHandler(async ({ message, chat }) => processMessage({ message, chat, queued: true }));

  client.on('message', async (message) => {
    if (message.fromMe) return;

    const chat = await message.getChat();
    const chatContext = await identityService.getChatContext(chat);
    const { userPhone } = await identityService.getUserKey(message, client);
    prettyInboundLogger.printInboundPretty({
      userPhone,
      message,
      chatContext
    });
    const text = message.body || '';
    logger.info('MESSAGE_IN', {
      userPhone,
      chatType: chatContext.chatType,
      groupHash: chatContext.groupHash,
      body: text
    });
    readyGate.recordReceive();
    if (!readyGate.isReady()) {
      readyGate.enqueue({ message, chat });
      logger.warn('MESSAGE_IGNORED', {
        reason: 'NOT_READY',
        userPhone,
        chatType: chatContext.chatType,
        groupHash: chatContext.groupHash
      });
      readyGate.recordIgnore('NOT_READY');
      return;
    }

    await processMessage({ message, chat, queued: false });
  });
}

module.exports = {
  attachMessageHandler
};
