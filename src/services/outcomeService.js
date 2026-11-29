import apiClient from './apiClient.js';
import {
  buildCleanRealExamPayload,
  normalizeCohortSummary,
  normalizeOutcomeItem,
  validateRealExamForm
} from '../utils/outcomeValidation.js';

const unwrap = (res) => res?.data?.value ?? res?.data?.data ?? res?.data ?? res;

async function callOutcomeEndpoint(method, subPath, bodyOrOptions = undefined) {
  const primaryUrl = `/api/v1/outcome/${subPath}`;
  const fallbackUrl = `/api/practice/outcome/${subPath}`;
  try {
    if (method === 'GET') {
      return unwrap(await apiClient.get(primaryUrl, bodyOrOptions));
    }
    if (method === 'POST') {
      return unwrap(await apiClient.post(primaryUrl, bodyOrOptions));
    }
    if (method === 'PUT') {
      return unwrap(await apiClient.put(primaryUrl, bodyOrOptions));
    }
    if (method === 'PATCH') {
      return unwrap(await apiClient.patch(primaryUrl, bodyOrOptions));
    }
    throw new Error(`Unsupported HTTP method: ${method}`);
  } catch (err) {
    // Only retry via /api/practice/outcome if Gateway route table has not reloaded /api/v1/outcome yet
    const status = err?.status ?? err?.response?.status;
    const errorCode = err?.code ?? err?.data?.error?.code ?? '';
    if (status === 404 && !String(errorCode).startsWith('Outcome.')) {
      if (method === 'GET') return unwrap(await apiClient.get(fallbackUrl, bodyOrOptions));
      if (method === 'POST') return unwrap(await apiClient.post(fallbackUrl, bodyOrOptions));
      if (method === 'PUT') return unwrap(await apiClient.put(fallbackUrl, bodyOrOptions));
      if (method === 'PATCH') return unwrap(await apiClient.patch(fallbackUrl, bodyOrOptions));
    }
    throw err;
  }
}

