const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'nasa',
  type: 'images',
  priority: 6,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://images-api.nasa.gov/search', {
      params: {
        q: keyword,
        media_type: 'image',
        page
      }
    });
    const itemsRaw = response.data && response.data.collection ? response.data.collection.items : [];
    const items = itemsRaw.slice(0, limit).map((item) => {
      const data = item.data && item.data[0] ? item.data[0] : {};
      const link = item.links && item.links[0] ? item.links[0] : {};
      return {
        title: data.title,
        url: link.href || '',
        thumbnail: link.href || '',
        imageUrl: link.href || '',
        sourcePageUrl: link.href || '',
        source: 'nasa',
        author: data.photographer || data.center || '',
        license: '',
        tags: data.keywords || []
      };
    });
    const hasMore = itemsRaw.length > limit;
    return {
      items,
      meta: {
        source: 'nasa',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
