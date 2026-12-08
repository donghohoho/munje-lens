// Request handling: input check, LLM call, and a fallback that keeps the service working.
import {LlmError} from './llm.js';

export const MAX_IMAGE = 3_500_000;
const JPEG = /^data:image\/jpeg;base64,\/9j\/(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{4})$/;
export const FALLBACK = Object.freeze({kind: 'guide', titleLine: '잠시 후 다시 비춰 주세요', explanation: '', source: 'fallback'});

export function createService({analyze, metrics, limiter}) {
  return {
    async handle(body, {client = 'anon', now = Date.now()} = {}) {
      const image = body?.image;
      if (typeof image !== 'string' || image.length > MAX_IMAGE || !JPEG.test(image)) {
        metrics.rejected++;
        return {status: 400, body: {error: '이미지를 다시 촬영해 주세요.'}};
      }
      if (limiter && !limiter.allow(client, now)) {
        metrics.limited++;
        return {status: 429, body: {error: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.'}};
      }
      metrics.requests++;
      try {
        const {model, ...result} = await analyze(image);
        return {status: 200, body: {...result, source: 'llm'}, model};
      } catch (e) {
        const reason = e instanceof LlmError ? e.reason : 'unexpected';
        metrics.llmFailures++;
        if (reason === 'invalid' || reason === 'not_json' || reason === 'truncated') metrics.discarded++;
        metrics.reasons[reason] = (metrics.reasons[reason] || 0) + 1;
        metrics.fallbacks++;
        return {status: 200, body: {...FALLBACK}};
      }
    },
  };
}
