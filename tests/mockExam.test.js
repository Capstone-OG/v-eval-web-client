import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockExamService } from '../src/services/mockExamService.js';
import {
  buildLockedViolationResult,
  dedupeReviewQuestions,
  extractAnswerTimeSeconds,
  isDocumentFullscreen,
  isRapidClickAnswer,
  mapMockDetailAnswersToReview,
  mergeMockHistoryRecords,
  mockExamAnswers,
  mockExamDraftKey,
  shouldPromptCameraBeforeFullscreen,
  summarizeRapidClicks
} from '../src/utils/mockExam.js';

test('only published full mock exams are offered', async () => {
  const calls = [];
  const service = createMockExamService({ get: async (url) => { calls.push(url); return { data: [
    { examId: 'full', isPublished: true, examCategory: 'FULL_MOCK' },
    { examId: 'draft', isPublished: false, examCategory: 'FULL_MOCK' },
    { examId: 'diagnostic', isPublished: true, examCategory: 'DIAGNOSTIC' },
    { examId: 'quiz', isPublished: true, examCategory: 'QUIZ' }
  ] }; } });
  assert.deepEqual((await service.getExams()).map((exam) => exam.examId), ['full']);
  assert.deepEqual(calls, ['/api/content/exams']);
});

test('start posts the selected real exam and current student, without limiting questions', async () => {
  const questions = Array.from({ length: 120 }, (_, index) => ({ questionId: `question-${index}` }));
  const session = { studentId: 'student-a', submissionId: 'submission-a', questions };
  const calls = [];
  const service = createMockExamService({ post: async (...args) => { calls.push(args); return { data: session }; } });
  assert.equal(await service.start('exam-a', 'student-a'), session);
  assert.equal(session.questions.length, 120);
  assert.deepEqual(calls, [['/api/practice/mock-exams/exam-a/start', { studentId: 'student-a' }]]);
});

test('missing identifiers and wrong student session are rejected', async () => {
  const service = createMockExamService({ post: async () => ({ data: { studentId: 'student-b', submissionId: 'submission-b', questions: [{}] } }) });
  await assert.rejects(service.start('exam-a', null));
  await assert.rejects(service.start('exam-a', 'student-a'), /không hợp lệ/);
});

test('submit uses the server submission ID and returns server grading without local scoring', async () => {
  const calls = []; const result = { totalScore: 742, status: 'UNDER_REVIEW' };
  const service = createMockExamService({ post: async (...args) => { calls.push(args); return { data: result }; } });
  const answers = [{ questionId: 'q-a', selectedOption: 'C', timeSpentSeconds: 12 }];
  assert.equal(await service.submit('submission-a', answers), result);
  assert.deepEqual(calls, [['/api/practice/mock-exams/submission-a/submit', { answers }]]);
});

test('result and tab departure use their dedicated submission APIs', async () => {
  const calls = [];
  const service = createMockExamService({
    get: async (...args) => { calls.push(args); return { data: { status: 'COMPLETED' } }; },
    post: async (...args) => { calls.push(args); return { data: { tabDepartureCount: 1 } }; }
  });
  assert.equal((await service.getResult('submission-a')).status, 'COMPLETED');
  await service.logTabDeparture('submission-a');
  assert.equal(calls[0][0], '/api/practice/mock-exams/submission-a');
  assert.equal(calls[1][0], '/api/practice/mock-exams/submission-a/log-tab-departure');
});

test('answer payload preserves all question IDs, blank answers and measured seconds', () => {
  const questions = [{ questionId: 'q-a', options: [{ optionId: 'A' }, { optionId: 'B' }] }, { questionId: 'q-b', options: [{ optionId: 'A' }] }];
  assert.deepEqual(mockExamAnswers(questions, { 'q-a': 'B', 'q-b': 'invalid' }, { 'q-a': 12.8, 'q-b': -2 }), [
    { questionId: 'q-a', selectedOption: 'B', timeSpentSeconds: 12 },
    { questionId: 'q-b', selectedOption: '', timeSpentSeconds: 0 }
  ]);
});

test('drafts are separated by student account', () => {
  assert.notEqual(mockExamDraftKey('student-a'), mockExamDraftKey('student-b'));
});

test('API failure is propagated without replacing it with a demo exam', async () => {
  const service = createMockExamService({ get: async () => { throw new Error('Network error'); } });
  await assert.rejects(service.getExams(), /Network error/);
});

