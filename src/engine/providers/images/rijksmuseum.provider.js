const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'rijksmuseum',
  type: 'images',
  priority: 5,
  requiredKeys: ['rijksmuseumApiKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.rijksmuseumApiKey) {
      throw new Error('RIJKSMUSEUM_API_KEY is not set');
    }
    const response = await get('https://www.rijksmuseum.nl/api/en/collection', {
      params: {
        key: config.rijksmuseumApiKey,
        q: keyword,
        ps: limit,
        p: page
      }
    });
    const itemsRaw = response.data && response.data.artObjects ? response.data.artObjects : [];
    const items = itemsRaw.map((item) => ({
      title: item.title,
      url: item.links && item.links.web,
      thumbnail: item.webImage ? item.webImage.url : '',
      imageUrl: item.webImage ? item.webImage.url : '',
      sourcePageUrl: item.links && item.links.web,
      source: 'rijksmuseum',
      author: item.principalOrFirstMaker,
      license: '',
      tags: []
    }));
    const total = response.data && response.data.count ? response.data.count : items.length;
    const hasMore = page * limit < total;
    return {
      items,
      meta: {
        source: 'rijksmuseum',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
