function shorten(text, max = 48) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return '';
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 3)}...`;
}

function formatLine(item, index, type) {
  const title = shorten(item.title || item.snippet || 'Untitled', 64);
  const year = type === 'papers' ? item.year : item.lastUpdated ? new Date(item.lastUpdated).getFullYear() : null;
  const source = item.source || 'source';
  const url = shorten(item.url || '', 40);
  const parts = [`${index + 1}. ${title}`];
  if (year) parts.push(`(${year})`);
  if (source) parts.push(`[${source}]`);
  if (url) parts.push(`- ${url}`);
  return parts.join(' ');
}

function renderPreviewCards({ type, items }) {
  if (!['papers', 'datasets'].includes(type)) return null;
  const top = (items || []).slice(0, 3);
  if (!top.length) return null;
  const lines = top.map((item, index) => formatLine(item, index, type));
  return ['Preview (top 3):', ...lines].join('\n');
}

module.exports = {
  renderPreviewCards
};
