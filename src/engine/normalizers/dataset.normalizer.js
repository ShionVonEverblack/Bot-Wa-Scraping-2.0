function normalize(items) {
  return (items || []).map((item) => ({
    title: item.title || 'Untitled',
    description: item.description || item.snippet || '',
    url: item.url || '',
    platform: item.platform || '',
    size: item.size || '',
    lastUpdated: item.lastUpdated || '',
    license: item.license || '',
    fileTypes: item.fileTypes || [],
    tags: item.tags || [],
    source: item.source || ''
  }));
}

module.exports = {
  normalize
};