test('isDocumentFullscreen detects standard and vendor-prefixed fullscreen elements', () => {
  assert.equal(isDocumentFullscreen(null), false);
  assert.equal(isDocumentFullscreen({}), false);
  assert.equal(isDocumentFullscreen({ fullscreenElement: {} }), true);
  assert.equal(isDocumentFullscreen({ webkitFullscreenElement: {} }), true);
  assert.equal(isDocumentFullscreen({ mozFullScreenElement: {} }), true);
  assert.equal(isDocumentFullscreen({ msFullscreenElement: {} }), true);
});

test('shouldPromptCameraBeforeFullscreen prompts first only when camera permission is undecided or unavailable', async () => {
  assert.equal(await shouldPromptCameraBeforeFullscreen(null), true);
  assert.equal(await shouldPromptCameraBeforeFullscreen({}), true);
  assert.equal(
    await shouldPromptCameraBeforeFullscreen({ permissions: { query: async () => ({ state: 'prompt' }) } }),
    true
  );
  assert.equal(
    await shouldPromptCameraBeforeFullscreen({ permissions: { query: async () => ({ state: 'granted' }) } }),
    false
  );
  assert.equal(
    await shouldPromptCameraBeforeFullscreen({ permissions: { query: async () => ({ state: 'denied' }) } }),
    false
  );
  assert.equal(
    await shouldPromptCameraBeforeFullscreen({ permissions: { query: async () => { throw new Error('unsupported'); } } }),
    true
  );
});

test('buildLockedViolationResult creates immediate provisional UI state for background submission', () => {
  const session = {
    studentId: 'student-a',
    submissionId: 'sub-1',
    examTitle: 'Đề thi thử V-ACT 2025',
    questions: [{ questionId: 'q1' }, { questionId: 'q2' }, { questionId: 'q3' }]
  };
  const provisional = buildLockedViolationResult(session, { q1: 'A', q3: 'C' }, { q1: 45, q2: 80 });
  assert.equal(provisional.studentId, 'student-a');
  assert.equal(provisional.submissionId, 'sub-1');
  assert.equal(provisional.status, 'UNDER_REVIEW');
  assert.equal(provisional.isUnderReview, true);
  assert.equal(provisional.pendingServerSync, true);
  assert.equal(provisional.lockedByViolation, true);
  assert.equal(provisional.totalQuestions, 3);
  assert.equal(provisional.answeredCount, 2);
  assert.equal(provisional.totalTimeSpentSeconds, 125);
});

test('dedupeReviewQuestions removes duplicate question IDs and keeps answered items', () => {
  const deduped = dedupeReviewQuestions([
    { id: 'q2', question_number: 2, content: 'Câu 2', studentChoice: '' },
    { id: 'q1', question_number: 1, content: 'Câu 1', studentChoice: '' },
    { id: 'q1', question_number: 1, content: 'Câu 1', studentChoice: 'B', explanation: 'Vì...' },
    { id: 'q2', question_number: 2, content: 'Câu 2', studentChoice: '' }
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].id, 'q1');
  assert.equal(deduped[0].studentChoice, 'B');
  assert.equal(deduped[1].id, 'q2');
});

test('mapMockDetailAnswersToReview maps passage fields and deduplicates backend rows', () => {
  const mapped = mapMockDetailAnswersToReview({
    answers: [
      { questionId: 'q1', questionOrder: 1, selectedOption: '', isCorrect: false, content: 'Q1' },
      { questionId: 'q1', questionOrder: 1, selectedOption: 'A', isCorrect: true, content: 'Q1', passageTitle: 'Bài đọc', passageContent: 'Ngữ liệu' }
    ]
  });
  assert.equal(mapped.length, 1);
  assert.equal(mapped[0].studentChoice, 'A');
  assert.equal(mapped[0].passageTitle, 'Bài đọc');
  assert.equal(mapped[0].passageContent, 'Ngữ liệu');
});

