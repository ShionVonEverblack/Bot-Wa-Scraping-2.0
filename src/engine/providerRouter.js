const config = require('../config');
const { detectDoi } = require('../services/pdf/doiDetector');
const {
  getProvidersByType,
  getProviderById,
  getProviderKeyStatus,
  isProviderEnabled
} = require('./providers');

function createProviderError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function containsAny(text, words) {
  const lowered = String(text || '').toLowerCase();
  return words.some((word) => lowered.includes(word));
}

function looksLikeArxiv(text) {
  const lowered = String(text || '').toLowerCase();
  if (lowered.includes('arxiv:')) return true;
  return /\b\d{4}\.\d{4,5}(v\d+)?\b/.test(lowered);
}

function hasFieldHint(text, field) {
  return String(text || '').toLowerCase().includes(`${field}:`);
}

function looksLikeEntity(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return false;
  if (cleaned.includes('?') || cleaned.includes('"') || cleaned.includes('\'')) return false;
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.length <= 3;
}

function orderByPreferred(list, preferredIds) {
  const map = new Map(list.map((provider) => [provider.id, provider]));
  const ordered = [];
  for (const id of preferredIds) {
    if (map.has(id)) {
      ordered.push(map.get(id));
      map.delete(id);
    }
  }
  const remaining = Array.from(map.values()).sort((a, b) => b.priority - a.priority);
  return ordered.concat(remaining);
}

function filterMissingKeys(list, reasons) {
  const filtered = [];
  for (const provider of list) {
    const keyStatus = getProviderKeyStatus(provider);
    if (keyStatus.ok) {
      filtered.push(provider);
    } else {
      reasons.push({ providerId: provider.id, reason: 'missing_keys', missing: keyStatus.missing });
    }
  }
  return filtered;
}

function buildAutoOrder({ type, keyword }) {
  const providers = getProvidersByType(type).filter((provider) => !provider.isStub);
  const reasons = [];
  let ordered = providers;

  if (type === 'papers') {
    const hasDoi = Boolean(detectDoi(keyword));
    const hasArxiv = looksLikeArxiv(keyword);
    if (hasDoi) {
      ordered = orderByPreferred(providers, ['openalex', 'semanticscholar', 'crossref']);
      reasons.push({ providerId: 'openalex', reason: 'doi_detected' });
      reasons.push({ providerId: 'semanticscholar', reason: 'doi_detected' });
      reasons.push({ providerId: 'crossref', reason: 'doi_detected' });
    } else if (hasArxiv) {
      ordered = orderByPreferred(providers, ['semanticscholar', 'openalex', 'crossref']);
      reasons.push({ providerId: 'semanticscholar', reason: 'arxiv_detected' });
    } else if (hasFieldHint(keyword, 'author')) {
      ordered = orderByPreferred(providers, ['crossref', 'openalex', 'semanticscholar']);
      reasons.push({ providerId: 'crossref', reason: 'author_field' });
    } else if (hasFieldHint(keyword, 'title')) {
      ordered = orderByPreferred(providers, ['openalex', 'crossref', 'semanticscholar']);
      reasons.push({ providerId: 'openalex', reason: 'title_field' });
    }
  }

  if (type === 'images') {
    const preferOpenLicense = containsAny(keyword, ['open license', 'public domain', 'wikimedia', 'encyclopedia', 'commons']);
    const preferStock = containsAny(keyword, ['stock', 'clean background', 'isolated', 'studio', 'product']);
    const preferCommunityArt = containsAny(keyword, ['fanart', 'illustration', 'concept art', 'anime art', 'digital art']);
    const preferPexels = config.routerImagesPreferPexels && containsAny(keyword, ['portrait', 'people', 'person', 'face', 'selfie']);
    if (preferOpenLicense) {
      ordered = orderByPreferred(providers, ['wikimedia_commons', 'wikimedia', 'openverse', 'flickr_cc', 'flickr']);
      reasons.push({ providerId: 'wikimedia_commons', reason: 'open_license_keyword' });
      reasons.push({ providerId: 'openverse', reason: 'open_license_keyword' });
      reasons.push({ providerId: 'flickr_cc', reason: 'open_license_keyword' });
    } else if (preferStock) {
      ordered = orderByPreferred(providers, ['unsplash', 'pexels', 'pixabay']);
      reasons.push({ providerId: 'unsplash', reason: 'stock_keyword' });
    } else if (preferCommunityArt) {
      ordered = orderByPreferred(providers, ['deviantart', 'reddit_images', 'pexels', 'unsplash']);
      reasons.push({ providerId: 'deviantart', reason: 'community_art_keyword' });
      reasons.push({ providerId: 'reddit_images', reason: 'community_art_keyword' });
    } else if (preferPexels) {
      ordered = orderByPreferred(providers, ['pexels', 'unsplash']);
      reasons.push({ providerId: 'pexels', reason: 'portrait_keyword' });
    } else {
      ordered = orderByPreferred(providers, ['wikimedia_commons', 'flickr_cc', 'unsplash', 'pexels', 'pixabay', 'wikimedia', 'openverse', 'reddit_images', 'deviantart']);
      reasons.push({ providerId: 'wikimedia_commons', reason: 'default_images' });
      reasons.push({ providerId: 'flickr_cc', reason: 'default_images' });
    }
  }

  if (type === 'datasets') {
    ordered = orderByPreferred(providers, ['kaggle']);
  }

  if (type === 'general') {
    if (config.routerGeneralPreferWikipedia && looksLikeEntity(keyword)) {
      ordered = orderByPreferred(providers, ['wikipedia', 'duckduckgo']);
      reasons.push({ providerId: 'wikipedia', reason: 'entity_guess' });
    } else {
      ordered = orderByPreferred(providers, ['wikipedia', 'duckduckgo']);
    }
  }

  return { ordered, reasons };
}

