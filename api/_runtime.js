// One shared service per process. Files starting with "_" are not Vercel functions.
import {createMetrics} from '../lib/metrics.js';
import {createService} from '../lib/service.js';
import {analyzeImage} from '../lib/llm.js';

export const metrics = createMetrics();
export const startedAt = Date.now();
export const service = createService({
  metrics,
  analyze: image => analyzeImage(image, {apiKey: process.env.ANTHROPIC_API_KEY, model: process.env.ANTHROPIC_MODEL, metrics}),
});
