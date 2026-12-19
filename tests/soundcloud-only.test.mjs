import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, pickSources } from '../server/sources.js';

test('SoundCloud is the only registered music provider', () => {
  assert.deepEqual(ORDER, ['soundcloud']);
  assert.deepEqual(pickSources('deezer,spotify,yandex'), []);
});
