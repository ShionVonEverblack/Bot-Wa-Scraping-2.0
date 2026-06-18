const { get } = require('../../../utils/httpClient');
const pmcResolver = require('./pmc.resolver');
const doiResolver = require('./doi.resolver');

async function resolvePubmed(pmid) {
  const attempts = [];
  const id = String(pmid).trim();
  try {
    const idconvUrl = `https://www.ncbi.nlm.nih.gov/pmc/utils/idconv/v1.0/?ids=${encodeURIComponent(id)}&format=json`;
    const response = await get(idconvUrl);
    const records = response.data && response.data.records ? response.data.records : [];
    const record = records[0] || {};
    if (record.pmcid) {
      attempts.push({ source: 'pubmed', ok: true, message: 'pmcid_found' });
      const pmcResult = await pmcResolver.resolve(record.pmcid);
      return {
        ...pmcResult,
        attempts: attempts.concat(pmcResult.attempts || [])
      };
    }
    if (record.doi) {
      attempts.push({ source: 'pubmed', ok: true, message: 'doi_found' });
      const doiResult = await doiResolver.resolve(record.doi);
      return {
        ...doiResult,
        attempts: attempts.concat(doiResult.attempts || [])
      };
    }
    attempts.push({ source: 'pubmed', ok: false, message: 'no_pmcid_or_doi' });
    const summary = await get(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${encodeURIComponent(id)}&retmode=json`);
    const data = summary.data && summary.data.result ? summary.data.result[id] : null;
    const metadata = data
      ? {
          title: data.title,
          year: data.pubdate ? Number(String(data.pubdate).slice(0, 4)) : undefined,
          authors: (data.authors || []).map((item) => item.name).filter(Boolean),
          source: 'pubmed',
          url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
          doi: null
        }
      : { source: 'pubmed', url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` };

    return {
      candidates: [],
      metadata,
      attempts,
      landingPage: metadata.url
    };
  } catch (err) {
    attempts.push({ source: 'pubmed', ok: false, message: err.message });
    return {
      candidates: [],
      metadata: { source: 'pubmed', url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` },
      attempts,
      landingPage: `https://pubmed.ncbi.nlm.nih.gov/${id}/`
    };
  }
}

module.exports = {
  resolve: resolvePubmed
};
