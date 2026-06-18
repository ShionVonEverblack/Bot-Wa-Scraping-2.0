const cheerio = require('cheerio');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'duckduckgo',
  type: 'general',
  priority: 7,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    const url = 'https://html.duckduckgo.com/html/';
    const response = await get(url, {
      params: { q: keyword }
    });

    const $ = cheerio.load(response.data);
    const items = [];
    $('.result').each((_, element) => {
      if (items.length >= limit) return;
      const title = $(element).find('.result__title a').text().trim();
      const snippet = $(element).find('.result__snippet').text().trim();
      const link = $(element).find('.result__title a').attr('href');
      if (title && link) {
        items.push({
          title,
          snippet,
          url: link,
          source: 'duckduckgo'
        });
      }
    });

    return {
      items,
      meta: {
        source: 'duckduckgo'
      }
    };
  }
};
