const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'europeana',
  type: 'images',
  priority: 5,
  requiredKeys: ['europeanaApiKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.europeanaApiKey) {
      throw new Error('EUROPEANA_API_KEY is not set');
    }
    const start = (page - 1) * limit + 1;
    const response = await get('https://api.europeana.eu/record/v2/search.json', {
      params: {
        wskey: config.europeanaApiKey,
        query: keyword,
        rows: limit,
        start
      }
    });
    const itemsRaw = response.data && response.data.items ? response.data.items : [];
    const items = itemsRaw.map((item) => ({
      title: item.title ? item.title[0] : '',
      url: item.guid || '',
      thumbnail: item.edmPreview ? item.edmPreview[0] : '',
      imageUrl: item.edmPreview ? item.edmPreview[0] : '',
      sourcePageUrl: item.guid || '',
      source: 'europeana',
      author: item.dcCreator ? item.dcCreator[0] : '',
      license: item.rights ? item.rights[0] : '',
      tags: item.dcSubject || []
    }));
    const total = response.data && response.data.totalResults ? response.data.totalResults : items.length;
    const hasMore = start + items.length <= total;
    return {
      items,
      meta: {
        source: 'europeana',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
