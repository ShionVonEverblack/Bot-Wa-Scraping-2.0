const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'huggingface',
  type: 'datasets',
  priority: 8,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const offset = (page - 1) * limit;
    const response = await get('https://huggingface.co/api/datasets', {
      params: {
        search: keyword,
        limit,
        offset
      }
    });
    const results = Array.isArray(response.data) ? response.data : [];
    const items = results.map((item) => ({
      title: item.id,
      description: item.description || '',
      url: `https://huggingface.co/datasets/${item.id}`,
      platform: 'huggingface',
      size: '',
      lastUpdated: item.lastModified,
      license: item.license || '',
      fileTypes: item.tags || [],
      tags: item.tags || [],
      source: 'huggingface'
    }));
    const hasMore = results.length === limit;
    return {
      items,
      meta: {
        source: 'huggingface',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
