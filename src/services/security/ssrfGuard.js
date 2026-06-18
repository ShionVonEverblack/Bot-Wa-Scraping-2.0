const dns = require('dns').promises;
const net = require('net');

function isPrivateIp(ip) {
  const version = net.isIP(ip);
  if (version === 0) return false;

  if (version === 4) {
    const octets = ip.split('.').map((part) => Number.parseInt(part, 10));
    const [a, b] = octets;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    return false;
  }

  const lowered = String(ip).toLowerCase();
  if (lowered === '::1') return true;
  if (lowered.startsWith('::ffff:')) {
    const mapped = lowered.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) {
      return isPrivateIp(mapped);
    }
  }
  if (lowered.startsWith('fc') || lowered.startsWith('fd') || lowered.startsWith('fe80')) return true;
  return false;
}

async function assertSafeUrl(targetUrl) {
  const parsed = new URL(targetUrl);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Unsupported URL protocol');
  }
  if (parsed.hostname === 'localhost' || parsed.hostname.endsWith('.local')) {
    throw new Error('Blocked host');
  }
  if (net.isIP(parsed.hostname)) {
    if (isPrivateIp(parsed.hostname)) throw new Error('Blocked private IP');
    return;
  }
  const records = await dns.lookup(parsed.hostname, { all: true });
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error('Blocked private IP');
    }
  }
}

module.exports = {
  assertSafeUrl
};
