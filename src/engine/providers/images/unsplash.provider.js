const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'unsplash',
  type: 'images',
  priority: 10,
  requiredKeys: ['unsplashAccessKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.unsplashAccessKey) {
      throw new Error('UNSPLASH_ACCESS_KEY is not set');
    }
    const url = 'https://api.unsplash.com/search/photos';
    const response = await get(url, {
      params: {
        query: keyword,
        per_page: limit,
        page
      },
      headers: {
        Authorization: `Client-ID ${config.unsplashAccessKey}`
      }
    });

    const results = response.data && response.data.results ? response.data.results : [];
    const totalPages = response.data && response.data.total_pages ? response.data.total_pages : page;
    const items = results.map((item) => ({
      title: item.description || item.alt_description || 'Untitled',
      url: item.links && item.links.html,
      thumbnail: item.urls && item.urls.small,
      imageUrl: item.urls && (item.urls.full || item.urls.regular || item.urls.raw),
      sourcePageUrl: item.links && item.links.html,
      source: 'unsplash',
      author: item.user && item.user.name,
      license: 'Unsplash',
      tags: (item.tags || []).map((tag) => tag.title).filter(Boolean)
    }));

    return {
      items,
      meta: {
        source: 'unsplash',
        page,
        nextCursor: page < totalPages ? String(page + 1) : null,
        hasMore: page < totalPages
      }
    };
  }
};
