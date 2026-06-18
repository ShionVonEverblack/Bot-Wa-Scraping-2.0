const config = require('../../config');

const sessions = new Map();

function getKey(chatId, userId) {
  return `${chatId}:${userId}`;
}

function startSession({ chatId, userId, mode, page, actionMap }) {
  const session = {
    chatId,
    userId,
    mode,
    currentPage: page || 'home',
    history: [],
    actionMap: actionMap || {},
    lastShownAt: Date.now()
  };
  sessions.set(getKey(chatId, userId), session);
  return session;
}

function getSession(chatId, userId) {
  const session = sessions.get(getKey(chatId, userId));
  if (!session) return null;
  if (Date.now() - session.lastShownAt > config.menuTimeoutMs) {
    sessions.delete(getKey(chatId, userId));
    return null;
  }
  return session;
}

function touchSession(session) {
  session.lastShownAt = Date.now();
  sessions.set(getKey(session.chatId, session.userId), session);
}

function updateSession(session, updates) {
  Object.assign(session, updates);
  touchSession(session);
  return session;
}

function pushHistory(session, page) {
  if (!page || page === session.currentPage) return;
  session.history = session.history || [];
  session.history.push(session.currentPage);
  if (session.history.length > 10) session.history.shift();
}

function popHistory(session) {
  if (!session.history || !session.history.length) return null;
  return session.history.pop();
}

function clearSession(chatId, userId) {
  sessions.delete(getKey(chatId, userId));
}

module.exports = {
  startSession,
  getSession,
  touchSession,
  updateSession,
  pushHistory,
  popHistory,
  clearSession
};
