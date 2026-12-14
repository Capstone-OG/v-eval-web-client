import { avatarInitials } from '../../../utils/accountPresentation.js';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Building2,
  Users,
  UserCheck,
  GraduationCap,
  Sparkles,
  Plus,
  CheckCircle2,
  Layers,
  Calendar,
  TrendingUp,
  Mail,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Zap
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { userService } from '../../../services/userService.js';
import { practiceService, FLOW5_DEFAULTS } from '../../../services/practiceService.js';
import { contentService } from '../../../services/contentService.js';
import { toast } from '../../../context/ToastContext.jsx';
import { ClassMicroGroupsModal } from '../../../components/modals/index.js';
import EarlyWarningsMentorPanel from './DirectorEarlyWarningsMentorPanel.jsx';
import DirectorPageOverviewHeader from './DirectorPageOverviewHeader.jsx';

const DOMAIN_ORDER = [
  { code: 'DOM_LANG', short: 'Ngôn ngữ', name: 'Sử dụng Ngôn ngữ', icon: BookOpen, color: 'blue' },
  { code: 'DOM_MATH', short: 'Toán & Logic', name: 'Toán & Tư duy Logic', icon: Zap, color: 'amber' },
  { code: 'DOM_NAT_SCI', short: 'KH Tự nhiên', name: 'Khoa học Tự nhiên', icon: Sparkles, color: 'indigo' },
  { code: 'DOM_SOC_SCI', short: 'KH Xã hội', name: 'Khoa học Xã hội', icon: Layers, color: 'emerald' }
];

const CAMPUS_BAR_COLORS = ['#1D4ED8', '#137A55', '#D49A2A', '#0284C7'];
const DASHBOARD_CACHE_TTL_MS = 60_000;

async function loadCampusHeatmapWithTeachers(campusId) {
  const [heatmap, classes, users] = await Promise.all([
    practiceService.getCampusComparativeHeatmap(campusId),
    practiceService.getClasses({ campusId }).catch(() => null),
    (async () => {
      const items = [];
      for (let page = 1; ; page += 1) {
        const result = await userService.getUsers({ role: 'TEACHER', campusId, page, pageSize: 50 });
        const batch = Array.isArray(result?.items) ? result.items : [];
        items.push(...batch);
        if (batch.length < 50 || (result.totalCount != null && items.length >= result.totalCount)) break;
      }
      return items;
    })().catch(() => [])
  ]);
  if (!heatmap) return heatmap;
  const classesById = new Map((classes || []).map((cls) => [String(cls.classId).toLowerCase(), cls]));
  const teachersById = new Map(users.map((user) => [String(user.userId || user.id).toLowerCase(), user.fullName || user.email]));
  return {
    ...heatmap,
    classComparisons: (heatmap.classComparisons || []).map((row) => {
      const cls = classesById.get(String(row.classId).toLowerCase());
      const teacherId = cls?.teacherId;
      return {
        ...row,
        teacherId: teacherId || null,
        teacherName: teacherId
          ? teachersById.get(String(teacherId).toLowerCase()) || cls.teacherName || 'Ch?a t?i ???c t?n gi?o vi?n'
          : cls ? 'Ch?a ph?n c?ng' : 'Ch?a x?c minh ph?n c?ng'
      };
    })
  };
}

const DIRECTOR_CLASS_PAGE_SIZE = 5;

const getDashboardCacheKey = (userId, isDirector) =>
  `veval_campus_dash_cache_v1_${isDirector ? 'dir' : 'adm'}_${userId || 'anon'}`;

