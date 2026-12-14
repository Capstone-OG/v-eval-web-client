import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Database,
  Edit3,
  FileText,
  GitBranch,
  PenTool,
  Sparkles,
  UploadCloud
} from 'lucide-react';
import { ExamDatabaseCardsGrid } from './DirectorExamDatabaseModal.jsx';
import ExamPaperView from './DirectorExamPaperView.jsx';
import ExamOrganizerTab from './DirectorExamOrganizerTab.jsx';
import ExamWorkspaceHeader, { ExamPageFlowBar } from './DirectorExamWorkspaceHeader.jsx';
import ExamSharedModals from './DirectorExamSharedModals.jsx';
import { useExamWorkspaceController } from '../../../components/curriculum/useExamWorkspaceController.js';
import { useToast } from '../../../context/ToastContext.jsx';

/**
 * Trang 1 (exam-bank) — Kho Đề Thi Supabase, Xem Đề Thi Chuẩn In & Sắp Xếp / Trộn Mã Đề
 * Mirrors SGK Page 1 (TextbookStandardView) in the 3-page workflow.
 */
export default function DirectorExamBankView({ onNavigateTab, role = 'director' }) {
  const isReadOnly = role === 'teacher';
  const { toast } = useToast();
  const controller = useExamWorkspaceController({
    onNavigateTab,
    enableClipboardPaste: !isReadOnly
  });

  const {
    currentExam,
    orderedView,
    blueprintStats,
    pendingBloomCount,
    processingJob,
    bankSubView,
    setBankSubView,
    isLocked,
    dbExams,
    dbLoading,
    dbError,
    busyExamId,
    flatCurriculumNodes,
    pasteTarget,
    setPasteTarget,
    fetchDatabaseExams,
    handleCreateBlankExam,
    handleLoadExamFromDb,
    handlePublishExam,
    requestDeleteExam,
    handleAddSingleQuestion,
    handleAddPassageCluster,
    handleUpdatePassage,
    handleUpdateQuestion,
    setCurrentExamDirect,
    setNodePickerState,
    setLightboxImage,
    handleEditQuestionInStudio,
    setIngestPart
  } = controller;

  // Local Exam Paper Viewer filter & scroll-sync state
  const containerRef = useRef(null);
  const savedBankScrollTopRef = useRef(0);
  const wasViewingExamRef = useRef(false);
  const [bankListPage, setBankListPage] = useState(1);
  const [activeNavQuestion, setActiveNavQuestion] = useState(null);
  const manualJumpLockUntilRef = useRef(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [matrixFilter, setMatrixFilter] = useState('all'); // 'all' | 'passage' | 'single' | 'media' | 'unmapped'
  const [chapterFilter, setChapterFilter] = useState('');

  const matrixNumbers = useMemo(() => {
    const { totalQuestions, maxQuestionNumber } = orderedView.stats;
    if (totalQuestions === 0 && maxQuestionNumber === 0) return [];
    const upperBound =
      currentExam?.source === 'ai' && maxQuestionNumber >= 60
        ? Math.max(maxQuestionNumber, 120)
        : Math.max(maxQuestionNumber, totalQuestions);
    return Array.from({ length: upperBound }, (_, idx) => idx + 1);
  }, [orderedView.stats, currentExam?.source]);

  const filteredItems = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();

    const matchesQuestion = (q, isPassageQ) => {
      if (matrixFilter === 'passage' && !isPassageQ) return false;
      if (matrixFilter === 'single' && isPassageQ) return false;
      if (matrixFilter === 'media' && !q.imageUrl && !(q.images && q.images.length > 0)) return false;
      if (matrixFilter === 'unmapped' && q.curriculumNode?.chapterName) return false;
      if (chapterFilter && (q.curriculumNode?.chapterName || '') !== chapterFilter) return false;
      if (!qLower) return true;
      const numMatch = `câu ${q.questionNumber}`.includes(qLower) || String(q.questionNumber) === qLower;
      const contentMatch = (q.content || '').toLowerCase().includes(qLower);
      const skillMatch = (q.suggestedSkillName || '').toLowerCase().includes(qLower);
      const nodeMatch =
        (q.curriculumNode?.chapterName || '').toLowerCase().includes(qLower) ||
        (q.curriculumNode?.lessonName || '').toLowerCase().includes(qLower) ||
        (q.curriculumNode?.patternName || '').toLowerCase().includes(qLower) ||
        (q.curriculumNode?.domainName || '').toLowerCase().includes(qLower);
      const optMatch = Object.values(q.options || {}).some((v) => String(v || '').toLowerCase().includes(qLower));
      return numMatch || contentMatch || skillMatch || nodeMatch || optMatch;
    };

    const result = [];
    for (const item of orderedView.items) {
      if (item.type === 'passage') {
        const p = item.data;
        if (matrixFilter === 'single') continue;
        const passageHasMedia = Boolean(p.imageUrl) || (p.images && p.images.length > 0);
        const passageMatchesText = qLower ? (p.content || '').toLowerCase().includes(qLower) : false;

        const matchingQuestions = (p.questions || []).filter((q) => {
          if (passageMatchesText && !chapterFilter && (matrixFilter === 'all' || matrixFilter === 'passage')) {
            return true;
          }
          return matchesQuestion(q, true);
        });

        const includePassage =
          matchingQuestions.length > 0 ||
          (!chapterFilter && matrixFilter === 'media' && passageHasMedia) ||
          (!chapterFilter && matrixFilter === 'passage' && !qLower) ||
          (!chapterFilter && matrixFilter === 'all' && !qLower);

        if (includePassage) {
          result.push({
            type: 'passage',
            data: {
              ...p,
              questions:
                matchingQuestions.length > 0 || qLower || chapterFilter || matrixFilter === 'media' || matrixFilter === 'unmapped'
                  ? matchingQuestions
                  : p.questions
            }
          });
        }
      } else if (matchesQuestion(item.data, false)) {
        result.push(item);
      }
    }
    return result;
  }, [orderedView.items, searchQuery, matrixFilter, chapterFilter]);

  const getWorkspaceScrollTarget = () => {
    let cur = containerRef.current?.parentElement;
    while (cur) {
      const style = window.getComputedStyle(cur);
      if (/(auto|scroll)/.test(style.overflowY)) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return window;
  };

  // Vào xem chi tiết đề -> cuộn lên đầu; quay lại danh sách kho đề -> giữ nguyên vị trí cuộn trước đó
  useEffect(() => {
    const isExamOpen = Boolean(currentExam);
    const applyScrollTop = (topVal) => {
      const target = getWorkspaceScrollTarget();
      if (target === window) {
        window.scrollTo({ top: topVal, behavior: 'instant' });
      } else {
        target.scrollTo({ top: topVal, behavior: 'instant' });
      }
    };

    if (isExamOpen) {
      wasViewingExamRef.current = true;
      applyScrollTop(0);
      const raf = window.requestAnimationFrame(() => applyScrollTop(0));
      return () => window.cancelAnimationFrame(raf);
    }

    if (wasViewingExamRef.current) {
      wasViewingExamRef.current = false;
      const restoreTop = savedBankScrollTopRef.current || 0;
      let raf2 = null;
      const raf1 = window.requestAnimationFrame(() => {
        applyScrollTop(restoreTop);
        raf2 = window.requestAnimationFrame(() => applyScrollTop(restoreTop));
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2 !== null) window.cancelAnimationFrame(raf2);
      };
    }

    return undefined;
  }, [currentExam?.examId, currentExam?.title, bankSubView]);

  // Scroll-sync chính xác với đúng vùng cuộn (hỗ trợ cả trang cuối & các câu cuối như câu 4, 5)
  useEffect(() => {
    if (!currentExam || bankSubView !== 'paper') return undefined;

    const findScrollContainer = () => {
      const firstCard = document.querySelector('[data-qnum]');
      let cur = firstCard?.parentElement;
      while (cur) {
        const style = window.getComputedStyle(cur);
        if (/(auto|scroll)/.test(style.overflowY)) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return window;
    };

    const scrollTarget = findScrollContainer();
    let rafId = null;

    const updateActiveQuestion = () => {
      rafId = null;
      if (Date.now() < manualJumpLockUntilRef.current) return;

      const cards = Array.from(document.querySelectorAll('[data-qnum]'));
      if (cards.length === 0) return;

      const isWin = scrollTarget === window;
      const containerRect = isWin
        ? { top: 0, bottom: window.innerHeight, height: window.innerHeight }
        : scrollTarget.getBoundingClientRect();
      const scrollTop = isWin ? window.scrollY : scrollTarget.scrollTop;
      const clientHeight = isWin ? window.innerHeight : scrollTarget.clientHeight;
      const scrollHeight = isWin
        ? document.documentElement.scrollHeight
        : scrollTarget.scrollHeight;

      // Chạm đáy vùng cuộn -> chọn câu cuối cùng đang hiển thị (vd: Câu 5)
      if (scrollTop + clientHeight >= scrollHeight - 24) {
        const lastNum = Number(cards[cards.length - 1].getAttribute('data-qnum'));
        if (lastNum) setActiveNavQuestion(lastNum);
        return;
      }

      // Chạm đỉnh -> chọn câu đầu tiên
      if (scrollTop <= 16) {
        const firstNum = Number(cards[0].getAttribute('data-qnum'));
        if (firstNum) setActiveNavQuestion(firstNum);
        return;
      }

      // Chọn câu có đỉnh gần mốc đọc phía trên (35% từ đỉnh khung nhìn) hoặc câu cuối đã đi qua mốc
      const readingAnchor = containerRect.top + Math.min(220, containerRect.height * 0.35);
      let chosen = cards[0];
      for (const el of cards) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= readingAnchor) {
          chosen = el;
        } else {
          break;
        }
      }

      const num = Number(chosen.getAttribute('data-qnum'));
      if (num) setActiveNavQuestion(num);
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveQuestion);
    };

    updateActiveQuestion();
    scrollTarget.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      scrollTarget.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [currentExam, bankSubView, filteredItems.length]);

  const handleJumpToQuestion = (num) => {
    manualJumpLockUntilRef.current = Date.now() + 750;
    setActiveNavQuestion(num);
    if (bankSubView !== 'paper') {
      setBankSubView('paper');
      setTimeout(() => {
        document.getElementById(`exam-q-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 90);
      return;
    }
    const el = document.getElementById(`exam-q-${num}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      toast.info(`Câu ${num} hiện chưa có trong đề hoặc đang bị ẩn bởi bộ lọc.`);
    }
  };

  const handleAddSingleAndScroll = () => {
    const newQ = handleAddSingleQuestion();
    if (newQ && bankSubView === 'paper') {
      setTimeout(() => {
        document.getElementById(`exam-q-${newQ.questionNumber}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }, 80);
    }
  };

  const visibleBankExams = useMemo(
    () => (isReadOnly ? dbExams.filter((e) => e.isPublished) : dbExams),
    [dbExams, isReadOnly]
  );
  const publishedCount = dbExams.filter((e) => e.isPublished).length;
  const draftCount = Math.max(0, dbExams.length - publishedCount);
  const approvalPercent = dbExams.length > 0 ? Math.round((publishedCount / dbExams.length) * 100) : 0;
  const totalQuestionsInBank = useMemo(
    () => visibleBankExams.reduce((sum, e) => sum + Number(e.totalQuestions || 0), 0),
    [visibleBankExams]
  );
  const bankDistribution = useMemo(() => {
    let fullMock = 0;
    let topical = 0;
    let quiz = 0;
    let other = 0;
    visibleBankExams.forEach((e) => {
      const cat = String(e.examCategory || '').toUpperCase();
      if (cat === 'FULL_MOCK') fullMock += 1;
      else if (cat === 'TOPICAL_PRACTICE' || cat === 'SUBJECT_PRACTICE') topical += 1;
      else if (cat === 'QUIZ') quiz += 1;
      else other += 1;
    });
    const total = Math.max(1, visibleBankExams.length);
    return [
      { id: 'fullMock', label: 'Full Mock', count: fullMock, pct: (fullMock / total) * 100, barClass: 'bg-blue-600', dotClass: 'bg-blue-600' },
      { id: 'topical', label: 'Chuyên đề / Môn', count: topical, pct: (topical / total) * 100, barClass: 'bg-blue-400', dotClass: 'bg-blue-400' },
      { id: 'quiz', label: 'Quiz củng cố', count: quiz, pct: (quiz / total) * 100, barClass: 'bg-slate-500', dotClass: 'bg-slate-500' },
      { id: 'other', label: 'Đầu vào & Khác', count: other, pct: (other / total) * 100, barClass: 'bg-slate-300', dotClass: 'bg-slate-300' }
    ].filter((seg) => seg.count > 0);
  }, [visibleBankExams]);

  const avgQuestionsPerExam = visibleBankExams.length > 0
    ? Math.round(totalQuestionsInBank / visibleBankExams.length)
    : 0;
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeOffset = ringCircumference * (1 - approvalPercent / 100);

  return (
    <div ref={containerRef} className="w-full min-w-0 max-w-full text-slate-900 space-y-5 pb-10">
      {!isReadOnly && (
        <ExamPageFlowBar
          activePage="exam-bank"
          onNavigateTab={onNavigateTab}
          pendingBloomCount={pendingBloomCount}
          processingJob={processingJob}
        />
      )}

      {!currentExam ? (
        <div className="space-y-5">
          {/* ASYMMETRIC BENTO HERO (INSET BLUE SPOTLIGHT + EDITORIAL DISTRIBUTION PANEL) */}
          <div className="rounded-2xl border-2 border-slate-300/90 bg-white shadow-[0_14px_36px_-8px_rgba(71,85,105,0.26),0_6px_16px_-4px_rgba(71,85,105,0.16)] p-3 sm:p-3.5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
              {/* Cột trái (5/12): Thẻ Spotlight xanh dương dạng inset jewel có vòng tiến độ */}
              <div className="lg:col-span-5 rounded-xl bg-gradient-to-br from-blue-600 via-blue-600 to-blue-700 text-white p-5 flex flex-col justify-between gap-4 shadow-[0_12px_26px_-8px_rgba(37,99,235,0.48)] relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-14 w-44 h-44 rounded-full border-[24px] border-white/10"
                />

                <div className="relative flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-[10.5px] font-bold uppercase tracking-wider text-white">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{isReadOnly ? 'Kho đề khảo thí ĐGNL' : 'Tổng quan kho đề'}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-blue-100">
                    Chuẩn GDPT 2018
                  </span>
                </div>

                <div className="relative flex items-center justify-between gap-4 py-1">
                  <div className="min-w-0">
                    <div className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums leading-none">
                      {visibleBankExams.length}
                    </div>
                    <div className="text-xs sm:text-[13px] font-medium text-blue-100 mt-1.5">
                      {isReadOnly ? 'đề thi đã xuất bản, sẵn sàng tra cứu' : 'tổng số đề thi trong ngân hàng'}
                    </div>
                  </div>

                  {/* Vòng tròn tỷ lệ phê duyệt */}
                  <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                      <circle
                        cx="32"
                        cy="32"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r={ringRadius}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringStrokeOffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <span className="absolute text-xs font-extrabold text-white tabular-nums">
                      {approvalPercent}%
                    </span>
                  </div>
                </div>

                <div className="relative pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs text-blue-100 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                    <span>Đã duyệt: <strong className="text-white font-bold">{publishedCount}/{dbExams.length}</strong> đề</span>
                  </span>
                  <span className="font-semibold text-white/90">
                    ~{avgQuestionsPerExam} câu / đề
                  </span>
                </div>
              </div>

              {/* Cột phải (7/12): Phân bố loại đề tách đoạn + 2 thẻ chỉ số tinh tế */}
              <div className="lg:col-span-7 p-2.5 sm:p-3 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <h2 className="text-sm sm:text-[15px] font-bold text-slate-900">
                      Cơ cấu ngân hàng đề thi
                    </h2>
                    <p className="text-xs text-slate-500">
                      Phân bổ theo định dạng đề, ma trận Chương / Bài và thi thử nhanh.
                    </p>
                  </div>

                  {!isReadOnly && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIngestPart('pdf');
                          onNavigateTab?.('exam-ingest');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>Phân Tích Đề</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIngestPart('bloom');
                          onNavigateTab?.('exam-ingest');
                        }}
                        className="px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        <span>Tạo Câu Hỏi</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCreateBlankExam({ navigateTo: 'exam-studio' })}
                        className="px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5 text-blue-600" />
                        <span>Soạn Studio</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Thanh tỷ lệ dạng các đoạn bo tròn tách khoảng thở */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 h-3 w-full">
                    {bankDistribution.map((seg) => (
                      <div
                        key={seg.id}
                        style={{ width: `${Math.max(seg.pct, 4)}%` }}
                        title={`${seg.label}: ${seg.count} đề (${Math.round(seg.pct)}%)`}
                        className={`${seg.barClass} h-full rounded-full transition-all duration-500`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5 tabular-nums">
                    {bankDistribution.map((seg) => (
                      <div
                        key={seg.id}
                        className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium truncate">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${seg.dotClass}`} />
                          <span className="truncate">{seg.label}</span>
                        </span>
                        <span className="font-bold text-slate-900 shrink-0">{seg.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2 thẻ chỉ số gọn, có chiều sâu & viền 2px */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border-2 border-slate-200 bg-slate-50/65 px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
                        {totalQuestionsInBank.toLocaleString('vi-VN')}
                      </div>
                      <div className="text-xs font-medium text-slate-500 mt-1 truncate">
                        Tổng câu hỏi trong kho đề
                      </div>
                    </div>
                    <span className="w-10 h-10 rounded-xl bg-white border-2 border-slate-200 text-blue-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <FileText className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="rounded-xl border-2 border-slate-200 bg-slate-50/65 px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
                        {isReadOnly
                          ? flatCurriculumNodes.length.toLocaleString('vi-VN')
                          : draftCount.toLocaleString('vi-VN')}
                      </div>
                      <div className="text-xs font-medium text-slate-500 mt-1 truncate">
                        {isReadOnly ? 'Dạng bài liên kết khung CT' : 'Bản nháp chờ phê duyệt'}
                      </div>
                    </div>
                    <span className="w-10 h-10 rounded-xl bg-white border-2 border-slate-200 text-blue-600 flex items-center justify-center shrink-0 shadow-2xs">
                      {isReadOnly ? <GitBranch className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Supabase Saved Exams Grid */}
          <ExamDatabaseCardsGrid
            exams={visibleBankExams}
            loading={dbLoading}
            error={dbError}
            activeExamId={currentExam?.examId}
            busyExamId={busyExamId}
            page={bankListPage}
            onPageChange={setBankListPage}
            onRefresh={fetchDatabaseExams}
            onSelectExam={(examSummary) => {
              const target = getWorkspaceScrollTarget();
              savedBankScrollTopRef.current = target === window ? window.scrollY : target.scrollTop;
              setSearchQuery('');
              setMatrixFilter('all');
              setChapterFilter('');
              handleLoadExamFromDb(examSummary, { subView: 'paper' });
            }}
            onPublishExam={isReadOnly ? undefined : handlePublishExam}
            onDeleteExam={isReadOnly ? undefined : requestDeleteExam}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <ExamWorkspaceHeader
            controller={controller}
            activePage="exam-bank"
            onNavigateTab={onNavigateTab}
            showBackToBank={true}
            isReadOnly={isReadOnly}
            leftRow2Slot={
              <>
                <nav className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border-2 border-slate-200">
                  <button
                    type="button"
                    onClick={() => setBankSubView('paper')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                      isReadOnly || bankSubView === 'paper'
                        ? 'bg-blue-600 text-white shadow-[0_2px_8px_-2px_rgba(37,99,235,0.45)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Xem Đề</span>
                  </button>

                  {!isReadOnly && (
                    <button
                    type="button"
                    onClick={() => setBankSubView('organize')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                      bankSubView === 'organize'
                        ? 'bg-blue-600 text-white shadow-[0_2px_8px_-2px_rgba(37,99,235,0.45)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>Sắp Xếp</span>
                  </button>
                  )}
                </nav>

                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab?.('exam-studio')}
                    className="min-h-[34px] px-3 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Sửa Từng Câu</span>
                  </button>
                )}
              </>
            }
          />

          {isReadOnly || bankSubView === 'paper' ? (
            <ExamPaperView
              key={currentExam?.examId || currentExam?.title}
              allowQuickPractice={!isReadOnly}
              exam={currentExam}
              orderedView={orderedView}
              blueprintStats={blueprintStats}
              filteredItems={filteredItems}
              matrixNumbers={matrixNumbers}
              isLocked={isReadOnly || isLocked}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              matrixFilter={matrixFilter}
              setMatrixFilter={setMatrixFilter}
              chapterFilter={chapterFilter}
              setChapterFilter={setChapterFilter}
              activeNavQuestion={activeNavQuestion}
              pasteTarget={pasteTarget}
              setPasteTarget={setPasteTarget}
              onJumpToQuestion={handleJumpToQuestion}
              onEditInStudio={handleEditQuestionInStudio}
              onOpenNodePicker={(q, passageId, passageContent) =>
                setNodePickerState({
                  mode: 'question',
                  question: q,
                  parentPassageLocalId: passageId,
                  passageContent: passageContent || ''
                })
              }
              onAddSingleQuestion={handleAddSingleAndScroll}
              onAddPassageCluster={handleAddPassageCluster}
              onUpdatePassage={handleUpdatePassage}
              onUpdateQuestion={handleUpdateQuestion}
              onZoomImage={(src, caption) => setLightboxImage({ src, caption })}
            />
          ) : (
            <ExamOrganizerTab
              exam={currentExam}
              orderedView={orderedView}
              isLocked={isReadOnly || isLocked}
              onApplyExamTransform={(nextExam, msg) => {
                setCurrentExamDirect(nextExam, true);
                if (msg) toast.success(msg);
              }}
              onEditInStudio={handleEditQuestionInStudio}
            />
          )}
        </div>
      )}

      <ExamSharedModals
        controller={controller}
        isReadOnly={isReadOnly}
        onJumpToQuestion={handleJumpToQuestion}
        onFilterByChapter={(chapName) => {
          setChapterFilter(chapName);
          setMatrixFilter('all');
          setBankSubView('paper');
        }}
        onSelectExamFromModal={(examSummary) => {
          setSearchQuery('');
          setMatrixFilter('all');
          setChapterFilter('');
          handleLoadExamFromDb(examSummary, { subView: 'paper' });
        }}
      />
    </div>
  );
}
