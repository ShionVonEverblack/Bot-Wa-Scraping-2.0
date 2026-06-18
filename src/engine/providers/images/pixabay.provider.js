const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'pixabay',
  type: 'images',
  priority: 7,
  requiredKeys: ['pixabayApiKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.pixabayApiKey) {
      throw new Error('PIXABAY_API_KEY is not set');
    }
    const response = await get('https://pixabay.com/api/', {
      params: {
        key: config.pixabayApiKey,
        q: keyword,
        per_page: limit,
        page,
        image_type: 'photo'
      }
    });
    const hits = response.data && response.data.hits ? response.data.hits : [];
    const items = hits.map((item) => ({
      title: item.tags,
      url: item.pageURL,
      thumbnail: item.previewURL,
      imageUrl: item.largeImageURL || item.webformatURL || item.previewURL,
      sourcePageUrl: item.pageURL,
      source: 'pixabay',
      author: item.user,
      license: 'Pixabay',
      tags: item.tags ? item.tags.split(',').map((tag) => tag.trim()) : []
    }));
    const totalHits = response.data && response.data.totalHits ? response.data.totalHits : hits.length;
    const hasMore = page * limit < totalHits;
    return {
      items,
      meta: {
        source: 'pixabay',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
