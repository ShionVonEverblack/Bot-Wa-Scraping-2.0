const config = require('../../../config');
const { get, post } = require('../../../utils/httpClient');

const tokenState = {
  accessToken: null,
  expiresAt: 0
};

async function getAccessToken() {
  if (tokenState.accessToken && tokenState.expiresAt > Date.now() + 10_000) {
    return tokenState.accessToken;
  }

  if (!config.deviantartClientId || !config.deviantartClientSecret) {
    const err = new Error('DEVIANTART_CLIENT_ID and DEVIANTART_CLIENT_SECRET are required');
    err.code = 'PROVIDER_MISSING_KEY';
    throw err;
  }

  const payload = new URLSearchParams();
  payload.set('client_id', config.deviantartClientId);
  payload.set('client_secret', config.deviantartClientSecret);
  if (config.deviantartRefreshToken) {
    payload.set('grant_type', 'refresh_token');
    payload.set('refresh_token', config.deviantartRefreshToken);
  } else {
    payload.set('grant_type', 'client_credentials');
  }

  const response = await post('https://www.deviantart.com/oauth2/token', payload.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  });
  const token = response.data && response.data.access_token ? response.data.access_token : null;
  if (!token) {
    throw new Error('Failed to get DeviantArt access token');
  }
  const expiresIn = Number(response.data.expires_in || 3600);
  tokenState.accessToken = token;
  tokenState.expiresAt = Date.now() + Math.max(60, expiresIn - 30) * 1000;
  return token;
}

function buildImageUrl(item) {
  if (item.content && item.content.src) return item.content.src;
  if (item.preview && item.preview.src) return item.preview.src;
  if (item.thumbs && item.thumbs[0] && item.thumbs[0].src) return item.thumbs[0].src;
  return '';
}

module.exports = {
  id: 'deviantart',
  type: 'images',
  priority: 6,
  requiredKeys: ['deviantartClientId', 'deviantartClientSecret'],
  requiresKey: true,
  supportsPagination: { page: false, cursor: true },
  supportsDownload: true,
  supportsTags: true,
  safeModeAware: true,
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, cursor = null, safeMode = true }) {
    const start = Date.now();
    if (!config.enableDeviantart) {
      return {
        items: [],
        meta: {
          source: 'deviantart',
          page: 1,
          nextCursor: null,
          hasMore: false,
          tookMs: Date.now() - start
        }
      };
    }

    const token = await getAccessToken();
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 24);
    const matureMode = safeMode ? 'hide' : (config.enableNsfwSources ? 'show' : 'hide');

    const response = await get('https://www.deviantart.com/api/v1/oauth2/browse/tags', {
      params: {
        tag: keyword,
        limit: pageLimit,
        offset: cursor || 0,
        mature_content: matureMode === 'show' ? 'true' : 'false'
      },
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const results = response.data && Array.isArray(response.data.results) ? response.data.results : [];
    const blockedWords = (config.nsfwBlocklistWords || []).map((word) => String(word).toLowerCase());
    const blockedTags = (config.nsfwBlocklistTags || []).map((word) => String(word).toLowerCase());

    const items = results
      .filter((item) => {
        if (safeMode && item.is_mature) return false;
        if (!safeMode && !config.enableNsfwSources && item.is_mature) return false;
        return true;
      })
      .map((item) => {
        const imageUrl = buildImageUrl(item);
        const tags = Array.isArray(item.tags) ? item.tags.map((tag) => tag && tag.tag_name).filter(Boolean) : [];
        return {
          title: item.title || 'Untitled',
          imageUrl,
          thumbnailUrl: item.preview && item.preview.src ? item.preview.src : imageUrl,
          sourcePageUrl: item.url || '',
          sourceProvider: 'deviantart',
          author: item.author && item.author.username ? item.author.username : null,
          authorUrl: item.author && item.author.usericon ? item.author.usericon : null,
          license: null,
          licenseUrl: null,
          tags,
          width: item.content && item.content.width ? item.content.width : null,
          height: item.content && item.content.height ? item.content.height : null,
          publishedAt: item.published_time ? new Date(item.published_time * 1000).toISOString() : null
        };
      })
      .filter((item) => item.imageUrl)
      .filter((item) => {
        if (!safeMode) return true;
        const haystack = `${item.title} ${(item.tags || []).join(' ')}`.toLowerCase();
        const hasBlockedWord = blockedWords.some((word) => word && haystack.includes(word));
        const hasBlockedTag = (item.tags || []).some((tag) => blockedTags.includes(String(tag).toLowerCase()));
        return !hasBlockedWord && !hasBlockedTag;
      });

    const nextOffset = response.data && response.data.next_offset !== undefined ? response.data.next_offset : null;
    const hasMore = Boolean(response.data && response.data.has_more);
    return {
      items,
      meta: {
        source: 'deviantart',
        page: 1,
        nextCursor: hasMore && nextOffset !== null ? String(nextOffset) : null,
        hasMore,
        tookMs: Date.now() - start
      }
    };
  }
};
