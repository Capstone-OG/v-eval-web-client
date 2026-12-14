import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Plus,
  Edit3,
  CheckCircle2,
  Calendar,
  Star,
  ExternalLink,
  RefreshCw,
  TrendingUp,
  Target,
  Sparkles,
  FileCheck2,
  MessageSquareQuote
} from 'lucide-react';
import { outcomeService } from '../../../services/outcomeService.js';
import { tokenStorage } from '../../../services/apiClient.js';
import { formatCourseDisplayName } from '../../../utils/outcomeValidation.js';
import PostExamOutcomeModal from '../../../components/modals/PostExamOutcomeModal.jsx';

function formatVnDate(isoStr) {
  if (!isoStr) return '';
  const parts = String(isoStr).slice(0, 10).split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return isoStr;
}

export default function StudentExamOutcomeCard({ currentTargetScore = null }) {
  const [outcomeData, setOutcomeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const loadMyOutcome = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const data = await outcomeService.getMyOutcome();
      setOutcomeData(data);
    } catch {
      setLoadError('Chưa kết nối được dữ liệu kết quả thi thật từ máy chủ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyOutcome();
  }, [loadMyOutcome]);

  const results = outcomeData?.results || [];
  const snapshots = {
    baselineScore: outcomeData?.immutableBaselineScore ?? null,
    courseEndScore: outcomeData?.immutableCourseEndScore ?? null,
    courseEndMin: outcomeData?.immutableCourseEndMin ?? null,
    courseEndMax: outcomeData?.immutableCourseEndMax ?? null,
    targetScore: outcomeData?.currentTargetScore ?? currentTargetScore ?? null
  };

  const activeCourseLabel = formatCourseDisplayName(outcomeData?.activeCourseName);

  const openCreateModal = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingRecord(item);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 sm:p-7 text-white shadow-lg border border-blue-900/50">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-8 -bottom-10 h-40 w-40 rounded-full bg-indigo-500/15 blur-2xl" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wide text-blue-200">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>KẾT QUẢ KỲ THI ĐGNL ĐHQG-HCM</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Điểm thi chính thức &amp; Hành trình tiến bộ
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/80 max-w-2xl leading-relaxed">
              Lưu lại kết quả kỳ thi ĐGNL ĐHQG-HCM Đợt 1 và Đợt 2 của bạn để theo dõi trọn vẹn bước tiến từ bài đánh giá đầu vào đến kỳ thi thật.
            </p>
            {activeCourseLabel && (
              <div className="inline-flex items-center gap-2 pt-1 text-xs font-semibold text-cyan-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>{activeCourseLabel}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadMyOutcome}
              disabled={loading}
              title="Làm mới dữ liệu"
              className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-blue-50 text-blue-700 text-xs sm:text-sm font-black shadow-lg shadow-black/20 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Cập nhật điểm thi thật</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Reference Milestone Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Entry Diagnostic */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-1 bg-slate-400" />
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Điểm đánh giá đầu vào</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-500">
              Mốc ban đầu
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
              {snapshots.baselineScore != null ? snapshots.baselineScore : '—'}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 1200 điểm</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            {snapshots.baselineScore != null
              ? 'Ghi nhận tự động từ bài kiểm tra đầu vào đầu tiên'
              : 'Chưa có bài đánh giá năng lực đầu vào'}
          </p>
        </div>

        {/* Card 2: Pre-exam Forecast */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-blue-200/80 p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600" />
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Dự báo năng lực trước thi</span>
            <Sparkles className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-blue-700 tabular-nums">
              {snapshots.courseEndScore != null ? snapshots.courseEndScore : '—'}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 1200 điểm</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            {snapshots.courseEndMin != null && snapshots.courseEndMax != null
              ? `Vùng ước lượng tham khảo: ${snapshots.courseEndMin} – ${snapshots.courseEndMax} điểm`
              : 'Tổng hợp tự động từ quá trình luyện tập & thi thử'}
          </p>
        </div>

        {/* Card 3: Personal Target */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-emerald-200/80 p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Điểm mục tiêu cá nhân</span>
            <Target className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-emerald-700 tabular-nums">
              {snapshots.targetScore != null ? snapshots.targetScore : '—'}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 1200 điểm</span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 truncate">
            {activeCourseLabel || 'Mục tiêu phấn đấu trong kỳ thi ĐGNL'}
          </p>
        </div>
      </div>

      {/* Main Content: Loading / Error / Empty / Official Exam Cards */}
      {loading ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center text-xs text-slate-500 font-semibold">
          Đang đồng bộ kết quả thi ĐGNL chính thức...
        </div>
      ) : loadError ? (
        <div className="p-5 rounded-3xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
          {loadError} Bạn vẫn có thể bấm <strong>&ldquo;Cập nhật điểm thi thật&rdquo;</strong> khi máy chủ sẵn sàng.
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-8 sm:p-10 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <Award className="w-6 h-6" />
          </div>
          <div className="text-sm font-extrabold text-slate-900">
            Chưa có điểm thi ĐGNL ĐHQG-HCM chính thức nào được lưu
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Ngay sau khi nhận giấy báo điểm kỳ thi ĐGNL Đợt 1 hoặc Đợt 2, hãy cập nhật điểm số để xem biểu đồ đối sánh tiến bộ so với đầu vào và mục tiêu của bạn.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Khai báo điểm thi ngay</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((item) => {
            const gainPositive = item.scoreGain != null && item.scoreGain >= 0;
            const officialPct = Math.min(100, Math.max(0, (item.officialScore / 1200) * 100));
            const baselinePct =
              item.baselineScore != null
                ? Math.min(100, Math.max(0, (item.baselineScore / 1200) * 100))
                : null;
            const targetPct =
              item.targetScore != null
                ? Math.min(100, Math.max(0, (item.targetScore / 1200) * 100))
                : null;

            return (
              <div
                key={item.examResultId || `${item.examYear}-${item.examPhase}`}
                className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5"
              >
                {/* Top Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-extrabold shadow-2xs">
                      <Award className="w-3.5 h-3.5" />
                      <span>
                        {item.examPhaseLabel} • {item.examYear}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Ngày thi: {formatVnDate(item.examDate)}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold ${
                        item.isVerified
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.hasProofAttachment
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>
                        {item.isVerified
                          ? 'Đã xác thực giấy báo điểm'
                          : item.hasProofAttachment
                            ? 'Đã đính kèm giấy báo điểm'
                            : 'Học viên tự cập nhật'}
                      </span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Chỉnh sửa</span>
                  </button>
                </div>

                {/* Score Trajectory & Visual Scale (0 - 1200) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 sm:p-5">
                  {/* Hero Official Score */}
                  <div className="lg:col-span-4 flex items-center gap-4 border-b lg:border-b-0 lg:border-r border-slate-200/80 pb-4 lg:pb-0 lg:pr-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex flex-col items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
                      <span className="text-[10px] font-bold uppercase text-blue-200 leading-none">ĐGNL</span>
                      <span className="text-lg font-black leading-tight">{item.officialScore}</span>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-500">Điểm thi chính thức</div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-2xl sm:text-3xl font-black text-slate-950 tabular-nums">
                          {item.officialScore}
                        </span>
                        <span className="text-xs font-bold text-slate-400">/ 1200</span>
                      </div>
                    </div>
                  </div>

                  {/* Visual Scale Bar */}
                  <div className="lg:col-span-8 space-y-3 lg:pl-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-4">
                        <span className="text-slate-600 font-semibold">
                          Đầu vào:{' '}
                          <strong className="text-slate-900">
                            {item.baselineScore != null ? item.baselineScore : '—'}
                          </strong>
                        </span>
                        <span className="text-slate-600 font-semibold">
                          Dự báo:{' '}
                          <strong className="text-blue-700">
                            {item.courseEndScore != null ? item.courseEndScore : '—'}
                          </strong>
                        </span>
                        <span className="text-slate-600 font-semibold">
                          Mục tiêu:{' '}
                          <strong className="text-emerald-700">
                            {item.targetScore != null ? item.targetScore : '—'}
                          </strong>
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">Thang 0 – 1200</span>
                    </div>

                    <div className="relative pt-1 pb-2">
                      <div className="h-3 w-full rounded-full bg-slate-200/90 overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-600 to-emerald-500 transition-all duration-500"
                          style={{ width: `${officialPct}%` }}
                        />
                      </div>
                      {baselinePct != null && (
                        <div
                          className="absolute top-0 h-5 w-0.5 bg-slate-500"
                          style={{ left: `${baselinePct}%` }}
                          title={`Đầu vào: ${item.baselineScore} điểm`}
                        />
                      )}
                      {targetPct != null && (
                        <div
                          className="absolute top-0 h-5 w-0.5 bg-amber-500"
                          style={{ left: `${targetPct}%` }}
                          title={`Mục tiêu: ${item.targetScore} điểm`}
                        />
                      )}
                    </div>

                    {/* Achievement Badges */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {item.scoreGain != null ? (
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-extrabold ${
                            gainPositive
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>
                            {item.scoreGain >= 0
                              ? `+${item.scoreGain} điểm so với đầu vào`
                              : `${item.scoreGain} điểm so với đầu vào`}
                          </span>
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 font-semibold">
                          Chưa có điểm đầu vào để tính độ tăng
                        </span>
                      )}

                      {item.isGoalMet === true && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-extrabold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Vượt / Đạt mục tiêu ({item.targetScore} điểm)</span>
                        </span>
                      )}

                      {item.isGoalMet === false && (
                        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                          Còn cách mục tiêu {item.targetScore - item.officialScore} điểm
                        </span>
                      )}

                      {item.courseRating != null && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>{item.courseRating}/5 sao</span>
                        </span>
                      )}

                      {item.proofImageUrl && (
                        <a
                          href={item.proofImageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-blue-700 border border-blue-200 font-bold hover:bg-blue-50 transition-colors"
                        >
                          <span>Xem giấy báo điểm</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Optional Student Reflection Feedback */}
                {item.courseFeedback && (
                  <div className="flex items-start gap-2.5 rounded-2xl bg-blue-50/50 border border-blue-100 px-4 py-3 text-xs text-slate-700">
                    <MessageSquareQuote className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <p className="italic leading-relaxed">&ldquo;{item.courseFeedback}&rdquo;</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PostExamOutcomeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingRecord={editingRecord}
        existingResults={results}
        immutableSnapshots={snapshots}
        onSaved={loadMyOutcome}
      />
    </div>
  );
}
