function normalize(items) {
  return (items || []).map((item) => ({
    title: item.title || 'Untitled',
    snippet: item.snippet || '',
    url: item.url || '',
    source: item.source || ''
  }));
}

module.exports = {
  normalize
};
