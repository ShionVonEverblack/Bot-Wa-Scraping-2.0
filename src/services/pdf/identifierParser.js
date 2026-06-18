const DOI_REGEX = /10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i;
const ISSN_REGEX = /\b\d{4}-\d{3}[\dX]\b/i;
const ARXIV_REGEX = /\b(\d{4}\.\d{4,5}(v\d+)?)\b/i;
const ARXIV_LEGACY_REGEX = /\b[a-z-]+\/\d{7}(v\d+)?\b/i;

function normalizeDoi(value) {
  const match = String(value || '').match(DOI_REGEX);
  if (!match) return null;
  return match[0].toLowerCase();
}

function normalizeArxiv(value) {
  const text = String(value || '').trim();
  const match = text.match(ARXIV_REGEX) || text.match(ARXIV_LEGACY_REGEX);
  if (!match) return null;
  return match[0].toLowerCase();
}

function normalizeIsbn(value) {
  const cleaned = String(value || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  if (cleaned.length === 10 && isValidIsbn10(cleaned)) return cleaned;
  if (cleaned.length === 13 && isValidIsbn13(cleaned)) return cleaned;
  return null;
}

function isValidIsbn10(isbn) {
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    const digit = Number.parseInt(isbn[i], 10);
    if (Number.isNaN(digit)) return false;
    sum += digit * (10 - i);
  }
  const last = isbn[9] === 'X' ? 10 : Number.parseInt(isbn[9], 10);
  if (Number.isNaN(last)) return false;
  sum += last;
  return sum % 11 === 0;
}

function isValidIsbn13(isbn) {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const digit = Number.parseInt(isbn[i], 10);
    if (Number.isNaN(digit)) return false;
    sum += digit * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  const last = Number.parseInt(isbn[12], 10);
  return check === last;
}

function normalizeIssn(value) {
  const match = String(value || '').match(ISSN_REGEX);
  if (!match) return null;
  return match[0].toUpperCase();
}

function extractFromUrl(url) {
  const lower = url.toLowerCase();
  if (lower.includes('doi.org/')) {
    const doi = normalizeDoi(url);
    if (doi) return { kind: 'DOI', normalized: doi, url: `https://doi.org/${doi}` };
  }
  if (lower.includes('arxiv.org/')) {
    const arxiv = normalizeArxiv(url);
    if (arxiv) return { kind: 'ARXIV', normalized: arxiv, url };
  }
  if (lower.includes('hdl.handle.net/')) {
    const handle = url.split('hdl.handle.net/')[1];
    if (handle) return { kind: 'HANDLE', normalized: handle };
  }
  if (lower.includes('zenodo.org/record/') || lower.includes('zenodo.org/records/')) {
    const parts = url.split('/');
    const id = parts.find((part) => /^\d+$/.test(part));
    if (id) return { kind: 'ZENODO', normalized: id };
  }
  if (lower.includes('osf.io/')) {
    const parts = url.split('/');
    const id = parts.find((part) => /^[a-z0-9]{5,}$/.test(part));
    if (id) return { kind: 'OSF', normalized: id };
  }
  if (lower.includes('pmc/articles/pmc')) {
    const match = url.match(/PMC\d+/i);
    if (match) return { kind: 'PMCID', normalized: match[0].toUpperCase() };
  }
  if (lower.includes('pubmed.ncbi.nlm.nih.gov/')) {
    const match = url.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/i);
    if (match) return { kind: 'PMID', normalized: match[1] };
  }
  if (lower.includes('ssrn.com')) {
    const match = url.match(/abstract_id=(\d+)/i) || url.match(/abs\/(\d+)/i);
    if (match) return { kind: 'SSRN', normalized: match[1] };
  }
  if (lower.includes('hal.science') || lower.includes('hal.archives-ouvertes.fr')) {
    const match = url.match(/hal-\d+/i);
    if (match) return { kind: 'HAL', normalized: match[0].toLowerCase() };
  }
  if (lower.includes('ideas.repec.org') || lower.includes('repec.org')) {
    return { kind: 'REPEC', normalized: url };
  }
  return { kind: 'URL', url };
}

function parseIdentifier(inputText) {
  const raw = String(inputText || '').trim();
  if (!raw) return { kind: 'UNKNOWN', raw };

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const result = extractFromUrl(parsed.toString());
      return { ...result, raw, url: result.url || parsed.toString() };
    } catch (err) {
      return { kind: 'URL', raw, url: raw };
    }
  }

  const doi = normalizeDoi(raw);
  if (doi) return { kind: 'DOI', raw, normalized: doi, url: `https://doi.org/${doi}` };

  if (/^doi:/i.test(raw)) {
    const doiValue = normalizeDoi(raw);
    if (doiValue) return { kind: 'DOI', raw, normalized: doiValue, url: `https://doi.org/${doiValue}` };
  }

  if (/^arxiv:/i.test(raw)) {
    const arxiv = normalizeArxiv(raw.replace(/^arxiv:/i, ''));
    if (arxiv) return { kind: 'ARXIV', raw, normalized: arxiv };
  }
  const arxiv = normalizeArxiv(raw);
  if (arxiv) return { kind: 'ARXIV', raw, normalized: arxiv };

  if (/^pmcid:/i.test(raw) || /^pmc\d+/i.test(raw)) {
    const match = raw.match(/PMC\d+/i);
    if (match) return { kind: 'PMCID', raw, normalized: match[0].toUpperCase() };
  }

  if (/^pmid:/i.test(raw)) {
    const match = raw.match(/(\d+)/);
    if (match) return { kind: 'PMID', raw, normalized: match[1] };
  }

  if (/^\d{7,9}$/.test(raw)) {
    return { kind: 'PMID', raw, normalized: raw };
  }

  if (/^hdl:/i.test(raw)) {
    const handle = raw.replace(/^hdl:/i, '').trim();
    if (handle) return { kind: 'HANDLE', raw, normalized: handle };
  }

  if (/^urn:/i.test(raw)) {
    return { kind: 'URN', raw, normalized: raw };
  }

  if (/^zenodo:/i.test(raw)) {
    const id = raw.replace(/^zenodo:/i, '').trim();
    if (id) return { kind: 'ZENODO', raw, normalized: id };
  }

  if (/^osf:/i.test(raw)) {
    const id = raw.replace(/^osf:/i, '').trim();
    if (id) return { kind: 'OSF', raw, normalized: id };
  }

  if (/^hal:/i.test(raw)) {
    const id = raw.replace(/^hal:/i, '').trim();
    if (id) return { kind: 'HAL', raw, normalized: id };
  }

  if (/^ssrn:/i.test(raw)) {
    const id = raw.replace(/^ssrn:/i, '').trim();
    if (id) return { kind: 'SSRN', raw, normalized: id };
  }

  if (/^repec:/i.test(raw)) {
    return { kind: 'REPEC', raw, normalized: raw };
  }

  const isbn = normalizeIsbn(raw);
  if (isbn) return { kind: 'ISBN', raw, normalized: isbn };

  const issn = normalizeIssn(raw);
  if (issn) return { kind: 'ISSN', raw, normalized: issn };

  const confMatch = raw.match(/(ieee|acm)\s*[:#]?\s*(\d{6,})/i);
  if (confMatch) {
    return { kind: 'CONF_ID', raw, normalized: `${confMatch[1].toUpperCase()}:${confMatch[2]}` };
  }

  return { kind: 'UNKNOWN', raw };
}

module.exports = {
  parseIdentifier,
  normalizeDoi,
  normalizeArxiv,
  normalizeIsbn,
  normalizeIssn
};
