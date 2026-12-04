import { mockExamService } from '../services/mockExamService';
import { practiceService } from '../services/practiceService';
import { toast } from '../context/ToastContext';

const jobs = new Map();
const listeners = new Set();

function notifyListeners() {
  const snapshot = Array.from(jobs.values()).sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeBackgroundMockSubmits(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  listener(Array.from(jobs.values()).sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0)));
  return () => {
    listeners.delete(listener);
  };
}

export function dismissBackgroundMockSubmit(submissionId) {
  if (!submissionId) return;
  jobs.delete(String(submissionId));
  notifyListeners();
}

function dedupeReviewQuestions(list = []) {
  const seen = new Set();
  const out = [];
  list.forEach((item, idx) => {
    const key = String(item?.id || item?.question_number || idx);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  });
  return out;
}

function buildFallbackReviewAnswers(questions = [], answersMap = {}, submitData = null, answersPayload = []) {
  const submitAnsMap = new Map(
    (Array.isArray(submitData?.answers) ? submitData.answers : []).map((a) => [String(a.questionId), a])
  );
  const payloadTimeMap = new Map(
    (Array.isArray(answersPayload) ? answersPayload : []).map((a) => [String(a.questionId), a.timeSpentSeconds])
  );
  return dedupeReviewQuestions(
    (questions || []).map((q, idx) => {
      const qid = String(q.questionId || q.id || idx);
      const matched = submitAnsMap.get(qid);
      const rawSec = matched?.timeSpentSeconds ?? payloadTimeMap.get(qid);
      const timeSpentSeconds = rawSec != null && Number.isFinite(Number(rawSec)) ? Math.max(0, Math.round(Number(rawSec))) : null;
      return {
        id: q.questionId || q.id,
        question_number: q.questionOrder || idx + 1,
        content: q.content || '',
        skillName: q.skillName || '',
        passageTitle: q.passageTitle || '',
        passageContent: q.passageContent || '',
        options: q.options || [],
        studentChoice: answersMap[qid] || matched?.selectedOption || '',
        correctChoice: matched?.correctOption || '',
        isCorrect: Boolean(matched?.isCorrect),
        explanation: matched?.explanation || '',
        ...(timeSpentSeconds !== null ? { timeSpentSeconds } : {})
      };
    })
  );
}

/**
 * Đưa bài thi thử 120 câu vào hàng đợi chấm điểm chạy nền.
 * Chạy độc lập ở module scope nên học sinh có thể thoát tab làm bài ngay lập tức mà không bị hủy request.
 */
