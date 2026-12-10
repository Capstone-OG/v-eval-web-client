import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INLINE_SKILL_PREVIEW_LIMIT,
  buildDiagnosticSkillProfileData,
  getMasteryBand,
  getMasteryLabel,
} from './diagnosticSkillProfileUtils.js';

test('inline skill preview limit is capped at 4 for compact summary cards', () => {
  assert.equal(INLINE_SKILL_PREVIEW_LIMIT, 4);
});

test('buildDiagnosticSkillProfileData groups, sorts priority-first, and counts mastery bands', () => {
  const result = {
    skillBreakdowns: [
      { skillId: 's1', skillName: 'Đọc hiểu văn bản thông tin', domainCode: 'DOM_LANG', correctCount: 2, totalQuestions: 3, accuracyPercentage: 67 },
      { skillId: 's2', skillName: 'Chính tả tiếng Việt', domainCode: 'DOM_LANG', correctCount: 0, totalQuestions: 1, accuracyPercentage: 0 },
      { skillId: 's3', skillName: 'Ngữ pháp nâng cao', domainCode: 'DOM_LANG', correctCount: 3, totalQuestions: 3, accuracyPercentage: 100 },
      { skillId: 's4', skillName: 'Hàm số bậc hai', domainCode: 'DOM_MATH', correctCount: 1, totalQuestions: 2, accuracyPercentage: 50 },
    ],
    skillPriors: [
      { skillId: 's1', skillName: 'Đọc hiểu văn bản thông tin', domainCode: 'DOM_LANG', pL0: 0.67, source: 'measured' },
      { skillId: 's2', skillName: 'Chính tả tiếng Việt', domainCode: 'DOM_LANG', pL0: 0.05, source: 'measured' },
      { skillId: 's3', skillName: 'Ngữ pháp nâng cao', domainCode: 'DOM_LANG', pL0: 0.92, source: 'measured' },
      { skillId: 's4', skillName: 'Hàm số bậc hai', domainCode: 'DOM_MATH', pL0: 0.45, source: 'measured' },
      { skillId: 's5', skillName: 'Kỹ năng ước lượng', domainCode: 'DOM_MATH', pL0: 0.5, source: 'inferred_from_domain' },
    ],
  };

  const data = buildDiagnosticSkillProfileData(result);
  assert.equal(data.totalAssessed, 4);
  assert.equal(data.totalFocusCount, 2);
  assert.equal(data.inferred.length, 1);

  const langGroup = data.assessedGroups.find((g) => g.code === 'DOM_LANG');
  assert.equal(langGroup.skills.length, 3);
  assert.deepEqual(langGroup.skills.map((s) => s.skillId), ['s2', 's1', 's3']);
  assert.equal(langGroup.focusCount, 1);
  assert.equal(langGroup.progressingCount, 1);
  assert.equal(langGroup.solidCount, 1);
  assert.equal(getMasteryBand(5), 'priority');
  assert.equal(getMasteryBand(67), 'progressing');
  assert.equal(getMasteryBand(92), 'solid');
  assert.equal(getMasteryLabel(5), 'Ưu tiên ôn');
  assert.equal(getMasteryLabel(67), 'Đang tiến bộ');
  assert.equal(getMasteryLabel(92), 'Vững');
});


test('merged skill profile uses measured accuracy for sorting, pass counts and weighted group percentage', () => {
  const data = buildDiagnosticSkillProfileData({
    skillBreakdowns: [
      { skillId: 'a', domainCode: 'DOM_LANG', correctCount: 17, totalQuestions: 20, accuracyPercentage: 85 },
      { skillId: 'b', domainCode: 'DOM_LANG', correctCount: 1, totalQuestions: 4, accuracyPercentage: 25 },
    ],
    skillPriors: [
      { skillId: 'a', pL0: 0.2, source: 'measured' },
      { skillId: 'b', pL0: 0.9, source: 'measured' },
    ],
  });
  const language = data.assessedGroups.find(group => group.code === 'DOM_LANG');
  assert.deepEqual(language.skills.map(skill => skill.skillId), ['b', 'a']);
  assert.equal(language.avgMastery, 75);
  assert.equal(language.focusCount, 1);
  assert.equal(data.overallAvgMastery, 75);
  assert.equal(data.totalFocusCount, 1);
});
