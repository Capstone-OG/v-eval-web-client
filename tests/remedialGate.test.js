import test from 'node:test';
import assert from 'node:assert/strict';
import { passedRemedial } from '../src/utils/remedialGate.js';

test('rescue unlock requires server-confirmed three out of three', () => {
  assert.equal(passedRemedial({ isRemedialPassed: true, score: 3, totalQuestions: 3 }), true);
  for (const result of [
    null,
    { status: 'IN_PROGRESS' },
    { isRemedialPassed: false, score: 3, totalQuestions: 3 },
    { isRemedialPassed: true, score: 2, totalQuestions: 3 },
    { isRemedialPassed: true, score: 1, totalQuestions: 1 },
  ]) assert.equal(passedRemedial(result), false);
});
