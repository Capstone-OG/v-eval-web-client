import { groupDiagnosticSkills } from '../../utils/diagnosticDomains.js';

export const INLINE_SKILL_PREVIEW_LIMIT = 4;

export const validPrior = (skill) =>
  typeof skill?.pL0 === 'number' &&
  Number.isFinite(skill.pL0) &&
  skill.pL0 >= 0 &&
  skill.pL0 <= 1;

export function getMasteryLabel(percent) {
  if (percent >= 75) return 'Vững';
  if (percent >= 55) return 'Đang tiến bộ';
  return 'Ưu tiên ôn';
}

export function getMasteryBand(percent) {
  if (percent === null || !Number.isFinite(percent)) return 'unknown';
  if (percent >= 75) return 'solid';
  if (percent >= 55) return 'progressing';
  return 'priority';
}

export function buildDiagnosticSkillProfileData(result) {
  const breakdowns = Array.isArray(result?.skillBreakdowns) ? result.skillBreakdowns : [];
  const rawPriors = Array.isArray(result?.skillPriors) ? result.skillPriors : [];
  const measured = rawPriors.filter((skill) => skill.source === 'measured');
  const inf = rawPriors.filter((skill) => skill.source === 'inferred_from_domain');
  const unk = rawPriors.filter(
    (skill) => !['measured', 'inferred_from_domain'].includes(skill.source)
  );
  const measuredById = new Map(measured.map((skill) => [skill.skillId, skill]));
  const breakdownIds = new Set(breakdowns.map((skill) => skill.skillId));
  const combinedAssessed = [
    ...breakdowns.map((skill) => ({ ...skill, prior: measuredById.get(skill.skillId) })),
    ...measured
      .filter((skill) => !breakdownIds.has(skill.skillId))
      .map((skill) => ({ ...skill, prior: skill })),
  ];

  const grouped = groupDiagnosticSkills(combinedAssessed).map((group) => {
    const sortedSkills = [...group.skills].sort((a, b) => {
      const pA = validPrior(a.prior) ? a.prior.pL0 : 1;
      const pB = validPrior(b.prior) ? b.prior.pL0 : 1;
      return pA - pB;
    });
    const validPriors = sortedSkills.map((s) => s.prior).filter(validPrior);
    const avgMastery =
      validPriors.length > 0
        ? Math.round(
            (validPriors.reduce((sum, p) => sum + p.pL0, 0) / validPriors.length) * 100
          )
        : null;
    const focusCount = validPriors.filter((p) => Math.round(p.pL0 * 100) < 55).length;
    const progressingCount = validPriors.filter((p) => {
      const pct = Math.round(p.pL0 * 100);
      return pct >= 55 && pct < 75;
    }).length;
    const solidCount = validPriors.filter((p) => Math.round(p.pL0 * 100) >= 75).length;

    return {
      ...group,
      skills: sortedSkills,
      avgMastery,
      focusCount,
      progressingCount,
      solidCount,
    };
  });

  const allValidPriors = combinedAssessed.map((s) => s.prior).filter(validPrior);
  const overallAvgMastery =
    allValidPriors.length > 0
      ? Math.round(
          (allValidPriors.reduce((sum, p) => sum + p.pL0, 0) / allValidPriors.length) * 100
        )
      : null;
  const totalFocusCount = allValidPriors.filter((p) => Math.round(p.pL0 * 100) < 55).length;

  return {
    priors: rawPriors,
    assessedGroups: grouped,
    totalAssessed: combinedAssessed.length,
    overallAvgMastery,
    totalFocusCount,
    inferred: inf,
    unknown: unk,
  };
}
