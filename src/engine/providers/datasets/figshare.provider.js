const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'figshare',
  type: 'datasets',
  priority: 4,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://api.figshare.com/v2/articles', {
      params: {
        search_for: keyword,
        page,
        page_size: limit
      }
    });
    const items = (response.data || []).map((item) => ({
      title: item.title,
      description: item.description || '',
      url: item.url_public_api
        ? item.url_public_api.replace('/articles/', '/articles/')
        : `https://figshare.com/articles/${item.id}`,
      platform: 'figshare',
      size: item.size ? `${item.size}` : '',
      lastUpdated: item.published_date || '',
      license: item.license || '',
      fileTypes: [],
      tags: item.tags || [],
      source: 'figshare'
    }));
    const hasMore = items.length === limit;
    return {
      items,
      meta: {
        source: 'figshare',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
