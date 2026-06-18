function format({ items, meta, type }) {
  const payload = {
    meta: {
      type,
      count: items.length,
      ...meta
    },
    items
  };

  return {
    ext: 'json',
    contentType: 'application/json',
    isBinary: false,
    content: JSON.stringify(payload, null, 2)
  };
}

module.exports = {
  format
};
