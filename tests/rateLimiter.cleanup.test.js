describe('rateLimiter cleanup', () => {
  const realNow = Date.now;

  afterEach(() => {
    Date.now = realNow;
    jest.resetModules();
    jest.dontMock('../src/config');
  });

  test('removes stale users during opportunistic cleanup', () => {
    jest.doMock('../src/config', () => ({
      userCooldownMs: 100,
      rateLimiterIdleMs: 200
    }));

    const limiter = require('../src/services/security/rateLimiter');

    Date.now = jest.fn(() => 1000);
    expect(limiter.checkCooldown('u1').ok).toBe(true);

    Date.now = jest.fn(() => 32001);
    expect(limiter.checkCooldown('u2').ok).toBe(true);

    const snapshot = limiter.snapshot();
    expect(snapshot.size).toBe(1);
    expect(snapshot.idleMs).toBe(200);
  });
});
