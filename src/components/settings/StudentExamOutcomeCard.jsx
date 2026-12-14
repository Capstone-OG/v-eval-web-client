import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Edit3,
  ExternalLink,
  RefreshCw,
  Star
} from 'lucide-react';
import { outcomeService } from '../../services/outcomeService';
import { tokenStorage } from '../../services/apiClient';
import { formatCourseDisplayName } from '../../utils/outcomeValidation';
import PostExamOutcomeModal from '../modals/PostExamOutcomeModal';
import {
  NotebookBinderHoles,
  PaperclipDoodle,
  Pencil2BDoodle,
  PencilSquiggle,
  RedPenCircle,
  WashiTape
} from '../student/StationeryDoodles';

const RULER_TICKS = [0, 300, 600, 900, 1200];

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
    <div className="space-y-6 max-w-[1380px] mx-auto pt-1">
      {/* Ruled Notebook Sheet Header */}
      <header className="student-notebook-page p-5 sm:py-6 sm:pl-16 sm:pr-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <NotebookBinderHoles count={2} className="absolute left-3 top-5 bottom-5" />
        <Pencil2BDoodle className="hidden lg:block w-32 h-8 absolute -top-4 right-56 -rotate-2 pointer-events-none" />

        <div className="space-y-1">
          <h2 className="font-handwriting-bold text-2xl font-bold tracking-tight text-[#3A352F]">
            Phiếu điểm thi thật ĐGNL
          </h2>
          <PencilSquiggle color="#B85B54" className="w-36 h-2.5" />
          <p className="text-xs sm:text-sm text-[#5C5449] max-w-2xl pt-0.5">
            Lưu điểm thi chính thức Đợt 1 và Đợt 2 để đối chiếu hành trình từ đầu vào đến mục tiêu.
          </p>
          {activeCourseLabel && (
            <p className="text-xs font-extrabold text-[#4F7562] pt-0.5">
              Khóa đang theo học: <span className="student-highlighter-mint">{activeCourseLabel}</span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadMyOutcome}
            disabled={loading}
            aria-label="Làm mới dữ liệu điểm thi"
            className="student-btn-paper p-2.5 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-[#4F7562] ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="student-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cập nhật điểm thi thật</span>
          </button>
        </div>
      </header>

      {/* 3 Tactile Milestone Desk Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="student-paper p-5 sm:-rotate-[0.5deg] hover:rotate-0 transition-transform">
          <div className="text-xs font-semibold text-[#6E665B]">Đầu vào ban đầu</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[28px] leading-tight font-bold text-[#3A352F]">
              {snapshots.baselineScore != null ? snapshots.baselineScore : '—'}
            </span>
            <span className="text-xs font-semibold text-[#6E665B]">/ 1.200</span>
          </div>
          <p className="mt-1.5 text-xs text-[#5C5449]">
            {snapshots.baselineScore != null
              ? 'Ghi nhận từ bài đánh giá đầu vào'
              : 'Chưa có bài đầu vào'}
          </p>
        </div>

        <div className="student-paper-sky p-5 sm:rotate-[0.4deg] hover:rotate-0 transition-transform">
          <WashiTape tone="blue" className="w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-1 pointer-events-none" />
          <div className="text-xs font-semibold text-[#2F6FA8]">Dự báo trước thi</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[28px] leading-tight font-bold text-[#255C8C]">
              {snapshots.courseEndScore != null ? snapshots.courseEndScore : '—'}
            </span>
            <span className="text-xs font-semibold text-[#5A7A99]">/ 1.200</span>
          </div>
          <p className="mt-1.5 text-xs text-[#4A627A] tabular-nums">
            {snapshots.courseEndMin != null && snapshots.courseEndMax != null
              ? `Vùng ước lượng: ${snapshots.courseEndMin} – ${snapshots.courseEndMax} điểm`
              : 'Tổng hợp từ quá trình ôn luyện'}
          </p>
        </div>

        <div className="student-sticky-note p-5 sm:-rotate-[0.6deg] hover:rotate-0 transition-transform">
          <WashiTape tone="mint" className="w-20 h-5 absolute -top-2.5 right-6 rotate-2 pointer-events-none" />
          <div className="text-xs font-semibold text-[#8A6117]">Mục tiêu cá nhân</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[28px] leading-tight font-bold text-[#357A5A]">
              {snapshots.targetScore != null ? snapshots.targetScore : '—'}
            </span>
            <span className="text-xs font-semibold text-[#7A5416]">/ 1.200</span>
          </div>
          <p className="mt-1.5 text-xs font-medium text-[#7A5416] truncate">
            {activeCourseLabel || 'Điểm mục tiêu đã đăng ký'}
          </p>
        </div>
      </section>

      {/* Main Content */}
      {loading ? (
        <div role="status" className="student-paper p-8 text-center text-xs font-bold text-[#6E665B]">
          Đang đồng bộ kết quả thi chính thức…
        </div>
      ) : loadError ? (
        <div role="alert" className="student-sticky-note p-5 text-xs text-[#78350F] font-bold">
          {loadError} Bạn có thể thử cập nhật lại khi máy chủ sẵn sàng.
        </div>
      ) : results.length === 0 ? (
        <section className="student-paper border-dashed p-8 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#3A352F]">
            Chưa lưu điểm thi ĐGNL chính thức
          </h3>
          <p className="text-xs sm:text-sm text-[#6E665B] max-w-md mx-auto leading-relaxed">
            Sau khi nhận giấy báo điểm Đợt 1 hoặc Đợt 2, nhập điểm tại đây để đối chiếu tiến bộ so với đầu vào và mục tiêu.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={openCreateModal}
              className="student-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Khai báo điểm thi</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-5 pt-2">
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
              <article
                key={item.examResultId || `${item.examYear}-${item.examPhase}`}
                className="student-paper p-5 sm:p-6 pt-7 space-y-4"
              >
                <PaperclipDoodle className="w-6 h-11 absolute -top-3.5 left-5 pointer-events-none" />

                {/* Top Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pl-7">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="px-3 py-1 rounded-lg bg-[#4F7562] border-[1.5px] border-[#8A8174] text-[#FAF6EA] font-extrabold">
                      {item.examPhaseLabel} · {item.examYear}
                    </span>
                    {item.examDate && (
                      <span className="font-semibold text-[#6E665B] tabular-nums">
                        Ngày thi: {formatVnDate(item.examDate)}
                      </span>
                    )}
                    <span
                      className={`student-stamp text-[11px] ${
                        item.isVerified
                          ? 'text-[#4F7562]'
                          : item.hasProofAttachment
                            ? 'text-[#456E96]'
                            : 'text-[#6E665B]'
                      }`}
                    >
                      {item.isVerified
                        ? 'ĐÃ XÁC THỰC'
                        : item.hasProofAttachment
                          ? 'CÓ GIẤY BÁO ĐIỂM'
                          : 'TỰ CẬP NHẬT'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="student-btn-paper inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#4F7562]" />
                    <span>Chỉnh sửa</span>
                  </button>
                </div>

                {/* Official Score + Plastic School Ruler Bar */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center border-y-2 border-dashed border-[#E0D8C8] py-4">
                  <div className="lg:col-span-3 lg:border-r-2 lg:border-dashed lg:border-[#E0D8C8] lg:pr-4">
                    <div className="text-xs font-semibold text-[#6E665B]">
                      Điểm thi chính thức
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 tabular-nums">
                      <span className="relative inline-flex items-baseline px-3 py-0.5">
                        <RedPenCircle className="absolute -inset-x-2 -inset-y-1.5 w-[calc(100%+16px)] h-[calc(100%+12px)] pointer-events-none" />
                        <span className="relative text-[28px] leading-tight font-bold text-[#2F6FA8]">
                          {item.officialScore}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-[#6E665B]">/ 1.200</span>
                    </div>
                  </div>

                  <div className="lg:col-span-9 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#5C5449] tabular-nums">
                      <span>
                        Đầu vào: <strong className="font-mono text-[#3A352F]">{item.baselineScore ?? '—'}</strong>
                      </span>
                      <span>
                        Dự báo: <strong className="font-mono text-[#456E96]">{item.courseEndScore ?? '—'}</strong>
                      </span>
                      <span>
                        Mục tiêu: <strong className="font-mono text-[#4F7562]">{item.targetScore ?? '—'}</strong>
                      </span>
                    </div>

                    <div className="relative pt-2">
                      <div className="student-ruler-body h-6 w-full rounded-lg overflow-hidden">
                        <div
                          className="student-pencil-hatch h-full border-r-[1.5px] border-[#9A9081] transition-all duration-300"
                          style={{ width: `${officialPct}%` }}
                        />
                      </div>
                      {baselinePct != null && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-[#5A534A]"
                          style={{ left: `${baselinePct}%` }}
                          title={`Đầu vào: ${item.baselineScore} điểm`}
                        />
                      )}
                      {targetPct != null && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-[#B85B54]"
                          style={{ left: `${targetPct}%` }}
                          title={`Mục tiêu: ${item.targetScore} điểm`}
                        >
                          <span className="absolute -top-1 -left-1.5 w-3 h-3 rounded-full bg-[#B85B54] border-[1.5px] border-[#8A8174]" />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#6E665B] tabular-nums">
                      {RULER_TICKS.map((tick) => (
                        <span key={tick}>{tick}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Rubber Stamps & Proof Link */}
                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                  {item.scoreGain != null && (
                    <span
                      className={`student-stamp ${
                        gainPositive ? 'text-[#4F7562]' : 'text-[#B85B54]'
                      }`}
                    >
                      {item.scoreGain >= 0
                        ? `+${item.scoreGain} ĐIỂM SO VỚI ĐẦU VÀO`
                        : `${item.scoreGain} ĐIỂM SO VỚI ĐẦU VÀO`}
                    </span>
                  )}

                  {item.isGoalMet === true && (
                    <span className="student-stamp text-[#456E96]">
                      ĐẠT MỤC TIÊU ({item.targetScore})
                    </span>
                  )}

                  {item.isGoalMet === false && item.targetScore != null && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#FBF4DF] text-[#4F483F] border border-[#C0B6A4] font-bold">
                      Còn cách mục tiêu {item.targetScore - item.officialScore} điểm
                    </span>
                  )}

                  {item.courseRating != null && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF3B0] text-[#3A352F] border-[1.5px] border-[#8A8174] font-extrabold">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#3A352F]" />
                      <span>{item.courseRating}/5</span>
                    </span>
                  )}

                  {item.proofImageUrl && (
                    <a
                      href={item.proofImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#456E96] font-extrabold hover:underline"
                    >
                      <span>Xem giấy báo điểm</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {item.courseFeedback && (
                  <blockquote className="student-sticky-note px-4 py-3 text-sm text-[#3A352F] leading-relaxed">
                    &ldquo;{item.courseFeedback}&rdquo;
                  </blockquote>
                )}
              </article>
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
