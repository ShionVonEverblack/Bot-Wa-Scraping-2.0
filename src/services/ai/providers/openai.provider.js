const config = require('../../../config');
const { request } = require('../../../utils/httpClient');

async function callOpenAI(payload) {
  if (!config.openaiApiKey) {
    throw new Error('OPENAI_API_KEY is not set');
  }

  const response = await request({
    url: 'https://api.openai.com/v1/chat/completions',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.openaiApiKey}`,
      'Content-Type': 'application/json'
    },
    data: payload
  });

  const choice = response.data.choices && response.data.choices[0];
  return {
    text: choice && choice.message ? choice.message.content : '',
    usage: response.data.usage || null,
    raw: response.data
  };
}

const DEFAULT_SYSTEM_PROMPT = 'You are a helpful data assistant.';

async function generate({
  messages,
  model,
  temperature,
  maxTokens,
  tools,
  toolChoice,
  jsonMode
}) {
  const payload = {
    model: model || config.openaiModel,
    messages,
    temperature: temperature !== undefined ? temperature : 0.2
  };
  if (maxTokens !== undefined) payload.max_tokens = maxTokens;
  if (tools) payload.tools = tools;
  if (toolChoice) payload.tool_choice = toolChoice;
  if (jsonMode) payload.response_format = { type: 'json_object' };
  return callOpenAI(payload);
}

async function chat(prompt, systemPrompt) {
  const messages = [
    { role: 'system', content: systemPrompt || DEFAULT_SYSTEM_PROMPT },
    { role: 'user', content: prompt }
  ];
  const result = await generate({ messages });
  return result.text;
}

async function summarize(text, systemPrompt) {
  const messages = [
    { role: 'system', content: systemPrompt || 'Summarize the results into concise bullet points.' },
    { role: 'user', content: text }
  ];
  const result = await generate({ messages });
  return result.text;
}

async function analyzeImage({ prompt, imageBase64, mimeType }, systemPrompt) {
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

  const result = await generate({ messages });
  return result.text;
}

module.exports = {
  id: 'openai',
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
