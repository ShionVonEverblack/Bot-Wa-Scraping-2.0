const config = require('../../../config');
const { get, post } = require('../../../utils/httpClient');

const tokenState = {
  accessToken: null,
  expiresAt: 0
};

function isImageUrl(url) {
  return /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(String(url || ''));
}

function ensureIso(value) {
  if (!value) return null;
  const ms = Number(value) * 1000;
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

async function getAccessToken() {
  if (tokenState.accessToken && tokenState.expiresAt > Date.now() + 10_000) {
    return tokenState.accessToken;
  }

  if (!config.redditClientId || !config.redditClientSecret) {
    const err = new Error('REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET are required');
    err.code = 'PROVIDER_MISSING_KEY';
    throw err;
  }

  const auth = Buffer.from(`${config.redditClientId}:${config.redditClientSecret}`).toString('base64');
  const data = new URLSearchParams();
  if (config.redditRefreshToken) {
    data.set('grant_type', 'refresh_token');
    data.set('refresh_token', config.redditRefreshToken);
  } else {
    data.set('grant_type', 'client_credentials');
  }

  const response = await post('https://www.reddit.com/api/v1/access_token', data.toString(), {
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': `${config.botName || 'DataAssistant'}/1.0`
    }
  });
  const token = response.data && response.data.access_token ? response.data.access_token : null;
  if (!token) {
    throw new Error('Failed to get Reddit access token');
  }
  const expiresIn = Number(response.data.expires_in || 3600);
  tokenState.accessToken = token;
  tokenState.expiresAt = Date.now() + Math.max(60, expiresIn - 30) * 1000;
  return token;
}

function extractImageUrl(post) {
  if (post.url_overridden_by_dest && isImageUrl(post.url_overridden_by_dest)) {
    return post.url_overridden_by_dest;
  }
  if (post.preview && post.preview.images && post.preview.images[0] && post.preview.images[0].source) {
    return post.preview.images[0].source.url
      ? String(post.preview.images[0].source.url).replace(/&amp;/g, '&')
      : '';
  }
  if (post.url && isImageUrl(post.url)) return post.url;
  return '';
}

module.exports = {
  id: 'reddit_images',
  type: 'images',
  priority: 6,
  requiredKeys: ['redditClientId', 'redditClientSecret'],
  requiresKey: true,
  supportsPagination: { page: false, cursor: true },
  supportsDownload: true,
  supportsTags: true,
  safeModeAware: true,
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, cursor = null, safeMode = true }) {
    const start = Date.now();
    if (!config.enableReddit) {
      return {
        items: [],
        meta: {
          source: 'reddit_images',
          page: 1,
          nextCursor: null,
          hasMore: false,
          tookMs: Date.now() - start
        }
      };
    }

    const token = await getAccessToken();
    const pageLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const subreddits = (config.redditDefaultSubreddits || []).filter(Boolean);
    const subredditFilter = subreddits.length ? `(${subreddits.map((name) => `subreddit:${name}`).join(' OR ')})` : '';
    const query = [keyword, 'has:images', subredditFilter].filter(Boolean).join(' ');

    const response = await get('https://oauth.reddit.com/search', {
      params: {
        q: query,
        limit: pageLimit,
        sort: 'relevance',
        type: 'link',
        t: 'all',
        after: cursor || undefined
      },
      headers: {
        Authorization: `Bearer ${token}`,
        'User-Agent': `${config.botName || 'DataAssistant'}/1.0`
      }
    });

    const listing = response.data && response.data.data ? response.data.data : {};
    const children = Array.isArray(listing.children) ? listing.children : [];
    const blockedWords = (config.nsfwBlocklistWords || []).map((word) => String(word).toLowerCase());
    const blockedTags = (config.nsfwBlocklistTags || []).map((word) => String(word).toLowerCase());

    const items = children
      .map((child) => child && child.data ? child.data : null)
      .filter(Boolean)
      .filter((post) => {
        if (safeMode && post.over_18) return false;
        if (!safeMode && !config.enableNsfwSources && post.over_18) return false;
        return true;
      })
      .map((post) => {
        const imageUrl = extractImageUrl(post);
        const tags = [];
        if (post.link_flair_text) tags.push(post.link_flair_text);
        if (post.subreddit_name_prefixed) tags.push(post.subreddit_name_prefixed);
        return {
          title: post.title || 'Untitled',
          imageUrl,
          thumbnailUrl: post.thumbnail && /^https?:\/\//.test(post.thumbnail) ? post.thumbnail : imageUrl,
          sourcePageUrl: post.permalink ? `https://www.reddit.com${post.permalink}` : '',
          sourceProvider: 'reddit_images',
          author: post.author || null,
          authorUrl: post.author ? `https://www.reddit.com/user/${post.author}` : null,
          license: null,
          licenseUrl: null,
          tags,
          width: post.preview && post.preview.images && post.preview.images[0] && post.preview.images[0].source
            ? post.preview.images[0].source.width || null
            : null,
          height: post.preview && post.preview.images && post.preview.images[0] && post.preview.images[0].source
            ? post.preview.images[0].source.height || null
            : null,
          publishedAt: ensureIso(post.created_utc)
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

    const nextCursor = listing.after || null;
    return {
      items,
      meta: {
        source: 'reddit_images',
        page: 1,
        nextCursor,
        hasMore: Boolean(nextCursor),
        tookMs: Date.now() - start
      }
    };
  }
};
