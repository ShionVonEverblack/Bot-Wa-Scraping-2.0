const config = require('../../config');

const sessions = new Map();

function getKey(chatId, userId) {
  return `${chatId}:${userId}`;
}

function startSession({ chatId, userId, mode }) {
  const session = {
    chatId,
    userId,
    mode,
    lastActive: Date.now()
  };
  sessions.set(getKey(chatId, userId), session);
  return session;
}

function getSession(chatId, userId) {
  const session = sessions.get(getKey(chatId, userId));
  if (!session) return null;
  if (Date.now() - session.lastActive > config.menuTimeoutMs) {
    sessions.delete(getKey(chatId, userId));
    return null;
  }
  return session;
}

function touchSession(session) {
  session.lastActive = Date.now();
  sessions.set(getKey(session.chatId, session.userId), session);
}

function clearSession(chatId, userId) {
  sessions.delete(getKey(chatId, userId));
}

module.exports = {
  startSession,
  getSession,
  touchSession,
  clearSession
};
