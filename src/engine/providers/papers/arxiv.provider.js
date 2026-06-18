const { get } = require('../../../utils/httpClient');
const cheerio = require('cheerio');

module.exports = {
  id: 'arxiv',
  type: 'papers',
  priority: 6,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const start = (page - 1) * limit;
    const url = `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(keyword)}&start=${start}&max_results=${limit}`;
    const response = await get(url, { responseType: 'text' });
    const xml = response.data || '';
    const $ = cheerio.load(xml, { xmlMode: true });
    const entries = $('entry');
    const items = [];
    entries.each((_, entry) => {
      const node = $(entry);
      const title = node.find('title').first().text().replace(/\s+/g, ' ').trim();
      const published = node.find('published').first().text();
      const year = published ? new Date(published).getFullYear() : undefined;
      const authors = [];
      node.find('author > name').each((__, el) => {
        const name = $(el).text().trim();
        if (name) authors.push(name);
      });
      let pdfUrl = null;
      node.find('link').each((__, el) => {
        const rel = $(el).attr('rel');
        const titleAttr = $(el).attr('title');
        if (rel === 'related' && titleAttr === 'pdf') {
          pdfUrl = $(el).attr('href');
        }
      });
      const id = node.find('id').first().text().trim();
      items.push({
        title,
        authors,
        year,
        venue: 'arXiv',
        doi: node.find('arxiv\\:doi').first().text() || '',
        url: id,
        abstract: node.find('summary').first().text().replace(/\s+/g, ' ').trim(),
        openAccessPdf: pdfUrl,
        source: 'arxiv'
      });
    });

    return {
      items,
      meta: {
        source: 'arxiv',
        page,
        nextCursor: items.length === limit ? String(page + 1) : null,
        hasMore: items.length === limit
      }
    };
  }
};
