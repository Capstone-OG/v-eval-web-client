import { useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck, FileCheck2, ArrowLeft } from 'lucide-react';
import DiagnosticAssessmentPage from './DiagnosticAssessmentPage.jsx';
import MockExamHistoryTab from './MockExamHistoryTab.jsx';
import AttemptAnswerReviewList from '../../../components/common/AttemptAnswerReviewList.jsx';
import { practiceService } from '../../../services/practiceService.js';
import { contentService } from '../../../services/contentService.js';

const categories = [
  { id: 'diagnostic', label: 'Đầu vào', icon: ClipboardCheck },
  { id: 'practice', label: 'Phiếu bài tập', icon: BookOpen },
  { id: 'mock', label: 'Thi thử', icon: FileCheck2 }
];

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
  const localPractice = allLocal.filter((item) =>
    (!item.studentId || item.studentId === owner) && ['ZPD_QUIZ', 'TOPIC_QUIZ', 'KNAPSACK_PRACTICE'].includes(item.examType));

  useEffect(() => {
    if (!selected || !Array.isArray(selected.reviewedQuestions) || selected.reviewedQuestions.length === 0) return;
    const needsHydration = selected.reviewedQuestions.some(
      (q) => q?.questionId && (!q.correct && !q.correctOption || !q.explanation)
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

  const categoryMeta = {
    diagnostic: {
      title: 'Khảo thí & Chẩn đoán đầu vào',
      subtitle: 'Kết quả đánh giá năng lực ban đầu & xếp lớp chuẩn ĐGNL',
      icon: ClipboardCheck,
      tag: 'Khảo thí ĐGNL'
    },
    practice: {
      title: 'Phiếu bài tập',
      subtitle: 'Các phiếu bài tập đã làm & chi tiết đáp án',
      icon: BookOpen,
      tag: 'Bài tập đã làm'
    },
    mock: {
      title: 'Phòng thi thử V-ACT',
      subtitle: 'Kết quả các đợt thi thử bấm giờ chuẩn cấu trúc ĐHQG-HCM',
      icon: FileCheck2,
      tag: 'Thi thử chuẩn hóa'
    }
  };

  const currentMeta = categoryMeta[category] || categoryMeta.diagnostic;
  const CategoryIcon = currentMeta.icon;

  const accentMap = {
    diagnostic: { from: 'from-indigo-500', to: 'to-blue-500', light: 'bg-indigo-50', text: 'text-indigo-600', ring: 'ring-indigo-200', active: 'text-indigo-700', indicator: 'bg-indigo-500' },
    practice:   { from: 'from-emerald-500', to: 'to-teal-500', light: 'bg-emerald-50', text: 'text-emerald-600', ring: 'ring-emerald-200', active: 'text-emerald-700', indicator: 'bg-emerald-500' },
    mock:       { from: 'from-violet-500', to: 'to-purple-500', light: 'bg-violet-50', text: 'text-violet-600', ring: 'ring-violet-200', active: 'text-violet-700', indicator: 'bg-violet-500' }
  };
  const accent = accentMap[category];

  return <div className="min-w-0 space-y-5">
    {!detailOpen && (
      <div className="relative overflow-hidden rounded-2xl border-[3px] border-slate-300/90 bg-white shadow-[0_14px_34px_-8px_rgba(0,0,0,0.14),0_4px_12px_-3px_rgba(0,0,0,0.07)]">
        {/* Thin gradient top accent line */}
        <div className={`h-1 w-full bg-gradient-to-r ${accent.from} ${accent.to}`} />

        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
          {/* Left: Dynamic icon + contextual title */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.from} ${accent.to} shadow-sm transition-all duration-300`}>
              <CategoryIcon className="h-5 w-5 text-white" />
              {/* Live dot */}
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-slate-900 leading-tight tracking-tight truncate">
                  {currentMeta.title}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border hidden min-[480px]:inline-block ${accent.light} ${accent.active} border-slate-200/60 shadow-2xs`}>
                  {currentMeta.tag}
                </span>
              </div>
              <p className={`text-xs font-semibold ${accent.text} transition-all mt-0.5 truncate`}>
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Right: pill tab switcher */}
          <div
            className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200/90 bg-slate-100/90 p-1.5 shadow-inner"
            role="tablist"
            aria-label="Loại bài làm"
          >
            {categories.map(({ id, label, icon: Icon }) => {
              const isActive = category === id;
              const a = accentMap[id];
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`history-tab-${id}`}
                  aria-selected={isActive}
                  aria-controls="history-category-content"
                  onClick={() => { setCategory(id); setSelected(null); }}
                  className={`relative flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                    isActive
                      ? `bg-white shadow-sm ring-1 ${a.ring} ${a.active}`
                      : 'text-slate-500 hover:bg-white/70 hover:text-slate-700'
                  }`}
                >
                  {isActive && (
                    <span className={`absolute bottom-1 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full ${a.indicator}`} />
                  )}
                  <Icon className={`h-3.5 w-3.5 ${isActive ? a.text : ''}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    )}
    <div key={`${owner}-${category}`} id="history-category-content" role={detailOpen ? 'region' : 'tabpanel'}
      aria-labelledby={detailOpen ? undefined : `history-tab-${category}`} aria-label={detailOpen ? 'Chi tiết kết quả bài làm' : undefined}>
      {category === 'diagnostic' && <DiagnosticAssessmentPage currentUser={currentUser} historyOnly isEmbedded onHistoryDetailChange={setDiagnosticDetailOpen} />}
      {category === 'practice' && <div className="space-y-5 rounded-3xl border-[3px] border-slate-300/90 bg-white p-5 sm:p-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-black text-slate-900 tracking-tight">Kết quả phiếu bài tập</h2>
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                Lưu trên trình duyệt này
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Xem lại danh sách phiếu bài tập, đáp án đúng và lời giải chi tiết cho từng câu hỏi.
            </p>
          </div>
          {selected && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại danh sách</span>
            </button>
          )}
        </div>
        {selected ? <>
          <div className="rounded-2xl border-[3px] border-indigo-200/90 bg-indigo-50/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-[0_6px_16px_-4px_rgba(0,0,0,0.08)]">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{selected.title || 'Phiếu bài tập'}</h3>
            {selected.completedAt && (
              <span className="text-xs font-semibold text-slate-500">
                Hoàn thành: {new Date(selected.completedAt).toLocaleString('vi-VN')}
              </span>
            )}
          </div>
          <AttemptAnswerReviewList
            questions={selected.reviewedQuestions || []}
            chunkSize={7}
            onAskAiTutor={onOpenAiTutorWithContext}
            allowAiTutor
          />
        </> : localPractice.length ? <ul className="space-y-3">
          {localPractice.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-slate-300/85 bg-white p-4 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:border-emerald-300 hover:shadow-[0_14px_30px_-6px_rgba(0,0,0,0.16)] transition-all">
            <div><p className="font-semibold text-slate-800">{item.title || 'Phiếu bài tập'}</p>
              <p className="mt-1 text-xs text-slate-500">{item.completedAt ? new Date(item.completedAt).toLocaleString('vi-VN') : 'Chưa có ngày hoàn thành'} · Lưu trên trình duyệt</p></div>
            <button type="button" onClick={() => setSelected(item)} className="rounded-xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer">Xem kết quả</button>
          </li>)}
        </ul> : <p className="rounded-2xl bg-emerald-50/50 border-[3px] border-emerald-200/90 p-5 text-sm text-slate-500 shadow-[0_6px_16px_-4px_rgba(0,0,0,0.08)]">Chưa có phiếu bài tập được lưu trên trình duyệt này.</p>}
      </div>}
      {category === 'mock' && (
        <MockExamHistoryTab
          currentUser={currentUser}
          onOpenAiTutorWithContext={onOpenAiTutorWithContext}
          onDetailChange={setMockDetailOpen}
        />
      )}
    </div>
    {category === 'diagnostic' && !detailOpen && <button type="button" onClick={onOpenDiagnostic} className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors">Đi đến đánh giá đầu vào →</button>}
  </div>;
}
