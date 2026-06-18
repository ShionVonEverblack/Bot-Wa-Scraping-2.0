const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'archive',
  type: 'images',
  priority: 6,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://archive.org/advancedsearch.php', {
      params: {
        q: `${keyword} AND mediatype:image`,
        fl: 'identifier,title',
        rows: limit,
        page,
        output: 'json'
      }
    });
    const docs = response.data && response.data.response ? response.data.response.docs : [];
    const items = docs.map((doc) => ({
      title: doc.title || doc.identifier,
      url: `https://archive.org/details/${doc.identifier}`,
      thumbnail: `https://archive.org/services/img/${doc.identifier}`,
      imageUrl: `https://archive.org/services/img/${doc.identifier}`,
      sourcePageUrl: `https://archive.org/details/${doc.identifier}`,
      source: 'archive',
      author: '',
      license: '',
      tags: []
    }));
    const total = response.data && response.data.response ? response.data.response.numFound : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'archive',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
