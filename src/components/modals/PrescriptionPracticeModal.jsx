import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  Bot,
  Award,
  RefreshCw,
  Target,
  TrendingUp
} from 'lucide-react';
import MathText from '../common/MathText';
import { AnswerLetterCircle } from '../student/StationeryDoodles';
import { makeQuestionDragProps } from '../../utils/aiQuestionDrag';
import { practiceService } from '../../services/practiceService';
import { toast } from '../../context/ToastContext';

function formatDifficultyLabel(difficultyB) {
  const b = Number(difficultyB ?? 0.35);
  if (b < 0.25) return 'Mức độ: Cơ bản';
  if (b <= 0.6) return 'Mức độ: Vận dụng';
  return 'Mức độ: Nâng cao';
}

export default function PrescriptionPracticeModal({
  isOpen,
  onClose,
  prescription,
  studentId,
  onRemedySuccess,
  onOpenAiTutorWithContext
}) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [timeMap, setTimeMap] = useState({});
  const [result, setResult] = useState(null);

  const questionStartRef = useRef(Date.now());

  const patternId = prescription?.patternId || prescription?.pattern_id || 'PAT_TOAN_LOGIC_01';
  const patternName =
    prescription?.patternName || prescription?.pattern_name || 'Chuyên đề ôn tập trọng tâm';
  const deltaScore = Number(prescription?.deltaScore ?? prescription?.delta_score ?? 25);

  const loadSession = async () => {
    setLoading(true);
    setResult(null);
    setCurrentIdx(0);
    setAnswersMap({});
    setTimeMap({});
    questionStartRef.current = Date.now();
    try {
      const data = await practiceService.getPrescriptionPracticeSession(patternId, studentId);
      setSession(data);
    } catch (err) {
      toast.error(err?.message || 'Không thể tải bài luyện tập lúc này.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && patternId) {
      loadSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, patternId, studentId]);

  if (!isOpen) return null;

  const questions = session?.questions || [];
  const activeQuestion = questions[currentIdx] || null;
  const answeredCount = Object.keys(answersMap).length;

  const recordElapsedForActive = () => {
    if (!activeQuestion) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
    setTimeMap((prev) => ({
      ...prev,
      [activeQuestion.questionId]: (prev[activeQuestion.questionId] || 0) + elapsedSec
    }));
    questionStartRef.current = Date.now();
  };

  const handleSelectOption = (optionId) => {
    if (!activeQuestion || result) return;
    setAnswersMap((prev) => ({
      ...prev,
      [activeQuestion.questionId]: optionId
    }));
  };

  const handleNavigate = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= questions.length) return;
    recordElapsedForActive();
    setCurrentIdx(nextIdx);
  };

  const handleSubmitSession = async () => {
    if (questions.length === 0 || submitting) return;
    const elapsedNow = activeQuestion
      ? Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000))
      : 10;
    recordElapsedForActive();
    setSubmitting(true);

    try {
      const formattedAnswers = questions.map((q) => ({
        questionId: q.questionId,
        selectedOption: answersMap[q.questionId] || 'A',
        timeSpentSeconds:
          (timeMap[q.questionId] || 0) + (q.questionId === activeQuestion?.questionId ? elapsedNow : 15)
      }));

      const res = await practiceService.submitPrescriptionPracticeSession(
        patternId,
        {
          sessionId: session?.sessionId,
          answers: formattedAnswers
        },
        studentId
      );

      setResult(res);

      // Lưu vào Lịch sử làm bài (tab Phiếu bài tập) để học sinh xem lại câu đúng/sai, đáp án & lời giải
      try {
        const resultByQId = new Map(
          (res?.questionResults || res?.question_results || []).map((qr) => [
            String(qr.questionId || qr.question_id || '').toLowerCase(),
            qr
          ])
        );
        const keyMap = res?.questionKeyMap || {};
        const reviewedQuestions = questions.map((q, idx) => {
          const selected = answersMap[q.questionId] || 'A';
          const qRes = resultByQId.get(String(q.questionId || '').toLowerCase());
          const correct = qRes?.correctOption || qRes?.correct_option || keyMap[q.questionId] || null;
          const isCorrect = qRes
            ? Boolean(qRes.isCorrect ?? qRes.is_correct)
            : (correct ? String(selected).toUpperCase() === String(correct).toUpperCase() : false);
          const explanation = qRes?.explanation || q.explanation || '';
          return {
            questionId: q.questionId,
            questionOrder: idx + 1,
            content: q.content,
            options: (q.options || []).map((o) => ({
              optionId: o.optionId,
              content: o.content
            })),
            chosen: selected,
            selectedOption: selected,
            correct,
            correctOption: correct,
            isCorrect,
            explanation,
            timeSpentSeconds:
              (timeMap[q.questionId] || 0) + (q.questionId === activeQuestion?.questionId ? elapsedNow : 15)
          };
        });
        practiceService.saveSubmissionToHistory({
          id: `knapsack_${patternId}_${Date.now()}`,
          studentId,
          examId: session?.sessionId || patternId,
          title: `Bài luyện bù điểm: ${patternName} (${res?.correctCount ?? 0}/${res?.totalQuestions ?? questions.length} câu)`,
          examType: 'KNAPSACK_PRACTICE',
          completedAt: new Date().toISOString(),
          totalCorrect: res?.correctCount ?? 0,
          totalQuestions: res?.totalQuestions ?? questions.length,
          reviewedQuestions
        });
      } catch {
        // Non-blocking local history save
      }

      if (res?.isMastered) {
        try {
          confetti({
            particleCount: 90,
            spread: 70,
            origin: { y: 0.6 }
          });
        } catch {
          // Ignore canvas-confetti errors in headless environments
        }
        toast.success(
          `Tuyệt vời! Bạn đã hoàn thành chủ đề này và tích lũy thêm +${res?.pointsRecovered || deltaScore} điểm dự kiến!`
        );
        if (onRemedySuccess) onRemedySuccess(res);
      } else {
        toast.warning(
          'Bạn cần làm đúng ít nhất 2/3 số câu để hoàn thành chủ đề. Hãy xem lại câu sai cùng Gia sư AI nhé!'
        );
      }
    } catch (err) {
      toast.error(err?.message || 'Lỗi khi nộp bài luyện tập.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAskTutorOnQuestion = (q) => {
    if (!onOpenAiTutorWithContext) return;
    const chosen = answersMap[q.questionId] || 'A';
    const correctKey = result?.questionKeyMap?.[q.questionId] || null;
    const optionsDict = {};
    (q.options || []).forEach((opt) => {
      optionsDict[opt.optionId] = opt.content;
    });

    onOpenAiTutorWithContext({
      questionId: q.questionId,
      skillId: prescription?.skillId || prescription?.skill_id || null,
      skill: patternName,
      question: q.content,
      options: optionsDict,
      studentWrongOption: chosen,
      correctOption: correctKey
    });
  };

  return (
    <div data-portal="student" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-[#332E28]/50 backdrop-blur-xs animate-fade font-sans">
      <div className="bg-[#FFFDF8] rounded-2xl border-[1.5px] border-[#C9BFAE] shadow-2xl w-[min(96vw,1120px)] h-[min(88dvh,740px)] min-h-0 flex flex-col overflow-hidden text-[#332E28]">
        {/* Compact Wide Paper Header */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-[#FAF6EC] border-b border-[#E3DAC9] flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-[#2F2B25] truncate max-w-full">{patternName}</h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-[#FFF6CC] border border-[#E4CB7E] text-[#7A5316] text-[11px] font-bold flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Luyện tập tăng điểm nhanh
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-[#ECF6F0] border border-[#A7D4BC] text-[#225C41] text-[11px] font-bold tabular-nums">
                Mục tiêu: +{session?.targetDeltaScore ?? deltaScore}đ
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-[#DDD4C2] hover:bg-[#FFF8DD] text-[#61594E] hover:text-[#332E28] transition-all shrink-0 cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 bg-white">
            <RefreshCw className="w-8 h-8 text-[#2F6FA8] animate-spin" />
            <div className="text-sm font-extrabold text-[#332E28]">
              Đang chuẩn bị bộ câu hỏi ôn tập...
            </div>
            <p className="text-xs text-[#6B6356]">
              Hệ thống đang chọn các câu hỏi vừa sức giúp bạn nắm chắc chủ đề này
            </p>
          </div>
        ) : result ? (
          /* POST-SUBMISSION RESULT — Wide Horizontal Layout */
          <>
            <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5 bg-white">
              <div
                className={`p-5 rounded-2xl border-[1.5px] ${
                  result.isMastered
                    ? 'bg-[#ECF6F0] border-[#8EC2A5]'
                    : 'bg-[#FFF8DD] border-[#E7C462]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                        result.isMastered
                          ? 'bg-[#357A5A] text-white'
                          : 'bg-[#BD8B2B] text-white'
                      }`}
                    >
                      {result.isMastered ? <Award className="w-6 h-6" /> : <Target className="w-6 h-6" />}
                    </div>
                    <div>
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          result.isMastered ? 'text-[#2B654A]' : 'text-[#825A18]'
                        }`}
                      >
                        {result.isMastered
                          ? 'Đã nắm vững chủ đề · Hoàn thành mục tiêu'
                          : 'Cần ôn thêm để nắm chắc chủ đề'}
                      </span>
                      <h4 className="text-lg font-extrabold text-[#332E28] mt-0.5 tabular-nums">
                        Đúng {result.correctCount}/{result.totalQuestions} câu (
                        {Math.round((result.accuracy || 0) * 100)}%)
                      </h4>
                      <p className="text-xs text-[#5C5449] mt-1 leading-relaxed">
                        {result.isMastered
                          ? 'Chúc mừng bạn đã vượt qua bài luyện tập và cải thiện điểm dự kiến!'
                          : 'Xem lại các câu chưa đúng bên dưới hoặc hỏi Gia sư AI để hiểu rõ cách giải.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 shrink-0">
                    <div className="p-3 rounded-xl bg-white border border-[#DDD4C2] text-center">
                      <div className="text-[11px] font-bold text-[#776F63]">Độ nắm vững</div>
                      <div className="text-sm font-extrabold tabular-nums text-[#2F6FA8] mt-0.5 flex items-center justify-center gap-1">
                        <span>{Math.round((result.previousMasteryPlt || 0.42) * 100)}%</span>
                        <TrendingUp className="w-3.5 h-3.5 text-[#357A5A]" />
                        <span className="text-[#357A5A]">
                          {Math.round((result.newMasteryPlt || 0.75) * 100)}%
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-[#DDD4C2] text-center">
                      <div className="text-[11px] font-bold text-[#776F63]">Điểm cộng thêm</div>
                      <div className="text-sm font-extrabold tabular-nums text-[#357A5A] mt-0.5">
                        +{result.pointsRecovered || 0}đ
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2-Column Question-by-Question Review */}
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-[#4E473E] uppercase tracking-wider">
                  Xem lại chi tiết từng câu
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {questions.map((q, idx) => {
                    const chosen = answersMap[q.questionId] || 'A';
                    const knownCorrect = result?.questionKeyMap?.[q.questionId] || null;
                    const isCorrect = knownCorrect ? chosen === knownCorrect : null;

                    return (
                      <div
                        key={q.questionId}
                        {...makeQuestionDragProps({
                          questionId: q.questionId,
                          skill: prescription?.patternName || prescription?.skillName || session?.skillName || 'Luyện tập bổ trợ',
                          skillId: prescription?.skillId || prescription?.skill_id || session?.skillId || null,
                          question: q.content || '',
                          options: (q.options || []).map((o) => `${o.optionId}. ${o.content}`),
                          selectedWrong: isCorrect === false ? chosen : undefined,
                          correctOption: knownCorrect || undefined,
                        })}
                        className="p-4 rounded-2xl border border-[#DDD4C2] bg-[#FAF7EE]/70 space-y-2.5 cursor-grab active:cursor-grabbing flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-[#225684] text-xs font-bold">
                                Câu {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-[#4E473E]">
                                Chọn: <strong className="text-[#265C8C]">{chosen}</strong>
                                {knownCorrect ? (
                                  <>
                                    {' '}· Đúng: <strong className="text-[#2B654A]">{knownCorrect}</strong>
                                  </>
                                ) : null}
                              </span>
                              {isCorrect === true && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2B654A]">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Đúng
                                </span>
                              )}
                              {isCorrect === false && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C45A4C]">
                                  <XCircle className="w-3.5 h-3.5" /> Xem lại
                                </span>
                              )}
                            </div>

                            {onOpenAiTutorWithContext && (
                              <button
                                type="button"
                                onClick={() => handleAskTutorOnQuestion(q)}
                                className="px-2.5 py-1 rounded-xl bg-[#EEF6FD] hover:bg-[#DCECFB] border border-[#9EC5E8] text-[#225684] text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                              >
                                <Bot className="w-3.5 h-3.5 text-[#2F6FA8]" />
                                <span>Gia sư AI</span>
                              </button>
                            )}
                          </div>

                          <div className="text-xs sm:text-sm text-[#332E28] leading-relaxed bg-white p-3.5 rounded-xl border border-[#E3DAC9] font-sans">
                            <MathText text={q.content} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="shrink-0 px-6 py-3.5 bg-[#FAF6EC] border-t border-[#E3DAC9] flex flex-wrap items-center justify-between gap-3">
              {!result.isMastered ? (
                <button
                  type="button"
                  onClick={loadSession}
                  className="student-btn-yellow px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Làm bộ câu hỏi khác</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-[#2B654A] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Đã cập nhật trực tiếp vào điểm dự kiến của bạn!
                </span>
              )}

              <button
                type="button"
                onClick={onClose}
                className="student-btn-primary px-5 py-2 text-xs font-bold ml-auto cursor-pointer"
              >
                Hoàn tất &amp; Quay lại
              </button>
            </div>
          </>
        ) : activeQuestion ? (
          /* ACTIVE PRACTICE RUNNER — Wide Horizontal 2-Column Split */
          <div className="min-h-0 flex-1 flex flex-col lg:flex-row overflow-hidden">
            {/* Left Spacious Question + 2-Column Options */}
            <div className="min-w-0 min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 lg:p-7 space-y-5 bg-white">
              <div
                {...makeQuestionDragProps({
                  questionId: activeQuestion.questionId,
                  skill: prescription?.patternName || prescription?.skillName || session?.skillName || 'Luyện tập bổ trợ',
                  skillId: prescription?.skillId || prescription?.skill_id || session?.skillId || null,
                  question: activeQuestion.content || '',
                  options: (activeQuestion.options || []).map((o) => `${o.optionId}. ${o.content}`),
                })}
                className="p-5 sm:p-6 rounded-2xl bg-[#FFFDF8] border-[1.5px] border-[#DDD4C2] border-l-[4px] border-l-[#3B7CB8] space-y-2.5 cursor-grab active:cursor-grabbing font-sans"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-xs font-bold text-[#225684] tabular-nums">
                    Câu {currentIdx + 1} / {questions.length}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[#FAF6EC] text-[#5E564B] border border-[#DDD4C2]">
                    {formatDifficultyLabel(activeQuestion.difficultyB)}
                  </span>
                </div>
                <div className="text-[15px] sm:text-[16px] text-[#2E2924] font-medium leading-[1.75]">
                  <MathText text={activeQuestion.content} />
                </div>
              </div>

              {/* 2-Column Options Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(activeQuestion.options || []).map((opt) => {
                  const isSelected = answersMap[activeQuestion.questionId] === opt.optionId;
                  return (
                    <button
                      key={opt.optionId}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectOption(opt.optionId)}
                      className={`group w-full text-left p-4 rounded-xl border-[1.5px] transition-all flex items-start gap-3.5 cursor-pointer font-sans ${
                        isSelected
                          ? 'border-[#E4A495] bg-[#FFF9F7] text-[#2F2420] font-semibold shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                          : 'border-[#DDD4C2] bg-white hover:border-[#CBBFA8] hover:bg-[#FFFDF8] text-[#332E28]'
                      }`}
                    >
                      <AnswerLetterCircle
                        letter={opt.optionId}
                        state={isSelected ? 'selected' : 'idle'}
                        size="sm"
                        className="mt-0.5"
                      />
                      <div className="text-sm leading-relaxed pt-0.5 flex-1 min-w-0 break-words">
                        <MathText text={opt.content} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Desktop Question Map & Controls */}
            <aside className="w-full lg:w-[275px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#E3DAC9] bg-[#FAF6EC]/85 p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="rounded-xl bg-white border border-[#DDD4C2] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#3A352F]">
                    <span>Tiến độ làm bài</span>
                    <span className="text-[#286348] tabular-nums">{answeredCount}/{questions.length} câu</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE9DC] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#357A5A] transition-all duration-300"
                      style={{ width: `${questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B6356] pt-0.5">
                    <Clock className="w-3.5 h-3.5 text-[#2F6FA8]" />
                    <span>Gợi ý: {session?.suggestedDurationMinutes || 12} phút</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#5E564B]">Danh sách câu hỏi</div>
                  <div className="grid grid-cols-5 gap-2">
                    {questions.map((q, idx) => {
                      const isAnswered = Boolean(answersMap[q.questionId]);
                      const isCurrent = idx === currentIdx;
                      return (
                        <button
                          key={q.questionId}
                          type="button"
                          onClick={() => handleNavigate(idx)}
                          className={`h-9 rounded-xl text-xs font-extrabold transition-all border-[1.5px] cursor-pointer tabular-nums ${
                            isCurrent
                              ? 'bg-[#2F6FA8] text-white border-[#2F6FA8] ring-2 ring-[#B9D8F4]'
                              : isAnswered
                                ? 'bg-[#DFF2E6] text-[#23573E] border-[#82BE9D]'
                                : 'bg-white text-[#5C5449] border-[#D6CEBE] hover:bg-[#EEF6FD]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#E3DAC9]">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigate(currentIdx - 1)}
                    disabled={currentIdx === 0}
                    className="px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] disabled:opacity-40 text-xs font-bold text-[#4E473E] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Câu trước</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate(currentIdx + 1)}
                    disabled={currentIdx >= questions.length - 1}
                    className="px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FFF8DD] disabled:opacity-40 text-xs font-bold text-[#4E473E] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Câu tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSubmitSession}
                  disabled={submitting || answeredCount === 0}
                  className="student-btn-primary w-full px-4 py-2.5 disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang chấm bài...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Nộp bài ({answeredCount}/{questions.length})</span>
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-10 text-sm text-[#6B6356] bg-white">
            Không tìm thấy câu hỏi cho chủ đề này.
          </div>
        )}
      </div>
    </div>
  );
}
