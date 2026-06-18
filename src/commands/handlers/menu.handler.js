const { renderMenu, normalizeSection, findHowTopic } = require('../../bot/templates/menu');
const menuSession = require('../../bot/menu/menuSessionStore');
const jobStore = require('../../jobs/jobStore');
const watchStore = require('../../services/watch/watchStore');
const identityService = require('../../services/identity/identityService');

async function buildContext(userPhone) {
  const jobs = await jobStore.listJobsByUser(userPhone, 5);
  const activeJobs = jobs.filter((job) => ['QUEUED', 'RUNNING'].includes(job.status)).slice(0, 3);
  const watches = await watchStore.listWatchesByUser(userPhone);
  const lastJob = jobs[0] || null;
  const hasMoreForLastJob = lastJob && lastJob.pagination
    ? Boolean(lastJob.pagination.hasMore || lastJob.pagination.nextCursor)
    : false;
  return {
    activeJobs: activeJobs.map((job) => `${job.jobId} (${job.status})`),
    watchesCount: watches.length,
    lastJobId: lastJob ? lastJob.jobId : null,
    lastJobType: lastJob && lastJob.request ? lastJob.request.type : null,
    hasMoreForLastJob
  };
}

async function sendMenu({ client, chat, userPhone, userKey, section, topic, short }) {
  const mode = chat.isGroup ? 'group' : 'dm';
  const context = await buildContext(userPhone);
  const result = renderMenu({ section, mode, context, topic, short });
  const messages = result.messages || [];

  for (const message of messages) {
    await client.sendMessage(chat.id._serialized, message);
  }

  if (mode === 'dm') {
    if (!short) {
      const session = menuSession.getSession(chat.id._serialized, userKey) ||
        menuSession.startSession({ chatId: chat.id._serialized, userId: userKey, mode, page: result.page, actionMap: result.actionMap });
      menuSession.updateSession(session, { currentPage: result.page, actionMap: result.actionMap });
    }
  }
}

function parseExit(text) {
  const lowered = String(text || '').trim().toLowerCase();
  return ['skip', 'close', 'cancel', 'batal'].includes(lowered);
}

async function handleMenuReply({ message, client, chat }) {
  const { userPhone, userKey } = await identityService.getUserKey(message, client);
  const session = menuSession.getSession(chat.id._serialized, userKey);
  if (!session) return { handled: false };

  const text = (message.body || '').trim().toLowerCase();
  if (parseExit(text)) {
    menuSession.clearSession(chat.id._serialized, userKey);
    await client.sendMessage(chat.id._serialized, 'Menu closed.');
    return { handled: true };
  }

  if (text === 'home' || text === 'menu home') {
    await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
    return { handled: true };
  }

  if (text === 'back' || text === 'menu back') {
    const previous = menuSession.popHistory(session);
    if (previous) {
      if (previous === 'home') {
        await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
        return { handled: true };
      }
      if (previous.startsWith('section:')) {
        await sendMenu({ client, chat, userPhone, userKey, section: previous.replace('section:', '') });
        return { handled: true };
      }
      if (previous === 'how-index') {
        await sendMenu({ client, chat, userPhone, userKey, section: 'how' });
        return { handled: true };
      }
      if (previous.startsWith('how-topic:')) {
        await sendMenu({ client, chat, userPhone, userKey, section: 'how', topic: previous.replace('how-topic:', '') });
        return { handled: true };
      }
      await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
      return { handled: true };
    } else {
      await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
    }
    return { handled: true };
  }

  if (session.actionMap && session.actionMap[text]) {
    const action = session.actionMap[text];
    if (action.type === 'section') {
      menuSession.pushHistory(session, session.currentPage);
      await sendMenu({ client, chat, userPhone, userKey, section: action.section });
      return { handled: true };
    }
    if (action.type === 'how-topic') {
      menuSession.pushHistory(session, session.currentPage);
      await sendMenu({ client, chat, userPhone, userKey, section: 'how', topic: action.topic });
      return { handled: true };
    }
    if (action.type === 'how-index') {
      menuSession.pushHistory(session, session.currentPage);
      await sendMenu({ client, chat, userPhone, userKey, section: 'how' });
      return { handled: true };
    }
    if (action.type === 'home') {
      await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
      return { handled: true };
    }
    if (action.type === 'short') {
      await sendMenu({ client, chat, userPhone, userKey, section: 'home', short: true });
      return { handled: true };
    }
  }

  const maybeSection = normalizeSection(text);
  if (maybeSection) {
    menuSession.pushHistory(session, session.currentPage);
    await sendMenu({ client, chat, userPhone, userKey, section: maybeSection });
    return { handled: true };
  }

  if (session.currentPage && session.currentPage.startsWith('how')) {
    const topic = findHowTopic(text);
    if (topic) {
      menuSession.pushHistory(session, session.currentPage);
      await sendMenu({ client, chat, userPhone, userKey, section: 'how', topic });
      return { handled: true };
    }
  }

  return { handled: false };
}

function normalizeHowTopic(input) {
  if (!input) return null;
  return findHowTopic(input);
}

async function handleMenuCommand({ message, client, chat, args }) {
  const { userPhone, userKey } = await identityService.getUserKey(message, client);
  const first = args._[0] ? String(args._[0]).toLowerCase() : null;
  const second = args._[1] ? String(args._[1]).toLowerCase() : null;

  if (first === 'short') {
    await sendMenu({ client, chat, userPhone, userKey, section: 'home', short: true });
    return;
  }

  if (first === 'full') {
    if (chat.isGroup) {
      await sendMenu({ client, chat, userPhone, userKey, section: 'home', short: true });
      return;
    }
    await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
    return;
  }

  if (first === 'home') {
    await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
    return;
  }

  if (first === 'back') {
    const session = menuSession.getSession(chat.id._serialized, userKey);
    if (session) {
      const previous = menuSession.popHistory(session);
      if (previous) {
        if (previous === 'home') {
          await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
          return;
        }
        if (previous.startsWith('section:')) {
          await sendMenu({ client, chat, userPhone, userKey, section: previous.replace('section:', '') });
          return;
        }
        if (previous === 'how-index') {
          await sendMenu({ client, chat, userPhone, userKey, section: 'how' });
          return;
        }
        if (previous.startsWith('how-topic:')) {
          await sendMenu({ client, chat, userPhone, userKey, section: 'how', topic: previous.replace('how-topic:', '') });
          return;
        }
        await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
        return;
      }
    }
    await sendMenu({ client, chat, userPhone, userKey, section: 'home' });
    return;
  }

  if (first === 'how') {
    const topic = normalizeHowTopic(second);
    const session = menuSession.getSession(chat.id._serialized, userKey);
    if (session) menuSession.pushHistory(session, session.currentPage);
    await sendMenu({ client, chat, userPhone, userKey, section: 'how', topic });
    return;
  }

  const section = normalizeSection(first);
  const session = menuSession.getSession(chat.id._serialized, userKey);
  if (session && section) menuSession.pushHistory(session, session.currentPage);
  await sendMenu({ client, chat, userPhone, userKey, section });
}

async function handleHowCommand({ message, client, chat, args }) {
  const { userPhone, userKey } = await identityService.getUserKey(message, client);
  const topic = normalizeHowTopic(args._[0]);
  await sendMenu({ client, chat, userPhone, userKey, section: 'how', topic });
}

const menuHandler = async function menuHandler({ message, client, chat, args }) {
  await handleMenuCommand({ message, client, chat, args });
};

menuHandler.handleMenuReply = handleMenuReply;
menuHandler.handleHowCommand = handleHowCommand;

module.exports = menuHandler;
