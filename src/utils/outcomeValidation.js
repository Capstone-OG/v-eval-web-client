/**
 * Post-Exam Outcome Tracking Validation & Normalization Utilities
 * Enforces OS-01, BR-A -> BR-F, and Exception Flows 1 -> 4 on the Web Client.
 */

export const MINIMUM_COHORT_SAMPLE = 5;

const FORBIDDEN_ADMISSION_KEYS = new Set([
  'isAdmitted',
  'is_admitted',
  'admittedUniversity',
  'admitted_university',
  'universityId',
  'university_id',
  'programId',
  'program_id',
  'admittedMajor',
  'admitted_major',
  'admissionStatus',
  'admission_status',
  'baselineScore',
  'baseline_score',
  'courseEndScore',
  'course_end_score'
]);

export function getLocalTodayIso(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeExamPhase(rawPhase) {
  const upper = String(rawPhase || 'PHASE_1')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  if (upper === 'PHASE_2' || upper === 'DOT_2' || upper === '2') return 'PHASE_2';
  if (upper === 'PHASE_1' || upper === 'DOT_1' || upper === '1') return 'PHASE_1';
  return null;
}

export function formatExamPhaseLabel(phase) {
  return normalizeExamPhase(phase) === 'PHASE_2'
    ? 'Đợt 2 ĐGNL ĐHQG-HCM'
    : 'Đợt 1 ĐGNL ĐHQG-HCM';
}

export function formatCourseDisplayName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '';
  const trimmed = rawName.trim();
  if (/^học phí\s+/i.test(trimmed)) {
    return `Khóa ${trimmed.replace(/^học phí\s+/i, '').trim()}`;
  }
  return trimmed;
}

export function stripRuleJargon(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\s*\((?:OS-01|BR-[A-F0-9,\s—-]+)[^)]*\)/gi, '')
    .replace(/\s*—\s*BR-[A-F0-9]+/gi, '')
    .trim();
}

/**
 * Validates student real exam submission form inputs before API dispatch.
 */
