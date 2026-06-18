function normalize(items) {
  return (items || []).map((item) => ({
    title: item.title || 'Untitled',
    authors: item.authors || [],
    year: item.year || '',
    venue: item.venue || '',
    doi: item.doi || '',
    url: item.url || '',
    abstract: item.abstract || '',
    openAccessPdf: item.openAccessPdf || null,
    source: item.source || ''
  }));
}

module.exports = {
  normalize
};
