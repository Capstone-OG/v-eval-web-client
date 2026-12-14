import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  TrendingUp,
  Target,
  Zap,
  Clock,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  Scale,
  Gauge
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService.js';
import PrescriptionPracticeModal from '../../../components/modals/PrescriptionPracticeModal.jsx';
import { toast } from '../../../context/ToastContext.jsx';
import { canShowPrescription } from '../../../utils/prescriptionEligibility.js';
import { readForecastRange } from '../../../utils/forecastRange.js';

const STATUS_META = {
  ON_TRACK: {
    label: 'Đang bám sát mục tiêu',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotCls: 'bg-emerald-500'
  },
  AT_RISK: {
    label: 'Cần tăng tốc ôn luyện',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
    dotCls: 'bg-amber-500'
  },
  CRITICAL: {
    label: 'Cần tập trung bù điểm',
    badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
    dotCls: 'bg-rose-600'
  }
};

function formatCalculationSource(source) {
  const code = String(source || '').toUpperCase();
  if (code === 'AUTO_INIT') return 'Tổng hợp từ lịch sử làm bài';
  if (code === 'MANUAL') return 'Vừa cập nhật mới nhất';
  if (code.includes('DIAGNOSTIC')) return 'Từ bài kiểm tra đầu vào';
  return 'Từ bài thi thử gần nhất';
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
      toast.success(
        `Đã tối ưu Toa Knapsack (${budget}h): Dự báo ${res?.predictedScore ?? forecastData?.forecast?.predictedScore} điểm [${res?.scoreRange?.min ?? '—'}–${res?.scoreRange?.max ?? '—'}]!`
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật điểm dự kiến lúc này.');
    } finally {
      setRecalculating(false);
    }
  };

  const handleStartPrescriptionPlar = async (item) => {
    if (!item) return;
    // Nếu không có handler điều hướng vào Sơ đồ DAG / P-L-A-R hoặc thiếu skillId -> dùng modal dự phòng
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
        toast.info(
          `${res.message} Kiến thức nền đã mở trước: ${prereqNames}.`
        );
      } else if (res?.unmasteredPrerequisites?.length > 0) {
        const prereqNames = res.unmasteredPrerequisites.slice(0, 2).map((p) => p.skillName).join(', ');
        toast.info(
          `${res.message} Lưu ý kiến thức nền cần ôn kèm: ${prereqNames}.`
        );
      } else {
        toast.success(res?.message || 'Đã đưa chuyên đề vào nhóm ưu tiên Toa bù điểm trên Lộ trình!');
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
      toast.error(err?.message || 'Không thể đưa chuyên đề vào lộ trình P-L-A-R lúc này.');
      setActivePrescription({ ...item, patternName: item.displayTitle });
    } finally {
      setStartingSkillId(null);
    }
  };

  if (loading && !forecastData) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs animate-pulse space-y-3">
        <div className="h-4 w-48 bg-slate-200 rounded" />
        <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        <div className="h-16 w-full bg-slate-100 rounded-2xl" />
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

  const predictedScore = Number(forecast.predictedScore ?? 0);
  const scoreRange = forecastData?._source === 'backend' ? readForecastRange(forecastData) : null;
  const minScore = scoreRange?.min;
  const maxScore = scoreRange?.max;
  const targetScore = Number(balance.targetScore ?? 900);
  const deficitScore = Number(balance.deficitScore ?? Math.max(0, targetScore - predictedScore));
  const statusKey = STATUS_META[balance.status] ? balance.status : deficitScore <= 0 ? 'ON_TRACK' : deficitScore <= 80 ? 'AT_RISK' : 'CRITICAL';
  const statusInfo = STATUS_META[statusKey];

  const minPct = scoreRange ? (minScore / 1200) * 100 : 0;
  const maxPct = scoreRange ? (maxScore / 1200) * 100 : 0;
  const predPct = Math.min(100, Math.max(0, (predictedScore / 1200) * 100));
  const targetPct = Math.min(100, Math.max(0, (targetScore / 1200) * 100));

  const unRemediedList = prescriptions.filter((p) => !p.isRemedied);
  const potentialRecovery = unRemediedList.reduce((sum, p) => sum + Number(p.deltaScore || 0), 0);

  if (mode === 'compact') {
    const topPrescription = unRemediedList[0] || prescriptions[0] || null;
    return (
      <>
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
                <Gauge className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Dự Báo Điểm Thi ĐGNL</h3>
                <p className="text-[11px] text-slate-500">Gợi ý chủ đề giúp tăng điểm nhanh</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusInfo.badgeCls}`}>
              {deficitScore <= 0 ? 'Đạt mục tiêu' : `Cần thêm ${deficitScore} điểm`}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white space-y-2.5">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Điểm dự kiến hiện tại
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-2xl font-black">{predictedScore}</span>
                  <span className="text-xs text-slate-300">/ 1200 điểm</span>
                </div>
              </div>
              {scoreRange && <div className="text-right">
                <div className="text-[10px] text-slate-300 font-semibold">
                  Khoảng tin cậy 95%{forecast?.sem ? ` (SEM ±${forecast.sem})` : ''}
                </div>
                <div className="text-xs font-extrabold text-amber-300">
                  {minScore} — {maxScore} điểm
                </div>
              </div>}
            </div>

            <div className="relative h-2.5 rounded-full bg-white/15 overflow-hidden">
              {scoreRange && <div
                className="absolute top-0 bottom-0 bg-cyan-400/45 rounded-full"
                style={{ left: `${minPct}%`, width: `${Math.max(3, maxPct - minPct)}%` }}
              />}
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-white rounded-full"
                style={{ left: `calc(${predPct}% - 3px)` }}
              />
              <div
                className="absolute top-0 bottom-0 w-1 bg-amber-400"
                style={{ left: `calc(${targetPct}% - 2px)` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-300">
              <span>Mục tiêu: {targetScore} điểm</span>
            </div>
          </div>

          {showPrescription && topPrescription && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500" />
                  Ưu tiên ôn #{topPrescription.priorityRank}
                </span>
                <span className="text-[11px] font-black text-emerald-700">+{topPrescription.deltaScore} điểm</span>
              </div>
              <div className="text-xs font-bold text-slate-900 line-clamp-2">{topPrescription.displayTitle}</div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => handleStartPrescriptionPlar(topPrescription)}
                  disabled={startingSkillId === topPrescription.skillId}
                  className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {startingSkillId === topPrescription.skillId
                      ? 'Đang đưa vào Sơ đồ DAG...'
                      : topPrescription.isRemedied
                        ? 'Mở lại trên Sơ đồ DAG'
                        : 'Đưa vào Lộ trình (DAG)'}
                  </span>
                </button>
                {onOpenFullForecast && (
                  <button
                    onClick={onOpenFullForecast}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                  >
                    <span>Chi tiết</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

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
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-200/80 shadow-xs space-y-6">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Dự báo điểm thi & Lộ trình bù điểm
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border flex items-center gap-1.5 ${statusInfo.badgeCls}`}>
                <span className={`w-2 h-2 rounded-full ${statusInfo.dotCls}`} />
                {statusInfo.label}
              </span>
            </div>
            <h2 className="text-lg lg:text-xl font-extrabold text-slate-900">
              Dự Báo Điểm Thi ĐGNL & Gợi Ý Bài Tập Tăng Điểm Nhanh
            </h2>
            <p className="text-xs text-slate-500">
              Ước tính khoảng điểm bạn có thể đạt nếu đi thi hiện tại và chọn sẵn các chủ đề dễ gỡ điểm nhất khi tự ôn luyện.
            </p>
          </div>

          <button
            onClick={handleRecalculate}
            disabled={recalculating}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 self-start lg:self-auto transition-all shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? 'animate-spin' : ''}`} />
            <span>{recalculating ? 'Đang cập nhật...' : 'Cập nhật dự báo điểm'}</span>
          </button>
        </div>

        {/* Top Grid: Confidence Band + Target Balance Sheet */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: 1200-Point Scale */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white flex flex-col justify-between space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Điểm dự kiến hiện tại (Thang 1200)
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-4xl font-black tracking-tight">{predictedScore}</span>
                  <span className="text-sm font-bold text-slate-300">/ 1200 điểm</span>
                </div>
              </div>

              {scoreRange && <div className="p-3 rounded-2xl bg-white/10 border border-white/15 text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Khoảng tin cậy 95% SEM{forecast?.sem ? ` (±${forecast.sem})` : ''}
                </div>
                <div className="text-base font-black text-amber-300 mt-0.5">
                  [{minScore} — {maxScore} điểm]
                </div>
              </div>}
            </div>

            {/* Interactive Scale Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-semibold">
                <span>0 điểm</span>
                {scoreRange && <span className="text-cyan-300">Vùng tin cậy 95% SEM: [{minScore} — {maxScore} điểm]</span>}
                <span>1200 điểm</span>
              </div>

              <div className="relative h-4 rounded-full bg-white/10 border border-white/15 overflow-hidden">
                {scoreRange && <div
                  className="absolute top-0 bottom-0 bg-gradient-to-r from-cyan-400/40 via-blue-400/60 to-cyan-400/40 rounded-full"
                  style={{ left: `${minPct}%`, width: `${Math.max(3, maxPct - minPct)}%` }}
                  title={`Khoảng điểm dự kiến: ${minScore} - ${maxScore} điểm`}
                />}
                <div
                  className="absolute top-0 bottom-0 w-2 bg-white rounded-full shadow"
                  style={{ left: `calc(${predPct}% - 4px)` }}
                  title={`Điểm dự kiến: ${predictedScore} điểm`}
                />
                <div
                  className="absolute top-0 bottom-0 w-1 bg-amber-400"
                  style={{ left: `calc(${targetPct}% - 2px)` }}
                  title={`Điểm mục tiêu: ${targetScore} điểm`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white inline-block" />
                  Dự kiến hiện tại: <strong className="text-white">{predictedScore} điểm</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" />
                  Mục tiêu đăng ký: <strong className="text-amber-300">{targetScore} điểm</strong>
                </span>
                <span className="text-slate-300">
                  Cơ sở tính: <strong className="text-white">{formatCalculationSource(forecast.calculationSource)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Target Comparison */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 flex items-center gap-2">
                <Scale className="w-4 h-4 text-indigo-600" />
                So Sánh Với Mục Tiêu Nguyện Vọng
              </span>
              <span className="text-[11px] font-bold text-slate-400">
                {forecast.lastUpdated
                  ? new Date(forecast.lastUpdated).toLocaleDateString('vi-VN')
                  : 'Hôm nay'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-400">Mục tiêu nguyện vọng</div>
                <div className="text-2xl font-black text-indigo-700 mt-0.5 flex items-baseline gap-1">
                  <Target className="w-4 h-4 text-indigo-500 self-center" />
                  <span>{targetScore} điểm</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-slate-400">Số điểm cần cải thiện</div>
                <div
                  className={`text-2xl font-black mt-0.5 ${
                    deficitScore <= 0
                      ? 'text-emerald-600'
                      : deficitScore <= 80
                        ? 'text-amber-600'
                        : 'text-rose-600'
                  }`}
                >
                  {deficitScore <= 0 ? 'Đã đạt' : `-${deficitScore} điểm`}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-slate-700 leading-relaxed flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                {deficitScore <= 0 ? (
                  <span>
                    Điểm dự kiến của bạn đã <strong className="text-emerald-700">đạt hoặc vượt mục tiêu</strong>. Hãy duy trì ôn tập đều đặn để giữ vững phong độ nhé!
                  </span>
                ) : showPrescription ? (
                  <span>
                    Hoàn thành <strong className="text-indigo-800">{unRemediedList.length} chủ đề gợi ý</strong> bên dưới sẽ giúp bạn tăng thêm khoảng{' '}
                    <strong className="text-emerald-700">+{potentialRecovery} điểm</strong> trong thời gian ôn tập ngắn nhất.
                  </span>
                ) : <span>Tiếp tục học theo lộ trình cá nhân và theo dõi điểm dự báo sau mỗi bài làm.</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Recommended Topics List */}
        {showPrescription && <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm lg:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span>Toa Bù Điểm Tối Ưu Knapsack ROI</span>
              </h3>
              <p className="text-xs text-slate-500">
                Thuật toán 0/1 Knapsack chọn các chuyên đề tăng điểm cao nhất trong quỹ giờ ôn của em và chuyển thẳng thành chặng học ưu tiên 4 bước (Khởi động → Lý thuyết → Luyện tập thích ứng → Tổng kết) trên Lộ trình cá nhân hóa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
                <span>Quỹ giờ ôn:</span>
                <select
                  value={timeBudgetHours}
                  onChange={(e) => {
                    const nextBudget = Number(e.target.value);
                    setTimeBudgetHours(nextBudget);
                    handleRecalculate(nextBudget);
                  }}
                  disabled={recalculating}
                  className="bg-transparent font-extrabold text-indigo-700 focus:outline-none cursor-pointer"
                >
                  <option value={3}>3.0 giờ</option>
                  <option value={4.5}>4.5 giờ</option>
                  <option value={6}>6.0 giờ</option>
                  <option value={8}>8.0 giờ</option>
                  <option value={10}>10.0 giờ</option>
                </select>
              </label>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold">
                Đã hoàn thành {prescriptions.filter((p) => p.isRemedied).length}/{prescriptions.length} chuyên đề
              </span>
            </div>
          </div>

          {prescriptions.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-semibold">
              Chưa có gợi ý bài tập bù điểm nào. Bạn hãy bấm &quot;Cập nhật dự báo điểm&quot; để hệ thống tổng hợp từ bài làm mới nhất nhé.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {prescriptions.map((item) => {
                const isDone = Boolean(item.isRemedied);
                return (
                  <div
                    key={item.patternId}
                    className={`rounded-2xl p-5 border-2 flex flex-col justify-between gap-4 transition-all ${
                      isDone
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : item.priorityRank === 1
                          ? 'bg-amber-50/40 border-amber-300 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            isDone
                              ? 'bg-emerald-600 text-white'
                              : item.prescriptionStatus === 'IN_PROGRESS' || item.prescriptionStatus === 'ADDED_TO_ROADMAP'
                                ? 'bg-blue-600 text-white'
                                : item.priorityRank === 1
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-indigo-600 text-white'
                          }`}
                        >
                          {isDone
                            ? 'Đã khắc phục'
                            : item.prescriptionStatus === 'IN_PROGRESS' || item.prescriptionStatus === 'ADDED_TO_ROADMAP'
                              ? 'Đang học P-L-A-R'
                              : `Ưu tiên #${item.priorityRank}`}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-extrabold border border-slate-200">
                          ~+{Math.round(Number(item.roiScore || 14))} điểm / giờ học
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                          {item.displayTitle}
                        </h4>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/90">
                          <div className="text-[10px] font-bold text-slate-400">Điểm có thể tăng</div>
                          <div className="text-sm font-black text-emerald-600">+{item.deltaScore} điểm</div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/90">
                          <div className="text-[10px] font-bold text-slate-400">Thời gian ôn dự kiến</div>
                          <div className="text-sm font-black text-slate-800 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-indigo-500" />
                            <span>{item.studyHoursNeeded} giờ</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={startingSkillId === item.skillId}
                      onClick={() => handleStartPrescriptionPlar(item)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all disabled:opacity-60 ${
                        isDone
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/20'
                      }`}
                    >
                      {startingSkillId === item.skillId ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Đang đưa vào Lộ trình...</span>
                        </>
                      ) : isDone ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Đã khắc phục • Mở lại trên Sơ đồ DAG</span>
                        </>
                      ) : item.prescriptionStatus === 'IN_PROGRESS' || item.prescriptionStatus === 'ADDED_TO_ROADMAP' ? (
                        <>
                          <ArrowRight className="w-4 h-4" />
                          <span>Xem vị trí trên Sơ đồ DAG</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 text-amber-300" />
                          <span>Đưa vào Lộ trình DAG (+{item.deltaScore} điểm)</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>}
      </div>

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