export function validateRealExamForm(form = {}, todayIso = getLocalTodayIso()) {
  const errors = {};

  for (const key of Object.keys(form || {})) {
    if (FORBIDDEN_ADMISSION_KEYS.has(key) && form[key] !== undefined && form[key] !== null && form[key] !== '') {
      errors.scope =
        'Hệ thống không thu thập thông tin xét tuyển đại học và không cho phép chỉnh sửa thủ công các điểm mốc của hệ thống.';
      break;
    }
  }

  const normalizedPhase = normalizeExamPhase(form.examPhase);
  if (!normalizedPhase) {
    errors.examPhase = 'Vui lòng chọn đợt thi hợp lệ (Đợt 1 hoặc Đợt 2 ĐHQG-HCM).';
  }

  const rawDate = String(form.examDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    errors.examDate = 'Vui lòng chọn ngày thi chính thức hợp lệ (YYYY-MM-DD).';
  } else if (rawDate > todayIso) {
    errors.examDate = 'Ngày thi chính thức không được nằm ở tương lai.';
  }

  const rawScore = form.officialScore;
  const scoreNum = typeof rawScore === 'number' ? rawScore : Number(String(rawScore ?? '').trim());
  if (
    rawScore === '' ||
    rawScore === null ||
    rawScore === undefined ||
    !Number.isInteger(scoreNum) ||
    scoreNum < 0 ||
    scoreNum > 1200
  ) {
    errors.officialScore = 'Điểm thi ĐGNL chính thức phải là số nguyên từ 0 đến 1200 điểm.';
  }

  if (form.courseRating !== null && form.courseRating !== undefined && form.courseRating !== '') {
    const ratingNum = Number(form.courseRating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      errors.courseRating = 'Đánh giá khóa học phải từ 1 đến 5 sao.';
    }
  }

  if (form.proofImageUrl && String(form.proofImageUrl).trim()) {
    const urlStr = String(form.proofImageUrl).trim();
    if (!/^https?:\/\/\S+$/i.test(urlStr)) {
      errors.proofImageUrl = 'Đường dẫn ảnh minh chứng phải bắt đầu bằng http:// hoặc https://.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Builds a clean, sanitized request payload strictly adhering to OS-01, BR-A, and BR-B.
 */
export function buildCleanRealExamPayload(form = {}) {
  const examDate = String(form.examDate || '').trim();
  const examYear = examDate.length >= 4 ? Number(examDate.slice(0, 4)) : new Date().getFullYear();
  const payload = {
    examYear,
    examPhase: normalizeExamPhase(form.examPhase) || 'PHASE_1',
    examDate,
    officialScore: Number(String(form.officialScore).trim()),
    allowUpdateExisting: Boolean(form.allowUpdateExisting)
  };

  if (form.proofImageUrl && String(form.proofImageUrl).trim()) {
    payload.proofImageUrl = String(form.proofImageUrl).trim();
  }
  if (form.courseRating !== null && form.courseRating !== undefined && form.courseRating !== '') {
    payload.courseRating = Number(form.courseRating);
  }
  if (form.courseFeedback && String(form.courseFeedback).trim()) {
    payload.courseFeedback = String(form.courseFeedback).trim();
  }

  return payload;
}

/**
 * Normalizes a single student RealExamOutcomeItemDto from camelCase or snake_case.
 */
export function normalizeOutcomeItem(raw = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const examPhase = normalizeExamPhase(raw.examPhase ?? raw.exam_phase) || 'PHASE_1';
  const isSelfReported = raw.isSelfReported ?? raw.is_self_reported ?? true;
  const isVerified = Boolean(raw.isVerified ?? raw.is_verified);
  const proofImageUrl = raw.proofImageUrl ?? raw.proof_image_url ?? null;
  const hasProofAttachment = Boolean(raw.hasProofAttachment ?? raw.has_proof_attachment ?? proofImageUrl);

  return {
    examResultId: raw.examResultId ?? raw.exam_result_id ?? null,
    studentId: raw.studentId ?? raw.student_id ?? null,
    studentName: raw.studentName ?? raw.student_name ?? null,
    studentEmail: raw.studentEmail ?? raw.student_email ?? null,
    schoolName: raw.schoolName ?? raw.school_name ?? null,
    registrationId: raw.registrationId ?? raw.registration_id ?? null,
    courseId: raw.courseId ?? raw.course_id ?? null,
    courseCode: raw.courseCode ?? raw.course_code ?? null,
    courseName: formatCourseDisplayName(raw.courseName ?? raw.course_name) || null,
    campusId: raw.campusId ?? raw.campus_id ?? null,
    campusName: raw.campusName ?? raw.campus_name ?? null,
    examYear: Number(raw.examYear ?? raw.exam_year ?? new Date().getFullYear()),
    examPhase,
    examPhaseLabel: raw.examPhaseLabel ?? raw.exam_phase_label ?? formatExamPhaseLabel(examPhase),
    examDate: raw.examDate ?? raw.exam_date ?? '',
    targetScore: toNullableNumber(raw.targetScore ?? raw.target_score),
    baselineScore: toNullableNumber(raw.baselineScore ?? raw.baseline_score),
    courseEndScore: toNullableNumber(raw.courseEndScore ?? raw.course_end_score),
    courseEndScoreMin: toNullableNumber(raw.courseEndScoreMin ?? raw.course_end_score_min),
    courseEndScoreMax: toNullableNumber(raw.courseEndScoreMax ?? raw.course_end_score_max),
    officialScore: Number(raw.officialScore ?? raw.official_score ?? 0),
    scoreGain: toNullableNumber(raw.scoreGain ?? raw.score_gain),
    isGoalMet: toNullableBool(raw.isGoalMet ?? raw.is_goal_met),
    isEligibleForForecastEval: Boolean(
      raw.isEligibleForForecastEval ?? raw.is_eligible_for_forecast_eval ?? true
    ),
    isWithinForecastRange: toNullableBool(raw.isWithinForecastRange ?? raw.is_within_forecast_range),
    isSelfReported: Boolean(isSelfReported),
    hasProofAttachment,
    isVerified,
    dataSourceLabel:
      raw.dataSourceLabel ??
      raw.data_source_label ??
      (isVerified
        ? 'Đã đối chiếu minh chứng'
        : hasProofAttachment
          ? 'Dữ liệu tự khai (có đính kèm minh chứng)'
          : 'Dữ liệu tự khai'),
    proofImageUrl,
    courseRating: toNullableNumber(raw.courseRating ?? raw.course_rating),
    courseFeedback: raw.courseFeedback ?? raw.course_feedback ?? null,
    forecastEvalNote: raw.forecastEvalNote ?? raw.forecast_eval_note ?? null,
    recordedAt: raw.recordedAt ?? raw.recorded_at ?? null,
    updatedAt: raw.updatedAt ?? raw.updated_at ?? null
  };
}

/**
 * Normalizes a CohortMetricSummaryDto while strictly enforcing BR-E (k-anonymity N >= 5).
 */
export function normalizeCohortSummary(raw = {}) {
  if (!raw || typeof raw !== 'object') {
    return {
      sampleSize: 0,
      minimumRequiredSample: MINIMUM_COHORT_SAMPLE,
      isSuppressedByPrivacy: true,
      suppressionReason: 'Chưa có dữ liệu điểm thi thật.'
    };
  }

  const sampleSize = Math.max(0, Number(raw.sampleSize ?? raw.sample_size ?? 0));
  const minReq = Math.max(
    MINIMUM_COHORT_SAMPLE,
    Number(raw.minimumRequiredSample ?? raw.minimum_required_sample ?? MINIMUM_COHORT_SAMPLE)
  );
  const suppressed =
    Boolean(raw.isSuppressedByPrivacy ?? raw.is_suppressed_by_privacy) || sampleSize < minReq;

  const base = {
    campusId: raw.campusId ?? raw.campus_id ?? null,
    campusName: raw.campusName ?? raw.campus_name ?? null,
    courseId: raw.courseId ?? raw.course_id ?? null,
    courseCode: raw.courseCode ?? raw.course_code ?? null,
    courseName: formatCourseDisplayName(raw.courseName ?? raw.course_name) || null,
    cohortYear: toNullableNumber(raw.cohortYear ?? raw.cohort_year),
    sampleSize,
    minimumRequiredSample: minReq,
    isSuppressedByPrivacy: suppressed,
    suppressionReason: suppressed
      ? stripRuleJargon(
          raw.suppressionReason ??
            raw.suppression_reason ??
            (sampleSize === 0
              ? 'Chưa có học viên nào khai báo điểm thi ĐGNL chính thức trong nhóm này.'
              : `Hiện có ${sampleSize}/${minReq} học viên nộp điểm. Các chỉ số thống kê sẽ hiển thị khi nhóm đạt tối thiểu ${minReq} học viên.`)
        )
      : null,
    selfReportedCount: Number(raw.selfReportedCount ?? raw.self_reported_count ?? 0),
    withProofCount: Number(raw.withProofCount ?? raw.with_proof_count ?? 0),
    verifiedCount: Number(raw.verifiedCount ?? raw.verified_count ?? 0)
  };

  if (suppressed) {
    return {
      ...base,
      avgBaselineScore: null,
      avgOfficialScore: null,
      avgScoreGain: null,
      scoreGainSampleSize: 0,
      scoreGainExcludedCount: 0,
      goalAchievementRate: null,
      goalMetCount: 0,
      goalSampleSize: 0,
      goalExcludedCount: 0,
      meanForecastError: null,
      meanAbsoluteError: null,
      semAccuracyRate: null,
      forecastWithinRangeCount: 0,
      forecastSampleSize: 0,
      forecastExcludedCount: 0,
      avgCourseRating: null,
      ratingSampleSize: 0
    };
  }

  return {
    ...base,
    avgBaselineScore: toNullableNumber(raw.avgBaselineScore ?? raw.avg_baseline_score),
    avgOfficialScore: toNullableNumber(raw.avgOfficialScore ?? raw.avg_official_score),
    avgScoreGain: toNullableNumber(raw.avgScoreGain ?? raw.avg_score_gain),
    scoreGainSampleSize: Number(raw.scoreGainSampleSize ?? raw.score_gain_sample_size ?? 0),
    scoreGainExcludedCount: Number(raw.scoreGainExcludedCount ?? raw.score_gain_excluded_count ?? 0),
    goalAchievementRate: toNullableNumber(raw.goalAchievementRate ?? raw.goal_achievement_rate),
    goalMetCount: Number(raw.goalMetCount ?? raw.goal_met_count ?? 0),
    goalSampleSize: Number(raw.goalSampleSize ?? raw.goal_sample_size ?? 0),
    goalExcludedCount: Number(raw.goalExcludedCount ?? raw.goal_excluded_count ?? 0),
    meanForecastError: toNullableNumber(raw.meanForecastError ?? raw.mean_forecast_error),
    meanAbsoluteError: toNullableNumber(raw.meanAbsoluteError ?? raw.mean_absolute_error),
    semAccuracyRate: toNullableNumber(raw.semAccuracyRate ?? raw.sem_accuracy_rate),
    forecastWithinRangeCount: Number(
      raw.forecastWithinRangeCount ?? raw.forecast_within_range_count ?? 0
    ),
    forecastSampleSize: Number(raw.forecastSampleSize ?? raw.forecast_sample_size ?? 0),
    forecastExcludedCount: Number(raw.forecastExcludedCount ?? raw.forecast_excluded_count ?? 0),
    avgCourseRating: toNullableNumber(raw.avgCourseRating ?? raw.avg_course_rating),
    ratingSampleSize: Number(raw.ratingSampleSize ?? raw.rating_sample_size ?? 0)
  };
}

function toNullableNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function toNullableBool(val) {
  if (val === null || val === undefined) return null;
  return Boolean(val);
}
