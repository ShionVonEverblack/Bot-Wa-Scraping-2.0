const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'openaire',
  type: 'papers',
  priority: 4,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://api.openaire.eu/search/publications', {
      params: {
        keywords: keyword,
        page,
        size: limit,
        format: 'json'
      }
    });

    const data = response.data || {};
    const results = data.response && data.response.results && data.response.results.result ? data.response.results.result : [];
    const items = results.map((result) => {
      const meta = result.metadata || {};
      const title = meta.title ? meta.title[0] : '';
      const authors = meta.creator ? meta.creator.map((creator) => creator._) : [];
      const year = meta.dateofacceptance ? new Date(meta.dateofacceptance).getFullYear() : undefined;
      const doi = meta.identifier ? meta.identifier.find((id) => id._ && id._.includes('doi')) : null;
      return {
        title,
        authors: authors.filter(Boolean),
        year,
        venue: meta.publisher || '',
        doi: doi ? doi._.replace('doi:', '') : '',
        url: meta.identifier && meta.identifier.length ? meta.identifier[0]._ : '',
        abstract: meta.description ? meta.description[0] : '',
        openAccessPdf: null,
        source: 'openaire'
      };
    });

    const total = data.response && data.response.header ? Number(data.response.header.total) : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'openaire',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
