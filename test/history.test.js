import test from 'node:test';
import assert from 'node:assert/strict';
import {remember, recall, MAX_HISTORY} from '../public/history.js';
import {fingerprint} from '../public/vision.js';

// Frames are compared with an injected `changed` so the rule is tested on its own.
const sameId = (a, b) => a.id !== b.id;
const answer = n => ({kind: 'answer', titleLine: String(n), explanation: '', source: 'llm'});

test('the same page returns the stored answer', () => {
  const h = remember([], {id: 1}, answer(1));
  assert.deepEqual(recall(h, {id: 1}, sameId), answer(1));
});

test('a different page returns null', () => {
  const h = remember([], {id: 1}, answer(1));
  assert.equal(recall(h, {id: 2}, sameId), null);
});

test('guide and fallback results are not stored', () => {
  let h = remember([], {id: 1}, {kind: 'guide', titleLine: '가까이', explanation: '', source: 'llm'});
  h = remember(h, {id: 2}, {kind: 'guide', titleLine: '잠시 후 다시 비춰 주세요', explanation: '', source: 'fallback'});
  assert.equal(h.length, 0);
});

test('the newest answer for a page wins', () => {
  let h = remember([], {id: 1}, answer(1));
  h = remember(h, {id: 1}, answer(2));
  assert.deepEqual(recall(h, {id: 1}, sameId), answer(2));
});

test(`at most ${MAX_HISTORY} entries are kept, oldest dropped first`, () => {
  let h = [];
  for (let i = 0; i < MAX_HISTORY + 5; i++) h = remember(h, {id: i}, answer(i));
  assert.equal(h.length, MAX_HISTORY);
  assert.equal(recall(h, {id: 0}, sameId), null);
  assert.deepEqual(recall(h, {id: MAX_HISTORY + 4}, sameId), answer(MAX_HISTORY + 4));
});

test('remember does not mutate the previous history', () => {
  const h0 = [];
  remember(h0, {id: 1}, answer(1));
  assert.equal(h0.length, 0);
});

test('with the real fingerprint, brighter light on the same page still matches', () => {
  const pixels = new Uint8Array(120 * 90 * 4).fill(190);
  pixels.fill(40, 120 * 30 * 4, 120 * 40 * 4);
  const h = remember([], fingerprint(pixels), answer(9));
  const brighter = pixels.map(v => Math.min(255, v + 10));
  assert.deepEqual(recall(h, fingerprint(brighter)), answer(9));
});

import {retryDelay, RETRY_MS} from '../public/history.js';

test('a fallback or guide result is retried after RETRY_MS (review: correctness #3)', () => {
  assert.equal(retryDelay({kind: 'guide', titleLine: '잠시 후 다시 비춰 주세요', explanation: '', source: 'fallback'}), RETRY_MS);
  assert.equal(retryDelay({kind: 'guide', titleLine: '더 가까이', explanation: '', source: 'llm'}), RETRY_MS);
  assert.ok(RETRY_MS >= 2000 && RETRY_MS <= 5000);
});

test('a real answer, summary or saved answer is held (no retry)', () => {
  assert.equal(retryDelay(answer(1)), null);
  assert.equal(retryDelay({kind: 'summary', titleLine: 's', explanation: '', source: 'llm'}), null);
  assert.equal(retryDelay({...answer(1), cached: true}), null);
  assert.equal(retryDelay(undefined), null);
});
