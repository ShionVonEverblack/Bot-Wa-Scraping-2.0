const aiService = require('../../services/ai/aiService');

module.exports = async function aiHandler({ client, chat, args }) {
  const prompt = args._.join(' ').trim();
  const aiProvider = String(args['ai-provider'] || args.aiProvider || args.provider || '').toLowerCase().trim() || undefined;
  if (!prompt) {
    await client.sendMessage(chat.id._serialized, 'Tulis pertanyaan setelah /ai. Contoh: /ai jelaskan apa itu GNN');
    return;
  }

  try {
    const reply = await aiService.chat(prompt, { aiProvider });
    await client.sendMessage(chat.id._serialized, reply || 'Maaf, tidak ada jawaban.');
  } catch (err) {
    await client.sendMessage(chat.id._serialized, err && err.message ? err.message : 'AI gagal merespon.');
  }
};
