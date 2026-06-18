jest.mock('node-cron', () => ({
  schedule: jest.fn()
}));

jest.mock('../src/config', () => ({
  watchDisabled: false,
  watchDailyTime: '09:00',
  watchWeeklyTime: '09:00',
  watchWeeklyDay: 1,
  watchHistoryMax: 200,
  metricsReportTime: '00:05',
  metricsStoreKeywords: false,
  adminPhones: [],
  outputCleanupTime: '03:00',
  outputCleanupDays: 3,
  outputsDir: 'outputs',
  reportsDir: 'reports'
}));

jest.mock('../src/services/watch/watchStore', () => ({
  listAllWatches: jest.fn(async () => []),
  updateWatch: jest.fn(async () => null)
}));

jest.mock('../src/engine/scrapeEngine', () => ({
  run: jest.fn(async () => ({ items: [] }))
}));

jest.mock('../src/engine/dedupe/smartDedupe', () => ({
  getIdentityKey: jest.fn(() => 'k')
}));

jest.mock('../src/services/monitor/logger', () => ({
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn()
}));

jest.mock('../src/services/identity/identityService', () => ({
  resolveChatIdForDelivery: jest.fn(async () => null)
}));

jest.mock('../src/jobs/jobStore', () => ({
  listAllJobs: jest.fn(async () => [])
}));

jest.mock('../src/utils/fsUtil', () => ({
  ensureDir: jest.fn(async () => null),
  writeJson: jest.fn(async () => null),
  writeFile: jest.fn(async () => null)
}));

const cron = require('node-cron');
const { startWatchScheduler } = require('../src/services/watch/watchScheduler');
const { scheduleDailyReport } = require('../src/services/monitor/dailyReport');
const { scheduleCleanup } = require('../src/services/monitor/cleanup');

beforeEach(() => {
  cron.schedule.mockClear();
});

test('watch scheduler registers only once', () => {
  startWatchScheduler({});
  startWatchScheduler({});
  expect(cron.schedule).toHaveBeenCalledTimes(2);
});

test('daily report scheduler registers only once', () => {
  scheduleDailyReport({});
  scheduleDailyReport({});
  expect(cron.schedule).toHaveBeenCalledTimes(1);
});

test('cleanup scheduler registers only once', () => {
  scheduleCleanup();
  scheduleCleanup();
  expect(cron.schedule).toHaveBeenCalledTimes(1);
});
