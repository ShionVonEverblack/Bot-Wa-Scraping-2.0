const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'osf',
  type: 'papers',
  priority: 3,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://api.osf.io/v2/preprints/', {
      params: {
        'filter[title]': keyword,
        'page[size]': limit,
        'page[number]': page
      }
    });
    const data = response.data || {};
    const results = data.data || [];
    const items = results.map((item) => {
      const attrs = item.attributes || {};
      return {
        title: attrs.title,
        authors: (attrs.authors || []).map((author) => author.full_name || author).filter(Boolean),
        year: attrs.date_published ? new Date(attrs.date_published).getFullYear() : undefined,
        venue: attrs.provider || '',
        doi: attrs.doi || '',
        url: attrs.preprint_doi || attrs.original_url || '',
        abstract: attrs.description || '',
        openAccessPdf: attrs.original_url || null,
        source: 'osf'
      };
    });
    const total = data.meta && data.meta.total ? data.meta.total : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'osf',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
