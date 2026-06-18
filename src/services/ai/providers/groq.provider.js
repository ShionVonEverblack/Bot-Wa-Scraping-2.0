const config = require('../../../config');
const { request } = require('../../../utils/httpClient');
const logger = require('../../monitor/logger');

const DEFAULT_SYSTEM_PROMPT = 'You are a helpful data assistant.';

function extractText(data) {
  const choice = data && data.choices ? data.choices[0] : null;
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

function mapGroqError(err) {
  const status = err && err.response ? err.response.status : null;
  if (status === 401 || status === 403) {
    return { code: 'GROQ_AUTH_ERROR', message: 'API key invalid/unauthorized' };
  }
  if (status === 429) {
    return { code: 'GROQ_RATE_LIMIT', message: 'Rate limited, try again soon' };
  }
  if (status >= 500) {
    return { code: 'GROQ_SERVER_ERROR', message: 'Provider temporarily unavailable' };
  }
  if (err && (err.code === 'ECONNABORTED' || /timeout/i.test(err.message || ''))) {
    return { code: 'GROQ_TIMEOUT', message: 'Provider timeout' };
  }
  return { code: 'GROQ_REQUEST_FAILED', message: 'Provider temporarily unavailable' };
}

function buildPayload(input) {
  const payload = {
    model: input.model || config.groqModel,
    messages: input.messages || [],
    temperature: input.temperature !== undefined ? input.temperature : 0.2
  };
  if (input.maxTokens !== undefined) payload.max_tokens = input.maxTokens;
  if (input.tools) payload.tools = input.tools;
  if (input.toolChoice) payload.tool_choice = input.toolChoice;
  if (input.jsonMode) payload.response_format = { type: 'json_object' };
  return payload;
}

async function generate(input) {
  if (!config.groqApiKey) {
    const err = new Error('GROQ_API_KEY is not set');
    err.code = 'GROQ_KEY_MISSING';
    throw err;
  }

  const payload = buildPayload(input || {});
  const baseUrl = String(config.groqBaseUrl || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
  const startedAt = Date.now();
  let retryCount = 0;

  while (true) {
    try {
      logger.info('AI_REQUEST', {
        provider: 'groq',
        model: payload.model,
        retryCount
      });
      const response = await request({
        url: `${baseUrl}/chat/completions`,
        method: 'POST',
        timeout: config.groqTimeoutMs,
        headers: {
          Authorization: `Bearer ${config.groqApiKey}`,
          'Content-Type': 'application/json'
        },
        data: payload
      }, 0);

      const text = extractText(response.data);
      logger.info('AI_RESPONSE', {
        provider: 'groq',
        model: payload.model,
        durationMs: Date.now() - startedAt,
        statusCode: response.status,
        retryCount
      });

      return {
        text,
        usage: response.data && response.data.usage ? response.data.usage : null,
        raw: response.data
      };
    } catch (err) {
      const mapped = mapGroqError(err);
      const statusCode = err && err.response ? err.response.status : null;

      if (mapped.code === 'GROQ_RATE_LIMIT' && retryCount < config.groqMaxRetries) {
        retryCount += 1;
        const backoff = config.groqRetryBackoffMs * retryCount;
        await new Promise((resolve) => setTimeout(resolve, backoff));
        continue;
      }

      logger.warn('AI_ERROR', {
        provider: 'groq',
        model: payload.model,
        durationMs: Date.now() - startedAt,
        statusCode,
        retryCount,
        code: mapped.code
      });
      const out = new Error(mapped.message);
      out.code = mapped.code;
      out.status = statusCode;
      throw out;
    }
  }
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
  id: 'groq',
  supports: {
    tools: true,
    jsonMode: true,
    vision: true
  },
  buildPayload,
  mapGroqError,
  generate,
  chat,
  summarize,
  analyzeImage
};
