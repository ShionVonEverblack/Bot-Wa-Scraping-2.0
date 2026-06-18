const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'core',
  type: 'papers',
  priority: 4,
  requiredKeys: ['coreApiKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.coreApiKey) {
      throw new Error('CORE_API_KEY is not set');
    }
    const offset = (page - 1) * limit;
    const response = await get('https://api.core.ac.uk/v3/search/works', {
      params: {
        q: keyword,
        limit,
        offset
      },
      headers: {
        Authorization: `Bearer ${config.coreApiKey}`
      }
    });
    const data = response.data || {};
    const results = data.results || [];
    const items = results.map((item) => ({
      title: item.title,
      authors: (item.authors || []).map((author) => author.name).filter(Boolean),
      year: item.publishedDate ? new Date(item.publishedDate).getFullYear() : undefined,
      venue: item.journal || '',
      doi: item.doi || '',
      url: item.downloadUrl || item.fullTextUrl || item.id,
      abstract: item.abstract || '',
      openAccessPdf: item.downloadUrl || null,
      source: 'core'
    }));
    const total = data.totalHits || items.length;
    const hasMore = offset + items.length < total;
    return {
      items,
      meta: {
        source: 'core',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
