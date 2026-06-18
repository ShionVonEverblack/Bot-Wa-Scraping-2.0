const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'socrata',
  type: 'general',
  priority: 5,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const offset = (page - 1) * limit;
    const response = await get('https://api.us.socrata.com/api/catalog/v1', {
      params: {
        q: keyword,
        limit,
        offset
      }
    });
    const results = response.data && response.data.results ? response.data.results : [];
    const items = results.map((item) => ({
      title: item.resource && item.resource.name ? item.resource.name : '',
      snippet: item.resource && item.resource.description ? item.resource.description : '',
      url: item.permalink || '',
      source: 'socrata'
    }));
    const total = response.data && response.data.count ? response.data.count : items.length;
    const hasMore = offset + items.length < total;
    return {
      items,
      meta: {
        source: 'socrata',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
