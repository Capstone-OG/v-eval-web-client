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
