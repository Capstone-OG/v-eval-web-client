/**
 * Pure formatting and real-metric helpers for diagnostic result views.
 */

const TIER_LABEL_REPLACEMENTS = [
  [/\bFOUNDATION\b/g, 'Cơ bản (Nền tảng)'],
  [/\bACCELERATION\b/g, 'Tăng tốc'],
  [/\bBREAKTHROUGH\b/g, 'Bứt phá']
];

/**
 * Localizes internal tier enum tokens and parses **bold** spans safely without HTML injection.
 * @param {string} rawText
 * @returns {Array<{ text: string, bold: boolean }>}
 */
export function formatAiCommentarySegments(rawText) {
  let normalized = String(rawText || '').trim();
  if (!normalized) return [];

  for (const [pattern, label] of TIER_LABEL_REPLACEMENTS) {
    normalized = normalized.replace(pattern, label);
  }

  const segments = [];
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = boldRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const plain = normalized.slice(lastIndex, match.index).replace(/\*\*/g, '');
      if (plain) segments.push({ text: plain, bold: false });
    }
    const highlighted = match[1].trim();
    if (highlighted) segments.push({ text: match[1], bold: true });
    lastIndex = boldRegex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    const trailing = normalized.slice(lastIndex).replace(/\*\*/g, '');
    if (trailing) segments.push({ text: trailing, bold: false });
  }

  return segments.length > 0 ? segments : [{ text: normalized.replace(/\*\*/g, ''), bold: false }];
}

/**
 * Resolves display metrics for a skill card: uses actual exam accuracy when measured directly,
 * and falls back to BKT/IRT P(L0) only for inferred curriculum items without exam questions.
 */
export function resolveSkillDisplayMetrics(sp = {}) {
  const totalQuestions = Number(sp.total_questions ?? sp.totalQuestions ?? 0);
  const correctCount = Number(sp.correct_count ?? sp.correctCount ?? 0);
  const rawAccuracy = sp.accuracy_pct ?? sp.accuracyPercentage;
  const parsedAccuracy = rawAccuracy == null ? NaN : Number(rawAccuracy);
  const isMeasured = (sp.source || 'measured') === 'measured';

  if (Number.isFinite(parsedAccuracy)) {
    return {
      pct: Math.min(100, Math.max(0, Math.round(parsedAccuracy))),
      hasCounts: totalQuestions > 0,
      totalQuestions,
      correctCount,
      isMeasured: true
    };
  }

  if (totalQuestions > 0) {
    return {
      pct: Math.min(100, Math.max(0, Math.round((correctCount / totalQuestions) * 100))),
      hasCounts: true,
      totalQuestions,
      correctCount,
      isMeasured: true
    };
  }

  const pL0 = Number(sp.p_l0 ?? sp.pL0 ?? 0.5);
  return {
    pct: Number.isFinite(pL0) ? Math.min(100, Math.max(0, Math.round(pL0 * 100))) : 50,
    hasCounts: false,
    totalQuestions: 0,
    correctCount: 0,
    isMeasured
  };
}

/**
 * Merges a diagnostic skill breakdown with its BKT prior so DiagnosticSkillProfile
 * displays the same actual exam accuracy (0%–100%) as DiagnosticSkillOverviewCard,
 * falling back to P(L0) only when no exam questions exist for that skill.
 */
export function resolveProfileSkillMetrics(skill = {}, prior = null) {
  const hasCounts =
    Number.isFinite(Number(skill?.totalQuestions ?? skill?.total_questions)) &&
    Number(skill?.totalQuestions ?? skill?.total_questions) > 0;
  const hasAcc =
    (skill?.accuracyPercentage ?? skill?.accuracy_pct) != null &&
    Number.isFinite(Number(skill?.accuracyPercentage ?? skill?.accuracy_pct));
  const priorPL0 = prior?.pL0 ?? prior?.p_l0 ?? skill?.pL0 ?? skill?.p_l0;
  const hasPrior =
    typeof priorPL0 === 'number' &&
    Number.isFinite(priorPL0) &&
    priorPL0 >= 0 &&
    priorPL0 <= 1;

  if (!hasCounts && !hasAcc && !hasPrior) {
    return { pct: null, hasCounts: false, totalQuestions: 0, correctCount: 0, isMeasured: false };
  }

  return resolveSkillDisplayMetrics({
    ...(prior || {}),
    ...skill,
    pL0: priorPL0,
    p_l0: priorPL0
  });
}

/**
 * Computes the domain percentage for DiagnosticSkillProfile matching Overview:
 * weighted by total questions (correctCount / totalQuestions) when available,
 * otherwise averaging per-skill display percentages.
 */
export function resolveProfileGroupAveragePct(group = {}) {
  if (typeof group.accuracy === 'number' && Number.isFinite(group.accuracy)) {
    return group.accuracy;
  }
  const pcts = (group.skills || [])
    .map((s) => resolveProfileSkillMetrics(s, s.prior).pct)
    .filter((pct) => typeof pct === 'number' && Number.isFinite(pct));
  if (pcts.length === 0) return null;
  return Math.round(pcts.reduce((sum, val) => sum + val, 0) / pcts.length);
}
