import test from 'node:test';
import assert from 'node:assert/strict';
import {createRateLimiter} from '../lib/limit.js';
import {createService} from '../lib/service.js';
import {createMetrics} from '../lib/metrics.js';

test('a client gets at most max requests per window', () => {
  const limiter = createRateLimiter({max: 3, windowMs: 60_000});
  assert.deepEqual([1, 2, 3, 4].map(() => limiter.allow('a', 1000)), [true, true, true, false]);
});

test('clients are counted separately', () => {
  const limiter = createRateLimiter({max: 1, windowMs: 60_000});
  assert.equal(limiter.allow('a', 0), true);
  assert.equal(limiter.allow('b', 0), true);
  assert.equal(limiter.allow('a', 0), false);
});

test('the window slides: old requests stop counting', () => {
  const limiter = createRateLimiter({max: 2, windowMs: 1000});
  limiter.allow('a', 0); limiter.allow('a', 500);
  assert.equal(limiter.allow('a', 900), false);
  assert.equal(limiter.allow('a', 1001), true);
});

test('the limiter forgets idle clients so memory stays bounded', () => {
  const limiter = createRateLimiter({max: 1, windowMs: 1000});
  for (let i = 0; i < 100; i++) limiter.allow('c' + i, 0);
  limiter.allow('z', 5000);
  assert.equal(limiter.size(), 1);
});

test('the service answers 429 without calling the LLM when the limit is hit (review: security #1)', async () => {
  const metrics = createMetrics();
  let calls = 0;
  const service = createService({metrics, limiter: createRateLimiter({max: 1, windowMs: 60_000}),
    analyze: async () => { calls++; return {kind: 'answer', titleLine: '1', explanation: '', model: 'm'}; }});
  const image = 'data:image/jpeg;base64,/9j/AAAA';
  assert.equal((await service.handle({image}, {client: 'ip1', now: 0})).status, 200);
  const blocked = await service.handle({image}, {client: 'ip1', now: 1});
  assert.equal(blocked.status, 429);
  assert.equal(calls, 1);
  assert.equal(metrics.limited, 1);
});
