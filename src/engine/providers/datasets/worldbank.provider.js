const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'worldbank',
  type: 'datasets',
  priority: 5,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://api.worldbank.org/v2/indicator', {
      params: {
        format: 'json',
        per_page: limit,
        page,
        search: keyword
      }
    });
    const data = response.data && Array.isArray(response.data) ? response.data[1] : [];
    const items = (data || []).map((item) => ({
      title: item.name,
      description: item.sourceNote || '',
      url: item.id ? `https://api.worldbank.org/v2/indicator/${item.id}?format=json` : '',
      platform: 'worldbank',
      size: '',
      lastUpdated: item.lastupdated,
      license: '',
      fileTypes: ['json'],
      tags: item.topics ? item.topics.map((topic) => topic.value) : [],
      source: 'worldbank'
    }));
    const totalPages = response.data && response.data[0] ? response.data[0].pages : page;
    const hasMore = page < totalPages;
    return {
      items,
      meta: {
        source: 'worldbank',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
