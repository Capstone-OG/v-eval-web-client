import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAiCommentarySegments,
  resolveSkillDisplayMetrics,
  resolveProfileSkillMetrics,
  resolveProfileGroupAveragePct
} from '../src/utils/diagnosticDisplay.js';
import { groupDiagnosticSkills } from '../src/utils/diagnosticDomains.js';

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

test('resolveProfileSkillMetrics and resolveProfileGroupAveragePct match Overview percentages (0%, 100%, 75%)', () => {
  const makeSkill = (id, correctCount, totalQuestions, pL0) => ({
    skillId: id,
    skillName: `Skill ${id}`,
    domainCode: 'DOM_LANG',
    correctCount,
    totalQuestions,
    accuracyPercentage: Math.round((correctCount / totalQuestions) * 10000) / 100,
    prior: { skillId: id, pL0, source: 'measured' }
  });

  // Matches user report: 5x 0/1 (pL0=0.05), 1x 2/3 (pL0=0.67), 14x 1/1 + 1x 2/2 (pL0=0.98) => 18/24 = 75%
  const skills = [
    ...Array.from({ length: 5 }, (_, i) => makeSkill(`w${i}`, 0, 1, 0.05)),
    makeSkill('mid', 2, 3, 0.67),
    ...Array.from({ length: 14 }, (_, i) => makeSkill(`s${i}`, 1, 1, 0.98)),
    makeSkill('s14', 2, 2, 0.98)
  ];

  assert.equal(resolveProfileSkillMetrics(skills[0], skills[0].prior).pct, 0);
  assert.equal(resolveProfileSkillMetrics(skills[5], skills[5].prior).pct, 67);
  assert.equal(resolveProfileSkillMetrics(skills[6], skills[6].prior).pct, 100);

  const langGroup = groupDiagnosticSkills(skills).find((g) => g.code === 'DOM_LANG');
  assert.equal(langGroup.correctCount, 18);
  assert.equal(langGroup.totalQuestions, 24);
  assert.equal(resolveProfileGroupAveragePct(langGroup), 75);
});
