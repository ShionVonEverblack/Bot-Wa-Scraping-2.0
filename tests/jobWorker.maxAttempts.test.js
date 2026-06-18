jest.mock('whatsapp-web.js', () => ({
  MessageMedia: {
    fromFilePath: jest.fn()
  }
}));

jest.mock('../src/config', () => ({
  outputsDir: 'outputs',
  jobMaxAttempts: 2,
  env: 'test'
}));

const mockState = {
  job: null
};

jest.mock('../src/jobs/jobStore', () => ({
  getJob: jest.fn(async () => mockState.job),
  updateJob: jest.fn(async (_jobId, updater) => {
    mockState.job = updater(mockState.job) || mockState.job;
    return mockState.job;
  })
}));

jest.mock('../src/jobs/jobQueue', () => ({
  isCancelled: jest.fn(() => false),
  clearCancel: jest.fn()
}));

jest.mock('../src/services/identity/identityService', () => ({
  resolveChatIdForDelivery: jest.fn(async () => 'chat-1')
}));

jest.mock('../src/services/monitor/logger', () => ({
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn()
}));

jest.mock('../src/utils/fsUtil', () => ({
  ensureDir: jest.fn(),
  writeJson: jest.fn(),
  writeFile: jest.fn()
}));

jest.mock('../src/services/formatters', () => ({
  getFormatter: jest.fn()
}));

jest.mock('../src/services/packaging/packager', () => ({
  packageOutputs: jest.fn()
}));

jest.mock('../src/services/packaging/zipper', () => ({
  zipDirectory: jest.fn()
}));

jest.mock('../src/services/pdf/pdfService', () => ({
  resolveFromKeywordOrItems: jest.fn()
}));

jest.mock('../src/services/images/imageDownloader', () => ({
  downloadImages: jest.fn()
}));

jest.mock('../src/services/ai/aiService', () => ({
  summarizeResults: jest.fn()
}));

jest.mock('../src/bot/templates/jobCard', () => ({
  renderJobCard: jest.fn()
}));

jest.mock('../src/bot/templates/previewCards', () => ({
  renderPreviewCards: jest.fn()
}));

jest.mock('../src/engine/scrapeEngine', () => ({
  run: jest.fn()
}));

jest.mock('../src/services/monitor/progressEmitter', () => ({
  emitPhase: jest.fn(async ({ job }) => job)
}));

const { process: runWorker } = require('../src/jobs/jobWorker');

test('jobWorker handles max-attempt failure without crashing', async () => {
  mockState.job = {
    jobId: 'JMAX',
    request: {
      delivery: 'dm',
      chatType: 'dm',
      userPhone: '628111',
      groupHash: null
    },
    status: 'QUEUED',
    attempts: 1,
    maxAttempts: 1,
    progress: { step: 'queued' },
    errors: []
  };

  const client = {
    sendMessage: jest.fn(async () => null)
  };

  await runWorker('JMAX', client);

  expect(mockState.job.status).toBe('FAILED');
  expect(mockState.job.errors[0].code).toBe('JOB_MAX_ATTEMPTS');
  expect(client.sendMessage).toHaveBeenCalledWith(
    'chat-1',
    expect.stringContaining('maksimum percobaan')
  );
});
