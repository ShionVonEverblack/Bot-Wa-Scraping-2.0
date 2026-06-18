const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'crossref',
  type: 'papers',
  priority: 7,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const url = 'https://api.crossref.org/works';
    const offset = (page - 1) * limit;
    const response = await get(url, {
      params: {
        query: keyword,
        rows: limit,
        offset
      }
    });

    const itemsRaw = response.data && response.data.message && response.data.message.items ? response.data.message.items : [];
    const total = response.data && response.data.message && response.data.message['total-results']
      ? response.data.message['total-results']
      : offset + itemsRaw.length;
    const hasMore = offset + itemsRaw.length < total;
    const items = itemsRaw.map((item) => ({
      title: Array.isArray(item.title) ? item.title[0] : item.title,
      authors: (item.author || []).map((author) => `${author.given || ''} ${author.family || ''}`.trim()).filter(Boolean),
      year: item.issued && item.issued['date-parts'] ? item.issued['date-parts'][0][0] : undefined,
      venue: Array.isArray(item['container-title']) ? item['container-title'][0] : item['container-title'],
      doi: item.DOI,
      url: item.URL,
      abstract: item.abstract || '',
      openAccessPdf: null,
      source: 'crossref'
    }));

    return {
      items,
      meta: {
        source: 'crossref',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
