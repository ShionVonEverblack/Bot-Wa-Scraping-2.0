const { get } = require('../../../utils/httpClient');

function toDatasetUrl(item) {
  if (item.url) return item.url;
  if (item.global_id) {
    return `https://dataverse.harvard.edu/dataset.xhtml?persistentId=${encodeURIComponent(item.global_id)}`;
  }
  return '';
}

module.exports = {
  id: 'dataverse',
  type: 'datasets',
  priority: 3,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const start = (page - 1) * limit;
    const response = await get('https://dataverse.harvard.edu/api/search', {
      params: {
        q: keyword,
        type: 'dataset',
        per_page: limit,
        start
      }
    });

    const items = (response.data && response.data.data && response.data.data.items ? response.data.data.items : []).map((item) => ({
      title: item.name || 'Untitled',
      description: item.description || '',
      url: toDatasetUrl(item),
      platform: 'dataverse',
      size: '',
      lastUpdated: item.published_at || '',
      license: '',
      fileTypes: [],
      tags: item.subjects || [],
      source: 'dataverse'
    }));

    const hasMore = items.length === limit;
    return {
      items,
      meta: {
        source: 'dataverse',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
