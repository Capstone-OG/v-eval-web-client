// Shared student V-ACT estimated score and target synchronization using real API & DB data only.

const clampVactScore = (value) => Math.min(1200, Math.max(0, Math.round(Number(value) || 0)));

const toTimestampMs = (iso) => {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : 0;
};

/**
 * Resolves a normalized 0..1200 V-ACT estimated score directly from real submission fields.
 */
export function resolveSubmissionEstimatedScore(submission) {
  if (!submission || typeof submission !== 'object') return 0;

  const explicit = Number(
    submission.estimated_score ?? submission.estimatedScore ?? submission.predictedScore ?? 0
  );
  if (Number.isFinite(explicit) && explicit > 0) {
    return clampVactScore(explicit);
  }

  const totalQuestions = Number(
    submission.totalQuestions ?? submission.pacing?.totalQuestions ?? 0
  );
  const totalScore = Number(submission.totalScore ?? submission.score ?? 0);
  if (Number.isFinite(totalScore) && totalScore > Math.max(0, totalQuestions)) {
    return clampVactScore(totalScore);
  }

  const totalCorrect = Number(
    submission.totalCorrect ?? submission.pacing?.totalCorrect ?? 0
  );
  if (totalQuestions > 0 && Number.isFinite(totalCorrect) && totalCorrect > 0) {
    return clampVactScore((totalCorrect / totalQuestions) * 1200);
  }

  const accuracyPct = Number(
    submission.accuracyPercentage ?? submission.accuracy_percentage ?? 0
  );
  if (Number.isFinite(accuracyPct) && accuracyPct > 0) {
    return clampVactScore((accuracyPct / 100) * 1200);
  }

  const theta = submission.theta0 ?? submission.theta_0;
  if (typeof theta === 'number' && Number.isFinite(theta) && theta !== 0) {
    const prob = 1 / (1 + Math.exp(-theta));
    return clampVactScore(prob * 1200);
  }

  return 0;
}

/**
 * Synchronizes Student Overview estimated score, API-supplied confidence interval, and real target score
 * across StudentDashboard, MyForecast, Outcome, and DiagnosticHistory without inventing fake metrics.
 */
export function reconcileStudentDashboardScore(
  dashboard,
  diagnosticHistory = [],
  latestDiagnosticResult = null,
  forecast = null,
  outcome = null
) {
  if (
    !dashboard &&
    !latestDiagnosticResult &&
    !forecast &&
    !outcome &&
    (!Array.isArray(diagnosticHistory) || diagnosticHistory.length === 0)
  ) {
    return dashboard;
  }

  const base = dashboard ? { ...dashboard } : {};

  // 1. Real target score priority: Outcome/Identity -> Dashboard -> Forecast -> unset (null)
  const outcomeTarget = Number(outcome?.currentTargetScore ?? 0);
  const dashboardTarget = Number(base.targetScore ?? 0);
  const forecastTarget = Number(forecast?.balanceSheet?.targetScore ?? 0);
  const resolvedTarget =
    outcomeTarget > 0
      ? outcomeTarget
      : dashboardTarget > 0
        ? dashboardTarget
        : forecastTarget > 0
          ? forecastTarget
          : base.targetScore;

  // 2. Real newest scored submission from backend history
  const historyList = Array.isArray(diagnosticHistory) ? diagnosticHistory : [];
  const candidates = [latestDiagnosticResult, ...historyList]
    .filter((item) => item && (!item.status || item.status === 'COMPLETED'))
    .sort((a, b) => toTimestampMs(b.completedAt) - toTimestampMs(a.completedAt));

  let submissionScore = 0;
  let newestSubmissionMs = 0;

  for (const candidate of candidates) {
    const candidateScore = resolveSubmissionEstimatedScore(candidate);
    if (candidateScore > 0) {
      submissionScore = candidateScore;
      newestSubmissionMs = toTimestampMs(candidate.completedAt);
      break;
    }
  }

  // 3. Real active forecast & range supplied by backend API (Core Flow 6 / Outcome snapshots)
  const forecastPredicted = Number(
    forecast?.forecast?.predictedScore ?? forecast?.predictedScore ?? 0
  );
  const forecastRange = forecast?.forecast?.scoreRange ?? forecast?.scoreRange ?? null;
  const forecastMs = toTimestampMs(forecast?.forecast?.lastUpdated ?? forecast?.lastUpdated);
  const outcomeCourseEnd = Number(outcome?.immutableCourseEndScore ?? 0);

  let apiForecastScore = 0;
  let apiForecastInterval = null;

  if (Number.isFinite(forecastPredicted) && forecastPredicted > 0) {
    apiForecastScore = clampVactScore(forecastPredicted);
    if (forecastRange?.min != null && forecastRange?.max != null) {
      apiForecastInterval = `${forecastRange.min} - ${forecastRange.max}`;
    }
  } else if (Number.isFinite(outcomeCourseEnd) && outcomeCourseEnd > 0) {
    apiForecastScore = clampVactScore(outcomeCourseEnd);
    if (outcome?.immutableCourseEndMin != null && outcome?.immutableCourseEndMax != null) {
      apiForecastInterval = `${outcome.immutableCourseEndMin} - ${outcome.immutableCourseEndMax}`;
    }
  }

  const baseScore = Number(base.currentEstimatedScore ?? 0);
  const existingInterval = base.confidenceInterval;
  const hasInvalidZeroMockInterval = baseScore <= 0 && existingInterval === '0 - 25';

  // Prefer backend ScorePrediction when no newer scored submission happened after it, or when dashboard returned 0
  const useApiForecast =
    apiForecastScore > 0 &&
    (baseScore <= 0 || forecastMs === 0 || forecastMs >= newestSubmissionMs - 5000);

  if (useApiForecast) {
    return {
      ...base,
      targetScore: resolvedTarget,
      currentEstimatedScore: apiForecastScore,
      confidenceInterval:
        apiForecastInterval ||
        (!hasInvalidZeroMockInterval && existingInterval ? existingInterval : 'Chưa có dữ liệu'),
      needsOnboarding: false,
    };
  }

  if (Number.isFinite(baseScore) && baseScore > 0) {
    return {
      ...base,
      targetScore: resolvedTarget,
    };
  }

  if (submissionScore > 0) {
    return {
      ...base,
      targetScore: resolvedTarget,
      currentEstimatedScore: submissionScore,
      confidenceInterval:
        apiForecastInterval ||
        (!hasInvalidZeroMockInterval && existingInterval && existingInterval !== 'Chưa có dữ liệu'
          ? existingInterval
          : 'Chưa có dữ liệu'),
      needsOnboarding: false,
    };
  }

  return {
    ...base,
    targetScore: resolvedTarget,
    confidenceInterval: hasInvalidZeroMockInterval ? 'Chưa có dữ liệu' : existingInterval,
  };
}
