const duckduckgo = require('../general/duckduckgo.provider');

module.exports = {
  id: 'scielo',
  type: 'papers',
  priority: 2,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    const query = `site:scielo.org ${keyword}`;
    const result = await duckduckgo.scrape({ keyword: query, limit });
    const items = (result.items || []).map((item) => ({
      title: item.title,
      authors: [],
      year: '',
      venue: 'SciELO',
      doi: '',
      url: item.url,
      abstract: item.snippet || '',
      openAccessPdf: null,
      source: 'scielo'
    }));
    return {
      items,
      meta: {
        source: 'scielo',
        page: 1,
        nextCursor: null,
        hasMore: false
      }
    };
  }
};
