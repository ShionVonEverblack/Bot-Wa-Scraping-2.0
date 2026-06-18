const fs = require('fs');
const path = require('path');
const config = require('../../../config');
const { get, post } = require('../../../utils/httpClient');
const { ensureDir } = require('../../../utils/fsUtil');

let tokenCache = {
  accessToken: null,
  expiresAt: 0
};

async function readTokenStore() {
  const storePath = path.resolve(config.baseDir, config.pixivTokenStore);
  try {
    const data = await fs.promises.readFile(storePath, 'utf8');
    const parsed = JSON.parse(data);
    if (parsed && parsed.accessToken && parsed.expiresAt) {
      tokenCache.accessToken = parsed.accessToken;
      tokenCache.expiresAt = parsed.expiresAt;
    }
  } catch (err) {
    // ignore
  }
}

async function writeTokenStore() {
  const storePath = path.resolve(config.baseDir, config.pixivTokenStore);
  try {
    await ensureDir(path.dirname(storePath));
    await fs.promises.writeFile(storePath, JSON.stringify({
      accessToken: tokenCache.accessToken,
      expiresAt: tokenCache.expiresAt
    }, null, 2));
  } catch (err) {
    // ignore
  }
}

async function refreshAccessToken() {
  if (!config.pixivRefreshToken || !config.pixivClientId) {
    throw new Error('PIXIV_REFRESH_TOKEN or PIXIV_CLIENT_ID is not set');
  }
  const now = Date.now();
  if (tokenCache.accessToken && tokenCache.expiresAt > now + 60000) {
    return tokenCache.accessToken;
  }
  if (!tokenCache.accessToken) {
    await readTokenStore();
    if (tokenCache.accessToken && tokenCache.expiresAt > now + 60000) {
      return tokenCache.accessToken;
    }
  }

  const data = new URLSearchParams({
    client_id: config.pixivClientId,
    client_secret: config.pixivClientSecret || '',
    grant_type: 'refresh_token',
    refresh_token: config.pixivRefreshToken
  });

  const response = await post('https://oauth.secure.pixiv.net/auth/token', data.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  });

  const payload = response.data || {};
  tokenCache.accessToken = payload.access_token;
  tokenCache.expiresAt = Date.now() + (payload.expires_in || 3600) * 1000;
  await writeTokenStore();
  return tokenCache.accessToken;
}

function isR18(tags) {
  return (tags || []).some((tag) => String(tag).toLowerCase().includes('r-18'));
}

module.exports = {
  id: 'pixiv',
  type: 'images',
  priority: 6,
  supportsDownload: true,
  requiredKeys: ['pixivClientId', 'pixivRefreshToken'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.enablePixiv) {
      const err = new Error('Pixiv provider is disabled.');
      err.code = 'PROVIDER_DISABLED';
      throw err;
    }

    const token = await refreshAccessToken();
    const maxResults = Math.min(limit || 10, config.pixivMaxResultsPerRequest || 10);
    const offset = (page - 1) * maxResults;
    const response = await get('https://app-api.pixiv.net/v1/search/illust', {
      params: {
        word: keyword,
        search_target: 'partial_match_for_tags',
        sort: 'date_desc',
        offset,
        filter: 'for_ios',
        limit: maxResults
      },
      headers: {
        Authorization: `Bearer ${token}`,
        'Accept-Language': 'en-US'
      }
    });

    const illusts = response.data && response.data.illusts ? response.data.illusts : [];
    const items = illusts
      .filter((illust) => (config.pixivR18Mode === 'on' ? true : !isR18(illust.tags)))
      .map((illust) => ({
        title: illust.title || '',
        imageUrl: illust.image_urls ? illust.image_urls.large : '',
        thumbnailUrl: illust.image_urls ? illust.image_urls.square_medium : '',
        sourcePageUrl: `https://www.pixiv.net/en/artworks/${illust.id}`,
        source: 'pixiv',
        sourceProvider: 'pixiv',
        author: illust.user ? illust.user.name : null,
        authorUrl: illust.user ? `https://www.pixiv.net/en/users/${illust.user.id}` : null,
        license: null,
        tags: (illust.tags || []).map((tag) => tag.name || tag).filter(Boolean),
        width: illust.width || null,
        height: illust.height || null,
        publishedAt: illust.create_date || null
      }));

    const hasMore = illusts.length === maxResults;
    return {
      items,
      meta: {
        source: 'pixiv',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
