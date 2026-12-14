import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DirectorPageOverviewHeader from './ManagerDirectorPageOverviewHeader.jsx';
import {
  TrendingUp,
  Award,
  Building2,
  RefreshCw,
  Users,
  CheckCircle2,
  BarChart3,
  Star,
  Filter,
  Lock,
  ArrowRight,
  FileCheck2,
  Search,
  Eye,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from 'recharts';
import { outcomeService } from '../../../services/outcomeService.js';
import { userService } from '../../../services/userService.js';
import { formatCourseDisplayName } from '../../../utils/outcomeValidation.js';
import { formatApiError } from '../../../utils/apiErrorHandler.js';
import { toast } from '../../../context/ToastContext.jsx';

const formatSignedScore = (val) => {
  if (val === null || val === undefined) return '—';
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `${num >= 0 ? '+' : ''}${num.toFixed(1)}`;
};

const formatPct = (val) => {
  if (val === null || val === undefined) return '—';
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `${num.toFixed(1)}%`;
};

const formatVnDate = (isoStr) => {
  if (!isoStr) return '—';
  const parts = String(isoStr).slice(0, 10).split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return isoStr;
};

const getInitials = (name = '') => {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'HV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

export default function ManagerPostExamOutcomeReportPanel({
  currentUser,
  mode = 'manager',
  campusId = null
}) {
  const isDirector = mode === 'director';
  const effectiveManagerCampusId = campusId || currentUser?.campusId || null;

  const [cohortYear, setCohortYear] = useState('ALL');
  const [selectedCampusFilter, setSelectedCampusFilter] = useState('ALL');
  const [campuses, setCampuses] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Student-level filters & detail modal
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [phaseFilter, setPhaseFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [studentPage, setStudentPage] = useState(1);
  const [selectedStudentItem, setSelectedStudentItem] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);

  const studentSectionRef = useRef(null);

  const preserveScrollOnStudentPage = useCallback((updater) => {
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const scrollEl =
      typeof document !== 'undefined'
        ? document.querySelector('[data-scroll-container]') || document.scrollingElement
        : null;
    const prevTop = scrollEl ? scrollEl.scrollTop : scrollY;
    updater();
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        if (scrollEl) {
          scrollEl.scrollTop = prevTop;
        } else {
          window.scrollTo({ top: scrollY, behavior: 'instant' });
        }
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    userService
      .getCampuses()
      .then((list) => {
        if (active && Array.isArray(list)) setCampuses(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const yearParam = cohortYear === 'ALL' ? null : Number(cohortYear);
      if (isDirector) {
        const data = await outcomeService.getSystemOutcomeReport({
          cohortYear: yearParam,
          campusId: selectedCampusFilter === 'ALL' ? null : selectedCampusFilter
        });
        setReport(data);
      } else {
        const data = await outcomeService.getCampusOutcomeReport({
          campusId: effectiveManagerCampusId,
          cohortYear: yearParam
        });
        setReport(data);
      }
    } catch (err) {
      setErrorMsg(
        formatApiError(err, 'Không thể tải báo cáo hiệu quả đào tạo sau kỳ thi.')
      );
    } finally {
      setLoading(false);
    }
  }, [isDirector, cohortYear, selectedCampusFilter, effectiveManagerCampusId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const overview = isDirector ? report?.systemOverview : report?.overview;
  const byCampus = isDirector ? report?.byCampus || [] : [];
  const byCourse = useMemo(() => report?.byCourse || [], [report]);
  const studentResults = useMemo(() => report?.studentResults || [], [report]);

  const resolveCampusTitle = useCallback(
    (cid, fallbackName) => {
      if (cid && campuses.length > 0) {
        const found = campuses.find((c) => String(c.id || c.campusId) === String(cid));
        if (found?.name) return found.name;
      }
      const raw = String(cid || '').toLowerCase();
      if (raw.endsWith('afa6') || raw.endsWith('0001')) {
        return 'Cơ sở 1 - Khu đô thị ĐHQG-HCM, TP. Thủ Đức';
      }
      if (raw.endsWith('afa7') || raw.endsWith('0002')) {
        return 'Cơ sở 2 - Quận 10, TP.HCM';
      }
      return fallbackName || 'Cơ sở đào tạo';
    },
    [campuses]
  );

  // Course options for student filter dropdown
  const courseOptions = useMemo(() => {
    const map = new Map();
    for (const c of byCourse) {
      if (c.courseId) {
        map.set(String(c.courseId), {
          id: String(c.courseId),
          label: formatCourseDisplayName(c.courseName) || c.courseCode || 'Khóa luyện thi',
          code: c.courseCode
        });
      }
    }
    for (const s of studentResults) {
      if (s.courseId && !map.has(String(s.courseId))) {
        map.set(String(s.courseId), {
          id: String(s.courseId),
          label: formatCourseDisplayName(s.courseName) || s.courseCode || 'Khóa luyện thi',
          code: s.courseCode
        });
      }
    }
    return Array.from(map.values());
  }, [byCourse, studentResults]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return studentResults.filter((item) => {
      if (courseFilter !== 'ALL' && String(item.courseId) !== String(courseFilter)) {
        return false;
      }
      if (phaseFilter !== 'ALL' && item.examPhase !== phaseFilter) {
        return false;
      }
      if (statusFilter === 'GOAL_MET' && item.isGoalMet !== true) return false;
      if (statusFilter === 'GOAL_NOT_MET' && item.isGoalMet !== false) return false;
      if (statusFilter === 'WITH_PROOF' && !item.hasProofAttachment) return false;
      if (statusFilter === 'VERIFIED' && !item.isVerified) return false;

      if (q) {
        const haystack = [
          item.studentName,
          item.studentEmail,
          item.schoolName,
          item.courseName,
          item.courseCode
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [studentResults, courseFilter, phaseFilter, statusFilter, searchTerm]);

  const handleDrillDownCourse = (targetCourseId) => {
    if (!targetCourseId) return;
    setCourseFilter(String(targetCourseId));
    studentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Real data for Grouped Bar Chart: Baseline vs Official ĐGNL score per course
  const courseComparisonData = useMemo(() => {
    const eligibleCourses = byCourse.filter(
      (c) => !c.isSuppressedByPrivacy && c.avgOfficialScore != null
    );

    if (eligibleCourses.length > 0) {
      return eligibleCourses.map((c) => {
        const fullName = formatCourseDisplayName(c.courseName) || c.courseCode || 'Khóa luyện thi';
        const shortName =
          fullName.length > 20 ? `${fullName.slice(0, 19).trim()}…` : fullName;
        const official = Math.round(Number(c.avgOfficialScore || 0));
        let baseline = null;
        if (c.avgBaselineScore != null) {
          baseline = Math.round(Number(c.avgBaselineScore));
        } else if (c.avgScoreGain != null) {
          baseline = Math.max(0, Math.round(official - Number(c.avgScoreGain)));
        } else if (c.courseId) {
          const matching = studentResults.filter(
            (s) => String(s.courseId) === String(c.courseId) && s.baselineScore != null
          );
          if (matching.length > 0) {
            baseline = Math.round(
              matching.reduce((acc, s) => acc + Number(s.baselineScore), 0) / matching.length
            );
          }
        }
        const gain =
          c.avgScoreGain != null
            ? Number(Number(c.avgScoreGain).toFixed(1))
            : baseline != null
              ? official - baseline
              : null;

        return {
          courseId: c.courseId ? String(c.courseId) : null,
          label: shortName,
          fullName,
          baseline: baseline ?? 0,
          hasBaseline: baseline != null,
          official,
          gain,
          sampleSize: Number(c.sampleSize || 0),
          goalRate: c.goalAchievementRate != null ? Number(c.goalAchievementRate) : null
        };
      });
    }

    // Fallback when individual courses are privacy-suppressed: group by Đợt thi or Overall campus
    const phaseBuckets = [
      { key: 'PHASE_1', label: 'Đợt 1 ĐGNL' },
      { key: 'PHASE_2', label: 'Đợt 2 ĐGNL' }
    ]
      .map((ph) => {
        const items = studentResults.filter((s) => s.examPhase === ph.key && s.officialScore != null);
        if (items.length === 0) return null;
        const avgOff = Math.round(
          items.reduce((sum, s) => sum + Number(s.officialScore), 0) / items.length
        );
        const withBase = items.filter((s) => s.baselineScore != null);
        const avgBase =
          withBase.length > 0
            ? Math.round(withBase.reduce((sum, s) => sum + Number(s.baselineScore), 0) / withBase.length)
            : null;
        return {
          courseId: null,
          label: ph.label,
          fullName: ph.label,
          baseline: avgBase ?? 0,
          hasBaseline: avgBase != null,
          official: avgOff,
          gain: avgBase != null ? avgOff - avgBase : null,
          sampleSize: items.length,
          goalRate: null
        };
      })
      .filter(Boolean);

    if (phaseBuckets.length > 0) return phaseBuckets;

    if (overview && !overview.isSuppressedByPrivacy && overview.avgOfficialScore != null) {
      const avgOff = Math.round(Number(overview.avgOfficialScore));
      const avgBase =
        overview.avgBaselineScore != null ? Math.round(Number(overview.avgBaselineScore)) : null;
      return [
        {
          courseId: null,
          label: 'Toàn cơ sở',
          fullName: 'Trung bình toàn cơ sở',
          baseline: avgBase ?? 0,
          hasBaseline: avgBase != null,
          official: avgOff,
          gain: overview.avgScoreGain != null ? Number(Number(overview.avgScoreGain).toFixed(1)) : null,
          sampleSize: Number(overview.sampleSize || 0),
          goalRate: overview.goalAchievementRate != null ? Number(overview.goalAchievementRate) : null
        }
      ];
    }
    return [];
  }, [byCourse, studentResults, overview]);

  // Real data for Score Distribution Histogram (5 ĐGNL tiers on 0–1200 scale)
  const scoreDistributionData = useMemo(() => {
    const tiers = [
      { key: 'lt600', label: '< 600', min: 0, max: 599, color: '#C83E3B' },
      { key: '600_749', label: '600–749', min: 600, max: 749, color: '#D49A2A' },
      { key: '750_899', label: '750–899', min: 750, max: 899, color: '#475569' },
      { key: '900_1049', label: '900–1049', min: 900, max: 1049, color: '#1D4ED8' },
      { key: 'gte1050', label: '≥ 1050', min: 1050, max: 1200, color: '#137A55' }
    ];
    const scored = studentResults.filter(
      (s) => s.officialScore !== null && s.officialScore !== undefined && Number.isFinite(Number(s.officialScore))
    );
    const total = scored.length;
    return tiers.map((t) => {
      const count = scored.filter((s) => {
        const sc = Number(s.officialScore);
        return sc >= t.min && sc <= t.max;
      }).length;
      return {
        ...t,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0
      };
    });
  }, [studentResults]);

  const peakScoreBand = useMemo(() => {
    const sorted = [...scoreDistributionData].sort((a, b) => b.count - a.count);
    return sorted[0] && sorted[0].count > 0 ? sorted[0] : null;
  }, [scoreDistributionData]);

  const handleToggleVerify = async (item) => {
    if (!item?.examResultId) return;
    const nextVerified = !item.isVerified;
    setVerifyingId(item.examResultId);
    try {
      const updated = await outcomeService.verifyRealExamResult(item.examResultId, nextVerified);
      setReport((prev) => {
        if (!prev) return prev;
        const nextList = (prev.studentResults || []).map((r) =>
          r.examResultId === item.examResultId
            ? { ...r, isVerified: updated.isVerified, dataSourceLabel: updated.dataSourceLabel }
            : r
        );
        return { ...prev, studentResults: nextList };
      });
      setSelectedStudentItem((prev) =>
        prev && prev.examResultId === item.examResultId
          ? { ...prev, isVerified: updated.isVerified, dataSourceLabel: updated.dataSourceLabel }
          : prev
      );
      toast.success(
        nextVerified
          ? `Đã xác thực giấy báo điểm của ${item.studentName || 'học viên'}.`
          : `Đã hủy trạng thái xác thực giấy báo điểm của ${item.studentName || 'học viên'}.`
      );
    } catch (err) {
      toast.error(formatApiError(err, 'Không thể cập nhật trạng thái xác thực giấy báo điểm.'));
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-6 w-full pb-12 [overflow-anchor:none]">
      {/* Header: Unified 2-Zone Architectural Masthead + 0–1200 Progression Ruler for Manager; keep Director header untouched */}
      {!isDirector ? (() => {
        const hasValidOverview = Boolean(overview && !overview.isSuppressedByPrivacy);
        const goalSample = hasValidOverview ? Number(overview.goalSampleSize || 0) : 0;
        const goalMet = hasValidOverview ? Number(overview.goalMetCount || 0) : 0;
        const goalNotMet = Math.max(0, goalSample - goalMet);
        const goalRate = hasValidOverview ? Math.round(Number(overview.goalAchievementRate || 0)) : 0;
        const avgBaseNum =
          hasValidOverview && overview.avgBaselineScore != null
            ? Math.min(1200, Math.max(0, Number(overview.avgBaselineScore)))
            : null;
        const avgOffNum =
          hasValidOverview && overview.avgOfficialScore != null
            ? Math.min(1200, Math.max(0, Number(overview.avgOfficialScore)))
            : null;
        const basePct = avgBaseNum != null ? (avgBaseNum / 1200) * 100 : 0;
        const offPct = avgOffNum != null ? (avgOffNum / 1200) * 100 : 0;
        const gainStartPct = Math.min(basePct, offPct);
        const gainWidthPct = avgBaseNum != null && avgOffNum != null ? Math.abs(offPct - basePct) : 0;
        const isGainPositive = avgBaseNum != null && avgOffNum != null ? avgOffNum >= avgBaseNum : true;

        return (
          <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
            <div className="flex flex-col xl:flex-row">
              {/* Left Zone: Compact Outcome KPIs + Year Filter & Refresh (Zero duplicate page header / campus pill) */}
              <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                <div className="space-y-3.5">
                  <div className="grid grid-cols-3 divide-x-2 divide-slate-200/85">
                    <div className="pr-4 sm:pr-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                        <span>Kết quả ĐGNL</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                        {hasValidOverview ? overview.sampleSize : 0}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500">
                        Học viên nộp điểm
                      </div>
                    </div>

                    <div className="px-4 sm:px-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-blue-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span>Điểm thi TB</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-0.5 font-mono tabular-nums leading-none">
                        <span className="text-[32px] sm:text-[34px] font-black tracking-tight text-blue-700">
                          {hasValidOverview && overview.avgOfficialScore != null ? overview.avgOfficialScore : '—'}
                        </span>
                        {hasValidOverview && overview.avgOfficialScore != null && (
                          <span className="text-sm font-extrabold text-slate-400">/1200</span>
                        )}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500">
                        Điểm chính thức
                      </div>
                    </div>

                    <div className="pl-4 sm:pl-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#0E5138]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                        <span>Khớp dự báo</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-[#0E5138] tabular-nums leading-none">
                        {hasValidOverview ? formatPct(overview.semAccuracyRate) : '—'}
                      </div>
                      <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                        {hasValidOverview && overview.meanAbsoluteError != null
                          ? `Sai số ±${overview.meanAbsoluteError.toFixed(1)}đ`
                          : 'Vùng ước lượng'}
                      </div>
                    </div>
                  </div>

                  <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    Thống kê mức tiến bộ điểm số thực tế, tỷ lệ đạt mục tiêu cá nhân và đối sánh với vùng điểm dự báo đầu ra.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={cohortYear}
                    onChange={(e) => {
                      setCohortYear(e.target.value);
                      setStudentPage(1);
                    }}
                    aria-label="Chọn năm thi"
                    className="h-10 px-3.5 rounded-xl bg-white border-2 border-slate-300/95 hover:border-blue-600 text-xs font-extrabold text-slate-900 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="ALL">Tất cả năm thi</option>
                    <option value="2026">Kỳ thi 2026</option>
                    <option value="2027">Kỳ thi 2027</option>
                  </select>

                  <button
                    type="button"
                    onClick={loadReport}
                    disabled={loading}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-blue-50/80 border-2 border-slate-300/95 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-slate-700 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{loading ? 'Đang tải...' : 'Làm Mới'}</span>
                  </button>

                  {hasValidOverview && overview.avgCourseRating != null && (
                    <span className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border-2 border-[#EAD494] bg-[#FBF3DA]/65 font-mono text-xs font-extrabold text-[#73420A] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#D49A2A] text-[#D49A2A]" />
                      <span>Đánh giá: {overview.avgCourseRating}/5</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Right Zone: Precision 0–1200 Score Progression Ruler (Baseline -> Official ĐGNL) + Quick Filter Chips */}
              <div className="xl:w-[510px] shrink-0 bg-white px-6 py-5 lg:px-7 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Tiến bộ điểm trung bình (0 – 1200)
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="font-mono text-[28px] font-black tracking-tight text-[#0E5138] tabular-nums leading-none">
                        {hasValidOverview ? formatSignedScore(overview.avgScoreGain) : '—'}
                      </span>
                      <span className="text-xs font-bold text-slate-600">điểm ĐGNL</span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 border-[#B4DFCE] bg-[#E2F3EC] font-mono text-xs font-extrabold text-[#0E5138] tabular-nums shrink-0">
                    <span>Đạt mục tiêu {hasValidOverview ? `${goalRate}%` : '—'}</span>
                  </span>
                </div>

                {/* Calibrated Horizontal Before -> After Track */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                      <span>Đầu vào: {avgBaseNum != null ? avgBaseNum : '—'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-blue-800">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8] shrink-0" />
                      <span>Thi thật: {avgOffNum != null ? avgOffNum : '—'}</span>
                    </span>
                  </div>

                  <div className="relative h-3.5 w-full rounded-full bg-slate-200/95 overflow-hidden border border-slate-300/80">
                    {avgBaseNum != null && (
                      <div
                        className="absolute top-0 bottom-0 left-0 bg-slate-400/70 transition-all duration-700"
                        style={{ width: `${basePct}%` }}
                      />
                    )}
                    {gainWidthPct > 0 && (
                      <div
                        className={`absolute top-0 bottom-0 transition-all duration-700 ${
                          isGainPositive
                            ? 'bg-gradient-to-r from-[#137A55] to-[#1D4ED8]'
                            : 'bg-[#D49A2A]'
                        }`}
                        style={{ left: `${gainStartPct}%`, width: `${gainWidthPct}%` }}
                      />
                    )}
                    {avgBaseNum != null && (
                      <span
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-slate-700 shadow-xs"
                        style={{ left: `${basePct}%` }}
                      />
                    )}
                    {avgOffNum != null && (
                      <span
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#1D4ED8] border-2 border-white shadow-xs"
                        style={{ left: `${offPct}%` }}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between font-mono text-[10px] font-bold text-slate-400 tabular-nums">
                    <span>0</span>
                    <span>300</span>
                    <span>600</span>
                    <span>900</span>
                    <span>1200</span>
                  </div>
                </div>

                {/* 3 Compact Interactive Filter Chips */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter((prev) => (prev === 'GOAL_MET' ? 'ALL' : 'GOAL_MET'));
                      setStudentPage(1);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                      statusFilter === 'GOAL_MET'
                        ? 'bg-[#E2F3EC] border-[#137A55] ring-2 ring-[#137A55]/20'
                        : 'bg-[#E2F3EC]/65 hover:bg-[#E2F3EC] border-[#B4DFCE]'
                    }`}
                  >
                    <div className="text-[10.5px] font-bold text-slate-700 truncate">Đạt mục tiêu</div>
                    <div className="font-mono text-xs font-black text-[#0E5138] tabular-nums">{goalMet} HV</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter((prev) => (prev === 'VERIFIED' ? 'ALL' : 'VERIFIED'));
                      setStudentPage(1);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                      statusFilter === 'VERIFIED'
                        ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-600/20'
                        : 'bg-blue-50/65 hover:bg-blue-50 border-blue-200'
                    }`}
                  >
                    <div className="text-[10.5px] font-bold text-slate-700 truncate">Đã xác thực</div>
                    <div className="font-mono text-xs font-black text-blue-800 tabular-nums">
                      {hasValidOverview ? `${overview.verifiedCount || 0}/${overview.withProofCount || 0}` : '—'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter((prev) => (prev === 'GOAL_NOT_MET' ? 'ALL' : 'GOAL_NOT_MET'));
                      setStudentPage(1);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                      statusFilter === 'GOAL_NOT_MET'
                        ? 'bg-[#FBF3DA] border-[#D49A2A] ring-2 ring-[#D49A2A]/25'
                        : 'bg-[#FBF3DA]/65 hover:bg-[#FBF3DA] border-[#EAD494]'
                    }`}
                  >
                    <div className="text-[10.5px] font-bold text-slate-700 truncate">Chưa đạt</div>
                    <div className="font-mono text-xs font-black text-[#73420A] tabular-nums">{goalNotMet} HV</div>
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })() : (
        <DirectorPageOverviewHeader
          icon={TrendingUp}
          accent="emerald"
          title="Kết quả thi ĐGNL chính thức & Đối sánh liên cơ sở"
          subtitle="Thống kê mức tiến bộ điểm số thực tế, tỷ lệ đạt mục tiêu cá nhân và danh sách chi tiết kết quả thi ĐGNL ĐHQG-HCM."
          statusTag={
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              Toàn hệ thống
            </span>
          }
          aside={
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Bộ lọc báo cáo</span>
                </span>
                <button
                  type="button"
                  onClick={loadReport}
                  disabled={loading}
                  className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-semibold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Làm mới</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <select
                  value={cohortYear}
                  onChange={(e) => setCohortYear(e.target.value)}
                  aria-label="Chọn năm thi"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                >
                  <option value="ALL">Tất cả năm thi</option>
                  <option value="2026">Kỳ thi 2026</option>
                  <option value="2027">Kỳ thi 2027</option>
                </select>

                <select
                  value={selectedCampusFilter}
                  onChange={(e) => {
                    setSelectedCampusFilter(e.target.value);
                    setCourseFilter('ALL');
                  }}
                  aria-label="Lọc theo cơ sở"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                >
                  <option value="ALL">Toàn bộ cơ sở</option>
                  {campuses.map((c) => {
                    const id = c.id || c.campusId;
                    return (
                      <option key={id} value={id}>
                        {c.name}
                      </option>
                    );
                  })}
                </select>
              </div>
            </>
          }
        />
      )}

      {/* Loading / Error / Report Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border-2 border-slate-300/95 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.14)] p-12 text-center text-xs font-bold text-slate-600">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-700 mx-auto mb-2" />
          Đang tổng hợp báo cáo kết quả thi ĐGNL chính thức...
        </div>
      ) : errorMsg ? (
        <div className="bg-[#FCE3E1]/75 rounded-2xl border-2 border-[#EEACA8] shadow-[0_14px_30px_-12px_rgba(200,62,59,0.22)] p-6 text-xs text-[#8C1922] font-bold">
          {errorMsg}
        </div>
      ) : !overview || overview.isSuppressedByPrivacy ? (
        /* Small Sample State (< 5 students) */
        <div className="bg-white rounded-2xl border-2 border-slate-300/95 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.14)] p-8 text-center space-y-2.5">
          <div className="mx-auto w-11 h-11 rounded-xl border-2 border-slate-200 bg-slate-100 flex items-center justify-center text-slate-600">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-sm font-extrabold text-slate-950">
            Chưa đủ số lượng phản hồi để tổng hợp chỉ số chung
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            {overview?.suppressionReason ||
              'Báo cáo tổng hợp sẽ tự động hiển thị khi có từ 5 học viên nộp điểm thi ĐGNL chính thức trở lên.'}
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-slate-200 bg-slate-100 font-mono text-xs font-extrabold text-slate-800">
            <span>Đã ghi nhận: {overview?.sampleSize ?? 0} / {overview?.minimumRequiredSample ?? 5} học viên</span>
          </div>
        </div>
      ) : !isDirector ? (
        /* Manager Analytics Deck: Grouped Bar (Baseline vs Official by Course) + Score Distribution Histogram */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 Cols: Grouped Bar Chart — Đầu vào vs Thi thật ĐGNL theo từng khóa */}
          <section className="lg:col-span-7 rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  So sánh Điểm Đầu vào vs Thi thật ĐGNL
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Đối sánh mức tăng điểm trước và sau khóa học (thang 0 – 1200) · Bấm cột để lọc học viên.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-400" />
                  <span>Đầu vào</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8]" />
                  <span>Thi thật ĐGNL</span>
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-center">
              {courseComparisonData.length === 0 ? (
                <div className="h-[260px] flex items-center justify-center text-xs font-semibold text-slate-500">
                  Chưa có dữ liệu điểm đối sánh theo khóa học.
                </div>
              ) : (
                <div className="w-full h-[270px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={courseComparisonData}
                      margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                      barGap={6}
                      onClick={(state) => {
                        const clicked = state?.activePayload?.[0]?.payload;
                        if (clicked?.courseId) {
                          handleDrillDownCourse(clicked.courseId);
                          setStudentPage(1);
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                        axisLine={{ stroke: '#CBD5E1' }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 1200]}
                        ticks={[0, 300, 600, 900, 1200]}
                        tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(29, 78, 216, 0.06)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const d = payload[0]?.payload;
                          if (!d) return null;
                          return (
                            <div className="rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.22)] text-xs space-y-1.5">
                              <div className="font-extrabold text-slate-950 max-w-[240px]">
                                {d.fullName}
                              </div>
                              <div className="font-mono text-[11px] text-slate-500">
                                Quy mô: {d.sampleSize} học viên
                              </div>
                              <div className="pt-1 border-t border-slate-200 space-y-1 font-mono tabular-nums">
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-slate-600">Đầu vào TB:</span>
                                  <strong className="text-slate-900">
                                    {d.hasBaseline ? `${d.baseline} đ` : '—'}
                                  </strong>
                                </div>
                                <div className="flex items-center justify-between gap-4">
                                  <span className="text-blue-800 font-bold">Thi thật ĐGNL:</span>
                                  <strong className="text-blue-800">{d.official} đ</strong>
                                </div>
                                {d.gain != null && (
                                  <div className="flex items-center justify-between gap-4">
                                    <span className="text-[#0E5138] font-bold">Mức tăng TB:</span>
                                    <strong className="text-[#0E5138]">
                                      {d.gain >= 0 ? `+${d.gain}` : d.gain} đ
                                    </strong>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="baseline"
                        name="Đầu vào"
                        fill="#94A3B8"
                        radius={[7, 7, 0, 0]}
                        maxBarSize={38}
                      />
                      <Bar
                        dataKey="official"
                        name="Thi thật ĐGNL"
                        fill="#1D4ED8"
                        radius={[7, 7, 0, 0]}
                        maxBarSize={38}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* Right 5 Cols: Score Distribution Histogram — Phổ phân bố điểm thi ĐGNL */}
          <section className="lg:col-span-5 rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b-2 border-slate-200 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  Phổ điểm thi thật ĐGNL
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Phân bố số lượng học viên theo 5 ngưỡng điểm đầu ra.
                </p>
              </div>
              {peakScoreBand && (
                <span className="px-2.5 py-1 rounded-xl border-2 border-blue-200 bg-blue-50 font-mono text-[11px] font-extrabold text-blue-800 shrink-0 tabular-nums">
                  Đỉnh: {peakScoreBand.label}
                </span>
              )}
            </div>

            <div className="p-5 flex-1 flex flex-col justify-center">
              {studentResults.length === 0 ? (
                <div className="h-[260px] flex items-center justify-center text-xs font-semibold text-slate-500">
                  Chưa có dữ liệu điểm thi thật để vẽ phổ điểm.
                </div>
              ) : (
                <div className="w-full h-[270px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={scoreDistributionData}
                      margin={{ top: 10, right: 8, left: -20, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                        axisLine={{ stroke: '#CBD5E1' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(15, 23, 42, 0.05)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const d = payload[0]?.payload;
                          if (!d) return null;
                          return (
                            <div className="rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.22)] text-xs space-y-1 font-mono tabular-nums">
                              <div className="font-sans font-extrabold text-slate-950">
                                Mức điểm {d.label}
                              </div>
                              <div className="text-slate-700">
                                Số lượng: <strong className="text-slate-950">{d.count} HV</strong> ({d.pct}%)
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="count" name="Số học viên" radius={[8, 8, 0, 0]} maxBarSize={44}>
                        {scoreDistributionData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* 4 Executive KPI Cards (Director) */
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* KPI 1: Avg Score Gain */}
          <div className="relative overflow-hidden bg-white rounded-3xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Mức tăng điểm TB</span>
              <div className="w-9 h-9 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-emerald-700 tabular-nums tracking-tight">
                {formatSignedScore(overview.avgScoreGain)}
              </span>
              <span className="text-xs font-bold text-slate-400">điểm</span>
            </div>
            <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <span>Đầu vào: <strong className="text-slate-900">{overview.avgBaselineScore ?? '—'}</strong></span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
                <span>Thi thật: <strong className="text-blue-700">{overview.avgOfficialScore ?? '—'}</strong></span>
              </div>
              <div className="text-slate-400">
                Tính trên {overview.scoreGainSampleSize} học viên có điểm đầu vào
              </div>
            </div>
          </div>

          {/* KPI 2: Goal Achievement Rate */}
          <div className="relative overflow-hidden bg-white rounded-3xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Tỷ lệ đạt mục tiêu</span>
              <div className="w-9 h-9 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-black text-blue-700 tabular-nums tracking-tight">
              {formatPct(overview.goalAchievementRate)}
            </div>
            <div className="space-y-1.5 pt-1 border-t border-slate-100 text-[11px]">
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600"
                  style={{ width: `${Math.min(100, Math.max(0, overview.goalAchievementRate || 0))}%` }}
                />
              </div>
              <div className="text-slate-600 font-semibold">
                Hoàn thành mục tiêu: <strong className="text-slate-900">{overview.goalMetCount}</strong> / {overview.goalSampleSize} học viên
              </div>
            </div>
          </div>

          {/* KPI 3: Forecast Alignment */}
          <div className="relative overflow-hidden bg-white rounded-3xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
            <div className="absolute inset-x-0 top-0 h-1 bg-blue-700" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Độ khớp vùng dự báo</span>
              <div className="w-9 h-9 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <BarChart3 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-slate-950 tabular-nums tracking-tight">
                {formatPct(overview.semAccuracyRate)}
              </span>
              <span className="text-xs font-semibold text-slate-400">nằm trong vùng ước lượng</span>
            </div>
            <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
              <div>
                Sai số tuyệt đối TB:{' '}
                <strong className="text-slate-900">
                  {overview.meanAbsoluteError != null ? `${overview.meanAbsoluteError.toFixed(1)} điểm` : '—'}
                </strong>
              </div>
              <div className="text-slate-400">
                Đối sánh trên {overview.forecastSampleSize} học viên hoàn tất khóa học
              </div>
            </div>
          </div>

          {/* KPI 4: Sample & Course Rating */}
          <div className="relative overflow-hidden bg-white rounded-3xl border border-slate-200/90 p-5 space-y-3 shadow-xs">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Phản hồi &amp; Hài lòng</span>
              <div className="w-9 h-9 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-slate-950 tabular-nums tracking-tight">
                {overview.sampleSize}
              </span>
              <span className="text-xs font-semibold text-slate-400">kết quả ghi nhận</span>
            </div>
            <div className="pt-1 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Có giấy báo điểm: <strong className="text-slate-900">{overview.withProofCount}</strong> ({overview.verifiedCount} đã xác thực)
                </span>
              </div>
              <div className="flex items-center gap-1 text-slate-600 font-semibold">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>
                  Đánh giá khóa học:{' '}
                  <strong className="text-slate-900">
                    {overview.avgCourseRating != null
                      ? `${overview.avgCourseRating} / 5.0`
                      : 'Chưa có'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Director Only: Cross-Campus Comparison Table */}
      {!loading && !errorMsg && isDirector && byCampus.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Đối sánh kết quả đào tạo giữa các Cơ sở
                </h3>
                <p className="text-[11px] text-slate-500">
                  So sánh mức tiến bộ điểm số và tỷ lệ hoàn thành mục tiêu của học viên theo từng cơ sở
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/90 text-slate-500 font-extrabold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-6 py-3.5">Cơ sở đào tạo</th>
                  <th className="px-4 py-3.5 text-center">Học viên</th>
                  <th className="px-4 py-3.5 text-center">Điểm thi TB</th>
                  <th className="px-4 py-3.5 text-center">Mức tăng TB</th>
                  <th className="px-4 py-3.5">Đạt mục tiêu</th>
                  <th className="px-4 py-3.5 text-center">Khớp dự báo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byCampus.map((row, idx) => (
                  <tr key={row.campusId || idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4 font-extrabold text-slate-900">
                      {resolveCampusTitle(row.campusId, row.campusName)}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className="inline-flex items-center justify-center min-w-8 px-2.5 py-1 rounded-full bg-slate-100 font-bold text-slate-700">
                        {row.sampleSize}
                      </span>
                    </td>
                    {row.isSuppressedByPrivacy ? (
                      <td
                        colSpan={4}
                        className="px-4 py-4 text-center text-slate-500 font-medium bg-slate-50/50"
                      >
                        Chưa đủ {row.minimumRequiredSample} học viên nộp điểm để hiển thị thống kê ({row.sampleSize}/{row.minimumRequiredSample})
                      </td>
                    ) : (
                      <>
                        <td className="px-4 py-4 text-center font-black text-slate-900 tabular-nums">
                          {row.avgOfficialScore ?? '—'} <span className="text-[11px] font-normal text-slate-400">/ 1200</span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold tabular-nums">
                            {formatSignedScore(row.avgScoreGain)} điểm
                          </span>
                        </td>
                        <td className="px-4 py-4 min-w-[160px]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600"
                                style={{ width: `${Math.min(100, Math.max(0, row.goalAchievementRate || 0))}%` }}
                              />
                            </div>
                            <span className="font-black text-blue-700 tabular-nums w-12 text-right">
                              {formatPct(row.goalAchievementRate)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center font-bold text-slate-700 tabular-nums">
                          {formatPct(row.semAccuracyRate)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Breakdown By Course Table */}
      {!loading && !errorMsg && byCourse.length > 0 && (
        <section className={!isDirector ? 'rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden' : 'bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden'}>
          <div className={!isDirector ? 'px-5 py-4 border-b-2 border-slate-200 flex items-center justify-between gap-3' : 'px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2'}>
            {!isDirector ? (
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-950">
                    Tổng hợp theo từng khóa ôn luyện
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                    {byCourse.length} khóa
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Chọn một khóa học để lọc nhanh danh sách học viên tương ứng ở bảng bên dưới.
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Tổng hợp theo từng Khóa ôn luyện
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Bấm vào từng khóa học để lọc nhanh danh sách học viên tương ứng ở bảng bên dưới
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className={!isDirector ? 'bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider font-extrabold text-slate-700' : 'bg-slate-50/90 text-slate-500 font-extrabold uppercase tracking-wider text-[11px]'}>
                <tr>
                  <th className="px-5 py-3.5">Khóa đào tạo</th>
                  {isDirector && <th className="px-4 py-3.5">Cơ sở</th>}
                  <th className="px-4 py-3.5 text-center">Học viên</th>
                  <th className="px-4 py-3.5 text-center">Điểm thi TB</th>
                  <th className="px-4 py-3.5 text-center">Mức tăng TB</th>
                  <th className="px-4 py-3.5">Đạt mục tiêu</th>
                  <th className="px-5 py-3.5 text-center">Danh sách</th>
                </tr>
              </thead>
              <tbody className={!isDirector ? 'divide-y-2 divide-slate-200/75' : 'divide-y divide-slate-100'}>
                {byCourse.map((row, idx) => {
                  const isActiveCourse =
                    row.courseId && String(courseFilter) === String(row.courseId);
                  const goalPct = Number(row.goalAchievementRate || 0);
                  const barCls =
                    goalPct >= 75
                      ? 'bg-[#137A55]'
                      : goalPct >= 50
                        ? 'bg-[#D49A2A]'
                        : 'bg-[#C83E3B]';
                  const pctTextCls =
                    goalPct >= 75
                      ? 'text-[#0E5138]'
                      : goalPct >= 50
                        ? 'text-[#73420A]'
                        : 'text-[#8C1922]';
                  return (
                    <tr
                      key={`${row.courseId || 'none'}-${idx}`}
                      onClick={() => {
                        if (row.courseId) {
                          handleDrillDownCourse(row.courseId);
                          setStudentPage(1);
                        }
                      }}
                      className={`transition-colors cursor-pointer ${
                        isActiveCourse ? 'bg-blue-50/70' : 'hover:bg-blue-50/30'
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-950">
                            {formatCourseDisplayName(row.courseName) || 'Khóa luyện thi ĐGNL'}
                          </span>
                          {row.courseCode && (
                            <span className="px-1.5 py-0.5 rounded-md border border-slate-300 bg-slate-100 text-[10.5px] font-bold text-slate-700 font-mono">
                              {row.courseCode}
                            </span>
                          )}
                        </div>
                      </td>
                      {isDirector && (
                        <td className="px-4 py-3.5 text-slate-600 font-semibold">
                          {resolveCampusTitle(row.campusId, row.campusName)}
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-center tabular-nums">
                        <span className="inline-flex items-center justify-center min-w-8 px-2 py-0.5 rounded-lg border border-slate-300 bg-slate-50 font-mono text-xs font-extrabold text-slate-900">
                          {row.sampleSize}
                        </span>
                      </td>
                      {row.isSuppressedByPrivacy ? (
                        <td
                          colSpan={3}
                          className="px-4 py-3.5 text-center text-slate-600 bg-slate-50/60"
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                            <span>Ẩn trung bình khóa do dưới {row.minimumRequiredSample} học viên ({row.sampleSize}/{row.minimumRequiredSample})</span>
                          </span>
                        </td>
                      ) : (
                        <>
                          <td className="px-4 py-3.5 text-center tabular-nums">
                            <span className="font-mono text-sm font-black text-slate-950">{row.avgOfficialScore ?? '—'}</span>
                            <span className="font-mono text-xs text-slate-500"> / 1200</span>
                          </td>
                          <td className="px-4 py-3.5 text-center tabular-nums">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#E2F3EC] border border-[#B4DFCE] font-mono text-xs font-extrabold text-[#0E5138]">
                              {formatSignedScore(row.avgScoreGain)} đ
                            </span>
                          </td>
                          <td className="px-4 py-3.5 min-w-[180px]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${barCls}`}
                                  style={{ width: `${Math.min(100, Math.max(0, goalPct))}%` }}
                                />
                              </div>
                              <span className={`font-mono text-xs font-extrabold tabular-nums whitespace-nowrap ${pctTextCls}`}>
                                {formatPct(row.goalAchievementRate)} ({row.goalMetCount}/{row.goalSampleSize})
                              </span>
                            </div>
                          </td>
                        </>
                      )}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (row.courseId) {
                              handleDrillDownCourse(row.courseId);
                              setStudentPage(1);
                            }
                          }}
                          className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl bg-white border-2 border-slate-300 hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-800 font-extrabold text-xs shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] transition-all cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Xem {row.sampleSize} HV</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* INDIVIDUAL STUDENT OUTCOME BREAKDOWN TABLE                            */}
      {/* ===================================================================== */}
      {!loading && !errorMsg && (() => {
        const pageSize = 6;
        const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
        const safePage = Math.min(studentPage, totalPages);
        const startIdx = (safePage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, filteredStudents.length);
        const pagedStudents = !isDirector
          ? filteredStudents.slice(startIdx, endIdx)
          : filteredStudents;

        return (
        <section
          ref={studentSectionRef}
          className={!isDirector ? 'rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden' : 'bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden'}
        >
          {/* Section Header & Search/Filters */}
          <div className={!isDirector ? 'px-5 py-4 border-b-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3' : 'p-6 border-b border-slate-100 space-y-4'}>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={!isDirector ? 'text-base font-extrabold text-slate-950' : 'text-sm sm:text-base font-extrabold text-slate-900'}>
                  Danh sách chi tiết kết quả thi học viên
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                  {filteredStudents.length}/{studentResults.length}
                </span>
              </div>
              <p className={!isDirector ? 'text-xs text-slate-600 mt-0.5' : 'text-[11px] text-slate-500'}>
                Chọn học viên để xem hồ sơ đối sánh điểm chi tiết, phản hồi khóa học và xác thực giấy báo điểm.
              </p>
            </div>

            {(courseFilter !== 'ALL' || phaseFilter !== 'ALL' || statusFilter !== 'ALL' || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setCourseFilter('ALL');
                  setPhaseFilter('ALL');
                  setStatusFilter('ALL');
                  setSearchTerm('');
                  setStudentPage(1);
                }}
                className="self-start sm:self-auto h-9 px-3.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold transition-colors cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {/* Filter Controls Row */}
          <div className={!isDirector ? 'px-5 py-3 border-b-2 border-slate-200 bg-slate-50/75 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs' : 'px-6 pb-4 pt-3 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs'}>
            <div className="lg:col-span-5 relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setStudentPage(1);
                }}
                placeholder="Tìm tên học viên, email hoặc trường THPT..."
                className="w-full h-10 pl-8.5 pr-8 rounded-xl bg-white border-2 border-slate-300/90 text-xs font-semibold text-slate-900 placeholder:text-slate-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStudentPage(1);
                  }}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="lg:col-span-3 min-w-0">
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Lọc theo khóa học"
                className="w-full h-10 px-3 rounded-xl bg-white border-2 border-slate-300/90 text-xs font-bold text-slate-800 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Tất cả khóa học</option>
                {courseOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 min-w-0">
              <select
                value={phaseFilter}
                onChange={(e) => {
                  setPhaseFilter(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Lọc theo đợt thi"
                className="w-full h-10 px-3 rounded-xl bg-white border-2 border-slate-300/90 text-xs font-bold text-slate-800 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Tất cả đợt thi</option>
                <option value="PHASE_1">Đợt 1 ĐGNL</option>
                <option value="PHASE_2">Đợt 2 ĐGNL</option>
              </select>
            </div>

            <div className="lg:col-span-2 min-w-0">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Lọc theo trạng thái mục tiêu"
                className="w-full h-10 px-3 rounded-xl bg-white border-2 border-slate-300/90 text-xs font-bold text-slate-800 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="GOAL_MET">Đạt mục tiêu</option>
                <option value="GOAL_NOT_MET">Chưa đạt mục tiêu</option>
                <option value="WITH_PROOF">Có giấy báo điểm</option>
                <option value="VERIFIED">Đã xác thực</option>
              </select>
            </div>
          </div>

          {/* Student Table Body */}
          {studentResults.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <div className="text-sm font-extrabold text-slate-800">
                {overview?.sampleSize > 0
                  ? 'Máy chủ Practice Service đang chạy bản cũ trước khi cập nhật danh sách chi tiết học viên'
                  : 'Chưa có học viên nào nộp điểm thi ĐGNL chính thức'}
              </div>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                {overview?.sampleSize > 0
                  ? 'Hãy khởi động lại V-Eval-Practice_Service (:5261) và bấm "Làm mới" để tải đầy đủ danh sách học viên.'
                  : 'Khi học viên khai báo điểm thi ĐGNL Đợt 1 hoặc Đợt 2, danh sách chi tiết sẽ xuất hiện tại đây.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto min-h-[490px] [overflow-anchor:none]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider font-extrabold text-slate-700">
                    <tr>
                      <th className="px-5 py-3.5">Học viên</th>
                      <th className="px-4 py-3.5">Khóa &amp; Đợt thi</th>
                      <th className="px-4 py-3.5 text-center whitespace-nowrap">Đầu vào → Dự báo</th>
                      <th className="px-4 py-3.5 text-center whitespace-nowrap">Điểm thi thật</th>
                      <th className="px-4 py-3.5 text-center whitespace-nowrap">Tiến bộ</th>
                      <th className="px-4 py-3.5 text-center whitespace-nowrap">Mục tiêu</th>
                      <th className="px-4 py-3.5 text-center whitespace-nowrap">Minh chứng</th>
                      <th className="px-5 py-3.5 text-center whitespace-nowrap">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-slate-200/75 border-b-2 border-slate-200/75">
                    {pagedStudents.length === 0 ? (
                      <tr className="h-[430px]">
                        <td colSpan={8} className="p-10 text-center align-middle text-sm font-semibold text-slate-500">
                          Không tìm thấy học viên nào khớp với bộ lọc hiện tại.
                        </td>
                      </tr>
                    ) : (
                      pagedStudents.map((item) => {
                        const gainPos = item.scoreGain != null && item.scoreGain >= 0;
                        const secondaryInfo = item.schoolName || item.studentEmail || '';
                        return (
                          <tr
                            key={item.examResultId}
                            onClick={() => setSelectedStudentItem(item)}
                            className="group h-[74px] hover:bg-blue-50/35 transition-colors cursor-pointer"
                          >
                            {/* Student Identity */}
                            <td className="px-5 py-3 align-middle">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-slate-100 border-2 border-slate-300 font-mono text-xs font-black text-slate-700 flex items-center justify-center shrink-0">
                                  {getInitials(item.studentName)}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[13.5px] font-extrabold text-slate-950 group-hover:text-blue-700 transition-colors truncate">
                                    {item.studentName || 'Học viên V-Eval'}
                                  </div>
                                  {secondaryInfo && (
                                    <div className="text-xs text-slate-500 truncate mt-0.5">
                                      {secondaryInfo}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Course & Exam Phase */}
                            <td className="px-4 py-3 align-middle">
                              <div className="font-bold text-slate-900">
                                {formatCourseDisplayName(item.courseName) || 'Khóa luyện thi ĐGNL'}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                                <span className="font-bold text-blue-700">
                                  {item.examPhase === 'PHASE_2' ? 'Đợt 2' : 'Đợt 1'} ({item.examYear})
                                </span>
                                <span className="text-slate-300">·</span>
                                <span>{formatVnDate(item.examDate)}</span>
                                {isDirector && item.campusId && (
                                  <>
                                    <span className="text-slate-300">·</span>
                                    <span>
                                      {String(item.campusId).toLowerCase().endsWith('afa6') ? 'CS1 Thủ Đức' : 'CS2 Quận 10'}
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>

                            {/* Baseline -> Forecast */}
                            <td className="px-4 py-3 text-center align-middle whitespace-nowrap font-mono tabular-nums">
                              <span className="font-bold text-slate-700">
                                {item.baselineScore != null ? item.baselineScore : '—'}
                              </span>
                              <ArrowRight className="w-3 h-3 text-slate-400 inline mx-1.5" />
                              <span className="font-extrabold text-blue-800">
                                {item.courseEndScore != null ? item.courseEndScore : '—'}
                              </span>
                            </td>

                            {/* Official Score */}
                            <td className="px-4 py-3 text-center align-middle whitespace-nowrap font-mono tabular-nums">
                              <span className="text-sm font-black text-slate-950">
                                {item.officialScore}
                              </span>
                              <span className="text-xs text-slate-500"> / 1200</span>
                            </td>

                            {/* Score Gain */}
                            <td className="px-4 py-3 text-center align-middle whitespace-nowrap font-mono tabular-nums">
                              {item.scoreGain != null ? (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-lg border text-xs font-extrabold ${
                                    gainPos
                                      ? 'bg-[#E2F3EC] border-[#B4DFCE] text-[#0E5138]'
                                      : 'bg-[#FBF3DA] border-[#EAD494] text-[#73420A]'
                                  }`}
                                >
                                  {item.scoreGain >= 0 ? `+${item.scoreGain}` : item.scoreGain} đ
                                </span>
                              ) : (
                                <span className="font-sans text-xs text-slate-400">Thiếu đầu vào</span>
                              )}
                            </td>

                            {/* Goal Achievement */}
                            <td className="px-4 py-3 text-center align-middle whitespace-nowrap tabular-nums">
                              {item.isGoalMet === true ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 border-[#B4DFCE] bg-[#E2F3EC] text-[11px] font-extrabold text-[#0E5138]">
                                  <span className="w-2 h-2 rounded-full bg-[#137A55]" />
                                  <span>Đạt ({item.targetScore})</span>
                                </span>
                              ) : item.isGoalMet === false ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 border-[#EAD494] bg-[#FBF3DA] text-[11px] font-extrabold text-[#73420A]">
                                  <span className="w-2 h-2 rounded-full bg-[#D49A2A]" />
                                  <span>Mốc {item.targetScore}</span>
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            {/* Proof & Rating */}
                            <td className="px-4 py-3 text-center align-middle whitespace-nowrap">
                              <div className="inline-flex flex-col items-center gap-0.5">
                                {item.isVerified ? (
                                  <span className="text-xs font-extrabold text-[#0E5138]">Đã xác thực</span>
                                ) : item.hasProofAttachment ? (
                                  <span className="text-xs font-extrabold text-blue-800">Có báo điểm</span>
                                ) : (
                                  <span className="text-xs font-semibold text-slate-500">Chưa kiểm chứng</span>
                                )}
                                {item.courseRating != null && (
                                  <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-[#73420A] tabular-nums">
                                    <Star className="w-3 h-3 fill-[#D49A2A] text-[#D49A2A]" />
                                    <span>{item.courseRating}/5</span>
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Action */}
                            <td className="px-5 py-3 text-center align-middle whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedStudentItem(item);
                                }}
                                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-xl bg-white border-2 border-slate-300 group-hover:border-blue-700 group-hover:bg-blue-700 group-hover:text-white text-slate-800 font-extrabold text-xs shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] transition-all cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Chi tiết</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {!isDirector && (
                <div className="px-5 py-3 border-t-2 border-slate-200 bg-slate-50/85 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
                    Hiển thị {filteredStudents.length === 0 ? 0 : startIdx + 1}–{endIdx} / {filteredStudents.length} học viên
                  </span>
                  {totalPages > 1 && (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() =>
                          preserveScrollOnStudentPage(() => setStudentPage((p) => Math.max(1, p - 1)))
                        }
                        aria-label="Trang trước"
                        className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => preserveScrollOnStudentPage(() => setStudentPage(pageNum))}
                          className={`min-w-[32px] h-8 px-2 rounded-xl border-2 text-xs font-extrabold font-mono tabular-nums transition-all cursor-pointer ${
                            pageNum === safePage
                              ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                              : 'bg-white border-slate-300/90 text-slate-700 hover:border-blue-500 hover:text-blue-700'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() =>
                          preserveScrollOnStudentPage(() => setStudentPage((p) => Math.min(totalPages, p + 1)))
                        }
                        aria-label="Trang sau"
                        className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
        );
      })()}

      {/* ===================================================================== */}
      {/* STUDENT OUTCOME DETAIL MODAL (2px border + deep shadow)               */}
      {/* ===================================================================== */}
      {selectedStudentItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px]"
          onClick={() => setSelectedStudentItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết kết quả thi của ${selectedStudentItem.studentName || 'học viên'}`}
            className="relative w-full max-w-2xl bg-white rounded-2xl border-2 border-slate-300/95 shadow-[0_32px_70px_-14px_rgba(15,23,42,0.38)] overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Clean Light Header */}
            <div className="px-6 py-4 bg-slate-50/90 border-b-2 border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-700 border-2 border-blue-700 flex items-center justify-center font-mono text-xs font-black text-white shrink-0">
                  {getInitials(selectedStudentItem.studentName)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-slate-950 truncate">
                    {selectedStudentItem.studentName || 'Học viên V-Eval'}
                  </h3>
                  <p className="text-xs font-medium text-slate-600 truncate">
                    {[
                      selectedStudentItem.courseName
                        ? formatCourseDisplayName(selectedStudentItem.courseName)
                        : selectedStudentItem.examPhaseLabel
                          ? `${selectedStudentItem.examPhaseLabel} (${selectedStudentItem.examYear})`
                          : '',
                      selectedStudentItem.examDate ? `Thi ngày ${formatVnDate(selectedStudentItem.examDate)}` : ''
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentItem(null)}
                aria-label="Đóng chi tiết"
                className="w-9 h-9 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-700 hover:border-blue-700 hover:text-white text-slate-700 flex items-center justify-center transition-all cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* 2px 4-Column Score Strip */}
              <div className="rounded-xl border-2 border-slate-300/90 bg-white grid grid-cols-2 sm:grid-cols-4 divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-slate-200 overflow-hidden">
                <div className="p-4">
                  <div className="text-xs font-bold text-slate-600">Điểm đầu vào</div>
                  <div className="font-mono text-xl font-black text-slate-950 mt-1 tabular-nums">
                    {selectedStudentItem.baselineScore ?? '—'}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 mt-0.5">Thang 1200</div>
                </div>

                <div className="p-4">
                  <div className="text-xs font-bold text-slate-600">Dự báo trước thi</div>
                  <div className="font-mono text-xl font-black text-blue-800 mt-1 tabular-nums">
                    {selectedStudentItem.courseEndScore ?? '—'}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {selectedStudentItem.courseEndScoreMin != null && selectedStudentItem.courseEndScoreMax != null
                      ? `Vùng ${selectedStudentItem.courseEndScoreMin}–${selectedStudentItem.courseEndScoreMax}`
                      : 'Trước kỳ thi'}
                  </div>
                </div>

                <div className="p-4">
                  <div className="text-xs font-bold text-slate-600">Mục tiêu cá nhân</div>
                  <div className="font-mono text-xl font-black text-slate-950 mt-1 tabular-nums">
                    {selectedStudentItem.targetScore ?? '—'}
                  </div>
                  <div
                    className={`text-[11px] font-extrabold mt-0.5 ${
                      selectedStudentItem.isGoalMet === true ? 'text-[#0E5138]' : 'text-[#73420A]'
                    }`}
                  >
                    {selectedStudentItem.isGoalMet === true
                      ? 'Đạt mục tiêu'
                      : selectedStudentItem.isGoalMet === false
                        ? `Thiếu ${selectedStudentItem.targetScore - selectedStudentItem.officialScore}đ`
                        : 'Chưa đặt'}
                  </div>
                </div>

                <div className="p-4 bg-blue-50/75">
                  <div className="text-xs font-extrabold text-blue-800">Điểm thi thật</div>
                  <div className="font-mono text-2xl font-black text-blue-800 mt-1 tabular-nums">
                    {selectedStudentItem.officialScore}
                  </div>
                  <div className="mt-1">
                    {selectedStudentItem.scoreGain != null ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#E2F3EC] border border-[#B4DFCE] font-mono text-[11px] font-extrabold text-[#0E5138] tabular-nums">
                        {selectedStudentItem.scoreGain >= 0 ? '+' : ''}{selectedStudentItem.scoreGain} đ
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">Chưa có đầu vào</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Progress Scale (0 - 1200) */}
              <div className="rounded-xl border-2 border-slate-200 bg-slate-50/60 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Đối sánh trên thang điểm ĐGNL (0 – 1200)</span>
                  <span className="font-mono font-black text-slate-950 tabular-nums">
                    {selectedStudentItem.officialScore} / 1200 điểm
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-700"
                    style={{
                      width: `${Math.min(100, Math.max(0, (selectedStudentItem.officialScore / 1200) * 100))}%`
                    }}
                  />
                </div>
                {selectedStudentItem.forecastEvalNote && (
                  <p className="text-xs font-medium text-slate-600">{selectedStudentItem.forecastEvalNote}</p>
                )}
              </div>

              {/* Proof Attachment & Verification Row */}
              <div className="pt-4 border-t-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-extrabold text-slate-950">Giấy báo điểm &amp; Xác thực học vụ</div>
                  <p className="text-xs text-slate-600">
                    {selectedStudentItem.isVerified
                      ? 'Đã được học vụ đối chiếu xác thực.'
                      : selectedStudentItem.hasProofAttachment
                        ? 'Học viên đã đính kèm giấy báo điểm (chờ xác thực).'
                        : 'Học viên tự khai báo (chưa đính kèm giấy báo điểm).'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedStudentItem.proofImageUrl && (
                    <a
                      href={selectedStudentItem.proofImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold transition-colors"
                    >
                      <span>Xem giấy báo điểm</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={verifyingId === selectedStudentItem.examResultId}
                    onClick={() => handleToggleVerify(selectedStudentItem)}
                    className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl border-2 text-xs font-extrabold transition-all cursor-pointer disabled:opacity-60 ${
                      selectedStudentItem.isVerified
                        ? 'border-slate-300 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800'
                        : 'border-blue-700 bg-blue-700 hover:bg-blue-800 hover:border-blue-800 text-white shadow-[0_8px_18px_-5px_rgba(29,78,216,0.45)]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {verifyingId === selectedStudentItem.examResultId
                        ? 'Đang lưu...'
                        : selectedStudentItem.isVerified
                          ? 'Bỏ xác thực'
                          : 'Xác thực báo điểm'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Student Course Rating & Feedback */}
              {(selectedStudentItem.courseRating != null || selectedStudentItem.courseFeedback) && (
                <div className="pt-4 border-t-2 border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-slate-950">
                      Phản hồi của học viên về khóa ôn luyện
                    </span>
                    {selectedStudentItem.courseRating != null && (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= selectedStudentItem.courseRating
                                ? 'text-[#D49A2A] fill-[#D49A2A]'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedStudentItem.courseFeedback && (
                    <p className="text-xs font-medium text-slate-700 leading-relaxed pl-3.5 border-l-2 border-slate-300">
                      &ldquo;{selectedStudentItem.courseFeedback}&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t-2 border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedStudentItem(null)}
                className="h-9 px-4 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-700 hover:border-blue-700 hover:text-white text-slate-800 text-xs font-extrabold transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
