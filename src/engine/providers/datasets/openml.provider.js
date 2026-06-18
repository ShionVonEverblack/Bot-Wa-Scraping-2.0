const { get } = require('../../../utils/httpClient');

module.exports = {
  id: 'openml',
  type: 'datasets',
  priority: 7,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const offset = (page - 1) * limit;
    const response = await get('https://www.openml.org/api/v1/json/data/list', {
      params: {
        search: keyword,
        limit,
        offset
      }
    });
    const data = response.data && response.data.data ? response.data.data : [];
    const items = (data.dataset || []).map((item) => ({
      title: item.name,
      description: item.description || '',
      url: `https://www.openml.org/d/${item.did}`,
      platform: 'openml',
      size: item.NumberOfInstances ? `${item.NumberOfInstances} rows` : '',
      lastUpdated: item.upload_date,
      license: item.licence || '',
      fileTypes: item.format ? [item.format] : [],
      tags: item.tag ? item.tag.split(',') : [],
      source: 'openml'
    }));
    const hasMore = items.length === limit;
    return {
      items,
      meta: {
        source: 'openml',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
