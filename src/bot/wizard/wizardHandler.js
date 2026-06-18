const config = require('../../config');
const jobManager = require('../../jobs/jobManager');
const { STATES, createSession, touch } = require('./wizardStateMachine');
const prompts = require('./wizardPrompts');
const parsers = require('./wizardParsers');
const { isWizardTrigger } = require('../../utils/text');
const { shouldAskDelivery } = require('../../services/security/privacyGuard');
const { validateProviderSelection } = require('../../engine/providers');
const localeStore = require('../../services/i18n/localeStore');
const { t } = require('../../services/i18n/i18n');
const { parseIdentifier } = require('../../services/pdf/identifierParser');
const identityService = require('../../services/identity/identityService');

const sessions = new Map();

function getSessionKey(chatId, userId) {
  return `${chatId}:${userId}`;
}

function getSession(chatId, userId) {
  return sessions.get(getSessionKey(chatId, userId));
}

function setSession(session) {
  sessions.set(getSessionKey(session.chatId, session.userId), session);
}

function clearSession(chatId, userId) {
  sessions.delete(getSessionKey(chatId, userId));
}

function isCancelMessage(text) {
  const lowered = String(text || '').trim().toLowerCase();
  return lowered === 'cancel' || lowered === 'batal';
}

async function handleWizard({ message, client, chat, forceStart }) {
  const chatId = chat.id._serialized;
  const { userPhone, userKey } = await identityService.getUserKey(message, client);
  const chatContext = await identityService.getChatContext(chat);
  const locale = await localeStore.getLocale(userKey);
  const promptSet = prompts.getPrompts(locale);
  const key = getSessionKey(chatId, userKey);
  const text = message.body || '';

  if (isCancelMessage(text)) {
    clearSession(chatId, userKey);
    await client.sendMessage(chatId, t(locale, 'wizard.cancelled'));
    return { handled: true };
  }

  let session = getSession(chatId, userKey);
  if (session && Date.now() - session.lastActive > config.wizardTimeoutMs) {
    clearSession(chatId, userKey);
    session = null;
    await client.sendMessage(chatId, t(locale, 'wizard.expired'));
  }

  if (!session) {
    if (!forceStart && !isWizardTrigger(text)) {
      return { handled: false };
    }
    session = createSession({ userId: userKey, chatId });
    session.state = STATES.ASK_INTENT;
    setSession(session);
    await client.sendMessage(chatId, promptSet.INTENT_PROMPT);
    return { handled: true };
  }

  touch(session);

  switch (session.state) {
    case STATES.ASK_INTENT: {
      const intent = parsers.parseIntent(text, 'general');
      if (!intent) {
        await client.sendMessage(chatId, t(locale, 'wizard.invalidChoice'));
        await client.sendMessage(chatId, promptSet.INTENT_PROMPT);
        return { handled: true };
      }
      if (intent === 'download') {
        session.data.intent = 'download';
        session.state = STATES.ASK_PDF_IDENTIFIER;
        setSession(session);
        await client.sendMessage(chatId, promptSet.PDF_PROMPT);
        return { handled: true };
      }
      session.data.type = intent;
      session.state = STATES.ASK_KEYWORD;
      setSession(session);
      await client.sendMessage(chatId, promptSet.KEYWORD_PROMPT);
      return { handled: true };
    }
    case STATES.ASK_PDF_IDENTIFIER: {
      if (parsers.isSkip(text)) {
        session.data.type = 'papers';
        session.data.intent = 'search';
        session.state = STATES.ASK_KEYWORD;
        setSession(session);
        await client.sendMessage(chatId, promptSet.KEYWORD_PROMPT);
        return { handled: true };
      }
      const parsed = parseIdentifier(text);
      if (!parsed || parsed.kind === 'UNKNOWN') {
        await client.sendMessage(chatId, t(locale, 'wizard.identifierInvalid'));
        await client.sendMessage(chatId, promptSet.PDF_PROMPT);
        return { handled: true };
      }
      session.data.intent = 'download';
      session.data.identifier = text.trim();
      session.data.parsedIdentifier = parsed;
      if (shouldAskDelivery(chat)) {
        session.state = STATES.ASK_DELIVERY;
        setSession(session);
        await client.sendMessage(chatId, promptSet.DELIVERY_PROMPT);
      } else {
        session.data.delivery = chat.isGroup ? 'group' : 'dm';
        session.state = STATES.CONFIRM;
        setSession(session);
        await client.sendMessage(
          chatId,
          t(locale, 'wizard.confirmDownload', {
            identifier: session.data.identifier,
            detected: `${parsed.kind} ${parsed.normalized || parsed.raw}`,
            delivery: session.data.delivery,
            confirmPrompt: promptSet.CONFIRM_PROMPT
          })
        );
      }
      return { handled: true };
    }
    case STATES.ASK_KEYWORD: {
      const keyword = String(text || '').trim();
      if (!keyword) {
        await client.sendMessage(chatId, t(locale, 'wizard.keywordEmpty'));
        await client.sendMessage(chatId, promptSet.KEYWORD_PROMPT);
        return { handled: true };
      }
      session.data.keyword = keyword;
      session.state = STATES.ASK_FORMAT;
      setSession(session);
      await client.sendMessage(chatId, promptSet.FORMAT_PROMPT);
      return { handled: true };
    }
    case STATES.ASK_FORMAT: {
      const format = parsers.parseFormat(text, config.outputFormatDefault);
      if (!format) {
        await client.sendMessage(chatId, t(locale, 'wizard.formatInvalid'));
        await client.sendMessage(chatId, promptSet.FORMAT_PROMPT);
        return { handled: true };
      }
      session.data.format = format;
      session.state = STATES.ASK_PROVIDER;
      setSession(session);
      await client.sendMessage(chatId, promptSet.PROVIDER_PROMPT);
      return { handled: true };
    }
    case STATES.ASK_PROVIDER: {
      const provider = parsers.parseProvider(text, 'auto');
      if (!provider) {
        await client.sendMessage(chatId, t(locale, 'wizard.providerInvalid'));
        await client.sendMessage(chatId, promptSet.PROVIDER_PROMPT);
        return { handled: true };
      }
      if (provider !== 'auto') {
        const validation = validateProviderSelection({ type: session.data.type, providerId: provider });
        if (!validation.ok) {
          await client.sendMessage(chatId, validation.error);
          await client.sendMessage(chatId, promptSet.PROVIDER_PROMPT);
          return { handled: true };
        }
      }
      session.data.provider = provider;
      if (shouldAskDelivery(chat)) {
        session.state = STATES.ASK_DELIVERY;
        setSession(session);
        await client.sendMessage(chatId, promptSet.DELIVERY_PROMPT);
      } else {
        session.data.delivery = chat.isGroup ? 'group' : 'dm';
        session.state = STATES.ASK_LIMIT;
        setSession(session);
        await client.sendMessage(chatId, promptSet.LIMIT_PROMPT);
      }
      return { handled: true };
    }
    case STATES.ASK_DELIVERY: {
      const delivery = parsers.parseDelivery(text, chat.isGroup ? config.groupDeliveryDefault : 'dm');
      if (!delivery) {
        await client.sendMessage(chatId, t(locale, 'wizard.deliveryInvalid'));
        await client.sendMessage(chatId, promptSet.DELIVERY_PROMPT);
        return { handled: true };
      }
      session.data.delivery = delivery;
      if (session.data.intent === 'download') {
        session.state = STATES.CONFIRM;
        setSession(session);
        const parsed = session.data.parsedIdentifier || {};
        await client.sendMessage(
          chatId,
          t(locale, 'wizard.confirmDownload', {
            identifier: session.data.identifier,
            detected: `${parsed.kind || 'UNKNOWN'} ${parsed.normalized || parsed.raw || ''}`.trim(),
            delivery,
            confirmPrompt: promptSet.CONFIRM_PROMPT
          })
        );
        return { handled: true };
      }
      session.state = STATES.ASK_LIMIT;
      setSession(session);
      await client.sendMessage(chatId, promptSet.LIMIT_PROMPT);
      return { handled: true };
    }
    case STATES.ASK_LIMIT: {
      const limit = parsers.parseLimit(text, config.resultLimitDefault);
      if (!limit || limit < 1 || limit > config.resultLimitMax) {
        await client.sendMessage(chatId, t(locale, 'wizard.limitInvalid', { max: config.resultLimitMax }));
        await client.sendMessage(chatId, promptSet.LIMIT_PROMPT);
        return { handled: true };
      }
      session.data.limit = limit;
      session.state = STATES.CONFIRM;
      setSession(session);
      await client.sendMessage(
        chatId,
        t(locale, 'wizard.confirmPrompt', {
          type: session.data.type,
          keyword: session.data.keyword,
          format: session.data.format,
          provider: session.data.provider,
          limit: session.data.limit,
          delivery: session.data.delivery,
          confirmPrompt: promptSet.CONFIRM_PROMPT
        })
      );
      return { handled: true };
    }
    case STATES.CONFIRM: {
      const answer = String(text || '').trim().toLowerCase();
      if (['ya', 'y', 'yes'].includes(answer)) {
        const isDownload = session.data.intent === 'download';
        const request = isDownload
          ? {
              jobType: 'DOWNLOAD_PAPER',
              userPhone,
              chatType: chatContext.chatType,
              groupHash: chatContext.groupHash || null,
              groupName: chatContext.groupName || '',
              chatId,
              isGroup: chat.isGroup,
              identifier: session.data.identifier,
              parsedIdentifier: session.data.parsedIdentifier,
              delivery: session.data.delivery || (chat.isGroup ? config.groupDeliveryDefault : 'dm'),
              provider: 'auto',
              metaOnly: false
            }
          : {
              userPhone,
              chatType: chatContext.chatType,
              groupHash: chatContext.groupHash || null,
              groupName: chatContext.groupName || '',
              chatId,
              isGroup: chat.isGroup,
              keyword: session.data.keyword,
              type: session.data.type,
              limit: session.data.limit,
              format: session.data.format,
              delivery: session.data.delivery || (chat.isGroup ? config.groupDeliveryDefault : 'dm'),
              aiMode: null,
              provider: session.data.provider || 'auto',
              providerFallback: session.data.provider === 'auto',
              page: 1,
              cursor: null,
              dedupe: 'smart',
              sort: 'relevance',
              jobType: 'SCRAPE',
              imageMode: session.data.type === 'images' ? 'meta' : undefined
            };
        let job;
        try {
          job = await jobManager.createJob({ request, client });
        } catch (err) {
          if (err && err.code === 'ACCESS_DENIED') {
            if (!err.silent) {
              await client.sendMessage(chatId, err.message);
            }
            clearSession(chatId, userKey);
            return { handled: true };
          }
          throw err;
        }
        if (isDownload) {
          await client.sendMessage(
            chatId,
            `✅ Paper job dibuat: ${job.jobId}\nIdentifier: ${session.data.parsedIdentifier.kind} ${session.data.parsedIdentifier.normalized || session.data.parsedIdentifier.raw}\nStatus: ${job.status}\nCek: !status ${job.jobId}`
          );
        } else {
          await client.sendMessage(
            chatId,
            t(locale, 'wizard.jobAck', {
              jobId: job.jobId,
              type: request.type,
              keyword: request.keyword,
              status: job.status
            })
          );
        }
        clearSession(chatId, userKey);
        return { handled: true };
      }
      if (['tidak', 'no', 'n'].includes(answer)) {
        clearSession(chatId, userKey);
        await client.sendMessage(chatId, t(locale, 'wizard.cancelled'));
        return { handled: true };
      }
      await client.sendMessage(chatId, t(locale, 'wizard.confirmRepeat'));
      return { handled: true };
    }
    default:
      clearSession(chatId, userKey);
      return { handled: false };
  }
}

module.exports = {
  handleWizard,
  hasActiveSession: (chatId, userKey) => {
    const session = getSession(chatId, userKey);
    if (!session) return false;
    if (Date.now() - session.lastActive > config.wizardTimeoutMs) {
      clearSession(chatId, userKey);
      return false;
    }
    return true;
  }
};
