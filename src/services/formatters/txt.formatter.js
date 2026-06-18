function format({ items }) {
  const lines = (items || []).map((item, index) => {
    const title = item.title || item.snippet || 'Untitled';
    const url = item.url ? ` - ${item.url}` : '';
    return `${index + 1}. ${title}${url}`;
  });
  return {
    ext: 'txt',
    contentType: 'text/plain',
    isBinary: false,
    content: lines.join('\n')
  };
}

module.exports = {
  format
};
