import { DIAGNOSTIC_DOMAINS, resolveDiagnosticDomain } from './diagnosticDomains.js';

export const TEACHER_DOMAIN_LABELS = {
  DOM_LANG: 'Sử dụng Ngôn ngữ',
  DOM_MATH: 'Toán & Tư duy Logic',
  DOM_NAT_SCI: 'Khoa học Tự nhiên',
  DOM_SOC_SCI: 'Khoa học Xã hội'
};

/**
 * Resolves the canonical single domain code for a Teacher's class.
 * Returns null for multi-domain / foundation classes so all 4 domains remain visible.
 */
export function resolveTeacherClassDomain(classDomainCode = '', className = '') {
  const normalizedCode = String(classDomainCode || '').trim().toUpperCase();
  if (normalizedCode && normalizedCode !== 'ALL' && DIAGNOSTIC_DOMAINS.some((d) => d.code === normalizedCode)) {
    return normalizedCode;
  }
  const inferred = resolveDiagnosticDomain({ domainName: className });
  if (inferred && DIAGNOSTIC_DOMAINS.some((d) => d.code === inferred)) {
    return inferred;
  }
  return null;
}

/**
 * Filters unified skills to the exact domain of the Teacher's assigned class.
 */
export function scopeStudentSkillsByClassDomain(skills = [], lockedDomainCode = null) {
  const list = Array.isArray(skills) ? skills : [];
  if (!lockedDomainCode) return list;
  return list.filter((sk) => sk?.domainCode === lockedDomainCode);
}

/**
 * Computes roadmap milestone progress scoped to the Teacher's class domain when available.
 */
export function computeScopedRoadmapProgress(studentRoadmap, lockedDomainCode = null) {
  if (!studentRoadmap) {
    return { completed: 0, total: 0, pct: 0, isDomainScoped: false };
  }

  const allNodes = [
    ...(Array.isArray(studentRoadmap.nodes) ? studentRoadmap.nodes : []),
    ...(Array.isArray(studentRoadmap.stages)
      ? studentRoadmap.stages.flatMap((st) =>
          (Array.isArray(st?.nodes) ? st.nodes : []).map((n) => ({
            ...n,
            domainCode: n.domainCode || st.domainCode,
            domainName: n.domainName || st.domainName,
            domainId: n.domainId || st.domainId
          }))
        )
      : [])
  ];

  // Deduplicate by nodeId or skillId
  const uniqueNodes = [];
  const seen = new Set();
  allNodes.forEach((n, idx) => {
    const key = String(n?.nodeId || n?.skillId || idx).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueNodes.push(n);
    }
  });

  if (lockedDomainCode && uniqueNodes.length > 0) {
    const matched = uniqueNodes.filter((n) => {
      if (n?.isPruned || String(n?.status || '').toUpperCase() === 'SKIPPED_PRUNED') return false;
      const dom = resolveDiagnosticDomain(n);
      return dom === lockedDomainCode;
    });
    if (matched.length > 0) {
      const completed = matched.filter((n) => String(n?.status || '').toUpperCase() === 'COMPLETED').length;
      const total = matched.length;
      return {
        completed,
        total,
        pct: Math.min(100, Math.round((completed / total) * 100)),
        isDomainScoped: true
      };
    }
  }

  const total = Number(studentRoadmap.totalMilestones ?? 0);
  const completed = Number(studentRoadmap.completedMilestones ?? 0);
  return {
    completed,
    total,
    pct: total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0,
    isDomainScoped: false
  };
}

