const Bottleneck = require('bottleneck');
const config = require('../config');
const logger = require('../services/monitor/logger');
const metrics = require('../services/monitor/metrics');
const { routeProviders } = require('./providerRouter');
const normalizers = require('./normalizers');
const { dedupeItems } = require('./dedupe/smartDedupe');
const { scoreItems } = require('./ranking/relevanceScorer');
const etaEstimator = require('../services/monitor/etaEstimator');
const cacheService = require('../services/cache/cacheService');
const circuitBreaker = require('../services/resilience/circuitBreaker');

const limiters = new Map();

function getLimiter(providerId) {
  if (!limiters.has(providerId)) {
    limiters.set(
      providerId,
      new Bottleneck({
        maxConcurrent: config.providerMaxConcurrency,
        minTime: config.providerMinTimeMs
      })
    );
  }
  return limiters.get(providerId);
}

function isTransientError(err) {
  if (!err) return false;
  if (err.code && ['ETIMEDOUT', 'ECONNABORTED', 'ECONNRESET'].includes(err.code)) return true;
  const status = err.response && err.response.status;
  return status === 429 || status >= 500;
}

async function run({ type, keyword, limit, page, cursor, providerHint, providerFallback, dedupeMode, sortMode, safeMode, signal }) {
  const { providers, routing } = routeProviders({ type, keyword, providerHint, providerFallback });
  const start = Date.now();
  const effectiveDedupe = dedupeMode || 'smart';
  const effectiveSort = sortMode || 'relevance';
  const cacheMeta = { hit: false, providerId: null, key: null, ageSeconds: null };

  logger.info('routing_decision', {
    type,
    providerHint: providerHint || 'auto',
    providers: providers.map((item) => item.id),
    reasons: routing.reasons
  });

  for (const provider of providers) {
    if (signal && signal.aborted) {
      throw new Error('Job aborted');
    }
    routing.attempted.push(provider.id);
    const circuit = circuitBreaker.canRequest(provider.id);
    if (!circuit.ok) {
      routing.reasons.push({ providerId: provider.id, reason: 'circuit_open' });
      continue;
    }
    try {
      const limiter = getLimiter(provider.id);
      const cacheKey = cacheService.buildKey({ type, providerId: provider.id, keyword, limit, page, cursor, safeMode });
      const cached = await cacheService.get(cacheKey);
      let result = null;
      let providerTookMs = 0;

      if (cached.hit) {
        logger.debug('cache_hit', { providerId: provider.id, key: cacheKey, ageSeconds: cached.ageSeconds, negative: cached.negative });
        cacheMeta.hit = !cached.negative;
        cacheMeta.providerId = provider.id;
        cacheMeta.key = cacheKey;
        cacheMeta.ageSeconds = cached.ageSeconds;
        if (cached.negative) {
          routing.reasons.push({ providerId: provider.id, reason: 'cache_negative' });
          continue;
        }
        result = cached.value;
      } else {
        logger.debug('cache_miss', { providerId: provider.id, key: cacheKey });
        const providerStart = Date.now();
        result = await limiter.schedule(() => provider.scrape({ keyword, limit, page, cursor, safeMode, signal }));
        providerTookMs = Date.now() - providerStart;
        await cacheService.set(cacheKey, result);
        cacheMeta.hit = false;
        cacheMeta.providerId = provider.id;
        cacheMeta.key = cacheKey;
      }
      const normalized = normalizers.normalize(type, result.items || []);
      const dedupeResult = dedupeItems({ type, items: normalized, mode: effectiveDedupe });
      const scored = scoreItems({ type, items: dedupeResult.items, keyword, sort: effectiveSort });
      if (scored.items.length > 0) {
        metrics.recordProvider(provider.id, true);
        if (providerTookMs) {
          etaEstimator.record(provider.id, providerTookMs);
        }
        circuitBreaker.recordSuccess(provider.id);
        routing.chosen = provider.id;
        return {
          items: scored.items,
          provider: provider.id,
          tookMs: Date.now() - start,
          routing,
          scoring: scored.scoring,
          dedupe: {
            mode: effectiveDedupe,
            removed: dedupeResult.removed,
            threshold: dedupeResult.threshold
          },
          cache: cacheMeta,
          pagination: {
            page: result.meta && result.meta.page !== undefined ? result.meta.page : page || 1,
            cursor: cursor || null,
            nextCursor: result.meta ? result.meta.nextCursor || null : null,
            hasMore: result.meta ? Boolean(result.meta.hasMore) : false,
            providerId: provider.id
          }
        };
      }
      if (result.meta && result.meta.message && providers.length === 1) {
        routing.chosen = provider.id;
        return {
          items: [],
          provider: provider.id,
          tookMs: Date.now() - start,
          routing,
          scoring: scored.scoring,
          dedupe: {
            mode: effectiveDedupe,
            removed: dedupeResult.removed,
            threshold: dedupeResult.threshold
          },
          cache: cacheMeta,
          note: result.meta.message,
          pagination: {
            page: result.meta && result.meta.page !== undefined ? result.meta.page : page || 1,
            cursor: cursor || null,
            nextCursor: result.meta ? result.meta.nextCursor || null : null,
            hasMore: result.meta ? Boolean(result.meta.hasMore) : false,
            providerId: provider.id
          }
        };
      }
      metrics.recordProvider(provider.id, false);
    } catch (err) {
      metrics.recordProvider(provider.id, false);
      circuitBreaker.recordFailure(provider.id);
      if (isTransientError(err)) {
        const cacheKey = cacheService.buildKey({ type, providerId: provider.id, keyword, limit, page, cursor, safeMode });
        await cacheService.setNegative(cacheKey, err.message || 'transient_error');
      }
      logger.warn(`Provider ${provider.id} failed`, err.message || err);
      continue;
    }
  }

  return {
    items: [],
    provider: 'none',
    tookMs: Date.now() - start,
    routing,
    scoring: {
      algorithmVersion: '1.0',
      weights: {},
      sort: effectiveSort
    },
    dedupe: {
      mode: effectiveDedupe,
      removed: 0,
      threshold: config.dedupeSimilarityThreshold
    },
    cache: cacheMeta,
    pagination: {
      page: page || 1,
      cursor: cursor || null,
      nextCursor: null,
      hasMore: false,
      providerId: null
    }
  };
}

module.exports = {
  run
};
