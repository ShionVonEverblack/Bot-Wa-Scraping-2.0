const { get } = require('../../../utils/httpClient');

function toLandingUrl(identifier, id) {
  if (identifier && identifier.startsWith('doi:')) {
    return `https://doi.org/${identifier.replace(/^doi:/i, '')}`;
  }
  if (id) {
    return `https://datadryad.org/stash/dataset/${id}`;
  }
  return '';
}

module.exports = {
  id: 'dryad',
  type: 'datasets',
  priority: 4,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://datadryad.org/api/v2/search', {
      params: {
        query: keyword,
        per_page: limit,
        page
      }
    });

    const data = response.data && response.data.data ? response.data.data : [];
    const items = data.map((entry) => {
      const attrs = entry.attributes || {};
      return {
        title: attrs.title || 'Untitled',
        description: attrs.description || '',
        url: toLandingUrl(attrs.identifier, entry.id),
        platform: 'dryad',
        size: '',
        lastUpdated: attrs.modified || attrs.publicationDate || '',
        license: attrs.license || '',
        fileTypes: [],
        tags: attrs.keywords || [],
        source: 'dryad'
      };
    });

    const hasMore = items.length === limit;
    return {
      items,
      meta: {
        source: 'dryad',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
