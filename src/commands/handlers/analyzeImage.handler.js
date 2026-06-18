const aiService = require('../../services/ai/aiService');

module.exports = async function analyzeImageHandler({ message, client, chat }) {
  if (!message.hasQuotedMsg) {
    await client.sendMessage(chat.id._serialized, 'Reply sebuah gambar dengan perintah !analyze/!analisa.');
    return;
  }

  const quoted = await message.getQuotedMessage();
  if (!quoted.hasMedia) {
    await client.sendMessage(chat.id._serialized, 'Pesan yang direply bukan gambar.');
    return;
  }

  const media = await quoted.downloadMedia();
  if (!media) {
    await client.sendMessage(chat.id._serialized, 'Gagal mengambil media.');
    return;
  }

  try {
    const reply = await aiService.analyzeImage({
      prompt: 'Deskripsikan gambar ini dan highlight poin penting.',
      imageBase64: media.data,
      mimeType: media.mimetype
    });
    await client.sendMessage(chat.id._serialized, reply || 'Tidak ada hasil analisis.');
  } catch (err) {
    await client.sendMessage(chat.id._serialized, err && err.message ? err.message : 'Analisis gambar gagal.');
  }
};
