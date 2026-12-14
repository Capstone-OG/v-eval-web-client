import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  RefreshCw,
  ArrowRight,
  Check
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import PrescriptionPracticeModal from '../../../components/modals/PrescriptionPracticeModal';
import { toast } from '../../../context/ToastContext';
import { canShowPrescription } from '../../../utils/prescriptionEligibility';
import { readForecastRange } from '../../../utils/forecastRange';
import {
  ChalkStarDoodle,
  PaperclipDoodle,
  PencilSquiggle,
  WashiTape
} from '../../../components/student/StationeryDoodles';

const STATUS_META = {
  ON_TRACK: {
    label: 'BÁM SÁT MỤC TIÊU',
    stampCls: 'text-[#4F7562]'
  },
  AT_RISK: {
    label: 'CẦN TĂNG TỐC',
    stampCls: 'text-[#B45309]'
  },
  CRITICAL: {
    label: 'TẬP TRUNG BÙ ĐIỂM',
    stampCls: 'text-[#B85B54]'
  },
  NO_TARGET: {
    label: 'CHƯA ĐẶT MỤC TIÊU',
    stampCls: 'text-[#6E665B]'
  }
};

const RULER_TICKS = [0, 300, 600, 900, 1200];

function formatCalculationSource(source) {
  const code = String(source || '').toUpperCase();
  if (code === 'AUTO_INIT') return 'Tổng hợp từ lịch sử làm bài';
  if (code === 'MANUAL') return 'Vừa cập nhật mới nhất';
  if (code.includes('DIAGNOSTIC')) return 'Từ bài kiểm tra đầu vào';
  if (code) return 'Từ bài thi thử gần nhất';
  return '';
}

function formatPrescriptionTitle(item) {
  const raw = String(item?.patternName || '').trim();
  return raw || 'Chuyên đề cần củng cố';
}

