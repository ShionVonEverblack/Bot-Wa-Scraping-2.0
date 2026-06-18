const { get } = require('../../../utils/httpClient');
const cheerio = require('cheerio');

function buildCandidate(url, source, confidence, notes) {
  if (!url) return null;
  return { url, source, confidence, notes };
}

async function resolvePmc(pmcid) {
  const attempts = [];
  const id = pmcid.toUpperCase().startsWith('PMC') ? pmcid.toUpperCase() : `PMC${pmcid}`;
  try {
    const oaUrl = `https://www.ncbi.nlm.nih.gov/pmc/utils/oa/oa.fcgi?id=${encodeURIComponent(id)}`;
    const response = await get(oaUrl, { responseType: 'text' });
    const xml = response.data || '';
    const $ = cheerio.load(xml, { xmlMode: true });
    const link = $('link[format="pdf"]').attr('href');
    const candidate = buildCandidate(link, 'pmc', 0.95, 'oa_fcgi');
    attempts.push({ source: 'pmc', ok: true });
    return {
      candidates: candidate ? [candidate] : [],
      metadata: { source: 'pmc', url: `https://www.ncbi.nlm.nih.gov/pmc/articles/${id}/` },
      attempts,
      landingPage: `https://www.ncbi.nlm.nih.gov/pmc/articles/${id}/`
    };
  } catch (err) {
    attempts.push({ source: 'pmc', ok: false, message: err.message });
    return {
      candidates: [],
      metadata: { source: 'pmc', url: `https://www.ncbi.nlm.nih.gov/pmc/articles/${id}/` },
      attempts,
      landingPage: `https://www.ncbi.nlm.nih.gov/pmc/articles/${id}/`
    };
  }
}

module.exports = {
  resolve: resolvePmc
};
