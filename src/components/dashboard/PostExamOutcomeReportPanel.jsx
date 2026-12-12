import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DirectorPageOverviewHeader from './DirectorPageOverviewHeader';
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
  Calendar,
  GraduationCap,
  ShieldCheck,
  MessageSquareQuote
} from 'lucide-react';
import { outcomeService } from '../../services/outcomeService';
import { userService } from '../../services/userService';
import { formatCourseDisplayName } from '../../utils/outcomeValidation';
import { formatApiError } from '../../utils/apiErrorHandler';
import { toast } from '../../context/ToastContext';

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

export default function PostExamOutcomeReportPanel({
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
    <div className="space-y-5 w-full pb-12">
      {/* Header: Flat coss.com/ui Page Header for Manager; keep Director header untouched */}
      {!isDirector ? (
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-medium text-zinc-600">
              {resolveCampusTitle(effectiveManagerCampusId, report?.campusName)}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
              Đánh giá Hiệu quả Đào tạo
            </h1>
            <p className="text-sm text-zinc-600">
              Thống kê mức tiến bộ điểm số thực tế, tỷ lệ đạt mục tiêu và kết quả thi ĐGNL chính thức.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={cohortYear}
              onChange={(e) => {
                setCohortYear(e.target.value);
                setStudentPage(1);
              }}
              aria-label="Chọn năm thi"
              className="h-9 px-3 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-none focus:border-blue-600 cursor-pointer"
            >
              <option value="ALL">Tất cả năm thi</option>
              <option value="2026">Kỳ thi 2026</option>
              <option value="2027">Kỳ thi 2027</option>
            </select>

            <button
              type="button"
              onClick={loadReport}
              disabled={loading}
              className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-zinc-600 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
          </div>
        </header>
      ) : (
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
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs font-semibold text-slate-500">
          Đang tổng hợp báo cáo kết quả thi ĐGNL chính thức...
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 rounded-3xl border border-rose-200 p-6 text-xs text-rose-800 font-semibold">
          {errorMsg}
        </div>
      ) : !overview || overview.isSuppressedByPrivacy ? (
        /* Small Sample State (< 5 students) */
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2.5">
          <div className="mx-auto w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-sm font-extrabold text-slate-900">
            Chưa đủ số lượng phản hồi để tổng hợp chỉ số chung
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            {overview?.suppressionReason ||
              'Báo cáo tổng hợp sẽ tự động hiển thị khi có từ 5 học viên nộp điểm thi ĐGNL chính thức trở lên.'}
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-bold text-slate-700">
            <span>Đã ghi nhận: {overview?.sampleSize ?? 0} / {overview?.minimumRequiredSample ?? 5} học viên</span>
          </div>
        </div>
      ) : !isDirector ? (
        /* Flat 4-Column Stat Strip for Manager (Elevated hierarchy, semantic icon pills, >= 12px text) */
        <section className="rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
              <span>Mức tăng điểm TB</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] leading-tight font-bold tracking-tight text-emerald-700 tabular-nums">
                {formatSignedScore(overview.avgScoreGain)}
              </span>
              <span className="text-xs text-zinc-600">điểm</span>
            </div>
            <div className="text-xs text-zinc-600 tabular-nums">
              Đầu vào <strong className="font-semibold text-zinc-900">{overview.avgBaselineScore ?? '—'}</strong> → Thi thật{' '}
              <strong className="font-semibold text-blue-700">{overview.avgOfficialScore ?? '—'}</strong>
            </div>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
              <span>Tỷ lệ đạt mục tiêu</span>
              <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-[28px] leading-tight font-bold tracking-tight text-blue-700 tabular-nums">
              {formatPct(overview.goalAchievementRate)}
            </div>
            <div className="space-y-1.5">
              <div className="w-full h-2 rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${Math.min(100, Math.max(0, overview.goalAchievementRate || 0))}%` }}
                />
              </div>
              <div className="text-xs text-zinc-600 tabular-nums">
                Đạt mục tiêu: <strong className="font-semibold text-zinc-900">{overview.goalMetCount}/{overview.goalSampleSize}</strong> học viên
              </div>
            </div>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
              <span>Độ khớp vùng dự báo</span>
              <span className="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-700 inline-flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-[28px] leading-tight font-bold tracking-tight text-zinc-950 tabular-nums">
              {formatPct(overview.semAccuracyRate)}
            </div>
            <div className="text-xs text-zinc-600 tabular-nums">
              Sai số TB:{' '}
              <strong className="font-semibold text-zinc-900">
                {overview.meanAbsoluteError != null ? `${overview.meanAbsoluteError.toFixed(1)} điểm` : '—'}
              </strong>{' '}
              ({overview.forecastSampleSize} HV)
            </div>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
              <span>Phản hồi &amp; Hài lòng</span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 inline-flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] leading-tight font-bold tracking-tight text-zinc-950 tabular-nums">
                {overview.sampleSize}
              </span>
              <span className="text-xs text-zinc-600">kết quả ghi nhận</span>
            </div>
            <div className="text-xs text-zinc-600 tabular-nums">
              Báo điểm: <strong className="font-semibold text-zinc-900">{overview.withProofCount}</strong> ({overview.verifiedCount} xác thực) ·{' '}
              <strong className="font-semibold text-amber-700">
                {overview.avgCourseRating != null ? `${overview.avgCourseRating}/5` : '—'}
              </strong>
            </div>
          </div>
        </section>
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
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-600" />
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
        <section className={!isDirector ? 'rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] overflow-hidden' : 'bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden'}>
          <div className={!isDirector ? 'px-5 py-4 border-b border-zinc-200' : 'px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2'}>
            {!isDirector ? (
              <div>
                <h2 className="text-base font-semibold text-zinc-950">
                  Tổng hợp theo từng khóa ôn luyện
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5">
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
              <thead className={!isDirector ? 'bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700' : 'bg-slate-50/90 text-slate-500 font-extrabold uppercase tracking-wider text-[11px]'}>
                <tr>
                  <th className="px-5 py-3">Khóa đào tạo</th>
                  {isDirector && <th className="px-4 py-3">Cơ sở</th>}
                  <th className="px-4 py-3 text-center">Học viên</th>
                  <th className="px-4 py-3 text-center">Điểm thi TB</th>
                  <th className="px-4 py-3 text-center">Mức tăng TB</th>
                  <th className="px-4 py-3">Đạt mục tiêu</th>
                  <th className="px-5 py-3 text-right">Danh sách</th>
                </tr>
              </thead>
              <tbody className={!isDirector ? 'divide-y divide-zinc-200' : 'divide-y divide-slate-100'}>
                {byCourse.map((row, idx) => {
                  const isActiveCourse =
                    row.courseId && String(courseFilter) === String(row.courseId);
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
                        isActiveCourse ? 'bg-blue-50/60' : 'hover:bg-zinc-50/80'
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="text-sm font-semibold text-zinc-950">
                          {formatCourseDisplayName(row.courseName) || 'Khóa luyện thi ĐGNL'}
                        </div>
                        {row.courseCode && (
                          <div className="text-xs text-zinc-600 font-mono mt-0.5">{row.courseCode}</div>
                        )}
                      </td>
                      {isDirector && (
                        <td className="px-4 py-3.5 text-slate-600 font-semibold">
                          {resolveCampusTitle(row.campusId, row.campusName)}
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-center tabular-nums">
                        <span className="text-sm font-semibold text-zinc-900">{row.sampleSize}</span>
                      </td>
                      {row.isSuppressedByPrivacy ? (
                        <td
                          colSpan={3}
                          className="px-4 py-3.5 text-center text-zinc-600 bg-zinc-50/50"
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                            <Lock className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Ẩn trung bình khóa do dưới {row.minimumRequiredSample} học viên ({row.sampleSize}/{row.minimumRequiredSample})</span>
                          </span>
                        </td>
                      ) : (
                        <>
                          <td className="px-4 py-3.5 text-center tabular-nums">
                            <span className="text-sm font-semibold text-zinc-950">{row.avgOfficialScore ?? '—'}</span>
                            <span className="text-xs text-zinc-600"> / 1200</span>
                          </td>
                          <td className="px-4 py-3.5 text-center tabular-nums">
                            <span className="text-sm font-semibold text-emerald-700">
                              {formatSignedScore(row.avgScoreGain)} điểm
                            </span>
                          </td>
                          <td className="px-4 py-3.5 min-w-[160px]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-blue-600"
                                  style={{ width: `${Math.min(100, Math.max(0, row.goalAchievementRate || 0))}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                                {formatPct(row.goalAchievementRate)} ({row.goalMetCount}/{row.goalSampleSize})
                              </span>
                            </div>
                          </td>
                        </>
                      )}
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (row.courseId) {
                              handleDrillDownCourse(row.courseId);
                              setStudentPage(1);
                            }
                          }}
                          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-white border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 text-zinc-800 font-medium text-xs transition-colors cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-zinc-600" />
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
        const pageSize = 8;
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
          className={!isDirector ? 'rounded-xl border border-zinc-200 bg-white overflow-hidden' : 'bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden'}
        >
          {/* Section Header & Search/Filters */}
          <div className={!isDirector ? 'px-5 py-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3' : 'p-6 border-b border-slate-100 space-y-4'}>
            <div>
              <h2 className={!isDirector ? 'text-base font-semibold text-zinc-950' : 'text-sm sm:text-base font-extrabold text-slate-900'}>
                Danh sách chi tiết kết quả thi của từng học viên ({filteredStudents.length})
              </h2>
              <p className={!isDirector ? 'text-xs text-zinc-600 mt-0.5' : 'text-[11px] text-slate-500'}>
                Hiển thị {filteredStudents.length} / {studentResults.length} bản ghi điểm thi ĐGNL chính thức · Chọn học viên để xem hồ sơ đối sánh và giấy báo điểm.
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
                className="self-start sm:self-auto h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition-colors cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {/* Filter Controls Row */}
          <div className={!isDirector ? 'px-5 py-3 border-b border-zinc-200 bg-zinc-50/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs' : 'px-6 pb-4 pt-3 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs'}>
            <div className="lg:col-span-5 relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setStudentPage(1);
                }}
                placeholder="Tìm tên học viên, email hoặc trường THPT..."
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-white border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Lọc theo khóa học"
                className="w-full h-9 px-3 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Tất cả khóa học</option>
                {courseOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={phaseFilter}
                onChange={(e) => {
                  setPhaseFilter(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Lọc theo đợt thi"
                className="w-full h-9 px-3 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Tất cả đợt thi</option>
                <option value="PHASE_1">Đợt 1 ĐGNL</option>
                <option value="PHASE_2">Đợt 2 ĐGNL</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Lọc theo trạng thái mục tiêu"
                className="w-full h-9 px-3 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-none focus:border-blue-600 cursor-pointer"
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
            <div className="p-10 text-center space-y-2">
              <div className="text-sm font-semibold text-zinc-800">
                {overview?.sampleSize > 0
                  ? 'Máy chủ Practice Service đang chạy bản cũ trước khi cập nhật danh sách chi tiết học viên'
                  : 'Chưa có học viên nào nộp điểm thi ĐGNL chính thức'}
              </div>
              <p className="text-xs text-zinc-600 max-w-md mx-auto">
                {overview?.sampleSize > 0
                  ? 'Hãy khởi động lại V-Eval-Practice_Service (:5261) và bấm "Làm mới" để tải đầy đủ danh sách học viên.'
                  : 'Khi học viên khai báo điểm thi ĐGNL Đợt 1 hoặc Đợt 2, danh sách chi tiết sẽ xuất hiện tại đây.'}
              </p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-600">
              Không tìm thấy học viên nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700">
                    <tr>
                      <th className="px-5 py-3">Học viên</th>
                      <th className="px-4 py-3">Khóa &amp; Đợt thi</th>
                      <th className="px-4 py-3 text-center whitespace-nowrap">Đầu vào → Dự báo</th>
                      <th className="px-4 py-3 text-center whitespace-nowrap">Điểm thi thật</th>
                      <th className="px-4 py-3 text-center whitespace-nowrap">Tiến bộ</th>
                      <th className="px-4 py-3 text-center whitespace-nowrap">Mục tiêu</th>
                      <th className="px-4 py-3 text-center whitespace-nowrap">Minh chứng</th>
                      <th className="px-5 py-3 text-right whitespace-nowrap">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {pagedStudents.map((item) => {
                      const gainPos = item.scoreGain != null && item.scoreGain >= 0;
                      const secondaryInfo = item.schoolName || item.studentEmail || '';
                      return (
                        <tr
                          key={item.examResultId}
                          onClick={() => setSelectedStudentItem(item)}
                          className="group hover:bg-zinc-50/80 transition-colors cursor-pointer"
                        >
                          {/* Student Identity */}
                          <td className="px-5 py-3.5 align-middle">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0">
                                {getInitials(item.studentName)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-zinc-950 group-hover:text-blue-700 transition-colors truncate">
                                  {item.studentName || 'Học viên V-Eval'}
                                </div>
                                {secondaryInfo && (
                                  <div className="text-xs text-zinc-600 truncate mt-0.5">
                                    {secondaryInfo}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Course & Exam Phase */}
                          <td className="px-4 py-3.5 align-middle">
                            <div className="font-medium text-zinc-900">
                              {formatCourseDisplayName(item.courseName) || 'Khóa luyện thi ĐGNL'}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-zinc-600 tabular-nums">
                              <span className="font-medium text-blue-700">
                                {item.examPhase === 'PHASE_2' ? 'Đợt 2' : 'Đợt 1'} ({item.examYear})
                              </span>
                              <span className="text-zinc-300">·</span>
                              <span>{formatVnDate(item.examDate)}</span>
                              {isDirector && item.campusId && (
                                <>
                                  <span className="text-zinc-300">·</span>
                                  <span>
                                    {String(item.campusId).toLowerCase().endsWith('afa6') ? 'CS1 Thủ Đức' : 'CS2 Quận 10'}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          {/* Baseline -> Forecast */}
                          <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap tabular-nums">
                            <span className="font-medium text-zinc-700">
                              {item.baselineScore != null ? item.baselineScore : '—'}
                            </span>
                            <ArrowRight className="w-3 h-3 text-zinc-400 inline mx-1.5" />
                            <span className="font-semibold text-blue-700">
                              {item.courseEndScore != null ? item.courseEndScore : '—'}
                            </span>
                          </td>

                          {/* Official Score */}
                          <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap tabular-nums">
                            <span className="text-sm font-semibold text-zinc-950">
                              {item.officialScore}
                            </span>
                            <span className="text-xs text-zinc-600"> / 1200</span>
                          </td>

                          {/* Score Gain */}
                          <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap tabular-nums">
                            {item.scoreGain != null ? (
                              <span
                                className={`text-sm font-semibold ${
                                  gainPos ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {item.scoreGain >= 0 ? `+${item.scoreGain}` : item.scoreGain} điểm
                              </span>
                            ) : (
                              <span className="text-xs text-zinc-500">Thiếu đầu vào</span>
                            )}
                          </td>

                          {/* Goal Achievement */}
                          <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap tabular-nums">
                            {item.isGoalMet === true ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                                <span>Đạt ({item.targetScore})</span>
                              </span>
                            ) : item.isGoalMet === false ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                                <span className="w-2 h-2 rounded-full bg-zinc-400" />
                                <span>Mục tiêu {item.targetScore}</span>
                              </span>
                            ) : (
                              <span className="text-zinc-500">—</span>
                            )}
                          </td>

                          {/* Proof & Rating */}
                          <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                            <div className="inline-flex flex-col items-center gap-0.5">
                              {item.isVerified ? (
                                <span className="text-xs font-medium text-emerald-700">Đã xác thực</span>
                              ) : item.hasProofAttachment ? (
                                <span className="text-xs font-medium text-blue-700">Có báo điểm</span>
                              ) : (
                                <span className="text-xs text-zinc-600">Tự khai</span>
                              )}
                              {item.courseRating != null && (
                                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-700 tabular-nums">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                  <span>{item.courseRating}/5</span>
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Action */}
                          <td className="px-5 py-3.5 text-right align-middle whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedStudentItem(item);
                              }}
                              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-white border border-zinc-200 group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white text-zinc-800 font-medium text-xs transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Chi tiết</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {!isDirector && totalPages > 1 && (
                <div className="px-5 py-3 border-t border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
                  <span className="tabular-nums">
                    Hiển thị <strong className="font-semibold text-zinc-900">{startIdx + 1}–{endIdx}</strong> / {filteredStudents.length} học viên
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                      className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <span className="px-2 tabular-nums font-medium text-zinc-800">
                      Trang {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setStudentPage((p) => Math.min(totalPages, p + 1))}
                      className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
        );
      })()}

      {/* ===================================================================== */}
      {/* STUDENT OUTCOME DETAIL MODAL — coss.com/ui Dialog                     */}
      {/* ===================================================================== */}
      {selectedStudentItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-[1px]"
          onClick={() => setSelectedStudentItem(null)}
        >
          <div
            className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl ring-1 ring-zinc-950/5 border border-zinc-200 overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Clean Light Header */}
            <div className="px-6 py-4 bg-zinc-50/70 border-b border-zinc-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200/80 flex items-center justify-center text-xs font-semibold text-blue-700 shrink-0">
                  {getInitials(selectedStudentItem.studentName)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-zinc-950 truncate">
                    {selectedStudentItem.studentName || 'Học viên V-Eval'}
                  </h3>
                  <p className="text-xs text-zinc-600 truncate">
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
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* Flat 4-Column Score Strip (Zero rainbow/black cards) */}
              <div className="rounded-xl border border-zinc-200 bg-white grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
                <div className="p-4">
                  <div className="text-xs font-medium text-zinc-600">Điểm đầu vào</div>
                  <div className="text-xl font-semibold text-zinc-950 mt-1 tabular-nums">
                    {selectedStudentItem.baselineScore ?? '—'}
                  </div>
                  <div className="text-xs text-zinc-600 mt-0.5">Thang 1200</div>
                </div>

                <div className="p-4">
                  <div className="text-xs font-medium text-zinc-600">Dự báo trước thi</div>
                  <div className="text-xl font-semibold text-blue-700 mt-1 tabular-nums">
                    {selectedStudentItem.courseEndScore ?? '—'}
                  </div>
                  <div className="text-xs text-zinc-600 mt-0.5 tabular-nums">
                    {selectedStudentItem.courseEndScoreMin != null && selectedStudentItem.courseEndScoreMax != null
                      ? `Vùng ${selectedStudentItem.courseEndScoreMin}–${selectedStudentItem.courseEndScoreMax}`
                      : 'Trước kỳ thi'}
                  </div>
                </div>

                <div className="p-4">
                  <div className="text-xs font-medium text-zinc-600">Mục tiêu cá nhân</div>
                  <div className="text-xl font-semibold text-zinc-950 mt-1 tabular-nums">
                    {selectedStudentItem.targetScore ?? '—'}
                  </div>
                  <div
                    className={`text-xs font-medium mt-0.5 ${
                      selectedStudentItem.isGoalMet === true ? 'text-emerald-700' : 'text-zinc-600'
                    }`}
                  >
                    {selectedStudentItem.isGoalMet === true
                      ? 'Đạt mục tiêu'
                      : selectedStudentItem.isGoalMet === false
                        ? `Thiếu ${selectedStudentItem.targetScore - selectedStudentItem.officialScore} điểm`
                        : 'Chưa đặt'}
                  </div>
                </div>

                <div className="p-4 bg-blue-50/70">
                  <div className="text-xs font-semibold text-blue-700">Điểm thi thật</div>
                  <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
                    {selectedStudentItem.officialScore}
                  </div>
                  <div className="mt-1">
                    {selectedStudentItem.scoreGain != null ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-emerald-700 tabular-nums">
                        {selectedStudentItem.scoreGain >= 0 ? '+' : ''}{selectedStudentItem.scoreGain} điểm
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-600">Chưa có đầu vào</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Progress Scale (0 - 1200) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-700">Đối sánh trên thang điểm ĐGNL (0 – 1200)</span>
                  <span className="font-semibold text-zinc-950 tabular-nums">
                    {selectedStudentItem.officialScore} / 1200 điểm
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{
                      width: `${Math.min(100, Math.max(0, (selectedStudentItem.officialScore / 1200) * 100))}%`
                    }}
                  />
                </div>
                {selectedStudentItem.forecastEvalNote && (
                  <p className="text-xs text-zinc-600">{selectedStudentItem.forecastEvalNote}</p>
                )}
              </div>

              {/* Proof Attachment & Verification Row */}
              <div className="pt-4 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-zinc-950">Giấy báo điểm &amp; Xác thực học vụ</div>
                  <p className="text-xs text-zinc-600">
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
                      className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium transition-colors"
                    >
                      <span>Xem giấy báo điểm</span>
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-600" />
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={verifyingId === selectedStudentItem.examResultId}
                    onClick={() => handleToggleVerify(selectedStudentItem)}
                    className={`h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                      selectedStudentItem.isVerified
                        ? 'border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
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
                <div className="pt-4 border-t border-zinc-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-950">
                      Phản hồi của học viên về khóa ôn luyện
                    </span>
                    {selectedStudentItem.courseRating != null && (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= selectedStudentItem.courseRating
                                ? 'text-amber-500 fill-amber-400'
                                : 'text-zinc-300'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedStudentItem.courseFeedback && (
                    <p className="text-xs text-zinc-700 leading-relaxed pl-3 border-l-2 border-zinc-300">
                      &ldquo;{selectedStudentItem.courseFeedback}&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-zinc-50 border-t border-zinc-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedStudentItem(null)}
                className="h-9 px-4 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium transition-colors cursor-pointer"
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
