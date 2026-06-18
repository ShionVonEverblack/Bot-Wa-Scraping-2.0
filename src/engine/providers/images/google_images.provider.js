const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'google_images',
  type: 'images',
  priority: 7,
  supportsDownload: true,
  requiredKeys: ['googleCseApiKey', 'googleCseCx'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1, safeMode = true }) {
    if (!config.enableGoogleImages) {
      const err = new Error('Google Images provider is disabled.');
      err.code = 'PROVIDER_DISABLED';
      throw err;
    }
    if (!config.googleCseApiKey || !config.googleCseCx) {
      throw new Error('GOOGLE_CSE_API_KEY or GOOGLE_CSE_CX is not set');
    }
    const start = (page - 1) * limit + 1;
    if (start > 91) {
      return {
        items: [],
        meta: {
          source: 'google_images',
          page,
          nextCursor: null,
          hasMore: false
        }
      };
    }
    const response = await get('https://www.googleapis.com/customsearch/v1', {
      params: {
        key: config.googleCseApiKey,
        cx: config.googleCseCx,
        q: keyword,
        searchType: 'image',
        start,
        safe: safeMode ? 'active' : 'off',
        num: Math.min(limit, 10)
      }
    });

    const results = response.data && response.data.items ? response.data.items : [];
    const items = results.map((item) => ({
      title: item.title || '',
      imageUrl: item.link || '',
      thumbnailUrl: item.image ? item.image.thumbnailLink : '',
      sourcePageUrl: item.image ? item.image.contextLink : '',
      source: 'google_images',
      sourceProvider: 'google_images',
      author: null,
      authorUrl: null,
      license: null,
      tags: [],
      width: item.image ? item.image.width : null,
      height: item.image ? item.image.height : null,
      publishedAt: null
    }));

    const hasMore = results.length === limit && start < 91;
    return {
      items,
      meta: {
        source: 'google_images',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
