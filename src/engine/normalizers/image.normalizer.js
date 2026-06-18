function normalize(items) {
  return (items || []).map((item) => ({
    title: item.title || 'Untitled',
    url: item.url || '',
    thumbnail: item.thumbnail || item.thumbnailUrl || item.url || '',
    imageUrl: item.imageUrl || item.thumbnailUrl || item.thumbnail || item.url || '',
    thumbnailUrl: item.thumbnailUrl || item.thumbnail || item.url || '',
    sourcePageUrl: item.sourcePageUrl || item.url || '',
    source: item.source || item.sourceProvider || '',
    sourceProvider: item.sourceProvider || item.source || '',
    author: item.author || '',
    authorUrl: item.authorUrl || '',
    license: item.license || null,
    licenseUrl: item.licenseUrl || null,
    tags: item.tags || [],
    width: item.width || null,
    height: item.height || null,
    publishedAt: item.publishedAt || null
  }));
}

module.exports = {
  normalize
};
