import apiClient, { tokenStorage } from './apiClient.js';
import { hasValidForecastScores } from '../utils/prescriptionEligibility.js';
import { readForecastRange } from '../utils/forecastRange.js';

const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// =========================================================================
// Core Flow 4 & 5 Helpers: DTO Sanitizers, Deterministic UUID & Normalizers
// =========================================================================

const ensureGuid = (id, fallback = '00000000-0000-0000-0000-000000000001') => {
  if (typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return id;
  }
  return fallback;
};

const deterministicUuidFromText = (rawText) => {
  const str = String(rawText || 'veval_default');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;

  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (c * 31), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (c * 131), 0x27d4eb2f) >>> 0;
  }

  const hex1 = h1.toString(16).padStart(8, '0');
  const hex2 = h2.toString(16).padStart(8, '0');
  const hex3 = h3.toString(16).padStart(8, '0');
  const hex4 = h4.toString(16).padStart(8, '0');

  return `${hex1}-${hex2.slice(0, 4)}-4${hex2.slice(5, 8)}-8${hex3.slice(1, 4)}-${hex3.slice(4, 8)}${hex4}`;
};

const cleanOptionKey = (opt, fallback = 'A') => {
  if (!opt) return fallback;
  const match = String(opt).trim().match(/^([A-D])/i);
  return match ? match[1].toUpperCase() : fallback;
};

const normalizeOptions = (opts) => {
  if (!opts) return null;
  if (Array.isArray(opts)) {
    const dict = {};
    opts.forEach((opt, idx) => {
      const key = String.fromCharCode(65 + idx);
      dict[key] = String(opt);
    });
    return dict;
  }
  if (typeof opts === 'object') return opts;
  return null;
};

const normalizeCanonicalDomain = (domainId, domainName) => {
  const raw = `${domainId || ''} ${domainName || ''}`.toLowerCase();
  if (raw.includes('dom_lang') || raw.includes('ngôn ngữ') || raw.includes('tiếng việt') || raw.includes('english') || raw.includes('văn')) {
    return 'DOM_LANG';
  }
  if (raw.includes('dom_nat') || raw.includes('tự nhiên') || raw.includes('lý') || raw.includes('hóa') || raw.includes('sinh')) {
    return 'DOM_NAT_SCI';
  }
  if (raw.includes('dom_soc') || raw.includes('xã hội') || raw.includes('sử') || raw.includes('địa')) {
    return 'DOM_SOC_SCI';
  }
  return 'DOM_MATH';
};

const CANONICAL_DOMAIN_META = [
  { domainCode: 'DOM_LANG', domainName: 'Sử dụng Ngôn ngữ (Việt - Anh)' },
  { domainCode: 'DOM_MATH', domainName: 'Toán học, Tư duy Logic & Phân tích số liệu' },
  { domainCode: 'DOM_NAT_SCI', domainName: 'Giải quyết vấn đề - Khoa học Tự nhiên' },
  { domainCode: 'DOM_SOC_SCI', domainName: 'Giải quyết vấn đề - Khoa học Xã hội' }
];

const toLocalDayKey = (dateInput) => {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const scaleLocalSubmissionScore = (sub) => {
  if (typeof sub?.score === 'number' && sub.score > (sub?.pacing?.totalQuestions || 30)) {
    return Math.min(1200, Math.max(0, Math.round(sub.score)));
  }
  const totalCorrect =
    sub?.pacing?.totalCorrect ?? (sub?.reviewedQuestions || []).filter((q) => q.isCorrect).length;
  const totalQuestions = Math.max(
    1,
    sub?.pacing?.totalQuestions || (sub?.reviewedQuestions || []).length || 30
  );
  return Math.min(1200, Math.max(0, Math.round((totalCorrect / totalQuestions) * 1200)));
};

const HISTORY_STORAGE_KEY = 'veval_submission_history_v1';

// Short-TTL + in-flight deduplication cache to stop duplicate Dashboard/Roadmap bursts
const PRACTICE_READ_CACHE_TTL_MS = 30 * 1000;
const roadmapReadCache = new Map(); // studentId -> { data, expiresAt, promise }
const dashboardReadCache = new Map(); // studentId -> { data, expiresAt, promise }

const invalidatePracticeReadCaches = (studentId = null) => {
  if (studentId) {
    const sid = String(studentId);
    roadmapReadCache.delete(sid);
    for (const key of Array.from(roadmapReadCache.keys())) {
      if (key.startsWith(`dag::${sid}::`) || key.startsWith('dag::self::')) {
        roadmapReadCache.delete(key);
      }
    }
    dashboardReadCache.delete(sid);
  } else {
    roadmapReadCache.clear();
    dashboardReadCache.clear();
  }
};

// =========================================================================
// Core Flow 5 Standard Seed Identifiers & Fallback Builders (Offline-Resilient)
// =========================================================================

export const FLOW5_DEFAULTS = {
  STUDENT_ID: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  PARENT_ID: 'b0000000-0000-0000-0000-000000000001',
  CLASS_ID: '11111111-2222-3333-4444-555555555555',
  SECONDARY_CLASS_ID: 'c0000000-0000-0000-0000-000000000001',
  CAMPUS_ID: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
};

export const FLOW6_DEFAULTS = {
  STUDENT_ID: FLOW5_DEFAULTS.STUDENT_ID,
  MENTOR_ID: 'd0000000-0000-0000-0000-000000000001',
  CLASS_ID: FLOW5_DEFAULTS.CLASS_ID,
  ALERT_RED_ID: 'f6000000-0000-4000-8000-000000000001',
  ALERT_YELLOW_ID: 'f6000000-0000-4000-8000-000000000002',
  ALERT_UNREALISTIC_ID: 'f6000000-0000-4000-8000-000000000003',
  ALERT_GREEN_ID: 'f6000000-0000-4000-8000-000000000004',
  MISTAKE_1_ID: 'f6100000-0000-4000-8000-000000000001',
  MISTAKE_2_ID: 'f6100000-0000-4000-8000-000000000002',
  MISTAKE_3_ID: 'f6100000-0000-4000-8000-000000000003'
};

const emitFlow6Updated = (detail = {}) => {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('veval:flow6-updated', { detail }));
  }
};

const normalizePrescriptionItem = (item, idx = 0) => {
  const patternId = item?.patternId || item?.pattern_id || `PAT_CORE6_0${idx + 1}`;
  const patternName = item?.patternName || item?.pattern_name || 'Dạng bài trọng tâm bù điểm V-ACT';
  const skillId = ensureGuid(item?.skillId || item?.skill_id, '88888888-9999-aaaa-bbbb-cccccccccccc');
  const deltaScore = Number(item?.deltaScore ?? item?.delta_score ?? 25);
  const studyHoursNeeded = Number(item?.studyHoursNeeded ?? item?.study_hours_needed ?? 2.5);
  const roiScore = Number(
    item?.roiScore ?? item?.roi_score ?? Number((deltaScore / Math.max(0.5, studyHoursNeeded)).toFixed(2))
  );
  const priorityRank = Number(item?.priorityRank ?? item?.priority_rank ?? idx + 1);
  const isRemedied = Boolean(item?.isRemedied ?? item?.is_remedied ?? false);
  const roadmapNodeId = item?.roadmapNodeId || item?.roadmap_node_id || null;
  const prescriptionStatus = String(
    item?.prescriptionStatus || item?.prescription_status || (isRemedied ? 'RESOLVED' : 'RECOMMENDED')
  ).toUpperCase();
  const isInRoadmap = Boolean(item?.isInRoadmap ?? item?.is_in_roadmap ?? Boolean(roadmapNodeId));
  const isReopened = Boolean(item?.isReopened ?? item?.is_reopened ?? false);

  return {
    patternId,
    patternName,
    skillId,
    deltaScore,
    studyHoursNeeded,
    roiScore,
    priorityRank,
    isRemedied,
    roadmapNodeId,
    prescriptionStatus,
    isInRoadmap,
    isReopened,
    pattern_id: patternId,
    pattern_name: patternName,
    skill_id: skillId,
    delta_score: deltaScore,
    study_hours_needed: studyHoursNeeded,
    roi_score: roiScore,
    priority_rank: priorityRank,
    is_remedied: isRemedied,
    roadmap_node_id: roadmapNodeId,
    prescription_status: prescriptionStatus,
    is_in_roadmap: isInRoadmap,
    is_reopened: isReopened
  };
};

const normalizeForecastResponse = (raw, fallbackStudentId) => {
  const studentId = ensureGuid(raw?.studentId, fallbackStudentId);
  const rawPred = raw?.forecast?.predictedScore ?? raw?.predictedScore;
  const rawTarget = raw?.balanceSheet?.targetScore ?? raw?.targetScore;
  const predictedScore = rawPred !== undefined && rawPred !== null && Number.isFinite(Number(rawPred)) ? Number(rawPred) : null;
  const sem = raw?.forecast?.sem ?? raw?.semScore ?? null;
  const scoreRange = readForecastRange(raw);
  const targetScore = rawTarget !== undefined && rawTarget !== null && Number.isFinite(Number(rawTarget)) ? Number(rawTarget) : null;
  const rawDeficit = raw?.balanceSheet?.deficitScore ?? raw?.deficitScore;
  const deficitScore =
    rawDeficit !== undefined && rawDeficit !== null && Number.isFinite(Number(rawDeficit))
      ? Number(rawDeficit)
      : (predictedScore !== null && targetScore !== null ? Math.max(0, targetScore - predictedScore) : 0);
  const status =
    raw?.balanceSheet?.status ||
    raw?.status ||
    (deficitScore <= 0 ? 'ON_TRACK' : deficitScore <= 80 ? 'AT_RISK' : 'CRITICAL');

  const prescriptions = Array.isArray(raw?.prescriptions)
    ? raw.prescriptions.map((p, i) => normalizePrescriptionItem(p, i))
    : [];

  return {
    studentId,
    _hasValidScores: hasValidForecastScores(raw),
    forecast: {
      predictedScore,
      scoreRange,
      sem,
      confidenceRate: Number(raw?.forecast?.confidenceRate ?? raw?.confidenceRate ?? 0.95),
      timeBudgetHours: raw?.forecast?.timeBudgetHours ?? raw?.timeBudgetHours ?? null,
      totalRecommendedHours: raw?.forecast?.totalRecommendedHours ?? raw?.totalRecommendedHours ?? null,
      lastUpdated: raw?.forecast?.lastUpdated || raw?.createdAt || new Date().toISOString(),
      calculationSource: raw?.forecast?.calculationSource || raw?.calculationSource || 'MOCK_EXAM'
    },
    balanceSheet: {
      targetScore,
      deficitScore,
      status
    },
    prescriptions
  };
};

let isBackgroundSyncRunning = false;

/**
 * Practice & Adaptive Learning Roadmap Service
 * Routed through V-Eval API Gateway (:5212) -> Practice Service (:5261)
 */
const buildEmptyStudentDashboard = (studentId) => {
  const currentUser = tokenStorage.getUser();
  const studentName =
    currentUser?.fullName ||
    currentUser?.name ||
    currentUser?.email?.split('@')[0] ||
    'Học viên V-Eval';
  const targetScore = Number(currentUser?.targetScore || 900);

  return {
    studentId,
    studentName,
    currentEstimatedScore: 0,
    targetScore,
    confidenceInterval: 'Chưa có dữ liệu',
    radarCompetency: [
      { domainCode: 'DOM_LANG', domainName: 'Sử dụng Ngôn ngữ (Việt - Anh)', currentPercentage: 0, targetPercentage: 80 },
      { domainCode: 'DOM_MATH', domainName: 'Toán học, Tư duy Logic & Phân tích số liệu', currentPercentage: 0, targetPercentage: 85 },
      { domainCode: 'DOM_NAT_SCI', domainName: 'Giải quyết vấn đề - Khoa học Tự nhiên', currentPercentage: 0, targetPercentage: 80 },
      { domainCode: 'DOM_SOC_SCI', domainName: 'Giải quyết vấn đề - Khoa học Xã hội', currentPercentage: 0, targetPercentage: 78 }
    ],
    roadmapProgress: {
      totalMilestones: 0,
      completedMilestones: 0,
      progressPercentage: 0,
      currentMilestoneTitle: 'Hoàn thành bài kiểm tra đầu vào 30 câu để mở khóa lộ trình cá nhân P-L-A-R'
    },
    streakAnalytics: {
      currentStreak: 0,
      longestStreak: 0,
      isFreezeAvailable: false,
      isTodayCompleted: false,
      weeklyActivityDays: [false, false, false, false, false, false, false]
    },
    recentMockExams: [],
    needsOnboarding: true,
    _source: 'empty_backend'
  };
};

