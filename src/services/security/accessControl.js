const config = require('../../config');
const { normalizePhone } = require('../identity/phone');

function normalizeList(list) {
  return (list || []).map((item) => normalizePhone(item)).filter(Boolean);
}

function isAllowed({ chatId, userPhone, isGroup }) {
  const denyPhones = normalizeList(config.denyUserPhones);
  const allowPhones = normalizeList(config.allowUserPhones);
  const normalizedPhone = userPhone ? normalizePhone(userPhone) : null;

  if (normalizedPhone && denyPhones.includes(normalizedPhone)) {
    return { allowed: false, reason: 'user_denied' };
  }

  if (isGroup && chatId && config.denyGroupIds.includes(chatId)) {
    return { allowed: false, reason: 'group_denied' };
  }

  if (allowPhones.length && (!normalizedPhone || !allowPhones.includes(normalizedPhone))) {
    return { allowed: false, reason: 'user_not_allowed' };
  }

  if (isGroup && config.allowGroupIds.length && chatId && !config.allowGroupIds.includes(chatId)) {
    return { allowed: false, reason: 'group_not_allowed' };
  }

  return { allowed: true };
}

function isAdmin(userPhone) {
  const normalized = normalizePhone(userPhone);
  if (!normalized) return false;
  const admins = normalizeList(config.adminPhones);
  return admins.includes(normalized);
}

module.exports = {
  isAllowed,
  isAdmin
};
