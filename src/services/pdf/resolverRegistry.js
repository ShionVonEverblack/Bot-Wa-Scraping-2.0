const doiResolver = require('./resolvers/doi.resolver');
const arxivResolver = require('./resolvers/arxiv.resolver');
const pmcResolver = require('./resolvers/pmc.resolver');
const pubmedResolver = require('./resolvers/pubmed.resolver');
const handleResolver = require('./resolvers/handle.resolver');
const urlResolver = require('./resolvers/url.resolver');
const zenodoResolver = require('./resolvers/zenodo.resolver');

async function resolveIdentifier(parsed, options = {}) {
  if (!parsed || parsed.kind === 'UNKNOWN') {
    return { candidates: [], metadata: null, attempts: [{ source: 'parser', ok: false, message: 'Unknown identifier' }] };
  }

  switch (parsed.kind) {
    case 'DOI':
      return doiResolver.resolve(parsed.normalized, options);
    case 'ARXIV':
      return arxivResolver.resolve(parsed.normalized, options);
    case 'PMCID':
      return pmcResolver.resolve(parsed.normalized, options);
    case 'PMID':
      return pubmedResolver.resolve(parsed.normalized, options);
    case 'HANDLE':
      return handleResolver.resolve(parsed.normalized, options);
    case 'URL':
      return urlResolver.resolve(parsed.url || parsed.raw, options);
    case 'ZENODO':
      return zenodoResolver.resolve(parsed.normalized, options);
    case 'ISBN':
    case 'ISSN':
    case 'URN':
    case 'OSF':
    case 'HAL':
    case 'SSRN':
    case 'REPEC':
    case 'CONF_ID':
      return {
        candidates: [],
        metadata: null,
        attempts: [{ source: parsed.kind.toLowerCase(), ok: false, message: 'Discovery only (not implemented yet)' }],
        landingPage: parsed.url || null
      };
    default:
      return { candidates: [], metadata: null, attempts: [{ source: 'resolver', ok: false, message: 'No resolver' }] };
  }
}

function pickBestCandidate(candidates) {
  if (!candidates || !candidates.length) return null;
  const sorted = candidates.slice().sort((a, b) => {
    const scoreA = a.confidence || 0;
    const scoreB = b.confidence || 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    if (a.url && a.url.endsWith('.pdf')) return -1;
    return 0;
  });
  return sorted[0];
}

module.exports = {
  resolveIdentifier,
  pickBestCandidate
};
