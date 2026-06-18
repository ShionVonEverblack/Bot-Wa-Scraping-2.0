const { routeProviders } = require('../src/engine/providerRouter');

test('DOI prefers openalex for papers', () => {
  const result = routeProviders({
    type: 'papers',
    keyword: '10.1000/xyz123',
    providerHint: 'auto',
    providerFallback: true
  });

  expect(result.providers[0].id).toBe('openalex');
});
