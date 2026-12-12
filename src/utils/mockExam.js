export function mockExamAnswers(questions, selected, elapsed) {
  return questions.map((question) => ({ questionId: question.questionId,
    selectedOption: question.options.some((option) => option.optionId === selected[question.questionId]) ? selected[question.questionId] : '',
    timeSpentSeconds: Math.max(0, Math.floor(elapsed[question.questionId] || 0)) }));
}

export function mockExamDraftKey(studentId) { return `veval_mock_exam_draft_${studentId}`; }

export function isDocumentFullscreen(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return false;
  return Boolean(
    doc.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement
  );
}

/**
 * Determine whether camera permission should be requested before entering browser fullscreen
 * so native permission prompts do not force Chromium to exit fullscreen mid-transition.
 */
export async function shouldPromptCameraBeforeFullscreen(nav = typeof navigator !== 'undefined' ? navigator : null) {
  try {
    if (!nav?.permissions?.query) return true;
    const status = await nav.permissions.query({ name: 'camera' });
    return status?.state === 'prompt' || !status?.state;
  } catch {
    return true;
  }
}

export function buildLockedViolationResult(session, answers, elapsed) {
  const questions = Array.isArray(session?.questions) ? session.questions : [];
  const elapsedMap = elapsed || {};
  const totalTimeSpentSeconds = Math.max(
    60,
    Math.round(Object.values(elapsedMap).reduce((sum, sec) => sum + Math.max(0, Number(sec) || 0), 0))
  );
  return {
    studentId: session?.studentId,
    submissionId: session?.submissionId,
    examTitle: session?.examTitle || 'Đề thi thử V-ACT',
    status: 'UNDER_REVIEW',
    isUnderReview: true,
    pendingServerSync: true,
    lockedByViolation: true,
    totalScore: null,
    totalCorrect: null,
    totalQuestions: questions.length,
    answeredCount: questions.filter((q) => Boolean(answers?.[q.questionId])).length,
    totalTimeSpentSeconds,
    message: 'Bài thi đã bị khóa và nộp tự động do vi phạm quy chế 3 lần. Đang đồng bộ kết quả lên hệ thống...'
  };
}

function scoreReviewCompleteness(item) {
  const chosen = String(item?.studentChoice || item?.selectedOption || item?.chosen || '').trim();
  const content = String(item?.content || item?.question || '').trim();
  const explanation = String(item?.explanation || '').trim();
  return (chosen ? 100 : 0) + (content ? 10 : 0) + (explanation ? 1 : 0);
}

/**
 * Deduplicates answer review items by QuestionId (preferring answered/richer entries)
 * and restores deterministic QuestionOrder so duplicate DB/draft rows never double counts.
 */
export function dedupeReviewQuestions(questions = []) {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const byKey = new Map();
  questions.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const rawId = item.id || item.questionId;
    const num = Number(item.question_number || item.questionOrder || item.number || 0);
    const key = rawId ? `id:${String(rawId).toLowerCase()}` : num > 0 ? `num:${num}` : `idx:${idx}`;
    const existing = byKey.get(key);
    if (!existing || scoreReviewCompleteness(item) > scoreReviewCompleteness(existing)) {
      byKey.set(key, item);
    }
  });
  return Array.from(byKey.values()).sort((a, b) => {
    const na = Number(a.question_number || a.questionOrder || a.number || 0);
    const nb = Number(b.question_number || b.questionOrder || b.number || 0);
    return na - nb;
  });
}

export const RAPID_CLICK_THRESHOLD_SECONDS = 5;

