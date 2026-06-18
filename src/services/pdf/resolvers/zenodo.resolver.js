const { get } = require('../../../utils/httpClient');

function buildCandidate(url, source, confidence, notes) {
  if (!url) return null;
  return { url, source, confidence, notes };
}

async function resolveZenodo(recordId) {
  const attempts = [];
  try {
    const url = `https://zenodo.org/api/records/${encodeURIComponent(recordId)}`;
    const response = await get(url);
    const data = response.data || {};
    const files = data.files || [];
    const pdfFile = files.find((file) => (file.key || '').toLowerCase().endsWith('.pdf'));
    const candidate = pdfFile
      ? buildCandidate(pdfFile.links && pdfFile.links.self, 'zenodo', 0.9, 'record_pdf')
      : null;

    const metadata = {
      title: data.metadata && data.metadata.title,
      year: data.metadata && data.metadata.publication_date ? new Date(data.metadata.publication_date).getFullYear() : undefined,
      authors: (data.metadata && data.metadata.creators ? data.metadata.creators.map((creator) => creator.name) : []).filter(Boolean),
      source: 'zenodo',
      doi: data.metadata && data.metadata.doi,
      url: data.links && data.links.html
    };
    attempts.push({ source: 'zenodo', ok: true, message: pdfFile ? 'pdf_found' : 'no_pdf' });
    return {
      candidates: candidate ? [candidate] : [],
      metadata,
      attempts,
      landingPage: metadata.url
    };
  } catch (err) {
    attempts.push({ source: 'zenodo', ok: false, message: err.message });
    return {
      candidates: [],
      metadata: { source: 'zenodo', url: `https://zenodo.org/record/${recordId}` },
      attempts,
      landingPage: `https://zenodo.org/record/${recordId}`
    };
  }
}

module.exports = {
  resolve: resolveZenodo
};