export const outcomeService = {
  /**
   * Student fetches their own real exam results and immutable BASELINE / COURSE_END snapshots.
   */
  async getMyOutcome() {
    const raw = await callOutcomeEndpoint('GET', 'my-outcome');
    const results = Array.isArray(raw?.results)
      ? raw.results.map(normalizeOutcomeItem).filter(Boolean)
      : [];
    return {
      studentId: raw?.studentId ?? raw?.student_id ?? null,
      activeRegistrationId: raw?.activeRegistrationId ?? raw?.active_registration_id ?? null,
      activeCourseId: raw?.activeCourseId ?? raw?.active_course_id ?? null,
      activeCourseName: raw?.activeCourseName ?? raw?.active_course_name ?? null,
      activeCourseEndDate: raw?.activeCourseEndDate ?? raw?.active_course_end_date ?? null,
      currentTargetScore: raw?.currentTargetScore ?? raw?.current_target_score ?? null,
      immutableBaselineScore: raw?.immutableBaselineScore ?? raw?.immutable_baseline_score ?? null,
      immutableCourseEndScore: raw?.immutableCourseEndScore ?? raw?.immutable_course_end_score ?? null,
      immutableCourseEndMin: raw?.immutableCourseEndMin ?? raw?.immutable_course_end_min ?? null,
      immutableCourseEndMax: raw?.immutableCourseEndMax ?? raw?.immutable_course_end_max ?? null,
      scopeDisclaimer: raw?.scopeDisclaimer ?? raw?.scope_disclaimer ?? '',
      results
    };
  },

  /**
   * Student submits a new official V-ACT exam score (OS-01, BR-A, BR-B, BR-C).
   */
  async submitMyRealExam(formValues) {
    const check = validateRealExamForm(formValues);
    if (!check.isValid) {
      const firstMessage = Object.values(check.errors)[0] || 'Dữ liệu không hợp lệ.';
      const validationErr = new Error(firstMessage);
      validationErr.fieldErrors = check.errors;
      throw validationErr;
    }

    const payload = buildCleanRealExamPayload(formValues);
    const raw = await callOutcomeEndpoint('POST', 'my-real-exam', payload);
    return normalizeOutcomeItem(raw);
  },

  /**
   * Student updates an existing official V-ACT exam score of their own (preserving immutable snapshots per BR-B).
   */
  async updateMyRealExam(examResultId, formValues) {
    if (!examResultId) {
      throw new Error('Thiếu mã định danh bản ghi điểm thi thật cần chỉnh sửa.');
    }

    const check = validateRealExamForm(formValues);
    if (!check.isValid) {
      const firstMessage = Object.values(check.errors)[0] || 'Dữ liệu không hợp lệ.';
      const validationErr = new Error(firstMessage);
      validationErr.fieldErrors = check.errors;
      throw validationErr;
    }

    const payload = buildCleanRealExamPayload({ ...formValues, allowUpdateExisting: true });
    const raw = await callOutcomeEndpoint(
      'PUT',
      `my-real-exam/${encodeURIComponent(String(examResultId).trim())}`,
      payload
    );
    return normalizeOutcomeItem(raw);
  },

  /**
   * Academic Manager fetches aggregated outcome metrics scoped to their campus (BR-D, BR-E N >= 5).
   */
  async getCampusOutcomeReport({ campusId = null, cohortYear = null, courseId = null } = {}) {
    const params = new URLSearchParams();
    if (campusId && campusId !== 'ALL') params.set('campusId', String(campusId).trim());
    if (cohortYear && cohortYear !== 'ALL') params.set('cohortYear', String(cohortYear).trim());
    if (courseId && courseId !== 'ALL') params.set('courseId', String(courseId).trim());
    const qs = params.toString();

    const raw = await callOutcomeEndpoint('GET', `campus-report${qs ? `?${qs}` : ''}`);
    return {
      campusId: raw?.campusId ?? raw?.campus_id ?? campusId,
      campusName: raw?.campusName ?? raw?.campus_name ?? null,
      cohortYear: raw?.cohortYear ?? raw?.cohort_year ?? cohortYear,
      overview: normalizeCohortSummary(raw?.overview || {}),
      byCourse: Array.isArray(raw?.byCourse ?? raw?.by_course)
        ? (raw.byCourse ?? raw.by_course).map(normalizeCohortSummary)
        : [],
      studentResults: Array.isArray(raw?.studentResults ?? raw?.student_results)
        ? (raw.studentResults ?? raw.student_results).map(normalizeOutcomeItem).filter(Boolean)
        : [],
      methodologicalDisclaimer:
        raw?.methodologicalDisclaimer ?? raw?.methodological_disclaimer ?? '',
      generatedAt: raw?.generatedAt ?? raw?.generated_at ?? null
    };
  },

  /**
   * Academic Director fetches system-wide & cross-campus aggregated outcome metrics.
   */
  async getSystemOutcomeReport({ cohortYear = null, campusId = null } = {}) {
    const params = new URLSearchParams();
    if (cohortYear && cohortYear !== 'ALL') params.set('cohortYear', String(cohortYear).trim());
    if (campusId && campusId !== 'ALL') params.set('campusId', String(campusId).trim());
    const qs = params.toString();

    const raw = await callOutcomeEndpoint('GET', `system-report${qs ? `?${qs}` : ''}`);
    return {
      cohortYear: raw?.cohortYear ?? raw?.cohort_year ?? cohortYear,
      systemOverview: normalizeCohortSummary(raw?.systemOverview ?? raw?.system_overview ?? {}),
      byCampus: Array.isArray(raw?.byCampus ?? raw?.by_campus)
        ? (raw.byCampus ?? raw.by_campus).map(normalizeCohortSummary)
        : [],
      byCourse: Array.isArray(raw?.byCourse ?? raw?.by_course)
        ? (raw.byCourse ?? raw.by_course).map(normalizeCohortSummary)
        : [],
      studentResults: Array.isArray(raw?.studentResults ?? raw?.student_results)
        ? (raw.studentResults ?? raw.student_results).map(normalizeOutcomeItem).filter(Boolean)
        : [],
      methodologicalDisclaimer:
        raw?.methodologicalDisclaimer ?? raw?.methodological_disclaimer ?? '',
      generatedAt: raw?.generatedAt ?? raw?.generated_at ?? null
    };
  },

  /**
   * Academic Manager / Director verifies or un-verifies a student's attached score report.
   */
  async verifyRealExamResult(examResultId, isVerified = true) {
    const raw = await callOutcomeEndpoint(
      'PATCH',
      `real-exams/${encodeURIComponent(String(examResultId).trim())}/verify`,
      { isVerified: Boolean(isVerified) }
    );
    return normalizeOutcomeItem(raw);
  }
};

export default outcomeService;
