const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'github',
  type: 'general',
  priority: 4,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const headers = {};
    if (config.githubToken) {
      headers.Authorization = `Bearer ${config.githubToken}`;
    }
    const response = await get('https://api.github.com/search/repositories', {
      params: {
        q: keyword,
        per_page: limit,
        page
      },
      headers
    });
    const itemsRaw = response.data && response.data.items ? response.data.items : [];
    const items = itemsRaw.map((item) => ({
      title: item.full_name,
      snippet: item.description || '',
      url: item.html_url,
      source: 'github'
    }));
    const total = response.data && response.data.total_count ? response.data.total_count : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'github',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
