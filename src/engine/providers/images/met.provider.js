const { get } = require('../../../utils/httpClient');

async function fetchObject(id) {
  const response = await get(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);
  return response.data || {};
}

module.exports = {
  id: 'met',
  type: 'images',
  priority: 5,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://collectionapi.metmuseum.org/public/collection/v1/search', {
      params: {
        q: keyword,
        hasImages: true
      }
    });
    const ids = response.data && response.data.objectIDs ? response.data.objectIDs : [];
    const start = (page - 1) * limit;
    const slice = ids.slice(start, start + limit);
    const items = [];
    for (const id of slice) {
      const obj = await fetchObject(id);
      items.push({
        title: obj.title,
        url: obj.objectURL,
        thumbnail: obj.primaryImageSmall || obj.primaryImage,
        imageUrl: obj.primaryImage || obj.primaryImageSmall || '',
        sourcePageUrl: obj.objectURL,
        source: 'met',
        author: obj.artistDisplayName,
        license: '',
        tags: obj.tags ? obj.tags.map((tag) => tag.term) : []
      });
    }
    const hasMore = start + slice.length < ids.length;
    return {
      items,
      meta: {
        source: 'met',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
