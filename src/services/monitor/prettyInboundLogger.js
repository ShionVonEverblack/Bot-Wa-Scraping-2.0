const config = require('../../config');
const { displayPhone } = require('../identity/phone');
const { sanitizeLogObject } = require('./logSanitizer');

function truncateText(text, maxChars) {
  if (!text) return '';
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 3))}...`;
}

function buildBodyPreview(message) {
  const hasText = Boolean(message && message.body && String(message.body).trim());
  const hasMedia = Boolean(message && message.hasMedia);
  if (!config.logInboundIncludeBody) {
    if (hasMedia) return '[media]';
    if (hasText) return '[text]';
    return '[empty]';
  }

  if (hasText) {
    return truncateText(String(message.body).trim(), config.logPrettyMaxChars);
  }

  if (hasMedia) {
    const mimeType = message._data && message._data.mimetype ? message._data.mimetype : '';
    return mimeType ? `[media:${mimeType}]` : '[media]';
  }

  return '[empty]';
}

function buildLocation(chatContext) {
  if (!chatContext || chatContext.chatType !== 'group') return 'DM';
  const title = chatContext.groupTitle || chatContext.groupName || 'Unknown Group';
  const count = chatContext.participantCount !== null && chatContext.participantCount !== undefined
    ? chatContext.participantCount
    : '?';
  const description = chatContext.groupDescription ? ` | ${chatContext.groupDescription}` : '';
  return `GRUP: ${title} (${count})${description}`;
}

function printInboundPretty({ userPhone, message, chatContext }) {
  if (!config.logInboundPretty) return;
  const safePhone = userPhone ? (config.logMaskPhone ? displayPhone(userPhone) : userPhone) : 'unknown';
  const messageText = buildBodyPreview(message);
  const location = buildLocation(chatContext);

  const lines = [
    `\ud83d\udc64 Dari: ${safePhone}`,
    `\ud83d\udcac Isi: ${messageText || '[empty]'}`,
    `\ud83d\udccd Lokasi: ${location}`
  ];
  const safeLines = sanitizeLogObject(lines).map((line) => String(line));
  console.log(safeLines.join('\n'));
}

module.exports = {
  printInboundPretty
};
