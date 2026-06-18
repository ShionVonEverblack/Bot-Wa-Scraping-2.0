const path = require('path');
const crypto = require('crypto');
const config = require('../../config');
const { ensureDir, readJsonSafe, writeJson } = require('../../utils/fsUtil');
const { normalizePhone, jidToPhone } = require('./phone');

const CACHE_FILE = path.join(config.cacheDir, 'identityMap.json');
const USER_TTL_MS = 24 * 60 * 60 * 1000;

const cacheState = {
  loaded: false,
  users: new Map(),
  groups: new Map(),
  phones: new Map()
};

function hashId(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function buildGroupToken(groupId) {
  if (config.logGroupIdMode === 'short') {
    return hashId(groupId).slice(0, 12);
  }
  return hashId(groupId);
}

async function loadCache() {
  if (cacheState.loaded) return;
  await ensureDir(config.cacheDir);
  const data = (await readJsonSafe(CACHE_FILE)) || {};
  if (data.users) {
    Object.entries(data.users).forEach(([key, value]) => {
      cacheState.users.set(key, value);
    });
  }
  if (data.groups) {
    Object.entries(data.groups).forEach(([key, value]) => {
      cacheState.groups.set(key, value);
    });
  }
  if (data.phones) {
    Object.entries(data.phones).forEach(([key, value]) => {
      cacheState.phones.set(key, value);
    });
  }
  cacheState.loaded = true;
}

async function saveCache() {
  const payload = {
    users: Object.fromEntries(cacheState.users.entries()),
    groups: Object.fromEntries(cacheState.groups.entries()),
    phones: Object.fromEntries(cacheState.phones.entries())
  };
  await ensureDir(config.cacheDir);
  await writeJson(CACHE_FILE, payload);
}

function rememberUser(jid, phone) {
  if (!jid || !phone) return;
  const key = hashId(jid);
  cacheState.users.set(key, { phone, ts: Date.now() });
  cacheState.phones.set(phone, { jid, ts: Date.now() });
}

function rememberGroup(chat, extras) {
  if (!chat || !chat.id || !chat.id._serialized) return null;
  const groupId = chat.id._serialized;
  const groupHash = buildGroupToken(groupId);
  cacheState.groups.set(groupHash, {
    id: groupId,
    name: chat.name || chat.subject || '',
    description: extras && extras.groupDescription ? extras.groupDescription : '',
    participantCount: extras && extras.participantCount !== undefined ? extras.participantCount : null,
    ts: Date.now()
  });
  return groupHash;
}

function pruneExpiredUsers() {
  const now = Date.now();
  for (const [key, value] of cacheState.users.entries()) {
    if (!value || !value.ts || now - value.ts > USER_TTL_MS) {
      cacheState.users.delete(key);
    }
  }
}

async function getUserPhone(message, client) {
  await loadCache();
  pruneExpiredUsers();
  const rawId = message.author || message.from || '';
  let phone = jidToPhone(rawId);

  if (!phone) {
    const cached = cacheState.users.get(hashId(rawId));
    if (cached && cached.phone) {
      return cached.phone;
    }
  }

  if (!phone) {
    try {
      const contact = await message.getContact();
      if (contact) {
        phone = normalizePhone(contact.number || contact.id && contact.id.user);
      }
    } catch (err) {
      // ignore
    }
  }

  if (!phone && client && rawId) {
    try {
      const contact = await client.getContactById(rawId);
      if (contact) {
        phone = normalizePhone(contact.number || contact.id && contact.id.user);
      }
    } catch (err) {
      // ignore
    }
  }

  if (phone) {
    rememberUser(rawId, phone);
    await saveCache();
  }

  return phone || null;
}

async function getUserKey(message, client) {
  const phone = await getUserPhone(message, client);
  if (phone) return { userPhone: phone, userKey: phone };
  const rawId = message.author || message.from || 'unknown';
  return { userPhone: null, userKey: `unknown:${hashId(rawId).slice(0, 12)}` };
}

async function getChatContext(chat) {
  await loadCache();
  const chatType = chat.isGroup ? 'group' : 'dm';
  if (!chat.isGroup) return { chatType };
  let participantCount = null;
  let groupDescription = null;
  try {
    participantCount = Array.isArray(chat.participants) ? chat.participants.length : null;
  } catch (err) {
    participantCount = null;
  }
  try {
    groupDescription = chat.description || null;
  } catch (err) {
    groupDescription = null;
  }
  const groupTitle = chat.name || chat.subject || 'Unknown Group';
  const groupHash = rememberGroup(chat, { groupDescription, participantCount });
  await saveCache();
  return {
    chatType,
    groupHash,
    groupName: groupTitle,
    groupTitle,
    participantCount,
    groupDescription
  };
}

async function resolveChatIdForDelivery({ chatType, userPhone, groupHash, client }) {
  await loadCache();
  if (chatType === 'group') {
    if (!groupHash) return null;
    const entry = cacheState.groups.get(groupHash);
    return entry ? entry.id : null;
  }
  if (!userPhone) return null;
  const normalized = normalizePhone(userPhone) || userPhone;
  const cached = cacheState.phones.get(normalized);
  if (cached && cached.jid) return cached.jid;
  if (!client || !client.getNumberId) return null;
  try {
    const result = await client.getNumberId(normalized);
    if (result && result._serialized) {
      cacheState.phones.set(normalized, { jid: result._serialized, ts: Date.now() });
      await saveCache();
      return result._serialized;
    }
  } catch (err) {
    return null;
  }
  return null;
}

function hashGroupId(groupId) {
  if (!groupId) return null;
  return buildGroupToken(groupId);
}

module.exports = {
  normalizePhone,
  getUserPhone,
  getUserKey,
  getChatContext,
  resolveChatIdForDelivery,
  hashGroupId
};