export const practiceService = {
  async getDiagnosticHistory(studentId) {
    if (!studentId) throw new Error('Student ID is required.');
    return (await apiClient.get('/api/practice/diagnostic-submissions/student/' + encodeURIComponent(studentId))).data;
  },
  async getDiagnosticResult(submissionId) {
    return (await apiClient.get('/api/practice/diagnostic-submissions/' + encodeURIComponent(submissionId))).data;
  },
  // =========================================================================
  // Core Flow 1: Khảo Thí & Chẩn Đoán Ban Đầu (IRT 2PL) & Lịch Sử Làm Bài
  // =========================================================================

  /**
   * Nộp bài thi chẩn đoán để Practice Service chấm bằng đáp án máy chủ, lưu bài nộp
   * và trả kết quả điểm, kỹ năng yếu, IRT/BKT, phân lớp cùng chi tiết từng câu.
   * @param {Object} submission - { examId, studentId, startedAt, answers: [{ questionId, selectedOption, timeSpentSeconds }] }
   */
  async submitDiagnosticTest(submission) {
    return (await apiClient.post('/api/practice/diagnostic-submissions', submission)).data;
  },

  async getStudentDiagnosticHistory(studentId) {
    const user = tokenStorage.getUser();
    const resolvedId = studentId || user?.id || user?.userId;
    if (!resolvedId) return [];
    try {
      return (await apiClient.get(`/api/practice/diagnostic-submissions/student/${resolvedId}`)).data;
    } catch (err) {
      console.warn('[PracticeService] getStudentDiagnosticHistory error:', err?.message);
      return [];
    }
  },

  async getDiagnosticSubmissionById(submissionId) {
    return (await apiClient.get(`/api/practice/diagnostic-submissions/${submissionId}`)).data;
  },

  saveSubmissionToHistory(record) {
    try {
      const currentUser = tokenStorage.getUser();
      const existing = this.getSubmissionHistory();
      const entry = {
        id: record.id || record.submissionId || `sub_${Date.now()}`,
        studentId: record.studentId || currentUser?.id || currentUser?.userId || null,
        examId: record.examId || null,
        targetScore: Number(record.targetScore || 900),
        title: record.title || 'Bài Khảo Sát Đánh Giá Năng Lực Đầu Vào (30 Câu)',
        examType: record.examType || 'DIAGNOSTIC',
        engineUsed: record.engineUsed || 'content_service',
        completedAt: record.completedAt || new Date().toISOString(),
        theta_0: record.theta_0 ?? 0,
        placement_class: record.placement_class || 'ACCELERATION',
        domain_scores: record.domain_scores || [],
        radar_chart: record.radar_chart || record.radarChart || [],
        skill_priors: record.skill_priors || record.skillPriors || [],
        weakSkills: record.weakSkills || [],
        skillBreakdowns: record.skillBreakdowns || [],
        ai_commentary: record.ai_commentary || '',
        totalScore: record.totalScore ?? null,
        totalCorrect: record.totalCorrect ?? null,
        totalQuestions: record.totalQuestions ?? null,
        totalTimeSpentSeconds: record.totalTimeSpentSeconds ?? null,
        status: record.status || null,
        isUnderReview: Boolean(record.isUnderReview),
        tabDepartureCount: record.tabDepartureCount ?? null,
        integrityStatus: record.integrityStatus || null,
        mentorVerdict: record.mentorVerdict || null,
        mentorNotes: record.mentorNotes || null,
        reviewedQuestions: record.reviewedQuestions || [],
        backendSynced: Boolean(record.backendSynced),
        backendSubmissionId: record.backendSubmissionId || null,
        pacing: record.pacing || {
          totalCorrect: (record.reviewedQuestions || []).filter((q) => q.isCorrect).length,
          totalQuestions: (record.reviewedQuestions || []).length || 1,
          totalTimeSpent: 0,
          avgTimePerQ: 0,
          fastCount: 0,
          normalCount: 0,
          slowCount: 0,
          flaggedCount: 0
        }
      };

      const filtered = existing.filter((item) => item.id !== entry.id);
      const updated = [entry, ...filtered].slice(0, 30);
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));

      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('veval:submission-updated', { detail: entry }));
      }
      return entry;
    } catch (e) {
      console.warn('Could not save submission to history:', e);
      return record;
    }
  },

  markSubmissionSynced(localId, backendSubmissionId = null) {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const updated = parsed.map((item) =>
        item.id === localId
          ? { ...item, backendSynced: true, backendSubmissionId: backendSubmissionId || item.backendSubmissionId }
          : item
      );
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  },

  async syncSubmissionToBackend(entry, explicitStudentId = null) {
    if (!entry || entry.id === 'sub_seed_vact_01' || entry.backendSynced) {
      return null;
    }
    const questions = Array.isArray(entry.reviewedQuestions) ? entry.reviewedQuestions : [];
    if (questions.length === 0) {
      return null;
    }

    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      explicitStudentId || entry.studentId || currentUser?.id || currentUser?.userId,
      FLOW5_DEFAULTS.STUDENT_ID
    );
    const resolvedExamId = ensureGuid(
      entry.examId,
      deterministicUuidFromText(`exam:${entry.engineUsed || 'diag'}:${entry.title || entry.id}`)
    );

    const completedAtDate = entry.completedAt ? new Date(entry.completedAt) : new Date();
    const totalTimeSecs = Math.max(
      questions.length,
      Number(entry.pacing?.totalTimeSpent || questions.reduce((acc, q) => acc + (Number(q.timeSpent) || 25), 0))
    );
    const startedAtIso = new Date(completedAtDate.getTime() - totalTimeSecs * 1000).toISOString();

    const payload = {
      studentId: resolvedStudentId,
      examId: resolvedExamId,
      examTitle: entry.title || 'Bài Khảo Sát Đánh Giá Năng Lực Đầu Vào (30 Câu)',
      targetScore: Number(entry.targetScore || 900),
      startedAt: startedAtIso,
      completedAt: completedAtDate.toISOString(),
      answers: questions.map((q, idx) => ({
        questionId: ensureGuid(q.id, deterministicUuidFromText(`q:${entry.id}:${idx + 1}`)),
        selectedOption: q.studentChoice ? cleanOptionKey(q.studentChoice, '') : null,
        correctOption: cleanOptionKey(q.correctChoice || q.correct || 'A', 'A'),
        skillId: String(q.skill_id || q.skillId || `sk_${q.domain_id || 'math'}`),
        skillName: String(q.skill_name || q.skillName || 'Kỹ năng ĐGNL'),
        domainId: String(q.domain_id || q.domainId || 'dom_math'),
        domainName: String(q.domain_name || q.domainName || ''),
        difficultyLevel: Math.max(1, Math.min(6, Number(q.bloom || q.difficultyLevel || 2))),
        timeSpentSeconds: Math.max(1, Number(q.timeSpent || 25))
      }))
    };

    try {
      const res = await this.submitDiagnosticTest(payload);
      const backendSubId = res?.submissionId || res?.data?.submissionId || null;
      this.markSubmissionSynced(entry.id, backendSubId);
      return res;
    } catch (err) {
      console.info('[Flow 1->5 Sync] Deferred backend persistence:', err?.message);
      return null;
    }
  },

  async syncUnsyncedSubmissions(studentId) {
    if (isBackgroundSyncRunning) return;
    const realSubs = this.getRealUserSubmissions(studentId);
    const unsynced = realSubs.filter(
      (item) => !item.backendSynced && (item.examType === 'DIAGNOSTIC' || !item.examType)
    );
    if (unsynced.length === 0) return;

    isBackgroundSyncRunning = true;
    try {
      // Sync chronological oldest -> newest so latest submission becomes current profile state
      for (const sub of [...unsynced].reverse()) {
        await this.syncSubmissionToBackend(sub, studentId);
      }
    } finally {
      isBackgroundSyncRunning = false;
    }
  },

  getRealUserSubmissions(studentId = null) {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    const lastRaw = localStorage.getItem('veval_last_diagnostic_result');
    if (!raw && !lastRaw) {
      return [];
    }

    const all = this.getSubmissionHistory();
    const activeUserId = studentId || tokenStorage.getUser()?.id || tokenStorage.getUser()?.userId || null;

    let hasAdopted = false;
    const filtered = all
      .filter((item) => {
        if (!item || item.id === 'sub_seed_vact_01') return false;
        if (item.status === 'EXPIRED' && !item.score && !item.totalCorrect && !(item.reviewedQuestions || []).length) return false;
        if (activeUserId && item.studentId && item.studentId !== activeUserId) {
          // Adopt submissions saved under default / guest student id
          if (
            item.studentId === FLOW5_DEFAULTS.STUDENT_ID ||
            item.studentId === '3fa85f64-5717-4562-b3fc-2c963f66afa6' ||
            !item.studentId
          ) {
            item.studentId = activeUserId;
            hasAdopted = true;
            return true;
          }
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime());

    if (hasAdopted) {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(all));
      } catch {
        // ignore storage errors
      }
    }

    return filtered;
  },

  getSubmissionHistory(targetStudentId = null) {
    try {
      const user = tokenStorage.getUser();
      const owner = targetStudentId || user?.userId || user?.id;
      if (!owner) return [];
      const parsed = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter((item) => !item.studentId || item.studentId === owner) : [];
    } catch { return []; }
  },

  deleteSubmissionFromHistory(submissionId, targetStudentId = null) {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : [];
      const updated = Array.isArray(all) ? all.filter((item) => item.id !== submissionId) : [];
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('veval:submission-updated', { detail: { deletedId: submissionId } }));
      }
      return this.getSubmissionHistory(targetStudentId);
    } catch (e) {
      console.warn('Could not delete submission from history:', e);
      return [];
    }
  },

  hydrateStudentDashboardWithLocalHistory(baseDashboard, resolvedStudentId) {
    const currentUser = tokenStorage.getUser();
    const realSubs = this.getRealUserSubmissions(resolvedStudentId);

    const resolvedName =
      currentUser?.fullName ||
      (baseDashboard?.fullName && baseDashboard.fullName !== 'Học sinh V-Eval'
        ? baseDashboard.fullName
        : 'Học sinh V-Eval');

    if (realSubs.length === 0) {
      if (!baseDashboard) return null;
      if (baseDashboard.needsOnboarding) {
        return {
          ...baseDashboard,
          fullName: resolvedName,
          currentEstimatedScore: 0,
          confidenceInterval: 'Chưa có dữ liệu',
          streakAnalytics: {
            currentStreak: 0,
            longestStreak: 0,
            hasStreakFreeze: true,
            isTodayCompleted: false,
            weeklyActivityDays: [false, false, false, false, false, false, false]
          },
          recentMockExams: []
        };
      }
      return {
        ...baseDashboard,
        fullName: resolvedName
      };
    }

    const validSubs = realSubs.filter((s) => s.status !== 'EXPIRED' && (scaleLocalSubmissionScore(s) > 0 || (s.reviewedQuestions || []).length > 0));
    const latest = validSubs.length > 0 ? validSubs[0] : (realSubs[0] || null);
    const targetScore = Number(latest.targetScore || baseDashboard?.targetScore || 900);
    const targetPct = Math.min(95, Math.max(60, Math.round((targetScore / 1200) * 1000) / 10));

    const latestTotalQ = Math.max(
      1,
      latest.pacing?.totalQuestions || (latest.reviewedQuestions || []).length || 30
    );
    const localEstimatedScore = scaleLocalSubmissionScore(latest);
    const semMargin = latestTotalQ >= 100 ? 25 : 45;
    const localConfidenceInterval = `${Math.max(0, localEstimatedScore - semMargin)} - ${Math.min(
      1200,
      localEstimatedScore + semMargin
    )}`;

    // Aggregate 4 canonical V-ACT domains from the latest submission (falling back across history if a domain had 0 questions)
    const buildDomainBucketMap = (subList) => {
      const buckets = {
        DOM_LANG: { correct: 0, total: 0 },
        DOM_MATH: { correct: 0, total: 0 },
        DOM_NAT_SCI: { correct: 0, total: 0 },
        DOM_SOC_SCI: { correct: 0, total: 0 }
      };

      subList.forEach((sub) => {
        if (Array.isArray(sub.reviewedQuestions) && sub.reviewedQuestions.length > 0) {
          sub.reviewedQuestions.forEach((q) => {
            const code = normalizeCanonicalDomain(q.domain_id || q.domainId, q.domain_name || q.domainName);
            buckets[code].total += 1;
            if (q.isCorrect) buckets[code].correct += 1;
          });
        } else if (Array.isArray(sub.domain_scores) && sub.domain_scores.length > 0) {
          sub.domain_scores.forEach((ds) => {
            const code = normalizeCanonicalDomain(ds.domain_id, ds.domain_name);
            const t = Number(ds.total_questions || 0);
            const c = Number(ds.correct_count || 0);
            if (t > 0) {
              buckets[code].total += t;
              buckets[code].correct += c;
            }
          });
        }
      });

      return buckets;
    };

    const latestBuckets = buildDomainBucketMap([latest]);
    const historicalBuckets = buildDomainBucketMap(realSubs);
    const overallLatestPct =
      Math.round(
        (((latest.pacing?.totalCorrect ?? (latest.reviewedQuestions || []).filter((q) => q.isCorrect).length) /
          latestTotalQ) *
          100) *
          10
      ) / 10;

    const localRadarCompetency = CANONICAL_DOMAIN_META.map((meta) => {
      const bLatest = latestBuckets[meta.domainCode];
      const bHist = historicalBuckets[meta.domainCode];
      const studentScore =
        bLatest.total > 0
          ? Math.round((bLatest.correct / bLatest.total) * 1000) / 10
          : bHist.total > 0
            ? Math.round((bHist.correct / bHist.total) * 1000) / 10
            : overallLatestPct;

      const domTarget =
        meta.domainCode === 'DOM_MATH'
          ? Math.min(95, targetPct + 5)
          : meta.domainCode === 'DOM_SOC_SCI'
            ? Math.max(60, targetPct - 2)
            : targetPct;

      return {
        domainCode: meta.domainCode,
        domainName: meta.domainName,
        studentScore,
        targetScore: domTarget
      };
    });

    // Compute real 7-day activity & streak from completed submission dates (+ valid backend dates if not onboarding)
    const activeDayKeys = new Set();
    realSubs.forEach((s) => {
      const key = toLocalDayKey(s.completedAt);
      if (key) activeDayKeys.add(key);
    });

    const now = new Date();
    const backendValid = baseDashboard && !baseDashboard.needsOnboarding;
    if (backendValid && Array.isArray(baseDashboard.streakAnalytics?.weeklyActivityDays)) {
      const beDays = baseDashboard.streakAnalytics.weeklyActivityDays;
      for (let idx = 0; idx < Math.min(7, beDays.length); idx++) {
        if (beDays[idx]) {
          const d = new Date(now);
          d.setDate(now.getDate() - (6 - idx));
          const k = toLocalDayKey(d);
          if (k) activeDayKeys.add(k);
        }
      }
    }

    const weeklyActivityDays = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      weeklyActivityDays.push(activeDayKeys.has(toLocalDayKey(d)));
    }

    const todayKey = toLocalDayKey(now);
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(now.getDate() - 1);
    const yesterdayKey = toLocalDayKey(yesterdayDate);
    const isTodayCompleted = activeDayKeys.has(todayKey);

    let computedCurrentStreak = 0;
    if (isTodayCompleted || activeDayKeys.has(yesterdayKey)) {
      const cursor = new Date(isTodayCompleted ? now : yesterdayDate);
      while (activeDayKeys.has(toLocalDayKey(cursor))) {
        computedCurrentStreak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    const sortedActiveDates = [...activeDayKeys].sort();
    let computedLongestStreak = computedCurrentStreak;
    let running = 0;
    let prevTime = null;
    sortedActiveDates.forEach((k) => {
      const t = new Date(`${k}T00:00:00`).getTime();
      if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
        running += 1;
      } else {
        running = 1;
      }
      if (running > computedLongestStreak) computedLongestStreak = running;
      prevTime = t;
    });

    const backendStreak = backendValid ? Number(baseDashboard.streakAnalytics?.currentStreak || 0) : 0;
    const backendLongest = backendValid ? Number(baseDashboard.streakAnalytics?.longestStreak || 0) : 0;

    // Build real recent exams list combining local history + authentic backend submissions
    const localExamItems = realSubs.map((s) => {
      const totalCorrect =
        s.pacing?.totalCorrect ?? (s.reviewedQuestions || []).filter((q) => q.isCorrect).length;
      const totalQuestions = Math.max(
        1,
        s.pacing?.totalQuestions || (s.reviewedQuestions || []).length || 30
      );
      return {
        submissionId: s.backendSubmissionId || s.id,
        examTitle: s.title || `Bài Khảo Sát Chẩn Đoán ĐGNL (${totalQuestions} Câu)`,
        score: scaleLocalSubmissionScore(s),
        totalCorrect,
        totalQuestions,
        theta0: s.theta_0,
        completedAt: s.completedAt
      };
    });

    const backendExams = backendValid && Array.isArray(baseDashboard.recentMockExams)
      ? baseDashboard.recentMockExams.filter(
          (be) => be.examTitle !== 'Đề thi thử ĐGNL ĐHQG-HCM Đợt 1' || be.totalCorrect !== 88
        )
      : [];

    const seenExamKeys = new Set();
    const mergedRecentExams = [...localExamItems, ...backendExams]
      .filter((item) => {
        const dedupKey = `${item.submissionId}|${Math.floor(new Date(item.completedAt || 0).getTime() / 60000)}`;
        if (seenExamKeys.has(item.submissionId) || seenExamKeys.has(dedupKey)) return false;
        seenExamKeys.add(item.submissionId);
        seenExamKeys.add(dedupKey);
        return true;
      })
      .sort((a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime())
      .slice(0, 5);

    const newestBackendExamMs =
      backendExams.length > 0 ? new Date(backendExams[0].completedAt || 0).getTime() : 0;
    const newestLocalMs = new Date(latest.completedAt || 0).getTime();
    const preferLocalSnapshot = !backendValid || newestLocalMs >= newestBackendExamMs - 5000;

    const roadmapProgress =
      backendValid &&
      baseDashboard.roadmapProgress &&
      !(
        baseDashboard.roadmapProgress.totalMilestones === 8 &&
        baseDashboard.roadmapProgress.completedMilestones === 3 &&
        baseDashboard.roadmapProgress.currentMilestoneTitle?.includes('Chặng 4')
      )
        ? baseDashboard.roadmapProgress
        : {
            totalMilestones: 8,
            completedMilestones: Math.min(8, Math.max(1, realSubs.filter((s) => s.examType !== 'DIAGNOSTIC').length + 1)),
            progressPercentage: Math.round(
              (Math.min(8, Math.max(1, realSubs.filter((s) => s.examType !== 'DIAGNOSTIC').length + 1)) / 8) * 1000
            ) / 10,
            currentMilestoneTitle:
              latest.placement_class === 'FOUNDATION'
                ? 'Chặng 01 (Nền tảng): Củng cố miền năng lực trọng tâm sau khảo sát'
                : latest.placement_class === 'BREAKTHROUGH'
                  ? 'Chặng 01 (Bứt phá): Tối ưu vận dụng cao hướng đích 900+'
                  : 'Chặng 01 (Tăng tốc): Bù đắp lỗ hổng năng lực từ khảo sát chẩn đoán'
          };

    return {
      studentId: ensureGuid(resolvedStudentId, FLOW5_DEFAULTS.STUDENT_ID),
      fullName: resolvedName,
      currentEstimatedScore: localEstimatedScore > 0
        ? localEstimatedScore
        : (backendValid && baseDashboard.currentEstimatedScore > 0)
          ? baseDashboard.currentEstimatedScore
          : (baseDashboard?.currentEstimatedScore > 0 ? baseDashboard.currentEstimatedScore : 0),
      targetScore,
      confidenceInterval: preferLocalSnapshot && localEstimatedScore > 0
        ? localConfidenceInterval
        : (baseDashboard?.confidenceInterval && baseDashboard.confidenceInterval !== 'Chưa có dữ liệu' && baseDashboard.confidenceInterval !== '0 - 25'
          ? baseDashboard.confidenceInterval
          : (localEstimatedScore > 0 ? localConfidenceInterval : 'Chưa có dữ liệu')),
      theta0: latest.theta_0 ?? baseDashboard?.theta0 ?? 0,
      placementClass: latest.placement_class || baseDashboard?.placementClass || 'ACCELERATION',
      radarCompetency: preferLocalSnapshot
        ? localRadarCompetency
        : baseDashboard.radarCompetency || localRadarCompetency,
      roadmapProgress,
      streakAnalytics: {
        currentStreak: Math.max(computedCurrentStreak, backendStreak),
        longestStreak: Math.max(computedLongestStreak, backendLongest),
        hasStreakFreeze: baseDashboard?.streakAnalytics?.hasStreakFreeze ?? true,
        isTodayCompleted: isTodayCompleted || Boolean(backendValid && baseDashboard?.streakAnalytics?.isTodayCompleted),
        weeklyActivityDays
      },
      recentMockExams: mergedRecentExams,
      needsOnboarding: false,
      _source: baseDashboard ? baseDashboard._source || 'backend' : 'local_history'
    };
  },

  // =========================================================================
  // Core Flow 2: Quy Hoạch Lộ Trình & Máy Trạng Thái FSM (APIs 1 - 7)
  // =========================================================================

  invalidateStudentCaches(studentId = null) {
    invalidatePracticeReadCaches(studentId);
  },

  async generateRoadmap(data) {
    const res = (await apiClient.post('/api/practice/roadmaps/generate', data)).data;
    invalidatePracticeReadCaches(data?.studentId);
    return res;
  },

  async getMyRoadmap(studentId = null, options = {}) {
    const resolvedStudentId =
      studentId ||
      tokenStorage.getUser()?.id ||
      tokenStorage.getUser()?.userId ||
      FLOW5_DEFAULTS.STUDENT_ID;
    const cacheKey = String(resolvedStudentId || 'default');
    const forceRefresh = Boolean(options?.forceRefresh);
    const now = Date.now();
    const entry = roadmapReadCache.get(cacheKey);

    if (!forceRefresh && entry) {
      if (entry.data !== undefined && entry.expiresAt > now) {
        return entry.data;
      }
      if (entry.promise) {
        return entry.promise;
      }
    }

    const query = resolvedStudentId ? `?studentId=${resolvedStudentId}` : '';
    const headers = resolvedStudentId ? { 'X-User-Id': resolvedStudentId } : {};
    const promise = apiClient
      .get(`/api/practice/roadmaps/my-roadmap${query}`, { headers })
      .then((res) => {
        roadmapReadCache.set(cacheKey, {
          data: res.data,
          expiresAt: Date.now() + PRACTICE_READ_CACHE_TTL_MS,
          promise: null
        });
        return res.data;
      })
      .catch((err) => {
        roadmapReadCache.delete(cacheKey);
        throw err;
      });

    roadmapReadCache.set(cacheKey, { data: undefined, expiresAt: 0, promise });
    return promise;
  },

  async getMyRoadmapDag({ studentId = null, domain = null, chapterKey = null, mode = 'curriculum', forceRefresh = false } = {}) {
    const resolvedStudentId =
      studentId ||
      tokenStorage.getUser()?.userId ||
      tokenStorage.getUser()?.id ||
      tokenStorage.getUser()?.studentId;
    const cacheKey = `dag::${resolvedStudentId || 'self'}::${mode || 'curriculum'}::${domain || 'auto'}::${chapterKey || 'overview'}`;
    const now = Date.now();
    const entry = roadmapReadCache.get(cacheKey);
    if (!forceRefresh && entry) {
      if (entry.data !== undefined && entry.expiresAt > now) {
        return entry.data;
      }
      if (entry.promise) {
        return entry.promise;
      }
    }

    const params = new URLSearchParams();
    if (resolvedStudentId) params.set('studentId', resolvedStudentId);
    if (domain) params.set('domain', domain);
    if (chapterKey) params.set('chapterKey', chapterKey);
    if (mode) params.set('mode', mode);

    const headers = resolvedStudentId ? { 'X-User-Id': resolvedStudentId } : {};
    const qs = params.toString();
    const promise = apiClient
      .get(`/api/practice/roadmaps/my-roadmap/dag${qs ? `?${qs}` : ''}`, { headers })
      .then((res) => {
        roadmapReadCache.set(cacheKey, {
          data: res.data,
          expiresAt: Date.now() + 60_000, // Cache 60s on FE for instant 0ms switching between domains/chapters
          promise: null
        });
        return res.data;
      })
      .catch((err) => {
        roadmapReadCache.delete(cacheKey);
        throw err;
      });

    roadmapReadCache.set(cacheKey, { data: undefined, expiresAt: 0, promise });
    return promise;
  },

  async getRoadmapNodeDetail(nodeId, studentId = null) {
    const resolvedStudentId =
      studentId ||
      tokenStorage.getUser()?.userId ||
      tokenStorage.getUser()?.id ||
      tokenStorage.getUser()?.studentId;
    const headers = resolvedStudentId ? { 'X-User-Id': resolvedStudentId } : {};
    return (await apiClient.get(`/api/practice/roadmaps/nodes/${nodeId}`, { headers })).data;
  },

  async getRoadmapReviewQueue(status = 'ALL', { campusId = null, teacherId = null } = {}) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (campusId && campusId !== 'ALL') params.set('campusId', campusId);
    if (teacherId) params.set('teacherId', teacherId);
    const qs = params.toString();
    return (await apiClient.get(`/api/practice/roadmaps/review-queue${qs ? `?${qs}` : ''}`)).data;
  },

  async getRoadmapById(roadmapId) {
    return (await apiClient.get(`/api/practice/roadmaps/${encodeURIComponent(roadmapId)}`)).data;
  },

  async submitTeacherRoadmapReview(roadmapId, payload) {
    const res = (await apiClient.put(`/api/practice/roadmaps/${encodeURIComponent(roadmapId)}/teacher-review`, payload)).data;
    invalidatePracticeReadCaches();
    return res;
  },

  async submitDirectorRoadmapDecision(roadmapId, payload) {
    const res = (await apiClient.post(`/api/practice/roadmaps/${encodeURIComponent(roadmapId)}/director-decision`, payload)).data;
    invalidatePracticeReadCaches();
    return res;
  },

  async approveRoadmap(roadmapId, payload) {
    try {
      const res = (await apiClient.put(`/api/v1/roadmaps/${encodeURIComponent(roadmapId)}/approve`, payload)).data;
      invalidatePracticeReadCaches();
      return res;
    } catch (err) {
      if (err?.status === 404) {
        const res = (await apiClient.put(`/api/practice/roadmaps/${encodeURIComponent(roadmapId)}/approve`, payload)).data;
        invalidatePracticeReadCaches();
        return res;
      }
      throw err;
    }
  },

  // =========================================================================
  // Core Flow 3: Chu Trình Tự Học Thích Ứng P-L-A-R (StagesController - Đủ 8 APIs)
  // =========================================================================

  async startRoadmapStage(nodeId, studentId) {
    return (await apiClient.post(`/api/practice/stages/${nodeId}/start`, { studentId })).data;
  },

  async submitRoadmapPreview(stageProgressId, answers) {
    return (await apiClient.post(`/api/practice/stages/${stageProgressId}/preview-submit`, { answers })).data;
  },

  async trackStageVideo(stageProgressId, { studentId, watchedSeconds, totalSeconds }) {
    return (
      await apiClient.post(`/api/practice/stages/${stageProgressId}/track-video`, {
        studentId,
        watchedSeconds: Math.max(1, Math.round(Number(watchedSeconds || 0))),
        totalSeconds: Math.max(1, Math.round(Number(totalSeconds || 100)))
      })
    ).data;
  },

  async trackVideoProgress(stageProgressId, watchSeconds, studentId = null, totalSeconds = 100) {
    const resolvedStudentId =
      studentId ||
      tokenStorage.getUser()?.userId ||
      tokenStorage.getUser()?.id;
    return this.trackStageVideo(stageProgressId, {
      studentId: resolvedStudentId,
      watchedSeconds: watchSeconds,
      totalSeconds
    });
  },

  async getNextStageQuestion(stageProgressId, { excludeQuestionIds = [], allowPracticeMore = false } = {}) {
    const params = new URLSearchParams();
    if (Array.isArray(excludeQuestionIds) && excludeQuestionIds.length > 0) {
      const cleaned = excludeQuestionIds.map((x) => String(x || '').trim()).filter(Boolean);
      if (cleaned.length > 0) {
        params.set('excludeQuestionIds', cleaned.join(','));
      }
    }
    if (allowPracticeMore) {
      params.set('allowPracticeMore', 'true');
    }
    const qs = params.toString();
    return (await apiClient.get(`/api/practice/stages/${stageProgressId}/next-question${qs ? `?${qs}` : ''}`)).data;
  },

  async submitStageAnswer(stageProgressId, { studentId, questionId, selectedOption, timeSpentSeconds = 15, patternId = 'STANDARD' }) {
    return (
      await apiClient.post(`/api/practice/stages/${stageProgressId}/submit-answer`, {
        studentId,
        questionId,
        selectedOption,
        timeSpentSeconds: Math.max(1, Math.round(Number(timeSpentSeconds || 15))),
        patternId
      })
    ).data;
  },

  async getStageRemedial(stageProgressId) {
    return (await apiClient.get(`/api/practice/stages/${stageProgressId}/remedial`)).data;
  },

  async submitStageRemedial(stageProgressId, { studentId, answers }) {
    return (
      await apiClient.post(`/api/practice/stages/${stageProgressId}/remedial-submit`, {
        studentId,
        answers
      })
    ).data;
  },

  async reflectCompleteStage(stageProgressId, { studentId, confidenceRating = 4, learnedSummary = '', mistakeNotes = '' }) {
    const res = (
      await apiClient.post(`/api/practice/stages/${stageProgressId}/reflect-complete`, {
        studentId,
        confidenceRating: Math.min(5, Math.max(1, Math.round(Number(confidenceRating || 4)))),
        learnedSummary,
        mistakeNotes
      })
    ).data;
    invalidatePracticeReadCaches(studentId);
    return res;
  },

  async completeSkillMastery(skillId, { studentId, masteryPlt = 0.85, confidenceRating = 4, learnedSummary = '', mistakeNotes = '' }) {
    const res = (
      await apiClient.post(`/api/practice/stages/skill/${encodeURIComponent(skillId)}/complete-mastery`, {
        studentId,
        masteryPlt: Math.min(0.99, Math.max(0.85, Number(masteryPlt || 0.85))),
        confidenceRating: Math.min(5, Math.max(1, Math.round(Number(confidenceRating || 4)))),
        learnedSummary,
        mistakeNotes
      })
    ).data;
    invalidatePracticeReadCaches(studentId);
    return res;
  },

  // =========================================================================
  // Core Flow 2: Quản Lý Phân Công Lớp Học & Nhóm Vi Mô (3 - 5 bạn)
  // =========================================================================

  async assignTeacher(classId, teacherId, { teacherCampusId = null, managerCampusId = null } = {}) {
    if (!classId || !GUID_REGEX.test(String(classId).trim())) {
      throw new Error('Mã lớp học không hợp lệ.');
    }
    if (!teacherId || !GUID_REGEX.test(String(teacherId).trim())) {
      throw new Error('Vui lòng chọn giáo viên phụ trách hợp lệ');
    }
    const res = await apiClient.put(`/api/practice/classes/${String(classId).trim()}/assign-teacher`, {
      teacherId: String(teacherId).trim(),
      teacherCampusId: teacherCampusId && GUID_REGEX.test(String(teacherCampusId).trim()) ? String(teacherCampusId).trim() : undefined,
      managerCampusId: managerCampusId && GUID_REGEX.test(String(managerCampusId).trim()) ? String(managerCampusId).trim() : undefined
    });
    return res.data?.value || res.data?.data || res.data;
  },

  async enrollOrTransferStudent(classId, { studentId, managerCampusId = null } = {}) {
    if (!classId || !GUID_REGEX.test(String(classId).trim())) {
      throw new Error('Mã lớp học không hợp lệ.');
    }
    if (!studentId || !GUID_REGEX.test(String(studentId).trim())) {
      throw new Error('Vui lòng nhập hoặc chọn mã học sinh (UUID) hợp lệ.');
    }
    const res = await apiClient.post(`/api/practice/classes/${String(classId).trim()}/enroll-student`, {
      studentId: String(studentId).trim(),
      managerCampusId: managerCampusId && GUID_REGEX.test(String(managerCampusId).trim()) ? String(managerCampusId).trim() : undefined
    });
    return res.data?.value || res.data?.data || res.data;
  },

  async autoClusterClasses(
    campusId,
    maxK = 12,
    {
      minCapacity = 5,
      maxCapacity = 20,
      dryRun = false,
      managerCampusId = null,
      foundationThreshold = 0.50,
      advancedThreshold = 0.75,
      includeEmptyClasses = true,
      preserveExistingEnrollments = true
    } = {}
  ) {
    if (!campusId || !GUID_REGEX.test(String(campusId).trim())) {
      throw new Error('Vui lòng chọn cơ sở hợp lệ để chạy xếp lớp.');
    }
    const parsedK = Number(maxK) || 12;
    const res = await apiClient.post('/api/practice/classes/auto-cluster', {
      campusId: String(campusId).trim(),
      maxK: parsedK,
      minCapacity: Number(minCapacity || 5),
      maxCapacity: Number(maxCapacity || 20),
      dryRun: Boolean(dryRun),
      managerCampusId: managerCampusId && GUID_REGEX.test(String(managerCampusId).trim()) ? String(managerCampusId).trim() : undefined,
      foundationThreshold: Number(foundationThreshold || 0.50),
      advancedThreshold: Number(advancedThreshold || 0.75),
      includeEmptyClasses: Boolean(includeEmptyClasses),
      preserveExistingEnrollments: Boolean(preserveExistingEnrollments)
    });
    return res.data?.value || res.data?.data || res.data;
  },

  async autoPartitionMicroGroups(classId, preferredGroupSize = 4, options = {}) {
    const resolvedClassId = ensureGuid(classId, FLOW5_DEFAULTS.CLASS_ID);
    const payload = {
      preferredGroupSize,
      ...(options.domainCode ? { domainCode: options.domainCode } : {}),
      ...(options.focusSkillId ? { focusSkillId: options.focusSkillId } : {}),
      ...(options.focusSkillName ? { focusSkillName: options.focusSkillName } : {}),
      ...(Array.isArray(options.targetStudentIds) && options.targetStudentIds.length > 0
        ? { targetStudentIds: options.targetStudentIds }
        : {})
    };
    return (
      await apiClient.post(`/api/practice/classes/${resolvedClassId}/micro-groups/auto-partition`, payload)
    ).data;
  },

  async getClassMicroGroups(classId) {
    const resolvedClassId = ensureGuid(classId, FLOW5_DEFAULTS.CLASS_ID);
    return (await apiClient.get(`/api/practice/classes/${resolvedClassId}/micro-groups`)).data;
  },

  async assignGroupWorksheet(classId, groupId, worksheetId, worksheetTitle, options = {}) {
    const resolvedClassId = ensureGuid(classId, FLOW5_DEFAULTS.CLASS_ID);
    const resolvedGroupId = ensureGuid(groupId, null);
    if (!resolvedGroupId) {
      throw new Error('Nhóm học tập chưa được lưu trên hệ thống. Vui lòng bấm "Tự Động Xếp Nhóm" trước khi giao phiếu.');
    }
    const resolvedWorksheetId = worksheetId ? ensureGuid(worksheetId, null) : null;
    return (
      await apiClient.post(`/api/practice/classes/${resolvedClassId}/micro-groups/${resolvedGroupId}/assign-worksheet`, {
        worksheetId: resolvedWorksheetId,
        worksheetTitle,
        questionCount: Number(options?.questionCount || 5),
        minBloomLevel: Number(options?.minBloomLevel || 1),
        maxBloomLevel: Number(options?.maxBloomLevel || 3)
      })
    ).data;
  },

  async moveMicroGroupMember(classId, studentId, targetGroupId) {
    const resolvedClassId = ensureGuid(classId, null);
    const resolvedStudentId = ensureGuid(studentId, null);
    const resolvedTargetGroupId = ensureGuid(targetGroupId, null);
    if (!resolvedClassId || !resolvedStudentId || !resolvedTargetGroupId) {
      throw new Error('Thông tin lớp, học sinh hoặc bàn đích chưa hợp lệ để lưu.');
    }
    return (
      await apiClient.post(`/api/practice/classes/${resolvedClassId}/micro-groups/move-member`, {
        studentId: resolvedStudentId,
        targetGroupId: resolvedTargetGroupId
      })
    ).data;
  },

  async scheduleMicroGroupRemedial(classId, groupId, schedulePayload) {
    const resolvedClassId = ensureGuid(classId, null);
    const resolvedGroupId = ensureGuid(groupId, null);
    if (!resolvedClassId || !resolvedGroupId) {
      throw new Error('Nhóm học tập chưa có mã hợp lệ trên hệ thống để lưu lịch.');
    }
    return (
      await apiClient.post(`/api/practice/classes/${resolvedClassId}/micro-groups/${resolvedGroupId}/schedule`, {
        sessionDate: schedulePayload.sessionDate,
        slotNo: Number(schedulePayload.slotNo || 3),
        timeSlot: schedulePayload.timeSlot,
        startTime: schedulePayload.startTime,
        endTime: schedulePayload.endTime,
        format: schedulePayload.format || 'OFFLINE',
        room: schedulePayload.room,
        notes: schedulePayload.notes
      })
    ).data;
  },

  async getTeacherRemedialSessions(teacherId = null, classId = null) {
    const params = {};
    const resolvedTeacher = teacherId ? ensureGuid(teacherId, null) : null;
    const resolvedClass = classId && classId !== 'ALL' ? ensureGuid(classId, null) : null;
    if (resolvedTeacher) params.teacherId = resolvedTeacher;
    if (resolvedClass) params.classId = resolvedClass;
    const res = (await apiClient.get('/api/practice/classes/teacher/remedial-sessions', { params })).data;
    return Array.isArray(res) ? res : (Array.isArray(res?.value) ? res.value : []);
  },

  async getStudentRemedialSessions(studentId) {
    const resolvedStudentId = studentId ? ensureGuid(studentId, null) : null;
    if (!resolvedStudentId) return [];
    const res = (await apiClient.get(`/api/practice/classes/student/${resolvedStudentId}/remedial-sessions`)).data;
    return Array.isArray(res) ? res : (Array.isArray(res?.value) ? res.value : []);
  },

  async getStudentMicroWorksheets(studentId) {
    if (!studentId) return [];
    const resolvedStudentId = ensureGuid(studentId, null);
    if (!resolvedStudentId) return [];
    const res = (await apiClient.get(`/api/practice/classes/student/${resolvedStudentId}/micro-worksheets`)).data;
    return Array.isArray(res) ? res : (Array.isArray(res?.value) ? res.value : []);
  },

  // =========================================================================
  // Core Flow 4: Gia Sư AI Socratic & GraphRAG Continuous Learning
  // =========================================================================

  async askAiTutorStream({
    studentId,
    questionId,
    questionLatex,
    options = null,
    studentWrongOption = null,
    correctOption = null,
    skillId = null,
    studentQuery = null,
    conversationHistory = null,
    onToken,
    onInteractionId,
    onError,
    onComplete,
    signal
  }) {
    const baseUrl = apiClient.getBaseUrl();
    const token = tokenStorage.getAccessToken();
    const currentUser = tokenStorage.getUser();

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream'
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const resolvedStudentId = ensureGuid(studentId || currentUser?.id, FLOW5_DEFAULTS.STUDENT_ID);
    const resolvedQuestionId = ensureGuid(questionId, '11111111-1111-1111-1111-111111111111');
    const resolvedSkillId = skillId ? ensureGuid(skillId, null) : null;
    const resolvedWrongOpt = studentWrongOption ? cleanOptionKey(studentWrongOption, null) : null;
    const resolvedCorrectOpt = correctOption ? cleanOptionKey(correctOption, null) : null;
    const resolvedOptions = options ? normalizeOptions(options) : null;

    const body = {
      studentId: resolvedStudentId,
      questionId: resolvedQuestionId,
      questionLatex: questionLatex || studentQuery || 'Câu hỏi của học sinh',
      options: resolvedOptions,
      studentWrongOption: resolvedWrongOpt,
      correctOption: resolvedCorrectOpt,
      skillId: resolvedSkillId,
      studentQuery: studentQuery || questionLatex || null,
      conversationHistory: Array.isArray(conversationHistory) ? conversationHistory : null
    };

    let fullAnswer = '';

    try {
      const response = await fetch(`${baseUrl}/api/practice/ai-tutor/ask-stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal
      });

      if (response.status === 429) {
        const rateLimitErr = new Error(
          'Bạn đang gửi câu hỏi quá nhanh (Tối đa 10 câu/phút). Vui lòng dành thời gian đọc kỹ câu hỏi gợi mở của AI trước khi gửi tiếp nhé!'
        );
        rateLimitErr.status = 429;
        if (onError) onError(rateLimitErr);
        throw rateLimitErr;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const msg = errorData.error || errorData.message || `Lỗi kết nối AI Tutor (HTTP ${response.status})`;
        const httpErr = new Error(msg);
        httpErr.status = response.status;
        if (onError) onError(httpErr);
        throw httpErr;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;

          const dataStr = trimmed.replace(/^data:\s*/, '');
          if (dataStr === '[DONE]') {
            if (onComplete) onComplete(fullAnswer);
            return fullAnswer;
          }

          let parsed = null;
          try {
            parsed = JSON.parse(dataStr);
          } catch {
            // Chuỗi dữ liệu raw không phải JSON chuẩn
            parsed = { token: dataStr };
          }

          if (parsed?.error) {
            const streamErr = new Error(parsed.error);
            if (onError) onError(streamErr);
            throw streamErr;
          }

          if (parsed?.interaction_id || parsed?.interactionId) {
            const validId = ensureGuid(parsed.interaction_id || parsed.interactionId, null);
            if (validId && onInteractionId) onInteractionId(validId);
          }

          if (parsed?.token) {
            const incomingToken = parsed.token;
            fullAnswer += incomingToken;
            if (onToken) onToken(incomingToken);
          }
        }
      }

      if (onComplete) onComplete(fullAnswer);
      return fullAnswer;
    } catch (err) {
      if (err.name === 'AbortError') {
        console.info('[AI Tutor Stream] Yêu cầu stream đã bị hủy.');
        return fullAnswer || '';
      }
      console.error('[AI Tutor Stream Error]:', err);
      if (onError) onError(err);
      throw err;
    }
  },

  async askAiTutor(payload) {
    const sanitizedPayload = {
      ...payload,
      studentId: ensureGuid(payload.studentId, FLOW5_DEFAULTS.STUDENT_ID),
      questionId: ensureGuid(payload.questionId, '11111111-1111-1111-1111-111111111111'),
      options: normalizeOptions(payload.options),
      studentWrongOption: cleanOptionKey(payload.studentWrongOption, 'A'),
      correctOption: cleanOptionKey(payload.correctOption, 'B')
    };
    return (await apiClient.post('/api/practice/ai-tutor/ask', sanitizedPayload)).data;
  },

  async reportAiTutorInteraction({ interactionId, reason, studentId }) {
    const resolvedInteractionId = ensureGuid(interactionId, null);
    if (!resolvedInteractionId) {
      throw new Error('Phiên trả lời này chưa được đồng bộ lên máy chủ AI. Em hãy gửi lại một câu hỏi để tạo phiên tương tác trước khi báo cáo nhé!');
    }
    const resolvedStudentId = studentId
      ? ensureGuid(studentId, null)
      : tokenStorage.getUser()?.id
        ? ensureGuid(tokenStorage.getUser()?.id, null)
        : null;
    return (
      await apiClient.post('/api/practice/ai-tutor/report', {
        interactionId: resolvedInteractionId,
        reason,
        studentId: resolvedStudentId
      })
    ).data;
  },

  async getAiTutorInteractions({ reportedOnly = false, limit = 50, offset = 0 } = {}) {
    return (
      await apiClient.get(
        `/api/practice/ai-tutor/interactions?reportedOnly=${reportedOnly}&limit=${limit}&offset=${offset}`
      )
    ).data;
  },

  async getMyAiTutorInteractions({ limit = 50, offset = 0 } = {}) {
    return (
      await apiClient.get(
        `/api/practice/ai-tutor/my-interactions?limit=${limit}&offset=${offset}`
      )
    ).data;
  },

  async overrideTutorExemplar({ interactionId, archetypePatternId, questionLatex, goldenSolution, correctOption, explanationSteps }) {
    return (
      await apiClient.post(`/api/practice/ai-tutor/interactions/${interactionId}/override-exemplar`, {
        archetypePatternId: ensureGuid(archetypePatternId, null),
        questionLatex,
        goldenSolution,
        correctOption,
        explanationSteps: explanationSteps || []
      })
    ).data;
  },

  async addTutorNovelTrap({ interactionId, archetypePatternId, trapCode, trapName, wrongOption, misconceptionExplanation, socraticHint }) {
    return (
      await apiClient.post(`/api/practice/ai-tutor/interactions/${interactionId}/add-trap`, {
        archetypePatternId: ensureGuid(archetypePatternId, null),
        trapCode,
        trapName,
        wrongOption,
        misconceptionExplanation,
        socraticHint
      })
    ).data;
  },

  async resolveTutorReport({ interactionId, resolution, notes, reviewerId = null, reviewerName = null }) {
    return (
      await apiClient.post(`/api/practice/ai-tutor/interactions/${interactionId}/resolve`, {
        resolution,
        notes,
        reviewerId,
        reviewerName
      })
    ).data;
  },

  async teacherHandleAiTutorReport({
    interactionId,
    actionType = 'PEDAGOGICAL_FIX',
    teacherNotes = '',
    teacherId = null,
    teacherName = null,
    goldenSolution = null,
    socraticSteps = [],
    correctOption = null,
    trapCode = null,
    trapName = null,
    trapOption = null,
    trapExplanation = null,
    trapSocraticHint = null,
    submitToManager = true
  }) {
    return (
      await apiClient.post(`/api/practice/ai-tutor/interactions/${interactionId}/teacher-handle`, {
        actionType,
        teacherNotes,
        teacherId,
        teacherName,
        goldenSolution,
        socraticSteps,
        correctOption,
        trapCode,
        trapName,
        trapOption,
        trapExplanation,
        trapSocraticHint,
        submitToManager
      })
    ).data;
  },

  async managerReviewAiTutorReport({
    interactionId,
    decision,
    managerNotes = '',
    managerId = null,
    managerName = null
  }) {
    return (
      await apiClient.post(`/api/practice/ai-tutor/interactions/${interactionId}/manager-review`, {
        decision,
        managerNotes,
        managerId,
        managerName
      })
    ).data;
  },

  // =========================================================================
  // Core Flow 5: Phân Tích Học Tập, Ma Trận Nhiệt Lớp Học & Cổng Phụ Huynh
  // =========================================================================

  async getStudentDashboard(studentId, options = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW5_DEFAULTS.STUDENT_ID
    );
    const cacheKey = String(resolvedStudentId);
    const forceRefresh = Boolean(options?.forceRefresh);
    const now = Date.now();
    const entry = dashboardReadCache.get(cacheKey);

    if (!forceRefresh && entry) {
      if (entry.data !== undefined && entry.expiresAt > now) {
        return entry.data;
      }
      if (entry.promise) {
        return entry.promise;
      }
    }

    const promise = apiClient
      .get(`/api/practice/analytics/student/${resolvedStudentId}/dashboard`)
      .then((res) => {
        const result = { ...res.data, _source: 'backend' };
        dashboardReadCache.set(cacheKey, {
          data: result,
          expiresAt: Date.now() + PRACTICE_READ_CACHE_TTL_MS,
          promise: null
        });
        return result;
      })
      .catch((err) => {
        dashboardReadCache.delete(cacheKey);
        console.warn('[Core Flow 5] getStudentDashboard backend error (returning clean empty state, zero mock):', err?.message);
        return buildEmptyStudentDashboard(resolvedStudentId);
      });

    dashboardReadCache.set(cacheKey, { data: undefined, expiresAt: 0, promise });
    return promise;
  },

  async getClassHeatmap(classId, { domainCode = '', minMastery = null } = {}) {
    if (!classId) {
      return { totalStudents: 0, columns: [], rows: [], pedagogicalAlerts: [], empty: true };
    }
    const resolvedClassId = classId;
    const params = new URLSearchParams();
    if (domainCode && domainCode !== 'ALL') params.set('domainCode', domainCode);
    if (minMastery !== null && minMastery !== undefined && minMastery !== '') {
      params.set('minMastery', String(minMastery));
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    try {
      const data = (await apiClient.get(`/api/practice/classes/${resolvedClassId}/heatmap${qs}`)).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 5] getClassHeatmap fetch failed:', err?.message);
      return {
        classId: resolvedClassId,
        className: null,
        totalStudents: 0,
        columns: [],
        rows: [],
        pedagogicalAlerts: [],
        lastAggregatedAt: null,
        _source: 'backend',
        empty: true,
        errorMessage: err?.message || 'Không thể tải dữ liệu ma trận nhiệt.'
      };
    }
  },

  async forceAggregateClassHeatmap(classId) {
    if (!classId) throw new Error('Mã lớp học không hợp lệ.');
    const resolvedClassId = classId;
    const res = await apiClient.post(`/api/practice/classes/${resolvedClassId}/heatmap/force-aggregate`, {});
    return res.data?.value || res.data?.data || res.data || { _source: 'backend' };
  },

  async getParentDashboard(parentId) {
    const user = tokenStorage.getUser();
    const resolvedParentId = parentId || user?.id || user?.userId;
    if (!resolvedParentId) {
      return { parentId: null, children: [] };
    }
    try {
      const data = (await apiClient.get(`/api/practice/analytics/parent/${resolvedParentId}/children`)).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 5] getParentDashboard error:', err?.message);
      return { parentId: resolvedParentId, children: [], _error: err?.message };
    }
  },

  async getCampusComparativeHeatmap(campusId) {
    const resolvedCampusId = ensureGuid(campusId || tokenStorage.getUser()?.campusId, FLOW5_DEFAULTS.CAMPUS_ID);
    try {
      const data = (
        await apiClient.get(`/api/practice/analytics/campus/${resolvedCampusId}/comparative-heatmap`)
      ).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 5] getCampusComparativeHeatmap error:', err?.message);
      return {
        campusId: resolvedCampusId,
        campusName: '',
        totalClasses: 0,
        lastUpdated: null,
        domainAverages: [],
        classComparisons: [],
        _source: 'empty_backend',
        _error: err?.message || null
      };
    }
  },

  // =========================================================================
  // Core Flow 6: Dự Báo Điểm SEM 95%, Toa Thuốc Bù Điểm Knapsack ROI,
  // Cảnh Báo Sớm BR-04 3 Tầng & Sổ Tay Lỗi Sai SM-2 (APIs 1 - 13)
  // =========================================================================

  async getMyForecast(studentId = null, { autoRecalculateOnMissing = true } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const headers = { 'X-User-Id': resolvedStudentId };

    try {
      const data = (
        await apiClient.get(`/api/practice/predictions/my-forecast?studentId=${resolvedStudentId}`, {
          headers
        })
      ).data;
      return {
        ...normalizeForecastResponse(data, resolvedStudentId),
        _source: 'backend'
      };
    } catch (err) {
      if (err?.status === 404 && autoRecalculateOnMissing) {
        try {
          await this.recalculatePrediction({
            studentId: resolvedStudentId,
            triggerSource: 'MANUAL'
          });
          const retried = (
            await apiClient.get(`/api/practice/predictions/my-forecast?studentId=${resolvedStudentId}`, {
              headers
            })
          ).data;
          return {
            ...normalizeForecastResponse(retried, resolvedStudentId),
            _source: 'backend'
          };
        } catch (retryErr) {
          console.warn('[Core Flow 6] autoRecalculateOnMissing fallback:', retryErr?.message);
        }
      }
      console.warn('[Core Flow 6] getMyForecast unavailable (returning clean empty state, zero mock):', err?.message);
      return {
        studentId: resolvedStudentId,
        forecast: {
          predictedScore: 0,
          sem: 0,
          confidenceRate: 95,
          scoreRange: { min: 0, max: 0 },
          calculationSource: 'NONE',
          lastUpdated: null
        },
        balanceSheet: {
          targetScore: Number(currentUser?.targetScore || 900),
          deficitScore: 0,
          status: 'NO_DATA'
        },
        prescriptions: [],
        _source: 'empty_backend'
      };
    }
  },

  async getPrescriptionPracticeSession(patternId, studentId = null) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const safePatternId = String(patternId || 'PAT_TOAN_LOGIC_01').trim();
    const headers = { 'X-User-Id': resolvedStudentId };

    const data = (
      await apiClient.get(
        `/api/practice/predictions/prescriptions/${encodeURIComponent(safePatternId)}/practice-session?studentId=${resolvedStudentId}`,
        { headers }
      )
    ).data;
    return { ...data, _source: 'backend' };
  },

  async submitPrescriptionPracticeSession(patternId, { sessionId, answers = [] } = {}, studentId = null) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const safePatternId = String(patternId || 'PAT_TOAN_LOGIC_01').trim();
    const resolvedSessionId = ensureGuid(
      sessionId,
      deterministicUuidFromText(`session_${resolvedStudentId}_${safePatternId}`)
    );
    const sanitizedAnswers = (Array.isArray(answers) ? answers : []).map((ans, idx) => ({
      questionId: ensureGuid(ans?.questionId, `f6200001-0000-4000-8000-00000000000${idx + 1}`),
      selectedOption: cleanOptionKey(ans?.selectedOption, 'A'),
      timeSpentSeconds: Math.max(1, Number(ans?.timeSpentSeconds || 25))
    }));
    const headers = { 'X-User-Id': resolvedStudentId };

    const data = (
      await apiClient.post(
        `/api/practice/predictions/prescriptions/${encodeURIComponent(safePatternId)}/submit-session?studentId=${resolvedStudentId}`,
        {
          sessionId: resolvedSessionId,
          answers: sanitizedAnswers
        },
        { headers }
      )
    ).data;
    emitFlow6Updated({ type: 'prescription_submitted', patternId: safePatternId });
    return { ...data, _source: 'backend' };
  },

  async startPrescriptionStage({
    skillId,
    patternId = null,
    studentId = null,
    unlockPrerequisites = true
  } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const headers = { 'X-User-Id': resolvedStudentId };
    const payload = {
      skill_id: skillId,
      pattern_id: patternId,
      student_id: resolvedStudentId,
      unlock_prerequisites: Boolean(unlockPrerequisites)
    };
    const res = await apiClient.post(
      '/api/practice/predictions/prescriptions/start-stage',
      payload,
      { headers }
    );
    const raw = res.data?.data ?? res.data;
    // Xóa sạch cache đọc Roadmap & DAG (60s) để chuyển sang Sơ đồ DAG thấy ngay nút vừa thêm ở lần bấm đầu tiên
    roadmapReadCache.clear();
    emitFlow6Updated({ type: 'prescription_stage_started', skillId, roadmapNodeId: raw?.roadmap_node_id || raw?.roadmapNodeId });
    return {
      roadmapId: raw?.roadmap_id || raw?.roadmapId,
      roadmapNodeId: raw?.roadmap_node_id || raw?.roadmapNodeId,
      stageProgressId: raw?.stage_progress_id || raw?.stageProgressId || null,
      skillId: raw?.skill_id || raw?.skillId || skillId,
      action: raw?.action || 'BOOSTED_EXISTING',
      sourceType: raw?.source_type || raw?.sourceType || 'PRESCRIPTION',
      isPrescriptionBoost: Boolean(raw?.is_prescription_boost ?? raw?.isPrescriptionBoost ?? true),
      reopenedCount: Number(raw?.reopened_count ?? raw?.reopenedCount ?? 0),
      attemptNo: Number(raw?.attempt_no ?? raw?.attemptNo ?? 1),
      isTeacherApproved: Boolean(raw?.is_teacher_approved ?? raw?.isTeacherApproved ?? false),
      domainCode: raw?.domain_code || raw?.domainCode || null,
      targetNodeLocked: Boolean(raw?.target_node_locked ?? raw?.targetNodeLocked ?? false),
      recommendedStartNodeId: raw?.recommended_start_node_id || raw?.recommendedStartNodeId || null,
      unmasteredPrerequisites: (raw?.unmastered_prerequisites || raw?.unmasteredPrerequisites || []).map((p) => ({
        skillId: p?.skill_id || p?.skillId,
        skillName: p?.skill_name || p?.skillName || 'Kiến thức nền',
        currentMastery: Number(p?.current_mastery ?? p?.currentMastery ?? 0),
        roadmapNodeId: p?.roadmap_node_id || p?.roadmapNodeId || null,
        unlockedForStudy: Boolean(p?.unlocked_for_study ?? p?.unlockedForStudy ?? false)
      })),
      message: raw?.message || 'Đã đưa chuyên đề vào nhóm ưu tiên Toa bù điểm trên lộ trình.'
    };
  },

  async recalculatePrediction({
    studentId = null,
    triggerSource = 'MANUAL',
    referenceSubmissionId = null,
    timeBudgetHours = null
  } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const resolvedRefId = referenceSubmissionId ? ensureGuid(referenceSubmissionId, null) : null;
    const headers = { 'X-User-Id': resolvedStudentId };
    const payload = {
      student_id: resolvedStudentId,
      trigger_source: triggerSource || 'MANUAL',
      reference_submission_id: resolvedRefId
    };
    if (timeBudgetHours !== null && timeBudgetHours !== undefined && Number.isFinite(Number(timeBudgetHours))) {
      payload.time_budget_hours = Number(timeBudgetHours);
    }

    const data = (
      await apiClient.post(
        '/api/practice/predictions/recalculate',
        payload,
        { headers }
      )
    ).data;
    emitFlow6Updated({ type: 'prediction_recalculated', studentId: resolvedStudentId });
    return { ...data, _source: 'backend' };
  },

  async getMyAlerts({ unreadOnly = false, alertType = null, studentId = null } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const params = new URLSearchParams();
    params.set('studentId', resolvedStudentId);
    if (unreadOnly) params.set('unreadOnly', 'true');
    if (alertType && alertType !== 'ALL') params.set('alertType', String(alertType).toUpperCase());
    const headers = { 'X-User-Id': resolvedStudentId };

    try {
      const data = (
        await apiClient.get(`/api/practice/early-warnings/my-alerts?${params.toString()}`, { headers })
      ).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 6] getMyAlerts backend error:', err?.message);
      return {
        studentId: resolvedStudentId,
        totalAlerts: 0,
        unreadCount: 0,
        redAlertsCount: 0,
        yellowAlertsCount: 0,
        alerts: [],
        empty: true,
        error: err?.message || null,
        _source: 'empty_backend'
      };
    }
  },

  async markAlertAsRead(alertId, studentId = null) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const resolvedAlertId = ensureGuid(alertId, FLOW6_DEFAULTS.ALERT_RED_ID);
    const headers = { 'X-User-Id': resolvedStudentId };

    const data = (
      await apiClient.patch(
        `/api/practice/early-warnings/${resolvedAlertId}/read?studentId=${resolvedStudentId}`,
        {},
        { headers }
      )
    ).data;
    emitFlow6Updated({ type: 'alert_read', alertId: resolvedAlertId });
    return { ...data, _source: 'backend' };
  },

  async getEarlyWarningsDashboard({
    classId = null,
    alertType = null,
    isResolved = null,
    mentorId = null
  } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedMentorId = ensureGuid(
      mentorId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.MENTOR_ID
    );
    const resolvedClassId = classId && classId !== 'ALL' ? ensureGuid(classId, FLOW5_DEFAULTS.CLASS_ID) : null;
    const params = new URLSearchParams();
    if (resolvedClassId) params.set('classId', resolvedClassId);
    if (alertType && alertType !== 'ALL') params.set('alertType', String(alertType).toUpperCase());
    if (typeof isResolved === 'boolean') params.set('isResolved', String(isResolved));
    if (resolvedMentorId) params.set('mentorId', resolvedMentorId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const headers = { 'X-User-Id': resolvedMentorId };

    try {
      const data = (
        await apiClient.get(`/api/practice/early-warnings/dashboard${qs}`, { headers })
      ).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 6] getEarlyWarningsDashboard backend error:', err?.message);
      return {
        classId: resolvedClassId,
        className: 'Lớp được phân công',
        totalAlerts: 0,
        activeAlertsCount: 0,
        redAlertsCount: 0,
        yellowAlertsCount: 0,
        unrealisticGoalCount: 0,
        resolvedAlertsCount: 0,
        alerts: [],
        empty: true,
        error: err?.message || null,
        _source: 'empty_real'
      };
    }
  },

  async resolveEarlyWarningAlert(alertId, { mentorId = null, resolutionNotes = '' } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedMentorId = ensureGuid(
      mentorId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.MENTOR_ID
    );
    const resolvedAlertId = ensureGuid(alertId, FLOW6_DEFAULTS.ALERT_RED_ID);
    const cleanNotes = String(resolutionNotes || '').trim();
    const headers = { 'X-User-Id': resolvedMentorId };

    const data = (
      await apiClient.post(
        `/api/practice/early-warnings/${resolvedAlertId}/resolve`,
        {
          mentor_id: resolvedMentorId,
          resolution_notes: cleanNotes
        },
        { headers }
      )
    ).data;
    emitFlow6Updated({ type: 'alert_resolved', alertId: resolvedAlertId });
    return { ...data, _source: 'backend' };
  },

  async scheduleAlertCounseling(
    alertId,
    {
      mentorId = null,
      counselingDate,
      counselingFormat = 'OFFLINE',
      counselingLocation = 'Phòng Tư Vấn Học Đường - Cơ sở chính',
      proposedTargetScore = 850,
      mentorNotes = ''
    } = {}
  ) {
    const currentUser = tokenStorage.getUser();
    const resolvedMentorId = ensureGuid(
      mentorId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.MENTOR_ID
    );
    const resolvedAlertId = ensureGuid(alertId, FLOW6_DEFAULTS.ALERT_UNREALISTIC_ID);
    const isoDate = counselingDate
      ? new Date(counselingDate).toISOString()
      : new Date(Date.now() + 2 * 86400000).toISOString();
    const normalizedFormat = String(counselingFormat || 'OFFLINE').trim().toUpperCase() === 'ONLINE' ? 'ONLINE' : 'OFFLINE';
    const numericTarget = Math.min(1200, Math.max(0, Math.round(Number(proposedTargetScore || 850))));
    const headers = { 'X-User-Id': resolvedMentorId };

    try {
      const data = (
        await apiClient.post(
          `/api/practice/early-warnings/${resolvedAlertId}/schedule-counseling`,
          {
            mentor_id: resolvedMentorId,
            counseling_date: isoDate,
            counseling_format: normalizedFormat,
            counseling_location: String(counselingLocation || 'Phòng Tư Vấn Học Đường - Cơ sở chính').trim(),
            proposed_target_score: numericTarget,
            mentor_notes: String(mentorNotes || '').trim()
          },
          { headers }
        )
      ).data;
      emitFlow6Updated({ type: 'counseling_scheduled', alertId: resolvedAlertId });
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.error('[Core Flow 6] scheduleAlertCounseling error:', err?.message);
      throw err;
    }
  },

  async escalateEarlyWarningAlert(alertId, { notes = '', targetRecipient = 'CAMPUS_MANAGER' } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedTeacherId = ensureGuid(
      currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.MENTOR_ID
    );
    const resolvedAlertId = ensureGuid(alertId, FLOW6_DEFAULTS.ALERT_RED_ID);
    const headers = { 'X-User-Id': resolvedTeacherId };

    const data = (
      await apiClient.post(
        `/api/practice/early-warnings/${resolvedAlertId}/escalate`,
        {
          notes: String(notes || '').trim(),
          target_recipient: String(targetRecipient || 'CAMPUS_MANAGER')
        },
        { headers }
      )
    ).data;
    emitFlow6Updated({ type: 'alert_escalated', alertId: resolvedAlertId });
    return { ...data, _source: 'backend' };
  },

  async confirmAlertCounseling(alertId, { studentId = null, parentNotes = '' } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedUserId = ensureGuid(
      currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const resolvedAlertId = ensureGuid(alertId, FLOW6_DEFAULTS.ALERT_RED_ID);
    const resolvedStudentId = studentId ? ensureGuid(studentId, null) : null;
    const headers = { 'X-User-Id': resolvedUserId };

    const data = (
      await apiClient.post(
        `/api/practice/early-warnings/${resolvedAlertId}/confirm-counseling`,
        {
          student_id: resolvedStudentId,
          parent_notes: String(parentNotes || '').trim() || null
        },
        { headers }
      )
    ).data;
    emitFlow6Updated({ type: 'counseling_confirmed', alertId: resolvedAlertId });
    return { ...data, _source: 'backend' };
  },

  async getMistakeNotebook({
    studentId = null,
    skillId = null,
    cognitiveErrorTag = null,
    isMastered = null,
    pageIndex = 1,
    pageSize = 10
  } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const params = new URLSearchParams();
    params.set('studentId', resolvedStudentId);
    params.set('pageIndex', String(Math.max(1, Number(pageIndex || 1))));
    params.set('pageSize', String(Math.max(1, Number(pageSize || 10))));
    if (skillId && skillId !== 'ALL') {
      const safeSkill = ensureGuid(skillId, null);
      if (safeSkill) params.set('skillId', safeSkill);
    }
    if (cognitiveErrorTag && cognitiveErrorTag !== 'ALL') {
      params.set('cognitiveErrorTag', String(cognitiveErrorTag).toUpperCase());
    }
    if (typeof isMastered === 'boolean') {
      params.set('isMastered', String(isMastered));
    }

    try {
      const data = (await apiClient.get(`/api/practice/mistakes?${params.toString()}`)).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 6] getMistakeNotebook unavailable (returning empty list, zero mock):', err?.message);
      return {
        items: [],
        totalCount: 0,
        pageIndex: Math.max(1, Number(pageIndex || 1)),
        pageSize: Math.max(1, Number(pageSize || 10)),
        masteredCount: 0,
        unmasteredCount: 0,
        _source: 'empty_backend'
      };
    }
  },

  async getDailyMistakeReview({ studentId = null, targetDate = null } = {}) {
    const currentUser = tokenStorage.getUser();
    const resolvedStudentId = ensureGuid(
      studentId || currentUser?.id || currentUser?.userId,
      FLOW6_DEFAULTS.STUDENT_ID
    );
    const params = new URLSearchParams();
    params.set('studentId', resolvedStudentId);
    if (targetDate) params.set('targetDate', new Date(targetDate).toISOString());

    try {
      const data = (await apiClient.get(`/api/practice/mistakes/daily-review?${params.toString()}`)).data;
      return { ...data, _source: 'backend' };
    } catch (err) {
      console.warn('[Core Flow 6] getDailyMistakeReview unavailable (returning empty list, zero mock):', err?.message);
      return {
        studentId: resolvedStudentId,
        reviewDate: (targetDate ? new Date(targetDate) : new Date()).toISOString(),
        totalDueQuestions: 0,
        questions: [],
        _source: 'empty_backend'
      };
    }
  },

  async tagMistakeCognitiveError(mistakeId, { cognitiveErrorTag = 'MISSING_CONCEPT', studentNotes = '' } = {}) {
    const resolvedId = ensureGuid(mistakeId, FLOW6_DEFAULTS.MISTAKE_1_ID);
    const normalizedTag = String(cognitiveErrorTag || 'MISSING_CONCEPT').toUpperCase();
    const cleanNotes = String(studentNotes || '').trim();

    const data = (
      await apiClient.post(`/api/practice/mistakes/${resolvedId}/tag-error`, {
        cognitiveErrorTag: normalizedTag,
        studentNotes: cleanNotes
      })
    ).data;
    emitFlow6Updated({ type: 'mistake_tagged', id: resolvedId });
    return { ...data, _source: 'backend' };
  },

  async submitDailyMistakeReview(mistakeId, { selectedOption, timeSpentSeconds = 30, reviewQuestionId = null } = {}) {
    const resolvedId = ensureGuid(mistakeId, FLOW6_DEFAULTS.MISTAKE_1_ID);
    const cleanOpt = cleanOptionKey(selectedOption, 'A');
    const cleanTime = Math.max(1, Math.round(Number(timeSpentSeconds || 30)));

    const payload = {
      selectedOption: cleanOpt,
      timeSpentSeconds: cleanTime
    };
    if (reviewQuestionId && GUID_REGEX.test(String(reviewQuestionId).trim())) {
      payload.reviewQuestionId = String(reviewQuestionId).trim();
    }
    const data = (
      await apiClient.post(`/api/practice/mistakes/${resolvedId}/review-submit`, payload)
    ).data;
    emitFlow6Updated({ type: 'mistake_reviewed', id: resolvedId });
    return { ...data, _source: 'backend' };
  },

  // =========================================================================
  // Core Enterprise Schedule, Academic Term, Course & Class Timetable Module
  // =========================================================================

  async getAcademicTerms({ campusId = null, academicYear = null, status = null } = {}) {
    const params = new URLSearchParams();
    if (campusId) params.set('campusId', campusId);
    if (academicYear) params.set('academicYear', academicYear);
    if (status) params.set('status', status);
    const qs = params.toString();

    const res = (await apiClient.get(`/api/practice/academic-terms${qs ? `?${qs}` : ''}`)).data;
    return Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : Array.isArray(res?.value) ? res.value : [];
  },

  async getCourses({ campusId = null, isActive = null } = {}) {
    const params = new URLSearchParams();
    if (campusId) params.set('campusId', campusId);
    if (isActive !== null && isActive !== undefined) params.set('isActive', String(isActive));
    const qs = params.toString();

    const res = (await apiClient.get(`/api/practice/courses${qs ? `?${qs}` : ''}`)).data;
    return Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : Array.isArray(res?.value) ? res.value : [];
  },

  async getClasses({ campusId = null, termId = null, courseId = null, teacherId = null } = {}) {
    const params = new URLSearchParams();
    if (campusId) params.set('campusId', campusId);
    if (termId && termId !== 'ALL') params.set('termId', termId);
    if (courseId && courseId !== 'ALL') params.set('courseId', courseId);
    if (teacherId && teacherId !== 'ALL') params.set('teacherId', teacherId);
    const qs = params.toString();

    const res = (await apiClient.get(`/api/practice/classes${qs ? `?${qs}` : ''}`)).data;
    return Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : Array.isArray(res?.value) ? res.value : [];
  },

  async createAcademicTerm(payload) {
    const res = (await apiClient.post('/api/practice/academic-terms', payload)).data;
    return res?.value || res?.data || res;
  },

  async updateAcademicTermStatus(termId, status) {
    const res = (await apiClient.patch(`/api/practice/academic-terms/${termId}/status`, { status })).data;
    return res?.value || res?.data || res;
  },

  async createCourse(payload) {
    const res = (await apiClient.post('/api/practice/courses', payload)).data;
    return res?.value || res?.data || res;
  },

  async updateCourse(courseId, payload) {
    const res = (await apiClient.put(`/api/practice/courses/${courseId}`, payload)).data;
    return res?.value || res?.data || res;
  },

  async deleteCourse(courseId) {
    const res = (await apiClient.delete(`/api/practice/courses/${courseId}`)).data;
    return res?.value || res?.data || res;
  },

  async createClassWithSchedule(payload) {
    const res = (await apiClient.post('/api/practice/classes', payload)).data;
    return res?.value || res?.data || res;
  },

  async saveClassWeeklySchedules(classId, { slots = [], regenerateFutureSessions = true } = {}) {
    const res = (
      await apiClient.put(`/api/practice/schedules/classes/${classId}/weekly-schedules`, {
        slots,
        regenerateFutureSessions
      })
    ).data;
    return Array.isArray(res) ? res : Array.isArray(res?.value) ? res.value : Array.isArray(res?.data) ? res.data : [];
  },

  async generateClassSessions(classId, payload = {}) {
    const res = (await apiClient.post(`/api/practice/schedules/classes/${classId}/sessions/generate`, payload)).data;
    return res?.value || res?.data || res;
  },

  async getClassSessions(classId, { fromDate = null, toDate = null } = {}) {
    const params = new URLSearchParams();
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    const qs = params.toString();
    const res = (await apiClient.get(`/api/practice/schedules/classes/${classId}/sessions${qs ? `?${qs}` : ''}`)).data;
    return Array.isArray(res) ? res : Array.isArray(res?.value) ? res.value : Array.isArray(res?.data) ? res.data : [];
  },

  async updateClassSession(sessionId, payload) {
    const res = (await apiClient.put(`/api/practice/schedules/sessions/${sessionId}`, payload)).data;
    return res?.value || res?.data || res;
  },

  async rescheduleClassSession(sessionId, payload) {
    const res = (await apiClient.post(`/api/practice/schedules/sessions/${sessionId}/reschedule`, payload)).data;
    return res?.value || res?.data || res;
  },

  async getSessionAttendances(sessionId) {
    const res = (await apiClient.get(`/api/practice/schedules/sessions/${sessionId}/attendances`)).data;
    return res?.value || res?.data || res;
  },

  async submitSessionAttendances(sessionId, payload) {
    const res = (await apiClient.post(`/api/practice/schedules/sessions/${sessionId}/attendances`, payload)).data;
    return res?.value || res?.data || res;
  },

  async getStudentTimetable({ studentId = null, termId = null, courseId = null, fromDate = null, toDate = null } = {}) {
    const currentUser = tokenStorage.getUser();
    const rawStudentId = studentId || currentUser?.id || currentUser?.userId || currentUser?.studentId || null;
    const isValidGuid = rawStudentId && GUID_REGEX.test(String(rawStudentId).trim());

    const params = new URLSearchParams();
    if (termId && termId !== 'ALL') params.set('termId', termId);
    if (courseId && courseId !== 'ALL') params.set('courseId', courseId);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    const qs = params.toString();

    const endpoint = isValidGuid
      ? `/api/practice/schedules/students/${String(rawStudentId).trim()}/timetable${qs ? `?${qs}` : ''}`
      : `/api/practice/schedules/students/me/timetable${qs ? `?${qs}` : ''}`;

    const res = (await apiClient.get(endpoint)).data;
    const dto = res?.data || res?.value || res || {};

    const rawClasses = Array.isArray(dto.enrolledClassesByTermAndCourse)
      ? dto.enrolledClassesByTermAndCourse
      : Array.isArray(dto.enrolledClasses)
        ? dto.enrolledClasses
        : [];

    const enrolledClasses = rawClasses.map((cls) => ({
      classId: cls.classId,
      className: cls.className || cls.name || '',
      courseId: cls.courseId || null,
      courseCode: cls.courseCode || '',
      courseName: cls.courseName || '',
      termId: cls.termId || null,
      termCode: cls.termCode || '',
      termName: cls.termName || '',
      academicYear: cls.academicYear || '',
      startDate: cls.startDate || null,
      endDate: cls.endDate || null,
      totalSessions: Number(cls.totalSessions ?? 0),
      completedSessions: Number(cls.completedSessions ?? 0),
      presentCount: Number(cls.presentCount ?? 0),
      absentCount: Number(cls.absentCount ?? 0),
      lateCount: Number(cls.lateCount ?? 0),
      excusedCount: Number(cls.excusedCount ?? 0),
      attendanceRatePct: Number(cls.attendanceRatePercent ?? cls.attendanceRatePct ?? 0),
      weeklySchedules: (cls.weeklyPattern || cls.weeklySchedules || []).map((slot) => ({
        scheduleId: slot.scheduleId,
        dayOfWeek: slot.dayOfWeek,
        dayOfWeekLabel: slot.dayOfWeekLabel || '',
        slotNumber: slot.slotNo ?? slot.slotNumber ?? 1,
        startTime: String(slot.startTime || '').slice(0, 5),
        endTime: String(slot.endTime || '').slice(0, 5),
        room: slot.room || '',
        isActive: Boolean(slot.isActive ?? true)
      }))
    }));

    const rawSessions = Array.isArray(dto.sessions) ? dto.sessions : [];
    const sessions = rawSessions.map((s) => ({
      sessionId: s.sessionId,
      classId: s.classId,
      className: s.className || '',
      classType: s.classType,
      focusDomain: s.focusDomain || '',
      courseId: s.courseId || null,
      courseCode: s.courseCode || '',
      courseName: s.courseName || '',
      termId: s.termId || null,
      termCode: s.termCode || '',
      termName: s.termName || '',
      academicYear: s.academicYear || '',
      sessionNo: Number(s.sessionNo ?? 0),
      sessionDate: s.sessionDate,
      dayOfWeek: Number(s.dayOfWeek ?? 0),
      dayOfWeekLabel: s.dayOfWeekLabel || '',
      startTime: String(s.startTime || '').slice(0, 5),
      endTime: String(s.endTime || '').slice(0, 5),
      room: s.room || '',
      teacherId: s.teacherId || null,
      teacherName: s.teacherName || s.primaryTeacherName || '',
      isSubstituteTeacher: Boolean(s.isSubstituteTeacher),
      skillId: s.skillId || null,
      skillName: s.skillName || '',
      topicTitle: s.topicTitle || '',
      rescheduledFromId: s.rescheduledFromId || null,
      isMakeupSession: Boolean(s.rescheduledFromId || s.isMakeupSession),
      status: s.sessionStatus || s.status || 'SCHEDULED',
      attendanceStatus:
        s.attendanceStatus === 'UNRECORDED' || !s.attendanceStatus
          ? 'NOT_RECORDED'
          : s.attendanceStatus,
      checkInAt: s.checkInAt || null,
      attendanceNote: s.attendanceNote || null,
      microGroupName: s.microGroupName || '',
      groupFocus: s.groupFocus || '',
      assignedWorksheetId: s.assignedWorksheetId || null,
      assignedWorksheetTitle: s.assignedWorksheetTitle || '',
      worksheetAssignedAt: s.worksheetAssignedAt || null
    }));

    const completedSessions = sessions.filter((s) => s.status === 'COMPLETED').length;
    const presentCount = sessions.filter((s) => s.attendanceStatus === 'PRESENT').length;
    const lateCount = sessions.filter((s) => s.attendanceStatus === 'LATE').length;
    const absentCount = sessions.filter((s) => s.attendanceStatus === 'ABSENT').length;
    const excusedCount = sessions.filter((s) => s.attendanceStatus === 'EXCUSED').length;
    const recordedTotal = presentCount + lateCount + absentCount + excusedCount;
    const attendanceRatePct =
      dto.overallAttendanceRatePercent !== undefined && dto.overallAttendanceRatePercent !== null && recordedTotal > 0
        ? Number(dto.overallAttendanceRatePercent)
        : recordedTotal > 0
          ? Math.round(((presentCount + lateCount) / recordedTotal) * 100)
          : 0;

    return {
      studentId: dto.studentId || rawStudentId,
      availableTerms: Array.isArray(dto.availableTerms) ? dto.availableTerms : [],
      totalEnrolledClasses: enrolledClasses.length,
      totalSessions: Number(dto.totalSessionsInView ?? sessions.length),
      completedSessions,
      upcomingSessions: Number(dto.upcomingSessionsCount ?? sessions.filter((s) => s.status === 'SCHEDULED').length),
      presentCount,
      lateCount,
      absentCount,
      excusedCount,
      attendanceRatePct,
      enrolledClasses,
      sessions,
      _source: 'backend'
    };
  },

  async getTeacherSchedule({ teacherId = null, termId = null, courseId = null, fromDate = null, toDate = null } = {}) {
    const currentUser = tokenStorage.getUser();
    const rawTeacherId = teacherId || currentUser?.id || currentUser?.userId || null;
    const isValidGuid = rawTeacherId && GUID_REGEX.test(String(rawTeacherId).trim());

    const params = new URLSearchParams();
    if (termId && termId !== 'ALL') params.set('termId', termId);
    if (courseId && courseId !== 'ALL') params.set('courseId', courseId);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    const qs = params.toString();

    const endpoint = isValidGuid
      ? `/api/practice/schedules/teachers/${String(rawTeacherId).trim()}/schedule${qs ? `?${qs}` : ''}`
      : `/api/practice/schedules/teachers/me/schedule${qs ? `?${qs}` : ''}`;

    const res = (await apiClient.get(endpoint)).data;
    return res?.data || res?.value || res;
  },

  // Core Flow 3: Academic Integrity & Proctoring Reviews (BR-20)
  async getFlaggedMockExams(classId = null) {
    const qs = classId && classId !== 'ALL' ? `?classId=${encodeURIComponent(classId)}` : '';
    const res = (await apiClient.get(`/api/practice/mock-exams/flagged-reviews${qs}`)).data;
    return Array.isArray(res) ? res : Array.isArray(res?.value) ? res.value : Array.isArray(res?.data) ? res.data : [];
  },

  async getTeacherMockSubmissions(classId = null, { flaggedOnly = false } = {}) {
    const params = new URLSearchParams();
    if (classId && classId !== 'ALL') params.set('classId', classId);
    if (flaggedOnly) params.set('flaggedOnly', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = (await apiClient.get(`/api/practice/mock-exams/teacher-submissions${qs}`)).data;
    return Array.isArray(res) ? res : Array.isArray(res?.value) ? res.value : Array.isArray(res?.data) ? res.data : [];
  },

  async getMockExamSnapshots(submissionId) {
    const res = (await apiClient.get(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}/snapshots`)).data;
    return res?.value || res?.data || res;
  },

  async getMockExamSubmissionDetail(submissionId) {
    const res = (await apiClient.get(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}`)).data;
    return res?.value || res?.data || res;
  },

  async submitMentorReview(submissionId, { verdict, notes = '' } = {}) {
    const res = (
      await apiClient.patch(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}/mentor-review`, {
        verdict,
        notes: String(notes || '').trim()
      })
    ).data;
    return res?.value || res?.data || res;
  }
};

export default practiceService;
