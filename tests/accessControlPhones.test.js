describe('accessControl phone allowlist', () => {
  beforeEach(() => {
    jest.resetModules();
    process.env.PHONE_CANONICAL_COUNTRY_CODE = '62';
    process.env.PHONE_NORMALIZE_STRICT = 'true';
    process.env.ALLOW_USER_PHONES = '0812345678,628111111111';
    process.env.DENY_USER_PHONES = '';
    process.env.ALLOW_GROUP_IDS = '';
    process.env.DENY_GROUP_IDS = '';
  });

  test('allows normalized phone in allowlist', () => {
    const accessControl = require('../src/services/security/accessControl');
    const result = accessControl.isAllowed({ chatId: null, userPhone: '0812345678', isGroup: false });
    expect(result.allowed).toBe(true);
  });

  test('denies unknown phone when allowlist set', () => {
    const accessControl = require('../src/services/security/accessControl');
    const result = accessControl.isAllowed({ chatId: null, userPhone: '0812999999', isGroup: false });
    expect(result.allowed).toBe(false);
  });
});
