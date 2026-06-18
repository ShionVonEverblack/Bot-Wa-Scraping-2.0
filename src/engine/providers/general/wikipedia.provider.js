const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'wikipedia',
  type: 'general',
  priority: 9,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: true },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1, cursor }) {
    const offset = cursor ? Number.parseInt(cursor, 10) || 0 : (page - 1) * limit;
    const baseUrl = `https://${config.wikipediaLang}.wikipedia.org/w/api.php`;
    const response = await get(baseUrl, {
      params: {
        action: 'query',
        list: 'search',
        srsearch: keyword,
        srlimit: limit,
        sroffset: offset,
        format: 'json'
      }
    });

    const results = response.data && response.data.query && response.data.query.search ? response.data.query.search : [];
    const nextOffset = response.data && response.data.continue ? response.data.continue.sroffset : null;
    const hasMore = nextOffset !== null && nextOffset !== undefined;
    const items = results.map((item) => ({
      title: item.title,
      snippet: item.snippet.replace(/<[^>]+>/g, ''),
      url: `https://${config.wikipediaLang}.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/\s+/g, '_'))}`,
      source: 'wikipedia'
    }));

    return {
      items,
      meta: {
        source: 'wikipedia',
        page: cursor ? undefined : page,
        nextCursor: hasMore ? String(nextOffset) : null,
        hasMore
      }
    };
  }
};
