const config = require('../../config');
const { get } = require('../../utils/httpClient');

async function resolveOpenAccess(doi) {
  const encoded = encodeURIComponent(`https://doi.org/${doi}`);
  const mailto = config.contactEmail ? `&mailto=${encodeURIComponent(config.contactEmail)}` : '';
  const url = `https://api.openalex.org/works/${encoded}?per-page=1${mailto}`;

  const response = await get(url);
  const data = response.data || {};
  const best = data.best_oa_location || data.primary_location || {};
  const pdfUrl = best.pdf_url || (best.landing_page_url && best.landing_page_url.endsWith('.pdf') ? best.landing_page_url : null);

  return {
    pdfUrl,
    source: 'openalex',
    raw: data
  };
}

module.exports = {
  resolveOpenAccess
};
