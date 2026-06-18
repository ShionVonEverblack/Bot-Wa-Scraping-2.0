const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

function buildEndpoint() {
  if (config.xSearchMode === 'all') {
    return 'https://api.x.com/2/tweets/search/all';
  }
  return 'https://api.x.com/2/tweets/search/recent';
}

function buildUrl(username, tweetId) {
  if (!username || !tweetId) return '';
  return `https://x.com/${username}/status/${tweetId}`;
}

module.exports = {
  id: 'x_images',
  type: 'images',
  priority: 6,
  supportsDownload: true,
  requiredKeys: ['xBearerToken'],
  supportsPagination: { page: false, cursor: true },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, cursor, safeMode }) {
    if (!config.enableXImages) {
      const err = new Error('X Images provider is disabled.');
      err.code = 'PROVIDER_DISABLED';
      throw err;
    }
    if (!config.xBearerToken) {
      throw new Error('X_BEARER_TOKEN is not set');
    }

    const maxResults = Math.min(limit || 10, config.xMaxResultsPerRequest || 10, 100);
    const response = await get(buildEndpoint(), {
      params: {
        query: `${keyword} has:images -is:retweet`,
        max_results: maxResults,
        expansions: 'attachments.media_keys,author_id',
        'media.fields': 'url,preview_image_url,type,width,height,alt_text',
        'tweet.fields': 'created_at,author_id',
        'user.fields': 'username,name,profile_image_url',
        next_token: cursor || undefined
      },
      headers: {
        Authorization: `Bearer ${config.xBearerToken}`
      }
    });

    const tweets = response.data && response.data.data ? response.data.data : [];
    const includes = response.data && response.data.includes ? response.data.includes : {};
    const mediaList = includes.media || [];
    const users = includes.users || [];
    const mediaMap = new Map(mediaList.map((item) => [item.media_key, item]));
    const userMap = new Map(users.map((user) => [user.id, user]));

    const items = [];
    for (const tweet of tweets) {
      const author = userMap.get(tweet.author_id) || {};
      const mediaKeys = tweet.attachments && tweet.attachments.media_keys ? tweet.attachments.media_keys : [];
      for (const key of mediaKeys) {
        const media = mediaMap.get(key);
        if (!media || media.type !== 'photo' || !media.url) continue;
        const username = author.username || '';
        const titleSnippet = tweet.text ? tweet.text.split('\n')[0].slice(0, 60) : '';
        items.push({
          title: `X photo by @${username}${titleSnippet ? ` - ${titleSnippet}` : ''}`,
          imageUrl: media.url,
          thumbnailUrl: media.preview_image_url || media.url,
          sourcePageUrl: buildUrl(username, tweet.id),
          source: 'x_images',
          sourceProvider: 'x_images',
          author: author.name || username || null,
          authorUrl: username ? `https://x.com/${username}` : null,
          license: null,
          tags: [],
          width: media.width || null,
          height: media.height || null,
          publishedAt: tweet.created_at || null
        });
      }
    }

    const nextCursor = response.data && response.data.meta ? response.data.meta.next_token : null;
    return {
      items,
      meta: {
        source: 'x_images',
        page: 1,
        nextCursor: nextCursor || null,
        hasMore: Boolean(nextCursor)
      }
    };
  }
};
