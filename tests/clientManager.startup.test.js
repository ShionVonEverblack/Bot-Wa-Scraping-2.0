const mockCreateClient = jest.fn();
const mockAttachMessageHandler = jest.fn();
const mockReadyGateSetRestartHistory = jest.fn();
const mockLoggerWarn = jest.fn();
const mockLoggerError = jest.fn();
const mockLoggerInfo = jest.fn();

jest.mock('../src/config', () => ({
  restartWindowMinutes: 15,
  restartMaxCount: 3,
  puppeteerHeadless: false
}));

jest.mock('../src/bot/client', () => ({
  createClient: mockCreateClient
}));

jest.mock('../src/bot/messageHandler', () => ({
  attachMessageHandler: mockAttachMessageHandler
}));

jest.mock('../src/services/monitor/readyGate', () => ({
  setRestartHistory: mockReadyGateSetRestartHistory
}));

jest.mock('../src/services/monitor/logger', () => ({
  warn: mockLoggerWarn,
  error: mockLoggerError,
  info: mockLoggerInfo
}));

const { createClientManager } = require('../src/bot/clientManager');

describe('clientManager startup hardening', () => {
  beforeEach(() => {
    mockCreateClient.mockReset();
    mockAttachMessageHandler.mockReset();
    mockReadyGateSetRestartHistory.mockReset();
    mockLoggerWarn.mockReset();
    mockLoggerError.mockReset();
    mockLoggerInfo.mockReset();
  });

  test('retries once with headless fallback on browser spawn failure', async () => {
    const firstClient = {
      initialize: jest.fn(async () => {
        const err = new Error('spawn EPERM');
        err.code = 'EPERM';
        throw err;
      }),
      destroy: jest.fn(async () => undefined)
    };
    const secondClient = {
      initialize: jest.fn(async () => undefined),
      destroy: jest.fn(async () => undefined)
    };

    mockCreateClient.mockReturnValueOnce(firstClient).mockReturnValueOnce(secondClient);

    const manager = createClientManager();
    const ok = await manager.start();

    expect(ok).toBe(true);
    expect(mockCreateClient).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ forceHeadless: undefined })
    );
    expect(mockCreateClient).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ forceHeadless: true })
    );
    expect(mockAttachMessageHandler).toHaveBeenCalledTimes(2);
    expect(mockLoggerWarn).toHaveBeenCalledWith(
      'CLIENT_INIT_RETRY_HEADLESS',
      expect.objectContaining({ code: 'EPERM' })
    );
    expect(mockLoggerInfo).toHaveBeenCalledWith(
      'CLIENT_INIT_RECOVERED',
      expect.objectContaining({ reason: 'headless_fallback' })
    );
  });

  test('logs actionable startup error when init fails without fallback path', async () => {
    const onlyClient = {
      initialize: jest.fn(async () => {
        throw new Error('authentication failed');
      }),
      destroy: jest.fn(async () => undefined)
    };

    mockCreateClient.mockReturnValueOnce(onlyClient);

    const manager = createClientManager();
    const ok = await manager.start();

    expect(ok).toBe(false);
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(mockLoggerError).toHaveBeenCalledWith(
      'CLIENT_INIT_FAILED',
      expect.objectContaining({
        reason: 'initial_start',
        error: 'authentication failed'
      })
    );
  });
});