export default function ScorePredictionPanel({
  studentId,
  mode = 'full',
  onOpenFullForecast,
  onOpenPrescriptionInDag,
  onOpenPlarNode,
  onOpenAiTutorWithContext
}) {
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [startingSkillId, setStartingSkillId] = useState(null);
  const [timeBudgetHours, setTimeBudgetHours] = useState(6);
  const [activePrescription, setActivePrescription] = useState(null);
  const [eligibility, setEligibility] = useState({ studentId: null, allowed: false });
  const requestVersion = useRef(0);

  const loadForecast = useCallback(
    async (silent = false) => {
      const version = ++requestVersion.current;
      setEligibility({ studentId, allowed: false });
      setActivePrescription(null);
      if (!silent) setLoading(true);
      try {
        const [data, roadmap] = await Promise.all([
          practiceService.getMyForecast(studentId),
          studentId ? practiceService.getMyRoadmap(studentId).catch(() => null) : Promise.resolve(null)
        ]);
        if (version !== requestVersion.current) return;
        setForecastData(data);
        setEligibility({ studentId, allowed: canShowPrescription(roadmap, data, studentId) });
      } catch {
        if (version !== requestVersion.current) return;
        setForecastData(null);
      } finally {
        if (version === requestVersion.current) setLoading(false);
      }
    },
    [studentId]
  );

  useEffect(() => {
    loadForecast(false);
    return () => { requestVersion.current++; };
  }, [loadForecast]);

  useEffect(() => {
    const handleSync = () => loadForecast(true);
    window.addEventListener('veval:flow6-updated', handleSync);
    window.addEventListener('veval:submission-updated', handleSync);
    return () => {
      window.removeEventListener('veval:flow6-updated', handleSync);
      window.removeEventListener('veval:submission-updated', handleSync);
    };
  }, [loadForecast]);

  const handleRecalculate = async (overrideBudget = null) => {
    if (recalculating) return;
    setRecalculating(true);
    try {
      const budget = typeof overrideBudget === 'number' && Number.isFinite(overrideBudget)
        ? overrideBudget
        : timeBudgetHours;
      const res = await practiceService.recalculatePrediction({
        studentId,
        triggerSource: 'MANUAL',
        timeBudgetHours: budget
      });
      await loadForecast(true);
      const nextScore = res?.predictedScore ?? forecastData?.forecast?.predictedScore;
      const rangeText =
        res?.scoreRange?.min != null && res?.scoreRange?.max != null
          ? ` (${res.scoreRange.min}–${res.scoreRange.max})`
          : '';
      toast.success(
        nextScore != null
          ? `Đã cập nhật dự báo (${budget} giờ ôn): ${nextScore} điểm${rangeText}.`
          : `Đã cập nhật dự báo với quỹ ${budget} giờ ôn.`
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật điểm dự kiến lúc này.');
    } finally {
      setRecalculating(false);
    }
  };

  const handleStartPrescriptionPlar = async (item) => {
    if (!item) return;
    if ((!onOpenPrescriptionInDag && !onOpenPlarNode) || !item.skillId) {
      setActivePrescription({ ...item, patternName: item.displayTitle });
      return;
    }
    if (startingSkillId) return;
    setStartingSkillId(item.skillId);
    try {
      const res = await practiceService.startPrescriptionStage({
        skillId: item.skillId,
        patternId: item.patternId,
        studentId,
        unlockPrerequisites: true
      });
      if (res?.targetNodeLocked && res?.unmasteredPrerequisites?.length > 0) {
        const prereqNames = res.unmasteredPrerequisites.slice(0, 2).map((p) => p.skillName).join(', ');
        toast.info(`${res.message} Kiến thức nền đã mở trước: ${prereqNames}.`);
      } else if (res?.unmasteredPrerequisites?.length > 0) {
        const prereqNames = res.unmasteredPrerequisites.slice(0, 2).map((p) => p.skillName).join(', ');
        toast.info(`${res.message} Kiến thức nền nên ôn kèm: ${prereqNames}.`);
      } else {
        toast.success(res?.message || 'Đã đưa chuyên đề vào lộ trình ôn luyện.');
      }
      if (onOpenPrescriptionInDag) {
        onOpenPrescriptionInDag({
          nodeId: res?.roadmapNodeId || null,
          skillId: res?.skillId || item.skillId,
          domainCode: res?.domainCode || item.domainCode || null,
          targetNodeLocked: Boolean(res?.targetNodeLocked),
          recommendedStartNodeId: res?.recommendedStartNodeId || null
        });
      } else if (res?.roadmapNodeId) {
        onOpenPlarNode(res.roadmapNodeId);
      } else {
        setActivePrescription({ ...item, patternName: item.displayTitle });
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể đưa chuyên đề vào lộ trình lúc này.');
      setActivePrescription({ ...item, patternName: item.displayTitle });
    } finally {
      setStartingSkillId(null);
    }
  };

  if (loading && !forecastData) {
    return (
      <div role="status" className="student-paper p-6 text-sm font-bold text-[#6E665B] flex items-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#4F7562]" />
        <span>Đang tính dự báo điểm thi…</span>
      </div>
    );
  }

  const forecast = forecastData?.forecast || {};
  const showPrescription = eligibility.studentId === studentId && eligibility.allowed;
  const balance = forecastData?.balanceSheet || {};
  const prescriptions = (forecastData?.prescriptions || []).map((item, idx) => ({
    ...item,
    displayTitle: formatPrescriptionTitle(item, idx)
  }));

  const rawPredicted = Number(forecast.predictedScore ?? 0);
  const predictedScore = Number.isFinite(rawPredicted) && rawPredicted > 0 ? rawPredicted : 0;
  const scoreRange = forecastData?._source === 'backend' ? readForecastRange(forecastData) : null;
  const minScore = scoreRange?.min;
  const maxScore = scoreRange?.max;

  const rawTarget = Number(balance.targetScore ?? 0);
  const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : null;
  const deficitScore =
    targetScore != null
      ? Number(balance.deficitScore ?? Math.max(0, targetScore - predictedScore))
      : null;

  const statusKey = STATUS_META[balance.status]
    ? balance.status
    : deficitScore == null
      ? 'NO_TARGET'
      : deficitScore <= 0
        ? 'ON_TRACK'
        : deficitScore <= 80
          ? 'AT_RISK'
          : 'CRITICAL';
  const statusInfo = STATUS_META[statusKey];

  const minPct = scoreRange ? (minScore / 1200) * 100 : 0;
  const maxPct = scoreRange ? (maxScore / 1200) * 100 : 0;
  const predPct = Math.min(100, Math.max(0, (predictedScore / 1200) * 100));
  const targetPct = targetScore != null ? Math.min(100, Math.max(0, (targetScore / 1200) * 100)) : null;

  const unRemediedList = prescriptions.filter((p) => !p.isRemedied);
  const potentialRecovery = unRemediedList.reduce((sum, p) => sum + Number(p.deltaScore || 0), 0);
  const lastUpdatedLabel = forecast.lastUpdated
    ? new Date(forecast.lastUpdated).toLocaleDateString('vi-VN')
    : '';
  const sourceLabel = formatCalculationSource(forecast.calculationSource);

  if (mode === 'compact') {
    const topPrescription = unRemediedList[0] || prescriptions[0] || null;
    return (
      <>
        <section className="student-paper p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#3A352F]">
              Dự báo điểm thi ĐGNL
            </h3>
            <span className={`student-stamp text-[11px] ${statusInfo.stampCls}`}>
              {deficitScore == null
                ? 'CHƯA ĐẶT MỐC'
                : deficitScore <= 0
                  ? 'ĐẠT MỤC TIÊU'
                  : `THIẾU ${deficitScore}Đ`}
            </span>
          </div>

          <div className="student-chalkboard p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#D5E8DC]">Điểm dự kiến</div>
                <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                  <span className="text-2xl font-bold text-[#FAF6EA]">
                    {predictedScore > 0 ? predictedScore : '—'}
                  </span>
                  <span className="text-xs text-[#D5E8DC]">/ 1.200</span>
                </div>
              </div>
              {scoreRange && (
                <div className="text-right tabular-nums">
                  <div className="text-xs font-medium text-[#D5E8DC]">Khoảng 95%</div>
                  <div className="text-xs font-bold text-[#F6E6A0]">
                    {minScore} – {maxScore}
                  </div>
                </div>
              )}
            </div>

            <div className="relative h-2.5 rounded-full bg-white/15 border border-white/25 overflow-hidden">
              {scoreRange && (
                <div
                  className="absolute top-0 bottom-0 bg-[#93C5FD]/60 rounded-full"
                  style={{ left: `${minPct}%`, width: `${Math.max(3, maxPct - minPct)}%` }}
                />
              )}
              {predictedScore > 0 && (
                <div
                  className="absolute top-0 bottom-0 w-1.5 bg-[#FAF6EA] rounded-full"
                  style={{ left: `calc(${predPct}% - 3px)` }}
                />
              )}
              {targetPct != null && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-[#F6E6A0]"
                  style={{ left: `calc(${targetPct}% - 2px)` }}
                />
              )}
            </div>

            {targetScore != null && (
              <div className="text-xs text-[#D5E8DC] tabular-nums">
                Mục tiêu: <strong className="font-bold text-[#F6E6A0]">{targetScore} điểm</strong>
              </div>
            )}
          </div>

          {showPrescription && topPrescription && (
            <div className="pt-3 border-t-2 border-dashed border-[#E0D8C8] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#92400E] bg-[#FFF3B0] border border-[#9A9081] px-2 py-0.5 rounded-md tabular-nums">
                  Ưu tiên #{topPrescription.priorityRank}
                </span>
                <span className="font-bold text-[#357A5A] tabular-nums">
                  +{topPrescription.deltaScore} điểm
                </span>
              </div>
              <div className="text-sm font-extrabold text-[#3A352F] line-clamp-2">
                {topPrescription.displayTitle}
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleStartPrescriptionPlar(topPrescription)}
                  disabled={startingSkillId === topPrescription.skillId}
                  className="student-btn-primary flex-1 py-2 px-3 disabled:opacity-60 text-xs font-extrabold cursor-pointer"
                >
                  {startingSkillId === topPrescription.skillId
                    ? 'Đang mở lộ trình…'
                    : topPrescription.isRemedied
                      ? 'Mở lại trên lộ trình'
                      : 'Đưa vào lộ trình'}
                </button>
                {onOpenFullForecast && (
                  <button
                    type="button"
                    onClick={onOpenFullForecast}
                    className="student-btn-paper py-2 px-3 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Chi tiết</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        <PrescriptionPracticeModal
          isOpen={showPrescription && Boolean(activePrescription)}
          onClose={() => setActivePrescription(null)}
          prescription={activePrescription}
          studentId={studentId}
          onRemedySuccess={() => loadForecast(true)}
          onOpenAiTutorWithContext={onOpenAiTutorWithContext}
        />
      </>
    );
  }

  return (
    <>
      <section className="student-paper p-5 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b-2 border-dashed border-[#E0D8C8]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-handwriting-bold text-xl font-bold text-[#3A352F]">
                Bảng xanh dự báo điểm thi
              </h2>
              <span className={`student-stamp text-xs ${statusInfo.stampCls}`}>
                {statusInfo.label}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#6E665B]">
              Ước lượng điểm hiện tại trên thang 1.200 và các chuyên đề ưu tiên giúp bù điểm nhanh.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleRecalculate()}
            disabled={recalculating}
            className="student-btn-primary inline-flex items-center gap-1.5 px-4 py-2 disabled:opacity-60 text-xs font-extrabold self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? 'animate-spin' : ''}`} />
            <span>{recalculating ? 'Đang tính lại…' : 'Cập nhật dự báo'}</span>
          </button>
        </div>

        {/* Top 2-Col Band: Classroom Chalkboard + Target Comparison Sheet */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 cols: Wooden-Tray Chalkboard Scale */}
          <div className="lg:col-span-7 student-chalkboard p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#D5E8DC] flex items-center gap-1.5">
                  <ChalkStarDoodle color="#F6E6A0" className="w-4 h-4" />
                  <span>Điểm dự kiến hiện tại</span>
                </div>
                <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                  <span className="text-4xl sm:text-5xl font-bold tracking-tight text-[#FAF6EA]">
                    {predictedScore > 0 ? predictedScore : '—'}
                  </span>
                  <span className="text-sm font-semibold text-[#D5E8DC]">/ 1.200 điểm</span>
                </div>
              </div>

              {scoreRange && (
                <div className="text-left sm:text-right tabular-nums bg-white/10 border border-dashed border-[#FAF6EA]/40 rounded-xl px-3.5 py-2">
                  <div className="text-xs font-medium text-[#D5E8DC]">
                    Khoảng tin cậy 95%{forecast?.sem ? ` (±${forecast.sem})` : ''}
                  </div>
                  <div className="text-base font-bold text-[#F6E6A0] mt-0.5">
                    {minScore} – {maxScore} điểm
                  </div>
                </div>
              )}
            </div>

            {/* Chalk Ruler 0 - 1200 */}
            <div className="space-y-2">
              <div className="relative h-4 rounded-full bg-black/25 border-2 border-[#FAF6EA]/45 overflow-hidden">
                {scoreRange && (
                  <div
                    className="absolute top-0 bottom-0 bg-[#93C5FD]/55 rounded-full"
                    style={{ left: `${minPct}%`, width: `${Math.max(3, maxPct - minPct)}%` }}
                    title={`Khoảng dự kiến: ${minScore} – ${maxScore} điểm`}
                  />
                )}
                {predictedScore > 0 && (
                  <div
                    className="absolute top-0 bottom-0 w-2 bg-[#FAF6EA] rounded-full"
                    style={{ left: `calc(${predPct}% - 4px)` }}
                    title={`Điểm dự kiến: ${predictedScore} điểm`}
                  />
                )}
                {targetPct != null && (
                  <div
                    className="absolute top-0 bottom-0 w-1.5 bg-[#F6E6A0]"
                    style={{ left: `calc(${targetPct}% - 3px)` }}
                    title={`Mục tiêu: ${targetScore} điểm`}
                  />
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] font-semibold text-[#D5E8DC] tabular-nums">
                {RULER_TICKS.map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-dashed border-white/25 text-xs text-[#E8F4EC]">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FAF6EA]" />
                  Dự kiến: <strong className="font-bold text-white">{predictedScore > 0 ? `${predictedScore}` : '—'}</strong>
                </span>
                {targetScore != null && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#F6E6A0]" />
                    Mục tiêu: <strong className="font-bold text-[#F6E6A0]">{targetScore}</strong>
                  </span>
                )}
                {sourceLabel && (
                  <span className="text-[#D5E8DC]">
                    Nguồn: <strong className="text-white">{sourceLabel}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Warm Paper Comparison Note */}
          <div className="lg:col-span-5 student-paper-soft bg-[#FCF9EE] p-5 flex flex-col justify-between gap-4">
            <WashiTape tone="mint" className="w-20 h-5 absolute -top-2.5 right-6 -rotate-2 pointer-events-none" />

            <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#E0D8C8]">
              <h3 className="text-sm font-semibold text-[#3A352F]">
                Đối chiếu mục tiêu
              </h3>
              {lastUpdatedLabel && (
                <span className="text-xs font-medium text-[#6E665B] tabular-nums">
                  {lastUpdatedLabel}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 divide-x-2 divide-dashed divide-[#DFD7C7]">
              <div className="pr-4">
                <div className="text-xs font-semibold text-[#6E665B]">Mục tiêu đăng ký</div>
                <div className="text-[28px] leading-tight font-bold text-[#357A5A] mt-1 tabular-nums">
                  {targetScore != null ? targetScore : '—'}
                </div>
                <div className="text-xs font-medium text-[#6E665B]">
                  {targetScore != null ? 'điểm ĐGNL' : 'Chưa thiết lập'}
                </div>
              </div>

              <div className="pl-4">
                <div className="text-xs font-semibold text-[#6E665B]">Cần cải thiện</div>
                <div
                  className={`text-[28px] leading-tight font-bold mt-1 tabular-nums ${
                    deficitScore == null
                      ? 'text-[#5C5449]'
                      : deficitScore <= 0
                        ? 'text-[#357A5A]'
                        : deficitScore <= 80
                          ? 'text-[#B45309]'
                          : 'text-[#C45A4C]'
                  }`}
                >
                  {deficitScore == null ? '—' : deficitScore <= 0 ? 'Đạt' : `-${deficitScore}`}
                </div>
                <div className="text-xs font-medium text-[#6E665B]">
                  {deficitScore != null && deficitScore > 0 ? 'điểm còn thiếu' : 'so với mục tiêu'}
                </div>
              </div>
            </div>

            <p className="pt-3 border-t-2 border-dashed border-[#E0D8C8] text-xs sm:text-[13px] text-[#4F483F] leading-relaxed">
              {deficitScore == null ? (
                'Cập nhật điểm mục tiêu trong phần tài khoản để theo dõi khoảng cách cần bù.'
              ) : deficitScore <= 0 ? (
                <>
                  Điểm dự kiến đã <strong className="student-highlighter-mint text-[#357A5A]">đạt mục tiêu</strong>. Duy trì làm bài đều để giữ phong độ.
                </>
              ) : showPrescription && unRemediedList.length > 0 ? (
                <>
                  Hoàn thành <strong className="text-[#3A352F]">{unRemediedList.length} chuyên đề ưu tiên</strong> bên dưới dự kiến bù thêm khoảng{' '}
                  <strong className="student-highlighter font-bold text-[#3A352F] tabular-nums">+{potentialRecovery} điểm</strong>.
                </>
              ) : (
                'Tiếp tục hoàn thành các chặng trong lộ trình học để nâng điểm dự báo.'
              )}
            </p>
          </div>
        </div>

        {/* Priority Recovery Notes */}
        {showPrescription && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#3A352F]">
                  Giấy nhớ chuyên đề bù điểm ưu tiên
                </h3>
                <PencilSquiggle color="#C45A4C" className="w-32 h-2.5 mt-0.5" />
                <p className="text-xs text-[#6E665B] mt-1">
                  Chọn quỹ giờ ôn để sắp xếp các chuyên đề tăng điểm nhanh nhất vào lộ trình học.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3A352F] bg-[#FFFDF5] border-[1.5px] border-[#8A8174] shadow-[2px_2px_0_rgba(138,129,116,0.2)] rounded-xl px-3 py-1.5">
                  <span>Quỹ giờ ôn:</span>
                  <select
                    value={timeBudgetHours}
                    onChange={(e) => {
                      const nextBudget = Number(e.target.value);
                      setTimeBudgetHours(nextBudget);
                      handleRecalculate(nextBudget);
                    }}
                    disabled={recalculating}
                    className="bg-transparent font-bold text-[#357A5A] tabular-nums focus:outline-none cursor-pointer"
                  >
                    <option value={3}>3.0 giờ</option>
                    <option value={4.5}>4.5 giờ</option>
                    <option value={6}>6.0 giờ</option>
                    <option value={8}>8.0 giờ</option>
                    <option value={10}>10.0 giờ</option>
                  </select>
                </label>

                <span className="px-3 py-1.5 rounded-xl bg-[#FAF6E8] border-[1.5px] border-[#8A8174] text-[#3A352F] text-xs font-bold tabular-nums">
                  Xong {prescriptions.filter((p) => p.isRemedied).length}/{prescriptions.length}
                </span>
              </div>
            </div>

            {prescriptions.length === 0 ? (
              <div className="rounded-xl bg-[#FBF4DF] border-[1.5px] border-dashed border-[#B5AA98]/35 p-6 text-center text-xs font-bold text-[#6E665B]">
                Chưa có chuyên đề bù điểm. Nhấn &ldquo;Cập nhật dự báo&rdquo; để tổng hợp từ bài làm mới nhất.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
                {prescriptions.map((item) => {
                  const isDone = Boolean(item.isRemedied);
                  const isInRoadmap =
                    item.prescriptionStatus === 'IN_PROGRESS' ||
                    item.prescriptionStatus === 'ADDED_TO_ROADMAP';
                  const hasRoi = Number(item.roiScore) > 0;
                  const isTop = !isDone && item.priorityRank === 1;

                  return (
                    <article
                      key={item.patternId}
                      className={`p-5 pt-6 flex flex-col justify-between gap-4 transition-transform duration-150 hover:rotate-0 ${
                        isDone
                          ? 'student-sticky-mint'
                          : isTop
                            ? 'student-sticky-note -rotate-[0.7deg]'
                            : 'student-paper-soft rotate-[0.4deg]'
                      }`}
                    >
                      {isTop ? (
                        <WashiTape tone="peach" className="w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-2 pointer-events-none" />
                      ) : !isDone ? (
                        <PaperclipDoodle className="w-5 h-10 absolute -top-3 left-4 pointer-events-none" />
                      ) : null}

                      <div className="space-y-3">
                        <div className={`flex items-center justify-between gap-2 text-xs ${!isTop && !isDone ? 'pl-5' : ''}`}>
                          {isDone ? (
                            <span className="student-stamp text-[11px] text-[#4F7562]">
                              ĐÃ KHẮC PHỤC
                            </span>
                          ) : (
                            <span
                              className={`px-2.5 py-0.5 rounded-md border-[1.5px] border-[#8A8174] font-extrabold ${
                                isInRoadmap
                                  ? 'bg-[#EFF4F9] text-[#456E96]'
                                  : isTop
                                    ? 'bg-[#B85B54] text-white'
                                    : 'bg-[#F6ECD1] text-[#3A352F]'
                              }`}
                            >
                              {isInRoadmap ? 'Đang trong lộ trình' : `Ưu tiên #${item.priorityRank}`}
                            </span>
                          )}

                          {hasRoi && (
                            <span className="font-mono font-extrabold text-[#5C5449] tabular-nums">
                              +{Math.round(Number(item.roiScore))} đ/h
                            </span>
                          )}
                        </div>

                        <h4 className="text-sm sm:text-[15px] font-extrabold text-[#3A352F] leading-snug">
                          {item.displayTitle}
                        </h4>

                        <div className="grid grid-cols-2 gap-3 py-2.5 border-y-2 border-dashed border-[#E0D8C8] tabular-nums">
                          <div>
                            <div className="text-xs font-semibold text-[#6E665B]">Tăng dự kiến</div>
                            <div className="text-sm font-mono font-black text-[#4F7562] mt-0.5">
                              +{item.deltaScore} điểm
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#6E665B]">Thời lượng ôn</div>
                            <div className="text-sm font-mono font-black text-[#3A352F] mt-0.5">
                              {item.studyHoursNeeded} giờ
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={startingSkillId === item.skillId}
                        onClick={() => handleStartPrescriptionPlar(item)}
                        className={`w-full py-2.5 px-3.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer ${
                          isDone ? 'student-btn-paper' : 'student-btn-primary'
                        }`}
                      >
                        {startingSkillId === item.skillId ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Đang đưa vào lộ trình…</span>
                          </>
                        ) : isDone ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Mở lại trên lộ trình</span>
                          </>
                        ) : isInRoadmap ? (
                          <>
                            <span>Xem vị trí trên lộ trình</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Đưa vào lộ trình (+{item.deltaScore} điểm)</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      <PrescriptionPracticeModal
        isOpen={showPrescription && Boolean(activePrescription)}
        onClose={() => setActivePrescription(null)}
        prescription={activePrescription}
        studentId={studentId}
        onRemedySuccess={() => loadForecast(true)}
        onOpenAiTutorWithContext={onOpenAiTutorWithContext}
      />
    </>
  );
}
