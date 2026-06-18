const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'openalex',
  type: 'papers',
  priority: 9,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: true },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1, cursor }) {
    const params = {
      search: keyword,
      'per-page': limit
    };
    if (config.contactEmail) {
      params.mailto = config.contactEmail;
    }
    if (cursor) {
      params.cursor = cursor;
    } else {
      params.page = page;
    }
    const response = await get('https://api.openalex.org/works', { params });

    const results = response.data && response.data.results ? response.data.results : [];
    const meta = response.data && response.data.meta ? response.data.meta : {};
    const nextCursor = meta.next_cursor || null;
    const total = meta.count || results.length;
    const hasMore = cursor ? Boolean(nextCursor) : page * limit < total;
    const items = results.map((item) => ({
      title: item.title,
      authors: (item.authorships || []).map((author) => author.author && author.author.display_name).filter(Boolean),
      year: item.publication_year,
      venue: item.host_venue && item.host_venue.display_name,
      doi: item.doi ? item.doi.replace('https://doi.org/', '') : null,
      url: item.id || item.doi,
      abstract: item.abstract_inverted_index ? '[abstract available]' : '',
      openAccessPdf: item.best_oa_location ? item.best_oa_location.pdf_url : null,
      source: 'openalex'
    }));

    return {
      items,
      meta: {
        source: 'openalex',
        page: cursor ? undefined : page,
        nextCursor: nextCursor || (hasMore && !cursor ? String(page + 1) : null),
        hasMore
      }
    };
  }
};
