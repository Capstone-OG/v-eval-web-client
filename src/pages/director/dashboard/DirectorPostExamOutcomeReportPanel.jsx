import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Users,
  Star,
  Lock,
  ArrowLeft,
  ArrowRight,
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

const OUTCOME_CACHE_TTL_MS = 60_000;
const OUTCOME_STUDENT_PAGE_SIZE = 5;

const SCORE_BANDS = [
  { key: 'lt600', label: '< 600', min: 0, max: 599, color: '#C83E3B' },
  { key: '600_749', label: '600–749', min: 600, max: 749, color: '#D49A2A' },
  { key: '750_899', label: '750–899', min: 750, max: 899, color: '#475569' },
  { key: '900_1049', label: '900–1049', min: 900, max: 1049, color: '#1D4ED8' },
  { key: 'gte1050', label: '≥ 1050', min: 1050, max: 1200, color: '#137A55' }
];

const getOutcomeCacheKey = (userId, mode, campusId) =>
  `veval_outcome_report_v1_${mode}_${campusId || 'all'}_${userId || 'anon'}`;

const readOutcomeCache = (key) => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeOutcomeCache = (key, updater) => {
  if (typeof window === 'undefined') return null;
  try {
    const prev = readOutcomeCache(key) || {};
    const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    window.sessionStorage.setItem(key, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
};

const isOutcomeCacheFresh = (fetchedAt) =>
  typeof fetchedAt === 'number' && Date.now() - fetchedAt < OUTCOME_CACHE_TTL_MS;



const formatShortCampusLabel = (title = '', idx = 0) => {
  const s = String(title || '').trim();
  const csMatch = s.match(/Cơ sở\s*(\d+)/i);
  if (csMatch) return `Cơ sở ${csMatch[1]}`;
  return s ? (s.length > 18 ? `${s.slice(0, 17)}…` : s) : `Cơ sở ${idx + 1}`;
};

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

export default function DirectorPostExamOutcomeReportPanel({
  currentUser,
  mode = 'manager',
  campusId = null
}) {
  const isDirector = mode === 'director';
  const effectiveManagerCampusId = campusId || currentUser?.campusId || null;
  const cacheKey = getOutcomeCacheKey(
    currentUser?.userId || currentUser?.id || currentUser?.email,
    mode,
    effectiveManagerCampusId
  );
  const [initialCache] = useState(() => readOutcomeCache(cacheKey));
  const initYear = initialCache?.cohortYear || 'ALL';
  const initCampus = isDirector ? initialCache?.selectedCampusFilter || 'ALL' : effectiveManagerCampusId || 'ALL';
  const initScopeKey = `${initYear}__${initCampus}`;
  const initReportEntry = initialCache?.reportsByScope?.[initScopeKey];
  const initReportFresh = isOutcomeCacheFresh(initReportEntry?.fetchedAt) && Boolean(initReportEntry?.report);
  const initCampusesFresh = isOutcomeCacheFresh(initialCache?.campusesMeta?.fetchedAt);

  const initAllEntry = initialCache?.reportsByScope?.[`${initYear}__ALL`];
  const initAllReport = initAllEntry?.report || (initCampus === 'ALL' && initReportFresh ? initReportEntry.report : null);

  const [cohortYear, setCohortYear] = useState(initYear);
  const [selectedCampusFilter, setSelectedCampusFilter] = useState(isDirector ? initCampus : 'ALL');
  const [campuses, setCampuses] = useState(() =>
    initCampusesFresh ? initialCache?.campusesMeta?.list || [] : []
  );
  const [report, setReport] = useState(() => (initReportFresh ? initReportEntry.report : null));
  const [allScopeReport, setAllScopeReport] = useState(() => initAllReport);
  const [loading, setLoading] = useState(() => !initReportFresh);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() =>
    initReportFresh ? initReportEntry.fetchedAt : null
  );
  const [errorMsg, setErrorMsg] = useState('');

  // Student-level filters & detail modal
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [phaseFilter, setPhaseFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [scoreBandFilter, setScoreBandFilter] = useState('ALL');
  const [studentPage, setStudentPage] = useState(1);
  const [chartGroupBy, setChartGroupBy] = useState('campus');
  const [isStudentViewOpen, setIsStudentViewOpen] = useState(false);
  const [selectedStudentItem, setSelectedStudentItem] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);

  const loadCampuses = useCallback(
    async ({ force = false } = {}) => {
      const cached = readOutcomeCache(cacheKey)?.campusesMeta;
      if (!force && isOutcomeCacheFresh(cached?.fetchedAt) && Array.isArray(cached?.list)) {
        setCampuses(cached.list);
        return;
      }
      try {
        const list = await userService.getCampuses();
        if (Array.isArray(list)) {
          setCampuses(list);
          writeOutcomeCache(cacheKey, {
            campusesMeta: { fetchedAt: Date.now(), list }
          });
        }
      } catch {
        // Ignore non-blocking campus fetch failure
      }
    },
    [cacheKey]
  );

  useEffect(() => {
    void loadCampuses();
  }, [loadCampuses]);

  const activeScopeKey = `${cohortYear}__${isDirector ? selectedCampusFilter : effectiveManagerCampusId || 'ALL'}`;

  const loadReport = useCallback(
    async ({ force = false, silent = false } = {}) => {
      const fullCache = readOutcomeCache(cacheKey);
      const cachedEntry = fullCache?.reportsByScope?.[activeScopeKey];
      const cachedAll = fullCache?.reportsByScope?.[`${cohortYear}__ALL`]?.report;
      if (cachedAll) setAllScopeReport(cachedAll);

      if (!force && isOutcomeCacheFresh(cachedEntry?.fetchedAt) && cachedEntry?.report) {
        setReport(cachedEntry.report);
        if (selectedCampusFilter === 'ALL') setAllScopeReport(cachedEntry.report);
        setLastUpdatedAt(cachedEntry.fetchedAt);
        setErrorMsg('');
        setLoading(false);
        writeOutcomeCache(cacheKey, { cohortYear, selectedCampusFilter });
        return;
      }

      if (!silent) setLoading(true);
      setErrorMsg('');
      try {
        const yearParam = cohortYear === 'ALL' ? null : Number(cohortYear);
        const data = isDirector
          ? await outcomeService.getSystemOutcomeReport({
              cohortYear: yearParam,
              campusId: selectedCampusFilter === 'ALL' ? null : selectedCampusFilter
            })
          : await outcomeService.getCampusOutcomeReport({
              campusId: effectiveManagerCampusId,
              cohortYear: yearParam
            });
        const now = Date.now();
        setReport(data);
        if (!isDirector || selectedCampusFilter === 'ALL') {
          setAllScopeReport(data);
        }
        setLastUpdatedAt(now);
        writeOutcomeCache(cacheKey, (prev) => ({
          ...prev,
          cohortYear,
          selectedCampusFilter,
          reportsByScope: {
            ...(prev.reportsByScope || {}),
            [activeScopeKey]: { fetchedAt: now, report: data }
          }
        }));
      } catch (err) {
        setErrorMsg(
          formatApiError(err, 'Không thể tải báo cáo hiệu quả đào tạo sau kỳ thi.')
        );
      } finally {
        setLoading(false);
      }
    },
    [cacheKey, activeScopeKey, isDirector, cohortYear, selectedCampusFilter, effectiveManagerCampusId]
  );

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  // Auto-refresh every 1 minute (60s) when tab stays active
  useEffect(() => {
    if (!lastUpdatedAt) return;
    const remaining = Math.max(1000, OUTCOME_CACHE_TTL_MS - (Date.now() - lastUpdatedAt));
    const timer = setTimeout(() => {
      void loadCampuses({ force: true });
      void loadReport({ force: true, silent: true });
    }, remaining);
    return () => clearTimeout(timer);
  }, [lastUpdatedAt, loadCampuses, loadReport]);

  const handleForceRefresh = useCallback(() => {
    void loadCampuses({ force: true });
    void loadReport({ force: true, silent: false });
  }, [loadCampuses, loadReport]);

  const handleSelectCampusFilter = useCallback(
    (nextCampus) => {
      setSelectedCampusFilter(nextCampus);
      setCourseFilter('ALL');
      setScoreBandFilter('ALL');
      setStudentPage(1);
      const nextKey = `${cohortYear}__${nextCampus}`;
      const entry = readOutcomeCache(cacheKey)?.reportsByScope?.[nextKey];
      if (isOutcomeCacheFresh(entry?.fetchedAt) && entry?.report) {
        setReport(entry.report);
        setLastUpdatedAt(entry.fetchedAt);
        setLoading(false);
      }
      writeOutcomeCache(cacheKey, { selectedCampusFilter: nextCampus });
    },
    [cacheKey, cohortYear]
  );

  const overview = isDirector ? report?.systemOverview : report?.overview;
  const byCampus = useMemo(() => (isDirector ? report?.byCampus || [] : []), [isDirector, report]);
  const campusTabSummaries = useMemo(
    () => (isDirector ? allScopeReport?.byCampus || report?.byCampus || [] : []),
    [isDirector, allScopeReport, report]
  );
  const allScopeOverview = useMemo(
    () => (isDirector ? allScopeReport?.systemOverview || report?.systemOverview || null : null),
    [isDirector, allScopeReport, report]
  );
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
    const activeBand =
      scoreBandFilter !== 'ALL' ? SCORE_BANDS.find((b) => b.key === scoreBandFilter) : null;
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

      if (activeBand) {
        const sc = Number(item.officialScore);
        if (!Number.isFinite(sc) || sc < activeBand.min || sc > activeBand.max) return false;
      }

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
  }, [studentResults, courseFilter, phaseFilter, statusFilter, scoreBandFilter, searchTerm]);

  const scrollPanelToTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      const el = document.querySelector('[data-scroll-container]');
      if (el) {
        el.scrollTop = 0;
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    });
  }, []);

  const openCourseStudentView = useCallback(
    (targetCourseId) => {
      if (!targetCourseId) return;
      setCourseFilter(String(targetCourseId));
      setPhaseFilter('ALL');
      setStatusFilter('ALL');
      setScoreBandFilter('ALL');
      setSearchTerm('');
      setStudentPage(1);
      setIsStudentViewOpen(true);
      scrollPanelToTop();
    },
    [scrollPanelToTop]
  );

  const openFilteredStudentView = useCallback(
    ({ status = 'ALL', band = 'ALL' } = {}) => {
      setCourseFilter('ALL');
      setPhaseFilter('ALL');
      setStatusFilter(status);
      setScoreBandFilter(band);
      setSearchTerm('');
      setStudentPage(1);
      setIsStudentViewOpen(true);
      scrollPanelToTop();
    },
    [scrollPanelToTop]
  );

  const closeStudentView = useCallback(() => {
    setIsStudentViewOpen(false);
    setStatusFilter('ALL');
    setScoreBandFilter('ALL');
    scrollPanelToTop();
  }, [scrollPanelToTop]);

  useEffect(() => {
    if (!selectedStudentItem) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedStudentItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedStudentItem]);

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

  const campusComparisonData = useMemo(() => {
    if (!isDirector || byCampus.length === 0) return [];
    const valid = byCampus.filter((c) => !c.isSuppressedByPrivacy && c.avgOfficialScore != null);
    if (valid.length === 0) return [];
    return valid.map((c, idx) => {
      const fullName = resolveCampusTitle(c.campusId, c.campusName);
      const csMatch = fullName.match(/Cơ sở\s*(\d+)/i);
      const shortLabel = csMatch ? `Cơ sở ${csMatch[1]}` : fullName.length > 18 ? `${fullName.slice(0, 17)}…` : fullName || `Cơ sở ${idx + 1}`;
      const official = Math.round(Number(c.avgOfficialScore));
      const gain = c.avgScoreGain != null ? Number(Number(c.avgScoreGain).toFixed(1)) : null;
      const baseline =
        c.avgBaselineScore != null
          ? Math.round(Number(c.avgBaselineScore))
          : gain != null
            ? Math.max(0, Math.round(official - gain))
            : null;
      return {
        campusId: c.campusId,
        courseId: null,
        label: shortLabel,
        fullName,
        baseline: baseline ?? 0,
        hasBaseline: baseline != null,
        official,
        gain,
        sampleSize: Number(c.sampleSize || 0),
        goalRate: c.goalAchievementRate != null ? Number(c.goalAchievementRate) : null
      };
    });
  }, [isDirector, byCampus, resolveCampusTitle]);

  const canToggleCampusChart =
    isDirector && selectedCampusFilter === 'ALL' && campusComparisonData.length > 0;
  const activeComparisonMode = canToggleCampusChart ? chartGroupBy : 'course';
  const activeComparisonData =
    activeComparisonMode === 'campus' ? campusComparisonData : courseComparisonData;

  // Real data for Score Distribution Histogram (5 ĐGNL tiers on 0–1200 scale)
  const scoreDistributionData = useMemo(() => {
    const scored = studentResults.filter(
      (s) => s.officialScore !== null && s.officialScore !== undefined && Number.isFinite(Number(s.officialScore))
    );
    const total = scored.length;
    return SCORE_BANDS.map((t) => {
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
        const nextReport = { ...prev, studentResults: nextList };
        writeOutcomeCache(cacheKey, (oldCache) => {
          const scopePrev = oldCache?.reportsByScope?.[activeScopeKey];
          if (!scopePrev) return oldCache;
          return {
            ...oldCache,
            reportsByScope: {
              ...(oldCache.reportsByScope || {}),
              [activeScopeKey]: { ...scopePrev, report: nextReport }
            }
          };
        });
        return nextReport;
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
      {!isStudentViewOpen && (
        <>
          {/* Unified 2-Zone Architectural Masthead + 0–1200 Progression Ruler */}
      {(() => {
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
              {/* Left Zone: Open 4-KPI Editorial Strip + Single-Row Controls Toolbar */}
              <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 sm:gap-y-0 sm:divide-x-2 divide-slate-200/85">
                    <div className="pr-3 sm:pr-4">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                        <span className="truncate">Kết quả ĐGNL</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[28px] sm:text-[30px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                        {hasValidOverview ? overview.sampleSize : 0}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500 truncate">
                        Học viên nộp điểm
                      </div>
                    </div>

                    <div className="pl-3 sm:px-4">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-blue-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span className="truncate">Điểm thi TB</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-0.5 font-mono tabular-nums leading-none">
                        <span className="text-[28px] sm:text-[30px] font-black tracking-tight text-blue-700">
                          {hasValidOverview && overview.avgOfficialScore != null ? overview.avgOfficialScore : '—'}
                        </span>
                        {hasValidOverview && overview.avgOfficialScore != null && (
                          <span className="text-xs font-extrabold text-slate-400">/1200</span>
                        )}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500 truncate">
                        Điểm chính thức
                      </div>
                    </div>

                    <div className="pr-3 sm:px-4">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#0E5138]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                        <span className="truncate">Khớp dự báo</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[28px] sm:text-[30px] font-black tracking-tight text-[#0E5138] tabular-nums leading-none">
                        {hasValidOverview ? formatPct(overview.semAccuracyRate) : '—'}
                      </div>
                      <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums truncate">
                        {hasValidOverview && overview.meanAbsoluteError != null
                          ? `Sai số ±${overview.meanAbsoluteError.toFixed(1)}đ`
                          : 'Vùng ước lượng'}
                      </div>
                    </div>

                    <div className="pl-3 sm:pl-4">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#73420A]">
                        <Star className="w-3 h-3 fill-[#D49A2A] text-[#D49A2A] shrink-0" />
                        <span className="truncate">Đánh giá</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-0.5 font-mono tabular-nums leading-none">
                        <span className="text-[28px] sm:text-[30px] font-black tracking-tight text-[#73420A]">
                          {hasValidOverview && overview.avgCourseRating != null ? overview.avgCourseRating : '—'}
                        </span>
                        {hasValidOverview && overview.avgCourseRating != null && (
                          <span className="text-xs font-extrabold text-slate-400">/5</span>
                        )}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500 truncate">
                        Hài lòng khóa học
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Thống kê tiến bộ điểm thực tế, mục tiêu cá nhân và đối sánh kết quả ĐGNL.
                    </p>
                  </div>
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

                  {isDirector && (
                    <select
                      value={selectedCampusFilter}
                      onChange={(e) => handleSelectCampusFilter(e.target.value)}
                      aria-label="Lọc theo cơ sở"
                      className="h-10 px-3.5 rounded-xl bg-white border-2 border-slate-300/95 hover:border-blue-600 text-xs font-extrabold text-slate-900 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] focus:outline-none focus:border-blue-600 cursor-pointer max-w-[210px]"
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
                  )}

                  <button
                    type="button"
                    onClick={handleForceRefresh}
                    disabled={loading}
                    title="Tự động làm mới sau mỗi 1 phút hoặc bấm để tải lại ngay"
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-blue-50/80 border-2 border-slate-300/95 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-blue-700 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{loading ? 'Đang tải...' : 'Làm Mới'}</span>
                  </button>
                </div>
              </div>

              {/* Right Zone: Precision 0–1200 Score Progression Ruler (Baseline -> Official ĐGNL) + Quick Filter Chips */}
              <div className="xl:w-[485px] shrink-0 bg-white px-6 py-5 lg:px-7 flex flex-col justify-between gap-4">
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
                    onClick={() => openFilteredStudentView({ status: 'GOAL_MET' })}
                    className="px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer bg-[#E2F3EC]/65 hover:bg-[#E2F3EC] border-[#B4DFCE]"
                  >
                    <div className="text-[10.5px] font-bold text-slate-700 truncate">Đạt mục tiêu</div>
                    <div className="font-mono text-xs font-black text-[#0E5138] tabular-nums">{goalMet} HV</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFilteredStudentView({ status: 'VERIFIED' })}
                    className="px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer bg-blue-50/65 hover:bg-blue-50 border-blue-200"
                  >
                    <div className="text-[10.5px] font-bold text-slate-700 truncate">Đã xác thực</div>
                    <div className="font-mono text-xs font-black text-blue-800 tabular-nums">
                      {hasValidOverview ? `${overview.verifiedCount || 0}/${overview.withProofCount || 0}` : '—'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFilteredStudentView({ status: 'GOAL_NOT_MET' })}
                    className="px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer bg-[#FBF3DA]/65 hover:bg-[#FBF3DA] border-[#EAD494]"
                  >
                    <div className="text-[10.5px] font-bold text-slate-700 truncate">Chưa đạt</div>
                    <div className="font-mono text-xs font-black text-[#73420A] tabular-nums">{goalNotMet} HV</div>
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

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
      ) : (
        /* Unified Analytics Deck: Grouped Bar (By Campus / Course) + Score Distribution Histogram */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 Cols: Grouped Bar Chart — Đầu vào vs Thi thật ĐGNL theo Cơ sở hoặc Khóa học */}
          <section className="lg:col-span-7 rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  {activeComparisonMode === 'campus'
                    ? 'Đối sánh Đầu vào vs Thi thật theo Cơ sở'
                    : 'So sánh Điểm Đầu vào vs Thi thật ĐGNL'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {activeComparisonMode === 'campus'
                    ? 'Đối sánh điểm trung bình trước và sau đào tạo giữa các cơ sở · Bấm cột để lọc cơ sở.'
                    : 'Đối sánh mức tăng điểm trước và sau khóa học (thang 0 – 1200) · Bấm cột để xem danh sách học viên.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {canToggleCampusChart && (
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl border-2 border-slate-300/90 bg-slate-100 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setChartGroupBy('campus')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                        activeComparisonMode === 'campus'
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:text-blue-800'
                      }`}
                    >
                      Theo Cơ sở
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartGroupBy('course')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                        activeComparisonMode === 'course'
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:text-blue-800'
                      }`}
                    >
                      Theo Khóa học
                    </button>
                  </div>
                )}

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
            </div>

            <div className="p-5 flex-1 flex flex-col justify-center">
              {activeComparisonData.length === 0 ? (
                <div className="h-[260px] flex items-center justify-center text-xs font-semibold text-slate-500">
                  Chưa có dữ liệu điểm đối sánh.
                </div>
              ) : (
                <div className="w-full h-[270px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={activeComparisonData}
                      margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                      barGap={6}
                      onClick={(state) => {
                        const clicked = state?.activePayload?.[0]?.payload;
                        if (clicked?.campusId) {
                          handleSelectCampusFilter(String(clicked.campusId));
                        } else if (clicked?.courseId) {
                          openCourseStudentView(clicked.courseId);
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

          {/* Right 5 Cols: Score Distribution Histogram — Phổ phân bố điểm thi ĐGNL (clickable bars filter Student table) */}
          <section className="lg:col-span-5 rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b-2 border-slate-200 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  Phổ điểm thi thật ĐGNL
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Phân bố theo 5 ngưỡng điểm · Bấm cột để xem danh sách học viên.
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {scoreBandFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setScoreBandFilter('ALL');
                      setStudentPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 border-blue-600 bg-blue-700 text-white font-mono text-[11px] font-extrabold cursor-pointer transition-colors"
                    title="Bỏ lọc theo ngưỡng điểm"
                  >
                    <span>{SCORE_BANDS.find((b) => b.key === scoreBandFilter)?.label}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {peakScoreBand && scoreBandFilter === 'ALL' && (
                  <span className="px-2.5 py-1 rounded-xl border-2 border-blue-200 bg-blue-50 font-mono text-[11px] font-extrabold text-blue-800 shrink-0 tabular-nums">
                    Đỉnh: {peakScoreBand.label}
                  </span>
                )}
              </div>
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
                      onClick={(state) => {
                        const clicked = state?.activePayload?.[0]?.payload;
                        if (clicked?.key && clicked.count > 0) {
                          openFilteredStudentView({ band: clicked.key });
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
                      <Bar dataKey="count" name="Số học viên" radius={[8, 8, 0, 0]} maxBarSize={44} className="cursor-pointer">
                        {scoreDistributionData.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={entry.color}
                            fillOpacity={scoreBandFilter === 'ALL' || scoreBandFilter === entry.key ? 1 : 0.3}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* UNIFIED COURSE BREAKDOWN WITH SMART CAMPUS FILTER PILLS (Single cohesive card: eliminates duplicate Campus table) */}
      {!loading && !errorMsg && (byCourse.length > 0 || (isDirector && campusTabSummaries.length > 0)) && (
        <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
          <div className="px-5 py-4 border-b-2 border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-950">
                  Tổng hợp theo từng khóa ôn luyện
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                  {byCourse.length} khóa
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {isDirector && campusTabSummaries.length > 0
                  ? 'Chọn cơ sở bên phải để lọc toàn trang hoặc bấm "Xem HV" ở từng khóa để mở danh sách học viên.'
                  : 'Bấm "Xem HV" ở từng khóa học để mở danh sách kết quả thi của học viên thuộc khóa đó.'}
              </p>
            </div>

            {isDirector && campusTabSummaries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectCampusFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    selectedCampusFilter === 'ALL'
                      ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                      : 'bg-slate-50/90 hover:bg-blue-50/70 border-slate-300/90 hover:border-blue-500 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold">
                    <span>Toàn bộ cơ sở</span>
                    {allScopeOverview?.avgOfficialScore != null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-black tabular-nums ${
                          selectedCampusFilter === 'ALL'
                            ? 'bg-white/20 text-white'
                            : 'bg-white border border-slate-200 text-blue-700'
                        }`}
                      >
                        {Math.round(Number(allScopeOverview.avgOfficialScore))}đ
                      </span>
                    )}
                  </div>
                  <div
                    className={`font-mono text-[10px] mt-0.5 tabular-nums ${
                      selectedCampusFilter === 'ALL' ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {allScopeOverview?.sampleSize ?? studentResults.length} HV ·{' '}
                    {allScopeOverview?.goalAchievementRate != null
                      ? `${Math.round(Number(allScopeOverview.goalAchievementRate))}% MT`
                      : 'Hệ thống'}
                  </div>
                </button>

                {campusTabSummaries.map((cs, idx) => {
                  const cid = String(cs.campusId || '');
                  const active = String(selectedCampusFilter) === cid;
                  const fullTitle = resolveCampusTitle(cs.campusId, cs.campusName);
                  const shortTitle = formatShortCampusLabel(fullTitle, idx);
                  const scoreLabel =
                    !cs.isSuppressedByPrivacy && cs.avgOfficialScore != null
                      ? `${Math.round(Number(cs.avgOfficialScore))}đ`
                      : `${cs.sampleSize} HV`;
                  const metaLine = !cs.isSuppressedByPrivacy
                    ? `${cs.sampleSize} HV · ${formatSignedScore(cs.avgScoreGain)}đ · ${Math.round(Number(cs.goalAchievementRate || 0))}% MT`
                    : `${cs.sampleSize} HV · Đang gom mẫu`;
                  return (
                    <button
                      key={cid || idx}
                      type="button"
                      onClick={() => handleSelectCampusFilter(cid)}
                      title={fullTitle}
                      className={`px-3 py-1.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                          : 'bg-slate-50/90 hover:bg-blue-50/70 border-slate-300/90 hover:border-blue-500 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-extrabold">
                        <span>{shortTitle}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-black tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-white border border-slate-200 text-blue-700'
                          }`}
                        >
                          {scoreLabel}
                        </span>
                      </div>
                      <div
                        className={`font-mono text-[10px] mt-0.5 tabular-nums ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {metaLine}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider font-extrabold text-slate-700">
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
              <tbody className="divide-y-2 divide-slate-200/75">
                {byCourse.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isDirector ? 7 : 6}
                      className="px-5 py-8 text-center text-xs font-semibold text-slate-500"
                    >
                      Chưa có dữ liệu khóa ôn luyện cho phạm vi đã chọn.
                    </td>
                  </tr>
                ) : (
                  byCourse.map((row, idx) => {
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
                            openCourseStudentView(row.courseId);
                          }
                        }}
                        className="transition-colors cursor-pointer hover:bg-blue-50/35"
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
                                openCourseStudentView(row.courseId);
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
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
        </>
      )}

      {/* ===================================================================== */}
      {/* FULL-WIDTH DRILL-DOWN STUDENT VIEW (Sub-page inside same tab)         */}
      {/* ===================================================================== */}
      {isStudentViewOpen && !loading && !errorMsg && (() => {
        const pageSize = OUTCOME_STUDENT_PAGE_SIZE;
        const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
        const safePage = Math.min(studentPage, totalPages);
        const startIdx = (safePage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, filteredStudents.length);
        const pagedStudents = filteredStudents.slice(startIdx, endIdx);
        const activeCourseInfo =
          courseFilter !== 'ALL'
            ? byCourse.find((c) => String(c.courseId) === String(courseFilter)) || null
            : null;
        const viewTitle = activeCourseInfo
          ? formatCourseDisplayName(activeCourseInfo.courseName) || 'Danh sách học viên'
          : 'Danh sách chi tiết kết quả thi học viên';
        const viewSubtitle = activeCourseInfo
          ? [
              activeCourseInfo.courseCode,
              isDirector && activeCourseInfo.campusId
                ? resolveCampusTitle(activeCourseInfo.campusId, activeCourseInfo.campusName)
                : ''
            ]
              .filter(Boolean)
              .join(' · ')
          : 'Chọn học viên để xem hồ sơ đối sánh điểm chi tiết, phản hồi khóa học và xác thực giấy báo điểm.';

        return (
          <div className="space-y-5">
            {/* Top Context Banner with Back Navigation + Course KPI Summary */}
            <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={closeStudentView}
                  className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-700 hover:border-blue-700 hover:text-white text-slate-800 text-xs font-extrabold shadow-[0_4px_10px_-4px_rgba(15,23,42,0.10)] transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại Tổng quan</span>
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-950 truncate">
                      {viewTitle}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums shrink-0">
                      {filteredStudents.length}/{studentResults.length} HV
                    </span>
                    {scoreBandFilter !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => {
                          setScoreBandFilter('ALL');
                          setStudentPage(1);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-700 text-white font-mono text-[11px] font-extrabold cursor-pointer shrink-0"
                      >
                        <span>Mức {SCORE_BANDS.find((b) => b.key === scoreBandFilter)?.label}</span>
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {viewSubtitle && (
                    <p className="text-xs font-medium text-slate-600 mt-0.5 truncate">
                      {viewSubtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeCourseInfo && !activeCourseInfo.isSuppressedByPrivacy && (
                  <>
                    <div className="px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 font-mono text-xs tabular-nums">
                      <span className="text-slate-500 font-bold">Điểm TB: </span>
                      <strong className="text-slate-950 font-black">
                        {activeCourseInfo.avgOfficialScore ?? '—'}
                      </strong>
                      <span className="text-slate-400 font-bold">/1200</span>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl border-2 border-[#B4DFCE] bg-[#E2F3EC] font-mono text-xs font-extrabold text-[#0E5138] tabular-nums">
                      Mức tăng TB: {formatSignedScore(activeCourseInfo.avgScoreGain)} đ
                    </div>
                    <div className="px-3 py-1.5 rounded-xl border-2 border-blue-200 bg-blue-50 font-mono text-xs font-extrabold text-blue-800 tabular-nums">
                      Đạt MT: {formatPct(activeCourseInfo.goalAchievementRate)} ({activeCourseInfo.goalMetCount}/{activeCourseInfo.goalSampleSize})
                    </div>
                  </>
                )}
                {activeCourseInfo?.isSuppressedByPrivacy && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Ẩn chỉ số TB khóa dưới {activeCourseInfo.minimumRequiredSample} HV</span>
                  </span>
                )}
                {(courseFilter !== 'ALL' || phaseFilter !== 'ALL' || statusFilter !== 'ALL' || scoreBandFilter !== 'ALL' || searchTerm) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCourseFilter('ALL');
                      setPhaseFilter('ALL');
                      setStatusFilter('ALL');
                      setScoreBandFilter('ALL');
                      setSearchTerm('');
                      setStudentPage(1);
                    }}
                    className="h-9 px-3.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Xem tất cả / Xóa lọc
                  </button>
                )}
              </div>
            </section>

            {/* Full-Width Student Table Card */}
            <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">

          {/* Filter Controls Row */}
          <div className="px-5 py-3 border-b-2 border-slate-200 bg-slate-50/75 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs">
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
              <div className="overflow-x-auto">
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
                      <tr className="h-[365px]">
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
                                      {resolveCampusTitle(item.campusId, item.campusName).replace(/\s*-\s*.*/, '')}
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

              <div className="px-6 py-3.5 border-t-2 border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
                  Hiển thị {filteredStudents.length === 0 ? 0 : startIdx + 1}–{endIdx} / {filteredStudents.length} học viên
                </span>
                {totalPages > 1 && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                      aria-label="Trang trước"
                      className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setStudentPage(pageNum)}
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
                      onClick={() => setStudentPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Trang sau"
                      className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
            </section>
          </div>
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
