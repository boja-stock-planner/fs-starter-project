import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { listReferenceScreenshots } from './captureMockupRefs.js';

test('plans every mockup page at both sizes and themes', () => {
  const references = listReferenceScreenshots();
  assert.equal(references.length, 40);
  assert.deepEqual(references[0], { page: 'beranda', width: 375, theme: 'light', filename: 'beranda-375-light.png' });
  assert.ok(references.some((reference) => reference.filename === 'cara-1280-dark.png'));
  assert.equal(new Set(references.map((reference) => reference.filename)).size, 40);
});
