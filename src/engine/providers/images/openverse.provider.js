const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'openverse',
  type: 'images',
  priority: 8,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const headers = {};
    if (config.openverseApiKey) {
      headers.Authorization = `Bearer ${config.openverseApiKey}`;
    }
    const response = await get('https://api.openverse.engineering/v1/images', {
      params: {
        q: keyword,
        page_size: limit,
        page
      },
      headers
    });
    const results = response.data && response.data.results ? response.data.results : [];
    const items = results.map((item) => ({
      title: item.title || item.id,
      url: item.foreign_landing_url,
      thumbnail: item.thumbnail,
      imageUrl: item.url || item.thumbnail,
      sourcePageUrl: item.foreign_landing_url,
      source: 'openverse',
      author: item.creator || '',
      license: item.license || '',
      tags: (item.tags || []).map((tag) => tag.name).filter(Boolean)
    }));
    const hasMore = response.data && response.data.page_count ? page < response.data.page_count : items.length === limit;
    return {
      items,
      meta: {
        source: 'openverse',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