test('mergeMockHistoryRecords combines local and backend attempts without duplicates and resolves titles', () => {
  const merged = mergeMockHistoryRecords(
    [
      {
        id: 'sub-1',
        examId: 'exam-2022',
        examType: 'MOCK_EXAM',
        title: 'Đề thi thử V-ACT',
        totalScore: 540,
        totalCorrect: 54,
        totalQuestions: 116,
        completedAt: '2026-11-29T10:00:00Z',
        reviewedQuestions: [
          { id: 'q1', question_number: 1, studentChoice: 'A' },
          { id: 'q1', question_number: 1, studentChoice: '' }
        ]
      }
    ],
    [
      {
        submissionId: 'sub-1',
        examId: 'exam-2022',
        examType: 'MOCK_EXAM',
        status: 'UNDER_REVIEW',
        totalScore: 540,
        totalCorrect: 54,
        totalQuestions: 116,
        totalTimeSpentSeconds: 900,
        completedAt: '2026-11-29T10:00:00Z'
      },
      {
        submissionId: 'sub-in-progress',
        examId: 'exam-2025',
        examType: 'MOCK_EXAM',
        status: 'IN_PROGRESS'
      }
    ],
    [{ examId: 'exam-2022', title: 'Đề Thi Thử V-ACT (Bộ Đề 2022)' }]
  );

  assert.equal(merged.length, 1);
  assert.equal(merged[0].title, 'Đề Thi Thử V-ACT (Bộ Đề 2022)');
  assert.equal(merged[0].isUnderReview, true);
  assert.equal(merged[0].totalTimeSpentSeconds, 900);
  assert.equal(merged[0].reviewedQuestions.length, 1);
});

test('rapid-click helpers detect < 5s answered questions without flagging unanswered or missing timing', () => {
  assert.equal(extractAnswerTimeSeconds({ timeSpentSeconds: 3 }), 3);
  assert.equal(extractAnswerTimeSeconds({ timeSpent: 4.4 }), 4);
  assert.equal(extractAnswerTimeSeconds({ time_spent_seconds: 0 }), 0);
  assert.equal(extractAnswerTimeSeconds({}), null);

  assert.equal(isRapidClickAnswer({ studentChoice: 'A', timeSpentSeconds: 4 }), true);
  assert.equal(isRapidClickAnswer({ studentChoice: 'A', timeSpentSeconds: 5 }), false);
  assert.equal(isRapidClickAnswer({ studentChoice: '', timeSpentSeconds: 1 }), false);
  assert.equal(isRapidClickAnswer({ studentChoice: 'B' }), false);

  const summary = summarizeRapidClicks([
    { studentChoice: 'A', timeSpentSeconds: 2, isCorrect: true },
    { studentChoice: 'B', timeSpentSeconds: 4, isCorrect: false },
    { studentChoice: 'C', timeSpentSeconds: 12, isCorrect: true },
    { studentChoice: '', timeSpentSeconds: 0, isCorrect: false }
  ]);
  assert.deepEqual(summary, {
    rapidCount: 2,
    answeredCount: 3,
    rapidCorrectCount: 1,
    rapidPct: 67,
    hasTimingData: true
  });
});

test('mapMockDetailAnswersToReview preserves per-question timeSpentSeconds', () => {
  const mapped = mapMockDetailAnswersToReview({
    answers: [
      { questionId: 'q1', questionOrder: 1, selectedOption: 'A', correctOption: 'A', isCorrect: true, timeSpentSeconds: 3 },
      { questionId: 'q2', questionOrder: 2, selectedOption: 'B', correctOption: 'C', isCorrect: false, timeSpentSeconds: 25 }
    ]
  });
  assert.equal(mapped.length, 2);
  assert.equal(mapped[0].timeSpentSeconds, 3);
  assert.equal(mapped[1].timeSpentSeconds, 25);
});


test('mock review retains taxonomy for all 120 questions and groups by metadata rather than question ranges', async () => {
  const { groupDiagnosticSkills } = await import('../src/utils/diagnosticDomains.js');
  const codes = ['DOM_LANG', 'DOM_MATH', 'DOM_NAT_SCI', 'DOM_SOC_SCI'];
  const answers = Array.from({ length: 120 }, (_, i) => ({
    questionId: `q-${i}`, questionOrder: i + 1, skillId: `skill-${i % 4}`,
    skillName: `Type ${i % 4}`, domainCode: codes[i % 4], selectedOption: 'A', isCorrect: true,
  }));
  const review = mapMockDetailAnswersToReview({ answers });
  const groups = groupDiagnosticSkills(review);
  assert.equal(review.length, 120);
  assert.equal(groups.length, 4);
  for (const [index, group] of groups.entries()) {
    assert.equal(group.skills.length, 30);
    assert.ok(group.skills.every(q => q.domainCode === codes[index] && q.skillId === `skill-${index}`));
  }
  const fallback = mapMockDetailAnswersToReview({ answers: [{ questionId: 'old' }] }, [
    { id: 'old', subject_name: 'V?t l?', domain_code: 'DOM_NAT_SCI', skill_id: 'physics' },
  ]);
  assert.equal(groupDiagnosticSkills(fallback)[2].skills.length, 1);
});
