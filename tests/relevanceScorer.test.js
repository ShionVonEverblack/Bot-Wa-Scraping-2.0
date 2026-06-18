const { scoreItems } = require('../src/engine/ranking/relevanceScorer');

test('relevance scoring sorts higher matches first', () => {
  const items = [
    { title: 'Random title', year: 2010 },
    { title: 'Graph neural networks tutorial', year: 2024 }
  ];

  const result = scoreItems({ type: 'papers', items, keyword: 'graph neural networks', sort: 'relevance' });
  expect(result.items[0].title).toBe('Graph neural networks tutorial');
});
