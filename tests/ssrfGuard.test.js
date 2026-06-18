const { assertSafeUrl } = require('../src/services/security/ssrfGuard');

test('blocks private 172.16-31 IPv4 range', async () => {
  await expect(assertSafeUrl('http://172.20.1.10/file.pdf')).rejects.toThrow('Blocked private IP');
});

test('allows public 172.32+ IPv4 range', async () => {
  await expect(assertSafeUrl('http://172.32.1.10/file.pdf')).resolves.toBeUndefined();
});

test('blocks IPv6 mapped private loopback', async () => {
  await expect(assertSafeUrl('http://[::ffff:127.0.0.1]/file.pdf')).rejects.toThrow('Blocked private IP');
});
