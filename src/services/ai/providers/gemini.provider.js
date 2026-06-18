const config = require('../../../config');
const { request } = require('../../../utils/httpClient');

async function callGemini(parts) {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;

  const response = await request({
    url,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    data: {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.2
      }
    }
  });

  const candidate = response.data.candidates && response.data.candidates[0];
  const textPart = candidate && candidate.content && candidate.content.parts && candidate.content.parts[0];
  return {
    text: textPart && textPart.text ? textPart.text : '',
    usage: response.data.usageMetadata || null,
    raw: response.data
  };
}

function normalizeMessagesToParts(messages) {
  const parts = [];
  (messages || []).forEach((msg) => {
    if (!msg || msg.content === undefined || msg.content === null) return;
    if (typeof msg.content === 'string') {
      parts.push({ text: msg.content });
      return;
    }
    if (Array.isArray(msg.content)) {
      msg.content.forEach((part) => {
        if (!part) return;
        if (part.type === 'text') {
          parts.push({ text: part.text || '' });
        } else if (part.type === 'image_url' && part.image_url && part.image_url.url) {
          const match = part.image_url.url.match(/^data:(.*?);base64,(.*)$/);
          if (match) {
            parts.push({
              inlineData: {
                mimeType: match[1],
                data: match[2]
              }
            });
          }
        }
      });
    }
  });
  return parts.length ? parts : [{ text: '' }];
}

async function generate({ messages }) {
  const parts = normalizeMessagesToParts(messages);
  return callGemini(parts);
}

async function chat(prompt, systemPrompt) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });
  const result = await generate({ messages });
  return result.text;
}

async function summarize(text, systemPrompt) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: text });
  const result = await generate({ messages });
  return result.text;
}

async function analyzeImage({ prompt, imageBase64, mimeType }, systemPrompt) {
  const messages = [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt || 'Describe this image and highlight key details.' },
        { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}` } }
      ]
    }
  ];
  if (systemPrompt) {
    messages.unshift({ role: 'system', content: systemPrompt });
  }
  const result = await generate({ messages });
  return result.text;
}

module.exports = {
  id: 'gemini',
  supports: {
    tools: false,
    jsonMode: false,
    vision: true
  },
  generate,
  chat,
  summarize,
  analyzeImage
};