export function extractAnswerTimeSeconds(item) {
  if (!item || typeof item !== 'object') return null;
  const raw =
    item.timeSpentSeconds ??
    item.time_spent_seconds ??
    item.timeSpent ??
    item.time_spent;
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

export function isRapidClickAnswer(item, thresholdSeconds = RAPID_CLICK_THRESHOLD_SECONDS) {
  if (!item || typeof item !== 'object') return false;
  const chosen = String(
    item.studentChoice ?? item.selectedOption ?? item.studentAnswer ?? item.chosen ?? ''
  ).trim();
  if (!chosen) return false;
  const sec = extractAnswerTimeSeconds(item);
  return sec !== null && sec < thresholdSeconds;
}

export function summarizeRapidClicks(questions = [], thresholdSeconds = RAPID_CLICK_THRESHOLD_SECONDS) {
  const list = Array.isArray(questions) ? questions : [];
  let rapidCount = 0;
  let answeredCount = 0;
  let rapidCorrectCount = 0;
  let hasTimingData = false;

  list.forEach((q) => {
    const chosen = String(
      q?.studentChoice ?? q?.selectedOption ?? q?.studentAnswer ?? q?.chosen ?? ''
    ).trim();
    const sec = extractAnswerTimeSeconds(q);
    if (sec !== null) hasTimingData = true;
    if (!chosen) return;
    answeredCount += 1;
    if (sec !== null && sec < thresholdSeconds) {
      rapidCount += 1;
      if (q?.isCorrect === true || q?.is_correct === true) {
        rapidCorrectCount += 1;
      }
    }
  });

  const rapidPct = answeredCount > 0 ? Math.round((rapidCount / answeredCount) * 100) : 0;
  return { rapidCount, answeredCount, rapidCorrectCount, rapidPct, hasTimingData };
}

export function mapMockDetailAnswersToReview(detail, fallbackQuestions = [], fallbackAnswers = {}) {
  const ansList = Array.isArray(detail?.answers) ? detail.answers : [];
  const qMap = new Map(
    (Array.isArray(fallbackQuestions) ? fallbackQuestions : []).map((q) => [String(q.questionId || q.id), q])
  );
  const rawMapped = ansList.map((a, idx) => {
    const srcQ = qMap.get(String(a.questionId));
    const timeSpentSeconds = extractAnswerTimeSeconds(a) ?? extractAnswerTimeSeconds(srcQ);
    return {
      id: a.questionId,
      hasRecordedAnswer: a.hasRecordedAnswer !== false,
      question_number: a.questionOrder || srcQ?.questionOrder || idx + 1,
      content: a.content || srcQ?.content || '',
      skillName: a.skillName || srcQ?.skillName || srcQ?.skill_name || '',
      skillId: a.skillId || srcQ?.skillId || srcQ?.skill_id || '',
      domainCode: a.domainCode || srcQ?.domainCode || srcQ?.domain_code || '',
      domainId: a.domainId || srcQ?.domainId || srcQ?.domain_id || '',
      domainName: a.domainName || srcQ?.domainName || srcQ?.domain_name || '',
      subjectName: a.subjectName || srcQ?.subjectName || srcQ?.subject_name || '',
      passageTitle: a.passageTitle || srcQ?.passageTitle || '',
      passageContent: a.passageContent || srcQ?.passageContent || '',
      options: Array.isArray(a.options) && a.options.length > 0 ? a.options : (srcQ?.options || []),
      studentChoice: a.selectedOption || fallbackAnswers?.[a.questionId] || '',
      correctChoice: a.correctOption || '',
      isCorrect: Boolean(a.isCorrect),
      explanation: a.explanation || '',
      ...(timeSpentSeconds !== null ? { timeSpentSeconds } : {}),
    };
  });
  return dedupeReviewQuestions(rawMapped);
}

export function mergeMockHistoryRecords(localMocks = [], backendSubmissions = [], examsCatalog = []) {
  const titleByExamId = new Map(
    (Array.isArray(examsCatalog) ? examsCatalog : [])
      .filter((e) => e?.examId || e?.id)
      .map((e) => [String(e.examId || e.id).toLowerCase(), e.title])
  );

  const merged = new Map();
  const upsert = (record) => {
    if (!record || !record.id) return;
    const key = String(record.id).toLowerCase();
    const prev = merged.get(key);
    const reviewed = dedupeReviewQuestions(
      (record.reviewedQuestions?.length ? record.reviewedQuestions : prev?.reviewedQuestions) || []
    );
    const totalQ = Number(record.totalQuestions || prev?.totalQuestions || reviewed.length || 0);
    const totalCorrect = Number(
      record.totalCorrect ?? prev?.totalCorrect ?? reviewed.filter((q) => q.isCorrect).length
    );
    const totalScore = Number(record.totalScore ?? prev?.totalScore ?? totalCorrect * 10);
    const examIdKey = String(record.examId || prev?.examId || '').toLowerCase();
    const resolvedTitle =
      record.title && record.title !== 'Đề thi thử V-ACT'
        ? record.title
        : prev?.title && prev.title !== 'Đề thi thử V-ACT'
        ? prev.title
        : titleByExamId.get(examIdKey) || 'Đề thi thử V-ACT';

    const status = String(record.status || prev?.status || 'COMPLETED').toUpperCase();
    merged.set(key, {
      ...prev,
      ...record,
      examId: record.examId || prev?.examId || null,
      title: resolvedTitle,
      totalQuestions: totalQ,
      totalCorrect,
      totalScore,
      totalTimeSpentSeconds: Number(record.totalTimeSpentSeconds ?? prev?.totalTimeSpentSeconds ?? 0),
      status,
      isUnderReview: Boolean(record.isUnderReview ?? prev?.isUnderReview ?? status === 'UNDER_REVIEW'),
      tabDepartureCount: Number(record.tabDepartureCount ?? prev?.tabDepartureCount ?? 0),
      completedAt: record.completedAt || prev?.completedAt || null,
      reviewedQuestions: reviewed,
      ai_commentary:
        record.ai_commentary ||
        prev?.ai_commentary ||
        `Đạt ${totalScore} điểm (${totalCorrect}/${totalQ} câu đúng)`,
    });
  };

  (Array.isArray(localMocks) ? localMocks : []).forEach((item) => {
    if (String(item?.status || '').toUpperCase() === 'IN_PROGRESS') return;
    upsert(item);
  });

  (Array.isArray(backendSubmissions) ? backendSubmissions : []).forEach((sub) => {
    const type = String(sub?.examType || '').toUpperCase();
    const status = String(sub?.status || '').toUpperCase();
    if (type !== 'MOCK_EXAM' || status === 'IN_PROGRESS') return;
    upsert({
      id: sub.submissionId || sub.id,
      studentId: sub.studentId,
      examId: sub.examId,
      examType: 'MOCK_EXAM',
      totalScore: sub.totalScore,
      totalCorrect: sub.totalCorrect,
      totalQuestions: sub.totalQuestions,
      totalTimeSpentSeconds: sub.totalTimeSpentSeconds,
      status,
      isUnderReview: status === 'UNDER_REVIEW',
      completedAt: sub.completedAt || sub.startedAt,
      backendSynced: true,
    });
  });

  return Array.from(merged.values()).sort(
    (a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime()
  );
}
