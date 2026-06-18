const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'flickr',
  type: 'images',
  priority: 7,
  requiredKeys: ['flickrApiKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.flickrApiKey) {
      throw new Error('FLICKR_API_KEY is not set');
    }
    const response = await get('https://www.flickr.com/services/rest/', {
      params: {
        method: 'flickr.photos.search',
        api_key: config.flickrApiKey,
        text: keyword,
        per_page: limit,
        page,
        format: 'json',
        nojsoncallback: 1,
        extras: 'url_m,owner_name,license,tags'
      }
    });
    const photos = response.data && response.data.photos ? response.data.photos.photo : [];
    const items = photos.map((photo) => ({
      title: photo.title,
      url: photo.url_m,
      thumbnail: photo.url_m,
      imageUrl: photo.url_m,
      sourcePageUrl: photo.owner && photo.id ? `https://www.flickr.com/photos/${photo.owner}/${photo.id}` : '',
      source: 'flickr',
      author: photo.ownername,
      license: photo.license,
      tags: photo.tags ? photo.tags.split(' ') : []
    }));
    const totalPages = response.data && response.data.photos ? response.data.photos.pages : page;
    const hasMore = page < totalPages;
    return {
      items,
      meta: {
        source: 'flickr',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
