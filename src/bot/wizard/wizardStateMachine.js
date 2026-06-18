const STATES = {
  IDLE: 'IDLE',
  ASK_INTENT: 'ASK_INTENT',
  ASK_KEYWORD: 'ASK_KEYWORD',
  ASK_PDF_IDENTIFIER: 'ASK_PDF_IDENTIFIER',
  ASK_FORMAT: 'ASK_FORMAT',
  ASK_PROVIDER: 'ASK_PROVIDER',
  ASK_DELIVERY: 'ASK_DELIVERY',
  ASK_LIMIT: 'ASK_LIMIT',
  CONFIRM: 'CONFIRM',
  SUBMIT_JOB: 'SUBMIT_JOB',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
  ERROR: 'ERROR'
};

function createSession({ userId, chatId }) {
  return {
    userId,
    chatId,
    state: STATES.IDLE,
    data: {},
    lastActive: Date.now()
  };
}

function touch(session) {
  session.lastActive = Date.now();
  return session;
}

module.exports = {
  STATES,
  createSession,
  touch
};
