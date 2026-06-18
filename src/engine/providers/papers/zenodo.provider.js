const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'zenodo',
  type: 'papers',
  priority: 3,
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
      const pdfFile = files.find((file) => (file.key || '').toLowerCase().endsWith('.pdf'));
      return {
        title: meta.title,
        authors: (meta.creators || []).map((creator) => creator.name).filter(Boolean),
        year: meta.publication_date ? new Date(meta.publication_date).getFullYear() : undefined,
        venue: meta.journal_title || '',
        doi: meta.doi || '',
        url: hit.links && hit.links.html,
        abstract: meta.description || '',
        openAccessPdf: pdfFile ? pdfFile.links && pdfFile.links.self : null,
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
