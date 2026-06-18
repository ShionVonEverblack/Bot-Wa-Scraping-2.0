jest.mock('../src/utils/httpClient', () => ({
  request: jest.fn()
}));

jest.mock('../src/services/monitor/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn()
}));

describe('groq provider', () => {
  beforeEach(() => {
    jest.resetModules();
    process.env.GROQ_API_KEY = 'test-key';
    process.env.GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
    process.env.GROQ_MODEL = 'llama3-70b-8192';
    process.env.GROQ_TIMEOUT_MS = '60000';
    process.env.GROQ_MAX_RETRIES = '1';
    process.env.GROQ_RETRY_BACKOFF_MS = '1';
  });

  test('builds correct URL, headers, and parses response', async () => {
    const { request } = require('../src/utils/httpClient');
    request.mockResolvedValueOnce({
      status: 200,
      data: {
        choices: [{ message: { content: 'hello from groq' } }],
        usage: { total_tokens: 10 }
      }
    });

    const provider = require('../src/services/ai/providers/groq.provider');
    const result = await provider.generate({
      messages: [{ role: 'user', content: 'hi' }]
    });

    expect(request).toHaveBeenCalledTimes(1);
    const call = request.mock.calls[0][0];
    expect(call.url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(call.method).toBe('POST');
    expect(call.headers.Authorization).toBe('Bearer test-key');
    expect(call.headers['Content-Type']).toBe('application/json');
    expect(call.data.model).toBe('llama3-70b-8192');
    expect(result.text).toBe('hello from groq');
  });

  test('retries once on 429 then succeeds', async () => {
    const { request } = require('../src/utils/httpClient');
    const err429 = new Error('rate');
    err429.response = { status: 429 };
    request
      .mockRejectedValueOnce(err429)
      .mockResolvedValueOnce({
        status: 200,
        data: { choices: [{ message: { content: 'ok after retry' } }] }
      });

    const provider = require('../src/services/ai/providers/groq.provider');
    const result = await provider.generate({
      messages: [{ role: 'user', content: 'retry test' }]
    });

    expect(request).toHaveBeenCalledTimes(2);
    expect(result.text).toBe('ok after retry');
  });

  test('maps 401 to friendly error', async () => {
    const { request } = require('../src/utils/httpClient');
    const err401 = new Error('unauthorized');
    err401.response = { status: 401 };
    request.mockRejectedValueOnce(err401);

    const provider = require('../src/services/ai/providers/groq.provider');
    await expect(provider.generate({
      messages: [{ role: 'user', content: 'whoami' }]
    })).rejects.toMatchObject({
      code: 'GROQ_AUTH_ERROR',
      message: 'API key invalid/unauthorized'
    });
  });
});
