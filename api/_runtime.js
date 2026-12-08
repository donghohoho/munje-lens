// One shared service per process. Files starting with "_" are not Vercel functions.
import {createMetrics} from '../lib/metrics.js';
import {createService} from '../lib/service.js';
import {analyzeImage} from '../lib/llm.js';
import {createRateLimiter} from '../lib/limit.js';

export const metrics = createMetrics();
export const startedAt = Date.now();
export const service = createService({
  metrics,
  limiter: createRateLimiter({max: Number(process.env.RATE_LIMIT_PER_MIN || 20), windowMs: 60_000}),
  analyze: image => analyzeImage(image, {apiKey: process.env.ANTHROPIC_API_KEY, model: process.env.ANTHROPIC_MODEL, metrics}),
});

// On Vercel the platform sets x-real-ip; elsewhere trust only the socket address.
export function clientOf(req) {
  return (process.env.VERCEL && req.headers?.['x-real-ip']) || req.socket?.remoteAddress || 'anon';
}
