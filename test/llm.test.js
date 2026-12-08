import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeImage, LlmError} from '../lib/llm.js';

const IMAGE = 'data:image/jpeg;base64,/9j/AAAA';
const good = JSON.stringify({kind: 'answer', titleLine: '② 7', explanation: '3+4=7'});

function fakeSend(...replies) {
  const calls = [];
  const send = async req => {
    calls.push(req);
    const next = replies.shift();
    if (next instanceof Error) throw next;
    return {model: 'fake-model', text: next};
  };
  return {send, calls};
}

test('a valid JSON reply is returned with the model name, one call', async () => {
  const {send, calls} = fakeSend(good);
  const metrics = {llmCalls: 0};
  const r = await analyzeImage(IMAGE, {apiKey: 'k', model: 'm', send, metrics});
  assert.deepEqual(r, {kind: 'answer', titleLine: '② 7', explanation: '3+4=7', model: 'fake-model'});
  assert.equal(calls.length, 1);
  assert.equal(metrics.llmCalls, 1);
});

test('the image base64 (without the data URL prefix) is sent to the model', async () => {
  const {send, calls} = fakeSend(good);
  await analyzeImage(IMAGE, {apiKey: 'k', model: 'm', send});
  assert.equal(calls[0].data, '/9j/AAAA');
  assert.equal(calls[0].apiKey, 'k');
  assert.equal(calls[0].model, 'm');
});

test('a non-JSON reply is retried exactly once', async () => {
  const {send, calls} = fakeSend('Sure! The answer is 7.', good);
  const metrics = {llmCalls: 0};
  const r = await analyzeImage(IMAGE, {apiKey: 'k', send, metrics});
  assert.equal(r.titleLine, '② 7');
  assert.equal(calls.length, 2);
  assert.equal(metrics.llmCalls, 2);
});

test('two non-JSON replies fail with not_json and no third call', async () => {
  const {send, calls} = fakeSend('nope', 'still nope', good);
  await assert.rejects(analyzeImage(IMAGE, {apiKey: 'k', send}), e => e instanceof LlmError && e.reason === 'not_json');
  assert.equal(calls.length, 2);
});

test('valid JSON that fails validation is discarded, not retried', async () => {
  const {send, calls} = fakeSend(JSON.stringify({kind: 'chat', titleLine: 'hi', explanation: ''}), good);
  await assert.rejects(analyzeImage(IMAGE, {apiKey: 'k', send}), e => e.reason === 'invalid' && e.detail === 'bad_kind');
  assert.equal(calls.length, 1);
});

test('no API key fails with no_key before any call', async () => {
  const {send, calls} = fakeSend(good);
  await assert.rejects(analyzeImage(IMAGE, {apiKey: '', send}), e => e.reason === 'no_key');
  assert.equal(calls.length, 0);
});

test('a network error or timeout fails with call_failed and is not retried', async () => {
  const {send, calls} = fakeSend(new Error('timeout'), good);
  await assert.rejects(analyzeImage(IMAGE, {apiKey: 'k', send}), e => e.reason === 'call_failed');
  assert.equal(calls.length, 1);
});

test('the API key never appears in the error message', async () => {
  const {send} = fakeSend(new Error('401 for key sk-secret-123'));
  await assert.rejects(analyzeImage(IMAGE, {apiKey: 'sk-secret-123', send}), e => !String(e.message).includes('sk-secret-123') && !String(e.stack).includes('sk-secret-123'));
});

test('a reply cut off by max_tokens is not retried and fails as truncated', async () => {
  const calls = [];
  const send = async req => { calls.push(req); return {model: 'm', text: '{"kind":"answer","titleLine":"9', stopReason: 'max_tokens'}; };
  await assert.rejects(analyzeImage(IMAGE, {apiKey: 'k', send}), e => e.reason === 'truncated');
  assert.equal(calls.length, 1);
});

test('the real request allows enough output for long math solutions', async () => {
  const {MAX_TOKENS, TIMEOUT_MS} = await import('../lib/llm.js');
  assert.ok(MAX_TOKENS >= 4096);
  assert.ok(TIMEOUT_MS >= 40000 && TIMEOUT_MS <= 55000);
});
