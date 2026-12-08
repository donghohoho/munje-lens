import test from 'node:test';
import assert from 'node:assert/strict';
import {pathOf, readJson} from '../lib/http.js';

async function* chunks(...parts) { for (const p of parts) { if (p instanceof Error) throw p; yield Buffer.from(p); } }

test('pathOf strips the query and never throws on malformed URLs', () => {
  assert.equal(pathOf('/health?x=1'), '/health');
  assert.equal(pathOf('//'), '//');
  assert.equal(pathOf('http://['), 'http://[');
  assert.equal(pathOf(undefined), '/');
});

test('readJson parses a normal body', async () => {
  assert.deepEqual(await readJson(chunks('{"image":', '"x"}'), 100), {ok: true, body: {image: 'x'}});
});

test('an empty body becomes an empty object', async () => {
  assert.deepEqual(await readJson(chunks(), 100), {ok: true, body: {}});
});

test('a client that disconnects mid-upload gives 400, not a crash', async () => {
  assert.deepEqual(await readJson(chunks('{"ima', new Error('aborted')), 100), {ok: false, status: 400});
});

test('a body over the limit gives 413', async () => {
  assert.deepEqual(await readJson(chunks('x'.repeat(60), 'x'.repeat(60)), 100), {ok: false, status: 413});
});

test('invalid JSON gives 400', async () => {
  assert.deepEqual(await readJson(chunks('{nope'), 100), {ok: false, status: 400});
});
