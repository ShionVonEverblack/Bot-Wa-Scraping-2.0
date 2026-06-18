const nextHandler = require('../src/commands/handlers/next.handler');

test('next uses nextCursor when available', () => {
  const job = {
    request: { type: 'images', keyword: 'cats', provider: 'auto', delivery: 'dm' },
    pagination: {
      providerId: 'unsplash',
      page: 1,
      nextCursor: '2',
      hasMore: true
    }
  };

  const result = nextHandler.buildNextRequest(job);
  expect(result.request.page).toBe(2);
});
