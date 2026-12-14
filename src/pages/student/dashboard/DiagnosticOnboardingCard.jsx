import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import { tokenStorage } from '../../../services/apiClient';
import { completedDiagnosticExamIds, DIAGNOSTIC_TARGET } from '../../../components/diagnostic/diagnosticEligibility.js';
import { readDraft } from '../../../components/diagnostic/diagnosticRecovery.js';
import {
  PencilArrowDoodle,
  PencilSquiggle,
  WashiTape
} from '../../../components/student/StationeryDoodles';

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/thích ứng/gi, 'trọng tâm')
    .replace(/\bDAG\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function DiagnosticOnboardingCard({
  currentUser,
  onOpenDiagnostic,
  onOpenRoadmap,
  activation,
  studentDashboard = null
}) {
  const studentId = currentUser?.userId || currentUser?.id || currentUser?.studentId;
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const roadmapProgress = studentDashboard?.roadmapProgress || null;
  const hasUnlockedRoadmap =
    activation?.step === 'ready' ||
    Boolean(activation?.paid) ||
    (!activation?.step && Number(roadmapProgress?.totalMilestones ?? 0) > 0);

  useEffect(() => {
    let active = true;
    const isCurrent = () =>
      active &&
      (tokenStorage.getUser()?.userId || tokenStorage.getUser()?.id || tokenStorage.getUser()?.studentId) === studentId;
    setLoading(true);
    setFailed(false);
    setProgress(null);
    if (!studentId || !tokenStorage.getAccessToken()) {
      setLoading(false);
      setFailed(true);
      return;
    }
    practiceService
      .getDiagnosticHistory(studentId)
      .then((history) => {
        if (!isCurrent()) return;
        const ids = completedDiagnosticExamIds(history, studentId);
        const draft = readDraft(localStorage, studentId);
        const pending = draft && !ids.has(draft.exam.id) ? draft : null;
        const locked =
          pending &&
          (pending.payload ||
            pending.warnings >= 3 ||
            Date.now() >= pending.clock.startedAt + pending.clock.durationMs);
        setProgress({ count: ids.size, pending: Boolean(pending), locked: Boolean(locked) });
      })
      .catch(() => {
        if (isCurrent()) setFailed(true);
      })
      .finally(() => {
        if (isCurrent()) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId, reload]);

  const complete = progress?.count >= DIAGNOSTIC_TARGET || hasUnlockedRoadmap;

  // Trường hợp 1: Đã làm đầu vào nhưng chưa hoàn tất kích hoạt lộ trình
  if (complete && !hasUnlockedRoadmap && activation && activation.step !== 'ready') {
    return (
      <section
        aria-label="Chuẩn bị lộ trình học"
        className="student-sticky-note p-6 flex flex-col justify-between gap-4 -rotate-[0.4deg] hover:rotate-0 transition-transform"
      >
        <WashiTape tone="mint" className="w-24 h-5 absolute -top-2.5 left-8 -rotate-2 pointer-events-none" />
        <div className="space-y-2">
          <span className="student-stamp text-xs text-[#4F7562]">ĐÃ XONG ĐẦU VÀO</span>
          <h2 className="font-handwriting-bold text-xl font-bold text-[#3A352F]">
            Hoàn tất bước kích hoạt lộ trình
          </h2>
          <p className="text-sm leading-relaxed text-[#4F483F]">
            Cập nhật thông tin hồ sơ và chọn gói học để mở toàn bộ lộ trình ôn tập cá nhân.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t-2 border-dashed border-[#D8D0C0]">
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="student-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold cursor-pointer"
          >
            <span>Tiếp tục kích hoạt</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="text-sm font-bold text-[#456E96] hover:underline cursor-pointer"
          >
            Xem kết quả đầu vào
          </button>
        </div>
      </section>
    );
  }

  // Trường hợp 2a: Đã hoàn thành — dạng thu gọn
  if (complete && isCollapsed) {
    return (
      <div className="student-paper px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-semibold text-[#3A352F] text-sm">
            {cleanTitle(roadmapProgress?.currentMilestoneTitle) || 'Lộ trình học đang hoạt động'}
          </span>
          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="text-xs font-bold text-[#456E96] hover:underline cursor-pointer"
          >
            Kết quả đầu vào
          </button>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="student-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            <span>Tiếp tục học</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            className="text-xs font-bold text-[#6E665B] hover:text-[#3A352F] cursor-pointer"
          >
            Mở rộng
          </button>
        </div>
      </div>
    );
  }

  // Trường hợp 2b: Đã kích hoạt lộ trình — Tờ ghi chú chặng học hiện tại
  if (complete) {
    const completedCount = Number(roadmapProgress?.completedMilestones ?? 0);
    const totalCount = Number(roadmapProgress?.totalMilestones ?? 0);
    const progressPct = Number(roadmapProgress?.progressPercentage ?? 0);
    const targetScore = Number(studentDashboard?.targetScore ?? 0);
    const currentScore = Number(studentDashboard?.currentEstimatedScore ?? 0);

    return (
      <section
        aria-label="Chặng học tập hiện tại"
        className="student-paper p-6 flex flex-col justify-between gap-5"
      >
        <WashiTape tone="blue" className="w-24 h-5 absolute -top-2.5 left-10 -rotate-1 pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="student-stamp text-xs text-[#4F7562]">CHẶNG ĐANG MỞ</span>
              {totalCount > 0 && (
                <span className="font-mono text-xs font-bold text-[#5C5449] bg-[#F7EED3] border border-[#C9C0AE] px-2 py-0.5 rounded-md tabular-nums">
                  {completedCount}/{totalCount} chặng ({progressPct}%)
                </span>
              )}
            </div>

            <div>
              <h2 className="font-handwriting-bold text-xl sm:text-2xl font-bold tracking-tight text-[#3A352F] leading-snug">
                {cleanTitle(roadmapProgress?.currentMilestoneTitle) || 'Lộ trình ôn tập cá nhân'}
              </h2>
              <PencilSquiggle color="#456E96" className="w-32 h-2.5 mt-0.5" />
            </div>

            <p className="text-sm text-[#5C5449] leading-relaxed max-w-xl">
              {targetScore > 0 && currentScore > 0
                ? currentScore >= targetScore
                  ? `Điểm dự kiến đã đạt mốc mục tiêu ${targetScore}. Duy trì luyện tập để giữ phong độ.`
                  : `Còn cách mục tiêu ${targetScore - currentScore} điểm. Hoàn thành chặng này để nâng điểm nhanh nhất.`
                : 'Tiếp tục hoàn thành chặng đang mở để hệ thống cập nhật tiến độ thực tế.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            className="self-start text-xs font-bold text-[#6E665B] hover:text-[#3A352F] underline decoration-dashed cursor-pointer shrink-0"
          >
            Thu gọn
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-dashed border-[#E0D8C8]">
          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="text-xs sm:text-sm font-bold text-[#456E96] hover:underline cursor-pointer"
          >
            Xem lại kết quả đánh giá đầu vào
          </button>

          <div className="flex items-center gap-2">
            <PencilArrowDoodle className="hidden sm:block w-11 h-6 text-[#3A352F]" />
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold cursor-pointer"
            >
              <span>Tiếp tục học lộ trình</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Trường hợp 3: Chưa hoàn thành đánh giá đầu vào — Sticky note dán băng dính
  const title = loading
    ? 'Đang kiểm tra đánh giá đầu vào…'
    : failed
      ? 'Chưa tải được tiến độ đầu vào'
      : progress?.locked
        ? 'Bài đánh giá đang chờ nộp'
        : progress?.pending
          ? 'Tiếp tục bài đánh giá đang làm dở'
          : 'Bắt đầu bài đánh giá năng lực đầu vào';
  const description = loading
    ? 'Vui lòng chờ trong giây lát.'
    : failed
      ? 'Thử tải lại để đồng bộ đúng tiến độ của bạn.'
      : progress?.locked
        ? 'Bài làm đã hết giờ hoặc đã khóa. Mở lại để nộp và nhận kết quả.'
        : progress?.pending
          ? 'Tiến độ bài làm đã được lưu. Mở lại để hoàn thành với thời gian còn lại.'
          : 'Hoàn thành bài khảo sát đầu vào để xác định điểm mạnh, điểm yếu và mở lộ trình học cá nhân.';
  const action = failed
    ? 'Thử lại'
    : progress?.locked
      ? 'Mở bài đã chốt'
      : progress?.pending
        ? 'Tiếp tục làm bài'
        : 'Bắt đầu làm bài';

  return (
    <section
      aria-label="Đánh giá đầu vào"
      className="student-sticky-note p-6 flex flex-col justify-between gap-5 -rotate-[0.4deg] hover:rotate-0 transition-transform"
    >
      <WashiTape tone="peach" className="w-24 h-5 absolute -top-2.5 left-10 -rotate-2 pointer-events-none" />

      <div className="space-y-2">
        <span className="student-stamp text-xs text-[#92400E]">BƯỚC 1 · ĐẦU VÀO</span>
        <h2 className="font-handwriting-bold text-xl sm:text-2xl font-bold text-[#3A352F] leading-snug">
          {title}
        </h2>
        <p className="text-sm text-[#4F483F] leading-relaxed max-w-xl">{description}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-dashed border-[#D8D0C0]">
        <span className="text-xs font-semibold text-[#7A5416]">
          Làm bài trực tiếp trên trình duyệt
        </span>
        <div className="flex items-center gap-2">
          <PencilArrowDoodle className="hidden sm:block w-11 h-6" />
          <button
            type="button"
            disabled={loading}
            onClick={failed ? () => setReload((value) => value + 1) : onOpenDiagnostic}
            className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold disabled:opacity-50 cursor-pointer"
          >
            {failed && <RefreshCw className="h-4 w-4" />}
            <span>{loading ? 'Đang tải…' : action}</span>
            {!loading && !failed && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </section>
  );
}
