const config = require('../../../config');
const { request } = require('../../../utils/httpClient');
const logger = require('../../monitor/logger');

const DEFAULT_SYSTEM_PROMPT = 'You are a helpful data assistant.';

function parseAssistantText(payload) {
  const choice = payload && payload.choices ? payload.choices[0] : null;
  const message = choice && choice.message ? choice.message : null;
  const content = message ? message.content : '';
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && part.type === 'text') return part.text || '';
        return '';
      })
      .join(' ')
      .trim();
  }
  return String(content || '').trim();
}

function mapXaiError(err) {
  const status = err && err.response ? err.response.status : null;
  if (status === 401) {
    return { code: 'XAI_AUTH_ERROR', message: 'xAI API key tidak valid atau tidak punya akses.' };
  }
  if (status === 429) {
    return { code: 'XAI_RATE_LIMIT', message: 'xAI sedang rate limit, coba lagi beberapa saat lagi.' };
  }
  if (status >= 500) {
    return { code: 'XAI_SERVER_ERROR', message: 'xAI sedang bermasalah (server error).' };
  }
  if (err && (err.code === 'ECONNABORTED' || /timeout/i.test(err.message || ''))) {
    return { code: 'XAI_TIMEOUT', message: 'Permintaan ke xAI timeout.' };
  }
  return { code: 'XAI_REQUEST_FAILED', message: 'Permintaan ke xAI gagal.' };
}

async function callChatCompletions(messages, options) {
  if (!config.xaiApiKey) {
    const err = new Error('XAI_API_KEY is not set');
    err.code = 'XAI_KEY_MISSING';
    throw err;
  }

  const model = (options && options.model) || config.xaiModel;
  const baseUrl = String(config.xaiBaseUrl || 'https://api.x.ai/v1').replace(/\/+$/, '');
  const payload = {
    model,
    messages
  };
  if (options && options.temperature !== undefined) payload.temperature = options.temperature;
  if (options && options.maxTokens !== undefined) payload.max_tokens = options.maxTokens;

  let retried = 0;
  const startedAt = Date.now();
  while (true) {
    try {
      logger.info('AI_REQUEST', {
        provider: 'grok',
        model,
        retryCount: retried
      });
      const response = await request({
        url: `${baseUrl}/chat/completions`,
        method: 'POST',
        timeout: config.xaiTimeoutMs,
        headers: {
          Authorization: `Bearer ${config.xaiApiKey}`,
          'Content-Type': 'application/json'
        },
        data: payload
      }, 0);
      const text = parseAssistantText(response.data);
      logger.info('AI_RESPONSE', {
        provider: 'grok',
        model,
        durationMs: Date.now() - startedAt,
        statusCode: response.status,
        retryCount: retried
      });
      return {
        text,
        usage: response.data && response.data.usage ? response.data.usage : null,
        raw: response.data
      };
    } catch (err) {
      const mapped = mapXaiError(err);
      if (mapped.code === 'XAI_RATE_LIMIT' && retried < config.xaiRetry429) {
        retried += 1;
        const delayMs = 1200 * retried;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      logger.warn('AI_ERROR', {
        provider: 'grok',
        model,
        code: mapped.code,
        statusCode: err && err.response ? err.response.status : null,
        durationMs: Date.now() - startedAt,
        retryCount: retried
      });
      const out = new Error(mapped.message);
      out.code = mapped.code;
      out.status = err && err.response ? err.response.status : null;
      throw out;
    }
  }
}

async function generate({
  messages,
  model,
  temperature,
  maxTokens,
  tools,
  toolChoice,
  jsonMode
}) {
  const normalized = { model, temperature, maxTokens };
  if (tools) normalized.tools = tools;
  if (toolChoice) normalized.tool_choice = toolChoice;
  if (jsonMode) normalized.response_format = { type: 'json_object' };
  return callChatCompletions(messages, normalized);
}

async function chat(prompt, systemPrompt, options) {
  const messages = [
    { role: 'system', content: systemPrompt || DEFAULT_SYSTEM_PROMPT },
    { role: 'user', content: prompt }
  ];
  const result = await generate({ messages, ...(options || {}) });
  return result.text;
}

async function summarize(text, systemPrompt, options) {
  const messages = [
    { role: 'system', content: systemPrompt || 'Summarize the results into concise bullet points.' },
    { role: 'user', content: text }
  ];
  const result = await generate({ messages, ...(options || {}) });
  return result.text;
}

async function analyzeImage({ prompt, imageBase64, mimeType }, systemPrompt, options) {
  const messages = [
    { role: 'system', content: systemPrompt || DEFAULT_SYSTEM_PROMPT },
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt || 'Describe this image and highlight key details.' },
        {
          type: 'image_url',
          image_url: {
            url: `data:${mimeType};base64,${imageBase64}`
          }
        }
      ]
    }
  ];
  const result = await generate({ messages, ...(options || {}) });
  return result.text;
}

module.exports = {
  id: 'grok',
  supports: {
    tools: true,
    jsonMode: true,
    vision: true
  },
  generate,
  chat,
  summarize,
  analyzeImage
};
