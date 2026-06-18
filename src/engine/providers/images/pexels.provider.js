const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'pexels',
  type: 'images',
  priority: 9,
  requiredKeys: ['pexelsApiKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.pexelsApiKey) {
      throw new Error('PEXELS_API_KEY is not set');
    }
    const url = 'https://api.pexels.com/v1/search';
    const response = await get(url, {
      params: {
        query: keyword,
        per_page: limit,
        page
      },
      headers: {
        Authorization: config.pexelsApiKey
      }
    });

    const results = response.data && response.data.photos ? response.data.photos : [];
    const hasMore = Boolean(response.data && response.data.next_page);
    const items = results.map((item) => ({
      title: item.alt || 'Untitled',
      url: item.url,
      thumbnail: item.src && item.src.medium,
      imageUrl: item.src && (item.src.large || item.src.original || item.src.medium),
      sourcePageUrl: item.url,
      source: 'pexels',
      author: item.photographer,
      license: 'Pexels',
      tags: []
    }));

    return {
      items,
      meta: {
        source: 'pexels',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
