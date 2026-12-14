import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScopedRoadmapProgress,
  resolveTeacherClassDomain,
  scopeStudentSkillsByClassDomain
} from '../src/utils/teacherStudentScope.js';

test('resolveTeacherClassDomain resolves exact domain from code or class name and returns null for Foundation', () => {
  assert.equal(resolveTeacherClassDomain('DOM_LANG', 'Sử dụng Ngôn ngữ - Nâng cao 01'), 'DOM_LANG');
  assert.equal(resolveTeacherClassDomain('ALL', 'Sử dụng Ngôn ngữ - Nâng cao 01'), 'DOM_LANG');
  assert.equal(resolveTeacherClassDomain('', 'Toán & Tư duy Logic - Tăng tốc 01'), 'DOM_MATH');
  assert.equal(resolveTeacherClassDomain('', 'Khoa học Tự nhiên - Cơ bản 01'), 'DOM_NAT_SCI');
  assert.equal(resolveTeacherClassDomain('', 'Khoa học Xã hội - Nâng cao 01'), 'DOM_SOC_SCI');
  assert.equal(resolveTeacherClassDomain('ALL', 'Lớp Nền tảng (Foundation) 01'), null);
});

test('scopeStudentSkillsByClassDomain hides skills from unrelated domains for single-domain classes', () => {
  const skills = [
    { skillId: '1', skillName: 'Đọc hiểu', domainCode: 'DOM_LANG', pct: 30 },
    { skillId: '2', skillName: 'Hóa học Van-t Hoff', domainCode: 'DOM_NAT_SCI', pct: 0 },
    { skillId: '3', skillName: 'Chiến tranh thế giới', domainCode: 'DOM_SOC_SCI', pct: 0 },
    { skillId: '4', skillName: 'Ngữ pháp', domainCode: 'DOM_LANG', pct: 80 }
  ];

  const langOnly = scopeStudentSkillsByClassDomain(skills, 'DOM_LANG');
  assert.deepEqual(langOnly.map((s) => s.skillId), ['1', '4']);

  const foundationAll = scopeStudentSkillsByClassDomain(skills, null);
  assert.equal(foundationAll.length, 4);
});

test('computeScopedRoadmapProgress calculates domain-scoped milestone progress when available', () => {
  const roadmap = {
    totalMilestones: 4,
    completedMilestones: 2,
    nodes: [
      { nodeId: 'n1', skillId: 's1', domainCode: 'DOM_LANG', status: 'COMPLETED' },
      { nodeId: 'n2', skillId: 's2', domainCode: 'DOM_LANG', status: 'IN_PROGRESS' },
      { nodeId: 'n3', skillId: 's3', domainCode: 'DOM_MATH', status: 'COMPLETED' },
      { nodeId: 'n4', skillId: 's4', domainCode: 'DOM_NAT_SCI', status: 'LOCKED' }
    ]
  };

  const langProgress = computeScopedRoadmapProgress(roadmap, 'DOM_LANG');
  assert.deepEqual(langProgress, { completed: 1, total: 2, pct: 50, isDomainScoped: true });

  const allProgress = computeScopedRoadmapProgress(roadmap, null);
  assert.deepEqual(allProgress, { completed: 2, total: 4, pct: 50, isDomainScoped: false });
});

