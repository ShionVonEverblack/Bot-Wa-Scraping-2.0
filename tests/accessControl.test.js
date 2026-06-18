const config = require('../src/config');
const accessControl = require('../src/services/security/accessControl');

test('denylist blocks user even if allowlist includes', () => {
  const originalAllow = config.allowUserPhones.slice();
  const originalDeny = config.denyUserPhones.slice();

  config.allowUserPhones = ['0812345678'];
  config.denyUserPhones = ['62812345678'];

  const result = accessControl.isAllowed({ chatId: null, userPhone: '0812345678', isGroup: false });
  expect(result.allowed).toBe(false);

  config.allowUserPhones = originalAllow;
  config.denyUserPhones = originalDeny;
});
