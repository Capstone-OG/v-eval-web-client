import { resolveSkillDisplayMetrics } from './diagnosticDisplay.js';

export const DIAGNOSTIC_DOMAINS = [
  { code: 'DOM_LANG', name: 'Sử dụng ngôn ngữ', subjects: ['Ngữ văn', 'Tiếng Anh'] },
  { code: 'DOM_MATH', name: 'Toán học, tư duy logic & phân tích số liệu', subjects: ['Toán học', 'Tư duy Logic & Số liệu'] },
  { code: 'DOM_NAT_SCI', name: 'Khoa học tự nhiên', subjects: ['Vật lí', 'Hóa học', 'Sinh học'] },
  { code: 'DOM_SOC_SCI', name: 'Khoa học xã hội', subjects: ['Lịch sử', 'Địa lí', 'GDKT & Pháp luật'] },
];
const normalize = value => String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
const subjectAliases = new Map([
  ['tieng viet', 'DOM_LANG'], ['ngu van', 'DOM_LANG'], ['tieng anh', 'DOM_LANG'],
  ['toan', 'DOM_MATH'], ['toan hoc', 'DOM_MATH'], ['tu duy logic & so lieu', 'DOM_MATH'],
  ['vat li', 'DOM_NAT_SCI'], ['vat ly', 'DOM_NAT_SCI'], ['hoa hoc', 'DOM_NAT_SCI'], ['sinh hoc', 'DOM_NAT_SCI'],
  ['lich su', 'DOM_SOC_SCI'], ['dia li', 'DOM_SOC_SCI'], ['dia ly', 'DOM_SOC_SCI'],
  ['gdkt & phap luat', 'DOM_SOC_SCI'], ['giao duc kinh te va phap luat', 'DOM_SOC_SCI'],
]);
const ids = {
  'b581ee4c-7277-4be8-a156-c5b20a0a59f6': 'DOM_LANG',
  '6f3765db-943e-4810-bf74-d6a8bdc215da': 'DOM_MATH',
  '77777777-7777-7777-7777-000000000001': 'DOM_NAT_SCI',
  '77777777-7777-7777-7777-000000000002': 'DOM_SOC_SCI',
};
export function resolveDiagnosticDomain(skill) {
  const subject = normalize(skill.subject_name || skill.subjectName);
  if (subjectAliases.has(subject)) return subjectAliases.get(subject);
  const code = skill.domain_code || skill.domainCode;
  if (DIAGNOSTIC_DOMAINS.some(d => d.code === code)) return code;
  const name = normalize(skill.domain_name || skill.domainName);
  if (/ngon ngu|language/.test(name)) return 'DOM_LANG';
  if (/tu nhien|natural/.test(name)) return 'DOM_NAT_SCI';
  if (/xa hoi|social/.test(name)) return 'DOM_SOC_SCI';
  if (/toan|math|logic/.test(name)) return 'DOM_MATH';
  const byId = ids[normalize(skill.domain_id || skill.domainId)];
  if (byId) return byId;
  // Older answer snapshots retain the subject only as a skill-name suffix.
  const skillName = normalize(skill.skill_name || skill.skillName);
  for (const [subjectName, domain] of subjectAliases) {
    if (skillName === subjectName || skillName.endsWith(`(${subjectName})`)) return domain;
  }
  return null;
}
export function groupDiagnosticSkills(skills) {
  const groups = DIAGNOSTIC_DOMAINS.map(d => ({ ...d, skills: [] }));
  const unknown = { code: 'UNKNOWN', name: 'Chưa xác định miền', subjects: [], skills: [] };
  for (const skill of skills) {
    const code = resolveDiagnosticDomain(skill);
    (groups.find(d => d.code === code) || unknown).skills.push(skill);
  }
  if (unknown.skills.length) groups.push(unknown);
  return groups.map(group => {
    const metrics = group.skills.map(resolveSkillDisplayMetrics);
    const totalQuestions = metrics.reduce((sum, m) => sum + m.totalQuestions, 0);
    const correctCount = metrics.reduce((sum, m) => sum + m.correctCount, 0);
    return { ...group, totalQuestions, correctCount,
      accuracy: totalQuestions > 0 ? Math.round(correctCount / totalQuestions * 100) : null,
      returnedSubjects: [...new Set(group.skills.map(s => s.subject_name || s.subjectName).filter(Boolean))],
    };
  });
}
