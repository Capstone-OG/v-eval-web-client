import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAiCommentarySegments, resolveSkillDisplayMetrics } from '../src/utils/diagnosticDisplay.js';

test('formatAiCommentarySegments renders bold markers and translates internal tier codes cleanly', () => {
  const input =
    'Chào em, em có điểm sáng ở phần **Sử dụng Ngôn ngữ**. Lớp **FOUNDATION** sẽ giúp em củng cố phần **Toán học**.';
  const segments = formatAiCommentarySegments(input);

  assert.deepEqual(
    segments.filter((s) => s.bold).map((s) => s.text),
    ['Sử dụng Ngôn ngữ', 'Cơ bản (Nền tảng)', 'Toán học']
  );
  assert.equal(segments.some((s) => s.text.includes('**') || s.text.includes('FOUNDATION')), false);
});

test('resolveSkillDisplayMetrics uses actual 0% / 100% exam accuracy instead of clamped P(L0)', () => {
  assert.deepEqual(
    resolveSkillDisplayMetrics({
      p_l0: 0.05,
      accuracy_pct: 0,
      correct_count: 0,
      total_questions: 1,
      source: 'measured'
    }),
    { pct: 0, hasCounts: true, totalQuestions: 1, correctCount: 0, isMeasured: true }
  );

  assert.deepEqual(
    resolveSkillDisplayMetrics({
      p_l0: 0.98,
      accuracy_pct: 100,
      correct_count: 1,
      total_questions: 1,
      source: 'measured'
    }),
    { pct: 100, hasCounts: true, totalQuestions: 1, correctCount: 1, isMeasured: true }
  );

  assert.deepEqual(
    resolveSkillDisplayMetrics({ p_l0: 0.35, source: 'inferred' }),
    { pct: 35, hasCounts: false, totalQuestions: 0, correctCount: 0, isMeasured: false }
  );
});

