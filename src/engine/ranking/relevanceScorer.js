const { normalizeText, tokenize, jaccardSimilarity } = require('../dedupe/smartDedupe');

const DEFAULT_WEIGHTS = {
  title: 50,
  phrase: 10,
  snippet: 20,
  recency: 15,
  citations: 15,
  doi: 5
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function keywordTokens(keyword) {
  return tokenize(keyword || '');
}

function scoreTitle(title, keyword) {
  const titleTokens = tokenize(title || '');
  const kwTokens = keywordTokens(keyword);
  if (!kwTokens.length) return 0;
  const overlap = jaccardSimilarity(titleTokens, kwTokens);
  return overlap * DEFAULT_WEIGHTS.title;
}

function scorePhrase(title, keyword) {
  const normalizedTitle = normalizeText(title || '');
  const normalizedKeyword = normalizeText(keyword || '');
  if (!normalizedKeyword) return 0;
  return normalizedTitle.includes(normalizedKeyword) ? DEFAULT_WEIGHTS.phrase : 0;
}

function scoreSnippet(snippet, keyword) {
  const snippetTokens = tokenize(snippet || '');
  const kwTokens = keywordTokens(keyword);
  if (!kwTokens.length) return 0;
  const overlap = jaccardSimilarity(snippetTokens, kwTokens);
  return overlap * DEFAULT_WEIGHTS.snippet;
}

function scoreRecency(year) {
  if (!year) return 0;
  const now = new Date().getFullYear();
  const age = now - Number(year);
  if (Number.isNaN(age) || age < 0) return 0;
  if (age <= 2) return DEFAULT_WEIGHTS.recency;
  if (age <= 5) return DEFAULT_WEIGHTS.recency * 0.7;
  if (age <= 10) return DEFAULT_WEIGHTS.recency * 0.4;
  return DEFAULT_WEIGHTS.recency * 0.2;
}

function scoreCitation(citations) {
  if (!citations) return 0;
  const value = Number(citations);
  if (Number.isNaN(value) || value <= 0) return 0;
  const scaled = Math.log10(value + 1) * DEFAULT_WEIGHTS.citations;
  return clamp(scaled, 0, DEFAULT_WEIGHTS.citations);
}

function scoreItems({ type, items, keyword, sort = 'relevance' }) {
  const scored = items.map((item) => {
    let score = 0;
    score += scoreTitle(item.title || '', keyword);
    score += scorePhrase(item.title || '', keyword);

    if (type === 'papers') {
      score += scoreRecency(item.year);
      score += scoreCitation(item.citations || item.citationCount || 0);
      if (item.doi) score += DEFAULT_WEIGHTS.doi;
    }

    if (type === 'general') {
      score += scoreSnippet(item.snippet || '', keyword);
    }

    if (type === 'datasets') {
      if (item.lastUpdated) {
        const year = new Date(item.lastUpdated).getFullYear();
        score += scoreRecency(year);
      }
    }

    return { ...item, score: Math.round(clamp(score, 0, 100)) };
  });

  let sorted = scored;
  if (sort === 'recency') {
    sorted = scored.slice().sort((a, b) => {
      const aYear = a.year || (a.lastUpdated ? new Date(a.lastUpdated).getFullYear() : 0);
      const bYear = b.year || (b.lastUpdated ? new Date(b.lastUpdated).getFullYear() : 0);
      return bYear - aYear;
    });
  } else if (sort === 'citations') {
    sorted = scored.slice().sort((a, b) => (b.citations || b.citationCount || 0) - (a.citations || a.citationCount || 0));
  } else {
    sorted = scored.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  return {
    items: sorted,
    scoring: {
      algorithmVersion: '1.0',
      weights: DEFAULT_WEIGHTS,
      sort,
      thresholds: {
        recencyYears: [2, 5, 10]
      }
    }
  };
}

module.exports = {
  scoreItems
};
