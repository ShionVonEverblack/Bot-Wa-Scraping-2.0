jest.mock('../src/services/pdf/doiDetector', () => ({
  detectDoi: jest.fn(() => null)
}));

jest.mock('../src/engine/providers', () => {
  const providers = [
    {
      id: 'kaggle',
      type: 'datasets',
      priority: 100,
      requiredKeys: ['kaggleUsername', 'kaggleKey']
    },
    {
      id: 'openml',
      type: 'datasets',
      priority: 80,
      requiredKeys: []
    }
  ];
  return {
    getProvidersByType: jest.fn((type) => providers.filter((provider) => provider.type === type)),
    getProviderById: jest.fn((id) => providers.find((provider) => provider.id === id)),
    getProviderKeyStatus: jest.fn((provider) => {
      if (provider.id === 'kaggle') {
        return { ok: false, missing: ['kaggleUsername', 'kaggleKey'] };
      }
      return { ok: true, missing: [] };
    }),
    isProviderEnabled: jest.fn(() => true)
  };
});

const { routeProviders } = require('../src/engine/providerRouter');

test('datasets route falls back when kaggle key is missing', () => {
  const routed = routeProviders({
    type: 'datasets',
    keyword: 'climate data',
    providerHint: 'auto',
    providerFallback: true
  });

  expect(routed.providers.map((provider) => provider.id)).toEqual(['openml']);
});
