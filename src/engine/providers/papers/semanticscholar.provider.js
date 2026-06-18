const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'semanticscholar',
  type: 'papers',
  priority: 8,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const offset = (page - 1) * limit;
    const response = await get('https://api.semanticscholar.org/graph/v1/paper/search', {
      params: {
        query: keyword,
        limit,
        offset,
        fields: 'title,authors,year,venue,externalIds,abstract,url,openAccessPdf'
      },
      headers: config.s2ApiKey ? { 'x-api-key': config.s2ApiKey } : {}
    });

    const results = response.data && response.data.data ? response.data.data : [];
    const total = response.data && response.data.total ? response.data.total : offset + results.length;
    const hasMore = offset + results.length < total;
    const items = results.map((item) => ({
      title: item.title,
      authors: (item.authors || []).map((author) => author.name).filter(Boolean),
      year: item.year,
      venue: item.venue,
      doi: item.externalIds && item.externalIds.DOI,
      url: item.url,
      abstract: item.abstract || '',
      openAccessPdf: item.openAccessPdf ? item.openAccessPdf.url : null,
      source: 'semanticscholar'
    }));

    return {
      items,
      meta: {
        source: 'semanticscholar',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
