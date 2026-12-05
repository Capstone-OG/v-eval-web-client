import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  FileText,
  CheckCircle2,
  XCircle,
  Sparkles,
  BookOpen,
  Clock,
  Award,
  RefreshCw,
  AlertCircle,
  Send
} from 'lucide-react';
import { contentService } from '../../services/contentService';
import { practiceService } from '../../services/practiceService';
import MathText from '../common/MathText';
import {
  extractWorksheetQuestions,
  gradeWorksheetSubmission,
  markWorksheetCompleted
} from '../../utils/assignedWorksheet';

export default function AssignedWorksheetModal({
  isOpen,
  worksheet,
  studentId,
  onClose,
  onCompleted,
  onOpenAiTutorWithContext
}) {
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [examDetail, setExamDetail] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submittedResult, setSubmittedResult] = useState(null);

  const worksheetId = worksheet?.assignedWorksheetId || null;

  useEffect(() => {
    if (!isOpen || !worksheetId) return;
    let active = true;

    const loadExam = async () => {
      setLoading(true);
      setLoadError('');
      setExamDetail(null);
      setAnswers({});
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

  if (!isOpen || !worksheet) return null;

  const handleSelectOption = (questionId, key) => {
    if (submittedResult) return;
    setAnswers((prev) => ({ ...prev, [questionId]: key }));
  };

  const handleSubmitWorksheet = () => {
    if (questions.length === 0) return;
    const result = gradeWorksheetSubmission(questions, answers);
    setSubmittedResult(result);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 text-white flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 border border-white/25">
                <FileText className="w-3.5 h-3.5" />
                Phiếu bài tập nhóm vi mô
              </span>
              {worksheet.groupName && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/30 border border-blue-300/30 truncate max-w-xs">
                  {worksheet.groupName}
                </span>
              )}
              {(examDetail?.durationMinutes || examDetail?.duration_minutes) > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15">
                  <Clock className="w-3 h-3" />
                  {examDetail.durationMinutes || examDetail.duration_minutes} phút · {questions.length || examDetail.totalQuestions || examDetail.total_questions} câu
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black leading-snug">
              {worksheet.assignedWorksheetTitle || examDetail?.title || 'Phiếu bài tập củng cố'}
            </h2>
            {(worksheet.focusArea || (worksheet.commonWeakSkillNames || []).length > 0) && (
              <p className="text-xs text-blue-100/90">
                Trọng tâm: {(worksheet.commonWeakSkillNames || []).join(' · ') || worksheet.focusArea}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng phiếu bài tập"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/70">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-slate-600">
              <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
              <span>Đang tải đề bài tập thật từ ngân hàng đề…</span>
            </div>
          ) : loadError ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Chưa tải được phiếu bài tập</p>
                <p className="text-xs text-rose-700">{loadError}</p>
              </div>
            </div>
          ) : questions.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-600">
              Phiếu bài tập này chưa có câu hỏi trong cơ sở dữ liệu.
            </div>
          ) : (
            <>
              {submittedResult && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Kết quả hoàn thành phiếu bài tập
                      </p>
                      <p className="text-xl font-black text-slate-900">
                        {submittedResult.correctCount}/{submittedResult.totalQuestions} câu đúng ({submittedResult.scorePct}%)
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    Đã lưu vào Lịch sử làm bài
                  </span>
                </div>
              )}

              {questions.map((q, idx) => {
                const chosen = answers[q.questionId] || '';
                const prevPassage = idx > 0 ? questions[idx - 1].passageContent : '';
                const showPassage = Boolean(q.passageContent && q.passageContent !== prevPassage);
                const graded = submittedResult?.gradedItems[idx];

                return (
                  <div key={q.questionId || idx} className="space-y-3">
                    {showPassage && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-800">
                          <BookOpen className="w-4 h-4 text-blue-600" />
                          <span>Ngữ liệu đọc hiểu</span>
                        </div>
                        <div className="text-sm text-slate-800 leading-relaxed">
                          <MathText text={q.passageContent} />
                        </div>
                        {q.passageImageUrl && (
                          <img
                            src={q.passageImageUrl}
                            alt="Minh họa ngữ liệu"
                            className="max-h-64 rounded-xl border border-blue-200 object-contain bg-white p-1"
                          />
                        )}
                      </div>
                    )}

                    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-extrabold">
                          Câu {idx + 1} / {questions.length}
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 rounded-full">
                          {q.skillName} · Bloom {q.difficultyLevel}
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                        <MathText text={q.content} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt) => {
                          const isSelected = chosen === opt.key;
                          const isCorrectAnswer = submittedResult && opt.key === q.correctOption;
                          const isWrongSelected = submittedResult && isSelected && !isCorrectAnswer;

                          let styleClass =
                            'bg-slate-50/80 border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
                          if (submittedResult) {
                            if (isCorrectAnswer) {
                              styleClass = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                            } else if (isWrongSelected) {
                              styleClass = 'bg-rose-50 border-rose-400 text-rose-900';
                            } else {
                              styleClass = 'bg-slate-50/50 border-slate-200/70 text-slate-500';
                            }
                          } else if (isSelected) {
                            styleClass = 'bg-blue-50 border-blue-600 text-blue-950 ring-2 ring-blue-500/15';
                          }

                          return (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={Boolean(submittedResult)}
                              onClick={() => handleSelectOption(q.questionId, opt.key)}
                              className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs sm:text-sm transition cursor-pointer disabled:cursor-default ${styleClass}`}
                            >
                              <span className="w-6 h-6 rounded-lg bg-white border border-slate-300 font-black text-xs flex items-center justify-center shrink-0">
                                {opt.key}
                              </span>
                              <span className="flex-1 leading-relaxed">
                                <MathText text={opt.text} />
                              </span>
                              {submittedResult && isCorrectAnswer && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              )}
                              {submittedResult && isWrongSelected && (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {submittedResult && (
                        <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                          graded?.isCorrect
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                            : 'bg-amber-50/70 border-amber-200 text-slate-800'
                        }`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold">
                              {graded?.isCorrect
                                ? 'Chính xác!'
                                : `Đáp án đúng: ${q.correctOption}`}
                            </span>
                            {onOpenAiTutorWithContext && !graded?.isCorrect && (
                              <button
                                type="button"
                                onClick={() => onOpenAiTutorWithContext({
                                  questionId: q.questionId,
                                  questionLatex: q.content,
                                  studentWrongOption: chosen || 'Chưa chọn',
                                  correctOption: q.correctOption,
                                  skillId: q.skillId
                                })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                <Sparkles className="w-3 h-3" />
                                Hỏi Gia sư AI
                              </button>
                            )}
                          </div>
                          <div className="leading-relaxed text-slate-700">
                            <MathText text={q.explanation} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-600">
            {questions.length > 0
              ? submittedResult
                ? `Đã chấm xong ${submittedResult.correctCount}/${submittedResult.totalQuestions} câu`
                : `Đã chọn ${answeredCount}/${questions.length} câu`
              : ''}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Đóng
            </button>
            {questions.length > 0 && !submittedResult && (
              <button
                type="button"
                onClick={handleSubmitWorksheet}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Nộp phiếu bài tập ({answeredCount}/{questions.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

