import { groupDiagnosticSkills } from '../../utils/diagnosticDomains.js';
import { resolveProfileSkillMetrics, resolveProfileGroupAveragePct } from '../../utils/diagnosticDisplay.js';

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
      const pA = resolveProfileSkillMetrics(a, a.prior).pct ?? 101;
      const pB = resolveProfileSkillMetrics(b, b.prior).pct ?? 101;
      return pA - pB;
    });
    const percentages = sortedSkills.map(skill => resolveProfileSkillMetrics(skill, skill.prior).pct)
      .filter(pct => pct !== null);
    const avgMastery = resolveProfileGroupAveragePct(group);
    const focusCount = percentages.filter(pct => pct < 55).length;
    const progressingCount = percentages.filter(pct => pct >= 55 && pct < 75).length;
    const solidCount = percentages.filter(pct => pct >= 75).length;

    return {
      ...group,
      skills: sortedSkills,
      avgMastery,
      focusCount,
      progressingCount,
      solidCount,
    };
  });

  const allMetrics = combinedAssessed.map(skill => resolveProfileSkillMetrics(skill, skill.prior));
  const percentages = allMetrics.map(metric => metric.pct).filter(pct => pct !== null);
  const measuredTotal = allMetrics.reduce((sum, metric) => sum + metric.totalQuestions, 0);
  const measuredCorrect = allMetrics.reduce((sum, metric) => sum + metric.correctCount, 0);
  const overallAvgMastery = measuredTotal > 0 ? Math.round(measuredCorrect / measuredTotal * 100)
    : percentages.length ? Math.round(percentages.reduce((sum, pct) => sum + pct, 0) / percentages.length) : null;
  const totalFocusCount = percentages.filter(pct => pct < 55).length;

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
