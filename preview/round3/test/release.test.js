import test from 'node:test';
import assert from 'node:assert/strict';
import { notes, version } from '../scripts/release-notes.mjs';

test('the version is semantic and has a changelog section', () => {
  assert.match(version(), /^\d+\.\d+\.\d+$/);
  const n = notes(version());
  assert.ok(n && n.length > 20, 'write the changelog section before changing the version');
  assert.doesNotMatch(n, /^## |^\[.+\]: /m, 'only this version, without the links at the end');
  assert.equal(notes('99.0.0'), null);
});
