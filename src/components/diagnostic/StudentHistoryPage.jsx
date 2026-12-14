import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import DiagnosticAssessmentPage from './DiagnosticAssessmentPage';
import MockExamHistoryTab from './MockExamHistoryTab';
import AttemptAnswerReviewList from '../common/AttemptAnswerReviewList';
import { practiceService } from '../../services/practiceService';
import { contentService } from '../../services/contentService';
import { PaperclipDoodle, PencilSquiggle } from '../student/StationeryDoodles';

const CATEGORIES = [
  { id: 'diagnostic', label: 'Đầu vào' },
  { id: 'practice', label: 'Phiếu bài tập' },
  { id: 'mock', label: 'Thi thử' }
];

const CATEGORY_META = {
  diagnostic: {
    title: 'Bài kiểm tra đầu vào',
    subtitle: 'Kết quả đánh giá năng lực ban đầu và bài làm chi tiết.'
  },
  practice: {
    title: 'Phiếu bài tập đã làm',
    subtitle: 'Xem lại đáp án đúng và lời giải cho từng phiếu luyện tập.'
  },
  mock: {
    title: 'Đề thi thử ĐGNL',
    subtitle: 'Kết quả các đợt thi thử bấm giờ theo cấu trúc chuẩn.'
  }
};

export default function StudentHistoryPage({ currentUser, onOpenDiagnostic, onOpenAiTutorWithContext }) {
  const [category, setCategory] = useState('diagnostic');
  const [selected, setSelected] = useState(null);
  const [diagnosticDetailOpen, setDiagnosticDetailOpen] = useState(false);
  const [mockDetailOpen, setMockDetailOpen] = useState(false);

  const detailOpen =
    category === 'diagnostic'
      ? diagnosticDetailOpen
      : category === 'mock'
        ? mockDetailOpen
        : Boolean(selected);

  const owner = currentUser?.userId || currentUser?.id || currentUser?.studentId;
  const allLocal = practiceService.getSubmissionHistory();
  const localPractice = allLocal.filter(
    (item) =>
      (!item.studentId || item.studentId === owner) &&
      ['ZPD_QUIZ', 'TOPIC_QUIZ', 'KNAPSACK_PRACTICE'].includes(item.examType)
  );

  useEffect(() => {
    if (!selected || !Array.isArray(selected.reviewedQuestions) || selected.reviewedQuestions.length === 0) return;
    const needsHydration = selected.reviewedQuestions.some(
      (q) => q?.questionId && ((!q.correct && !q.correctOption) || !q.explanation)
    );
    if (!needsHydration) return;

    let cancelled = false;
    (async () => {
      const updated = await Promise.all(
        selected.reviewedQuestions.map(async (q) => {
          if (!q?.questionId || (q.correct && q.explanation)) return q;
          try {
            const detail = await contentService.getQuestionById(q.questionId);
            const opts = Array.isArray(detail?.options) ? detail.options : [];
            const rightOpt = opts.find((o) => o?.isCorrect || o?.IsCorrect);
            const correct =
              q.correct ||
              q.correctOption ||
              String(detail?.correctOption || rightOpt?.optionId || rightOpt?.id || '').trim().toUpperCase();
            const chosen = String(q.chosen || q.selectedOption || q.studentChoice || '').trim().toUpperCase();
            return {
              ...q,
              correct,
              correctOption: correct,
              isCorrect: correct ? chosen === correct : Boolean(q.isCorrect),
              explanation: q.explanation || detail?.explanation || detail?.solution || ''
            };
          } catch {
            return q;
          }
        })
      );
      if (!cancelled) {
        setSelected((prev) => (prev && prev.id === selected.id ? { ...prev, reviewedQuestions: updated } : prev));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selected]);

  const currentMeta = CATEGORY_META[category] || CATEGORY_META.diagnostic;

  return (
    <div className="min-w-0 space-y-6 max-w-[1380px] mx-auto pt-1">
      {!detailOpen && (
        <header className="student-paper p-5 sm:px-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-handwriting-bold text-xl font-bold text-[#3A352F] leading-tight truncate">
              {currentMeta.title}
            </h2>
            <PencilSquiggle color="#4F7562" className="w-28 h-2.5 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#6E665B] mt-1 truncate">
              {currentMeta.subtitle}
            </p>
          </div>

          {/* Manila Folder Tab Switcher */}
          <div
            className="inline-grid grid-cols-3 gap-1.5 rounded-xl border-[1.5px] border-[#8A8174] bg-[#FAF6E8] p-1 shrink-0"
            role="tablist"
            aria-label="Loại bài làm"
          >
            {CATEGORIES.map(({ id, label }) => {
              const isActive = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`history-tab-${id}`}
                  aria-selected={isActive}
                  aria-controls="history-category-content"
                  onClick={() => {
                    setCategory(id);
                    setSelected(null);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4F7562] ${
                    isActive
                      ? 'bg-[#4F7562] text-[#FAF6EA] border-[1.5px] border-[#8A8174] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                      : 'border-2 border-transparent text-[#4F483F] hover:bg-[#FFFDF5] hover:text-[#3A352F]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </header>
      )}

      <div
        key={`${owner}-${category}`}
        id="history-category-content"
        role={detailOpen ? 'region' : 'tabpanel'}
        aria-labelledby={detailOpen ? undefined : `history-tab-${category}`}
        aria-label={detailOpen ? 'Chi tiết kết quả bài làm' : undefined}
      >
        {category === 'diagnostic' && (
          <DiagnosticAssessmentPage
            currentUser={currentUser}
            historyOnly
            isEmbedded
            onHistoryDetailChange={setDiagnosticDetailOpen}
          />
        )}

        {category === 'practice' && (
          <section className="student-paper p-5 sm:p-6 pt-7 space-y-5">
            <PaperclipDoodle className="w-6 h-11 absolute -top-3.5 left-5 pointer-events-none" />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-[#E0D8C8] pb-4 pl-7">
              <div>
                <h2 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#3A352F]">
                  Kết quả phiếu bài tập
                </h2>
                <p className="text-xs text-[#6E665B] mt-0.5">
                  Lưu trên trình duyệt hiện tại · xem lại đáp án và lời giải từng câu.
                </p>
              </div>
              {selected && (
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="student-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Quay lại danh sách</span>
                </button>
              )}
            </div>

            {selected ? (
              <>
                <div className="rounded-xl border-[1.5px] border-[#8A8174] bg-[#FCF9EE] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#3A352F]">
                    {selected.title || 'Phiếu bài tập'}
                  </h3>
                  {selected.completedAt && (
                    <span className="text-xs font-mono font-bold text-[#6E665B] tabular-nums">
                      {new Date(selected.completedAt).toLocaleString('vi-VN')}
                    </span>
                  )}
                </div>
                <AttemptAnswerReviewList
                  questions={selected.reviewedQuestions || []}
                  chunkSize={7}
                  onAskAiTutor={onOpenAiTutorWithContext}
                  allowAiTutor
                />
              </>
            ) : localPractice.length > 0 ? (
              <ul className="divide-y-2 divide-dashed divide-[#E6DFD0]">
                {localPractice.map((item) => (
                  <li
                    key={item.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#3A352F] truncate">
                        {item.title || 'Phiếu bài tập'}
                      </p>
                      <p className="mt-0.5 text-xs font-mono text-[#6E665B] tabular-nums">
                        {item.completedAt
                          ? new Date(item.completedAt).toLocaleString('vi-VN')
                          : 'Chưa có thời gian nộp'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="student-btn-paper px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                    >
                      Xem kết quả
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-[#FBF4DF] border-[1.5px] border-dashed border-[#B5AA98]/35 p-6 text-center text-xs font-bold text-[#6E665B]">
                Chưa có phiếu bài tập nào được lưu trên trình duyệt này.
              </p>
            )}
          </section>
        )}

        {category === 'mock' && (
          <MockExamHistoryTab
            currentUser={currentUser}
            onOpenAiTutorWithContext={onOpenAiTutorWithContext}
            onDetailChange={setMockDetailOpen}
          />
        )}
      </div>

      {category === 'diagnostic' && !detailOpen && onOpenDiagnostic && (
        <button
          type="button"
          onClick={onOpenDiagnostic}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#456E96] hover:underline cursor-pointer"
        >
          <span>Đi đến bài đánh giá đầu vào</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
