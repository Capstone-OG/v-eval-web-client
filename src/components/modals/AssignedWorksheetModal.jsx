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
import ExamRichContent from '../curriculum/ExamRichContent';
import { AnswerLetterCircle } from '../student/StationeryDoodles';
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
    <div data-portal="student" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-[#332E28]/50 backdrop-blur-xs overflow-hidden font-sans">
      <div className="relative w-[min(96vw,1220px)] h-[min(90dvh,780px)] min-h-0 bg-[#FFFDF8] rounded-2xl shadow-2xl border-[1.5px] border-[#C9BFAE] overflow-hidden flex flex-col text-[#332E28]">
        {/* Compact Wide Paper Header */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-[#FAF6EC] border-b border-[#E3DAC9] flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-base sm:text-lg font-extrabold text-[#2F2B25] leading-snug truncate max-w-full">
              {displayTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6B6356]">
              <span
                title={worksheet.groupName || ''}
                className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] text-[#225684] border border-[#BFD9F2] font-bold"
              >
                {groupChip}
              </span>
              {questions.length > 0 && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#776F63]" />
                  {durationMins > 0 ? `${durationMins} phút · ` : ''}{questions.length} câu
                </span>
              )}
              {worksheet.className && (
                <span className="truncate max-w-[260px]">· {worksheet.className}</span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng phiếu bài tập"
            className="p-2 rounded-xl border border-[#DDD4C2] bg-white text-[#61594E] hover:text-[#332E28] hover:bg-[#FFF8DD] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile/Tablet Compact Question Strip (< lg only) */}
        {!loading && !loadError && questions.length > 0 && (
          <div className="lg:hidden shrink-0 px-4 py-2 bg-[#F1F8F3] border-b border-[#D6E8DC] flex items-center gap-1.5 overflow-x-auto">
            {questions.map((q, idx) => {
              const isActive = idx === safeIndex;
              const hasAnswer = Boolean(answers[q.questionId]);
              const g = submittedResult?.gradedItems?.[idx];

              let pillTone = 'bg-white text-[#5C5449] border-[#D6CEBE]';
              if (submittedResult) {
                pillTone = g?.isCorrect
                  ? isActive ? 'bg-[#357A5A] text-white border-[#357A5A]' : 'bg-[#DFF2E6] text-[#23573E] border-[#82BE9D]'
                  : isActive ? 'bg-[#C45A4C] text-white border-[#C45A4C]' : 'bg-[#FDF1ED] text-[#A5493D] border-[#E49C8B]';
              } else if (isActive) {
                pillTone = 'bg-[#2F6FA8] text-white border-[#2F6FA8] ring-2 ring-[#B9D8F4]';
              } else if (hasAnswer) {
                pillTone = 'bg-[#DFF2E6] text-[#23573E] border-[#82BE9D]';
              }

              return (
                <button
                  key={q.questionId || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`shrink-0 w-8 h-8 rounded-full border-[1.5px] text-xs font-extrabold transition cursor-pointer tabular-nums ${pillTone}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Horizontal Landscape Split Body */}
        <div className="min-h-0 flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Spacious Question & Answer Sheet */}
          <div ref={questionScrollRef} className="min-w-0 min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 lg:p-7 bg-[#FFFFFF]">
            {loading ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center gap-2.5 text-sm text-[#6B6356]">
                <RefreshCw className="w-6 h-6 animate-spin text-[#2F6FA8]" />
                <span>Đang tải đề bài tập…</span>
              </div>
            ) : loadError ? (
              <div className="p-4 rounded-xl bg-[#FDF1ED] border border-[#F2C0B3] text-[#863B31] text-sm flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#C45A4C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Chưa tải được phiếu bài tập</p>
                  <p className="text-[#A5493D] mt-0.5">{loadError}</p>
                </div>
              </div>
            ) : !currentQuestion ? (
              <div className="p-8 rounded-2xl bg-[#FAF7EE] border border-[#DDD4C2] text-center text-sm text-[#5C5449]">
                Phiếu bài tập này chưa có câu hỏi trong cơ sở dữ liệu.
              </div>
            ) : (
              <div className="space-y-5">
                {submittedResult && (
                  <div className="px-4 py-3 rounded-xl bg-[#ECF6F0] border border-[#B2DEC3] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Award className="w-5 h-5 text-[#357A5A] shrink-0" />
                      <span className="text-sm font-extrabold text-[#1C4332]">
                        Kết quả: {submittedResult.correctCount}/{submittedResult.totalQuestions} câu đúng ({submittedResult.scorePct}%)
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#2B654A]">
                      Đã lưu vào Lịch sử làm bài
                    </span>
                  </div>
                )}

                {/* When a passage exists, use wide 2-column reading + answering split on xl screens */}
                <div className={currentQuestion.passageContent ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start' : 'space-y-5'}>
                  {currentQuestion.passageContent && (
                    <div className="xl:col-span-5 p-4 sm:p-5 rounded-2xl bg-[#F7FBFF] border border-[#C2DBF0] space-y-2.5 xl:max-h-[60vh] overflow-y-auto">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#225684]">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>Ngữ liệu đọc hiểu</span>
                      </div>
                      <div className="text-sm text-[#2F2B25] leading-[1.75] font-sans whitespace-pre-wrap">
                        <ExamRichContent text={currentQuestion.passageContent} />
                      </div>
                      {currentQuestion.passageImageUrl && (
                        <img
                          src={currentQuestion.passageImageUrl}
                          alt="Minh họa ngữ liệu"
                          className="max-h-64 rounded-xl border border-[#DDD4C2] object-contain bg-white p-1.5"
                        />
                      )}
                    </div>
                  )}

                  <div className={currentQuestion.passageContent ? 'xl:col-span-7 space-y-4' : 'space-y-4'}>
                    {/* Question Stem Card */}
                    <div className="p-5 sm:p-6 rounded-2xl bg-[#FFFDF8] border-[1.5px] border-[#DDD4C2] border-l-[4px] border-l-[#3B7CB8] space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-xs font-bold text-[#225684] tabular-nums">
                          Câu {safeIndex + 1} / {questions.length}
                        </span>
                        {currentQuestion.skillName && (
                          <span
                            title={currentQuestion.skillName}
                            className="text-xs font-semibold text-[#5E564B] bg-[#FAF6EC] border border-[#E2D9C8] px-2.5 py-0.5 rounded-lg truncate max-w-[360px]"
                          >
                            {currentQuestion.skillName}
                          </span>
                        )}
                      </div>
                      <div className="text-[15px] sm:text-[16px] font-medium text-[#2E2924] leading-[1.75] font-sans">
                        <MathText text={currentQuestion.content} />
                      </div>
                    </div>

                    {/* Spacious 2-Column Answer Options */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {currentQuestion.options.map((opt) => {
                        const isSelected = answers[currentQuestion.questionId] === opt.key;
                        const showResult = Boolean(submittedResult) || readOnly;
                        const isCorrectAnswer = showResult && opt.key === currentQuestion.correctOption;
                        const isWrongSelected = Boolean(submittedResult) && isSelected && !isCorrectAnswer;

                        let styleClass =
                          'bg-[#FFFFFF] border-[#DDD4C2] hover:border-[#CBBFA8] hover:bg-[#FFFDF8] text-[#332E28]';
                        if (showResult) {
                          if (isCorrectAnswer) {
                            styleClass = 'bg-[#ECF6F0] border-[#5EAD83] text-[#1C4332] font-semibold';
                          } else if (isWrongSelected) {
                            styleClass = 'bg-[#FDF1ED] border-[#E49C8B] text-[#863B31]';
                          } else {
                            styleClass = 'bg-[#FAF7EE]/50 border-[#E6DEC9] text-[#9B9283]';
                          }
                        } else if (isSelected) {
                          styleClass = 'bg-[#FFF9F7] border-[#E4A495] text-[#2F2420] font-semibold shadow-[2px_2px_0_rgba(209,52,42,0.12)]';
                        }

                        const circleState = showResult
                          ? isCorrectAnswer
                            ? isSelected
                              ? 'correct'
                              : 'missed'
                            : isWrongSelected
                              ? 'wrong'
                              : 'idle'
                          : isSelected
                            ? 'selected'
                            : 'idle';

                        return (
                          <button
                            key={opt.key}
                            type="button"
                            aria-pressed={isSelected}
                            disabled={showResult}
                            onClick={() => handleSelectOption(currentQuestion.questionId, opt.key)}
                            className={`group flex items-start gap-3.5 p-4 rounded-xl border-[1.5px] text-left text-sm transition cursor-pointer disabled:cursor-default font-sans ${styleClass}`}
                          >
                            <AnswerLetterCircle
                              letter={opt.key}
                              state={circleState}
                              size="sm"
                              className="mt-0.5"
                            />
                            <span className="flex-1 min-w-0 leading-relaxed pt-0.5 break-words">
                              <MathText text={opt.text} />
                            </span>
                            {showResult && isCorrectAnswer && (
                              <CheckCircle2 className="w-4 h-4 text-[#357A5A] shrink-0 mt-1" />
                            )}
                            {showResult && isWrongSelected && (
                              <XCircle className="w-4 h-4 text-[#C45A4C] shrink-0 mt-1" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Explanation Block */}
                    {(submittedResult || readOnly) && (
                      <div className={`p-4 rounded-2xl border text-sm space-y-2 ${
                        readOnly
                          ? 'bg-[#ECF6F0] border-[#B2DEC3] text-[#1C4332]'
                          : currentGraded?.isCorrect
                            ? 'bg-[#ECF6F0] border-[#B2DEC3] text-[#1C4332]'
                            : 'bg-[#FFF8DD] border-[#F4DC8B] text-[#332E28]'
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
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2F6FA8] hover:bg-[#265C8C] text-white font-bold text-xs cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Hỏi Gia sư AI
                            </button>
                          )}
                        </div>
                        <div className="leading-relaxed text-[#4E473E] text-[13.5px]">
                          <MathText text={currentQuestion.explanation} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Desktop Question Map & Actions Rail */}
          <aside className="hidden lg:flex w-[275px] xl:w-[295px] shrink-0 border-l border-[#E3DAC9] bg-[#FAF6EC]/80 p-5 flex-col justify-between gap-4">
            <div className="space-y-4 min-h-0 flex-1 flex flex-col">
              {/* Progress Summary */}
              <div className="rounded-xl bg-white border border-[#DDD4C2] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#3A352F]">
                  <span>Tiến độ làm bài</span>
                  <span className="text-[#286348] tabular-nums">
                    {answeredCount}/{questions.length} câu
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EFE9DC] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#357A5A] transition-all duration-300"
                    style={{ width: `${questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0}%` }}
                  />
                </div>
              </div>

              {/* OMR Question Grid */}
              {!loading && !loadError && questions.length > 0 && (
                <div className="space-y-2.5 min-h-0 flex-1 flex flex-col">
                  <div className="text-xs font-bold text-[#5E564B]">
                    Danh sách câu hỏi
                  </div>
                  <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-1 py-0.5">
                    {questions.map((q, idx) => {
                      const isActive = idx === safeIndex;
                      const hasAnswer = Boolean(answers[q.questionId]);
                      const g = submittedResult?.gradedItems?.[idx];

                      let pillTone = 'bg-white text-[#5C5449] border-[#D6CEBE] hover:border-[#8ABCE6] hover:bg-[#EEF6FD]';
                      if (submittedResult) {
                        pillTone = g?.isCorrect
                          ? isActive
                            ? 'bg-[#357A5A] text-white border-[#357A5A]'
                            : 'bg-[#DFF2E6] text-[#23573E] border-[#82BE9D]'
                          : isActive
                            ? 'bg-[#C45A4C] text-white border-[#C45A4C]'
                            : 'bg-[#FDF1ED] text-[#A5493D] border-[#E49C8B]';
                      } else if (isActive) {
                        pillTone = 'bg-[#2F6FA8] text-white border-[#2F6FA8] ring-2 ring-[#B9D8F4]';
                      } else if (hasAnswer) {
                        pillTone = 'bg-[#DFF2E6] text-[#23573E] border-[#82BE9D]';
                      }

                      return (
                        <button
                          key={q.questionId || idx}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`h-9 rounded-xl border-[1.5px] text-xs font-extrabold transition cursor-pointer tabular-nums ${pillTone}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact Legend */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 border-t border-dashed border-[#DDD4C2] text-[11px] font-medium text-[#6B6356]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2F6FA8]" /> Đang xem
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#DFF2E6] border border-[#82BE9D]" /> Đã chọn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-white border border-[#D6CEBE]" /> Chưa làm
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Rail Action Stack */}
            <div className="space-y-2.5 pt-3 border-t border-[#E3DAC9]">
              {questions.length > 1 && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] text-xs font-bold text-[#4E473E] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={safeIndex >= questions.length - 1}
                    onClick={() => setActiveIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] text-xs font-bold text-[#4E473E] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  >
                    Câu tiếp
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {questions.length > 0 && !submittedResult && !readOnly && (
                <button
                  type="button"
                  onClick={handleSubmitWorksheet}
                  className="student-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-extrabold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Nộp bài ({answeredCount}/{questions.length})
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] text-xs font-bold text-[#5C5449] cursor-pointer"
              >
                Đóng phiếu bài tập
              </button>
            </div>
          </aside>
        </div>

        {/* Mobile/Tablet Footer (< lg only) */}
        <div className="lg:hidden shrink-0 px-4 py-3 bg-[#FAF6EC] border-t border-[#E3DAC9] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {questions.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={safeIndex === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] text-xs font-bold text-[#4E473E] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trước
                </button>
                <button
                  type="button"
                  disabled={safeIndex >= questions.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] text-xs font-bold text-[#4E473E] disabled:opacity-40 cursor-pointer disabled:cursor-default"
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
              className="px-3.5 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] text-xs font-bold text-[#5C5449] cursor-pointer"
            >
              Đóng
            </button>
            {questions.length > 0 && !submittedResult && !readOnly && (
              <button
                type="button"
                onClick={handleSubmitWorksheet}
                className="student-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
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
