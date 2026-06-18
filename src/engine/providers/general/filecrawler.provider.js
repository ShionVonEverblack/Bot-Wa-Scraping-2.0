const cheerio = require('cheerio');
const { get } = require('../../../utils/httpClient');

const FILE_EXTENSIONS = ['.pdf', '.csv', '.tsv', '.xlsx', '.xls', '.json', '.jsonl', '.zip', '.parquet'];

function isUrl(text) {
  try {
    const parsed = new URL(text);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch (err) {
    return false;
  }
}

function normalizeLink(baseUrl, link) {
  try {
    return new URL(link, baseUrl).toString();
  } catch (err) {
    return '';
  }
}

function looksLikeFile(link) {
  const lower = String(link || '').toLowerCase();
  return FILE_EXTENSIONS.some((ext) => lower.includes(ext));
}

module.exports = {
  id: 'filecrawler',
  type: 'general',
  priority: 2,
  requiredKeys: [],
  supportsPagination: { page: false, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit }) {
    if (!isUrl(keyword)) {
      return { items: [], meta: { source: 'filecrawler', hasMore: false, page: 1 } };
    }

    const response = await get(keyword);
    const $ = cheerio.load(response.data);
    const items = [];
    $('a[href]').each((_, element) => {
      if (items.length >= limit) return;
      const href = $(element).attr('href');
      const text = $(element).text().trim();
      if (!looksLikeFile(href)) return;
      const url = normalizeLink(keyword, href);
      if (!url) return;
      items.push({
        title: text || url.split('/').pop() || 'File',
        snippet: text || '',
        url,
        source: 'filecrawler'
      });
    });

    return {
      items,
      meta: {
        source: 'filecrawler',
        page: 1,
        nextCursor: null,
        hasMore: false
      }
    };
  }
};
