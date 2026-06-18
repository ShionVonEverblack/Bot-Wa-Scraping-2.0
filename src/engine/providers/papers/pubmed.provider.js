const { get } = require('../../../utils/httpClient');

async function fetchSummaries(ids) {
  if (!ids.length) return [];
  const response = await get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi', {
    params: {
      db: 'pubmed',
      id: ids.join(','),
      retmode: 'json'
    }
  });
  const result = response.data && response.data.result ? response.data.result : {};
  return ids.map((id) => result[id]).filter(Boolean);
}

module.exports = {
  id: 'pubmed',
  type: 'papers',
  priority: 4,
  requiredKeys: [],
  supportsPagination: { page: true, cursor: false },
  supports: { keyword: true, limit: true },
  async scrape({ keyword, limit, page = 1 }) {
    const retstart = (page - 1) * limit;
    const search = await get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi', {
      params: {
        db: 'pubmed',
        term: keyword,
        retmax: limit,
        retstart,
        retmode: 'json'
      }
    });
    const ids = search.data && search.data.esearchresult ? search.data.esearchresult.idlist : [];
    const summaries = await fetchSummaries(ids);
    const items = summaries.map((item) => ({
      title: item.title,
      authors: (item.authors || []).map((author) => author.name).filter(Boolean),
      year: item.pubdate ? Number(String(item.pubdate).slice(0, 4)) : undefined,
      venue: item.fulljournalname || '',
      doi: item.elocationid && item.elocationid.includes('doi:') ? item.elocationid.replace('doi:', '') : '',
      url: `https://pubmed.ncbi.nlm.nih.gov/${item.uid}/`,
      abstract: '',
      openAccessPdf: null,
      source: 'pubmed'
    }));
    const total = search.data && search.data.esearchresult ? Number(search.data.esearchresult.count) : items.length;
    const hasMore = retstart + items.length < total;
    return {
      items,
      meta: {
        source: 'pubmed',
        page,
        nextCursor: hasMore ? String(page + 1) : null,
        hasMore
      }
    };
  }
};