function routeProviders({ type, keyword, providerHint, providerFallback }) {
  const reasons = [];
  const attempted = [];
  const hint = providerHint && providerHint !== 'auto' ? providerHint : 'auto';

  if (hint !== 'auto') {
    const provider = getProviderById(hint);
    if (!provider) {
      throw createProviderError('PROVIDER_NOT_FOUND', `Provider ${hint} tidak ditemukan.`);
    }
    if (!isProviderEnabled(provider)) {
      throw createProviderError('PROVIDER_DISABLED', `Provider ${hint} tidak aktif. Aktifkan via .env.`);
    }
    if (provider.type !== type) {
      throw createProviderError('PROVIDER_TYPE_MISMATCH', `Provider ${hint} tidak mendukung type ${type}.`);
    }
    const keyStatus = getProviderKeyStatus(provider);
    if (!keyStatus.ok) {
      throw createProviderError('PROVIDER_MISSING_KEY', `Provider ${hint} membutuhkan API key: ${keyStatus.missing.join(', ')}.`);
    }

    const forcedList = [provider];
    reasons.push({ providerId: provider.id, reason: 'forced' });

    if (providerFallback) {
      const auto = buildAutoOrder({ type, keyword });
      const merged = [provider, ...auto.ordered.filter((item) => item.id !== provider.id)];
      const filtered = filterMissingKeys(merged, reasons);
      return {
        providers: filtered,
        routing: { chosen: null, attempted, reasons, strategy: 'forced_with_fallback' }
      };
    }

    return {
      providers: forcedList,
      routing: { chosen: null, attempted, reasons, strategy: 'forced' }
    };
  }

  const auto = buildAutoOrder({ type, keyword });
  let ordered = auto.ordered;
  reasons.push(...auto.reasons);

  ordered = filterMissingKeys(ordered, reasons);

  if (!ordered.length) {
    if (type === 'datasets') {
      throw createProviderError(
        'PROVIDER_UNAVAILABLE',
        'Tidak ada provider datasets yang siap. Lengkapi API key provider yang dibutuhkan atau pilih provider spesifik.'
      );
    }
    throw createProviderError('PROVIDER_UNAVAILABLE', `Tidak ada provider ${type} yang siap digunakan.`);
  }

  return {
    providers: ordered,
    routing: { chosen: null, attempted, reasons, strategy: 'auto' }
  };
}

module.exports = {
  routeProviders
};
