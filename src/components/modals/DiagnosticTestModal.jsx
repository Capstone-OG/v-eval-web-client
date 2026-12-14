import React, { useState, useEffect } from 'react';
import { Target, ArrowRight, X, Sparkles, Award, RefreshCw } from 'lucide-react';
import MathText from '../common/MathText';
import { AnswerLetterCircle } from '../student/StationeryDoodles';
import { contentService } from '../../services/contentService';
import { tokenStorage } from '../../services/apiClient';

export default function DiagnosticTestModal({ isOpen, onClose, onCompleteTest }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [isCalculated, setIsCalculated] = useState(false);
  const [calculatedTheta, setCalculatedTheta] = useState(0);
  const [calculatedClass, setCalculatedClass] = useState('Lớp Tăng Tốc (Acceleration)');

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    setLoading(true);
    setCurrentStep(0);
    setSelectedAnswers({});
    setIsCalculated(false);

    contentService
      .getExamDetail('11111111-1111-1111-1111-111111111111')
      .then((res) => {
        if (!isMounted) return;
        const single = Array.isArray(res?.single_questions) ? res.single_questions : [];
        const mapped = single.slice(0, 10).map((q, idx) => {
          const opts =
            q.options && typeof q.options === 'object' && !Array.isArray(q.options)
              ? [q.options.A || '', q.options.B || '', q.options.C || '', q.options.D || '']
              : q.options || [];
          return {
            id: q.question_id || q.questionId || `q_${idx + 1}`,
            domain: q.domain_name || 'Khảo thí ĐGNL',
            skill: q.suggested_skill_name || q.suggestedSkillName || 'Kỹ năng chuẩn hóa',
            difficulty: q.difficulty_level || q.difficultyLevel || 2,
            question: q.content || q.text || '',
            options: opts,
            correctOption: (q.correct_option || q.correctOption || 'A').trim().toUpperCase()
          };
        });
        setQuestions(mapped);
      })
      .catch(() => {
        if (isMounted) setQuestions([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const currentUser = tokenStorage.getUser();
  const currentQ = questions[currentStep];

  const handleSelectOption = (optIdx) => {
    if (!currentQ) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
  };

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      const correctCount = questions.filter((q) => {
        const chosenIdx = selectedAnswers[q.id];
        const chosenLetter = ['A', 'B', 'C', 'D'][chosenIdx] || '';
        return chosenLetter === q.correctOption;
      }).length;
      const ratio = questions.length > 0 ? correctCount / questions.length : 0;
      const theta = Number(((ratio - 0.5) * 4).toFixed(2));
      setCalculatedTheta(theta);
      setCalculatedClass(
        theta >= 0.5
          ? 'Lớp Bứt Phá (Theta 0 >= +0.5)'
          : theta <= -0.5
            ? 'Lớp Nền Tảng (Theta 0 <= -0.5)'
            : 'Lớp Tăng Tốc (-0.5 < Theta 0 < +0.5)'
      );
      setIsCalculated(true);
    }
  };

  const handleFinish = () => {
    if (onCompleteTest) onCompleteTest();
    onClose();
  };

  return (
    <div data-portal="student" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#332E28]/50 backdrop-blur-xs animate-fade-in font-sans">
      <div className="relative w-[min(95vw,1000px)] max-h-[88dvh] bg-[#FFFDF8] rounded-2xl shadow-2xl border-[1.5px] border-[#C9BFAE] overflow-hidden flex flex-col text-[#332E28]">
        {/* Paper Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[#E3DAC9] bg-[#FAF6EC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF6FD] border border-[#B9D8F4] flex items-center justify-center text-[#2F6FA8] shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#2F2B25] leading-snug">
                Bài đánh giá năng lực đầu vào
              </h2>
              <p className="text-xs text-[#6B6356] font-medium">
                Đo lường năng lực nền tảng và gợi ý lộ trình học phù hợp
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 text-[#61594E] hover:text-[#332E28] bg-white border border-[#DDD4C2] hover:bg-[#FFF8DD] rounded-xl transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-white">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <RefreshCw className="w-6 h-6 text-[#2F6FA8] animate-spin mx-auto" />
              <div className="text-xs font-bold text-[#5C5449]">
                Đang tải bộ câu hỏi khảo sát...
              </div>
            </div>
          ) : questions.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="text-xs font-bold text-[#5C5449]">
                Chưa tải được câu hỏi. Vui lòng mở mục Đánh giá đầu vào để làm đề đầy đủ.
              </div>
              <button
                type="button"
                onClick={onClose}
                className="student-btn-primary px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          ) : !isCalculated ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
              {/* Left Spacious Question & 2-Col Options */}
              <div className="lg:col-span-8 p-6 space-y-5">
                <div className="p-5 bg-[#FFFDF8] rounded-2xl border-[1.5px] border-[#DDD4C2] border-l-[4px] border-l-[#3B7CB8] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-xs font-bold text-[#225684] tabular-nums">
                      Câu {currentStep + 1} / {questions.length}
                    </span>
                    <span className="text-xs font-semibold text-[#6B6356]">
                      Chuyên đề: <strong className="text-[#2F2B25]">{currentQ.skill}</strong>
                    </span>
                  </div>
                  <h3 className="text-[15px] sm:text-[16px] font-semibold text-[#2E2924] leading-[1.7]">
                    <MathText text={currentQ.question} />
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentQ.options.map((opt, idx) => {
                    const isSelected = selectedAnswers[currentQ.id] === idx;
                    const letter = ['A', 'B', 'C', 'D'][idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectOption(idx)}
                        className={`group w-full p-4 rounded-xl text-left text-sm font-medium transition-all flex items-start gap-3.5 border-[1.5px] cursor-pointer ${
                          isSelected
                            ? 'bg-[#FFF9F7] border-[#E4A495] text-[#2F2420] font-semibold shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                            : 'bg-white border-[#DDD4C2] text-[#332E28] hover:border-[#CBBFA8] hover:bg-[#FFFDF8]'
                        }`}
                      >
                        <AnswerLetterCircle
                          letter={letter}
                          state={isSelected ? 'selected' : 'idle'}
                          size="sm"
                          className="mt-0.5"
                        />
                        <span className="flex-1 leading-relaxed pt-0.5"><MathText text={opt} /></span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Progress & Action Rail */}
              <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E3DAC9] bg-[#FAF6EC]/80 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="rounded-xl bg-white border border-[#DDD4C2] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#3A352F]">
                      <span>Tiến độ khảo sát</span>
                      <span className="text-[#2F6FA8] tabular-nums">{currentStep + 1}/{questions.length}</span>
                    </div>
                    <div className="w-full bg-[#EFE9DC] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#357A5A] h-full rounded-full transition-all"
                        style={{ width: `${((currentStep + 1) / questions.length) * 100}%` }}
                      />
                    </div>
                    <div className="text-xs font-semibold text-[#225684] pt-1">
                      Miền hiện tại: {currentQ.domain}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedAnswers[currentQ.id] === undefined}
                  onClick={handleNext}
                  className="student-btn-primary w-full py-3 px-4 disabled:opacity-50 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{currentStep < questions.length - 1 ? 'Câu tiếp theo' : 'Hoàn tất & Xem kết quả'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Results Screen — Horizontal 2-Column Summary */
            <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center animate-fade-in">
              <div className="md:col-span-5 text-center space-y-3 p-5 rounded-2xl bg-[#ECF6F0] border-[1.5px] border-[#A7D4BC]">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white border border-[#8EC2A5] text-[#357A5A] flex items-center justify-center">
                  <Award className="w-7 h-7" />
                </div>
                <span className="inline-block px-3 py-1 bg-white text-[#225C41] text-xs font-bold rounded-full border border-[#A7D4BC]">
                  Hoàn thành bài đánh giá
                </span>
                <h3 className="text-2xl font-extrabold tabular-nums text-[#1D523A]">
                  Chỉ số: {calculatedTheta >= 0 ? `+${calculatedTheta}` : calculatedTheta}
                </h3>
                <p className="text-xs text-[#2B654A]">
                  Kết quả đã được đồng bộ vào hồ sơ học tập của bạn.
                </p>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div className="p-5 bg-[#EEF6FD] border border-[#B9D8F4] rounded-2xl space-y-2.5 text-xs sm:text-sm">
                  <div className="font-bold text-[#225684] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#2F6FA8]" />
                    <span>Gợi ý xếp lớp học</span>
                  </div>
                  <div className="text-[#35302A]">
                    • Nhóm gợi ý: <strong className="text-[#1D4E7B]">{calculatedClass}</strong>
                  </div>
                  <div className="text-[#35302A]">
                    • Cơ sở đăng ký: <strong className="text-[#2F2B25]">{currentUser?.campusName || 'Hệ thống V-Eval'}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleFinish}
                  className="student-btn-primary w-full py-3 px-5 font-bold text-sm cursor-pointer"
                >
                  Vào trang tổng quan ngay
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
