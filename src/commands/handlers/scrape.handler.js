const config = require('../../config');
const jobManager = require('../../jobs/jobManager');
const {
  normalizeType,
  normalizeFormat,
  normalizeDelivery,
  normalizeDedupe,
  normalizeSort,
  parseLimit
} = require('../../utils/validators');
const { validateProviderSelection } = require('../../engine/providers');
const { parseIdentifier } = require('../../services/pdf/identifierParser');
const identityService = require('../../services/identity/identityService');

function parseBool(value, fallback) {
  if (value === undefined) return fallback;
  const lowered = String(value).toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(lowered)) return true;
  if (['false', '0', 'no', 'n'].includes(lowered)) return false;
  return fallback;
}

function normalizeImageMode(value) {
  if (!value) return null;
  const lowered = String(value).toLowerCase();
  if (['meta', 'metadata'].includes(lowered)) return 'meta';
  if (['files', 'file'].includes(lowered)) return 'files';
  if (['both', 'all'].includes(lowered)) return 'both';
  return null;
}

function formatAck(job, request) {
  return `Job dibuat: ${job.jobId}\nType: ${request.type}\nKeyword: "${request.keyword}"\nStatus: ${job.status}\nCek: !status ${job.jobId}`;
}

module.exports = async function scrapeHandler({ message, client, chat, args }) {
  const { userPhone } = await identityService.getUserKey(message, client);
  const chatContext = await identityService.getChatContext(chat);
  const keyword = args._.join(' ').trim();
  if (!keyword) {
    await client.sendMessage(chat.id._serialized, 'Keyword kosong. Contoh: !scrape \"machine learning\" --type papers');
    return;
  }

  const rawType = args.type || args.t;
  const parsedType = normalizeType(rawType);
  const type = parsedType || (!rawType ? 'general' : null);

  const rawFormat = args.format || args.f;
  const parsedFormat = normalizeFormat(rawFormat);
  const format = parsedFormat || (!rawFormat ? config.outputFormatDefault : null);

  const rawLimit = args.limit || args.l;
  const parsedLimit = parseLimit(rawLimit || config.resultLimitDefault, config.resultLimitMax);
  const limit = parsedLimit || (!rawLimit ? config.resultLimitDefault : null);

  const rawDelivery = args.delivery || args.d;
  const parsedDelivery = normalizeDelivery(rawDelivery);
  const delivery = parsedDelivery || (!rawDelivery ? (chat.isGroup ? config.groupDeliveryDefault : 'dm') : null);
  const aiMode = args.ai === 'summary' || args.ai === true ? 'summary' : null;
  const provider = (args.provider || '').toString().toLowerCase() || 'auto';
  const providerFallback = parseBool(args.providerFallback, provider === 'auto');
  const page = args.page ? Number.parseInt(args.page, 10) : 1;
  const cursor = args.cursor ? String(args.cursor) : null;
  const dedupe = normalizeDedupe(args.dedupe) || 'smart';
  const sort = normalizeSort(args.sort) || 'relevance';
  const imageModeArg = args['image-mode'] || args.imageMode;
  const imageMode = normalizeImageMode(imageModeArg);
  const downloadImages = parseBool(args.download || args['download-images'], null);
  const imageModeResolved = downloadImages === null
    ? (imageMode || 'meta')
    : downloadImages
      ? 'files'
      : 'meta';
  const maxImageMb = args['max-image-mb'] ? Number.parseInt(args['max-image-mb'], 10) : null;
  const maxTotalImageMb = args['max-total-mb'] ? Number.parseInt(args['max-total-mb'], 10) : null;
  const safeMode = parseBool(args.safe, config.safeModeDefault);

  if (!type) {
    await client.sendMessage(chat.id._serialized, 'Type tidak valid. Pilih: images, papers, datasets, general.');
    return;
  }

  if (!format) {
    await client.sendMessage(chat.id._serialized, 'Format tidak valid. Pilih: json, jsonl, csv, tsv, html, excel, sql, txt.');
    return;
  }

  if (!limit) {
    await client.sendMessage(chat.id._serialized, `Limit tidak valid. Gunakan 1-${config.resultLimitMax}.`);
    return;
  }

  if (!delivery) {
    await client.sendMessage(chat.id._serialized, 'Delivery tidak valid. Pilih: dm atau group.');
    return;
  }

  if (Number.isNaN(page) || page < 1) {
    await client.sendMessage(chat.id._serialized, 'Page tidak valid. Gunakan angka >= 1.');
    return;
  }

  if (provider !== 'auto') {
    const validation = validateProviderSelection({ type, providerId: provider });
    if (!validation.ok) {
      await client.sendMessage(chat.id._serialized, validation.error);
      return;
    }
  }

  if (!dedupe) {
    await client.sendMessage(chat.id._serialized, 'Dedupe tidak valid. Pilih: off, exact, smart.');
    return;
  }

  if (!sort) {
    await client.sendMessage(chat.id._serialized, 'Sort tidak valid. Pilih: relevance, recency, citations.');
    return;
  }

  if (type === 'images' && imageModeArg && !imageMode) {
    await client.sendMessage(chat.id._serialized, 'Image mode tidak valid. Pilih: meta, files, both.');
    return;
  }
  if (type === 'images' && maxImageMb !== null && (Number.isNaN(maxImageMb) || maxImageMb <= 0)) {
    await client.sendMessage(chat.id._serialized, 'max-image-mb tidak valid. Gunakan angka > 0.');
    return;
  }
  if (type === 'images' && maxTotalImageMb !== null && (Number.isNaN(maxTotalImageMb) || maxTotalImageMb <= 0)) {
    await client.sendMessage(chat.id._serialized, 'max-total-mb tidak valid. Gunakan angka > 0.');
    return;
  }

  const identifier = type === 'papers' ? parseIdentifier(keyword) : null;
  const shouldDownload =
    type === 'papers' &&
    identifier &&
    identifier.kind &&
    !['UNKNOWN', 'ISSN', 'ISBN', 'URN', 'CONF_ID'].includes(identifier.kind);

  const request = {
    userPhone,
    chatType: chatContext.chatType,
    groupHash: chatContext.groupHash || null,
    groupName: chatContext.groupName || '',
    chatId: chat.id._serialized,
    isGroup: chat.isGroup,
    keyword,
    type,
    limit,
    format,
    delivery,
    aiMode,
    provider,
    providerFallback,
    page,
    cursor,
    dedupe,
    sort,
    safeMode,
    imageMode: type === 'images' ? imageModeResolved : undefined,
    maxImageMb: type === 'images' ? maxImageMb : undefined,
    maxTotalImageMb: type === 'images' ? maxTotalImageMb : undefined,
    jobType: shouldDownload ? 'DOWNLOAD_PAPER' : 'SCRAPE',
    identifier: shouldDownload ? keyword : null,
    parsedIdentifier: shouldDownload ? identifier : null,
    metaOnly: String(args['meta-only'] || args.metaOnly || '').toLowerCase() === 'true'
  };

  let job;
  try {
    job = await jobManager.createJob({ request, client });
  } catch (err) {
    if (err && err.code === 'ACCESS_DENIED') {
      if (!err.silent) {
        await client.sendMessage(chat.id._serialized, err.message);
      }
      return;
    }
    throw err;
  }
  let ack = formatAck(job, request);
  if (shouldDownload) {
    ack += '\nMode: Download PDF (auto-detect identifier)';
  }
  if (chat.isGroup && delivery === 'dm') {
    ack += '\nHasil akan dikirim ke DM.';
  }
  await client.sendMessage(chat.id._serialized, ack);
};
