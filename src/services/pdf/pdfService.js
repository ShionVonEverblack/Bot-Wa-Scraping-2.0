const { parseIdentifier } = require('./identifierParser');
const { resolveIdentifier, pickBestCandidate } = require('./resolverRegistry');
const { downloadPdf } = require('./pdfDownloader');
const { normalizeDoi } = require('./identifierParser');
const logger = require('../monitor/logger');

function buildMetadataText(metadata) {
  if (!metadata) return null;
  const lines = [];
  if (metadata.title) lines.push(`Title: ${metadata.title}`);
  if (metadata.authors && metadata.authors.length) lines.push(`Authors: ${metadata.authors.join(', ')}`);
  if (metadata.year) lines.push(`Year: ${metadata.year}`);
  if (metadata.source) lines.push(`Source: ${metadata.source}`);
  if (metadata.doi) lines.push(`DOI: ${metadata.doi}`);
  if (metadata.url) lines.push(`Link: ${metadata.url}`);
  return lines.join('\n');
}

async function resolvePaper({ input, providerHint }) {
  const parsed = parseIdentifier(input);
  const result = await resolveIdentifier(parsed, { providerHint });
  const selected = pickBestCandidate(result.candidates || []);
  return {
    parsed,
    candidates: result.candidates || [],
    metadata: result.metadata || null,
    attempts: result.attempts || [],
    landingPage: result.landingPage || null,
    selected
  };
}

async function resolveAndDownload({ input, outputDir, providerHint, metaOnly }) {
  const resolution = await resolvePaper({ input, providerHint });
  if (metaOnly || !resolution.selected) {
    return { ...resolution, filePath: null, sizeBytes: 0 };
  }

  const download = await downloadPdf(resolution.selected.url, outputDir);
  return { ...resolution, filePath: download.filePath, sizeBytes: download.sizeBytes };
}

async function resolveFromKeywordOrItems({ keyword, items, outputDir }) {
  const keywordDoi = normalizeDoi(keyword);
  if (keywordDoi) {
    try {
      return await resolveAndDownload({ input: keywordDoi, outputDir, metaOnly: false });
    } catch (err) {
      logger.warn('PDF resolve failed for keyword DOI', err);
    }
  }

  for (const item of items || []) {
    const itemDoi = normalizeDoi(item.doi || item.url || item.title);
    if (!itemDoi) continue;
    try {
      return await resolveAndDownload({ input: itemDoi, outputDir, metaOnly: false });
    } catch (err) {
      logger.warn('PDF resolve failed for item DOI', err);
    }
  }

  return null;
}

module.exports = {
  resolvePaper,
  resolveAndDownload,
  resolveFromKeywordOrItems,
  buildMetadataText
};
