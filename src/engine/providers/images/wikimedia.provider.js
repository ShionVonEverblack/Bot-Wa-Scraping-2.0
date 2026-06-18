const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'wikimedia',
  type: 'images',
  priority: 9,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const response = await get('https://commons.wikimedia.org/w/api.php', {
      params: {
        action: 'query',
        format: 'json',
        generator: 'search',
        gsrsearch: keyword,
        gsrlimit: limit,
        gsrnamespace: 6,
        gsroffset: (page - 1) * limit,
        prop: 'imageinfo',
        iiprop: 'url|extmetadata'
      }
    });
    const pages = response.data && response.data.query ? response.data.query.pages : {};
    const items = Object.values(pages || {}).map((pageItem) => {
      const info = pageItem.imageinfo && pageItem.imageinfo[0] ? pageItem.imageinfo[0] : {};
      const metadata = info.extmetadata || {};
      return {
        title: pageItem.title,
        url: info.url,
        thumbnail: info.thumburl || info.url,
        imageUrl: info.url,
        sourcePageUrl: info.descriptionurl || '',
        source: 'wikimedia',
        author: metadata.Artist ? metadata.Artist.value : '',
        license: metadata.LicenseShortName ? metadata.LicenseShortName.value : '',
        tags: []
      };
    });
    const hasMore = items.length === limit;
    return {
      items,
      meta: {
        source: 'wikimedia',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
