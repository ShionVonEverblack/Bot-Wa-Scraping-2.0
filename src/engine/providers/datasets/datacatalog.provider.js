const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'datagov',
  type: 'datasets',
  priority: 6,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const start = (page - 1) * limit;
    const response = await get('https://catalog.data.gov/api/3/action/package_search', {
      params: {
        q: keyword,
        rows: limit,
        start
      }
    });
    const result = response.data && response.data.result ? response.data.result : {};
    const items = (result.results || []).map((item) => ({
      title: item.title,
      description: item.notes || '',
      url: item.url || item.resources && item.resources[0] ? item.resources[0].url : '',
      platform: 'data.gov',
      size: '',
      lastUpdated: item.metadata_modified,
      license: item.license_title || '',
      fileTypes: (item.resources || []).map((res) => res.format).filter(Boolean),
      tags: (item.tags || []).map((tag) => tag.display_name || tag.name).filter(Boolean),
      source: 'datagov'
    }));
    const total = result.count || items.length;
    const hasMore = start + items.length < total;
    return {
      items,
      meta: {
        source: 'datagov',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
