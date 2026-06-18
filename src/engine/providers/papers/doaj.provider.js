const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'doaj',
  type: 'papers',
  priority: 5,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const url = `https://doaj.org/api/v2/search/articles/${encodeURIComponent(keyword)}`;
    const response = await get(url, {
      params: {
        page,
        pageSize: limit
      }
    });
    const results = response.data && response.data.results ? response.data.results : [];
    const items = results.map((result) => {
      const bib = result.bibjson || {};
      const author = bib.author || [];
      return {
        title: bib.title,
        authors: author.map((item) => item.name).filter(Boolean),
        year: bib.year,
        venue: bib.journal ? bib.journal.title : '',
        doi: bib.identifier ? (bib.identifier.find((id) => id.type === 'doi') || {}).id : '',
        url: bib.link ? (bib.link.find((link) => link.type === 'fulltext') || {}).url : result.id,
        abstract: bib.abstract || '',
        openAccessPdf: bib.link ? (bib.link.find((link) => link.type === 'fulltext') || {}).url : null,
        source: 'doaj'
      };
    });
    const total = response.data && response.data.total ? response.data.total : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'doaj',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
