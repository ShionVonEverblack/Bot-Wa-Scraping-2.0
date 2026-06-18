const { get } = require('../../../utils/httpClient');
const cheerio = require('cheerio');

function buildCandidate(url, source, confidence, notes) {
  if (!url) return null;
  return { url, source, confidence, notes };
}

async function fetchMetadata(arxivId) {
  const url = `http://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`;
  const response = await get(url, { responseType: 'text' });
  const xml = response.data || '';
  const $ = cheerio.load(xml, { xmlMode: true });
  const entry = $('entry');
  if (!entry.length) return null;
  const title = entry.find('title').first().text().replace(/\s+/g, ' ').trim();
  const published = entry.find('published').first().text();
  const year = published ? new Date(published).getFullYear() : undefined;
  const authors = [];
  entry.find('author > name').each((_, el) => {
    const name = $(el).text().trim();
    if (name) authors.push(name);
  });
  const landing = entry.find('id').first().text().trim();
  return { title, year, authors, url: landing, source: 'arxiv', doi: null };
}

async function resolveArxiv(arxivId) {
  const pdfUrl = `https://arxiv.org/pdf/${arxivId}.pdf`;
  const landing = `https://arxiv.org/abs/${arxivId}`;
  const metadata = await fetchMetadata(arxivId);
  const candidate = buildCandidate(pdfUrl, 'arxiv', 0.98, 'direct_pdf');
  return {
    candidates: candidate ? [candidate] : [],
    metadata: metadata || { url: landing, source: 'arxiv' },
    attempts: [{ source: 'arxiv', ok: true }],
    landingPage: landing
  };
}

module.exports = {
  resolve: resolveArxiv
};
