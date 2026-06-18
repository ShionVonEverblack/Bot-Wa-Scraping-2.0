const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'kaggle',
  type: 'datasets',
  priority: 10,
  requiredKeys: ['kaggleUsername', 'kaggleKey'],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    if (!config.kaggleUsername || !config.kaggleKey) {
      throw new Error('KAGGLE_USERNAME or KAGGLE_KEY is not set');
    }

    const auth = Buffer.from(`${config.kaggleUsername}:${config.kaggleKey}`).toString('base64');
    const response = await get('https://www.kaggle.com/api/v1/datasets/list', {
      params: {
        search: keyword,
        maxResults: limit,
        page
      },
      headers: {
        Authorization: `Basic ${auth}`
      }
    });

    const results = response.data || [];
    const hasMore = results.length === limit;
    const items = results.map((item) => ({
      title: item.title,
      url: item.url ? `https://www.kaggle.com/${item.url}` : '',
      platform: 'kaggle',
      size: item.size,
      lastUpdated: item.lastUpdated,
      tags: item.tags || [],
      source: 'kaggle'
    }));

    return {
      items,
      meta: {
        source: 'kaggle',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
