import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Sparkles,
  BookOpen,
  Clock,
  Award,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Send
} from 'lucide-react';
import { contentService } from '../../services/contentService';
import { practiceService } from '../../services/practiceService';
import MathText from '../common/MathText';
import {
  extractWorksheetQuestions,
  formatCompactGroupLabel,
  formatCompactWorksheetTitle,
  gradeWorksheetSubmission,
  markWorksheetCompleted
} from '../../utils/assignedWorksheet';

export default function AssignedWorksheetModal({
  isOpen,
  worksheet,
  studentId,
  onClose,
  onCompleted,
  onOpenAiTutorWithContext,
  readOnly = false
}) {
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [examDetail, setExamDetail] = useState(null);
  const [answers, setAnswers] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [submittedResult, setSubmittedResult] = useState(null);
  const questionScrollRef = useRef(null);

  const worksheetId = worksheet?.assignedWorksheetId || null;

  useEffect(() => {
    if (!isOpen || !worksheet) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, worksheet, onClose]);

  useEffect(() => {
    if (!isOpen || !worksheetId) return;
    let active = true;

    const loadExam = async () => {
      setLoading(true);
      setLoadError('');
      setExamDetail(null);
      setAnswers({});
      setActiveIndex(0);
      setSubmittedResult(null);

      try {
        const detail = await contentService.getExamDetail(worksheetId);
        if (!active) return;
        setExamDetail(detail);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err?.data?.detail ||
          err?.data?.message ||
          err?.message ||
          'Không thể tải bộ câu hỏi của phiếu bài tập từ Content Service.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadExam();
    return () => {
      active = false;
    };
  }, [isOpen, worksheetId]);

  const questions = useMemo(() => extractWorksheetQuestions(examDetail), [examDetail]);
  const answeredCount = questions.filter((q) => Boolean(answers[q.questionId])).length;
  const safeIndex = Math.min(activeIndex, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeIndex] || null;
  const currentGraded = submittedResult?.gradedItems?.[safeIndex] || null;

  useEffect(() => {
    if (isOpen && questionScrollRef.current) questionScrollRef.current.scrollTop = 0;
  }, [isOpen, worksheetId, safeIndex, submittedResult]);

  if (!isOpen || !worksheet) return null;

  const durationMins = examDetail?.durationMinutes || examDetail?.duration_minutes || 0;
  const displayTitle = formatCompactWorksheetTitle(
    worksheet.assignedWorksheetTitle || examDetail?.title
  );
  const groupChip = formatCompactGroupLabel(worksheet.groupName);

  const handleSelectOption = (questionId, key) => {
    if (submittedResult) return;
    setAnswers((prev) => ({ ...prev, [questionId]: key }));
  };

  const handleSubmitWorksheet = () => {
    if (questions.length === 0) return;
    const result = gradeWorksheetSubmission(questions, answers);
    setSubmittedResult(result);
    setActiveIndex(0);

    if (studentId && worksheetId) {
      markWorksheetCompleted(studentId, worksheetId, result);
      const reviewedQuestions = questions.map((q, idx) => {
        const g = result.gradedItems[idx];
        return {
          id: q.questionId,
          question_number: q.questionNumber || idx + 1,
          content: q.content,
          options: q.options.map((o) => `${o.key}. ${o.text}`),
          skill_name: q.skillName,
          domain_name: worksheet.className || 'Phiếu bài tập nhóm vi mô',
          bloom: q.difficultyLevel,
          studentChoice: g?.selectedOption || '',
          correctChoice: q.correctOption,
          correct: q.correctOption,
          isCorrect: Boolean(g?.isCorrect),
          timeSpent: 30,
          explanation: q.explanation
        };
      });

      practiceService.saveSubmissionToHistory({
        id: `ws_${worksheetId}_${Date.now()}`,
        studentId,
        title: worksheet.assignedWorksheetTitle || examDetail?.title || 'Phiếu bài tập nhóm vi mô',
        examType: 'TOPIC_QUIZ',
        completedAt: new Date().toISOString(),
        ai_commentary: `Hoàn thành phiếu bài tập nhóm "${worksheet.groupName || ''}" đạt ${result.correctCount}/${result.totalQuestions} câu đúng (${result.scorePct}%).`,
        reviewedQuestions,
        pacing: {
          totalCorrect: result.correctCount,
          totalQuestions: result.totalQuestions,
          totalTimeSpent: result.totalQuestions * 30,
          avgTimePerQ: 30
        }
      });

      onCompleted?.(worksheetId, result);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/55 backdrop-blur-xs overflow-hidden">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[80dvh] max-h-[560px] min-h-0">
        {/* Clean White Header */}
        <div className="shrink-0 px-5 py-4 bg-white border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
              <span
                title={worksheet.groupName || ''}
                className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 font-bold"
              >
                {groupChip}
              </span>
              {questions.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {durationMins > 0 ? `${durationMins} phút · ` : ''}{questions.length} câu
                </span>
              )}
              {worksheet.className && (
                <span className="truncate max-w-[240px]">· {worksheet.className}</span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug line-clamp-2">
              {displayTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng phiếu bài tập"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Question Stepper Strip */}
        {!loading && !loadError && questions.length > 0 && (
          <div className="shrink-0 px-5 py-2.5 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 max-w-full items-center gap-1.5 overflow-x-auto">
              {questions.map((q, idx) => {
                const isActive = idx === safeIndex;
                const hasAnswer = Boolean(answers[q.questionId]);
                const g = submittedResult?.gradedItems?.[idx];

                let pillTone = 'bg-white text-slate-600 border-slate-200 hover:border-blue-300';
                if (submittedResult) {
                  pillTone = g?.isCorrect
                    ? isActive
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : isActive
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-rose-50 text-rose-700 border-rose-200';
                } else if (isActive) {
                  pillTone = 'bg-blue-600 text-white border-blue-600 shadow-2xs';
                } else if (hasAnswer) {
                  pillTone = 'bg-blue-50 text-blue-700 border-blue-200';
                }

                return (
                  <button
                    key={q.questionId || idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`shrink-0 w-8 h-8 rounded-lg border text-xs font-extrabold transition cursor-pointer ${pillTone}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {currentQuestion && (
              <span
                title={currentQuestion.skillName}
                className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-lg truncate max-w-[280px]"
              >
                {currentQuestion.skillName} · Bloom {currentQuestion.difficultyLevel}
              </span>
            )}
          </div>
        )}

        {/* Body */}
        <div ref={questionScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 space-y-4 bg-white">
          {loading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-2.5 text-sm text-slate-500">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <span>Đang tải đề bài tập…</span>
            </div>
          ) : loadError ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Chưa tải được phiếu bài tập</p>
                <p className="text-rose-700 mt-0.5">{loadError}</p>
              </div>
            </div>
          ) : !currentQuestion ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-600">
              Phiếu bài tập này chưa có câu hỏi trong cơ sở dữ liệu.
            </div>
          ) : (
            <>
              {submittedResult && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Award className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="text-sm font-extrabold text-slate-900">
                      Kết quả: {submittedResult.correctCount}/{submittedResult.totalQuestions} câu đúng ({submittedResult.scorePct}%)
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Đã lưu vào Lịch sử làm bài
                  </span>
                </div>
              )}

              {currentQuestion.passageContent && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 max-h-44 overflow-y-auto">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Ngữ liệu đọc hiểu</span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    <MathText text={currentQuestion.passageContent} />
                  </div>
                  {currentQuestion.passageImageUrl && (
                    <img
                      src={currentQuestion.passageImageUrl}
                      alt="Minh họa ngữ liệu"
                      className="max-h-48 rounded-lg border border-slate-200 object-contain bg-white p-1"
                    />
                  )}
                </div>
              )}

              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Câu {safeIndex + 1} / {questions.length}
                </div>

                <div className="text-sm sm:text-[15px] font-medium text-slate-900 leading-relaxed">
                  <MathText text={currentQuestion.content} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {currentQuestion.options.map((opt) => {
                    const isSelected = answers[currentQuestion.questionId] === opt.key;
                    const showResult = Boolean(submittedResult) || readOnly;
                    const isCorrectAnswer = showResult && opt.key === currentQuestion.correctOption;
                    const isWrongSelected = Boolean(submittedResult) && isSelected && !isCorrectAnswer;

                    let styleClass =
                      'bg-slate-50/70 border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
                    if (showResult) {
                      if (isCorrectAnswer) {
                        styleClass = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                      } else if (isWrongSelected) {
                        styleClass = 'bg-rose-50 border-rose-400 text-rose-900';
                      } else {
                        styleClass = 'bg-slate-50/40 border-slate-200/70 text-slate-400';
                      }
                    } else if (isSelected) {
                      styleClass = 'bg-blue-50 border-blue-600 text-blue-950 ring-1 ring-blue-600/20';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={showResult}
                        onClick={() => handleSelectOption(currentQuestion.questionId, opt.key)}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs sm:text-sm transition cursor-pointer disabled:cursor-default ${styleClass}`}
                      >
                        <span className={`w-6 h-6 rounded-lg border font-bold text-xs flex items-center justify-center shrink-0 ${
                          isSelected && !showResult
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-300 text-slate-700'
                        }`}>
                          {opt.key}
                        </span>
                        <span className="flex-1 leading-relaxed">
                          <MathText text={opt.text} />
                        </span>
                        {showResult && isCorrectAnswer && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {showResult && isWrongSelected && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {(submittedResult || readOnly) && (
                  <div className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    readOnly
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                      : currentGraded?.isCorrect
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/60 border-amber-200 text-slate-800'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold">
                        {readOnly
                          ? `Đáp án đúng: ${currentQuestion.correctOption}`
                          : currentGraded?.isCorrect
                            ? 'Chính xác!'
                            : `Đáp án đúng: ${currentQuestion.correctOption}`}
                      </span>
                      {onOpenAiTutorWithContext && !currentGraded?.isCorrect && (
                        <button
                          type="button"
                          onClick={() => onOpenAiTutorWithContext({
                            questionId: currentQuestion.questionId,
                            questionLatex: currentQuestion.content,
                            studentWrongOption: answers[currentQuestion.questionId] || 'Chưa chọn',
                            correctOption: currentQuestion.correctOption,
                            skillId: currentQuestion.skillId
                          })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          Hỏi Gia sư AI
                        </button>
                      )}
                    </div>
                    <div className="leading-relaxed text-slate-700">
                      <MathText text={currentQuestion.explanation} />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            {questions.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trước
                </button>
                <button
                  type="button"
                  disabled={safeIndex >= questions.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  Tiếp
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
            >
              Đóng
            </button>
            {questions.length > 0 && !submittedResult && !readOnly && (
              <button
                type="button"
                onClick={handleSubmitWorksheet}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-2xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Nộp bài ({answeredCount}/{questions.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
