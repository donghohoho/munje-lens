import test from 'node:test';
import assert from 'node:assert/strict';
import {healthReport} from '../lib/health.js';
import {createMetrics} from '../lib/metrics.js';

test('health reports status, version, LLM setting and metrics', () => {
  const metrics = createMetrics();
  metrics.fallbacks = 2;
  const r = healthReport({env: {ANTHROPIC_API_KEY: 'sk-ant-secret', GIT_SHA: 'abc1234'}, metrics, startedAt: 1000, now: 4000});
  assert.deepEqual(r, {status: 'ok', version: 'abc1234', llmConfigured: true, uptimeSeconds: 3, metrics});
});

test('the API key value never appears in the health report', () => {
  const r = healthReport({env: {ANTHROPIC_API_KEY: 'sk-ant-secret'}, metrics: createMetrics(), startedAt: 0, now: 0});
  assert.equal(JSON.stringify(r).includes('sk-ant-secret'), false);
});

test('without a key the service is still ok, but llmConfigured is false', () => {
  const r = healthReport({env: {}, metrics: createMetrics(), startedAt: 0, now: 0});
  assert.equal(r.status, 'ok');
  assert.equal(r.llmConfigured, false);
});

test('without GIT_SHA the version is "dev"', () => {
  assert.equal(healthReport({env: {}, metrics: createMetrics(), startedAt: 0, now: 0}).version, 'dev');
});

test('Vercel commit SHA is used when GIT_SHA is missing', () => {
  assert.equal(healthReport({env: {VERCEL_GIT_COMMIT_SHA: 'def5678'}, metrics: createMetrics(), startedAt: 0, now: 0}).version, 'def5678');
});
