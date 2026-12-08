import test from 'node:test';
import assert from 'node:assert/strict';
import {createService, FALLBACK} from '../lib/service.js';
import {createMetrics} from '../lib/metrics.js';
import {LlmError} from '../lib/llm.js';

const IMAGE = 'data:image/jpeg;base64,/9j/AAAA';

function setup(analyze) {
  const metrics = createMetrics();
  const calls = [];
  const service = createService({metrics, analyze: async image => { calls.push(image); return analyze(image); }});
  return {metrics, calls, service};
}

test('metrics start at zero', () => {
  assert.deepEqual(createMetrics(), {requests: 0, rejected: 0, limited: 0, llmCalls: 0, llmFailures: 0, discarded: 0, fallbacks: 0, reasons: {}});
});

test('a successful analysis returns 200 with source llm', async () => {
  const {service, metrics} = setup(() => ({kind: 'answer', titleLine: '7', explanation: 'x', model: 'm1'}));
  const r = await service.handle({image: IMAGE});
  assert.deepEqual(r, {status: 200, body: {kind: 'answer', titleLine: '7', explanation: 'x', source: 'llm'}, model: 'm1'});
  assert.equal(metrics.requests, 1);
  assert.equal(metrics.fallbacks, 0);
});

test('a bad image is rejected with 400 and the LLM is never called', async () => {
  const {service, calls, metrics} = setup(() => { throw new Error('should not run'); });
  for (const body of [{}, {image: 42}, {image: 'data:image/png;base64,iVBOR'}, {image: 'hello'}, null]) {
    const r = await service.handle(body);
    assert.equal(r.status, 400);
  }
  const huge = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(3_500_001);
  assert.equal((await service.handle({image: huge})).status, 400);
  assert.equal(calls.length, 0);
  assert.equal(metrics.rejected, 6);
  assert.equal(metrics.requests, 0);
});

test('no API key gives the fallback guide with 200, not an error', async () => {
  const {service, metrics} = setup(() => { throw new LlmError('no_key'); });
  const r = await service.handle({image: IMAGE});
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, FALLBACK);
  assert.deepEqual(FALLBACK, {kind: 'guide', titleLine: '잠시 후 다시 비춰 주세요', explanation: '', source: 'fallback'});
  assert.equal(metrics.fallbacks, 1);
  assert.equal(metrics.llmFailures, 1);
  assert.equal(metrics.reasons.no_key, 1);
});

test('a failed call gives the fallback and is counted', async () => {
  const {service, metrics} = setup(() => { throw new LlmError('call_failed'); });
  assert.deepEqual((await service.handle({image: IMAGE})).body, FALLBACK);
  assert.equal(metrics.reasons.call_failed, 1);
  assert.equal(metrics.discarded, 0);
});

test('a discarded reply (invalid or not JSON) is counted as discarded', async () => {
  const replies = [new LlmError('invalid', 'bad_kind'), new LlmError('not_json')];
  const {service, metrics} = setup(() => { throw replies.shift(); });
  await service.handle({image: IMAGE});
  await service.handle({image: IMAGE});
  assert.equal(metrics.discarded, 2);
  assert.equal(metrics.fallbacks, 2);
  assert.deepEqual(metrics.reasons, {invalid: 1, not_json: 1});
});

test('an unexpected crash still gives the fallback', async () => {
  const {service, metrics} = setup(() => { throw new TypeError('boom'); });
  const r = await service.handle({image: IMAGE});
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, FALLBACK);
  assert.equal(metrics.reasons.unexpected, 1);
});

test('the fallback object cannot be mutated by a caller', async () => {
  const {service} = setup(() => { throw new LlmError('no_key'); });
  const r = await service.handle({image: IMAGE});
  r.body.titleLine = 'changed';
  assert.equal(FALLBACK.titleLine, '잠시 후 다시 비춰 주세요');
});

test('malformed base64 is rejected with 400 before any LLM call (review: correctness #4)', async () => {
  const {service, calls} = setup(() => ({kind: 'answer', titleLine: '1', explanation: '', model: 'm'}));
  for (const image of ['data:image/jpeg;base64,/9j/=', 'data:image/jpeg;base64,/9j/A=AA', 'data:image/jpeg;base64,/9j/AAA']) {
    assert.equal((await service.handle({image})).status, 400, image);
  }
  assert.equal(calls.length, 0);
  assert.equal((await service.handle({image: 'data:image/jpeg;base64,/9j/AA=='})).status, 200);
});

test('a truncated reply counts as discarded', async () => {
  const {service, metrics} = setup(() => { throw new LlmError('truncated'); });
  assert.deepEqual((await service.handle({image: IMAGE})).body, FALLBACK);
  assert.equal(metrics.discarded, 1);
  assert.equal(metrics.reasons.truncated, 1);
});
