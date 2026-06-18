const { resolvePaper } = require('../../services/pdf/pdfService');

module.exports = async function resolveHandler({ message, client, chat, args }) {
  const input = args._.join(' ').trim();
  if (!input) {
    await client.sendMessage(chat.id._serialized, 'Masukkan identifier/link. Contoh: !resolve 10.1038/s41586-020-2649-2');
    return;
  }

  try {
    const result = await resolvePaper({ input, providerHint: args.provider || 'auto' });
    const lines = [
      `Resolve result`,
      `Kind: ${result.parsed.kind}`,
      `Normalized: ${result.parsed.normalized || result.parsed.raw}`,
      `Candidates: ${result.candidates.length}`
    ];
    result.candidates.slice(0, 5).forEach((candidate, index) => {
      lines.push(`${index + 1}. ${candidate.source} - ${candidate.url}`);
    });
    await client.sendMessage(chat.id._serialized, lines.join('\n'));
  } catch (err) {
    await client.sendMessage(chat.id._serialized, `Resolve gagal: ${err.message}`);
  }
};
