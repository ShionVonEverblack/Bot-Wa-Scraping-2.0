const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'zenodo-datasets',
  type: 'datasets',
  priority: 6,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://zenodo.org/api/records/', {
      params: {
        q: keyword,
        size: limit,
        page
      }
    });
    const hits = response.data && response.data.hits ? response.data.hits.hits : [];
    const items = hits.map((hit) => {
      const meta = hit.metadata || {};
      const files = hit.files || [];
      const fileTypes = files.map((file) => (file.key || '').split('.').pop()).filter(Boolean);
      return {
        title: meta.title,
        description: meta.description || '',
        url: hit.links && hit.links.html,
        platform: 'zenodo',
        size: files.length ? `${files.length} files` : '',
        lastUpdated: meta.publication_date,
        license: meta.license || '',
        fileTypes,
        tags: meta.keywords || [],
        source: 'zenodo'
      };
    });
    const total = response.data && response.data.hits ? response.data.hits.total : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'zenodo',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
