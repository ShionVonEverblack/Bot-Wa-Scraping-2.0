const cheerio = require('cheerio');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'html',
  type: 'general',
  priority: 1,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    const response = await get('https://html.duckduckgo.com/html/', {
      params: { q: keyword }
    });

    const $ = cheerio.load(response.data);
    const items = [];
    $('.result').each((_, element) => {
      if (items.length >= limit) return;
      const title = $(element).find('.result__title').text().trim();
      const snippet = $(element).find('.result__snippet').text().trim();
      const link = $(element).find('.result__title a').attr('href');
      if (title && link) {
        items.push({
          title,
          snippet,
          url: link,
          source: 'html'
        });
      }
    });

    return {
      items,
      meta: {
        source: 'html',
        hasMore: false
      }
    };
  }
};