const readDashboardCache = (key) => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeDashboardCache = (key, updater) => {
  if (typeof window === 'undefined') return null;
  try {
    const prev = readDashboardCache(key) || {};
    const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    window.sessionStorage.setItem(key, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
};

const isCacheFresh = (fetchedAt) =>
  typeof fetchedAt === 'number' && Date.now() - fetchedAt < DASHBOARD_CACHE_TTL_MS;

const formatShortCampusLabel = (name = '', code = '', idx = 0) => {
  const c = String(code || '').trim();
  if (c && c.length <= 12) return c;
  const n = String(name || '').trim();
  const csMatch = n.match(/Cơ sở\s*(\d+)/i);
  if (csMatch) return `Cơ sở ${csMatch[1]}`;
  return n ? (n.length > 16 ? `${n.slice(0, 15)}…` : n) : `Cơ sở ${idx + 1}`;
};

// Robust helper to normalize any mastery value (0-1 decimal OR 0-100 percentage) to 0-100% integer
export const normalizeMasteryPct = (val) => {
  const num = Number(val || 0);
  const pct = num > 1 ? num : num * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
};

export default function DirectorCampusManagerDashboardView({
  currentUser,
  mode = null,
  onOpenProvisioning,
  onOpenProvisionPage,
  onNavigateTab
}) {
  const handleOpenProvision = onOpenProvisioning || onOpenProvisionPage;
  const isDirectorMode =
    mode === 'director' ||
    (Array.isArray(currentUser?.roles) &&
      currentUser.roles.some((r) => String(r).toUpperCase().includes('DIRECTOR')) &&
      !currentUser.roles.some((r) => String(r).toUpperCase().includes('ADMIN'))) ||
    String(currentUser?.email || '').toLowerCase().startsWith('director');

  const cacheKey = getDashboardCacheKey(
    currentUser?.userId || currentUser?.id || currentUser?.email,
    isDirectorMode
  );
  const [initialCache] = useState(() => readDashboardCache(cacheKey));
  const initialCampus =
    initialCache?.selectedCampus ||
    (isDirectorMode ? 'ALL' : currentUser?.campusId || FLOW5_DEFAULTS.CAMPUS_ID);
  const initialMetaFresh = isCacheFresh(initialCache?.meta?.fetchedAt);
  const initialCurrFresh = isCacheFresh(initialCache?.curriculum?.fetchedAt);
  const initialHeatmapEntry = initialCache?.heatmapsByCampus?.[initialCampus];
  const initialHeatmapFresh =
    isCacheFresh(initialHeatmapEntry?.fetchedAt) && Boolean(initialHeatmapEntry?.campusHeatmap);

  const [campusesList, setCampusesList] = useState(() =>
    initialMetaFresh ? initialCache?.meta?.campusesList || [] : []
  );
  const [selectedCampus, setSelectedCampus] = useState(initialCampus);
  const [allCampusSummaries, setAllCampusSummaries] = useState(
    () =>
      initialHeatmapEntry?.allCampusSummaries ||
      initialCache?.heatmapsByCampus?.ALL?.allCampusSummaries ||
      []
  );
  const [curriculumStats, setCurriculumStats] = useState(() =>
    initialCurrFresh
      ? initialCache?.curriculum?.stats || { skillsCount: 0, examsCount: 0 }
      : { skillsCount: 0, examsCount: 0 }
  );
  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);
  const [selectedClassForGroups, setSelectedClassForGroups] = useState(null);
  const [clusteringLoading, setClusteringLoading] = useState(false);
  const [staffRole, setStaffRole] = useState('TEACHER');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffSubject, setStaffSubject] = useState('Tư duy Logic & Toán học');
  const [createdNotice, setCreatedNotice] = useState('');

  // Core Flow 5 API 5: Campus Comparative Heatmap state
  const [campusHeatmap, setCampusHeatmap] = useState(() =>
    initialHeatmapFresh ? initialHeatmapEntry.campusHeatmap : null
  );
  const [heatmapLoading, setHeatmapLoading] = useState(() => !initialHeatmapFresh);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() =>
    initialHeatmapFresh ? initialHeatmapEntry.fetchedAt : null
  );
  const [classPage, setClassPage] = useState(1);
  const classTableAnchorRef = useRef(null);

  const preserveScrollOnClassPage = useCallback((updateFn) => {
    const el = classTableAnchorRef.current;
    let scroller = el?.parentElement || null;
    while (scroller && scroller !== document.body) {
      const { overflowY } = window.getComputedStyle(scroller);
      if (overflowY === 'auto' || overflowY === 'scroll') break;
      scroller = scroller.parentElement;
    }
    const prevTop = scroller && scroller !== document.body ? scroller.scrollTop : window.scrollY;
    updateFn();
    requestAnimationFrame(() => {
      if (scroller && scroller !== document.body) {
        scroller.scrollTop = prevTop;
      } else {
        window.scrollTo({ top: prevTop, behavior: 'instant' });
      }
    });
  }, []);

  // Real teachers from Backend User Service
  const [teachers, setTeachers] = useState(() =>
    initialMetaFresh ? initialCache?.meta?.teachers || [] : []
  );

  const handleSelectCampus = useCallback(
    (nextCampus) => {
      setSelectedCampus(nextCampus);
      setClassPage(1);
      const cached = readDashboardCache(cacheKey);
      const entry = cached?.heatmapsByCampus?.[nextCampus];
      if (isCacheFresh(entry?.fetchedAt) && entry?.campusHeatmap) {
        setCampusHeatmap(entry.campusHeatmap);
        setLastUpdatedAt(entry.fetchedAt);
        setHeatmapLoading(false);
      }
      writeDashboardCache(cacheKey, { selectedCampus: nextCampus });
    },
    [cacheKey]
  );

  const loadCampusesAndTeachers = useCallback(
    async ({ force = false } = {}) => {
      try {
        const cachedMeta = readDashboardCache(cacheKey)?.meta;
        if (!force && isCacheFresh(cachedMeta?.fetchedAt) && (cachedMeta.campusesList || []).length > 0) {
          setCampusesList(cachedMeta.campusesList);
          setTeachers(cachedMeta.teachers || []);
          return;
        }

        const [campusesData, usersRes] = await Promise.all([
          userService.getCampuses().catch(() => []),
          userService.getUsers({ role: 'TEACHER', page: 1, pageSize: 50 }).catch(() => ({ items: [] }))
        ]);

        let mappedCampuses = [];
        if (Array.isArray(campusesData) && campusesData.length > 0) {
          mappedCampuses = campusesData.map((c) => ({
            id: c.campusId || c.id,
            name: c.name,
            code: c.code
          }));
          setCampusesList(mappedCampuses);
          setSelectedCampus((prev) => {
            if (isDirectorMode && prev === 'ALL') return 'ALL';
            return mappedCampuses.some((mc) => mc.id === prev) ? prev : mappedCampuses[0].id;
          });
        }

        const rawTeachers = Array.isArray(usersRes?.items) ? usersRes.items : [];
        const mappedTeachers = rawTeachers.map((u) => ({
          id: u.userId || u.id,
          name: u.fullName || u.email,
          email: u.email,
          phone: u.phone || '',
          subject: u.specialty || 'Giảng viên ĐGNL',
          activeClasses: 1,
          status: u.isActive !== false ? 'Active' : 'Locked'
        }));
        setTeachers(mappedTeachers);

        writeDashboardCache(cacheKey, {
          meta: {
            fetchedAt: Date.now(),
            campusesList: mappedCampuses,
            teachers: mappedTeachers
          }
        });
      } catch (err) {
        console.warn('[CampusManagerDashboardView] Error loading campuses/teachers:', err?.message);
      }
    },
    [cacheKey, isDirectorMode]
  );

  useEffect(() => {
    void loadCampusesAndTeachers();
  }, [loadCampusesAndTeachers]);

  const loadCurriculumStats = useCallback(
    async ({ force = false } = {}) => {
      if (!isDirectorMode) return;
      const cachedCurr = readDashboardCache(cacheKey)?.curriculum;
      if (!force && isCacheFresh(cachedCurr?.fetchedAt) && cachedCurr?.stats) {
        setCurriculumStats(cachedCurr.stats);
        return;
      }

      const [skillsRes, examsRes] = await Promise.all([
        contentService.getSkillsTree().catch(() => []),
        contentService.getMockExams().catch(() => [])
      ]);
      const skillsArr = Array.isArray(skillsRes)
        ? skillsRes
        : skillsRes?.domains || skillsRes?.items || skillsRes?.data || [];
      let leafSkillsCount = 0;
      skillsArr.forEach((dom) => {
        if (Array.isArray(dom?.chapters) && dom.chapters.length > 0) {
          dom.chapters.forEach((ch) => {
            (ch.lessons || []).forEach((les) => {
              leafSkillsCount += (les.patterns || []).length;
            });
          });
        }
      });
      const examsArr = Array.isArray(examsRes)
        ? examsRes
        : examsRes?.items || examsRes?.data || [];
      const nextStats = {
        skillsCount: leafSkillsCount || skillsArr.length,
        examsCount: examsArr.length
      };
      setCurriculumStats(nextStats);
      writeDashboardCache(cacheKey, {
        curriculum: {
          fetchedAt: Date.now(),
          stats: nextStats
        }
      });
    },
    [cacheKey, isDirectorMode]
  );

  useEffect(() => {
    void loadCurriculumStats();
  }, [loadCurriculumStats]);

  const loadCampusHeatmap = useCallback(
    async ({ force = false, silent = false } = {}) => {
      const fullCache = readDashboardCache(cacheKey);
      const cachedEntry = fullCache?.heatmapsByCampus?.[selectedCampus];
      if (!force && isCacheFresh(cachedEntry?.fetchedAt) && cachedEntry?.campusHeatmap) {
        setCampusHeatmap(cachedEntry.campusHeatmap);
        const summariesFallback =
          cachedEntry.allCampusSummaries ||
          fullCache?.heatmapsByCampus?.ALL?.allCampusSummaries;
        if (Array.isArray(summariesFallback) && summariesFallback.length > 0) {
          setAllCampusSummaries(summariesFallback);
        }
        setLastUpdatedAt(cachedEntry.fetchedAt);
        setHeatmapLoading(false);
        return;
      }

      if (!silent) {
        setHeatmapLoading(true);
      }
      try {
        if (selectedCampus === 'ALL') {
          if (campusesList.length === 0) {
            return;
          }
          const results = await Promise.all(
            campusesList.map(async (c) => {
              const data = await loadCampusHeatmapWithTeachers(c.id).catch(() => null);
              return { campus: c, data };
            })
          );

          const combinedClasses = [];
          const summaries = [];
          const domainBuckets = new Map(DOMAIN_ORDER.map((d) => [d.code, []]));
          const perCampusEntries = {};
          const now = Date.now();

          results.forEach(({ campus, data }) => {
            const classes = Array.isArray(data?.classComparisons) ? data.classComparisons : [];
            const totalStudentsInCampus = classes.reduce((acc, cls) => acc + Number(cls.totalStudents ?? 0), 0);
            const highRiskCount = classes.filter((cls) => cls.overallRiskLevel === 'HIGH_RISK').length;

            const domAvgMap = new Map();
            (data?.domainAverages || []).forEach((da) => {
              const pct = normalizeMasteryPct(da.averageMastery);
              domAvgMap.set(da.domainCode, pct);
              if (classes.length > 0 && domainBuckets.has(da.domainCode)) {
                domainBuckets.get(da.domainCode).push(Number(da.averageMastery || 0));
              }
            });

            const domValues = Array.from(domAvgMap.values());
            const campusAvgPct =
              domValues.length > 0 ? Math.round(domValues.reduce((a, b) => a + b, 0) / domValues.length) : 0;

            summaries.push({
              campusId: campus.id,
              campusName: campus.name,
              campusCode: campus.code,
              classCount: classes.length,
              totalStudents: totalStudentsInCampus,
              highRiskCount,
              overallMasteryPct: campusAvgPct,
              domainPcts: Object.fromEntries(domAvgMap)
            });

            const campusEnrichedClasses = classes.map((cls) => ({
              ...cls,
              _campusId: campus.id,
              _campusName: campus.name
            }));

            perCampusEntries[campus.id] = {
              fetchedAt: now,
              campusHeatmap: {
                ...(data || {}),
                domainAverages: data?.domainAverages || [],
                classComparisons: campusEnrichedClasses,
                _source: 'backend'
              }
            };

            campusEnrichedClasses.forEach((cls) => {
              combinedClasses.push(cls);
            });
          });

          const aggregatedDomainAverages = DOMAIN_ORDER.map((d) => {
            const arr = domainBuckets.get(d.code) || [];
            const avg = arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
            return {
              domainCode: d.code,
              domainName: d.name,
              averageMastery: avg
            };
          });

          const nextHeatmap = {
            domainAverages: aggregatedDomainAverages,
            classComparisons: combinedClasses,
            _source: 'backend',
            _isAllCampuses: true
          };
          setAllCampusSummaries(summaries);
          setCampusHeatmap(nextHeatmap);
          setLastUpdatedAt(now);
          writeDashboardCache(cacheKey, (prev) => ({
            ...prev,
            selectedCampus,
            heatmapsByCampus: {
              ...(prev.heatmapsByCampus || {}),
              ...perCampusEntries,
              ALL: {
                fetchedAt: now,
                campusHeatmap: nextHeatmap,
                allCampusSummaries: summaries
              }
            }
          }));
        } else {
          const resolvedGuid = selectedCampus || currentUser?.campusId || FLOW5_DEFAULTS.CAMPUS_ID;
          const data = await loadCampusHeatmapWithTeachers(resolvedGuid);
          const currentCampus = campusesList.find((c) => c.id === resolvedGuid);
          const enrichedClasses = (data?.classComparisons || []).map((cls) => ({
            ...cls,
            _campusId: resolvedGuid,
            _campusName: currentCampus?.name || ''
          }));
          const nextHeatmap = data ? { ...data, classComparisons: enrichedClasses } : null;
          const now = Date.now();
          setCampusHeatmap(nextHeatmap);
          setLastUpdatedAt(now);
          if (nextHeatmap) {
            writeDashboardCache(cacheKey, (prev) => ({
              ...prev,
              selectedCampus,
              heatmapsByCampus: {
                ...(prev.heatmapsByCampus || {}),
                [selectedCampus]: {
                  fetchedAt: now,
                  campusHeatmap: nextHeatmap
                }
              }
            }));
          }
        }
      } finally {
        setHeatmapLoading(false);
      }
    },
    [cacheKey, selectedCampus, currentUser?.campusId, campusesList]
  );

  useEffect(() => {
    void loadCampusHeatmap();
  }, [loadCampusHeatmap]);

  // Auto-refresh every 1 minute (60s) when tab stays active
  useEffect(() => {
    if (!lastUpdatedAt) return;
    const remaining = Math.max(1000, DASHBOARD_CACHE_TTL_MS - (Date.now() - lastUpdatedAt));
    const timer = setTimeout(() => {
      void loadCampusesAndTeachers({ force: true });
      if (isDirectorMode) void loadCurriculumStats({ force: true });
      void loadCampusHeatmap({ force: true, silent: true });
    }, remaining);
    return () => clearTimeout(timer);
  }, [lastUpdatedAt, isDirectorMode, loadCampusesAndTeachers, loadCurriculumStats, loadCampusHeatmap]);

  const handleForceRefresh = useCallback(() => {
    void loadCampusesAndTeachers({ force: true });
    if (isDirectorMode) void loadCurriculumStats({ force: true });
    void loadCampusHeatmap({ force: true, silent: false });
  }, [isDirectorMode, loadCampusesAndTeachers, loadCurriculumStats, loadCampusHeatmap]);

  // Derive real classes list directly from Backend campusHeatmap.classComparisons
  const classesList = (campusHeatmap?.classComparisons || []).map((cls, idx) => {
    const rawSum = (cls.domainMasteries || []).reduce((acc, m) => acc + Number(m.averagePlt || 0), 0);
    const count = Math.max(1, (cls.domainMasteries || []).length);
    const avgMastery = rawSum / count;
    const progressPct = normalizeMasteryPct(avgMastery);
    return {
      id: cls.classId,
      classId: cls.classId,
      name: cls.className || `Lớp ĐGNL #${idx + 1}`,
      tier: cls.overallRiskLevel === 'SAFE' ? 'BREAKTHROUGH' : 'ACCELERATION',
      cluster:
        cls.overallRiskLevel === 'HIGH_RISK'
          ? 'Cần tăng cường phụ đạo vi mô (High Risk)'
          : cls.overallRiskLevel === 'MEDIUM_RISK'
            ? 'Nhóm học tập ổn định (Medium Risk)'
            : 'Nhóm làm chủ tốt (Safe)',
      studentCount: Number(cls.totalStudents ?? 0),
      maxCapacity: 20,
      assignedTeacher: cls.teacherName || 'Chưa phân công',
      progress: progressPct,
      status: 'active',
      schedule: 'Lịch học theo cơ sở',
      rawComparison: cls
    };
  });

  const totalCampusStudents = classesList.reduce((acc, c) => acc + c.studentCount, 0);

  // Correct calculation for overall campus mastery percentage (clamped 0-100%, zero hardcode)
  const overallCampusMasteryPct =
    (campusHeatmap?.domainAverages || []).length > 0
      ? Math.round(
          campusHeatmap.domainAverages.reduce(
            (acc, d) => acc + normalizeMasteryPct(d.averageMastery),
            0
          ) / campusHeatmap.domainAverages.length
        )
      : 0;

  const handleAutoClusterThematic = async () => {
    try {
      setClusteringLoading(true);
      await practiceService.autoClusterClasses(selectedCampus, 6);
      await loadCampusHeatmap({ force: true });
      setCreatedNotice(
        'Đã chạy thuật toán Elbow Method + K-Means trên Backend: Tự động gom cụm và đồng bộ các Lớp Chuyên Đề theo 4 miền năng lực!'
      );
      setTimeout(() => setCreatedNotice(''), 6000);
    } catch (err) {
      toast.error('Không thể chạy gom cụm lớp học: ' + (err?.message || 'Lỗi kết nối Backend'));
    } finally {
      setClusteringLoading(false);
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (!staffName || !staffEmail) {
      toast.error('Vui lòng điền đầy đủ họ tên và email');
      return;
    }

    try {
      const result = await userService.createUser({
        fullName: staffName,
        email: staffEmail,
        phone: staffPhone,
        role: staffRole,
        campusId: selectedCampus,
        specialty: staffSubject
      });

      const newTeacher = {
        id: result?.userId || `staff-${Date.now()}`,
        name: staffName,
        email: staffEmail,
        phone: staffPhone,
        subject: staffSubject,
        activeClasses: 0,
        status: 'Active'
      };

      setTeachers((prev) => [newTeacher, ...prev]);
      setCreatedNotice(
        `Đã tạo tài khoản ${staffRole === 'TEACHER' ? 'Giảng viên' : 'Quản lý'} "${staffName}" (${staffEmail}) thành công trên PostgreSQL IAM!`
      );

      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
      setShowCreateStaffModal(false);

      setTimeout(() => setCreatedNotice(''), 6000);
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Lỗi cấp tài khoản';
      toast.error('Không thể cấp tài khoản: ' + msg);
    }
  };

  const currentCampusObj =
    selectedCampus === 'ALL'
      ? { name: `Tất cả các cơ sở (${campusesList.length} cơ sở toàn hệ thống)` }
      : campusesList.find((c) => c.id === selectedCampus) || {
          name: 'Cơ sở đang chọn'
        };

  const crossCampusDomainChartData = useMemo(() => {
    if (!allCampusSummaries.length) return [];
    return DOMAIN_ORDER.map((dom) => {
      const entry = { domain: dom.short, fullDomain: dom.name };
      allCampusSummaries.forEach((cs, idx) => {
        const key = `c${idx}`;
        const pct = cs.domainPcts?.[dom.code];
        entry[key] = cs.classCount > 0 && typeof pct === 'number' ? pct : 0;
      });
      return entry;
    });
  }, [allCampusSummaries]);

  const classRiskCounts = useMemo(() => {
    const list = Array.isArray(campusHeatmap?.classComparisons) ? campusHeatmap.classComparisons : [];
    let high = 0;
    list.forEach((cls) => {
      if (cls.overallRiskLevel === 'HIGH_RISK') high += 1;
    });
    return { high };
  }, [campusHeatmap]);

  const systemTabSummary = useMemo(() => {
    const totalClasses = allCampusSummaries.reduce((acc, cs) => acc + Number(cs.classCount || 0), 0);
    const totalStudents = allCampusSummaries.reduce((acc, cs) => acc + Number(cs.totalStudents || 0), 0);
    const active = allCampusSummaries.filter((cs) => cs.classCount > 0);
    const avgPct =
      active.length > 0
        ? Math.round(active.reduce((acc, cs) => acc + Number(cs.overallMasteryPct || 0), 0) / active.length)
        : overallCampusMasteryPct;
    return {
      classCount: totalClasses || classesList.length,
      totalStudents: totalStudents || totalCampusStudents,
      avgPct
    };
  }, [allCampusSummaries, classesList.length, totalCampusStudents, overallCampusMasteryPct]);

  const domainAvgMap = useMemo(() => {
    const map = new Map();
    (campusHeatmap?.domainAverages || []).forEach((d) => {
      map.set(d.domainCode, normalizeMasteryPct(d.averageMastery));
    });
    return map;
  }, [campusHeatmap]);

  const allClassRows = useMemo(
    () => (Array.isArray(campusHeatmap?.classComparisons) ? campusHeatmap.classComparisons : []),
    [campusHeatmap]
  );
  const totalClassPages = Math.max(1, Math.ceil(allClassRows.length / DIRECTOR_CLASS_PAGE_SIZE));
  const safeClassPage = Math.min(classPage, totalClassPages);
  const classStartIdx = (safeClassPage - 1) * DIRECTOR_CLASS_PAGE_SIZE;
  const paginatedClassRows = allClassRows.slice(
    classStartIdx,
    classStartIdx + DIRECTOR_CLASS_PAGE_SIZE
  );
  const classDisplayStart = allClassRows.length === 0 ? 0 : classStartIdx + 1;
  const classDisplayEnd = Math.min(classStartIdx + DIRECTOR_CLASS_PAGE_SIZE, allClassRows.length);

  const masteryTierMeta =
    overallCampusMasteryPct === 0
      ? { label: 'Chưa có dữ liệu', textCls: 'text-slate-600', pillCls: 'bg-slate-100 border-slate-300 text-slate-700', dotCls: 'bg-slate-400' }
      : overallCampusMasteryPct < 50
        ? { label: 'Cần hỗ trợ gấp', textCls: 'text-[#8C1922]', pillCls: 'bg-[#FCE3E1] border-[#EEACA8] text-[#8C1922]', dotCls: 'bg-[#C83E3B]' }
        : overallCampusMasteryPct < 75
          ? { label: 'Cần củng cố', textCls: 'text-[#73420A]', pillCls: 'bg-[#FBF3DA] border-[#EAD494] text-[#73420A]', dotCls: 'bg-[#D49A2A]' }
          : { label: 'Đạt chuẩn làm chủ', textCls: 'text-[#0E5138]', pillCls: 'bg-[#E2F3EC] border-[#B4DFCE] text-[#0E5138]', dotCls: 'bg-[#137A55]' };

  return (
    <div className="space-y-6 animate-fade w-full pb-12 font-sans [overflow-anchor:none]">
      {/* 1. Unified 2-Zone Architectural Masthead for Director (Matches Academic Manager 2px + Deep Shadow System) */}
      {isDirectorMode ? (
        <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
          <div className="flex flex-col xl:flex-row">
            {/* Left Zone: Open 4-KPI Editorial Strip + Scope Filter & Primary Actions (Zero duplicate page header) */}
            <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-slate-200/85">
                  <div className="pb-3 sm:pb-0 sm:pr-4">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                      <span>Học viên</span>
                    </div>
                    <div className="mt-1.5 font-mono text-[30px] sm:text-[32px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                      {totalCampusStudents}
                    </div>
                    <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                      {classesList.length} lớp · {campusesList.length} cơ sở
                    </div>
                  </div>

                  <div className="pb-3 sm:pb-0 sm:px-4">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-blue-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                      <span>Khung DAG</span>
                    </div>
                    <div className="mt-1.5 font-mono text-[30px] sm:text-[32px] font-black tracking-tight text-blue-700 tabular-nums leading-none">
                      {curriculumStats.skillsCount}
                    </div>
                    <div className="mt-2 text-[11px] font-bold text-slate-500">
                      4 miền V-ACT
                    </div>
                  </div>

                  <div className="pt-3 sm:pt-0 sm:px-4">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                      <span>Đề khảo thí</span>
                    </div>
                    <div className="mt-1.5 font-mono text-[30px] sm:text-[32px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                      {curriculumStats.examsCount}
                    </div>
                    <div className="mt-2 text-[11px] font-bold text-slate-500">
                      IRT 2PL · Bloom
                    </div>
                  </div>

                  <div className="pt-3 sm:pt-0 sm:pl-4">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${masteryTierMeta.dotCls}`} />
                      <span>Làm chủ TB</span>
                    </div>
                    <div className={`mt-1.5 font-mono text-[30px] sm:text-[32px] font-black tracking-tight tabular-nums leading-none ${masteryTierMeta.textCls}`}>
                      {overallCampusMasteryPct > 0 ? `${overallCampusMasteryPct}%` : '—'}
                    </div>
                    <div className="mt-2 text-[11px] font-bold text-slate-500 truncate">
                      {masteryTierMeta.label}
                    </div>
                  </div>
                </div>

                <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                  Giám sát chất lượng đào tạo liên cơ sở, đồ thị khung chương trình V-ACT 2026 và kiểm duyệt học thuật (trần ≤ 20 HS/lớp).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  id="director-campus-select"
                  value={selectedCampus}
                  onChange={(e) => handleSelectCampus(e.target.value)}
                  aria-label="Phạm vi cơ sở giám sát"
                  className="h-10 px-3.5 rounded-xl border-2 border-slate-300/95 hover:border-blue-600 bg-white text-xs font-extrabold text-slate-900 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] focus:outline-none focus:border-blue-600 cursor-pointer max-w-[270px]"
                >
                  <option value="ALL">
                    Tất cả các cơ sở ({campusesList.length} cơ sở)
                  </option>
                  {campusesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleForceRefresh}
                  disabled={heatmapLoading}
                  title="Tự động cập nhật lại sau mỗi 1 phút hoặc bấm để làm mới ngay"
                  className="h-10 px-3.5 rounded-xl border-2 border-slate-300/95 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs inline-flex items-center gap-1.5 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-blue-700 ${heatmapLoading ? 'animate-spin' : ''}`} />
                  <span>{heatmapLoading ? 'Đang tải...' : 'Làm mới'}</span>
                </button>




              </div>
            </div>

            {/* Right Zone: Cross-Campus 4-Domain Grouped Bar Chart (ALL) OR Single-Campus 4-Domain Progress */}
            <div className="xl:w-[520px] shrink-0 bg-white px-6 py-5 lg:px-7 flex flex-col justify-between gap-3">
              {selectedCampus === 'ALL' && crossCampusDomainChartData.length > 0 && allCampusSummaries.length > 0 ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Đối sánh độ làm chủ 4 Miền liên cơ sở
                      </div>
                      <div className="text-xs font-bold text-slate-600 mt-0.5 tabular-nums">
                        Chuẩn mục tiêu <strong className="font-mono text-[#0E5138]">≥ 75%</strong> · {classRiskCounts.high} lớp cần hỗ trợ
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2 text-[10.5px] font-extrabold text-slate-700 shrink-0">
                      {allCampusSummaries.map((cs, idx) => (
                        <button
                          key={cs.campusId}
                          type="button"
                          onClick={() => handleSelectCampus(cs.campusId)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-200 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/70 transition-colors cursor-pointer"
                          title={`Lọc xem riêng ${cs.campusName}`}
                        >
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: CAMPUS_BAR_COLORS[idx % CAMPUS_BAR_COLORS.length] }}
                          />
                          <span>{formatShortCampusLabel(cs.campusName, cs.campusCode, idx)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w-full h-[168px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={crossCampusDomainChartData}
                        margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
                        barGap={4}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis
                          dataKey="domain"
                          tick={{ fill: '#334155', fontSize: 10.5, fontWeight: 700 }}
                          axisLine={{ stroke: '#CBD5E1' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          ticks={[0, 50, 75, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fill: '#64748B', fontSize: 10, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <ReferenceLine y={75} stroke="#137A55" strokeDasharray="4 4" strokeWidth={1.2} />
                        <Tooltip
                          cursor={{ fill: 'rgba(29, 78, 216, 0.05)' }}
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const d = payload[0]?.payload;
                            return (
                              <div className="rounded-xl border-2 border-slate-300 bg-white px-3 py-2 shadow-[0_12px_26px_-8px_rgba(15,23,42,0.22)] text-xs space-y-1">
                                <div className="font-extrabold text-slate-950">{d?.fullDomain}</div>
                                <div className="space-y-0.5 font-mono tabular-nums">
                                  {allCampusSummaries.map((cs, idx) => (
                                    <div key={cs.campusId} className="flex items-center justify-between gap-4">
                                      <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-slate-600">
                                        <span
                                          className="w-2 h-2 rounded-xs shrink-0"
                                          style={{ backgroundColor: CAMPUS_BAR_COLORS[idx % CAMPUS_BAR_COLORS.length] }}
                                        />
                                        <span>{formatShortCampusLabel(cs.campusName, cs.campusCode, idx)}</span>
                                      </span>
                                      <strong className="text-slate-950">{d?.[`c${idx}`] ?? 0}%</strong>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          }}
                        />
                        {allCampusSummaries.map((cs, idx) => (
                          <Bar
                            key={cs.campusId}
                            dataKey={`c${idx}`}
                            name={formatShortCampusLabel(cs.campusName, cs.campusCode, idx)}
                            fill={CAMPUS_BAR_COLORS[idx % CAMPUS_BAR_COLORS.length]}
                            radius={[6, 6, 0, 0]}
                            maxBarSize={26}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Độ làm chủ 4 Miền · {currentCampusObj.name}
                      </div>
                      <div className="text-xs font-bold text-slate-600 mt-0.5 tabular-nums">
                        {classesList.length} lớp · {classRiskCounts.high} lớp nguy cơ cao
                      </div>
                    </div>
                    {selectedCampus !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => handleSelectCampus('ALL')}
                        className="px-2.5 py-1 rounded-xl border-2 border-blue-200 bg-blue-50 hover:bg-blue-700 hover:border-blue-700 text-blue-800 hover:text-white text-[11px] font-extrabold transition-all cursor-pointer shrink-0"
                      >
                        ← Tất cả cơ sở
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {(campusHeatmap?.domainAverages || []).map((dom) => {
                      const pct = normalizeMasteryPct(dom.averageMastery);
                      const barCls =
                        pct < 50 ? 'bg-[#C83E3B]' : pct < 75 ? 'bg-[#D49A2A]' : 'bg-[#137A55]';
                      const numCls =
                        pct < 50 ? 'text-[#8C1922]' : pct < 75 ? 'text-[#73420A]' : 'text-[#0E5138]';
                      return (
                        <div key={dom.domainCode} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800 truncate">{dom.domainName}</span>
                            <span className={`font-mono font-black tabular-nums ${numCls}`}>{pct}%</span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${barCls}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

        </section>
      ) : (
        <DirectorPageOverviewHeader
          icon={Building2}
          accent="blue"
          title={`Điều phối cơ sở — ${currentUser?.fullName || 'Quản Trị Hệ Thống'}`}
          subtitle="Đối sánh hiệu năng 4 miền giữa các lớp trong cơ sở, theo dõi sĩ số và điều phối giảng viên."
          statusTag={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              {campusesList.length} cơ sở
            </span>
          }
          metrics={[
            {
              label: 'Làm chủ TB',
              value: `${overallCampusMasteryPct}%`,
              tone: overallCampusMasteryPct >= 65 ? 'emerald' : 'amber'
            },
            {
              label: 'Lớp hoạt động',
              value: `${classesList.length} lớp`,
              tone: 'blue'
            },
            {
              label: 'Tổng học viên',
              value: `${totalCampusStudents} em`,
              tone: 'neutral'
            }
          ]}
          actions={
            <>
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(true)}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Cấp tài khoản Cán bộ / GV</span>
              </button>
              <button
                type="button"
                onClick={handleAutoClusterThematic}
                disabled={clusteringLoading}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 text-blue-600 ${clusteringLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{clusteringLoading ? 'Đang phân cụm K-Means...' : 'Tự động gom cụm AI'}</span>
              </button>
            </>
          }
          aside={
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Cơ sở điều phối</span>
                <span className="text-slate-600 font-medium">Chuẩn V-ACT 2026</span>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="director-campus-select" className="sr-only">
                  Cơ sở đang điều phối
                </label>
                <select
                  id="director-campus-select"
                  value={selectedCampus}
                  onChange={(e) => setSelectedCampus(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl bg-white border border-slate-300 px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                >
                  {campusesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Quy chuẩn sĩ số</span>
                <strong className="text-slate-900 font-semibold tabular-nums">Trần ≤ 20 HS / lớp</strong>
              </div>
            </>
          }
        />
      )}

      {/* Success Notification Alert */}
      {createdNotice && (
        <div className="p-4 bg-[#E2F3EC] border-2 border-[#B4DFCE] rounded-2xl text-[#0E5138] text-xs font-bold flex items-center gap-3 shadow-xs animate-fade">
          <CheckCircle2 className="w-5 h-5 text-[#137A55] shrink-0" />
          <div className="flex-1">{createdNotice}</div>
        </div>
      )}

      {/* 2. Non-Director MetricsGrid (Keep intact for Admin fallback) */}
      {!isDirectorMode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 my-6">
        {/* CARD 1: Total Campus Students */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-blue-300 transition-all group">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                Học viên hoạt động
              </span>
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 flex items-center gap-1">
                <GraduationCap className="w-3 h-3 text-blue-600" />
                Đồng bộ thực tế
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{totalCampusStudents}</span>
              <span className="text-sm font-semibold text-slate-400">học viên</span>
            </div>

            <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
              <span>Sĩ số trung bình:</span>
              <strong className="text-blue-700 font-bold">
                ~{Math.round(totalCampusStudents / Math.max(1, classesList.length))} em / lớp
              </strong>
            </div>
          </div>

          <div className="w-full flex items-center justify-between text-xs font-bold text-blue-600 group-hover:text-blue-700 pt-2 border-t border-slate-100">
            <span>Chi tiết danh sách học viên</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </div>
        </div>

        {/* CARD 2: Direct Teachers */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-indigo-300 transition-all group">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                Giảng viên cơ sở
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200 flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-indigo-600" />
                PostgreSQL IAM
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{teachers.length}</span>
              <span className="text-sm font-semibold text-slate-400">giảng viên</span>
            </div>

            <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
              <span>Trạng thái tài khoản:</span>
              <strong className="text-indigo-700 font-bold">
                {teachers.filter((t) => t.status === 'Active').length} đang hoạt động
              </strong>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenProvision}
            className="w-full flex items-center justify-between text-xs font-bold text-indigo-600 group-hover:text-indigo-700 pt-2 border-t border-slate-100 cursor-pointer"
          >
            <span>Quản lý phân quyền IAM</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {/* CARD 3: Monitored Classes */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-purple-300 transition-all group">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                Quy mô lớp học
              </span>
              <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200 flex items-center gap-1">
                <Layers className="w-3 h-3 text-purple-600" />
                Sĩ số ≤ 20
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{classesList.length}</span>
              <span className="text-sm font-semibold text-slate-400">lớp offline</span>
            </div>

            <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
              <span>Cơ chế chia bàn:</span>
              <strong className="text-purple-700 font-bold">Vi mô 3 - 5 bạn / bàn</strong>
            </div>
          </div>

          <div className="w-full flex items-center justify-between text-xs font-bold text-purple-600 group-hover:text-purple-700 pt-2 border-t border-slate-100">
            <span>Sơ đồ lớp & nhóm bàn</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </div>
        </div>

        {/* CARD 4: Normalized 4-Domain Mastery Percentage (FIXED: No 6688%!) */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-emerald-300 transition-all group">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                Năng lực toàn cơ sở
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-600" />
                Chuẩn BKT
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{overallCampusMasteryPct}%</span>
              <span className="text-sm font-semibold text-slate-400">BKT chuẩn hóa</span>
            </div>

            <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
              <span>Đánh giá chung:</span>
              <strong className={overallCampusMasteryPct >= 65 ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                {overallCampusMasteryPct >= 65 ? 'Đạt chuẩn làm chủ' : 'Cần tăng cường phụ đạo'}
              </strong>
            </div>
          </div>

          <div className="w-full flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700 pt-2 border-t border-slate-100">
            <span>Xem ma trận nhiệt 4 miền</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </div>
        </div>
      </div>
      )}

      {/* 3. UNIFIED CAMPUS SCOPE + CLASS QUALITY MATRIX (Single cohesive view: Scope tabs = filter of All, Pinned summary row aligned to 4 domain columns) */}
      <div
        ref={classTableAnchorRef}
        className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-slate-200/90 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.14),0_8px_20px_-6px_rgba(15,23,42,0.07)] space-y-5"
      >
        {isDirectorMode ? (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  Chất Lượng Đào Tạo Theo Cơ Sở &amp; Lớp Học
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono text-[11px] font-extrabold text-slate-700 tabular-nums">
                  {allClassRows.length} lớp
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Chọn phạm vi bên phải để lọc nhanh bảng tổng hợp 4 miền và danh sách lớp trực thuộc.
              </p>
            </div>

            {allCampusSummaries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectCampus('ALL')}
                  className={`px-3.5 py-2 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    selectedCampus === 'ALL'
                      ? 'bg-blue-700 border-blue-700 text-white shadow-[0_8px_18px_-5px_rgba(29,78,216,0.45)]'
                      : 'bg-slate-50/90 hover:bg-blue-50/70 border-slate-200 hover:border-blue-400 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span>Tất cả cơ sở</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10.5px] font-black tabular-nums ${
                        selectedCampus === 'ALL'
                          ? 'bg-white/20 text-white'
                          : 'bg-white border border-slate-200 text-blue-700'
                      }`}
                    >
                      {systemTabSummary.avgPct}%
                    </span>
                  </div>
                  <div
                    className={`font-mono text-[10.5px] mt-0.5 tabular-nums ${
                      selectedCampus === 'ALL' ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {systemTabSummary.classCount} lớp · {systemTabSummary.totalStudents} HV
                  </div>
                </button>

                {allCampusSummaries.map((cs, idx) => {
                  const active = selectedCampus === cs.campusId;
                  const shortName = formatShortCampusLabel(cs.campusName, cs.campusCode, idx);
                  const pctBadgeCls = active
                    ? 'bg-white/20 text-white'
                    : cs.overallMasteryPct < 50
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : cs.overallMasteryPct < 75
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200';
                  return (
                    <button
                      key={cs.campusId}
                      type="button"
                      onClick={() => handleSelectCampus(cs.campusId)}
                      title={cs.campusName}
                      className={`px-3.5 py-2 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-700 border-blue-700 text-white shadow-[0_8px_18px_-5px_rgba(29,78,216,0.45)]'
                          : 'bg-slate-50/90 hover:bg-blue-50/70 border-slate-200 hover:border-blue-400 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <span>{shortName}</span>
                        <span className={`px-1.5 py-0.5 rounded-md font-mono text-[10.5px] font-black tabular-nums ${pctBadgeCls}`}>
                          {cs.classCount > 0 ? `${cs.overallMasteryPct}%` : '—'}
                        </span>
                      </div>
                      <div
                        className={`font-mono text-[10.5px] mt-0.5 tabular-nums ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {cs.classCount} lớp · {cs.totalStudents} HV
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Bản Đồ Nhiệt So Sánh Năng Lực 4 Miền Cấp Cơ Sở
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {currentCampusObj.name} • Đối sánh mức độ làm chủ trung bình 4 miền và tỷ lệ học sinh cần hỗ trợ giữa các lớp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadCampusHeatmap({ force: true })}
                disabled={heatmapLoading}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 self-start lg:self-auto"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${heatmapLoading ? 'animate-spin' : ''}`} />
                <span>Làm mới đối sánh</span>
              </button>
            </div>

            {campusHeatmap?.domainAverages?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {campusHeatmap.domainAverages.map((dom) => {
                  const pct = normalizeMasteryPct(dom.averageMastery);
                  const isWeak = pct < 60;

                  return (
                    <div
                      key={dom.domainCode}
                      className={`p-4 rounded-2xl border transition-all ${
                        isWeak
                          ? 'bg-amber-50/70 border-amber-200'
                          : 'bg-slate-50/80 border-slate-200/90 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 mb-2">
                        <span className="truncate">{dom.domainName}</span>
                        <span className={`text-sm font-black tabular-nums ${isWeak ? 'text-amber-700' : 'text-blue-700'}`}>
                          {pct}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-slate-200/70">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            isWeak ? 'bg-gradient-to-r from-amber-400 to-amber-500' : 'bg-gradient-to-r from-blue-500 to-indigo-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium mt-2">
                        <span>Trạng thái:</span>
                        <span className={`font-bold ${isWeak ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {isWeak ? 'Cần trợ giảng phụ đạo' : 'Làm chủ tốt (≥ 60%)'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Unified Class Matrix Table (Inline column totals in ALL view; omitted in single-campus view since Masthead already displays them) */}
        {heatmapLoading ? (
          <div className="py-12 text-center text-xs font-bold text-slate-500 animate-pulse space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
            <p>Đang tổng hợp dữ liệu đối sánh giữa các lớp học...</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 shadow-2xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="p-4 font-extrabold min-w-[240px]">Lớp học &amp; Giảng viên phụ trách</th>
                  <th className="p-3.5 font-extrabold text-center">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <span>Sĩ số</span>
                      {isDirectorMode && selectedCampus === 'ALL' && totalCampusStudents > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[10.5px] font-black text-slate-800 tabular-nums">
                          {totalCampusStudents}
                        </span>
                      )}
                    </div>
                  </th>
                  {DOMAIN_ORDER.map((d) => {
                    const pct = domainAvgMap.get(d.code);
                    const showAvg = isDirectorMode && selectedCampus === 'ALL' && typeof pct === 'number';
                    const avgBadgeCls = !showAvg
                      ? ''
                      : pct < 50
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : pct < 75
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    return (
                      <th key={d.code} className="p-3.5 font-extrabold text-center min-w-[130px]">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <span>{d.short}</span>
                          {showAvg && (
                            <span className={`px-1.5 py-0.5 rounded-md border font-mono text-[10.5px] font-black tabular-nums ${avgBadgeCls}`}>
                              {pct}%
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                  <th className="p-3.5 font-extrabold text-center">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <span>{isDirectorMode ? 'Đánh giá / Rủi ro' : 'Rủi ro lớp'}</span>
                      {isDirectorMode && selectedCampus === 'ALL' && overallCampusMasteryPct > 0 && (
                        <span className={`px-1.5 py-0.5 rounded-md border font-mono text-[10.5px] font-black tabular-nums ${masteryTierMeta.pillCls}`}>
                          TB {overallCampusMasteryPct}%
                        </span>
                      )}
                    </div>
                  </th>
                  {!isDirectorMode && <th className="p-4 font-extrabold text-right">Điều phối</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedClassRows.map((cls) => {
                  const domMap = new Map((cls.domainMasteries || []).map((m) => [m.domainCode, m]));
                  const riskBadge =
                    cls.overallRiskLevel === 'HIGH_RISK'
                      ? { label: 'Cần hỗ trợ gấp', cls: 'bg-rose-600 text-white shadow-xs' }
                      : cls.overallRiskLevel === 'MEDIUM_RISK'
                        ? { label: 'Theo dõi sát', cls: 'bg-amber-100 text-amber-800 border border-amber-200' }
                        : { label: 'Ổn định', cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200' };

                  return (
                    <tr key={cls.classId} className="hover:bg-slate-50/80 transition-all">
                      <td className="p-4">
                        <div className="font-black text-slate-900 text-sm">{cls.className}</div>
                        {selectedCampus === 'ALL' && cls._campusName && (
                          <div className="inline-block px-2 py-0.5 mt-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                            {cls._campusName}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                          GV: <strong className="text-slate-700">{cls.teacherName}</strong>
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="font-extrabold text-slate-800">{cls.totalStudents}/20</div>
                        <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mt-1 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.min(100, (cls.totalStudents / 20) * 100)}%` }}
                          />
                        </div>
                      </td>
                      {DOMAIN_ORDER.map((d) => {
                        const cell = domMap.get(d.code);
                        const avgPct = normalizeMasteryPct(cell?.averagePlt ?? 0);
                        const cellCls =
                          avgPct < 50
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : avgPct < 75
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200';
                        return (
                          <td key={d.code} className="p-3.5 text-center">
                            <span className={`inline-flex items-center justify-center min-w-[60px] px-3 py-1.5 rounded-xl border font-mono font-black text-xs tabular-nums ${cellCls}`}>
                              {avgPct}%
                            </span>
                          </td>
                        );
                      })}
                      <td className="p-3.5 text-center">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold ${riskBadge.cls}`}>
                          {cls.overallRiskLevel === 'HIGH_RISK' && <AlertTriangle className="w-3 h-3" />}
                          {riskBadge.label}
                        </span>
                      </td>
                      {!isDirectorMode && (
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedClassForGroups({
                                id: cls.classId,
                                classId: cls.classId,
                                name: cls.className,
                                assignedTeacher: cls.teacherName
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-black text-xs shadow-xs transition-all cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Sơ Đồ Bàn Vi Mô</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Scroll-Preserving Pagination Footer */}
            {allClassRows.length > 0 && (
              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
                  Hiển thị {classDisplayStart}–{classDisplayEnd} / {allClassRows.length} lớp
                </span>

                {totalClassPages > 1 && (
                  <div className="inline-flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      disabled={safeClassPage <= 1}
                      onClick={() =>
                        preserveScrollOnClassPage(() => setClassPage((p) => Math.max(1, p - 1)))
                      }
                      aria-label="Trang trước"
                      className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalClassPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => preserveScrollOnClassPage(() => setClassPage(pageNum))}
                        className={`min-w-[32px] h-8 px-2 rounded-xl border-2 text-xs font-extrabold font-mono tabular-nums transition-all cursor-pointer ${
                          pageNum === safeClassPage
                            ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                            : 'bg-white border-slate-300/90 text-slate-700 hover:border-blue-500 hover:text-blue-700'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={safeClassPage >= totalClassPages}
                      onClick={() =>
                        preserveScrollOnClassPage(() =>
                          setClassPage((p) => Math.min(totalClassPages, p + 1))
                        )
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
          </div>
        )}
      </div>

      {/* 4. Two Columns: Offline Class Allocation & Teaching Faculty (Admin / Campus Ops Only) */}
      {!isDirectorMode && (
      <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 Cols): Offline Class Modules */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 card-shadow space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-600" />
                  <span>Lớp Học Offline Chuẩn (Trần 20 Học Sinh / Lớp)</span>
                </h2>
                <span className="text-[10px] font-black px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                  Max 20/Lớp
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Mỗi lớp tự động tách khi đạt 20 em; chia nhỏ thành các bàn học vi mô (3 - 5 em) theo điểm nghẽn kiến thức.
              </p>
            </div>

            <button
              type="button"
              onClick={handleAutoClusterThematic}
              disabled={clusteringLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-black rounded-xl transition-all cursor-pointer disabled:opacity-50 shrink-0 self-start sm:self-auto"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>{clusteringLoading ? 'Đang gom cụm...' : 'Tự Động Gom Cụm AI'}</span>
            </button>
          </div>

          <div className="space-y-3.5">
            {classesList.map((cls) => (
              <div
                key={cls.id}
                className="p-5 rounded-2xl bg-slate-50/80 hover:bg-slate-100/90 border border-slate-200/90 transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-black text-sm text-slate-900">{cls.name}</div>
                    <div className="text-xs text-indigo-600 font-bold flex items-center gap-1.5 mt-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{cls.cluster}</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-white border border-slate-200 text-slate-800 text-xs font-black rounded-xl shadow-2xs shrink-0">
                    Sĩ số: <strong className="text-blue-700 font-black">{cls.studentCount}</strong>/{cls.maxCapacity || 20}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                    <span>GV: <strong className="text-slate-800">{cls.assignedTeacher}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{cls.schedule}</span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-medium">Tiến độ ZPD:</span>
                    <span className="font-extrabold text-blue-700">{cls.progress}% hoàn thành</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedClassForGroups(cls)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-600 hover:to-indigo-600 text-white font-black text-xs rounded-xl shadow-xs transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Sơ Đồ Nhóm Bàn (3 - 5 Bạn)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (5 Cols): Teaching Faculty & Staff (Admin Issued) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 card-shadow space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span>Danh sách Giảng viên Cơ sở</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tài khoản nội bộ do Quản lý cơ sở / Admin cấp phát trực tiếp.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {handleOpenProvision && (
                <button
                  type="button"
                  onClick={handleOpenProvision}
                  className="text-xs font-black text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Quản lý IAM</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(true)}
                className="text-xs font-black text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm nhanh</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {teachers.map((t) => {
              const isActive = t.status === 'Active';
              const initials = avatarInitials(t.name, 'GV');

              return (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/90 flex items-center justify-between gap-3 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                      {initials}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="font-extrabold text-xs text-slate-900 flex items-center gap-2 truncate">
                        <span className="truncate">{t.name}</span>
                        <span
                          className={`px-2 py-0.5 text-[10px] rounded-md font-bold border ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{t.email}</span>
                      </div>
                      <div className="text-[11px] text-slate-600 font-semibold truncate">
                        Chuyên môn: <span className="text-indigo-600 font-bold">{t.subject}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-slate-800">{t.activeClasses} Lớp</div>
                    <div className="text-[11px] text-amber-600 font-black">★ 4.9</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-2xl text-[11px] text-blue-900 font-medium leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <strong>Quy trình phân quyền:</strong> Giáo viên và Quản lý học thuật không thể tự đăng ký ngoài cổng công khai. Quản trị viên cơ sở tạo tài khoản tại đây để cấp quyền truy cập bảo mật.
            </div>
          </div>
        </div>
      </div>

      {/* 5. Core Flow 6: Campus-Wide Early Warnings & Tripartite Goal Counseling Hub */}
      <EarlyWarningsMentorPanel
        currentUser={currentUser}
        defaultClassId="ALL"
        roleLabel="Trưởng Ban Học Thuật & Quản Lý Cơ Sở"
      />
      </>
      )}

      {/* CREATE STAFF MODAL */}
      {showCreateStaffModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Cấp Tài Khoản Cán Bộ / Giảng Viên Nội Bộ
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Cấp tài khoản cho nhân sự cơ sở trực thuộc V-Eval.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Vai trò nhân sự</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStaffRole('TEACHER')}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all cursor-pointer ${
                      staffRole === 'TEACHER'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Giảng viên ĐGNL
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffRole('CAMPUS_MANAGER')}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all cursor-pointer ${
                      staffRole === 'CAMPUS_MANAGER'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Quản lý Cơ sở
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="ThS. Nguyễn Văn A"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Email đăng nhập</label>
                <input
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="giangvien@veval.edu.vn"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  placeholder="0912345678"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                />
              </div>

              {staffRole === 'TEACHER' && (
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Chuyên môn phụ trách</label>
                  <select
                    value={staffSubject}
                    onChange={(e) => setStaffSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium bg-white"
                  >
                    <option value="Tư duy Logic & Toán học">Tư duy Logic & Toán học</option>
                    <option value="Sử dụng Ngôn ngữ (Tiếng Việt & Anh)">Sử dụng Ngôn ngữ (Tiếng Việt & Anh)</option>
                    <option value="Khoa học Tự nhiên (Lý - Hóa - Sinh)">Khoa học Tự nhiên (Lý - Hóa - Sinh)</option>
                    <option value="Khoa học Xã hội (Sử - Địa)">Khoa học Xã hội (Sử - Địa)</option>
                  </select>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateStaffModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-slate-950 font-black shadow-md cursor-pointer transition-all"
                >
                  Cấp tài khoản ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MICRO GROUPS MODAL */}
      {selectedClassForGroups && (
        <ClassMicroGroupsModal
          classItem={selectedClassForGroups}
          onClose={() => setSelectedClassForGroups(null)}
        />
      )}
    </div>
  );
}
