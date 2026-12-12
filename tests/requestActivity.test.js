import test from 'node:test';
import assert from 'node:assert/strict';
import { beginRequest, getPendingRequests, subscribeRequestActivity } from '../src/services/requestActivity.js';

test('keeps loading until concurrent requests finish and ignores duplicate completion', () => {
  const snapshots = [];
  const unsubscribe = subscribeRequestActivity(() => snapshots.push(getPendingRequests()));
  const finishFirst = beginRequest();
  const finishSecond = beginRequest();
  finishSecond();
  assert.equal(getPendingRequests(), 1);
  finishSecond();
  finishFirst();
  assert.equal(getPendingRequests(), 0);
  assert.deepEqual(snapshots, [1, 2, 1, 0]);
  unsubscribe();
  const finishThird = beginRequest();
  finishThird();
  assert.equal(snapshots.length, 4);
});
