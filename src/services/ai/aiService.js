const config = require('../../config');
const openai = require('./providers/openai.provider');
const gemini = require('./providers/gemini.provider');
const grok = require('./providers/grok.provider');
const groq = require('./providers/groq.provider');
const aiSafety = require('./safety/aiSafety');
const logger = require('../monitor/logger');

const providers = {
  openai,
  gemini,
  grok,
  groq
};

function getProvider(providerHint) {
  const selected = String(providerHint || config.aiProvider || 'openai').toLowerCase();
  return {
    id: selected,
    provider: providers[selected] || openai
  };
}

function sanitizeMessageContent(content) {
  if (typeof content === 'string') return aiSafety.redactSecrets(content);
  if (Array.isArray(content)) {
    return content.map((item) => {
      if (!item || typeof item !== 'object') return item;
      if (item.type === 'text') {
        return { ...item, text: aiSafety.redactSecrets(item.text || '') };
      }
      return item;
    });
  }
  return content;
}

function sanitizeMessages(messages) {
  return (messages || []).map((message) => ({
    ...message,
    content: sanitizeMessageContent(message.content)
  }));
}

function mapAiError(err) {
  if (!err) return 'Provider temporarily unavailable';
  const status = err.status || (err.response && err.response.status);
  const code = String(err.code || '').toUpperCase();

  if (code.includes('KEY_MISSING')) return 'API key belum diatur untuk provider AI ini.';
  if (status === 401 || status === 403 || code.includes('AUTH')) return 'API key invalid/unauthorized';
  if (status === 429 || code.includes('RATE_LIMIT')) return 'Rate limited, try again soon';
  if ((status && status >= 500) || code.includes('SERVER')) return 'Provider temporarily unavailable';
  if (code.includes('TIMEOUT') || code === 'ECONNABORTED') return 'Provider timeout';
  return err.message || 'Provider temporarily unavailable';
}

function buildSummaryPrompt(type, items) {
  const sliced = items.slice(0, config.aiSummaryMaxItems);
  const lines = sliced.map((item, index) => {
    if (type === 'images') {
      return `${index + 1}. ${item.title || 'Untitled'} | ${item.url}`;
    }
    if (type === 'papers') {
      return `${index + 1}. ${item.title || 'Untitled'} (${item.year || 'n/a'}) | DOI: ${item.doi || '-'} | ${item.url}`;
    }
    if (type === 'datasets') {
      return `${index + 1}. ${item.title || 'Untitled'} | ${item.url}`;
    }
    return `${index + 1}. ${item.title || 'Untitled'} | ${item.url}`;
  });

  return `Summarize the following ${type} results into 5 concise bullet points for a WhatsApp user.\n\n${lines.join('\n')}`;
}

async function generate({
  messages,
  model,
  temperature,
  maxTokens,
  tools,
  toolChoice,
  jsonMode,
  aiProvider
}) {
  const { id, provider } = getProvider(aiProvider);
  const safeMessages = sanitizeMessages(messages || []);
  try {
    if (typeof provider.generate === 'function') {
      return await provider.generate({
        messages: safeMessages,
        model,
        temperature,
        maxTokens,
        tools,
        toolChoice,
        jsonMode
      });
    }
    const prompt = safeMessages.map((msg) => String(msg.content || '')).join('\n');
    const text = await provider.chat(prompt, aiSafety.getSystemPrompt(), { model, temperature, maxTokens });
    return { text, usage: null, raw: null };
  } catch (err) {
    logger.warn('AI_ERROR', {
      provider: id,
      code: err.code || null,
      statusCode: err.status || (err.response && err.response.status) || null
    });
    const safeError = new Error(mapAiError(err));
    safeError.code = err.code || 'AI_PROVIDER_ERROR';
    throw safeError;
  }
}

async function chat(prompt, options = {}) {
  const result = await generate({
    aiProvider: options.aiProvider,
    model: options.model,
    temperature: options.temperature,
    maxTokens: options.maxTokens,
    messages: [
      { role: 'system', content: aiSafety.getSystemPrompt() },
      { role: 'user', content: prompt }
    ]
  });
  const filtered = aiSafety.filterOutput(result.text);
  return filtered.text;
}

async function summarizeResults({ type, items, aiProvider }) {
  const prompt = buildSummaryPrompt(type, items);
  const result = await generate({
    aiProvider,
    messages: [
      { role: 'system', content: `${aiSafety.getSystemPrompt()} Summarize the results into concise bullet points.` },
      { role: 'user', content: prompt }
    ]
  });
  const filtered = aiSafety.filterOutput(result.text);
  return filtered.text;
}

async function analyzeImage(payload, options = {}) {
  const result = await generate({
    aiProvider: options.aiProvider,
    model: options.model,
    temperature: options.temperature,
    maxTokens: options.maxTokens,
    messages: [
      { role: 'system', content: aiSafety.getSystemPrompt() },
      {
        role: 'user',
        content: [
          { type: 'text', text: payload.prompt || 'Describe this image and highlight key details.' },
          { type: 'image_url', image_url: { url: `data:${payload.mimeType};base64,${payload.imageBase64}` } }
        ]
      }
    ]
  });
  const filtered = aiSafety.filterOutput(result.text);
  return filtered.text;
}

module.exports = {
  generate,
  chat,
  summarizeResults,
  analyzeImage
};
