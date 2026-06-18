const config = require('../../../config');
const { get } = require('../../../utils/httpClient');

function buildCandidate(url, source, confidence, notes) {
  if (!url) return null;
  return { url, source, confidence, notes };
}

function mergeMetadata(base, next) {
  if (!next) return base;
  return {
    title: base.title || next.title,
    year: base.year || next.year,
    authors: base.authors && base.authors.length ? base.authors : next.authors,
    source: base.source || next.source,
    doi: base.doi || next.doi,
    url: base.url || next.url
  };
}

async function resolveUnpaywall(doi) {
  if (!config.unpaywallEmail) {
    return { candidates: [], metadata: null, message: 'missing_unpaywall_email' };
  }
  const url = `https://api.unpaywall.org/v2/${encodeURIComponent(doi)}?email=${encodeURIComponent(config.unpaywallEmail)}`;
  const response = await get(url);
  const data = response.data || {};
  const best = data.best_oa_location || {};
  const pdfUrl = best.url_for_pdf || null;
  const landing = best.url || null;
  const candidate = buildCandidate(pdfUrl, 'unpaywall', 0.95, 'best_oa_location');
  const metadata = {
    title: data.title,
    year: data.year,
    authors: (data.z_authors || []).map((author) => author.family || author.given).filter(Boolean),
    source: 'unpaywall',
    doi,
    url: landing || (data.doi_url || null)
  };
  return { candidates: candidate ? [candidate] : [], metadata };
}

async function resolveOpenAlex(doi) {
  const encoded = encodeURIComponent(`https://doi.org/${doi}`);
  const mailto = config.contactEmail ? `?mailto=${encodeURIComponent(config.contactEmail)}` : '';
  const url = `https://api.openalex.org/works/${encoded}${mailto}`;
  const response = await get(url);
  const data = response.data || {};
  const best = data.best_oa_location || data.primary_location || {};
  const pdfUrl = best.pdf_url || null;
  const candidate = buildCandidate(pdfUrl, 'openalex', 0.9, 'best_oa_location');
  const metadata = {
    title: data.title,
    year: data.publication_year,
    authors: (data.authorships || []).map((author) => author.author && author.author.display_name).filter(Boolean),
    source: 'openalex',
    doi: doi,
    url: data.id || (data.doi ? data.doi.replace('https://doi.org/', '') : null)
  };
  return { candidates: candidate ? [candidate] : [], metadata };
}

async function resolveCrossref(doi) {
  const url = `https://api.crossref.org/works/${encodeURIComponent(doi)}`;
  const response = await get(url);
  const message = response.data && response.data.message ? response.data.message : {};
  const links = message.link || [];
  const pdfLink = links.find((link) => (link['content-type'] || '').includes('pdf'));
  const candidate = pdfLink ? buildCandidate(pdfLink.URL, 'crossref', 0.7, 'link') : null;
  const metadata = {
    title: Array.isArray(message.title) ? message.title[0] : message.title,
    year: message.issued && message.issued['date-parts'] ? message.issued['date-parts'][0][0] : undefined,
    authors: (message.author || []).map((author) => `${author.given || ''} ${author.family || ''}`.trim()).filter(Boolean),
    source: 'crossref',
    doi: message.DOI || doi,
    url: message.URL
  };
  return { candidates: candidate ? [candidate] : [], metadata };
}

async function resolveSemanticScholar(doi) {
  const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(doi)}`;
  const response = await get(url, {
    params: { fields: 'title,year,authors,url,openAccessPdf' },
    headers: config.s2ApiKey ? { 'x-api-key': config.s2ApiKey } : {}
  });
  const data = response.data || {};
  const pdfUrl = data.openAccessPdf ? data.openAccessPdf.url : null;
  const candidate = buildCandidate(pdfUrl, 'semanticscholar', 0.85, 'openAccessPdf');
  const metadata = {
    title: data.title,
    year: data.year,
    authors: (data.authors || []).map((author) => author.name).filter(Boolean),
    source: 'semanticscholar',
    doi,
    url: data.url
  };
  return { candidates: candidate ? [candidate] : [], metadata };
}

async function resolveDoi(doi) {
  const attempts = [];
  let candidates = [];
  let metadata = {};

  for (const source of config.pdfResolverOrder) {
    try {
      if (source === 'unpaywall') {
        const result = await resolveUnpaywall(doi);
        attempts.push({ source, ok: true, message: result.message || null });
        candidates = candidates.concat(result.candidates || []);
        metadata = mergeMetadata(metadata, result.metadata);
      } else if (source === 'openalex') {
        const result = await resolveOpenAlex(doi);
        attempts.push({ source, ok: true });
        candidates = candidates.concat(result.candidates || []);
        metadata = mergeMetadata(metadata, result.metadata);
      } else if (source === 'crossref') {
        const result = await resolveCrossref(doi);
        attempts.push({ source, ok: true });
        candidates = candidates.concat(result.candidates || []);
        metadata = mergeMetadata(metadata, result.metadata);
      } else if (source === 'semanticscholar') {
        const result = await resolveSemanticScholar(doi);
        attempts.push({ source, ok: true });
        candidates = candidates.concat(result.candidates || []);
        metadata = mergeMetadata(metadata, result.metadata);
      } else {
        attempts.push({ source, ok: false, message: 'not_implemented' });
      }
    } catch (err) {
      attempts.push({ source, ok: false, message: err.message });
    }
  }

  return {
    candidates,
    metadata,
    attempts,
    landingPage: metadata.url || `https://doi.org/${doi}`
  };
}

module.exports = {
  resolve: resolveDoi
};
