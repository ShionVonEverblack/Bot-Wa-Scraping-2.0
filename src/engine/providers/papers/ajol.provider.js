const duckduckgo = require('../general/duckduckgo.provider');

module.exports = {
  id: 'ajol',
  type: 'papers',
  priority: 2,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    const query = `site:ajol.info ${keyword}`;
    const result = await duckduckgo.scrape({ keyword: query, limit });
    const items = (result.items || []).map((item) => ({
      title: item.title,
      authors: [],
      year: '',
      venue: 'AJOL',
      doi: '',
      url: item.url,
      abstract: item.snippet || '',
      openAccessPdf: null,
      source: 'ajol'
    }));
    return {
      items,
      meta: {
        source: 'ajol',
        page: 1,
        nextCursor: null,
        hasMore: false
      }
    };
  }
};
