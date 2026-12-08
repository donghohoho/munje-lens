import test from 'node:test';
import assert from 'node:assert/strict';
import {validateResult} from '../lib/result.js';

test('a well-formed answer passes and is trimmed', () => {
  const r = validateResult({kind: 'answer', titleLine: '  ③ 12  ', explanation: ' 두 수를 더한다. '});
  assert.deepEqual(r, {ok: true, value: {kind: 'answer', titleLine: '③ 12', explanation: '두 수를 더한다.'}});
});

test('an unknown kind is discarded as bad_kind', () => {
  assert.deepEqual(validateResult({kind: 'chat', titleLine: 'hi', explanation: ''}), {ok: false, reason: 'bad_kind'});
});

test('a non-object reply is discarded as bad_kind', () => {
  assert.deepEqual(validateResult(null), {ok: false, reason: 'bad_kind'});
  assert.deepEqual(validateResult('answer'), {ok: false, reason: 'bad_kind'});
});

test('a blank title is discarded as empty_title', () => {
  assert.deepEqual(validateResult({kind: 'answer', titleLine: '   ', explanation: 'x'}), {ok: false, reason: 'empty_title'});
  assert.deepEqual(validateResult({kind: 'answer', explanation: 'x'}), {ok: false, reason: 'empty_title'});
});

test('a title longer than 200 characters is discarded as title_too_long', () => {
  assert.deepEqual(validateResult({kind: 'summary', titleLine: '가'.repeat(201), explanation: ''}), {ok: false, reason: 'title_too_long'});
  assert.equal(validateResult({kind: 'summary', titleLine: '가'.repeat(200), explanation: ''}).ok, true);
});

test('a non-string explanation is discarded as bad_explanation', () => {
  assert.deepEqual(validateResult({kind: 'answer', titleLine: '1', explanation: 3}), {ok: false, reason: 'bad_explanation'});
});

test('a guide always has an empty explanation', () => {
  const r = validateResult({kind: 'guide', titleLine: '조금 더 가까이 비춰 주세요', explanation: '답은 3입니다'});
  assert.deepEqual(r, {ok: true, value: {kind: 'guide', titleLine: '조금 더 가까이 비춰 주세요', explanation: ''}});
});

test('an explanation longer than 600 characters is discarded (review: correctness #6, security #5)', () => {
  assert.deepEqual(validateResult({kind: 'answer', titleLine: '1', explanation: 'x'.repeat(601)}), {ok: false, reason: 'explanation_too_long'});
  assert.equal(validateResult({kind: 'answer', titleLine: '1', explanation: 'x'.repeat(600)}).ok, true);
});
