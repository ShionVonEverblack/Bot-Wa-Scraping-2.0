const config = require('../../config');

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'with', 'by', 'at', 'from', 'about', 'into', 'over', 'after', 'before'
]);

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .filter((token) => token && !STOPWORDS.has(token));
}

function jaccardSimilarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function normalizeUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    const cleanParams = new URLSearchParams(url.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((param) => cleanParams.delete(param));
    url.search = cleanParams.toString();
    return `${url.origin}${url.pathname}`.toLowerCase();
  } catch (err) {
    return String(value).split('?')[0].toLowerCase();
  }
}

function getIdentityKey(type, item) {
  if (type === 'papers') {
    if (item.doi) return `doi:${String(item.doi).toLowerCase()}`;
    if (item.url) return `url:${normalizeUrl(item.url)}`;
    const titleKey = normalizeText(item.title);
    const year = item.year || '';
    const author = (item.authors && item.authors[0]) || '';
    return `title:${titleKey}|year:${year}|author:${normalizeText(author)}`;
  }

  if (type === 'images') {
    if (item.url) return `url:${normalizeUrl(item.url)}`;
    return `title:${normalizeText(item.title)}|author:${normalizeText(item.author)}|source:${item.source}`;
  }

  if (type === 'datasets') {
    if (item.url) return `url:${normalizeUrl(item.url)}|platform:${normalizeText(item.platform)}`;
    return `title:${normalizeText(item.title)}|platform:${normalizeText(item.platform)}`;
  }

  if (type === 'general') {
    if (item.url) return `url:${normalizeUrl(item.url)}`;
    return `title:${normalizeText(item.title)}`;
  }

  return `title:${normalizeText(item.title)}`;
}

function dedupeItems({ type, items, mode = 'smart', threshold = config.dedupeSimilarityThreshold }) {
  if (mode === 'off') {
    return { items, removed: 0, threshold };
  }

  const result = [];
  const seenKeys = new Set();
  const seenTokens = [];
  let removed = 0;

  for (const item of items) {
    const key = getIdentityKey(type, item);
    if (mode === 'exact') {
      if (seenKeys.has(key)) {
        removed += 1;
        continue;
      }
      seenKeys.add(key);
      result.push(item);
      continue;
    }

    if (seenKeys.has(key)) {
      removed += 1;
      continue;
    }

    const tokens = tokenize(item.title || item.snippet || '');
    let isDup = false;
    for (const prior of seenTokens) {
      const similarity = jaccardSimilarity(tokens, prior.tokens);
      if (similarity >= threshold) {
        isDup = true;
        break;
      }
    }
    if (isDup) {
      removed += 1;
      continue;
    }

    seenKeys.add(key);
    seenTokens.push({ key, tokens });
    result.push(item);
  }

  return { items: result, removed, threshold };
}

module.exports = {
  dedupeItems,
  getIdentityKey,
  normalizeText,
  normalizeUrl,
  tokenize,
  jaccardSimilarity
};
