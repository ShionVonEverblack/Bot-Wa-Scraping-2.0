const duckduckgo = require('../general/duckduckgo.provider');

module.exports = {
  id: 'owid',
  type: 'datasets',
  priority: 2,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    const query = `site:ourworldindata.org ${keyword}`;
    const result = await duckduckgo.scrape({ keyword: query, limit });
    const items = (result.items || []).map((item) => ({
      title: item.title,
      description: item.snippet || '',
      url: item.url,
      platform: 'ourworldindata',
      size: '',
      lastUpdated: '',
      license: '',
      fileTypes: [],
      tags: [],
      source: 'owid'
    }));

    return {
      items,
      meta: {
        source: 'owid',
        page: 1,
        nextCursor: null,
        hasMore: false
      }
    };
  }
};