export function enqueueBackgroundMockSubmit({
  submissionId,
  studentId,
  examId,
  examTitle = 'Đề thi thử V-ACT',
  questions = [],
  answersPayload = [],
  answersMap = {},
  tabSwitchCount = 0,
  finalFrame = null,
  uploadSnapshotFn = null,
  mapDetailFn = null
}) {
  const key = String(submissionId || '');
  if (!key) return Promise.resolve(null);
  if (jobs.get(key)?.status === 'SUBMITTING') {
    return jobs.get(key).promise;
  }

  const jobEntry = {
    submissionId: key,
    studentId,
    examId,
    examTitle,
    totalQuestions: Array.isArray(questions) ? questions.length : 120,
    status: 'SUBMITTING',
    startedAt: Date.now(),
    completedAt: null,
    result: null,
    error: ''
  };

  const runPromise = (async () => {
    try {
      if (finalFrame && typeof uploadSnapshotFn === 'function') {
        await Promise.race([
          uploadSnapshotFn(key, finalFrame).catch(() => null),
          new Promise((resolve) => setTimeout(resolve, 1000))
        ]);
      }

      let data = null;
      try {
        data = await mockExamService.submit(key, answersPayload);
      } catch (submitErr) {
        // Nếu gateway timeout nhưng BE đã chấm xong, khôi phục lại kết quả từ server
        const existing = await mockExamService.getResult(key).catch(() => null);
        if (existing && existing.status && existing.status !== 'IN_PROGRESS') {
          data = existing;
        } else {
          throw submitErr;
        }
      }

      let resolvedDetail = null;
      let reviewedQuestions = [];
      try {
        resolvedDetail = await mockExamService.getResult(key);
        if (typeof mapDetailFn === 'function') {
          reviewedQuestions = mapDetailFn(resolvedDetail, questions, answersMap);
        } else {
          reviewedQuestions = buildFallbackReviewAnswers(questions, answersMap, resolvedDetail || data, answersPayload);
        }
      } catch {
        reviewedQuestions = buildFallbackReviewAnswers(questions, answersMap, data, answersPayload);
      }

      try {
        practiceService.saveSubmissionToHistory({
          id: key,
          studentId,
          examId: examId || resolvedDetail?.examId || null,
          examType: 'MOCK_EXAM',
          title: examTitle,
          completedAt: resolvedDetail?.completedAt || new Date().toISOString(),
          totalScore: data?.totalScore ?? resolvedDetail?.totalScore ?? 0,
          totalCorrect: data?.totalCorrect ?? resolvedDetail?.totalCorrect ?? 0,
          totalQuestions: data?.totalQuestions ?? resolvedDetail?.totalQuestions ?? questions.length,
          totalTimeSpentSeconds: data?.totalTimeSpentSeconds ?? resolvedDetail?.totalTimeSpentSeconds ?? 0,
          status: data?.status || resolvedDetail?.status || 'COMPLETED',
          isUnderReview: Boolean(data?.isUnderReview || data?.status === 'UNDER_REVIEW'),
          tabDepartureCount: resolvedDetail?.tabDepartureCount ?? data?.tabDepartureCount ?? tabSwitchCount,
          integrityStatus: resolvedDetail?.integrityStatus || data?.integrityStatus || null,
          mentorVerdict: resolvedDetail?.mentorVerdict || data?.mentorVerdict || null,
          mentorNotes: resolvedDetail?.mentorNotes || data?.mentorNotes || null,
          ai_commentary: `Đạt ${data?.totalScore ?? 0} điểm (${data?.totalCorrect ?? 0}/${data?.totalQuestions ?? questions.length} câu đúng)`,
          reviewedQuestions
        });
      } catch {
        // ignore storage quota errors
      }

      jobs.set(key, {
        ...jobEntry,
        status: 'COMPLETED',
        completedAt: Date.now(),
        result: data
      });
      notifyListeners();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('veval:submission-updated', { detail: { studentId, submissionId: key } }));
        window.dispatchEvent(new CustomEvent('veval:flow6-updated', { detail: { studentId, submissionId: key } }));
      }

      const isUnderReview = Boolean(data?.isUnderReview || data?.status === 'UNDER_REVIEW');
      toast.success(
        isUnderReview
          ? `Đã chấm xong "${examTitle}". Kết quả đang chờ thẩm định tại Lịch sử làm bài.`
          : `Đã chấm xong "${examTitle}": ${data?.totalScore ?? 0} điểm (${data?.totalCorrect ?? 0}/${data?.totalQuestions ?? questions.length} câu đúng)!`
      );

      setTimeout(() => {
        if (jobs.get(key)?.status === 'COMPLETED') {
          jobs.delete(key);
          notifyListeners();
        }
      }, 25000);

      return data;
    } catch (err) {
      const msg = err?.message || 'Chưa thể hoàn tất nộp bài thi thử. Vui lòng kiểm tra lại tại Lịch sử làm bài.';
      jobs.set(key, {
        ...jobEntry,
        status: 'FAILED',
        completedAt: Date.now(),
        error: msg
      });
      notifyListeners();
      toast.error(msg);
      return null;
    }
  })();

  jobEntry.promise = runPromise;
  jobs.set(key, jobEntry);
  notifyListeners();
  return runPromise;
}
