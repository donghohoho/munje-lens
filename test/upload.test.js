import test from 'node:test';
import assert from 'node:assert/strict';
import {checkFile, fitSize, MAX_FILE, MAX_SIDE} from '../public/upload.js';

test('an image file under the limit is accepted', () => {
  assert.deepEqual(checkFile({type: 'image/png', size: 1000}), {ok: true});
  assert.deepEqual(checkFile({type: 'image/jpeg', size: MAX_FILE}), {ok: true});
});

test('a non-image file is rejected as not_image', () => {
  const r = checkFile({type: 'application/pdf', size: 1000});
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not_image');
  assert.ok(r.message);
});

test('a file over 20MB is rejected as too_large', () => {
  assert.equal(MAX_FILE, 20 * 1024 * 1024);
  assert.equal(checkFile({type: 'image/jpeg', size: MAX_FILE + 1}).reason, 'too_large');
});

test('an empty or missing file is rejected as empty', () => {
  assert.equal(checkFile({type: 'image/jpeg', size: 0}).reason, 'empty');
  assert.equal(checkFile(undefined).reason, 'empty');
});

test('a large photo is scaled down so its long side is 1600px, keeping the ratio', () => {
  assert.equal(MAX_SIDE, 1600);
  assert.deepEqual(fitSize(4000, 3000), [1600, 1200]);
  assert.deepEqual(fitSize(3000, 4000), [1200, 1600]);
});

test('a small photo is never scaled up', () => {
  assert.deepEqual(fitSize(800, 600), [800, 600]);
});

test('extreme ratios never produce a zero-size side', () => {
  assert.deepEqual(fitSize(10000, 2), [1600, 1]);
});
