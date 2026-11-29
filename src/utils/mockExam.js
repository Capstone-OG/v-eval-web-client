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
