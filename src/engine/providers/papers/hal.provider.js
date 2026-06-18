const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'hal',
  type: 'papers',
  priority: 3,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const start = (page - 1) * limit;
    const response = await get('https://api.archives-ouvertes.fr/search/', {
      params: {
        q: keyword,
        fl: 'title_s,authFullName_s,producedDateY_i,doiId_s,uri_s,abstract_s',
        rows: limit,
        start,
        wt: 'json'
      }
    });
    const docs = response.data && response.data.response ? response.data.response.docs : [];
    const items = docs.map((doc) => ({
      title: doc.title_s ? doc.title_s[0] : '',
      authors: doc.authFullName_s || [],
      year: doc.producedDateY_i,
      venue: 'HAL',
      doi: doc.doiId_s || '',
      url: doc.uri_s || '',
      abstract: doc.abstract_s ? doc.abstract_s[0] : '',
      openAccessPdf: null,
      source: 'hal'
    }));
    const total = response.data && response.data.response ? response.data.response.numFound : items.length;
    const hasMore = start + items.length < total;
    return {
      items,
      meta: {
        source: 'hal',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
