const cheerio = require('cheerio');
const { fetchHtmlSafe } = require('../pdfDownloader');
const { normalizeDoi } = require('../identifierParser');
const doiResolver = require('./doi.resolver');

function extractMetaDoi($) {
  const metaNames = ['citation_doi', 'dc.identifier', 'prism.doi', 'doi'];
  for (const name of metaNames) {
    const value = $(`meta[name="${name}"]`).attr('content') || $(`meta[name="${name.toUpperCase()}"]`).attr('content');
    const doi = normalizeDoi(value);
    if (doi) return doi;
  }
  const metaProperty = $(`meta[property="citation_doi"]`).attr('content');
  const doiFromProperty = normalizeDoi(metaProperty);
  if (doiFromProperty) return doiFromProperty;
  return null;
}

function extractPdfLinks($, baseUrl) {
  const links = new Set();
  $('a[href$=".pdf"]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) links.add(href);
  });
  $('link[type="application/pdf"]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) links.add(href);
  });
  const results = [];
  for (const href of links) {
    try {
      const url = new URL(href, baseUrl).toString();
      results.push(url);
    } catch (err) {
      // ignore invalid URL
    }
  }
  return results;
}

async function resolveUrl(url) {
  const attempts = [];
  try {
    const { html, finalUrl } = await fetchHtmlSafe(url);
    const $ = cheerio.load(html || '');
    const doi = extractMetaDoi($);
    if (doi) {
      attempts.push({ source: 'url', ok: true, message: 'doi_found' });
      const doiResult = await doiResolver.resolve(doi);
      return {
        ...doiResult,
        attempts: attempts.concat(doiResult.attempts || []),
        landingPage: finalUrl || url
      };
    }
    const pdfLinks = extractPdfLinks($, finalUrl || url);
    attempts.push({ source: 'url', ok: true, message: pdfLinks.length ? 'pdf_links_found' : 'no_pdf_link' });
    const candidates = pdfLinks.map((link) => ({ url: link, source: 'url', confidence: 0.6, notes: 'page_pdf_link' }));
    return {
      candidates,
      metadata: { source: 'url', url: finalUrl || url },
      attempts,
      landingPage: finalUrl || url
    };
  } catch (err) {
    attempts.push({ source: 'url', ok: false, message: err.message });
    return {
      candidates: [],
      metadata: { source: 'url', url },
      attempts,
      landingPage: url
    };
  }
}

module.exports = {
  resolve: resolveUrl
};
