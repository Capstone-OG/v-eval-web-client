import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
} from 'lucide-react';
import AttemptAnswerReviewList from '../../../components/common/AttemptAnswerReviewList.jsx';
import { mockExamService } from '../../../services/mockExamService.js';
import { practiceService } from '../../../services/practiceService.js';
import { dedupeReviewQuestions, mapMockDetailAnswersToReview, mergeMockHistoryRecords } from '../../../utils/mockExam.js';

const ATTEMPTS_PER_PAGE = 6;

function getPaginationTokens(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const tokens = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) tokens.push(`ellipsis-${i}`);
    tokens.push(sorted[i]);
  }
  return tokens;
}

function formatDurationMinutes(seconds) {
  const sec = Number(seconds || 0);
  if (sec <= 0) return '1 phút';
  return `${Math.max(1, Math.ceil(sec / 60))} phút`;
}

function getStatusBadge(item) {
  const verdict = String(item?.mentorVerdict || '').toUpperCase();
  const status = String(item?.status || '').toUpperCase();
  if (verdict === 'DISQUALIFIED') {
    return { label: 'Không hợp lệ', tone: 'bg-rose-50 text-rose-700 border-rose-200', icon: ShieldAlert };
  }
  if (item?.isUnderReview || status === 'UNDER_REVIEW' || (verdict === 'PENDING' && Number(item?.tabDepartureCount || 0) >= 3)) {
    return { label: 'Chờ GV thẩm định', tone: 'bg-amber-50 text-amber-800 border-amber-200', icon: ShieldAlert };
  }
  return { label: 'Đã công nhận', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: ShieldCheck };
}

