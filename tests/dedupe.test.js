const { dedupeItems } = require('../src/engine/dedupe/smartDedupe');

test('smart dedupe removes near-duplicates', () => {
  const items = [
    { title: 'Graph Neural Networks for Traffic', url: 'https://example.com/a' },
    { title: 'Graph neural networks for traffic', url: 'https://example.com/b' },
    { title: 'Completely different title', url: 'https://example.com/c' }
  ];

  const result = dedupeItems({ type: 'papers', items, mode: 'smart', threshold: 0.8 });
  expect(result.items.length).toBe(2);
});
