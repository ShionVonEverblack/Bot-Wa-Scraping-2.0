const path = require('path');

function toBool(value, fallback) {
  if (value === undefined) return fallback;
  return String(value).toLowerCase() === 'true';
}

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function toNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function parsePriorityList(value) {
  const result = {};
  if (!value) return result;
  const groups = value.split(';').map((item) => item.trim()).filter(Boolean);
  for (const group of groups) {
    const [type, list] = group.split(':');
    if (!type || !list) continue;
    result[type.trim()] = list.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return result;
}

function parseIdList(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseList(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const baseDir = process.env.DATA_DIR || process.cwd();

const config = {
  env: process.env.NODE_ENV || 'development',
  botName: process.env.BOT_NAME || 'Data Assistant',
  sessionName: process.env.SESSION_NAME || 'wa-data-assistant',
  logLevel: process.env.LOG_LEVEL || 'info',
  logFile: process.env.LOG_FILE || '',
  baseDir,
  jobsDir: path.resolve(baseDir, process.env.JOBS_DIR || 'jobs'),
  outputsDir: path.resolve(baseDir, process.env.OUTPUTS_DIR || 'outputs'),
  authDir: path.resolve(baseDir, process.env.AUTH_DIR || 'auth'),
  cacheDir: path.resolve(baseDir, process.env.CACHE_DIR || 'cache'),
  reportsDir: path.resolve(baseDir, process.env.REPORTS_DIR || 'reports'),
  watchesDir: path.resolve(baseDir, process.env.WATCHES_DIR || 'watches'),
  localesDir: path.resolve(baseDir, process.env.LOCALES_DIR || 'locales'),

  groupRequireMention: toBool(process.env.GROUP_REQUIRE_MENTION, true),
  groupRequireReply: toBool(process.env.GROUP_REQUIRE_REPLY, true),
  groupAllowCommands: toBool(process.env.GROUP_ALLOW_COMMANDS, true),
  allowDmRedirect: toBool(process.env.ALLOW_DM_REDIRECT, true),
  groupDeliveryDefault: (process.env.GROUP_DELIVERY_DEFAULT || 'dm').toLowerCase(),
  allowGroupIds: parseIdList(process.env.ALLOW_GROUP_IDS),
  denyGroupIds: parseIdList(process.env.DENY_GROUP_IDS),
  allowUserPhones: parseList(process.env.ALLOW_USER_PHONES),
  denyUserPhones: parseList(process.env.DENY_USER_PHONES),
  adminPhones: parseList(process.env.ADMIN_PHONES),
  phoneCountryCode: process.env.PHONE_CANONICAL_COUNTRY_CODE || '62',
  phoneNormalizeStrict: toBool(process.env.PHONE_NORMALIZE_STRICT, true),
  logMaskPhone: toBool(process.env.LOG_MASK_PHONE, false),

  userCooldownMs: toInt(process.env.USER_COOLDOWN_MS, 15000),
  rateLimiterIdleMs: toInt(process.env.RATE_LIMITER_IDLE_MS, 300000),
  maxConcurrency: toInt(process.env.MAX_CONCURRENCY, 2),
  globalMinTimeMs: toInt(process.env.GLOBAL_MIN_TIME_MS, 300),
  providerMinTimeMs: toInt(process.env.PROVIDER_MIN_TIME_MS, 500),
  providerMaxConcurrency: toInt(process.env.PROVIDER_MAX_CONCURRENCY, 1),
  jobTimeoutMs: toInt(process.env.JOB_TIMEOUT_MS, 300000),
  jobMaxAttempts: toInt(process.env.JOB_MAX_ATTEMPTS, 2),
  wizardTimeoutMs: toInt(process.env.WIZARD_TIMEOUT_MS, 240000),
  menuTimeoutMs: toInt(process.env.MENU_TIMEOUT_MS, 180000),
  resultLimitDefault: toInt(process.env.RESULT_LIMIT_DEFAULT, 10),
  resultLimitMax: toInt(process.env.RESULT_LIMIT_MAX, 50),
  outputFormatDefault: (process.env.OUTPUT_FORMAT_DEFAULT || 'json').toLowerCase(),
  defaultProviderPriority: parsePriorityList(process.env.DEFAULT_PROVIDER_PRIORITY || ''),
  zipFileThreshold: toInt(process.env.ZIP_FILE_THRESHOLD, 3),
  zipSizeThresholdMb: toInt(process.env.ZIP_SIZE_THRESHOLD_MB, 5),
  outputIncludeRaw: toBool(process.env.OUTPUT_INCLUDE_RAW, true),
  outputIncludeMetadata: toBool(process.env.OUTPUT_INCLUDE_METADATA, true),
  routerImagesPreferPexels: toBool(process.env.ROUTER_IMAGES_PORTRAIT_PREFER_PEXELS, true),
  routerGeneralPreferWikipedia: toBool(process.env.ROUTER_GENERAL_ENTITY_PREFER_WIKIPEDIA, true),
  safeModeDefault: toBool(process.env.SAFE_MODE_DEFAULT, true),
  enableNsfwSources: toBool(process.env.ENABLE_NSFW_SOURCES, false),
  nsfwBlocklistTags: parseList(process.env.NSFW_BLOCKLIST_TAGS || ''),
  nsfwBlocklistWords: parseList(process.env.NSFW_BLOCKLIST_WORDS || ''),
  dedupeSimilarityThreshold: toNumber(process.env.DEDUPE_SIMILARITY_THRESHOLD, 0.85),
  cacheTtlSeconds: toInt(process.env.CACHE_TTL_SECONDS, 300),
  cacheNegativeTtlSeconds: toInt(process.env.CACHE_NEGATIVE_TTL_SECONDS, 30),
  cachePersist: toBool(process.env.CACHE_PERSIST, false),
  cbFailureThreshold: toInt(process.env.CB_FAILURE_THRESHOLD, 5),
  cbWindowSeconds: toInt(process.env.CB_WINDOW_SECONDS, 60),
  cbOpenSeconds: toInt(process.env.CB_OPEN_SECONDS, 120),
  cbPersist: toBool(process.env.CB_PERSIST, false),
  cbStateFile: path.resolve(baseDir, process.env.CB_STATE_FILE || 'cache/circuit-breaker.json'),

  aiProvider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
  aiSummaryMaxItems: toInt(process.env.AI_SUMMARY_MAX_ITEMS, 20),
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  xaiApiKey: process.env.XAI_API_KEY || '',
  xaiBaseUrl: process.env.XAI_BASE_URL || 'https://api.x.ai/v1',
  xaiModel: process.env.XAI_MODEL || 'grok-4',
  xaiTimeoutMs: toInt(process.env.XAI_TIMEOUT_MS, 60000),
  xaiRetry429: toInt(process.env.XAI_RETRY_429, 1),
  xaiUseResponses: toBool(process.env.XAI_USE_RESPONSES, false),
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqBaseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
  groqModel: process.env.GROQ_MODEL || 'llama3-70b-8192',
  groqTimeoutMs: toInt(process.env.GROQ_TIMEOUT_MS, 60000),
  groqMaxRetries: toInt(process.env.GROQ_MAX_RETRIES, 1),
  groqRetryBackoffMs: toInt(process.env.GROQ_RETRY_BACKOFF_MS, 800),
  logInboundPretty: toBool(process.env.LOG_INBOUND_PRETTY, true),
  logInboundIncludeBody: toBool(process.env.LOG_INBOUND_INCLUDE_BODY, true),
  logGroupIdMode: (process.env.LOG_GROUP_ID_MODE || 'hash').toLowerCase(),
  logPrettyMaxChars: toInt(process.env.LOG_PRETTY_MAX_CHARS, 500),

  unsplashAccessKey: process.env.UNSPLASH_ACCESS_KEY || '',
  pexelsApiKey: process.env.PEXELS_API_KEY || '',
  kaggleUsername: process.env.KAGGLE_USERNAME || '',
  kaggleKey: process.env.KAGGLE_KEY || '',
  s2ApiKey: process.env.S2_API_KEY || '',
  contactEmail: process.env.CONTACT_EMAIL || '',
  wikipediaLang: process.env.WIKIPEDIA_LANG || 'en',
  coreApiKey: process.env.CORE_API_KEY || '',
  pixabayApiKey: process.env.PIXABAY_API_KEY || '',
  openverseApiKey: process.env.OPENVERSE_API_KEY || '',
  flickrApiKey: process.env.FLICKR_API_KEY || '',
  flickrLicenses: process.env.FLICKR_LICENSES || '1,2,3,4,5,6,7,8,9,10',
  enableWikimediaCommons: toBool(process.env.ENABLE_WIKIMEDIA_COMMONS, true),
  enableFlickrCc: toBool(process.env.ENABLE_FLICKR_CC, false),
  enableReddit: toBool(process.env.ENABLE_REDDIT, false),
  redditClientId: process.env.REDDIT_CLIENT_ID || '',
  redditClientSecret: process.env.REDDIT_CLIENT_SECRET || '',
  redditRefreshToken: process.env.REDDIT_REFRESH_TOKEN || '',
  redditDefaultSubreddits: parseList(process.env.REDDIT_DEFAULT_SUBREDDITS || ''),
  enableDeviantart: toBool(process.env.ENABLE_DEVIANTART, false),
  deviantartClientId: process.env.DEVIANTART_CLIENT_ID || '',
  deviantartClientSecret: process.env.DEVIANTART_CLIENT_SECRET || '',
  deviantartRefreshToken: process.env.DEVIANTART_REFRESH_TOKEN || '',
  deviantartMatureMode: (process.env.DEVIANTART_MATURE_MODE || 'hide').toLowerCase(),
  enableArtstation: toBool(process.env.ENABLE_ARTSTATION, false),
  enableBehance: toBool(process.env.ENABLE_BEHANCE, false),
  enableTumblr: toBool(process.env.ENABLE_TUMBLR, false),
  enableNewgrounds: toBool(process.env.ENABLE_NEWGROUNDS, false),
  enableItch: toBool(process.env.ENABLE_ITCH, false),
  enableBooruSites: toBool(process.env.ENABLE_BOORU_SITES, false),
  enableSafebooru: toBool(process.env.ENABLE_SAFEBOORU, true),
  europeanaApiKey: process.env.EUROPEANA_API_KEY || '',
  rijksmuseumApiKey: process.env.RIJKSMUSEUM_API_KEY || '',
  githubToken: process.env.GITHUB_TOKEN || '',

  httpTimeoutMs: toInt(process.env.HTTP_TIMEOUT_MS, 15000),
  httpRetry: toInt(process.env.HTTP_RETRY, 2),
  httpRetryDelayMs: toInt(process.env.HTTP_RETRY_DELAY_MS, 500),
  enableHtmlFallback: toBool(process.env.ENABLE_HTML_FALLBACK, true),
  enablePuppeteerGeneral: toBool(process.env.ENABLE_PUPPETEER_GENERAL, false),
  puppeteerHeadless: toBool(process.env.PUPPETEER_HEADLESS, false),
  metricsReportTime: process.env.METRICS_REPORT_TIME || '00:05',
  metricsStoreKeywords: toBool(process.env.METRICS_STORE_KEYWORDS, false),
  watchDisabled: toBool(process.env.WATCH_DISABLED, false),
  watchMaxPerUser: toInt(process.env.WATCH_MAX_PER_USER, 5),
  watchHistoryMax: toInt(process.env.WATCH_HISTORY_MAX, 200),
  watchDailyTime: process.env.WATCH_DAILY_TIME || '09:00',
  watchWeeklyTime: process.env.WATCH_WEEKLY_TIME || '09:00',
  watchWeeklyDay: toInt(process.env.WATCH_WEEKLY_DAY, 1),
  defaultLocale: (process.env.LOCALE_DEFAULT || 'id').toLowerCase(),
  outputCleanupDays: toInt(process.env.OUTPUT_CLEANUP_DAYS, 3),
  outputCleanupTime: process.env.OUTPUT_CLEANUP_TIME || '03:00',
  readyTimeoutMs: toInt(process.env.READY_TIMEOUT_MS, 60000),
  readyFallbackMs: toInt(process.env.READY_FALLBACK_MS, 30000),
  restartWindowMinutes: toInt(process.env.RESTART_WINDOW_MINUTES, 15),
  restartMaxCount: toInt(process.env.RESTART_MAX_COUNT, 3),
  commandPrefixes: (process.env.COMMAND_PREFIXES || '!/').split('').filter(Boolean),
  webVersionCache: (process.env.WEB_VERSION_CACHE || 'none').toLowerCase(),
  webVersion: process.env.WEB_VERSION || '',
  webVersionRemotePath: process.env.WEB_VERSION_REMOTE_PATH || '',
  braveExecutable: process.env.BRAVE_EXECUTABLE || '',
  puppeteerExecutable: process.env.PUPPETEER_EXECUTABLE || '',

  maxDownloadMb: toInt(process.env.MAX_DOWNLOAD_MB, 0),
  maxSendMb: toInt(process.env.MAX_SEND_MB, 50),
  maxImageMb: toInt(process.env.MAX_IMAGE_MB, 10),
  maxTotalImageMb: toInt(process.env.MAX_TOTAL_IMAGE_MB, 50),
  pdfResolverOrder: parseList(process.env.PDF_RESOLVER_ORDER || 'unpaywall,openalex,crossref,semanticscholar,doaj,core,openaire,base'),
  unpaywallEmail: process.env.UNPAYWALL_EMAIL || '',
  enableGoogleImages: toBool(process.env.ENABLE_GOOGLE_IMAGES, false),
  googleCseApiKey: process.env.GOOGLE_CSE_API_KEY || '',
  googleCseCx: process.env.GOOGLE_CSE_CX || '',
  enableXImages: toBool(process.env.ENABLE_X_IMAGES, false),
  xBearerToken: process.env.X_BEARER_TOKEN || '',
  xSearchMode: (process.env.X_SEARCH_MODE || 'recent').toLowerCase(),
  xMaxResultsPerRequest: toInt(process.env.X_MAX_RESULTS_PER_REQUEST, 10),
  enablePixiv: toBool(process.env.ENABLE_PIXIV, false),
  pixivClientId: process.env.PIXIV_CLIENT_ID || '',
  pixivClientSecret: process.env.PIXIV_CLIENT_SECRET || '',
  pixivRefreshToken: process.env.PIXIV_REFRESH_TOKEN || '',
  pixivTokenStore: process.env.PIXIV_TOKEN_STORE || 'cache/pixiv-token.json',
  pixivR18Mode: (process.env.PIXIV_R18_MODE || 'off').toLowerCase(),
  pixivMaxResultsPerRequest: toInt(process.env.PIXIV_MAX_RESULTS_PER_REQUEST, 10),
  takeOverOnConflict: toBool(process.env.TAKEOVER_ON_CONFLICT, true),
  takeOverTimeoutMs: toInt(process.env.TAKEOVER_TIMEOUT_MS, 60000),
  authTimeoutMs: toInt(process.env.AUTH_TIMEOUT_MS, 120000)
};

module.exports = config;
