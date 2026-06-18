function shorten(text, max = 48) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return '';
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 3)}...`;
}

function formatItemLine(item, index, providerFallback, type) {
  const title = shorten(item.title || item.snippet || 'Untitled', 64);
  const source = item.source || providerFallback || 'source';
  const url = shorten(item.url || '', 40);
  const parts = [`${index + 1}. ${title}`];
  if (type === 'papers' && item.year) {
    parts.push(`(${item.year})`);
  }
  if (source) parts.push(`(${source})`);
  if (url) parts.push(`- ${url}`);
  return parts.join(' ');
}

function renderJobCard({ jobId, type, provider, count, items, hasMore, request, files, showTopItems = true }) {
  const header = `Job ${jobId} selesai\nType: ${type} | Provider: ${provider} | Count: ${count}`;
  const topItems = showTopItems
    ? (items || []).slice(0, 3).map((item, index) => formatItemLine(item, index, provider, type))
    : [];
  const actions = [];

  if (hasMore) {
    actions.push(`!next ${jobId}`);
  }

  if (request && (request.type === 'papers' || request.type === 'datasets')) {
    actions.push(`!watch "${request.keyword}" --type ${request.type} --every daily`);
  }

  if (files && files.length) {
    actions.push(`Files: ${files.join(', ')}`);
  }

  const parts = [header];
  if (topItems.length) {
    parts.push('Top results:');
    parts.push(...topItems);
  }
  if (actions.length) {
    parts.push('Next:');
    parts.push(...actions.map((action) => `- ${action}`));
  }

  return parts.join('\n');
}

module.exports = {
  renderJobCard
};
