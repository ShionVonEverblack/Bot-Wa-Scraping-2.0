describe('normalizePhone', () => {
  beforeEach(() => {
    jest.resetModules();
    process.env.PHONE_CANONICAL_COUNTRY_CODE = '62';
    process.env.PHONE_NORMALIZE_STRICT = 'true';
  });

  test('normalizes local 0-prefixed number', () => {
    const { normalizePhone } = require('../src/services/identity/phone');
    expect(normalizePhone('0812-345-678')).toBe('62812345678');
  });

  test('normalizes +62 format', () => {
    const { normalizePhone } = require('../src/services/identity/phone');
    expect(normalizePhone('+62 812 3456 7890')).toBe('6281234567890');
  });

  test('rejects invalid short input', () => {
    const { normalizePhone } = require('../src/services/identity/phone');
    expect(normalizePhone('62812xxxx')).toBeNull();
  });
});
