import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, CheckCircle2, LoaderCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { mockExamService } from '../../services/mockExamService';
import { practiceService } from '../../services/practiceService';
import {
  buildLockedViolationResult,
  dedupeReviewQuestions,
  isDocumentFullscreen,
  mapMockDetailAnswersToReview,
  mockExamAnswers,
  mockExamDraftKey,
  shouldPromptCameraBeforeFullscreen
} from '../../utils/mockExam';
import { createExamClock } from './examClock';
import { ExamRoomBody, ExamRoomHeader, ExamSubmitConfirmation } from './ExamRoom';
import AttemptAnswerReviewList from '../common/AttemptAnswerReviewList';
import FlagQuestionModal from '../common/FlagQuestionModal';
import { toast } from '../../context/ToastContext';
import { enqueueBackgroundMockSubmit } from '../../utils/backgroundMockSubmit';
import { addFlaggedQuestion } from '../../utils/questionFlagStore';
import { PaperclipDoodle, PencilSquiggle } from '../student/StationeryDoodles';

const ENABLE_MOCK_EXAM_PROCTORING = true;

export default function MockAssessmentPage({ currentUser, onClose }) {
  const studentId = currentUser?.userId || currentUser?.id || currentUser?.studentId;
  const [exams, setExams] = useState([]);
  const [session, setSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [timeSpent, setTimeSpent] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [reload, setReload] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [needsFullscreenEntry, setNeedsFullscreenEntry] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showViolation, setShowViolation] = useState(false);
  const [violationReason, setViolationReason] = useState('tab_switch');
  const [resumePrompt, setResumePrompt] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('idle'); // idle | active | denied
  const [snapshotCount, setSnapshotCount] = useState(0);
  const [reviewQuestions, setReviewQuestions] = useState([]);
  const [reportModalQ, setReportModalQ] = useState(null);
  const [reportedQuestions, setReportedQuestions] = useState({});
  const clock = useRef(null);
  const draft = useRef(null);
  const submitBusy = useRef(false);
  const autoSubmitAttempted = useRef(false);
  const lastViolation = useRef(0);
  const blinkTimerRef = useRef(null);
  const originalTitleRef = useRef(typeof document !== 'undefined' ? document.title : 'V-Eval');
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const owner = useRef(studentId);
  const initialSnapshotForSubmissionRef = useRef(null);
  useEffect(() => { owner.current = studentId; }, [studentId]);
  const takingExam = Boolean(session && !result);

  const stopTitleBlink = () => {
    if (blinkTimerRef.current) {
      clearInterval(blinkTimerRef.current);
      blinkTimerRef.current = null;
    }
    if (typeof document !== 'undefined' && originalTitleRef.current) {
      document.title = originalTitleRef.current;
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => { try { t.stop(); } catch { /* ignore */ } });
      streamRef.current = null;
    }
    setCameraStatus('idle');
  };

  const requestCameraAccess = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('denied');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraStatus('active');
      return true;
    } catch {
      setCameraStatus('denied');
      toast.warning('Trình duyệt chưa cấp quyền Camera giám sát. Bạn vẫn có thể làm bài, hệ thống đã ghi nhận trạng thái.');
      return false;
    }
  };

  const captureFrameDataUrl = () => {
    const video = videoRef.current;
    if (!video || !streamRef.current || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return null;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 320;
      canvas.height = video.videoHeight || 240;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.55);
    } catch {
      return null;
    }
  };

  const uploadCapturedSnapshot = async (submissionId, preCapturedDataUrl = null) => {
    if (!submissionId) return false;
    const snapshotUrl = preCapturedDataUrl || captureFrameDataUrl();
    if (!snapshotUrl) return false;
    try {
      await mockExamService.uploadSnapshot(submissionId, { snapshotUrl, faceDetected: true });
      setSnapshotCount((c) => c + 1);
      return true;
    } catch (err) {
      console.warn('[MockAssessmentPage] Snapshot upload failed:', err?.message || err);
      return false;
    }
  };

  const captureAndUploadSnapshot = async (submissionId) => uploadCapturedSnapshot(submissionId);

  const persist = () => {
    if (!draft.current || !clock.current) return;
    try { sessionStorage.setItem(mockExamDraftKey(draft.current.studentId), JSON.stringify({ ...draft.current, timing: clock.current.serialize(Date.now()) })); }
    catch { setError('Trình duyệt không lưu được bản nháp. Đừng tải lại hoặc đóng trang trước khi nộp bài.'); }
  };
  const requestFullscreen = () => {
    try {
      const element = document.documentElement;
      const request =
        element.requestFullscreen ||
        element.webkitRequestFullscreen ||
        element.mozRequestFullScreen ||
        element.msRequestFullscreen;
      if (!request) return Promise.resolve(false);
      return Promise.resolve(request.call(element))
        .then(() => {
          const active = isDocumentFullscreen();
          setIsFullscreen(active);
          return active;
        })
        .catch(() => {
          setIsFullscreen(isDocumentFullscreen());
          return false;
        });
    } catch {
      setIsFullscreen(isDocumentFullscreen());
      return Promise.resolve(false);
    }
  };

  const exitFullscreen = () => {
    try {
      if (!isDocumentFullscreen()) {
        setIsFullscreen(false);
        return;
      }
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
      setIsFullscreen(false);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const syncFullscreen = () => {
      setIsFullscreen(isDocumentFullscreen());
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    document.addEventListener('mozfullscreenchange', syncFullscreen);
    document.addEventListener('MSFullscreenChange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      document.removeEventListener('mozfullscreenchange', syncFullscreen);
      document.removeEventListener('MSFullscreenChange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (!takingExam || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [takingExam]);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    setError(''); setResult(null); setConfirmSubmit(false); setSession(null); clock.current = null; draft.current = null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(mockExamDraftKey(studentId)) || 'null');
      if (saved?.studentId === studentId && saved.session?.studentId === studentId && saved.session?.questions?.length && saved.timing) {
        setSession(saved.session); setAnswers(saved.answers || {}); setFlagged(saved.flagged || {});
        setTabSwitchCount(saved.tabSwitchCount || 0); setIndex(0); setResumePrompt(true); setBusy(false);
        clock.current = createExamClock(saved.timing.startedAt, saved.timing.durationMs, saved.session.questions[0].questionId, saved.timing.elapsed, Date.now());
        draft.current = saved;
        autoSubmitAttempted.current = false;
        return () => { active = false; persist(); };
      }
    } catch { /* Malformed drafts cannot supply a valid session. */ }
    setBusy(true);
    mockExamService.getExams().then((items) => { if (active) setExams(items); })
      .catch((err) => { if (active) setError(err.message || 'Chưa tải được đề thi.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; persist(); };
  }, [studentId, reload]);

  useEffect(() => {
    if (!takingExam || session.studentId !== studentId) return;
    const update = () => {
      setRemaining(clock.current?.remaining(Date.now()) || 0);
      setTimeSpent(clock.current?.snapshot(Date.now()) || {});
      persist();
    };
    update();
    const timer = setInterval(update, 1000);
    const save = () => persist();
    const beforeUnload = (event) => { persist(); event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('pagehide', save);
    if (ENABLE_MOCK_EXAM_PROCTORING) {
      window.addEventListener('beforeunload', beforeUnload);
    }
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', save);
      if (ENABLE_MOCK_EXAM_PROCTORING) {
        window.removeEventListener('beforeunload', beforeUnload);
      }
    };
  }, [session, takingExam, studentId]);

  useEffect(() => {
    if (!ENABLE_MOCK_EXAM_PROCTORING) return undefined;
    if (!takingExam || busy || confirmSubmit || resumePrompt || needsFullscreenEntry) return;
    originalTitleRef.current = document.title;
    const warn = (reason) => {
      const now = Date.now();
      if (now - lastViolation.current < 1500 || !draft.current || draft.current.tabSwitchCount >= 3) return;
      lastViolation.current = now;
      const count = (draft.current.tabSwitchCount || 0) + 1;
      draft.current.tabSwitchCount = count;
      setTabSwitchCount(count);
      setViolationReason(reason);
      persist();
      const violationFrame = captureFrameDataUrl();
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (Audio) {
          const context = new Audio(); const oscillator = context.createOscillator(); const gain = context.createGain();
          oscillator.type = 'sawtooth'; oscillator.frequency.value = 800; gain.gain.value = 0.1;
          oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.25);
          oscillator.onended = () => { void context.close(); };
        }
      } catch { /* Some browsers require an audio gesture. */ }
      if (count >= 3) {
        stopTitleBlink();
        setShowViolation(false);
        const currentAnswers = draft.current?.answers || answersRef.current || {};
        const snapshotPromise = violationFrame
          ? uploadCapturedSnapshot(session.submissionId, violationFrame)
          : Promise.resolve(false);
        const logPromise = mockExamService.logTabDeparture(
          session.submissionId,
          reason === 'exit_fullscreen' ? 'Học sinh thoát chế độ toàn màn hình.' : undefined
        ).catch(() => { /* Background violation log failure must not block lockout UI. */ });
        if (!autoSubmitAttempted.current) {
          autoSubmitAttempted.current = true;
          setResult(buildLockedViolationResult(session, currentAnswers, clock.current?.snapshot(Date.now())));
          void Promise.allSettled([snapshotPromise, logPromise]).finally(() => {
            void submit(currentAnswers, { skipPreSubmitSnapshot: true });
          });
        }
        return;
      }
      if (violationFrame) {
        void uploadCapturedSnapshot(session.submissionId, violationFrame);
      }
      setShowViolation(true);
      stopTitleBlink();
      let toggle = false;
      blinkTimerRef.current = setInterval(() => {
        document.title = toggle ? '⚠️ CẢNH BÁO RỜI PHÒNG THI' : 'V-Eval · Giám sát thi';
        toggle = !toggle;
      }, 600);
      mockExamService.logTabDeparture(session.submissionId, reason === 'exit_fullscreen' ? 'Học sinh thoát chế độ toàn màn hình.' : undefined)
        .catch(() => { if (owner.current === studentId) setError('Chưa gửi được thông tin giám sát. Vui lòng kiểm tra kết nối.'); });
    };
    const visibility = () => { if (document.hidden) warn('tab_switch'); else stopTitleBlink(); };
    const blur = () => warn('tab_switch');
    const fullscreen = () => {
      const full = isDocumentFullscreen();
      setIsFullscreen(full);
      if (!full) warn('exit_fullscreen');
    };
    document.addEventListener('visibilitychange', visibility); window.addEventListener('blur', blur);
    document.addEventListener('fullscreenchange', fullscreen);
    document.addEventListener('webkitfullscreenchange', fullscreen);
    return () => {
      stopTitleBlink();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', blur);
      document.removeEventListener('fullscreenchange', fullscreen);
      document.removeEventListener('webkitfullscreenchange', fullscreen);
    };
  }, [takingExam, session, studentId, busy, confirmSubmit, resumePrompt, needsFullscreenEntry]);

  // Gắn stream vào thẻ video khi camera active, chụp ngay check-in khi video sẵn sàng và định kỳ mỗi 3 phút
  useEffect(() => {
    if (!takingExam || cameraStatus !== 'active' || !session?.submissionId) return;
    const videoEl = videoRef.current;
    if (videoEl && streamRef.current && videoEl.srcObject !== streamRef.current) {
      videoEl.srcObject = streamRef.current;
    }
    let cancelled = false;
    let retryTimer = null;
    const tryInitialCapture = () => {
      if (cancelled || initialSnapshotForSubmissionRef.current === session.submissionId) return;
      const frame = captureFrameDataUrl();
      if (frame) {
        initialSnapshotForSubmissionRef.current = session.submissionId;
        void uploadCapturedSnapshot(session.submissionId, frame);
      } else {
        retryTimer = setTimeout(tryInitialCapture, 500);
      }
    };
    const handleLoadedData = () => {
      tryInitialCapture();
    };
    if (videoEl) {
      videoEl.addEventListener('loadeddata', handleLoadedData);
    }
    tryInitialCapture();
    const periodicTimer = setInterval(() => {
      void captureAndUploadSnapshot(session.submissionId);
    }, 180000);
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (videoEl) {
        videoEl.removeEventListener('loadeddata', handleLoadedData);
      }
      clearInterval(periodicTimer);
    };
  }, [takingExam, cameraStatus, session?.submissionId]);

  useEffect(() => {
    if (!result) return;
    setShowViolation(false); setResumePrompt(false); setNeedsFullscreenEntry(false);
    stopCamera();
    exitFullscreen();
  }, [result]);

  useEffect(() => () => {
    stopCamera();
    exitFullscreen();
  }, []);

  const acceptResult = async (data) => {
    if (data?.studentId !== studentId || data?.submissionId !== session?.submissionId) throw new Error('Kết quả không thuộc phiên thi hiện tại.');
    setResult(data); setConfirmSubmit(false); setShowViolation(false); setError('');
    try { sessionStorage.removeItem(mockExamDraftKey(studentId)); } catch { /* Submission success must not depend on browser storage. */ }
    draft.current = null;

    // Nạp chi tiết đáp án đầy đủ (từ BE GetMockExamDetail hoặc ghép với session.questions) để xem lại theo cụm 7 câu & lưu lịch sử
    let enrichedAnswers = [];
    let resolvedDetail = null;
    try {
      resolvedDetail = await mockExamService.getResult(data.submissionId);
      enrichedAnswers = mapMockDetailAnswersToReview(resolvedDetail, session?.questions || [], answers);
    } catch {
      const submitAnsMap = new Map((Array.isArray(data.answers) ? data.answers : []).map((a) => [String(a.questionId), a]));
      enrichedAnswers = dedupeReviewQuestions(
        (session?.questions || []).map((q, idx) => {
          const matched = submitAnsMap.get(String(q.questionId));
          return {
            id: q.questionId,
            question_number: q.questionOrder || idx + 1,
            content: q.content || '',
            skillName: q.skillName || '',
            passageTitle: q.passageTitle || '',
            passageContent: q.passageContent || '',
            options: q.options || [],
            studentChoice: answers[q.questionId] || matched?.selectedOption || '',
            correctChoice: matched?.correctOption || '',
            isCorrect: Boolean(matched?.isCorrect),
            explanation: '',
          };
        })
      );
    }
    setReviewQuestions(enrichedAnswers);

    try {
      practiceService.saveSubmissionToHistory({
        id: data.submissionId,
        studentId,
        examId: session?.examId || resolvedDetail?.examId || null,
        examType: 'MOCK_EXAM',
        title: session?.examTitle || 'Đề thi thử V-ACT',
        completedAt: resolvedDetail?.completedAt || new Date().toISOString(),
        totalScore: data.totalScore,
        totalCorrect: data.totalCorrect,
        totalQuestions: data.totalQuestions,
        totalTimeSpentSeconds: data.totalTimeSpentSeconds ?? resolvedDetail?.totalTimeSpentSeconds ?? 0,
        status: data.status || resolvedDetail?.status || 'COMPLETED',
        isUnderReview: Boolean(data.isUnderReview || data.status === 'UNDER_REVIEW'),
        tabDepartureCount: resolvedDetail?.tabDepartureCount ?? data.tabDepartureCount ?? tabSwitchCount,
        integrityStatus: resolvedDetail?.integrityStatus || data.integrityStatus || null,
        mentorVerdict: resolvedDetail?.mentorVerdict || data.mentorVerdict || null,
        mentorNotes: resolvedDetail?.mentorNotes || data.mentorNotes || null,
        ai_commentary: `Đạt ${data.totalScore} điểm (${data.totalCorrect}/${data.totalQuestions} câu đúng)`,
        reviewedQuestions: enrichedAnswers,
      });
    } catch { /* ignore */ }

    window.dispatchEvent(new CustomEvent('veval:submission-updated', { detail: { studentId } }));
    toast.success(data.isUnderReview || data.status === 'UNDER_REVIEW' ? 'Đã nộp bài. Kết quả đang chờ thẩm định.' : 'Đã nộp bài thi thử thành công!');
  };
  const submit = async (overrideAnswers, { skipPreSubmitSnapshot = false, runInBackground = true } = {}) => {
    if (submitBusy.current || !session || (result && !result.pendingServerSync) || owner.current !== session.studentId) return;
    const validOverride =
      overrideAnswers && typeof overrideAnswers === 'object' && !('nativeEvent' in overrideAnswers) && typeof overrideAnswers.preventDefault !== 'function'
        ? overrideAnswers
        : null;
    const answersPayloadSource = validOverride || draft.current?.answers || answersRef.current || answers;
    const answersPayload = mockExamAnswers(session.questions, answersPayloadSource, clock.current.snapshot(Date.now()));
    const finalFrame = !skipPreSubmitSnapshot && cameraStatus === 'active' ? captureFrameDataUrl() : null;

    // Nộp chạy nền & thoát tab phòng thi ngay lập tức để học sinh không phải ngồi chờ chấm 120 câu
    if (runInBackground && typeof onClose === 'function') {
      submitBusy.current = true;
      setConfirmSubmit(false);
      setShowViolation(false);
      setResumePrompt(false);
      setNeedsFullscreenEntry(false);
      try { sessionStorage.removeItem(mockExamDraftKey(studentId)); } catch { /* ignore */ }
      draft.current = null;
      stopCamera();
      exitFullscreen();

      enqueueBackgroundMockSubmit({
        submissionId: session.submissionId,
        studentId,
        examId: session.examId,
        examTitle: session.examTitle || 'Đề thi thử V-ACT',
        questions: session.questions || [],
        answersPayload,
        answersMap: answersPayloadSource,
        tabSwitchCount,
        finalFrame,
        uploadSnapshotFn: uploadCapturedSnapshot,
        mapDetailFn: mapMockDetailAnswersToReview
      });

      toast.success('Đã nộp bài thi thử thành công! Kết quả sẽ sớm hiển thị tại Lịch sử làm bài.');
      onClose();
      return;
    }

    submitBusy.current = true; setBusy(true); setError(''); persist();
    try {
      if (finalFrame) {
        await Promise.race([
          uploadCapturedSnapshot(session.submissionId, finalFrame),
          new Promise((resolve) => setTimeout(resolve, 1200))
        ]);
      }
      const data = await mockExamService.submit(session.submissionId, answersPayload);
      if (owner.current === studentId) acceptResult(data);
    } catch (err) {
      // A timed-out response may already have been committed by the server.
      try {
        const existing = await mockExamService.getResult(session.submissionId);
        if (existing.status === 'IN_PROGRESS') throw err;
        if (owner.current === studentId) acceptResult(existing);
      } catch { if (owner.current === studentId) setError(err.message || 'Nộp bài chưa thành công. Câu trả lời được giữ lại để thử lại.'); }
    } finally { submitBusy.current = false; if (owner.current === studentId) setBusy(false); }
  };
  useEffect(() => {
    const violationLock = ENABLE_MOCK_EXAM_PROCTORING && tabSwitchCount >= 3;
    if (session && (!result || result.pendingServerSync) && !busy && (clock.current?.remaining(Date.now()) === 0 || violationLock) && !autoSubmitAttempted.current) {
      autoSubmitAttempted.current = true;
      if (violationLock && !result) {
        setResult(buildLockedViolationResult(session, answers, clock.current?.snapshot(Date.now())));
      }
      void submit();
    }
  });

  const start = async (exam) => {
    if (submitBusy.current) return;
    lastViolation.current = 0;
    initialSnapshotForSubmissionRef.current = null;
    stopTitleBlink();
    submitBusy.current = true; setBusy(true); setError(''); setSnapshotCount(0); setReviewQuestions([]); setNeedsFullscreenEntry(false);

    if (ENABLE_MOCK_EXAM_PROCTORING) {
      // If camera permission will open a native browser prompt, handle it first so the popup
      // does not immediately exit Chromium's fullscreen mode after clicking "Bắt đầu làm bài".
      const promptCameraFirst = await shouldPromptCameraBeforeFullscreen();
      if (promptCameraFirst) {
        await requestCameraAccess();
        await requestFullscreen();
      } else {
        await requestFullscreen();
        void requestCameraAccess();
      }
    }

    try {
      const data = await mockExamService.start(exam.examId, studentId);
      if (owner.current !== studentId) return;
      const now = Date.now();
      if (!(data.durationMinutes > 0)) throw new Error('Thời lượng phiên thi không hợp lệ.');

      if (ENABLE_MOCK_EXAM_PROCTORING) {
        let fullNow = isDocumentFullscreen();
        if (!fullNow) {
          fullNow = await requestFullscreen();
        }
        setIsFullscreen(fullNow);
        setNeedsFullscreenEntry(!fullNow);
      } else {
        setIsFullscreen(false);
        setNeedsFullscreenEntry(false);
      }

      clock.current = createExamClock(now, data.durationMinutes * 60000, data.questions[0].questionId);
      setSession(data); setAnswers({}); setFlagged({}); setTabSwitchCount(0); setIndex(0); setRemaining(data.durationMinutes * 60);
      draft.current = { studentId, session: data, answers: {}, flagged: {}, tabSwitchCount: 0 }; autoSubmitAttempted.current = false; persist();
    } catch (err) {
      if (owner.current === studentId) {
        setError(err.message || 'Chưa bắt đầu được phiên thi.');
        setNeedsFullscreenEntry(false);
        exitFullscreen();
      }
    }
    finally { submitBusy.current = false; if (owner.current === studentId) setBusy(false); }
  };
  const visit = (next) => {
    const position = typeof next === 'function' ? next(index) : next;
    clock.current?.visit(session.questions[position].questionId, Date.now()); setIndex(position); persist();
  };
  const selectOption = (questionId, optionId) => {
    if (busy || tabSwitchCount >= 3 || clock.current?.remaining(Date.now()) === 0) return;
    const next = { ...answers, [questionId]: optionId };
    setAnswers(next); draft.current.answers = next; persist();
  };
  const toggleFlag = (questionId) => {
    if (busy || tabSwitchCount >= 3) return;
    const next = { ...flagged, [questionId]: !flagged[questionId] };
    setFlagged(next); draft.current.flagged = next; persist();
  };
  const close = () => { persist(); onClose(); };
  const roomQuestions = session?.questions.map((item) => ({ id: item.questionId, content: item.content,
    options: item.options.map((option) => option.content), optionIds: item.options.map((option) => option.optionId),
    skill_name: item.skillName, domain_name: 'Thi thử V-ACT', bloom: item.difficultyLevel, levelLabel: 'Độ khó',
    passage_content: item.passageContent || '', passage_title: item.passageTitle || '',
    passage_image_url: item.passageImageUrl || item.imageUrl || '' })) || [];
  const question = roomQuestions[index];


  const button = 'rounded-xl px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const showEntryGate = Boolean(needsFullscreenEntry && !showViolation && !resumePrompt);
  const cameraProctoringFooter = (
    <div className="px-3.5 py-2.5 border-t border-[#E3DAC9] bg-[#FAF6EC] flex items-center gap-2.5">
      {cameraStatus === 'active' && (
        <div className="w-16 h-11 rounded-lg overflow-hidden border border-[#82BE9D] bg-[#332E28] shrink-0 shadow-2xs">
          <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
        </div>
      )}
      <div className="min-w-0 flex-1 flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            cameraStatus === 'active'
              ? 'bg-[#357A5A]'
              : cameraStatus === 'denied'
              ? 'bg-[#D6A943]'
              : 'bg-[#9B9283]'
          }`}
        />
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#332E28] truncate flex items-center gap-1">
            <Camera className="w-3 h-3 shrink-0 text-[#6B6356]" />
            <span>
              {cameraStatus === 'active'
                ? `Camera bật (${snapshotCount} ảnh)`
                : cameraStatus === 'denied'
                ? 'Camera chưa cấp quyền'
                : 'Đang kết nối camera...'}
            </span>
          </p>
          <p className="text-[10px] text-[#776F63] truncate">
            Giám sát phòng thi tự động
          </p>
        </div>
      </div>
    </div>
  );
  const pageContent = (
    <div data-portal="student" className={`flex flex-col font-sans text-[#332E28] selection:bg-[#FFF2B5] selection:text-[#332E28] ${takingExam ? 'fixed inset-0 z-[200] h-screen w-screen overflow-y-auto lg:overflow-hidden student-exam-desk' : 'max-w-[1380px] mx-auto'}`}>
      {takingExam && <ExamRoomHeader examData={{ title: session.examTitle }} questionCount={roomQuestions.length} timeRemaining={remaining} isFullscreen={isFullscreen} tabSwitchCount={tabSwitchCount} requestFullScreenMode={requestFullscreen} handlePromptSubmitExam={() => setConfirmSubmit(true)} />}
      {error && <div role="alert" className="mx-5 mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}{(takingExam || result?.pendingServerSync) && <button type="button" disabled={busy} onClick={() => void submit()} className="ml-3 font-bold underline">Thử gửi lại</button>}</div>}
      {!studentId ? <p>Vui lòng đăng nhập tài khoản học sinh để thi thử.</p> : result ? <div className="mx-auto w-full max-w-5xl space-y-6 p-5 sm:p-8">
        <div className="student-exam-sheet p-6 sm:p-8 text-center">
          {result.lockedByViolation ? (
            <ShieldAlert className="mx-auto h-12 w-12 text-[#C45A4C]" />
          ) : (
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#357A5A]" />
          )}
          <h2 className="mt-3 text-xl sm:text-2xl font-extrabold text-[#332E28]">
            {result.pendingServerSync
              ? 'Đã khóa bài thi (Vi phạm 3/3) · Đã thu bài'
              : result.isUnderReview || result.status === 'UNDER_REVIEW'
              ? 'Đã nộp bài · Chờ thẩm định'
              : 'Kết quả thi thử V-ACT'}
          </h2>
          {result.pendingServerSync ? (
            <>
              <p className="mt-3 text-sm font-bold text-[#332E28]">
                Đã ghi nhận <strong>{result.answeredCount}/{result.totalQuestions}</strong> câu đã chọn · {Math.ceil((result.totalTimeSpentSeconds || 60) / 60)} phút làm bài
              </p>
              {busy && !error && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#2F6FA8]">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  Đang đồng bộ điểm số ngầm lên máy chủ...
                </p>
              )}
            </>
          ) : (
            <>
              <div className="mt-2 text-4xl font-bold text-[#2F6FA8] tabular-nums">
                {result.totalScore}
                <span className="ml-1.5 text-sm font-semibold text-[#6B6356] font-sans">điểm</span>
              </div>
              <p className="mt-2 text-sm text-[#5C5449]">
                Đúng <strong className="text-[#332E28]">{result.totalCorrect}/{result.totalQuestions}</strong> câu · {Math.ceil((result.totalTimeSpentSeconds || 60) / 60)} phút làm bài
              </p>
            </>
          )}
          <p className="mt-1.5 text-xs text-[#776F63]">
            {result.message || (result.status === 'UNDER_REVIEW' ? 'Giáo viên sẽ thẩm định kết quả bài thi của bạn.' : 'Kết quả đã được lưu vào Lịch sử làm bài.')}
          </p>
          <div className="mt-5">
            <button type="button" onClick={close} className="student-btn-primary px-5 py-2.5 text-sm font-bold cursor-pointer">Hoàn tất &amp; Quay lại</button>
          </div>
        </div>

        {reviewQuestions.length > 0 && (
          <div className="student-exam-sheet p-5 sm:p-7">
            <h3 className="text-base font-extrabold text-[#332E28] mb-4">
              Xem lại đáp án chi tiết ({reviewQuestions.length} câu — phân theo cụm 7 câu)
            </h3>
            <AttemptAnswerReviewList questions={reviewQuestions} chunkSize={7} allowAiTutor={false} />
          </div>
        )}
      </div> : !session ? <div className="space-y-6 pt-1">
        <div className="student-notebook-page p-5 sm:pl-16 sm:pr-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-handwriting-bold text-xl sm:text-2xl font-bold text-[#3A352F]">Phòng thi thử ĐGNL toàn màn hình</h2>
            <PencilSquiggle color="#2F6FA8" className="w-32 h-2.5 mt-0.5" />
            <p className="text-sm text-[#5C5449] mt-1">Chọn đề thi chuẩn hóa để làm bài trên giao diện giấy thi có bấm giờ và chấm điểm trực tiếp.</p>
          </div>
          <button type="button" disabled={busy} onClick={() => setReload((value) => value + 1)} className="student-btn-paper inline-flex shrink-0 items-center gap-2 px-4 py-2 text-xs font-extrabold cursor-pointer"><RefreshCw className={`h-4 w-4 text-[#2F6FA8] ${busy ? 'animate-spin' : ''}`} />Làm mới</button>
        </div>
        {busy ? <p role="status" className="student-paper flex items-center justify-center gap-2 py-12 text-sm font-bold text-[#6E665B]"><LoaderCircle className="h-5 w-5 animate-spin text-[#2F6FA8]" />Đang tải đề thi thử…</p> : !exams.length ? <p className="student-paper border-dashed p-10 text-center text-sm font-bold text-[#6E665B]">Chưa có đề thi thử được xuất bản. Vui lòng quay lại sau.</p> : <div className="grid gap-5 sm:grid-cols-2 pt-2">{exams.map((exam, idx) => <article key={exam.examId} className={`${idx % 2 === 0 ? 'student-paper-sky' : 'student-paper-mint'} space-y-4 p-5 pt-7 transition-transform hover:rotate-0 ${idx % 2 === 0 ? '-rotate-[0.4deg]' : 'rotate-[0.4deg]'}`}><PaperclipDoodle className="w-6 h-11 absolute -top-3.5 left-5 pointer-events-none" /><div className="flex items-center justify-between gap-2 pl-7"><span className={`student-stamp text-[11px] bg-white/80 ${idx % 2 === 0 ? 'text-[#2F6FA8]' : 'text-[#357A5A]'}`}>THI THỬ CHUẨN</span><span className="text-xs font-semibold text-[#5C5449] tabular-nums">{exam.totalQuestions} câu · {exam.durationMinutes} phút</span></div><h3 className="text-base font-bold text-[#3A352F] leading-snug">{exam.title}</h3><button type="button" disabled={busy} onClick={() => start(exam)} className="student-btn-primary px-5 py-2.5 text-xs font-bold cursor-pointer">Bắt đầu làm bài</button></article>)}</div>}
      </div> : <>
        <fieldset disabled={busy || tabSwitchCount >= 3 || remaining === 0} className="contents">
          <ExamRoomBody currentQ={question} currentIndex={index} questions={roomQuestions} answers={answers} flagged={flagged} timeSpentPerQ={timeSpent} handleSelectOption={selectOption} handleToggleFlag={toggleFlag} setCurrentIndex={visit} handlePromptSubmitExam={() => setConfirmSubmit(true)} sidebarFooter={cameraProctoringFooter} onReportQuestion={(q) => setReportModalQ(q)} reportedQuestions={reportedQuestions} />
        </fieldset>
        {busy && <p role="status" className="pb-3 text-center text-sm font-bold text-blue-600">Đang nộp bài và nhận kết quả…</p>}
      </>}
      <FlagQuestionModal
        isOpen={Boolean(reportModalQ)}
        reportOnly
        onClose={() => setReportModalQ(null)}
        questionPreview={reportModalQ?.content || ''}
        onConfirm={({ reasonCode, note }) => {
          if (!reportModalQ) return;
          addFlaggedQuestion({
            questionId: reportModalQ.id,
            skillName: reportModalQ.skill_name || '',
            subjectName: reportModalQ.domain_name || 'Thi thử V-ACT',
            questionContent: reportModalQ.content || '',
            options: Array.isArray(reportModalQ.options) ? reportModalQ.options : [],
            reasonCode,
            note,
            sourcePage: session?.examTitle || 'Phòng Thi thử V-ACT',
            reportedBy: currentUser?.fullName || currentUser?.email || 'Học sinh'
          });
          setReportedQuestions((prev) => ({ ...prev, [reportModalQ.id]: true }));
          setReportModalQ(null);
          toast.success('Đã ghi nhận báo lỗi câu hỏi. Bạn có thể tiếp tục làm bài bình thường.');
        }}
      />
      {confirmSubmit && takingExam && <ExamSubmitConfirmation title="Xác Nhận Nộp Bài Thi Thử?" answers={answers} questions={roomQuestions} busy={busy} onCancel={() => setConfirmSubmit(false)} onSubmit={() => void submit()} />}
      {takingExam && ENABLE_MOCK_EXAM_PROCTORING && (showViolation || resumePrompt || needsFullscreenEntry) && <div className="fixed inset-0 z-[210] flex items-center justify-center bg-[#332E28]/50 p-4 backdrop-blur-xs">
        <div role="alertdialog" aria-modal="true" aria-labelledby="mock-violation-title" className={`w-full max-w-md space-y-5 rounded-2xl border-[1.5px] ${showEntryGate ? 'border-[#8DBCE4]' : 'border-[#E49C8B]'} bg-[#FFFDF8] p-7 text-center shadow-2xl`}>
          <ShieldAlert className={`mx-auto h-12 w-12 ${showEntryGate ? 'text-[#2F6FA8]' : 'text-[#C45A4C]'}`} />
          <h2 id="mock-violation-title" className="text-xl font-extrabold text-[#332E28]">
            {showEntryGate
              ? 'Vào phòng thi toàn màn hình'
              : resumePrompt
              ? 'Tiếp tục phiên thi đang làm'
              : tabSwitchCount >= 3
              ? 'Bài thi đã khóa và đang được nộp'
              : 'Phát hiện vi phạm quy chế bài thi'}
          </h2>
          <p className="text-sm leading-relaxed text-[#5C5449]">
            {showEntryGate
              ? 'Trình duyệt cần bật lại chế độ toàn màn hình trước khi bạn bắt đầu làm bài thi thử V-ACT.'
              : resumePrompt
              ? 'Câu trả lời và thời hạn làm bài được giữ nguyên. Quay lại toàn màn hình để tiếp tục.'
              : violationReason === 'exit_fullscreen'
              ? 'Bạn vừa thoát khỏi chế độ toàn màn hình bài thi.'
              : 'Bạn vừa chuyển tab hoặc rời khỏi cửa sổ làm bài.'}
          </p>
          {!showEntryGate && (
            <>
              <p className="rounded-xl bg-[#FDF1ED] border border-[#F2C0B3] p-3 font-mono text-sm font-bold text-[#A5493D]">Số lần rời màn hình: {Math.min(tabSwitchCount, 3)} / 3</p>
              <p className="text-xs font-semibold text-[#825A18]">Đủ 3 lần rời màn hình sẽ tự động khóa và nộp bài.</p>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (!showEntryGate && tabSwitchCount >= 3) {
                void submit();
                return;
              }
              lastViolation.current = 0;
              stopTitleBlink();
              if (resumePrompt || cameraStatus === 'idle') {
                void requestCameraAccess();
              }
              const entered = await requestFullscreen();
              setShowViolation(false);
              setResumePrompt(false);
              setNeedsFullscreenEntry(!entered);
            }}
            className={`${button} w-full ${showEntryGate ? 'bg-[#2F6FA8] hover:bg-[#265C8C]' : 'bg-[#C45A4C] hover:bg-[#A5493D]'} text-white`}
          >
            {!showEntryGate && tabSwitchCount >= 3
              ? 'Nộp bài & Chấm điểm'
              : showEntryGate
              ? 'Bật toàn màn hình & Bắt đầu làm bài'
              : 'Quay lại toàn màn hình & Tiếp tục làm bài'}
          </button>
        </div>
      </div>}
    </div>
  );

  if (takingExam && typeof document !== 'undefined' && document.body) {
    return createPortal(pageContent, document.body);
  }

  return pageContent;
}
