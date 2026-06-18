const circuitBreaker = require('../src/services/resilience/circuitBreaker');

test('circuit breaker opens after failures', () => {
  const providerId = 'test-provider';
  for (let i = 0; i < 5; i += 1) {
    circuitBreaker.recordFailure(providerId);
  }
  const result = circuitBreaker.canRequest(providerId);
  expect(result.ok).toBe(false);
});