export default function MockExamHistoryTab({ currentUser, onOpenAiTutorWithContext, onDetailChange }) {
  const studentId = currentUser?.userId || currentUser?.id || currentUser?.studentId;
  const [attempts, setAttempts] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | COMPLETED | UNDER_REVIEW
  const [attemptPage, setAttemptPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    onDetailChange?.(Boolean(selected));
  }, [selected, onDetailChange]);

  useEffect(() => () => { onDetailChange?.(false); }, [onDetailChange]);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setLoadingList(true);
      const localAll = practiceService.getSubmissionHistory(studentId);
      const localMocks = localAll.filter(
        (item) => (!item.studentId || item.studentId === studentId) && item.examType === 'MOCK_EXAM'
      );

      let backendOk = true;
      const [backendSubs, examsCatalog] = await Promise.all([
        studentId
          ? practiceService.getStudentDiagnosticHistory(studentId).catch(() => { backendOk = false; return []; })
          : Promise.resolve([]),
        mockExamService.getExams().catch(() => []),
      ]);

      if (!active) return;
      const backendIdSet = new Set(
        (Array.isArray(backendSubs) ? backendSubs : [])
          .map((b) => String(b?.submissionId || b?.id || '').toLowerCase())
          .filter(Boolean)
      );
      const validLocalMocks = backendOk && studentId
        ? localMocks.filter((lm) => backendIdSet.has(String(lm?.submissionId || lm?.id || '').toLowerCase()))
        : localMocks;
      const merged = mergeMockHistoryRecords(validLocalMocks, backendSubs, examsCatalog);
      setAttempts(merged);
      setLoadingList(false);
    };

    void loadHistory();
    const onUpdated = () => { void loadHistory(); };
    window.addEventListener('veval:submission-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('veval:submission-updated', onUpdated);
    };
  }, [studentId, reloadTick]);

  const openDetail = async (item) => {
    setSelected(item);
    if (!item?.id) return;
    setLoadingDetail(true);
    try {
      const detail = await mockExamService.getResult(item.id);
      if (detail && detail.submissionId) {
        const mappedAnswers = mapMockDetailAnswersToReview(detail, item.reviewedQuestions || []);
        const totalQuestions = detail.totalQuestions || mappedAnswers.length || item.totalQuestions;
        const totalCorrect = detail.totalCorrect ?? item.totalCorrect;
        const totalScore = detail.totalScore ?? item.totalScore;
        const status = String(detail.status || item.status || 'COMPLETED').toUpperCase();
        setSelected((prev) => {
          if (!prev || prev.id !== item.id) return prev;
          return {
            ...prev,
            totalScore,
            totalCorrect,
            totalQuestions,
            totalTimeSpentSeconds: detail.totalTimeSpentSeconds ?? prev.totalTimeSpentSeconds,
            status,
            isUnderReview: status === 'UNDER_REVIEW',
            tabDepartureCount: detail.tabDepartureCount ?? prev.tabDepartureCount ?? 0,
            integrityStatus: detail.integrityStatus || prev.integrityStatus,
            mentorVerdict: detail.mentorVerdict || prev.mentorVerdict,
            mentorNotes: detail.mentorNotes ?? prev.mentorNotes,
            completedAt: detail.completedAt || prev.completedAt,
            reviewedQuestions: mappedAnswers.length > 0 ? mappedAnswers : dedupeReviewQuestions(prev.reviewedQuestions || []),
          };
        });
      }
    } catch {
      // Keep local deduplicated snapshot if backend detail is temporarily unreachable
    } finally {
      setLoadingDetail(false);
    }
  };

  const summaryStats = useMemo(() => {
    if (attempts.length === 0) {
      return { count: 0, bestScore: 0, avgScore: 0, reviewCount: 0 };
    }
    const scores = attempts.map((a) => Number(a.totalScore || 0));
    const bestScore = Math.max(...scores);
    const avgScore = Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length);
    const reviewCount = attempts.filter((a) => a.isUnderReview || a.status === 'UNDER_REVIEW').length;
    return { count: attempts.length, bestScore, avgScore, reviewCount };
  }, [attempts]);

  const filteredAttempts = useMemo(() => {
    if (statusFilter === 'UNDER_REVIEW') {
      return attempts.filter((a) => a.isUnderReview || a.status === 'UNDER_REVIEW');
    }
    if (statusFilter === 'COMPLETED') {
      return attempts.filter((a) => !a.isUnderReview && a.status !== 'UNDER_REVIEW');
    }
    return attempts;
  }, [attempts, statusFilter]);

  if (selected) {
    const cleanQuestions = dedupeReviewQuestions(selected.reviewedQuestions || []);
    const totalQuestions = selected.totalQuestions || cleanQuestions.length || 0;
    const totalCorrect = selected.totalCorrect ?? cleanQuestions.filter((q) => q.isCorrect).length;
    const totalScore = selected.totalScore ?? totalCorrect * 10;
    const accuracyPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const badge = getStatusBadge(selected);
    const BadgeIcon = badge.icon;

    return (
      <div className="space-y-5 pb-16 min-w-0">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-2 rounded-xl border-[3px] border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.1)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-slate-500" />
          <span>Quay lại danh sách Thi thử V-ACT</span>
        </button>

        {/* Dark Gradient Hero Summary Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-[0_20px_44px_-10px_rgba(0,0,0,0.32),0_8px_18px_-4px_rgba(0,0,0,0.18)] border-[3px] border-slate-700/80 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[10.5px] font-black uppercase tracking-wider">
                  Thi thử chuẩn hóa V-ACT
                </span>
                {selected.completedAt && (
                  <span className="text-xs text-slate-300 font-medium">
                    Nộp lúc {new Date(selected.completedAt).toLocaleString('vi-VN')}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black leading-snug text-white">
                {selected.title || 'Đề thi thử V-ACT'}
              </h2>
            </div>

            <span className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold ${badge.tone}`}>
              <BadgeIcon className="w-3.5 h-3.5" />
              <span>{badge.label}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-200 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" /> Điểm V-ACT
              </div>
              <div className="mt-1 text-2xl font-black text-white tabular-nums">
                {totalScore}
                <span className="text-xs font-semibold text-slate-300 ml-1">/ 1200</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-200 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Số câu đúng
              </div>
              <div className="mt-1 text-2xl font-black text-white tabular-nums">
                {totalCorrect}
                <span className="text-xs font-semibold text-slate-300 ml-1">/ {totalQuestions} ({accuracyPct}%)</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Thời gian làm bài
              </div>
              <div className="mt-1 text-2xl font-black text-white tabular-nums">
                {formatDurationMinutes(selected.totalTimeSpentSeconds)}
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" /> Giám sát phòng thi
              </div>
              <div className="mt-1 text-lg font-black text-white tabular-nums">
                Rời màn hình: {Number(selected.tabDepartureCount || 0)}/3
              </div>
            </div>
          </div>

          {selected.mentorNotes && (
            <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-xs text-slate-100 leading-relaxed">
              <strong className="text-amber-300">Ghi chú thẩm định của Giảng viên:</strong> {selected.mentorNotes}
            </div>
          )}
        </div>

        {/* Detailed Question Review */}
        <div className="rounded-3xl border-[3px] border-slate-300/90 bg-white p-4 sm:p-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Chi tiết đáp án &amp; lời giải ({cleanQuestions.length} câu)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Chọn phần, dạng bài hoặc số câu để xem đáp án và lời giải. Bạn có thể bấm "Hỏi Gia sư AI" ở từng câu.
              </p>
            </div>
            {loadingDetail && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600">
                <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                Đang đồng bộ chi tiết...
              </span>
            )}
          </div>

          {cleanQuestions.some((q) => q.hasRecordedAnswer === false) && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              Đang hiển thị đầy đủ câu hỏi từ đề gốc. Có {cleanQuestions.filter((q) => q.hasRecordedAnswer === false).length} câu
              không có dữ liệu trả lời trong lượt làm cũ. Điểm và số câu đúng vẫn giữ theo kết quả đã lưu, chưa chấm lại.
            </p>
          )}

          <AttemptAnswerReviewList
            questions={cleanQuestions}
            groupByDomain
            onAskAiTutor={onOpenAiTutorWithContext}
            allowAiTutor
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-16 min-w-0">
      {/* Summary Header Card */}
      <div className="rounded-3xl border-[3px] border-slate-300/90 bg-white p-5 sm:p-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Lịch sử Thi thử V-ACT
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Theo dõi kết quả, trạng thái giám sát và xem lại chi tiết đáp án các đợt thi thử 120 câu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((v) => v + 1)}
            disabled={loadingList}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border-[3px] border-slate-300/90 bg-slate-50/75 p-3.5 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.11),0_3px_8px_-2px_rgba(0,0,0,0.06)]">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Số bài đã thi</div>
            <div className="mt-1 text-xl font-black text-slate-900 tabular-nums">{summaryStats.count}</div>
          </div>
          <div className="rounded-2xl border-[3px] border-indigo-300/85 bg-indigo-50/60 p-3.5 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.11),0_3px_8px_-2px_rgba(0,0,0,0.06)]">
            <div className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">Điểm cao nhất</div>
            <div className="mt-1 text-xl font-black text-indigo-700 tabular-nums">
              {summaryStats.bestScore} <span className="text-xs font-semibold text-indigo-500">/ 1200</span>
            </div>
          </div>
          <div className="rounded-2xl border-[3px] border-emerald-300/85 bg-emerald-50/60 p-3.5 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.11),0_3px_8px_-2px_rgba(0,0,0,0.06)]">
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Điểm trung bình</div>
            <div className="mt-1 text-xl font-black text-emerald-700 tabular-nums">
              {summaryStats.avgScore} <span className="text-xs font-semibold text-emerald-500">/ 1200</span>
            </div>
          </div>
          <div className="rounded-2xl border-[3px] border-amber-300/85 bg-amber-50/60 p-3.5 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.11),0_3px_8px_-2px_rgba(0,0,0,0.06)]">
            <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Chờ thẩm định</div>
            <div className="mt-1 text-xl font-black text-amber-800 tabular-nums">{summaryStats.reviewCount}</div>
          </div>
        </div>

        {/* Filter Pills */}
        {attempts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { id: 'ALL', label: `Tất cả (${attempts.length})` },
              { id: 'COMPLETED', label: `Đã công nhận (${attempts.length - summaryStats.reviewCount})` },
              { id: 'UNDER_REVIEW', label: `Chờ thẩm định (${summaryStats.reviewCount})` },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setAttemptPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Attempts List */}
      {loadingList && attempts.length === 0 ? (
        <div className="rounded-3xl border-[3px] border-slate-300/90 bg-white p-10 flex items-center justify-center gap-2 text-sm text-slate-500 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.12)]">
          <LoaderCircle className="h-5 w-5 animate-spin text-violet-600" />
          <span>Đang tải lịch sử thi thử V-ACT...</span>
        </div>
      ) : filteredAttempts.length > 0 ? (() => {
        const totalAttemptPages = Math.max(1, Math.ceil(filteredAttempts.length / ATTEMPTS_PER_PAGE));
        const currentAttemptPage = Math.min(Math.max(1, attemptPage), totalAttemptPages);
        const startIdx = (currentAttemptPage - 1) * ATTEMPTS_PER_PAGE;
        const endIdx = Math.min(startIdx + ATTEMPTS_PER_PAGE, filteredAttempts.length);
        const pagedAttempts = filteredAttempts.slice(startIdx, endIdx);

        return (
          <div className="space-y-4">
            <div className="space-y-3">
              {pagedAttempts.map((item) => {
                const totalQ = item.totalQuestions || item.reviewedQuestions?.length || 0;
                const correct = item.totalCorrect ?? 0;
                const score = item.totalScore ?? correct * 10;
                const pct = totalQ > 0 ? Math.round((correct / totalQ) * 100) : 0;
                const badge = getStatusBadge(item);
                const BadgeIcon = badge.icon;

                return (
                  <div
                    key={item.id}
                    className="group rounded-2xl border-[3px] border-slate-300/90 bg-white p-4 sm:p-5 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.13),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:border-slate-400 hover:shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start sm:items-center gap-4 min-w-0">
                      <div className="flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 border border-violet-200/80">
                        <span className="text-lg font-black text-violet-700 leading-none tabular-nums">{score}</span>
                        <span className="text-[10px] font-bold text-slate-500 mt-0.5">/ 1200</span>
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                            {item.title || 'Đề thi thử V-ACT'}
                          </h3>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badge.tone}`}>
                            <BadgeIcon className="w-3 h-3" />
                            <span>{badge.label}</span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            Đúng <strong className="text-slate-700">{correct}/{totalQ}</strong> câu ({pct}%)
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {formatDurationMinutes(item.totalTimeSpentSeconds)}
                          </span>
                          {item.completedAt && (
                            <span>{new Date(item.completedAt).toLocaleString('vi-VN')}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer"
                    >
                      <span>Xem chi tiết</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {totalAttemptPages > 1 && (
              <nav
                aria-label="Phân trang lịch sử thi thử"
                className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs"
              >
                <span className="text-xs text-slate-500 tabular-nums">
                  Hiển thị <strong className="font-semibold text-slate-800">{startIdx + 1}–{endIdx}</strong> / {filteredAttempts.length} bài thi
                </span>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentAttemptPage <= 1}
                    onClick={() => setAttemptPage(currentAttemptPage - 1)}
                    aria-label="Trang trước"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {getPaginationTokens(currentAttemptPage, totalAttemptPages).map((token) =>
                    typeof token === 'string' ? (
                      <span
                        key={token}
                        className="w-7 text-center text-xs text-slate-400 select-none"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={token}
                        type="button"
                        aria-current={token === currentAttemptPage ? 'page' : undefined}
                        onClick={() => setAttemptPage(token)}
                        className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          token === currentAttemptPage
                            ? 'border-slate-900 bg-slate-900 text-white shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {token}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={currentAttemptPage >= totalAttemptPages}
                    onClick={() => setAttemptPage(currentAttemptPage + 1)}
                    aria-label="Trang sau"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </nav>
            )}
          </div>
        );
      })() : (
        <div className="rounded-3xl border-[3px] border-dashed border-slate-300 bg-white p-10 text-center space-y-2 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.12)]">
          <FileCheck2 className="w-9 h-9 text-violet-500 mx-auto" />
          <p className="text-sm font-bold text-slate-800">
            {attempts.length === 0
              ? 'Bạn chưa có bài thi thử V-ACT nào.'
              : 'Không có bài thi thử nào thuộc bộ lọc hiện tại.'}
          </p>
          <p className="text-xs text-slate-500">
            Hãy vào mục <strong>Kiểm tra &amp; Thi thử ➔ Thi thử V-ACT</strong> để làm đề 120 câu chuẩn ĐHQG-HCM.
          </p>
        </div>
      )}
    </div>
  );
}

