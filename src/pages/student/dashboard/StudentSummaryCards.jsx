import { ArrowRight } from 'lucide-react';
import {
  ChalkStarDoodle,
  RedPenCircle,
  WashiTape
} from '../../../components/student/StationeryDoodles';

const formatFriendlyMilestoneTitle = (title) => {
  const cleaned = String(title || '')
    .replace(/thích ứng/gi, 'trọng tâm')
    .replace(/\bDAG\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || 'Chưa khởi tạo lộ trình';
};

export default function StudentSummaryCards({
  data = {},
  currentUser = null,
  onOpenRadar,
  onOpenDAG,
  onOpenZPD,
  onOpenAnalytics
}) {
  const roadmap = data.roadmapProgress || { completedMilestones: 0, totalMilestones: 0, progressPercentage: 0 };
  const streak = data.streakAnalytics || {};

  const estimatedScore = Number(data.currentEstimatedScore ?? 0);
  // Zero hardcode: only use real targetScore from DB or profile
  const rawTarget = Number(data.targetScore ?? currentUser?.targetScore ?? 0);
  const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : null;
  const scoreGap = targetScore != null ? Math.max(0, targetScore - estimatedScore) : null;
  const goalPct =
    targetScore != null && estimatedScore > 0
      ? Math.min(100, Math.round((estimatedScore / targetScore) * 100))
      : null;

  const validInterval =
    estimatedScore > 0 && data.confidenceInterval && data.confidenceInterval !== '0 - 25'
      ? data.confidenceInterval
      : null;

  const completed = Number(roadmap.completedMilestones ?? 0);
  const total = Number(roadmap.totalMilestones ?? 0);
  const progressPct = Math.min(100, Math.max(0, Number(roadmap.progressPercentage ?? 0)));
  const currentStreak = Number(streak.currentStreak ?? 0);
  const longestStreak = Number(streak.longestStreak ?? 0);

  return (
    <section
      aria-label="Chỉ số học tập"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 pt-1"
    >
      {/* 1. Zone 2 (Pastel Sky): Điểm Dự Kiến — Giấy kiểm tra xanh nhạt + Khoanh bút đỏ */}
      <article className="student-paper-sky p-5 flex flex-col justify-between gap-3 sm:-rotate-[0.6deg] hover:rotate-0 transition-transform duration-150">
        <WashiTape
          tone="blue"
          className="w-20 h-5 absolute -top-2.5 left-6 -rotate-2 pointer-events-none"
        />
        <div>
          <div className="text-xs font-semibold text-[#2F6FA8]">
            Điểm dự kiến
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="relative inline-flex items-baseline px-2.5 py-0.5">
              {estimatedScore > 0 && (
                <RedPenCircle className="absolute -inset-x-2 -inset-y-1.5 w-[calc(100%+16px)] h-[calc(100%+12px)] pointer-events-none" />
              )}
              <span className="relative text-[28px] leading-tight font-bold tracking-tight text-[#255C8C] tabular-nums">
                {estimatedScore > 0 ? estimatedScore : '—'}
              </span>
            </span>
            <span className="text-xs font-semibold text-[#5A7A99] tabular-nums">/ 1.200</span>
          </div>
          <p className="mt-2 text-xs font-medium text-[#4A627A] tabular-nums">
            {validInterval ? `Khoảng tin cậy: ${validInterval}` : 'Chưa có bài đánh giá'}
          </p>
        </div>
        {onOpenRadar && (
          <button
            type="button"
            onClick={onOpenRadar}
            className="inline-flex items-center justify-between pt-3 border-t-2 border-dashed border-[#BCD9F0] text-xs font-semibold text-[#2F6FA8] hover:text-[#1D4E7B] transition-colors cursor-pointer"
          >
            <span>Biểu đồ 4 miền</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </article>

      {/* 2. Zone 3 (Pastel Peach): Mục Tiêu Cá Nhân — Giấy cam đào nhẹ & Con dấu san hô */}
      <article className="student-paper-peach p-5 flex flex-col justify-between gap-3 sm:rotate-[0.5deg] hover:rotate-0 transition-transform duration-150">
        <WashiTape
          tone="peach"
          className="w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-2 pointer-events-none"
        />
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#B35043]">
              Mục tiêu cá nhân
            </span>
            {scoreGap !== null && estimatedScore > 0 && (
              <span
                className={`student-stamp text-[11px] tabular-nums ${
                  scoreGap <= 0
                    ? 'text-[#357A5A] bg-[#EAF6EE]'
                    : scoreGap <= 80
                      ? 'text-[#A8721A] bg-[#FFF6D6]'
                      : 'text-[#C45A4C] bg-[#FFFFFF]/80'
                }`}
              >
                {scoreGap <= 0 ? 'ĐẠT MỐC' : `THIẾU ${scoreGap}Đ`}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[28px] leading-tight font-bold tracking-tight text-[#3A352F] tabular-nums">
              {targetScore != null ? targetScore : '—'}
            </span>
            <span className="text-xs font-semibold text-[#8A6259]">
              {targetScore != null ? 'điểm' : 'chưa đặt'}
            </span>
          </div>
          <p className="mt-2 text-xs font-medium text-[#70534C] tabular-nums">
            {goalPct != null
              ? `Đạt ${goalPct}% mục tiêu đã đặt`
              : targetScore != null
                ? 'Chưa có điểm so sánh'
                : 'Cập nhật trong Cài đặt hồ sơ'}
          </p>
        </div>
        {onOpenZPD && (
          <button
            type="button"
            onClick={onOpenZPD}
            className="inline-flex items-center justify-between pt-3 border-t-2 border-dashed border-[#ECC4B7] text-xs font-semibold text-[#C45A4C] hover:text-[#9F4135] transition-colors cursor-pointer"
          >
            <span>Luyện trọng tâm</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </article>

      {/* 3. Zone 1 (Pastel Mint): Tiến Độ Lộ Trình — Giấy ô vuông bạc hà */}
      <article className="student-paper-mint p-5 flex flex-col justify-between gap-3 sm:-rotate-[0.4deg] hover:rotate-0 transition-transform duration-150">
        <WashiTape
          tone="mint"
          className="w-20 h-5 absolute -top-2.5 right-10 rotate-1 pointer-events-none"
        />
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#2D6E4F]">
              Tiến độ lộ trình
            </span>
            <span className="text-xs font-semibold bg-[#FFFFFF]/90 border border-[#8AC0A2] px-2 py-0.5 rounded-md text-[#2D6E4F] tabular-nums">
              {completed}/{total} chặng
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[28px] leading-tight font-bold tracking-tight text-[#2B684B] tabular-nums">
              {total > 0 ? `${progressPct}%` : '—'}
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-3 w-full rounded-md bg-[#FFFFFF] border-[1.5px] border-[#82B99B] overflow-hidden">
              <div
                className="student-pencil-hatch h-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p
              className="text-xs font-medium text-[#3C5C4C] truncate"
              title={formatFriendlyMilestoneTitle(roadmap.currentMilestoneTitle)}
            >
              {formatFriendlyMilestoneTitle(roadmap.currentMilestoneTitle)}
            </p>
          </div>
        </div>
        {onOpenDAG && (
          <button
            type="button"
            onClick={onOpenDAG}
            className="inline-flex items-center justify-between pt-3 border-t-2 border-dashed border-[#B7DBC6] text-xs font-semibold text-[#2D6E4F] hover:text-[#1F5139] transition-colors cursor-pointer"
          >
            <span>Mở lộ trình</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </article>

      {/* 4. Zone 4 (Pastel Butter): Chuỗi Tự Học — Giấy nhớ vàng bơ dán băng dính vàng */}
      <article className="student-sticky-note p-5 flex flex-col justify-between gap-3 sm:rotate-[1deg] hover:rotate-0 transition-transform duration-150">
        <WashiTape
          tone="cream"
          className="w-20 h-5 absolute -top-2.5 right-6 rotate-3 pointer-events-none"
        />
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#8A6117]">
              Chuỗi tự học
            </span>
            {currentStreak > 0 && <ChalkStarDoodle color="#F6D574" className="w-5 h-5" />}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-[28px] leading-tight font-bold tracking-tight text-[#3A352F] tabular-nums ${
                currentStreak > 0 ? 'student-highlighter-mint' : ''
              }`}
            >
              {currentStreak}
            </span>
            <span className="text-xs font-semibold text-[#7A5416]">
              ngày liên tiếp
            </span>
          </div>
          <p className="mt-2 text-xs font-medium text-[#7A5416] tabular-nums">
            Kỷ lục: <strong className="font-semibold text-[#3A352F]">{longestStreak} ngày</strong>
            {streak.hasStreakFreeze ? ' · Có lượt giữ chuỗi' : ''}
          </p>
        </div>
        {onOpenAnalytics && (
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="inline-flex items-center justify-between pt-3 border-t-2 border-dashed border-[#E2C87E] text-xs font-semibold text-[#7A5416] hover:text-[#573A0C] transition-colors cursor-pointer"
          >
            <span>Học bạ &amp; dự báo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </article>
    </section>
  );
}
