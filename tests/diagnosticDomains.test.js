import test from 'node:test';
import assert from 'node:assert/strict';
import { DIAGNOSTIC_DOMAINS, resolveDiagnosticDomain, groupDiagnosticSkills } from '../src/utils/diagnosticDomains.js';

test('all subjects in Content taxonomy map to the expected four domains', () => {
  for (const domain of DIAGNOSTIC_DOMAINS) {
    for (const subjectName of domain.subjects) {
      assert.equal(resolveDiagnosticDomain({ subjectName }), domain.code);
    }
  }
  assert.equal(resolveDiagnosticDomain({ subject_name: 'Tiếng Việt', domainName: 'Toán học' }), 'DOM_LANG');
  assert.equal(resolveDiagnosticDomain({ subjectName: 'Vật lý' }), 'DOM_NAT_SCI');
  assert.equal(resolveDiagnosticDomain({ subjectName: 'Địa lý' }), 'DOM_SOC_SCI');
});

test('domain totals use question counts, preserve empty domains and isolate unknown metadata', () => {
  const groups = groupDiagnosticSkills([
    { subjectName: 'Ngữ văn', totalQuestions: 1, correctCount: 1 },
    { subject_name: 'Tiếng Anh', total_questions: 9, correct_count: 0 },
    { skillName: 'Unknown', totalQuestions: 2, correctCount: 1 },
  ]);
  assert.equal(groups[0].accuracy, 10);
  assert.equal(groups[0].totalQuestions, 10);
  assert.equal(groups[1].accuracy, null);
  assert.equal(groups[4].code, 'UNKNOWN');
  assert.equal(groups.reduce((sum, g) => sum + g.totalQuestions, 0), 12);
});


test('legacy review skill suffixes retain science domains without guessing unknown skills', () => {
  assert.equal(resolveDiagnosticDomain({ skillName: 'Chuyển động (Vật lý)' }), 'DOM_NAT_SCI');
  assert.equal(resolveDiagnosticDomain({ skillName: 'Cách mạng (Lịch sử)' }), 'DOM_SOC_SCI');
  assert.equal(resolveDiagnosticDomain({ skillName: 'Tổng hợp V-ACT' }), null);
  const groups = groupDiagnosticSkills([{ subjectName: 'Lịch sử' }]);
  assert.deepEqual(groups.map(g => g.code), DIAGNOSTIC_DOMAINS.map(g => g.code));
  assert.equal(groups[2].skills.length, 0);
  assert.equal(groups[3].skills.length, 1);
});
