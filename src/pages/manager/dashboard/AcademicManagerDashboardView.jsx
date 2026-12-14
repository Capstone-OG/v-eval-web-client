import { avatarInitials } from '../../../utils/accountPresentation.js';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Lock,
  Users,
  UserCheck,
  Sparkles,
  Plus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Layers,
  Calendar,
  Mail,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  BookOpen,
  Zap,
  Clock,
  Download,
  Filter,
  MapPin,
  Edit3,
  Eye,
  Trash2,
  X,
  Search
} from 'lucide-react';
import { userService } from '../../../services/userService.js';
import { practiceService } from '../../../services/practiceService.js';
import { toast } from '../../../context/ToastContext.jsx';
import EarlyWarningsMentorPanel from './ManagerEarlyWarningsMentorPanel.jsx';
import ManagerClassDetailDrawer from './ManagerClassDetailDrawer.jsx';
import {
  computeCoursePricePerSession,
  computeCourseTuitionTotal,
  resolveConsistentPricePerSession
} from '../../../utils/tuitionFlow2.js';
import TimeSlotSelect, {
  STANDARD_SHIFT_PRESETS,
  computeSlotDurationLabel,
  resolveNextValidEndTime
} from '../../../components/common/TimeSlotSelect.jsx';

const DOMAIN_ORDER = [
  { code: 'DOM_LANG', tag: 'NN', short: 'Ngôn ngữ', name: 'Sử dụng Ngôn ngữ', icon: BookOpen },
  { code: 'DOM_MATH', tag: 'TL', short: 'Toán & Logic', name: 'Toán & Tư duy Logic', icon: Zap },
  { code: 'DOM_NAT_SCI', tag: 'TN', short: 'KH Tự nhiên', name: 'Khoa học Tự nhiên', icon: Sparkles },
  { code: 'DOM_SOC_SCI', tag: 'XH', short: 'KH Xã hội', name: 'Khoa học Xã hội', icon: Layers }
];

const DAY_LABELS = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  0: 'Chủ Nhật'
};

// Normalize mastery value (0-1 decimal OR 0-100 percentage) to 0-100% integer
export const normalizeMasteryPct = (val) => {
  const num = Number(val || 0);
  const pct = num > 1 ? num : num * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
};

const DAY_ORDER_INDEX = { T2: 1, T3: 2, T4: 3, T5: 4, T6: 5, T7: 6, CN: 7 };

const toCompactDayLabel = (rawLabel, dayOfWeek) => {
  const s = String(rawLabel || '').trim();
  if (/thứ\s*(hai|2)\b/i.test(s)) return 'T2';
  if (/thứ\s*(ba|3)\b/i.test(s)) return 'T3';
  if (/thứ\s*(tư|4)\b/i.test(s)) return 'T4';
  if (/thứ\s*(năm|5)\b/i.test(s)) return 'T5';
  if (/thứ\s*(sáu|6)\b/i.test(s)) return 'T6';
  if (/thứ\s*(bảy|7)\b/i.test(s)) return 'T7';
  if (/chủ\s*nhật|cn/i.test(s)) return 'CN';
  if (/^T[2-7]$/i.test(s)) return s.toUpperCase();
  const num = Number(dayOfWeek);
  if (num >= 1 && num <= 6) return `T${num + 1}`;
  if (num === 0) return 'CN';
  return s || '';
};

const cleanCompactRoom = (rawRoom) => {
  return String(rawRoom || '')
    .trim()
    .replace(/^CS\d+\s*[–-]\s*/i, '')
    .trim();
};

const getDomainMeta = (code) => {
  switch (code) {
    case 'DOM_LANG':
      return { label: 'Ngôn ngữ', tag: 'NN' };
    case 'DOM_MATH':
      return { label: 'Toán & Logic', tag: 'TL' };
    case 'DOM_NAT_SCI':
      return { label: 'KH Tự nhiên', tag: 'TN' };
    case 'DOM_SOC_SCI':
      return { label: 'KH Xã hội', tag: 'XH' };
    default:
      return { label: 'Nền tảng chung', tag: 'NT' };
  }
};

const groupWeeklySchedules = (weeklySchedules, fallbackSummary = '') => {
  const groups = new Map();

  const addEntry = (dayText, start, end, roomRaw) => {
    const day = toCompactDayLabel(dayText);
    const time = start && end ? `${start}–${end}` : start || '';
    const room = cleanCompactRoom(roomRaw);
    if (!day && !time) return;
    const key = `${time}__${room.toLowerCase()}`;
    if (!groups.has(key)) {
      groups.set(key, { days: [], time, room });
    }
    const bucket = groups.get(key);
    if (day && !bucket.days.includes(day)) {
      bucket.days.push(day);
    }
  };

  if (Array.isArray(weeklySchedules) && weeklySchedules.length > 0) {
    weeklySchedules.forEach((slot) => {
      const day = toCompactDayLabel(slot.dayOfWeekLabel || DAY_LABELS[slot.dayOfWeek], slot.dayOfWeek);
      const start = String(slot.startTime || '').slice(0, 5);
      const end = String(slot.endTime || '').slice(0, 5);
      addEntry(day, start, end, slot.room || '');
    });
  } else if (fallbackSummary && !/chưa xếp lịch/i.test(String(fallbackSummary))) {
    const parts = String(fallbackSummary)
      .split(/[;|]/)
      .map((p) => p.trim())
      .filter(Boolean);
    parts.forEach((part) => {
      const cleaned = part.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
      const timeMatch = /(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/.exec(cleaned);
      const start = timeMatch ? timeMatch[1].padStart(5, '0') : '';
      const end = timeMatch ? timeMatch[2].padStart(5, '0') : '';
      const beforeTime = timeMatch ? cleaned.slice(0, timeMatch.index).trim() : cleaned;
      const afterTime = timeMatch ? cleaned.slice(timeMatch.index + timeMatch[0].length).trim() : '';
      const room = afterTime.replace(/^[•·\s]+/, '').trim();
      const dayTokens = beforeTime.split(/[,/]/).map((d) => d.trim()).filter(Boolean);
      if (dayTokens.length > 0) {
        dayTokens.forEach((d) => addEntry(d, start, end, room));
      } else {
        addEntry(beforeTime, start, end, room);
      }
    });
  }

  return Array.from(groups.values()).map((g) => {
    const sortedDays = [...g.days].sort(
      (a, b) => (DAY_ORDER_INDEX[a] || 99) - (DAY_ORDER_INDEX[b] || 99)
    );
    return {
      ...g,
      days: sortedDays,
      daysText: sortedDays.join(', ')
    };
  });
};

const formatWeeklyScheduleSummary = (weeklySchedules) => {
  if (!Array.isArray(weeklySchedules) || weeklySchedules.length === 0) {
    return 'Chưa xếp lịch tuần';
  }
  return weeklySchedules
    .map((slot) => {
      const day = slot.dayOfWeekLabel || DAY_LABELS[slot.dayOfWeek] || `Thứ ${slot.dayOfWeek}`;
      const start = String(slot.startTime || '').slice(0, 5);
      const end = String(slot.endTime || '').slice(0, 5);
      const room = slot.room ? ` • ${slot.room}` : '';
      return `${day} (${start}-${end}${room})`;
    })
    .join('; ');
};

const DASHBOARD_CLASSES_PER_PAGE = 6;

function CompactFilterSelect({
  value,
  options,
  onChange,
  ariaLabel,
  align = 'left'
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selected = options.find((opt) => String(opt.value) === String(value)) || options[0];
  const isFiltered = String(value) !== 'ALL';

  return (
    <div ref={rootRef} className="relative min-w-0 w-full">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        title={selected?.label || ''}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full h-10 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-between gap-2 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] cursor-pointer transition-all focus:outline-none ${
          open || isFiltered
            ? 'border-blue-600 bg-blue-50/45 text-blue-900'
            : 'border-slate-300/90 bg-white hover:border-slate-400 text-slate-800'
        }`}
      >
        <span className="truncate text-left min-w-0">{selected?.label || ''}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-blue-700' : isFiltered ? 'text-blue-700' : 'text-slate-500'
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute top-full mt-1.5 z-40 ${
            align === 'right' ? 'right-0' : 'left-0'
          } min-w-full w-max max-w-[320px] max-h-64 overflow-y-auto rounded-2xl bg-white border-2 border-slate-300 shadow-[0_18px_38px_-8px_rgba(15,23,42,0.22),0_6px_14px_-2px_rgba(15,23,42,0.10)] p-1.5 space-y-0.5`}
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 text-blue-800 font-bold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <span className="leading-snug">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-blue-700 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AcademicManagerDashboardView({
  currentUser,
  activeSection = 'dashboard',
  onNavigateSection
}) {
  const userRoles = Array.isArray(currentUser?.roles)
    ? currentUser.roles.map((r) => String(r).toUpperCase())
    : [];
  const isGlobalRole = userRoles.some(
    (r) => r.includes('ADMIN') || r.includes('DIRECTOR')
  );
  const assignedCampusId = currentUser?.campusId || null;

  const dashboardRootRef = useRef(null);
  const [campusesList, setCampusesList] = useState([]);
  const [selectedCampus, setSelectedCampus] = useState(assignedCampusId || '');
  const [dashboardPage, setDashboardPage] = useState(1);
  const [classOpsPage, setClassOpsPage] = useState(1);

  const preserveScrollOnUpdate = useCallback((updaterFn) => {
    let scrollParent = dashboardRootRef.current?.parentElement || null;
    while (scrollParent) {
      if (
        scrollParent.scrollHeight > scrollParent.clientHeight &&
        /(auto|scroll)/.test(getComputedStyle(scrollParent).overflowY)
      ) {
        break;
      }
      scrollParent = scrollParent.parentElement;
    }
    const prevParentTop = scrollParent ? scrollParent.scrollTop : null;
    const prevWindowY = window.scrollY;

    updaterFn();

    requestAnimationFrame(() => {
      if (scrollParent && prevParentTop !== null) {
        const maxTop = Math.max(0, scrollParent.scrollHeight - scrollParent.clientHeight);
        scrollParent.scrollTop = Math.min(prevParentTop, maxTop);
      }
      if (Math.abs(window.scrollY - prevWindowY) > 1) {
        window.scrollTo({ top: prevWindowY, behavior: 'instant' });
      }
    });
  }, []);

  const handleChangeDashboardPage = useCallback(
    (nextPageOrUpdater) => preserveScrollOnUpdate(() => setDashboardPage(nextPageOrUpdater)),
    [preserveScrollOnUpdate]
  );

  const handleChangeClassOpsPage = useCallback(
    (nextPageOrUpdater) => preserveScrollOnUpdate(() => setClassOpsPage(nextPageOrUpdater)),
    [preserveScrollOnUpdate]
  );

  const currentCampusObj = useMemo(() => {
    if (!campusesList || campusesList.length === 0) return null;
    if (assignedCampusId) {
      const matchAssigned = campusesList.find((c) => String(c.id) === String(assignedCampusId));
      if (matchAssigned) return matchAssigned;
    }
    if (selectedCampus) {
      const matchSelected = campusesList.find((c) => String(c.id) === String(selectedCampus));
      if (matchSelected) return matchSelected;
    }
    return campusesList[0];
  }, [campusesList, assignedCampusId, selectedCampus]);

  const currentCampusName = useMemo(() => {
    if (currentUser?.campusName) return currentUser.campusName;
    if (currentCampusObj) {
      return `${currentCampusObj.name}${currentCampusObj.code ? ` (${currentCampusObj.code})` : ''}`;
    }
    return '';
  }, [currentUser, currentCampusObj]);
  const [termsList, setTermsList] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [rawClassesList, setRawClassesList] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [campusHeatmap, setCampusHeatmap] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  // Filters for Section 1 & Section 2
  const [filterTermId, setFilterTermId] = useState('ALL');
  const [filterCourseId, setFilterCourseId] = useState('ALL');
  const [filterDomainCode, setFilterDomainCode] = useState('ALL');
  const [filterTeacherId, setFilterTeacherId] = useState('ALL');

  // Active sub-section controller (synced with Sidebar activeTab)
  const resolvedSection = useMemo(() => {
    if (['classes_schedule', 'clustering', 'escalations'].includes(activeSection)) {
      return activeSection;
    }
    return 'dashboard';
  }, [activeSection]);

  const handleSelectSection = (sec) => {
    if (onNavigateSection) {
      onNavigateSection(sec);
    }
  };

  // Domain-Tier Matrix Placement states (Section 3: 4 Miền x 3 Cấp bậc = 12 lớp)
  const [foundationThresholdPct, setFoundationThresholdPct] = useState(50);
  const [advancedThresholdPct, setAdvancedThresholdPct] = useState(75);
  const [includeEmptyClasses, setIncludeEmptyClasses] = useState(true);
  const [preserveExistingEnrollments, setPreserveExistingEnrollments] = useState(true);
  const [clusteringLoading, setClusteringLoading] = useState(false);
  const [clusterResult, setClusterResult] = useState(null);
  const [clusterError, setClusterError] = useState('');

  // Teacher Assignment Modal states (MGR_01, MGR_03, MGR_06, MGR_07)
  const [assignModalClass, setAssignModalClass] = useState(null);
  const [selectedTeacherForAssign, setSelectedTeacherForAssign] = useState('');
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState('');

  // Manual Student Enroll / Transfer & Overflow Modal (MGR_02, MGR_04, MGR_13)
  const [enrollModalClass, setEnrollModalClass] = useState(null);
  const [detailClassId, setDetailClassId] = useState(null);
  const [classDetailRefreshTick, setClassDetailRefreshTick] = useState(0);
  const [studentIdToEnroll, setStudentIdToEnroll] = useState('');
  const [campusStudentsList, setCampusStudentsList] = useState([]);
  const [enrollBusy, setEnrollBusy] = useState(false);
  const [enrollResultNotice, setEnrollResultNotice] = useState(null);

  // Create Term Modal
  const [showTermModal, setShowTermModal] = useState(false);
  const [termForm, setTermForm] = useState({
    code: '',
    name: '',
    academicYear: '2026-2027',
    termOrder: 1,
    startDate: '',
    endDate: '',
    status: 'ACTIVE'
  });
  const [termBusy, setTermBusy] = useState(false);

  // Create / Edit Course Modal
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseForm, setCourseForm] = useState({
    code: '',
    name: '',
    planType: 'STANDARD',
    durationWeeks: 12,
    totalSessions: 40,
    pricePerSession: 10000,
    tuitionFee: 400000,
    maxEnrollmentProgressPct: 30,
    progressOverridePct: '',
    maxClassSize: 20
  });
  const [courseBusy, setCourseBusy] = useState(false);

  // Create Class with Schedule Modal
  const [showCreateClassModal, setShowCreateClassModal] = useState(false);
  const [classForm, setClassForm] = useState({
    name: '',
    termId: '',
    courseId: '',
    teacherId: '',
    classType: 0,
    focusDomain: 'DOM_MATH',
    maxCapacity: 20,
    dayOfWeek: 1,
    slotNo: 1,
    startTime: '18:00',
    endTime: '20:00',
    room: 'P.301'
  });
  const [createClassBusy, setCreateClassBusy] = useState(false);

  // Class Schedule & Sessions Modal
  const [scheduleModalClass, setScheduleModalClass] = useState(null);
  const [classSessions, setClassSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [scheduleSlotForm, setScheduleSlotForm] = useState({
    dayOfWeek: 1,
    slotNo: 1,
    startTime: '18:00',
    endTime: '20:00',
    room: 'P.301'
  });
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [editingSlotIdx, setEditingSlotIdx] = useState(null);
  const [dashboardQuickFilter, setDashboardQuickFilter] = useState('ALL');
  const [dashboardSearch, setDashboardSearch] = useState('');
  const [assignTeacherSearch, setAssignTeacherSearch] = useState('');
  const [assignTeacherPage, setAssignTeacherPage] = useState(1);
  const [sessionStatusFilter, setSessionStatusFilter] = useState('UPCOMING');
  const [sessionPage, setSessionPage] = useState(1);
  const [classOpsSubTab, setClassOpsSubTab] = useState('classes');
  const [classOpsSearch, setClassOpsSearch] = useState('');
  const [enrollStudentSearch, setEnrollStudentSearch] = useState('');
  const [enrollStudentPage, setEnrollStudentPage] = useState(1);
  const [clusterRosterModal, setClusterRosterModal] = useState(null);
  const [clusterRosterTab, setClusterRosterTab] = useState('ALL');
  const [clusterRosterPage, setClusterRosterPage] = useState(1);

  // Rotating operational guidance banner
  const tips = [
    'Đối sánh hiệu năng đào tạo 4 miền ĐGNL giữa các lớp trong cùng cơ sở.',
    'Kiểm soát trần sĩ số tối đa 20 học sinh/lớp và tự động xếp lớp theo 4 miền năng lực.',
    'Điều phối Thời khóa biểu Offline, phòng học và phân công giảng viên thuộc cơ sở.',
    'Theo dõi và chủ trì cuộc họp 3 bên cho các hồ sơ cảnh báo học thuật Cấp 3.'
  ];
  const [tipIdx, setTipIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTipIdx((prev) => (prev + 1) % tips.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [tips.length]);

  // 1. Load Campuses & Users
  const loadInitialCampusesAndTeachers = useCallback(async () => {
    try {
      const [campusesData, usersRes, studentsRes] = await Promise.all([
        userService.getCampuses().catch(() => []),
        userService.getUsers({ role: 'TEACHER', page: 1, pageSize: 100 }).catch(() => ({ items: [] })),
        userService.getUsers({ role: 'STUDENT', page: 1, pageSize: 200 }).catch(() => ({ items: [] }))
      ]);

      const mappedCampuses = (Array.isArray(campusesData) ? campusesData : []).map((c) => ({
        id: c.campusId || c.id,
        name: c.name,
        code: c.code
      }));
      setCampusesList(mappedCampuses);

      const initialCampus =
        (assignedCampusId && mappedCampuses.some((c) => String(c.id) === String(assignedCampusId))
          ? assignedCampusId
          : mappedCampuses[0]?.id) ||
        assignedCampusId ||
        '';

      setSelectedCampus((prev) => (!isGlobalRole && assignedCampusId ? assignedCampusId : prev || initialCampus));

      const rawTeachers = Array.isArray(usersRes?.items) ? usersRes.items : [];
      setTeachersList(
        rawTeachers.map((u) => ({
          id: u.userId || u.id,
          name: u.fullName || u.email,
          email: u.email,
          phone: u.phone || '',
          campusId: u.campusId || null,
          campusName: u.campusName || '',
          subject: u.specialty || 'Giảng viên ĐGNL',
          status: u.isActive !== false ? 'Active' : 'Locked'
        }))
      );

      const rawStudents = Array.isArray(studentsRes?.items) ? studentsRes.items : [];
      setCampusStudentsList(
        rawStudents.map((s) => ({
          id: s.userId || s.id,
          name: s.fullName || s.email,
          email: s.email,
          campusId: s.campusId || null
        }))
      );
    } catch (err) {
      console.warn('[CampusManagerDashboardView] Error loading campuses/teachers:', err?.message);
    }
  }, [assignedCampusId]);

  useEffect(() => {
    loadInitialCampusesAndTeachers();
  }, [loadInitialCampusesAndTeachers]);

  // Auto-refresh student directory when roster modal contains a newly registered student ID not yet in cache
  useEffect(() => {
    const ids = Array.isArray(clusterRosterModal?.studentIds) ? clusterRosterModal.studentIds : [];
    if (ids.length === 0) return;
    const known = new Set(campusStudentsList.map((s) => String(s.id).toLowerCase()));
    const hasMissing = ids.some((sid) => sid && !known.has(String(sid).toLowerCase()));
    if (!hasMissing) return;

    let cancelled = false;
    userService
      .getUsers({ role: 'STUDENT', page: 1, pageSize: 200 })
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        if (items.length === 0) return;
        setCampusStudentsList(
          items.map((s) => ({
            id: s.userId || s.id,
            name: s.fullName || s.email,
            email: s.email,
            campusId: s.campusId || null
          }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [clusterRosterModal]);

  // 2. Load Campus-Specific Terms, Courses, Classes, and Heatmap from real Backend APIs
  const loadCampusOperationalData = useCallback(async () => {
    if (!selectedCampus) {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    try {
      const [termsRes, coursesRes, classesRes, heatmapRes] = await Promise.all([
        practiceService.getAcademicTerms({ campusId: selectedCampus }).catch(() => []),
        practiceService.getCourses({ campusId: selectedCampus }).catch(() => []),
        practiceService.getClasses({ campusId: selectedCampus }).catch(() => []),
        practiceService.getCampusComparativeHeatmap(selectedCampus).catch(() => null)
      ]);

      setTermsList(Array.isArray(termsRes) ? termsRes : []);
      setCoursesList(Array.isArray(coursesRes) ? coursesRes : []);
      setRawClassesList(Array.isArray(classesRes) ? classesRes : []);
      setCampusHeatmap(heatmapRes);
      setClassDetailRefreshTick((t) => t + 1);
    } finally {
      setLoadingData(false);
    }
  }, [selectedCampus]);

  useEffect(() => {
    loadCampusOperationalData();
  }, [loadCampusOperationalData]);

  // Handle campus change with RBAC Scope Check (MGR_22)
  const handleCampusSelectChange = (targetCampusId) => {
    if (!isGlobalRole) {
      toast.error(
        `403 Access Denied - Tài khoản Quản lý Học thuật chỉ có quyền quản lý cơ sở được phân công (${currentCampusName || 'Cơ sở trực thuộc'})`
      );
      return;
    }
    setSelectedCampus(targetCampusId);
  };

  // Merge real classes from GET /api/practice/classes with heatmap metrics from GET /comparative-heatmap
  const mergedClasses = useMemo(() => {
    const heatmapByClassId = new Map(
      (campusHeatmap?.classComparisons || []).map((c) => [String(c.classId), c])
    );
    const teacherById = new Map(teachersList.map((t) => [String(t.id), t]));

    if (rawClassesList.length > 0) {
      return rawClassesList.map((cls) => {
        const hm = heatmapByClassId.get(String(cls.classId));
        const domMasteries = hm?.domainMasteries || [];
        const avgMastery =
          domMasteries.length > 0
            ? normalizeMasteryPct(
                domMasteries.reduce((acc, m) => acc + Number(m.averagePlt || 0), 0) /
                  domMasteries.length
              )
            : 0;
        const matchedTeacher = cls.teacherId ? teacherById.get(String(cls.teacherId)) : null;

        return {
          classId: cls.classId,
          name: cls.name,
          campusId: cls.campusId,
          termId: cls.termId || null,
          termCode: cls.termCode || '',
          termName: cls.termName || '',
          academicYear: cls.academicYear || '',
          courseId: cls.courseId || null,
          courseCode: cls.courseCode || '',
          courseName: cls.courseName || '',
          teacherId: cls.teacherId || null,
          teacherName: matchedTeacher?.name || hm?.teacherName || 'Chưa phân công',
          classType: cls.classType ?? 0,
          classTypeLabel: cls.classTypeLabel || (cls.classType === 1 ? 'Lớp Chuyên Đề' : 'Lớp Xếp Hạng'),
          focusDomain: cls.focusDomain || '',
          maxCapacity: Number(cls.maxCapacity || 20),
          studentCount: Number(cls.enrolledStudentsCount ?? hm?.totalStudents ?? 0),
          status: cls.status || 'ACTIVE',
          weeklySchedules: Array.isArray(cls.weeklySchedules) ? cls.weeklySchedules : [],
          scheduleSummary: formatWeeklyScheduleSummary(cls.weeklySchedules),
          totalSessionsCount: Number(cls.totalSessionsCount ?? 0),
          completedSessionsCount: Number(cls.completedSessionsCount ?? 0),
          overallRiskLevel: hm?.overallRiskLevel || 'SAFE',
          domainMasteries: domMasteries,
          progressPct: avgMastery
        };
      });
    }

    // If GET /api/practice/classes returned empty but heatmap has classes
    return (campusHeatmap?.classComparisons || []).map((hm) => ({
      classId: hm.classId,
      name: hm.className,
      campusId: selectedCampus,
      termId: null,
      termCode: '',
      termName: '',
      academicYear: '',
      courseId: null,
      courseCode: '',
      courseName: '',
      teacherId: null,
      teacherName: hm.teacherName || 'Chưa phân công',
      classType: 0,
      classTypeLabel: 'Lớp Học Thuật',
      focusDomain: '',
      maxCapacity: 20,
      studentCount: Number(hm.totalStudents ?? 0),
      status: 'ACTIVE',
      weeklySchedules: [],
      scheduleSummary: 'Chưa xếp lịch tuần',
      totalSessionsCount: 0,
      completedSessionsCount: 0,
      overallRiskLevel: hm.overallRiskLevel || 'SAFE',
      domainMasteries: hm.domainMasteries || [],
      progressPct:
        (hm.domainMasteries || []).length > 0
          ? normalizeMasteryPct(
              hm.domainMasteries.reduce((acc, m) => acc + Number(m.averagePlt || 0), 0) /
                hm.domainMasteries.length
            )
          : 0
    }));
  }, [rawClassesList, campusHeatmap, teachersList, selectedCampus]);

  // Filtered classes for comparative matrix & class list (MGR_21)
  const filteredClasses = useMemo(() => {
    return mergedClasses.filter((cls) => {
      if (filterTermId !== 'ALL' && String(cls.termId) !== String(filterTermId)) return false;
      if (filterCourseId !== 'ALL' && String(cls.courseId) !== String(filterCourseId)) return false;
      if (
        filterDomainCode !== 'ALL' &&
        cls.focusDomain &&
        String(cls.focusDomain) !== String(filterDomainCode)
      ) {
        return false;
      }
      if (filterTeacherId !== 'ALL') {
        const matchId = cls.teacherId && String(cls.teacherId) === String(filterTeacherId);
        const targetTeacher = teachersList.find((t) => String(t.id) === String(filterTeacherId));
        const matchName =
          targetTeacher &&
          cls.teacherName &&
          cls.teacherName.toLowerCase() === targetTeacher.name.toLowerCase();
        if (!matchId && !matchName) return false;
      }
      return true;
    });
  }, [mergedClasses, filterTermId, filterCourseId, filterDomainCode, filterTeacherId, teachersList]);

  // ---------------------------------------------------------------------------
  // Realtime Conflict Detection Logic (Phòng học & Giảng viên)
  // ---------------------------------------------------------------------------
  const isTimeOverlap = (start1, end1, start2, end2) => {
    const s1 = String(start1 || '').slice(0, 5);
    const e1 = String(end1 || '').slice(0, 5);
    const s2 = String(start2 || '').slice(0, 5);
    const e2 = String(end2 || '').slice(0, 5);
    return s1 < e2 && s2 < e1;
  };

  // Map of conflicts between active classes currently loaded
  const classConflictsMap = useMemo(() => {
    const map = {};
    for (let i = 0; i < mergedClasses.length; i++) {
      const c1 = mergedClasses[i];
      if (c1.status === 'CANCELLED' || c1.status === 'DELETED') continue;
      const sList1 = Array.isArray(c1.weeklySchedules) ? c1.weeklySchedules : [];

      for (let j = i + 1; j < mergedClasses.length; j++) {
        const c2 = mergedClasses[j];
        if (c2.status === 'CANCELLED' || c2.status === 'DELETED') continue;
        const sList2 = Array.isArray(c2.weeklySchedules) ? c2.weeklySchedules : [];

        for (const s1 of sList1) {
          if (s1.isActive === false) continue;
          const d1 = Number(s1.dayOfWeek);
          const r1 = (s1.room || '').trim().toLowerCase();
          const start1 = String(s1.startTime || '').slice(0, 5);
          const end1 = String(s1.endTime || '').slice(0, 5);

          for (const s2 of sList2) {
            if (s2.isActive === false) continue;
            const d2 = Number(s2.dayOfWeek);
            const r2 = (s2.room || '').trim().toLowerCase();
            const start2 = String(s2.startTime || '').slice(0, 5);
            const end2 = String(s2.endTime || '').slice(0, 5);

            if (d1 === d2 && isTimeOverlap(start1, end1, start2, end2)) {
              const dowLabel = DAY_LABELS[d1] || `Thứ ${d1}`;
              // Room conflict
              if (r1 && r2 && r1 === r2) {
                map[c1.classId] = map[c1.classId] || [];
                map[c1.classId].push(`Trùng phòng ${s1.room} vào ${dowLabel} (${start1}-${end1}) với lớp "${c2.name}"`);
                map[c2.classId] = map[c2.classId] || [];
                map[c2.classId].push(`Trùng phòng ${s2.room} vào ${dowLabel} (${start2}-${end2}) với lớp "${c1.name}"`);
              }
              // Teacher conflict
              if (c1.teacherId && c2.teacherId && String(c1.teacherId) === String(c2.teacherId)) {
                const tName = c1.teacherName || 'Giảng viên';
                map[c1.classId] = map[c1.classId] || [];
                map[c1.classId].push(`Trùng lịch GV ${tName} vào ${dowLabel} (${start1}-${end1}) với lớp "${c2.name}"`);
                map[c2.classId] = map[c2.classId] || [];
                map[c2.classId].push(`Trùng lịch GV ${tName} vào ${dowLabel} (${start2}-${end2}) với lớp "${c1.name}"`);
              }
            }
          }
        }
      }
    }
    return map;
  }, [mergedClasses]);

  // Realtime Conflict Detection when creating a new class
  const createClassConflict = useMemo(() => {
    if (!showCreateClassModal) return null;
    const dow = Number(classForm.dayOfWeek);
    const start = String(classForm.startTime || '').slice(0, 5);
    const end = String(classForm.endTime || '').slice(0, 5);
    const room = (classForm.room || '').trim().toLowerCase();
    const teacherId = classForm.teacherId;

    if (!start || !end) return null;
    if (start >= end) {
      return { type: 'TIME_INVALID', message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu.' };
    }

    for (const c of mergedClasses) {
      if (c.status === 'CANCELLED' || c.status === 'DELETED') continue;
      const schedules = Array.isArray(c.weeklySchedules) ? c.weeklySchedules : [];
      for (const s of schedules) {
        if (s.isActive === false) continue;
        const sDow = Number(s.dayOfWeek);
        if (sDow === dow) {
          const sStart = String(s.startTime || '').slice(0, 5);
          const sEnd = String(s.endTime || '').slice(0, 5);
          if (isTimeOverlap(start, end, sStart, sEnd)) {
            const sRoom = (s.room || '').trim().toLowerCase();
            const dowLabel = DAY_LABELS[dow] || `Thứ ${dow}`;
            if (room && sRoom && room === sRoom) {
              return {
                type: 'ROOM_CONFLICT',
                message: `Phòng ${s.room || classForm.room} đã được phân bổ cho lớp "${c.name}" vào ${dowLabel} (${sStart} - ${sEnd}). Vui lòng chọn phòng khác hoặc đổi khung giờ.`
              };
            }
            if (teacherId && c.teacherId && String(teacherId) === String(c.teacherId)) {
              const teacherObj = teachersList.find((t) => String(t.id) === String(teacherId));
              const teacherName = teacherObj?.name || 'Giảng viên này';
              return {
                type: 'TEACHER_CONFLICT',
                message: `${teacherName} đã có lịch dạy lớp "${c.name}" vào ${dowLabel} (${sStart} - ${sEnd}). Vui lòng phân công giảng viên khác hoặc đổi khung giờ.`
              };
            }
          }
        }
      }
    }
    return null;
  }, [showCreateClassModal, classForm, mergedClasses, teachersList]);

  // Realtime Conflict Detection when adding a schedule slot to existing class
  const scheduleSlotConflict = useMemo(() => {
    if (!scheduleModalClass) return null;
    const dow = Number(scheduleSlotForm.dayOfWeek);
    const start = String(scheduleSlotForm.startTime || '').slice(0, 5);
    const end = String(scheduleSlotForm.endTime || '').slice(0, 5);
    const room = (scheduleSlotForm.room || '').trim().toLowerCase();
    const currentClassId = scheduleModalClass.classId;
    const teacherId = scheduleModalClass.teacherId;

    if (!start || !end) return null;
    if (start >= end) {
      return { type: 'TIME_INVALID', message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu.' };
    }

    for (const c of mergedClasses) {
      if (c.status === 'CANCELLED' || c.status === 'DELETED') continue;
      const isCurrent = String(c.classId) === String(currentClassId);
      const schedules = Array.isArray(c.weeklySchedules) ? c.weeklySchedules : [];
      for (let sIdx = 0; sIdx < schedules.length; sIdx++) {
        const s = schedules[sIdx];
        if (s.isActive === false) continue;
        if (isCurrent && editingSlotIdx === sIdx) continue;
        const sDow = Number(s.dayOfWeek);
        if (sDow === dow) {
          const sStart = String(s.startTime || '').slice(0, 5);
          const sEnd = String(s.endTime || '').slice(0, 5);
          if (isTimeOverlap(start, end, sStart, sEnd)) {
            const sRoom = (s.room || '').trim().toLowerCase();
            const dowLabel = DAY_LABELS[dow] || `Thứ ${dow}`;
            if (room && sRoom && room === sRoom) {
              return {
                type: 'ROOM_CONFLICT',
                message: isCurrent
                  ? `Lớp này đã có ca học tại phòng ${s.room || scheduleSlotForm.room} vào ${dowLabel} (${sStart} - ${sEnd}).`
                  : `Phòng ${s.room || scheduleSlotForm.room} đã được xếp cho lớp "${c.name}" vào ${dowLabel} (${sStart} - ${sEnd}). Vui lòng chọn phòng khác.`
              };
            }
            if (!isCurrent && teacherId && c.teacherId && String(teacherId) === String(c.teacherId)) {
              return {
                type: 'TEACHER_CONFLICT',
                message: `Giảng viên phụ trách lớp đã có lịch dạy lớp "${c.name}" vào ${dowLabel} (${sStart} - ${sEnd}). Vui lòng chọn khung giờ khác.`
              };
            }
          }
        }
      }
    }
    return null;
  }, [scheduleModalClass, scheduleSlotForm, mergedClasses, editingSlotIdx]);

  // Compute real activeClasses count per teacher (Zero Hardcoding)
  const campusTeachers = useMemo(() => {
    return teachersList
      .filter((t) => !t.campusId || !selectedCampus || String(t.campusId) === String(selectedCampus))
      .map((t) => {
        const assignedCount = mergedClasses.filter(
          (cls) =>
            (cls.teacherId && String(cls.teacherId) === String(t.id)) ||
            (cls.teacherName && cls.teacherName.toLowerCase() === String(t.name).toLowerCase())
        ).length;
        return {
          ...t,
          activeClasses: assignedCount
        };
      });
  }, [teachersList, mergedClasses, selectedCampus]);

  const totalCampusStudents = useMemo(
    () => mergedClasses.reduce((acc, c) => acc + c.studentCount, 0),
    [mergedClasses]
  );

  // Real overall campus mastery (0% when no data, never hardcoded 67%)
  const overallCampusMasteryPct = useMemo(() => {
    const avgs = campusHeatmap?.domainAverages || [];
    if (avgs.length === 0) return 0;
    return Math.round(
      avgs.reduce((acc, d) => acc + normalizeMasteryPct(d.averageMastery), 0) / avgs.length
    );
  }, [campusHeatmap]);

  // =========================================================================
  // HANDLERS: EXPORT EXCEL/CSV, ASSIGN TEACHER, K-MEANS, TERMS, COURSES, SCHEDULE
  // =========================================================================

  // Export real Campus Report to Excel-compatible CSV (MGR_18)
  const handleExportCampusReport = () => {
    if (filteredClasses.length === 0) {
      toast.error('Chưa có dữ liệu lớp học để xuất báo cáo.');
      return;
    }
    const headers = [
      'Mã Lớp',
      'Tên Lớp',
      'Đợt Học',
      'Khóa Học',
      'Miền Trọng Tâm',
      'Giảng Viên Phụ Trách',
      'Sĩ Số Hiện Tại',
      'Trần Sĩ Số',
      'Ngôn Ngữ (%)',
      'Toán & Logic (%)',
      'KHTN (%)',
      'KHXH (%)',
      'Mức Rủi Ro',
      'Lịch Học Tuần'
    ];

    const rows = filteredClasses.map((cls) => {
      const domMap = new Map((cls.domainMasteries || []).map((m) => [m.domainCode, m]));
      const getPct = (code) => normalizeMasteryPct(domMap.get(code)?.averagePlt ?? 0);
      return [
        cls.classId,
        `"${(cls.name || '').replace(/"/g, '""')}"`,
        `"${(cls.termName || cls.termCode || 'Mặc định').replace(/"/g, '""')}"`,
        `"${(cls.courseName || cls.courseCode || 'Mặc định').replace(/"/g, '""')}"`,
        cls.focusDomain || 'Tổng hợp 4 miền',
        `"${(cls.teacherName || 'Chưa phân công').replace(/"/g, '""')}"`,
        cls.studentCount,
        cls.maxCapacity,
        getPct('DOM_LANG'),
        getPct('DOM_MATH'),
        getPct('DOM_NAT_SCI'),
        getPct('DOM_SOC_SCI'),
        cls.overallRiskLevel,
        `"${(cls.scheduleSummary || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const campusCode = currentCampusObj?.code || 'CAMPUS';
    link.setAttribute('download', `Bao_Cao_Chat_Luong_${campusCode}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Đã xuất tệp báo cáo chất lượng cơ sở thành công.');
  };

  // Assign / Reassign Teacher to Class (MGR_01, MGR_03, MGR_06, MGR_07, MGR_22)
  const handleOpenAssignModal = (cls) => {
    if (!isGlobalRole && assignedCampusId && String(cls.campusId) !== String(assignedCampusId)) {
      toast.error('403 Access Denied - Bạn chỉ có quyền quản lý cơ sở được phân công.');
      return;
    }
    setAssignModalClass(cls);
    setSelectedTeacherForAssign(cls.teacherId || '');
    setAssignError('');
  };

  const handleConfirmAssignTeacher = async (e) => {
    e.preventDefault();
    if (!assignModalClass) return;

    if (!selectedTeacherForAssign) {
      setAssignError('Vui lòng chọn giáo viên phụ trách hợp lệ');
      return;
    }

    const chosenTeacher = teachersList.find((t) => String(t.id) === String(selectedTeacherForAssign));
    if (
      chosenTeacher?.campusId &&
      selectedCampus &&
      String(chosenTeacher.campusId) !== String(selectedCampus)
    ) {
      setAssignError(
        `Không thể phân công giảng viên thuộc cơ sở khác (${chosenTeacher.campusName || chosenTeacher.campusId}) cho lớp thuộc cơ sở hiện tại.`
      );
      return;
    }

    setAssignBusy(true);
    setAssignError('');
    try {
      const res = await practiceService.assignTeacher(
        assignModalClass.classId,
        selectedTeacherForAssign,
        {
          teacherCampusId: chosenTeacher?.campusId || null,
          managerCampusId: !isGlobalRole ? assignedCampusId : null
        }
      );
      toast.success(
        res?.message || `Phân công giáo viên phụ trách cho lớp ${assignModalClass.name} thành công.`
      );
      setAssignModalClass(null);
      await loadCampusOperationalData();
    } catch (err) {
      const msg = err?.data?.error?.description || err?.message || 'Không thể phân công giáo viên.';
      setAssignError(msg);
      toast.error(msg);
    } finally {
      setAssignBusy(false);
    }
  };

  // Manual Student Enrollment / Overflow Handler (MGR_02, MGR_04, MGR_13)
  const handleEnrollOrTransferStudentSubmit = async (e) => {
    e.preventDefault();
    if (!enrollModalClass) return;
    if (!studentIdToEnroll.trim()) {
      toast.error('Vui lòng chọn hoặc nhập mã học sinh.');
      return;
    }
    setEnrollBusy(true);
    setEnrollResultNotice(null);
    try {
      const res = await practiceService.enrollOrTransferStudent(enrollModalClass.classId, {
        studentId: studentIdToEnroll.trim(),
        managerCampusId: !isGlobalRole ? assignedCampusId : null
      });
      setEnrollResultNotice(res);
      toast.success(res?.message || 'Đã cập nhật xếp lớp cho học sinh.');
      await loadCampusOperationalData();
    } catch (err) {
      const msg = err?.data?.error?.description || err?.message || 'Không thể xếp học sinh vào lớp.';
      toast.error(msg);
    } finally {
      setEnrollBusy(false);
    }
  };

  // Run 4-Domain x 3-Tier Matrix Placement (DryRun Preview vs Official Publish)
  const executeKMeansClustering = async (isDryRun = false) => {
    setClusterError('');

    if (!isGlobalRole && assignedCampusId && String(selectedCampus) !== String(assignedCampusId)) {
      const msg = '403 Access Denied - Bạn chỉ có quyền quản lý cơ sở được phân công.';
      setClusterError(msg);
      toast.error(msg);
      return;
    }

    const fPct = Number(foundationThresholdPct);
    const aPct = Number(advancedThresholdPct);
    if (!Number.isFinite(fPct) || fPct < 10 || fPct > 80) {
      const msg = 'Ngưỡng Cơ bản phải nằm trong khoảng từ 10% đến 80%.';
      setClusterError(msg);
      toast.error(msg);
      return;
    }
    if (!Number.isFinite(aPct) || aPct <= fPct || aPct > 95) {
      const msg = `Ngưỡng Nâng cao phải lớn hơn ngưỡng Cơ bản (${fPct}%) và không vượt quá 95%.`;
      setClusterError(msg);
      toast.error(msg);
      return;
    }

    setClusteringLoading(true);
    try {
      const res = await practiceService.autoClusterClasses(selectedCampus, 12, {
        minCapacity: 5,
        maxCapacity: 20,
        dryRun: isDryRun,
        managerCampusId: !isGlobalRole ? assignedCampusId : null,
        foundationThreshold: fPct / 100,
        advancedThreshold: aPct / 100,
        includeEmptyClasses,
        preserveExistingEnrollments
      });
      setClusterResult(res);
      toast.success(
        res?.message ||
          (isDryRun
            ? `Đã chạy mô phỏng ma trận ${res?.optimalK || 12} lớp (4 Miền × 3 Cấp bậc).`
            : `Đã xuất bản chính thức ${res?.optimalK || 12} lớp theo ma trận 4 Miền × 3 Cấp bậc.`)
      );
      if (!isDryRun) {
        await loadCampusOperationalData();
      }
    } catch (err) {
      const msg = err?.data?.error?.description || err?.message || 'Không thể chạy xếp lớp phân tầng.';
      setClusterError(msg);
      toast.error(msg);
    } finally {
      setClusteringLoading(false);
    }
  };

  const handleRunKMeansClustering = async (e) => {
    if (e) e.preventDefault();
    await executeKMeansClustering(true);
  };

  const handlePrefillSampleTerm = () => {
    const nextOrder = termsList.length + 1;
    setTermForm({
      code: `DOT${nextOrder}_2026`,
      name: `Đợt ${nextOrder} - Luyện Thi ĐGNL V-ACT Khóa Mùa Xuân 2026`,
      academicYear: '2026-2027',
      termOrder: nextOrder,
      startDate: '2026-02-01',
      endDate: '2026-06-30',
      status: 'ACTIVE'
    });
    setShowTermModal(true);
  };

  const handleFillSampleTermData = () => {
    const nextOrder = termsList.length + 1;
    setTermForm({
      code: `DOT${nextOrder}_2026`,
      name: `Đợt ${nextOrder} - Luyện Thi ĐGNL V-ACT Khóa Mùa Xuân 2026`,
      academicYear: '2026-2027',
      termOrder: nextOrder,
      startDate: '2026-02-01',
      endDate: '2026-06-30',
      status: 'ACTIVE'
    });
  };

  const handlePrefillSampleCourse = () => {
    const nextOrder = coursesList.length + 1;
    setCourseForm({
      code: `CRS_VACT_${String(nextOrder).padStart(2, '0')}`,
      name: `Khóa Luyện Thi ĐGNL Chuẩn Hóa 4 Miền (Đợt ${nextOrder})`,
      planType: 'STANDARD',
      durationWeeks: 14,
      totalSessions: 40,
      pricePerSession: 10000,
      tuitionFee: 400000,
      maxEnrollmentProgressPct: 30,
      progressOverridePct: '',
      maxClassSize: 20
    });
    setShowCourseModal(true);
  };

  const handleFillSampleCourseData = () => {
    const nextOrder = coursesList.length + 1;
    setCourseForm({
      code: `CRS_VACT_${String(nextOrder).padStart(2, '0')}`,
      name: `Khóa Luyện Thi ĐGNL Chuẩn Hóa 4 Miền (Đợt ${nextOrder})`,
      planType: 'STANDARD',
      durationWeeks: 14,
      totalSessions: 40,
      pricePerSession: 10000,
      tuitionFee: 400000,
      maxEnrollmentProgressPct: 30,
      progressOverridePct: '',
      maxClassSize: 20
    });
  };

  // Create Academic Term
  const handleCreateTermSubmit = async (e) => {
    e.preventDefault();
    if (!termForm.code.trim() || !termForm.name.trim() || !termForm.startDate || !termForm.endDate) {
      toast.error('Vui lòng điền đầy đủ Mã đợt, Tên đợt học, Ngày bắt đầu và Ngày kết thúc.');
      return;
    }
    setTermBusy(true);
    try {
      await practiceService.createAcademicTerm({
        campusId: selectedCampus,
        code: termForm.code.trim().toUpperCase(),
        name: termForm.name.trim(),
        academicYear: termForm.academicYear.trim(),
        termOrder: Number(termForm.termOrder || 1),
        startDate: termForm.startDate,
        endDate: termForm.endDate,
        status: termForm.status
      });
      toast.success(`Đã tạo đợt học "${termForm.name}" thành công.`);
      setShowTermModal(false);
      setTermForm({
        code: '',
        name: '',
        academicYear: '2026-2027',
        termOrder: termsList.length + 1,
        startDate: '',
        endDate: '',
        status: 'ACTIVE'
      });
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || 'Không thể tạo đợt học.');
    } finally {
      setTermBusy(false);
    }
  };

  const handleToggleTermStatus = async (term, nextStatus) => {
    try {
      await practiceService.updateAcademicTermStatus(term.termId, nextStatus);
      toast.success(`Đã cập nhật trạng thái đợt học "${term.name}" sang ${nextStatus}.`);
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái đợt học.');
    }
  };

  // Create / Update Course
  const handleOpenCreateCourse = () => {
    setEditingCourseId(null);
    setCourseForm({
      code: '',
      name: '',
      planType: 'STANDARD',
      durationWeeks: 14,
      totalSessions: 40,
      pricePerSession: 10000,
      tuitionFee: 400000,
      maxEnrollmentProgressPct: 30,
      progressOverridePct: '',
      maxClassSize: 20
    });
    setShowCourseModal(true);
  };

  const handleOpenEditCourse = (crs) => {
    setEditingCourseId(crs.courseId);
    const totalSessions = Number(crs.totalSessions || 40);
    const pricePerSession = resolveConsistentPricePerSession(crs.tuitionFee, crs.pricePerSession, totalSessions);
    const tuitionFee =
      crs.tuitionFee !== null && crs.tuitionFee !== undefined
        ? Number(crs.tuitionFee)
        : computeCourseTuitionTotal(totalSessions, pricePerSession);
    setCourseForm({
      code: crs.code || '',
      name: crs.name || '',
      planType: crs.planType || 'STANDARD',
      durationWeeks: crs.durationWeeks || 12,
      totalSessions,
      pricePerSession,
      tuitionFee,
      maxEnrollmentProgressPct: Number(crs.maxEnrollmentProgressPct || 30),
      progressOverridePct: crs.progressOverridePct !== null && crs.progressOverridePct !== undefined ? String(crs.progressOverridePct) : '',
      maxClassSize: crs.maxClassSize || 20
    });
    setShowCourseModal(true);
  };

  const handleDeleteCourse = async (crs) => {
    if (!window.confirm(`Bạn có chắc muốn xóa khóa học "${crs.name}" (${crs.code}) không?`)) {
      return;
    }
    try {
      const msg = await practiceService.deleteCourse(crs.courseId);
      toast.success(typeof msg === 'string' ? msg : `Đã xóa khóa học "${crs.name}".`);
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || 'Không thể xóa khóa học.');
    }
  };

  const handleCreateCourseSubmit = async (e) => {
    e.preventDefault();
    if (!courseForm.code.trim() || !courseForm.name.trim()) {
      toast.error('Vui lòng nhập Mã khóa học và Tên khóa học.');
      return;
    }
    setCourseBusy(true);
    try {
      const totalSessions = Math.max(1, Number(courseForm.totalSessions || 40));
      const hasTuitionInput = String(courseForm.tuitionFee ?? '').trim() !== '';
      const hasUnitInput = String(courseForm.pricePerSession ?? '').trim() !== '';
      const parsedUnit = hasUnitInput
        ? Math.max(0, Number(courseForm.pricePerSession))
        : (hasTuitionInput ? computeCoursePricePerSession(courseForm.tuitionFee, totalSessions) : 10000);
      const parsedTuition = hasTuitionInput
        ? Math.max(0, Number(courseForm.tuitionFee))
        : computeCourseTuitionTotal(totalSessions, parsedUnit);
      const pricePerSession =
        parsedTuition === 0 ? 0 : resolveConsistentPricePerSession(parsedTuition, parsedUnit, totalSessions);
      const tuitionFee = parsedTuition;
      const parsedOverride = String(courseForm.progressOverridePct ?? '').trim();
      const hasOverride = parsedOverride !== '';

      if (editingCourseId) {
        await practiceService.updateCourse(editingCourseId, {
          code: courseForm.code.trim().toUpperCase(),
          name: courseForm.name.trim(),
          planType: courseForm.planType,
          durationWeeks: Number(courseForm.durationWeeks || 12),
          totalSessions,
          pricePerSession,
          tuitionFee,
          maxEnrollmentProgressPct: Number(courseForm.maxEnrollmentProgressPct || 30),
          progressOverridePct: hasOverride ? Number(parsedOverride) : null,
          clearProgressOverride: !hasOverride,
          maxClassSize: Math.min(20, Math.max(5, Number(courseForm.maxClassSize || 20)))
        });
        toast.success(`Đã cập nhật khóa học "${courseForm.name}" thành công.`);
      } else {
        await practiceService.createCourse({
          campusId: selectedCampus,
          code: courseForm.code.trim().toUpperCase(),
          name: courseForm.name.trim(),
          planType: courseForm.planType,
          durationWeeks: Number(courseForm.durationWeeks || 12),
          totalSessions,
          pricePerSession,
          tuitionFee,
          maxEnrollmentProgressPct: Number(courseForm.maxEnrollmentProgressPct || 30),
          progressOverridePct: hasOverride ? Number(parsedOverride) : null,
          maxClassSize: Math.min(20, Math.max(5, Number(courseForm.maxClassSize || 20)))
        });
        toast.success(`Đã tạo khóa học "${courseForm.name}" thành công.`);
      }
      setShowCourseModal(false);
      setEditingCourseId(null);
      setCourseForm({
        code: '',
        name: '',
        planType: 'STANDARD',
        durationWeeks: 14,
        totalSessions: 40,
        pricePerSession: 10000,
        tuitionFee: 400000,
        maxEnrollmentProgressPct: 30,
        progressOverridePct: '',
        maxClassSize: 20
      });
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || (editingCourseId ? 'Không thể cập nhật khóa học.' : 'Không thể tạo khóa học.'));
    } finally {
      setCourseBusy(false);
    }
  };

  // Open Create Class Modal with intelligent room suggestion
  const handleOpenCreateClassModal = () => {
    const usedRoomsAtMonEvening = (mergedClasses || [])
      .flatMap((c) => (c.weeklySchedules || []))
      .filter(
        (s) =>
          Number(s.dayOfWeek) === 1 &&
          String(s.startTime).slice(0, 5) < '20:00' &&
          '18:00' < String(s.endTime).slice(0, 5)
      )
      .map((s) => (s.room || '').trim());
    const candidateRooms = ['P.301', 'P.302', 'P.303', 'P.304', 'P.305', 'Lab 01', 'Lab 02'];
    const freeRoom = candidateRooms.find((r) => !usedRoomsAtMonEvening.includes(r)) || 'P.302';
    setClassForm((prev) => ({
      ...prev,
      dayOfWeek: 1,
      startTime: '18:00',
      endTime: '20:00',
      room: freeRoom
    }));
    setShowCreateClassModal(true);
  };

  // Create Class with Weekly Schedule
  const handleCreateClassSubmit = async (e) => {
    e.preventDefault();
    if (!classForm.name.trim()) {
      toast.error('Vui lòng nhập tên lớp học.');
      return;
    }
    if (createClassConflict) {
      toast.error(createClassConflict.message);
      return;
    }
    const cap = Number(classForm.maxCapacity || 20);
    if (cap < 5 || cap > 20) {
      toast.error('Trần sĩ số lớp học bắt buộc từ 5 đến tối đa 20 học sinh/lớp.');
      return;
    }
    setCreateClassBusy(true);
    try {
      await practiceService.createClassWithSchedule({
        campusId: selectedCampus,
        termId: classForm.termId || null,
        courseId: classForm.courseId || null,
        name: classForm.name.trim(),
        teacherId: classForm.teacherId || null,
        classType: Number(classForm.classType || 0),
        focusDomain: classForm.focusDomain || null,
        maxCapacity: cap,
        weeklySchedules: [
          {
            dayOfWeek: Number(classForm.dayOfWeek),
            slotNo: Number(classForm.slotNo || 1),
            startTime: `${classForm.startTime}:00`,
            endTime: `${classForm.endTime}:00`,
            room: classForm.room.trim() || 'P.301'
          }
        ],
        autoGenerateSessions: true
      });
      toast.success(`Đã mở lớp "${classForm.name}" và khởi tạo lịch học thành công.`);
      setShowCreateClassModal(false);
      setClassForm((prev) => ({ ...prev, name: '' }));
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || 'Không thể mở lớp học mới.');
    } finally {
      setCreateClassBusy(false);
    }
  };

  // Open Class Schedule & Sessions Modal
  const handleOpenScheduleModal = async (cls) => {
    setScheduleModalClass(cls);
    setEditingSlotIdx(null);
    setSessionsLoading(true);

    // Smart default for scheduleSlotForm: select next available day & free room
    const currentClassSchedules = Array.isArray(cls.weeklySchedules) ? cls.weeklySchedules : [];
    const existingDays = currentClassSchedules.map((s) => Number(s.dayOfWeek));
    const nextDay = [1, 2, 3, 4, 5, 6].find((d) => !existingDays.includes(d)) || 3;

    const usedRooms = (mergedClasses || [])
      .flatMap((c) => (c.weeklySchedules || []))
      .filter((s) => Number(s.dayOfWeek) === nextDay)
      .map((s) => (s.room || '').trim());
    const candidateRooms = ['P.301', 'P.302', 'P.303', 'P.304', 'P.305', 'Lab 01', 'Lab 02'];
    const freeRoom = candidateRooms.find((r) => !usedRooms.includes(r)) || 'P.302';

    setScheduleSlotForm({
      dayOfWeek: nextDay,
      slotNo: 1,
      startTime: '18:00',
      endTime: '20:00',
      room: freeRoom
    });

    try {
      const sessions = await practiceService.getClassSessions(cls.classId);
      setClassSessions(Array.isArray(sessions) ? sessions : []);
    } catch {
      setClassSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  };

  const handleStartEditSlot = (slot, idx) => {
    setEditingSlotIdx(idx);
    setScheduleSlotForm({
      dayOfWeek: Number(slot.dayOfWeek),
      slotNo: Number(slot.slotNo || slot.slotNumber || 1),
      startTime: String(slot.startTime || '').slice(0, 5),
      endTime: String(slot.endTime || '').slice(0, 5),
      room: slot.room || 'P.302'
    });
  };

  const handleCancelEditSlot = () => {
    setEditingSlotIdx(null);
    setScheduleSlotForm({
      dayOfWeek: 1,
      slotNo: 1,
      startTime: '18:00',
      endTime: '20:00',
      room: 'P.302'
    });
  };

  const handleDeleteWeeklySlot = async (idxToDelete) => {
    if (!scheduleModalClass) return;
    const existingSlots = (scheduleModalClass.weeklySchedules || []).map((s) => ({
      dayOfWeek: Number(s.dayOfWeek),
      slotNo: Number(s.slotNo || s.slotNumber || 1),
      startTime: String(s.startTime).length === 5 ? `${s.startTime}:00` : String(s.startTime),
      endTime: String(s.endTime).length === 5 ? `${s.endTime}:00` : String(s.endTime),
      room: s.room || 'P.301'
    }));

    const finalSlots = existingSlots.filter((_, idx) => idx !== idxToDelete);
    if (finalSlots.length === 0) {
      toast.error('Lớp học cần có ít nhất 1 ca học trong tuần.');
      return;
    }

    setScheduleSaving(true);
    try {
      await practiceService.saveClassWeeklySchedules(scheduleModalClass.classId, {
        slots: finalSlots,
        regenerateFutureSessions: true
      });
      await practiceService.generateClassSessions(scheduleModalClass.classId, {});
      toast.success('Đã xóa ca học thành công.');
      setEditingSlotIdx(null);
      setScheduleModalClass((prev) => ({
        ...prev,
        weeklySchedules: finalSlots,
        scheduleSummary: formatWeeklyScheduleSummary(finalSlots)
      }));
      const updatedSessions = await practiceService.getClassSessions(scheduleModalClass.classId);
      setClassSessions(Array.isArray(updatedSessions) ? updatedSessions : []);
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || 'Không thể xóa ca học.');
    } finally {
      setScheduleSaving(false);
    }
  };

  const handleSaveWeeklySlotAndGenerate = async (e) => {
    e.preventDefault();
    if (!scheduleModalClass) return;
    if (scheduleSlotConflict) {
      toast.error(scheduleSlotConflict.message);
      return;
    }
    setScheduleSaving(true);
    try {
      const existingSlots = (scheduleModalClass.weeklySchedules || []).map((s) => ({
        dayOfWeek: Number(s.dayOfWeek),
        slotNo: Number(s.slotNo || s.slotNumber || 1),
        startTime: String(s.startTime).length === 5 ? `${s.startTime}:00` : String(s.startTime),
        endTime: String(s.endTime).length === 5 ? `${s.endTime}:00` : String(s.endTime),
        room: s.room || 'P.301'
      }));

      const newOrUpdatedSlot = {
        dayOfWeek: Number(scheduleSlotForm.dayOfWeek),
        slotNo: Number(scheduleSlotForm.slotNo || 1),
        startTime: String(scheduleSlotForm.startTime).length === 5 ? `${scheduleSlotForm.startTime}:00` : String(scheduleSlotForm.startTime),
        endTime: String(scheduleSlotForm.endTime).length === 5 ? `${scheduleSlotForm.endTime}:00` : String(scheduleSlotForm.endTime),
        room: scheduleSlotForm.room.trim() || 'P.302'
      };

      let finalSlots = [];
      if (editingSlotIdx !== null && editingSlotIdx >= 0 && editingSlotIdx < existingSlots.length) {
        // Replacing the slot being edited
        finalSlots = existingSlots.map((s, idx) => (idx === editingSlotIdx ? newOrUpdatedSlot : s));
      } else {
        // Adding a new slot
        finalSlots = [...existingSlots, newOrUpdatedSlot];
      }

      await practiceService.saveClassWeeklySchedules(scheduleModalClass.classId, {
        slots: finalSlots,
        regenerateFutureSessions: true
      });
      await practiceService.generateClassSessions(scheduleModalClass.classId, {});
      toast.success(
        editingSlotIdx !== null
          ? 'Đã cập nhật ca học thành công.'
          : 'Đã thêm ca học trong tuần và đồng bộ buổi học Offline.'
      );
      setEditingSlotIdx(null);
      setScheduleModalClass((prev) => ({
        ...prev,
        weeklySchedules: finalSlots,
        scheduleSummary: formatWeeklyScheduleSummary(finalSlots)
      }));
      const updatedSessions = await practiceService.getClassSessions(scheduleModalClass.classId);
      setClassSessions(Array.isArray(updatedSessions) ? updatedSessions : []);
      await loadCampusOperationalData();
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật lịch học.');
    } finally {
      setScheduleSaving(false);
    }
  };

  const resolveClassRiskLevel = (cls) => {
    const masteries = cls.domainMasteries || [];
    if (cls.focusDomain) {
      const target = masteries.find((m) => m.domainCode === cls.focusDomain);
      if (target) {
        const avgPct = normalizeMasteryPct(target.averagePlt ?? 0);
        const weakPct = normalizeMasteryPct(target.strugglingRate ?? 0);
        if (avgPct < 50 || weakPct > 20) return 'HIGH_RISK';
        if (avgPct < 75 || weakPct > 10) return 'MEDIUM_RISK';
        return 'STABLE';
      }
    }
    const hasHighRed = masteries.some((m) => normalizeMasteryPct(m.strugglingRate) > 20);
    if (cls.overallRiskLevel === 'HIGH_RISK' || hasHighRed) return 'HIGH_RISK';
    if (cls.overallRiskLevel === 'MEDIUM_RISK') return 'MEDIUM_RISK';
    return 'STABLE';
  };

  const operationalStats = useMemo(() => {
    let highRisk = 0;
    let mediumRisk = 0;
    let stable = 0;
    let missingOps = 0;
    let full = 0;
    for (const cls of mergedClasses) {
      const level = resolveClassRiskLevel(cls);
      if (level === 'HIGH_RISK') highRisk++;
      else if (level === 'MEDIUM_RISK') mediumRisk++;
      else stable++;
      const noSchedule = !cls.scheduleSummary || /chưa xếp lịch/i.test(cls.scheduleSummary);
      const lowCap = Number(cls.studentCount || 0) < 5;
      if (noSchedule || lowCap) missingOps++;
      if (cls.studentCount >= cls.maxCapacity) full++;
    }
    return { highRisk, mediumRisk, stable, missingOps, full };
  }, [mergedClasses]);

  const dashboardTableClasses = useMemo(() => {
    const q = dashboardSearch.trim().toLowerCase();
    return filteredClasses.filter((cls) => {
      if (dashboardQuickFilter === 'HIGH_RISK') {
        if (resolveClassRiskLevel(cls) !== 'HIGH_RISK') return false;
      } else if (dashboardQuickFilter === 'MISSING_OPS') {
        const noSchedule = !cls.scheduleSummary || /chưa xếp lịch/i.test(cls.scheduleSummary);
        const lowCap = Number(cls.studentCount || 0) < 5;
        if (!noSchedule && !lowCap) return false;
      } else if (dashboardQuickFilter === 'FULL') {
        if (cls.studentCount < cls.maxCapacity) return false;
      }
      if (q) {
        const hay = `${cls.name || ''} ${cls.teacherName || ''} ${cls.termName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filteredClasses, dashboardQuickFilter, dashboardSearch]);

  const formatCompactSchedule = (summary, weeklySchedules = null) => {
    const grouped = groupWeeklySchedules(weeklySchedules, summary);
    if (grouped.length === 0) return 'Chưa xếp lịch';
    return grouped
      .map((g) => [g.daysText, g.time, g.room].filter(Boolean).join(' · '))
      .join(' | ');
  };

  const domainAverageLookup = useMemo(() => {
    const map = new Map();
    (campusHeatmap?.domainAverages || []).forEach((dom) => {
      map.set(dom.domainCode, {
        ...dom,
        pct: normalizeMasteryPct(dom.averageMastery)
      });
    });
    return map;
  }, [campusHeatmap?.domainAverages]);

  const activeTeachersCount = useMemo(
    () => campusTeachers.filter((t) => t.activeClasses > 0).length,
    [campusTeachers]
  );

  const avgStudentsPerClass =
    mergedClasses.length > 0 ? Math.round(totalCampusStudents / mergedClasses.length) : 0;

  return (
    <div ref={dashboardRootRef} className="space-y-6 w-full pb-12 [overflow-anchor:none]">
      {/* Compact Context Bar for tabs without an integrated masthead (no duplicate page header!) */}
      {resolvedSection !== 'dashboard' &&
        resolvedSection !== 'classes_schedule' &&
        resolvedSection !== 'escalations' &&
        resolvedSection !== 'clustering' && (
        <div className="rounded-2xl border-2 border-slate-300/95 bg-white px-4 py-3 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.14),0_4px_12px_-4px_rgba(15,23,42,0.07)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-800 min-w-0">
            <span className="w-7 h-7 rounded-lg border-2 border-slate-200 bg-slate-50 text-slate-700 inline-flex items-center justify-center shrink-0">
              <Building2 className="w-3.5 h-3.5" />
            </span>
            <span className="truncate max-w-[360px]" title={currentCampusName}>
              {currentCampusName || 'Đang tải thông tin cơ sở...'}
            </span>
            {!isGlobalRole && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border-2 border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-600">
                <Lock className="w-3 h-3 text-slate-500" />
                <span>Cố định theo quyền cơ sở</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isGlobalRole && (
              <select
                value={selectedCampus}
                onChange={(e) => handleCampusSelectChange(e.target.value)}
                aria-label="Chọn cơ sở điều phối"
                className="h-9 px-3 rounded-xl border-2 border-slate-300/95 bg-white text-xs font-semibold text-slate-900 shadow-[0_4px_12px_-4px_rgba(15,23,42,0.10)] focus:outline-none focus:border-blue-600 cursor-pointer max-w-[240px]"
              >
                {campusesList.length === 0 && <option value="">Đang tải danh sách cơ sở...</option>}
                {campusesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.code ? `(${c.code})` : ''}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={loadCampusOperationalData}
              disabled={loadingData}
              className="h-9 px-3.5 rounded-xl border-2 border-slate-300/95 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_-4px_rgba(15,23,42,0.10)] cursor-pointer disabled:opacity-50 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-700 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile-only Section Switcher (Desktop already uses Sidebar) */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'dashboard', label: 'Tổng quan' },
          { id: 'classes_schedule', label: 'Lớp & Lịch học' },
          { id: 'clustering', label: 'Xếp lớp 4×3' },
          { id: 'escalations', label: 'Cảnh báo Cấp 3' }
        ].map((tab) => {
          const isActive = resolvedSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectSection(tab.id)}
              className={`h-9 px-3.5 rounded-xl border-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-all shadow-[0_4px_10px_-4px_rgba(15,23,42,0.10)] ${
                isActive
                  ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                  : 'bg-white border-slate-300/95 text-slate-700 hover:bg-blue-50/70 hover:border-blue-500'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: TỔNG QUAN & ĐỐI SÁNH CHẤT LƯỢNG CƠ SỞ (MGR_16, MGR_18, MGR_21) */}
      {/* ========================================================================= */}
      {resolvedSection === 'dashboard' && (() => {
        const ringRadius = 39;
        const ringCircumference = 2 * Math.PI * ringRadius;
        const totalClassesCount = mergedClasses.length;
        const stableShare =
          totalClassesCount > 0 ? Math.round((operationalStats.stable / totalClassesCount) * 100) : 0;
        const mediumShare =
          totalClassesCount > 0 ? Math.round((operationalStats.mediumRisk / totalClassesCount) * 100) : 0;
        const highShare =
          totalClassesCount > 0 ? Math.max(0, 100 - stableShare - mediumShare) : 0;
        const segHighLen = totalClassesCount > 0 ? (stableShare / 100) * ringCircumference : 0;
        const segMidLen = totalClassesCount > 0 ? (mediumShare / 100) * ringCircumference : 0;
        const segLowLen = totalClassesCount > 0 ? (highShare / 100) * ringCircumference : 0;

        const masteryTierBadge =
          overallCampusMasteryPct === 0
            ? { label: 'Chưa có dữ liệu', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
            : overallCampusMasteryPct < 50
              ? { label: 'Cần ôn nền', cls: 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]' }
              : overallCampusMasteryPct < 75
                ? { label: 'Đang tiến bộ', cls: 'bg-[#FBF3DA] text-[#73420A] border-[#EAD494]' }
                : { label: 'Đạt chuẩn', cls: 'bg-[#E2F3EC] text-[#0E5138] border-[#B4DFCE]' };

        return (
        <div className="space-y-6">
          {/* 1. Unified 3-Zone Architectural Masthead (Same clean style as Teacher Monitoring Dashboard) */}
          <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
            {/* Upper 2-Zone Deck */}
            <div className="flex flex-col xl:flex-row">
              {/* Left Zone: Compact KPI Strip + Primary Actions (Zero duplicate page header / campus pill) */}
              <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                <div className="space-y-3.5">
                  {isGlobalRole && (
                    <select
                      value={selectedCampus}
                      onChange={(e) => handleCampusSelectChange(e.target.value)}
                      aria-label="Chọn cơ sở điều phối"
                      className="h-9 px-3 rounded-xl border-2 border-slate-300/95 bg-white text-xs font-extrabold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer max-w-[320px]"
                    >
                      {campusesList.length === 0 && <option value="">Đang tải danh sách cơ sở...</option>}
                      {campusesList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.code ? `(${c.code})` : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="grid grid-cols-3 divide-x-2 divide-slate-200/85">
                    <div className="pr-4 sm:pr-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                        <span>Học viên</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                        {totalCampusStudents}
                      </div>
                      <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                        TB {avgStudentsPerClass}/20 HS·lớp
                      </div>
                    </div>

                    <div className="px-4 sm:px-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-700 shrink-0" />
                        <span>Lớp vận hành</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                        {mergedClasses.length}
                      </div>
                      <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                        {termsList.length} đợt · {coursesList.length} khóa
                      </div>
                    </div>

                    <div className="pl-4 sm:pl-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                        <span>Giảng viên</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-0.5 font-mono tabular-nums leading-none">
                        <span className="text-[32px] sm:text-[34px] font-black tracking-tight text-blue-700">
                          {activeTeachersCount}
                        </span>
                        <span className="text-lg font-extrabold text-slate-400">
                          /{campusTeachers.length}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="w-12 h-1.5 rounded-full bg-slate-200 overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full bg-blue-700"
                            style={{
                              width: `${campusTeachers.length > 0 ? Math.round((activeTeachersCount / campusTeachers.length) * 100) : 0}%`
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-500 truncate">Đang dạy</span>
                      </div>
                    </div>
                  </div>

                  <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    Giám sát độ làm chủ 4 miền ĐGNL, sĩ số lớp học và phát hiện sớm các lớp nguy cơ cao để điều phối giảng viên kịp thời.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportCampusReport}
                    className="inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 border-2 border-blue-700 hover:border-blue-800 text-white font-extrabold text-xs shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)] transition-all hover:-translate-y-[1px] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Xuất Báo Cáo (.csv)</span>
                  </button>

                  <button
                    type="button"
                    onClick={loadCampusOperationalData}
                    disabled={loadingData}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-blue-50/80 border-2 border-slate-300/95 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50"
                    title="Làm mới dữ liệu vận hành cơ sở"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-slate-700 ${loadingData ? 'animate-spin' : ''}`} />
                    <span>{loadingData ? 'Đang cập nhật...' : 'Làm Mới Dữ Liệu'}</span>
                  </button>
                </div>
              </div>

              {/* Zone 2: Simple White Color-Coded SVG Ring Cockpit */}
              <div className="xl:w-[495px] shrink-0 bg-white px-5 py-5 lg:px-6 flex flex-col sm:flex-row items-center gap-6">
                {/* 144px Multi-Segment Precision SVG Ring */}
                <div className="relative w-[144px] h-[144px] shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                    <circle
                      cx="50"
                      cy="50"
                      r="46.5"
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth="1.1"
                      strokeDasharray="2 4.5"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="9.5"
                    />
                    {segHighLen > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="#137A55"
                        strokeWidth="9.5"
                        strokeDasharray={`${segHighLen} ${ringCircumference}`}
                        strokeDashoffset={0}
                        className="transition-all duration-700 ease-out"
                      />
                    )}
                    {segMidLen > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="#D49A2A"
                        strokeWidth="9.5"
                        strokeDasharray={`${segMidLen} ${ringCircumference}`}
                        strokeDashoffset={-segHighLen}
                        className="transition-all duration-700 ease-out"
                      />
                    )}
                    {segLowLen > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="#C83E3B"
                        strokeWidth="9.5"
                        strokeDasharray={`${segLowLen} ${ringCircumference}`}
                        strokeDashoffset={-(segHighLen + segMidLen)}
                        className="transition-all duration-700 ease-out"
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-[28px] font-black tracking-tight text-slate-900 tabular-nums leading-none">
                      {overallCampusMasteryPct}%
                    </span>
                    <span className="mt-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-extrabold font-mono text-slate-700 tabular-nums leading-none">
                      {totalCampusStudents} HS
                    </span>
                  </div>
                </div>

                {/* Right: Campus Summary + 3 Simple Signal Rows */}
                <div className="flex-1 w-full min-w-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">
                        Độ làm chủ 4 miền TB
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {campusTeachers.length} giảng viên · {activeTeachersCount} đang đứng lớp
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${masteryTierBadge.cls}`}>
                      {masteryTierBadge.label}
                    </span>
                  </div>

                  {/* 3 Clean Color-Keyed Operational Rows */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#E2F3EC]/70 border border-[#B4DFCE] text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#137A55] shrink-0" />
                        <span className="whitespace-nowrap">Sĩ số &amp; GV</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#0E5138] tabular-nums shrink-0 whitespace-nowrap">
                        TB {avgStudentsPerClass}/20 HS · {activeTeachersCount}/{campusTeachers.length} GV
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (operationalStats.missingOps > 0) {
                          setDashboardQuickFilter((prev) => (prev === 'MISSING_OPS' ? 'ALL' : 'MISSING_OPS'));
                          setDashboardPage(1);
                        }
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all ${
                        operationalStats.missingOps > 0 ? 'cursor-pointer' : 'cursor-default'
                      } ${
                        dashboardQuickFilter === 'MISSING_OPS'
                          ? 'bg-[#FBF3DA] border-[#D49A2A] ring-2 ring-[#D49A2A]/25'
                          : 'bg-[#FBF3DA]/65 hover:bg-[#FBF3DA] border-[#EAD494]/90'
                      }`}
                      title={operationalStats.missingOps > 0 ? 'Bấm để lọc nhanh lớp thiếu lịch / dưới 5 HS' : undefined}
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D49A2A] shrink-0" />
                        <span className="truncate">Lớp vận hành</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#73420A] tabular-nums shrink-0">
                        {operationalStats.missingOps > 0
                          ? `${operationalStats.missingOps} thiếu lịch / <5 HS`
                          : `${mergedClasses.length} lớp · ${operationalStats.full} đầy`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDashboardQuickFilter((prev) => (prev === 'HIGH_RISK' ? 'ALL' : 'HIGH_RISK'));
                        setDashboardPage(1);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        dashboardQuickFilter === 'HIGH_RISK'
                          ? 'bg-[#FCE3E1] border-[#C83E3B] ring-2 ring-[#C83E3B]/20'
                          : 'bg-[#FCE3E1]/60 hover:bg-[#FCE3E1] border-[#EEACA8]'
                      }`}
                      title="Bấm để lọc nhanh danh sách lớp nguy cơ cao"
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#C83E3B] shrink-0" />
                        <span className="truncate">Nguy cơ cao</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#8C1922] tabular-nums shrink-0">
                        {operationalStats.highRisk}/{mergedClasses.length} lớp
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Integrated 4-Domain Tactile Filter Dock (3-tier: <50% Đỏ · 50–74% Vàng · >=75% Xanh lá) */}
            <div className="border-t-2 border-slate-200/90 bg-slate-100/80 px-4 sm:px-5 lg:px-6 py-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {DOMAIN_ORDER.map((dom) => {
                  const entry = domainAverageLookup.get(dom.code);
                  const pct = entry?.pct ?? 0;
                  const displayName = entry?.domainName || dom.name;
                  const isSelected = filterDomainCode === dom.code;
                  const tier =
                    pct < 50
                      ? {
                          bar: 'bg-[#C83E3B]',
                          text: 'text-[#8C1922]',
                          dot: 'bg-[#C83E3B]',
                          border: 'border-[#EEACA8] hover:border-[#C83E3B]'
                        }
                      : pct < 75
                        ? {
                            bar: 'bg-[#D49A2A]',
                            text: 'text-[#73420A]',
                            dot: 'bg-[#D49A2A]',
                            border: 'border-[#EAD494] hover:border-[#D49A2A]'
                          }
                        : {
                            bar: 'bg-[#137A55]',
                            text: 'text-[#0E5138]',
                            dot: 'bg-[#137A55]',
                            border: 'border-[#B4DFCE] hover:border-[#137A55]'
                          };

                  return (
                    <button
                      key={dom.code}
                      type="button"
                      onClick={() => {
                        setFilterDomainCode((prev) => (prev === dom.code ? 'ALL' : dom.code));
                        setDashboardPage(1);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-blue-700 text-white border-blue-700 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                          : `bg-white text-slate-800 ${tier.border} shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)]`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isSelected ? 'bg-white' : tier.dot
                            }`}
                          />
                          <span className={`font-extrabold truncate ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                            {displayName}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-sm font-black tabular-nums shrink-0 ${
                            isSelected ? 'text-white' : tier.text
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div
                        className={`w-full h-2 rounded-full overflow-hidden ${
                          isSelected ? 'bg-blue-900/50' : 'bg-slate-200/90'
                        }`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isSelected ? 'bg-white' : tier.bar
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Comparative Class Quality Data Table (Teacher-matched 2px frame, zero overflow, crisp thermal focus tiles & pagination) */}
          {(() => {
            const totalDashboardPages = Math.max(
              1,
              Math.ceil(dashboardTableClasses.length / DASHBOARD_CLASSES_PER_PAGE)
            );
            const safeDashboardPage = Math.min(dashboardPage, totalDashboardPages);
            const pageStart = (safeDashboardPage - 1) * DASHBOARD_CLASSES_PER_PAGE;
            const paginatedDashboardClasses = dashboardTableClasses.slice(
              pageStart,
              pageStart + DASHBOARD_CLASSES_PER_PAGE
            );
            const displayStart = dashboardTableClasses.length === 0 ? 0 : pageStart + 1;
            const displayEnd = Math.min(
              pageStart + DASHBOARD_CLASSES_PER_PAGE,
              dashboardTableClasses.length
            );
            const hasActiveDashboardFilters = Boolean(
              dashboardSearch.trim() ||
                dashboardQuickFilter !== 'ALL' ||
                filterTermId !== 'ALL' ||
                filterCourseId !== 'ALL' ||
                filterDomainCode !== 'ALL' ||
                filterTeacherId !== 'ALL'
            );

            const termOptions = [
              { value: 'ALL', label: `Tất cả Đợt học (${termsList.length})` },
              ...termsList.map((t) => {
                const cleanName = String(t.name || '').replace(/—/g, '·').trim();
                const yearSuffix =
                  t.academicYear && !cleanName.includes(String(t.academicYear))
                    ? ` (${t.academicYear})`
                    : '';
                return { value: t.termId, label: `${cleanName}${yearSuffix}` };
              })
            ];

            const courseOptions = [
              { value: 'ALL', label: `Tất cả Khóa học (${coursesList.length})` },
              ...coursesList.map((c) => ({
                value: c.courseId,
                label: c.code ? `${c.name} (${c.code})` : c.name
              }))
            ];

            const domainOptions = [
              { value: 'ALL', label: 'Tất cả 4 Miền ĐGNL' },
              ...DOMAIN_ORDER.map((d) => ({ value: d.code, label: d.name }))
            ];

            const teacherOptions = [
              { value: 'ALL', label: `Tất cả Giảng viên (${campusTeachers.length})` },
              ...campusTeachers.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.activeClasses} lớp)`
              }))
            ];

            return (
          <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)]">
            {/* Table Header & Segmented Quick Filters */}
            <div className="px-5 py-4 border-b-2 border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                    Đối sánh chất lượng lớp học trong cơ sở
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300/80 text-slate-800 text-[11px] font-bold font-mono tabular-nums">
                    {dashboardTableClasses.length}/{mergedClasses.length} lớp
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600 mt-0.5">
                  Ô đóng khung thể hiện miền chuyên môn của lớp · Dễ dàng đối sánh tỷ lệ làm chủ và nhóm học sinh yếu.
                </p>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border-2 border-slate-300/90 bg-slate-100 shadow-[0_4px_12px_-4px_rgba(15,23,42,0.10)] w-fit">
                {[
                  { key: 'ALL', label: `Tất cả (${filteredClasses.length})` },
                  { key: 'HIGH_RISK', label: `Nguy cơ cao (${operationalStats.highRisk})`, danger: true },
                  { key: 'MISSING_OPS', label: `Thiếu lịch/GV (${operationalStats.missingOps})` },
                  { key: 'FULL', label: `Đầy sĩ số (${operationalStats.full})` }
                ].map((opt) => {
                  const active = dashboardQuickFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setDashboardQuickFilter(opt.key);
                        setDashboardPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer transition-all tabular-nums ${
                        active
                          ? opt.danger
                            ? 'bg-[#8C1922] text-white shadow-xs'
                            : 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Zero-Overflow 2px-Bordered Filter Toolbar */}
            <div className="px-5 py-3.5 border-b-2 border-slate-200 bg-slate-50/75 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <div className="relative min-w-0">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={dashboardSearch}
                    onChange={(e) => {
                      setDashboardSearch(e.target.value);
                      setDashboardPage(1);
                    }}
                    placeholder="Tìm tên lớp, giảng viên..."
                    className="w-full h-10 pl-8.5 pr-8 rounded-xl border-2 border-slate-300/90 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 transition-colors"
                  />
                  {dashboardSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setDashboardSearch('');
                        setDashboardPage(1);
                      }}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <CompactFilterSelect
                  ariaLabel="Lọc theo Đợt học"
                  value={filterTermId}
                  options={termOptions}
                  onChange={(val) => {
                    setFilterTermId(val);
                    setDashboardPage(1);
                  }}
                />

                <CompactFilterSelect
                  ariaLabel="Lọc theo Khóa học"
                  value={filterCourseId}
                  options={courseOptions}
                  onChange={(val) => {
                    setFilterCourseId(val);
                    setDashboardPage(1);
                  }}
                />

                <CompactFilterSelect
                  ariaLabel="Lọc theo Miền năng lực"
                  value={filterDomainCode}
                  options={domainOptions}
                  onChange={(val) => {
                    setFilterDomainCode(val);
                    setDashboardPage(1);
                  }}
                />

                <CompactFilterSelect
                  ariaLabel="Lọc theo Giảng viên"
                  value={filterTeacherId}
                  options={teacherOptions}
                  align="right"
                  onChange={(val) => {
                    setFilterTeacherId(val);
                    setDashboardPage(1);
                  }}
                />
              </div>

              {hasActiveDashboardFilters && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDashboardSearch('');
                      setDashboardQuickFilter('ALL');
                      setFilterTermId('ALL');
                      setFilterCourseId('ALL');
                      setFilterDomainCode('ALL');
                      setFilterTeacherId('ALL');
                      setDashboardPage(1);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:border-blue-500 hover:text-blue-700 text-[11px] font-bold text-slate-700 cursor-pointer transition-colors"
                  >
                    <X className="w-3 h-3" />
                    <span>Xóa bộ lọc đang chọn</span>
                  </button>
                </div>
              )}
            </div>

            {/* Clean Architectural Data Table (Fixed min-height + overflow-anchor:none prevents layout jump on page switch) */}
            <div className="overflow-x-auto min-h-[526px] [overflow-anchor:none]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider text-slate-700">
                    <th className="py-3.5 px-4 font-extrabold min-w-[265px]">Lớp học &amp; Giảng viên</th>
                    <th className="py-3.5 px-3 font-extrabold text-center min-w-[96px]">Sĩ số</th>
                    {DOMAIN_ORDER.filter(
                      (d) => filterDomainCode === 'ALL' || d.code === filterDomainCode
                    ).map((d) => (
                      <th key={d.code} className="py-3.5 px-2.5 font-extrabold text-center min-w-[106px]">
                        {d.short}
                      </th>
                    ))}
                    <th className="py-3.5 px-3 font-extrabold text-center min-w-[132px]">Trạng thái</th>
                    <th className="py-3.5 px-4 font-extrabold text-center min-w-[218px]">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-200/75 border-b-2 border-slate-200/75">
                  {paginatedDashboardClasses.length === 0 ? (
                    <tr className="h-[468px]">
                      <td colSpan={8} className="py-12 px-4 text-center align-middle text-sm font-semibold text-slate-500">
                        Không có lớp học nào khớp với bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    paginatedDashboardClasses.map((cls) => {
                      const domMap = new Map(
                        (cls.domainMasteries || []).map((m) => [m.domainCode, m])
                      );
                      const isFull = cls.studentCount >= cls.maxCapacity;
                      const isNearFull = cls.studentCount >= 15 && cls.studentCount < cls.maxCapacity;
                      const isMissingSchedule = /chưa xếp lịch/i.test(cls.scheduleSummary || '');
                      const focusDomainMeta = DOMAIN_ORDER.find((d) => d.code === cls.focusDomain);

                      const riskLevel = resolveClassRiskLevel(cls);
                      const riskMeta =
                        riskLevel === 'HIGH_RISK'
                          ? {
                              pill: 'border-[#EEACA8] bg-[#FCE3E1] text-[#8C1922]',
                              dot: 'bg-[#C83E3B]',
                              label: 'Nguy cơ cao'
                            }
                          : riskLevel === 'MEDIUM_RISK'
                            ? {
                                pill: 'border-[#EAD494] bg-[#FBF3DA] text-[#73420A]',
                                dot: 'bg-[#D49A2A]',
                                label: 'Cần theo dõi'
                              }
                            : {
                                pill: 'border-[#B4DFCE] bg-[#E2F3EC] text-[#0E5138]',
                                dot: 'bg-[#137A55]',
                                label: 'Ổn định'
                              };

                      return (
                        <tr
                          key={cls.classId}
                          onClick={() => setDetailClassId(cls.classId)}
                          className="h-[78px] hover:bg-blue-50/45 transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-4 align-middle">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-slate-950 group-hover:text-blue-700 text-[13.5px] leading-snug transition-colors">
                                {String(cls.name || '').replace(/—/g, '·')}
                              </span>
                              {focusDomainMeta && (
                                <span className="px-1.5 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono text-[10px] font-black text-slate-700 shrink-0">
                                  {focusDomainMeta.tag}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="font-semibold text-slate-800">{cls.teacherName}</span>
                              <span className="text-slate-300">·</span>
                              {isMissingSchedule ? (
                                <span className="px-1.5 py-0.5 rounded-md bg-[#FCE3E1] border border-[#EEACA8] text-[#8C1922] text-[11px] font-bold">
                                  Chưa xếp lịch
                                </span>
                              ) : (
                                <span className="text-slate-600 font-medium">
                                  {formatCompactSchedule(cls.scheduleSummary, cls.weeklySchedules)}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-center align-middle">
                            <div className="font-mono font-extrabold text-slate-950 text-[13px] tabular-nums">
                              {cls.studentCount}/{cls.maxCapacity}
                            </div>
                            <div className="w-16 h-2 bg-slate-200 rounded-full mx-auto mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isFull ? 'bg-[#C83E3B]' : isNearFull ? 'bg-[#D49A2A]' : 'bg-[#1D4ED8]'
                                }`}
                                style={{
                                  width: `${Math.min(100, Math.round((cls.studentCount / Math.max(1, cls.maxCapacity)) * 100))}%`
                                }}
                              />
                            </div>
                          </td>

                          {DOMAIN_ORDER.filter(
                            (d) => filterDomainCode === 'ALL' || d.code === filterDomainCode
                          ).map((d) => {
                            const cell = domMap.get(d.code);
                            const avgPct = normalizeMasteryPct(cell?.averagePlt ?? 0);
                            const weakPct = normalizeMasteryPct(cell?.strugglingRate ?? 0);
                            const isPrimaryDomain = !cls.focusDomain || cls.focusDomain === d.code;
                            const isCriticalCell = avgPct < 50 || weakPct > 20;
                            const isWatchCell = !isCriticalCell && avgPct < 75;

                            const focusTileCls = isCriticalCell
                              ? 'bg-[#FCE3E1] border-[#EEACA8] text-[#8C1922]'
                              : isWatchCell
                                ? 'bg-[#FBF3DA] border-[#EAD494] text-[#73420A]'
                                : 'bg-[#E2F3EC] border-[#B4DFCE] text-[#0E5138]';

                            return (
                              <td key={d.code} className="py-3 px-2.5 text-center align-middle tabular-nums">
                                {isPrimaryDomain ? (
                                  <div
                                    className={`inline-flex flex-col items-center justify-center min-w-[78px] px-2.5 py-1.5 rounded-xl border-2 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.08)] ${focusTileCls}`}
                                  >
                                    <span className="font-mono text-[13px] font-black leading-tight">
                                      {avgPct}%
                                    </span>
                                    <span className="font-mono text-[10px] font-bold opacity-90 mt-0.5 leading-none">
                                      Yếu {weakPct}%
                                    </span>
                                  </div>
                                ) : (
                                  <div className="inline-flex flex-col items-center">
                                    <span className="font-mono text-[12.5px] font-semibold text-slate-500 leading-tight">
                                      {avgPct}%
                                    </span>
                                    <span className="font-mono text-[10.5px] text-slate-400 mt-0.5 leading-none">
                                      Yếu {weakPct}%
                                    </span>
                                  </div>
                                )}
                              </td>
                            );
                          })}

                          <td className="py-3.5 px-3 text-center align-middle">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-xs font-extrabold whitespace-nowrap ${riskMeta.pill}`}
                            >
                              <span className={`w-2 h-2 rounded-full shrink-0 ${riskMeta.dot}`} />
                              <span>{riskMeta.label}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center align-middle" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-center gap-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleOpenAssignModal(cls)}
                                className="h-9 px-3 rounded-xl border-2 border-blue-600/80 bg-blue-50/90 hover:bg-blue-700 hover:border-blue-700 hover:text-white text-blue-800 font-extrabold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_4px_10px_-4px_rgba(29,78,216,0.22)] cursor-pointer transition-all"
                              >
                                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                                <span>Phân công</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenScheduleModal(cls)}
                                className="h-9 px-3 rounded-xl border-2 border-slate-300 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-800 font-extrabold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.10)] cursor-pointer transition-all"
                              >
                                <Calendar className="w-3.5 h-3.5 shrink-0" />
                                <span>Lịch học</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Clean Table Footer: Thermal Legend + Crisp 2px Pagination */}
            <div className="overflow-hidden rounded-b-[14px]">
              <div className="px-5 py-3 border-t-2 border-slate-200 bg-slate-50/85 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C83E3B]" />
                  <span>&lt; 50% Nguy cơ</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D49A2A]" />
                  <span>50–74% Cần củng cố</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#137A55]" />
                  <span>≥ 75% Đạt chuẩn</span>
                </span>
                <span className="text-slate-500">· Ô đóng khung = Miền chuyên môn</span>
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <span className="text-[11px] font-bold font-mono text-slate-600 tabular-nums">
                  Hiển thị {displayStart}–{displayEnd} / {dashboardTableClasses.length} lớp
                </span>

                {totalDashboardPages > 1 && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeDashboardPage <= 1}
                      onClick={() => handleChangeDashboardPage((p) => Math.max(1, p - 1))}
                      aria-label="Trang trước"
                      className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalDashboardPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handleChangeDashboardPage(pageNum)}
                        className={`min-w-[32px] h-8 px-2 rounded-xl border-2 text-xs font-extrabold font-mono tabular-nums transition-all cursor-pointer ${
                          pageNum === safeDashboardPage
                            ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                            : 'bg-white border-slate-300/90 text-slate-700 hover:border-blue-400 hover:text-blue-700'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={safeDashboardPage >= totalDashboardPages}
                      onClick={() => handleChangeDashboardPage((p) => Math.min(totalDashboardPages, p + 1))}
                      aria-label="Trang sau"
                      className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              </div>
            </div>
          </section>
            );
          })()}
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SECTION 2: ĐỢT HỌC, LỚP HỌC, LỊCH HỌC & PHÂN CÔNG GIÁO VIÊN (MGR_01..08) */}
      {/* ========================================================================= */}
      {resolvedSection === 'classes_schedule' && (() => {
        const classOpsQuery = classOpsSearch.trim().toLowerCase();
        const visibleOpsClasses = filteredClasses.filter((cls) => {
          if (!classOpsQuery) return true;
          return (
            String(cls.name || '').toLowerCase().includes(classOpsQuery) ||
            String(cls.teacherName || '').toLowerCase().includes(classOpsQuery) ||
            String(cls.scheduleSummary || '').toLowerCase().includes(classOpsQuery)
          );
        });

        const unscheduledCount = mergedClasses.filter(
          (c) => !c.scheduleSummary || /chưa xếp lịch/i.test(c.scheduleSummary)
        ).length;
        const scheduledCount = Math.max(0, mergedClasses.length - unscheduledCount);
        const conflictClassCount = Object.keys(classConflictsMap || {}).filter(
          (id) => (classConflictsMap[id] || []).length > 0
        ).length;
        const freeTeachersCount = Math.max(0, campusTeachers.length - activeTeachersCount);

        const classPageSize = 6;
        const totalClassPages = Math.max(1, Math.ceil(visibleOpsClasses.length / classPageSize));
        const safeClassPage = Math.min(classOpsPage, totalClassPages);
        const classStartIdx = (safeClassPage - 1) * classPageSize;
        const pagedOpsClasses = visibleOpsClasses.slice(classStartIdx, classStartIdx + classPageSize);
        const classDisplayStart = visibleOpsClasses.length === 0 ? 0 : classStartIdx + 1;
        const classDisplayEnd = Math.min(classStartIdx + classPageSize, visibleOpsClasses.length);

        return (
          <div className="space-y-6">
            {/* 1. Unified 2-Zone Operations Masthead (Clean White Editorial + 112px Precision Donut) */}
            <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
              <div className="flex flex-col xl:flex-row">
                {/* Left Zone: Compact Operational KPIs + Primary Actions (Zero duplicate header / campus pill) */}
                <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                  <div className="space-y-3.5">
                    {isGlobalRole && (
                      <select
                        value={selectedCampus}
                        onChange={(e) => handleCampusSelectChange(e.target.value)}
                        aria-label="Chọn cơ sở điều phối"
                        className="h-9 px-3 rounded-xl border-2 border-slate-300/95 bg-white text-xs font-extrabold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer max-w-[320px]"
                      >
                        {campusesList.length === 0 && <option value="">Đang tải danh sách cơ sở...</option>}
                        {campusesList.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.code ? `(${c.code})` : ''}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="grid grid-cols-3 divide-x-2 divide-slate-200/85">
                      <div className="pr-4 sm:pr-5">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                          <span>Tổng lớp học</span>
                        </div>
                        <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                          {mergedClasses.length}
                        </div>
                        <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                          {scheduledCount} lớp đã xếp lịch
                        </div>
                      </div>

                      <div className="px-4 sm:px-5">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-700 shrink-0" />
                          <span>Khóa &amp; Đợt</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-1 font-mono tabular-nums leading-none">
                          <span className="text-[32px] sm:text-[34px] font-black tracking-tight text-blue-700">
                            {coursesList.length}
                          </span>
                          <span className="text-lg font-extrabold text-slate-400">
                            /{termsList.length}
                          </span>
                        </div>
                        <div className="mt-2 text-[11px] font-bold text-slate-500">
                          Khóa học · Đợt học
                        </div>
                      </div>

                      <div className="pl-4 sm:pl-5">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-slate-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                          <span>Giảng viên</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-0.5 font-mono tabular-nums leading-none">
                          <span className="text-[32px] sm:text-[34px] font-black tracking-tight text-slate-950">
                            {activeTeachersCount}
                          </span>
                          <span className="text-lg font-extrabold text-slate-400">
                            /{campusTeachers.length}
                          </span>
                        </div>
                        <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                          {freeTeachersCount} trống lịch
                        </div>
                      </div>
                    </div>

                    <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                      Mở lớp mới, xếp lịch phòng học cố định, phân công giảng viên và quản lý khóa học, đợt học theo trần 20 HS/lớp.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={
                        classOpsSubTab === 'courses'
                          ? handleOpenCreateCourse
                          : classOpsSubTab === 'terms'
                            ? () => setShowTermModal(true)
                            : handleOpenCreateClassModal
                      }
                      className="inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 border-2 border-blue-700 hover:border-blue-800 text-white font-extrabold text-xs shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)] transition-all hover:-translate-y-[1px] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {classOpsSubTab === 'courses'
                          ? 'Tạo Khóa Học Mới'
                          : classOpsSubTab === 'terms'
                            ? 'Tạo Đợt Học Mới'
                            : 'Mở Lớp Học Mới'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={loadCampusOperationalData}
                      disabled={loadingData}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-blue-50/80 border-2 border-slate-300/95 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-slate-700 ${loadingData ? 'animate-spin' : ''}`} />
                      <span>{loadingData ? 'Đang làm mới...' : 'Làm Mới'}</span>
                    </button>
                  </div>
                </div>

                {/* Right Zone: Weekly Schedule Load Column Chart (T2 -> CN) + Quick Operational Chips */}
                {(() => {
                  const dayBuckets = [
                    { code: 'T2', dayNum: 1, count: 0 },
                    { code: 'T3', dayNum: 2, count: 0 },
                    { code: 'T4', dayNum: 3, count: 0 },
                    { code: 'T5', dayNum: 4, count: 0 },
                    { code: 'T6', dayNum: 5, count: 0 },
                    { code: 'T7', dayNum: 6, count: 0 },
                    { code: 'CN', dayNum: 0, count: 0 }
                  ];
                  const bucketByCode = new Map(dayBuckets.map((b) => [b.code, b]));
                  const bucketByNum = new Map(dayBuckets.map((b) => [b.dayNum, b]));

                  for (const cls of mergedClasses) {
                    const ws = Array.isArray(cls.weeklySchedules) ? cls.weeklySchedules : [];
                    if (ws.length > 0) {
                      for (const slot of ws) {
                        const b = bucketByNum.get(Number(slot.dayOfWeek));
                        if (b) b.count += 1;
                      }
                    } else if (cls.scheduleSummary && !/chưa xếp lịch/i.test(cls.scheduleSummary)) {
                      const grouped = groupWeeklySchedules(null, cls.scheduleSummary);
                      for (const g of grouped) {
                        const tokens = String(g.daysText || '').split(/,\s*/).filter(Boolean);
                        for (const tk of tokens) {
                          const b = bucketByCode.get(tk.trim());
                          if (b) b.count += 1;
                        }
                      }
                    }
                  }

                  const totalSlots = dayBuckets.reduce((sum, b) => sum + b.count, 0);
                  const maxDayCount = Math.max(1, ...dayBuckets.map((b) => b.count));
                  const peakDay = [...dayBuckets].sort((a, b) => b.count - a.count)[0];

                  return (
                    <div className="xl:w-[510px] shrink-0 bg-white px-6 py-5 lg:px-7 flex flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                            Phân bổ ca học cố định trong tuần
                          </div>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="font-mono text-2xl font-black text-slate-950 tabular-nums leading-none">
                              {totalSlots}
                            </span>
                            <span className="text-xs font-bold text-slate-600">
                              ca/tuần · {scheduledCount}/{mergedClasses.length} lớp đã xếp
                            </span>
                          </div>
                        </div>

                        {peakDay && peakDay.count > 0 && (
                          <span className="px-2.5 py-1 rounded-xl border-2 border-blue-200 bg-blue-50 font-mono text-[11px] font-extrabold text-blue-800 tabular-nums shrink-0">
                            Cao điểm: {peakDay.code} ({peakDay.count})
                          </span>
                        )}
                      </div>

                      {/* 7-Day Vertical Column Spark-Bar Chart (T2 -> CN) */}
                      <div className="rounded-xl border-2 border-slate-200/90 bg-slate-50/60 px-4 pt-3.5 pb-2.5">
                        <div className="grid grid-cols-7 gap-2 items-end h-[84px]">
                          {dayBuckets.map((b) => {
                            const heightPct = b.count > 0 ? Math.max(18, Math.round((b.count / maxDayCount) * 100)) : 8;
                            const isPeak = peakDay && b.count > 0 && b.count === peakDay.count;
                            return (
                              <div key={b.code} className="flex flex-col items-center justify-end h-full gap-1">
                                <span
                                  className={`font-mono text-[10.5px] font-extrabold tabular-nums leading-none ${
                                    isPeak
                                      ? 'text-blue-700'
                                      : b.count > 0
                                        ? 'text-slate-700'
                                        : 'text-slate-400'
                                  }`}
                                >
                                  {b.count}
                                </span>
                                <div className="w-full flex-1 flex items-end justify-center">
                                  <div
                                    title={`${b.code}: ${b.count} ca học cố định`}
                                    className={`w-full max-w-[30px] rounded-t-lg transition-all duration-500 ${
                                      isPeak
                                        ? 'bg-[#1D4ED8] shadow-[0_6px_12px_-4px_rgba(29,78,216,0.45)]'
                                        : b.count > 0
                                          ? 'bg-blue-300'
                                          : 'bg-slate-200'
                                    }`}
                                    style={{ height: `${heightPct}%` }}
                                  />
                                </div>
                                <span
                                  className={`font-mono text-[10.5px] font-extrabold leading-none ${
                                    isPeak ? 'text-blue-800' : 'text-slate-600'
                                  }`}
                                >
                                  {b.code}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3 Compact Operational Quick-Jump Chips */}
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setClassOpsSubTab('classes')}
                          className="px-2.5 py-1.5 rounded-xl bg-[#E2F3EC]/65 hover:bg-[#E2F3EC] border border-[#B4DFCE] text-left transition-all cursor-pointer"
                        >
                          <div className="text-[10.5px] font-bold text-slate-700 truncate">Sĩ số TB</div>
                          <div className="font-mono text-xs font-black text-[#0E5138] tabular-nums">
                            {avgStudentsPerClass}/20 HS
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setClassOpsSubTab('courses')}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50/65 hover:bg-blue-50 border border-blue-200 text-left transition-all cursor-pointer"
                        >
                          <div className="text-[10.5px] font-bold text-slate-700 truncate">Khóa &amp; Đợt</div>
                          <div className="font-mono text-xs font-black text-blue-800 tabular-nums">
                            {coursesList.length}K · {termsList.length}Đ
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setClassOpsSubTab(unscheduledCount > 0 || conflictClassCount > 0 ? 'classes' : 'teachers')}
                          className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                            unscheduledCount > 0 || conflictClassCount > 0
                              ? 'bg-[#FCE3E1]/65 hover:bg-[#FCE3E1] border-[#EEACA8]'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-300'
                          }`}
                        >
                          <div className="text-[10.5px] font-bold text-slate-700 truncate">
                            {unscheduledCount > 0 || conflictClassCount > 0 ? 'Thiếu / Trùng' : 'Giảng viên'}
                          </div>
                          <div
                            className={`font-mono text-xs font-black tabular-nums ${
                              unscheduledCount > 0 || conflictClassCount > 0 ? 'text-[#8C1922]' : 'text-slate-900'
                            }`}
                          >
                            {unscheduledCount > 0 || conflictClassCount > 0
                              ? `${unscheduledCount}T · ${conflictClassCount}X`
                              : `${activeTeachersCount}/${campusTeachers.length} GV`}
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </section>

            {/* 2. Prominent Standalone 3-Tab Bar Directly Above Main Content (2px border + shadow) */}
            <nav
              aria-label="Phân mục điều phối lớp học và khóa học"
              className="rounded-2xl border-2 border-slate-300/95 bg-white p-2 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.14),0_4px_12px_-4px_rgba(15,23,42,0.07)] grid grid-cols-1 sm:grid-cols-3 gap-2"
            >
              {[
                {
                  id: 'classes',
                  label: 'Danh sách lớp học',
                  hint: 'Lịch học & phân công',
                  count: mergedClasses.length,
                  icon: Layers
                },
                {
                  id: 'courses',
                  label: 'Khóa học & Học phí',
                  hint: 'Chương trình & định mức',
                  count: coursesList.length,
                  icon: BookOpen
                },
                {
                  id: 'terms',
                  label: 'Đợt học / Học kỳ',
                  hint: 'Kỳ học & trạng thái',
                  count: termsList.length,
                  icon: Calendar
                },
              ].map((tab) => {
                const normalizedActive = classOpsSubTab === 'terms_courses' ? 'courses' : classOpsSubTab;
                const isActive = normalizedActive === tab.id;
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setClassOpsSubTab(tab.id)}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-700 border-blue-700 text-white shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)]'
                        : 'bg-slate-50/75 hover:bg-white border-slate-200 hover:border-blue-500 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-white/15 border-white/25 text-white'
                            : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        <TabIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className={`text-xs font-extrabold truncate ${isActive ? 'text-white' : 'text-slate-950'}`}>
                          {tab.label}
                        </div>
                        <div className={`text-[11px] font-medium truncate ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>
                          {tab.hint}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-black tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-white text-blue-800'
                          : 'bg-white border border-slate-300 text-slate-800'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* SUB-TAB 1: FULL-WIDTH DANH SÁCH LỚP HỌC (2px border + deep shadow + zero jump) */}
            {classOpsSubTab === 'classes' && (
              <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
                <div className="px-5 py-4 bg-white border-b-2 border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-extrabold text-slate-950">
                        Danh sách lớp học
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                        {visibleOpsClasses.length}/{mergedClasses.length} lớp
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Sĩ số chuẩn tối đa 20 học sinh/lớp · Bấm trực tiếp từng lớp để xếp học sinh, chỉnh lịch phòng học hoặc phân công giảng viên.
                    </p>
                  </div>

                  {/* Restrained Monochrome Domain Filter Pills */}
                  <div className="flex flex-wrap lg:flex-nowrap lg:shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterDomainCode('ALL');
                        setClassOpsPage(1);
                      }}
                      className={`h-8 shrink-0 whitespace-nowrap px-3 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-all shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] ${
                        filterDomainCode === 'ALL'
                          ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.42)]'
                          : 'bg-white border-slate-300/90 text-slate-700 hover:border-blue-500 hover:text-blue-800'
                      }`}
                    >
                      Tất cả ({mergedClasses.length})
                    </button>
                    {DOMAIN_ORDER.map((dom) => {
                      const cnt = mergedClasses.filter((c) => c.focusDomain === dom.code).length;
                      const active = filterDomainCode === dom.code;
                      return (
                        <button
                          key={dom.code}
                          type="button"
                          onClick={() => {
                            setFilterDomainCode(dom.code);
                            setClassOpsPage(1);
                          }}
                          className={`h-8 shrink-0 whitespace-nowrap px-3 rounded-xl border-2 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-all shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] ${
                            active
                              ? 'bg-blue-700 border-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.42)]'
                              : 'bg-white border-slate-300/90 text-slate-700 hover:border-blue-500 hover:text-blue-800'
                          }`}
                        >
                          <span className={`font-mono text-[10px] font-black ${active ? 'text-blue-200' : 'text-slate-500'}`}>
                            {dom.tag}
                          </span>
                          <span>{dom.short} ({cnt})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Search + Quick Actions Bar */}
                <div className="px-5 py-3 border-b-2 border-slate-200 bg-slate-50/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={classOpsSearch}
                      onChange={(e) => {
                        setClassOpsSearch(e.target.value);
                        setClassOpsPage(1);
                      }}
                      placeholder="Tìm theo tên lớp, giảng viên hoặc phòng học..."
                      className="w-full h-10 pl-8.5 pr-8 rounded-xl border-2 border-slate-300/90 bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 transition-colors"
                    />
                    {classOpsSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setClassOpsSearch('');
                          setClassOpsPage(1);
                        }}
                        aria-label="Xóa từ khóa tìm kiếm"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenCreateClassModal}
                    className="h-10 px-4 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 hover:border-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.45)] cursor-pointer transition-all self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Mở lớp mới</span>
                  </button>
                </div>

                {/* Full-Width Structured Class Table (Fixed min-height + overflow-anchor:none = zero jump) */}
                <div className="overflow-x-auto min-h-[526px] [overflow-anchor:none]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider text-slate-700">
                        <th className="py-3.5 px-5 font-extrabold min-w-[270px]">Lớp học &amp; Miền</th>
                        <th className="py-3.5 px-3 font-extrabold min-w-[180px]">Giảng viên phụ trách</th>
                        <th className="py-3.5 px-3 font-extrabold min-w-[220px]">Lịch học &amp; Phòng</th>
                        <th className="py-3.5 px-3 font-extrabold text-center min-w-[108px]">Sĩ số</th>
                        <th className="py-3.5 px-5 font-extrabold text-center min-w-[152px]">Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y-2 divide-slate-200/75 border-b-2 border-slate-200/75">
                      {pagedOpsClasses.length === 0 ? (
                        <tr className="h-[468px]">
                          <td colSpan={5} className="py-12 px-5 text-center align-middle text-sm font-semibold text-slate-500">
                            Không tìm thấy lớp học nào khớp bộ lọc hiện tại.
                          </td>
                        </tr>
                      ) : (
                        pagedOpsClasses.map((cls) => {
                          const isFull = cls.studentCount >= cls.maxCapacity;
                          const isNear = cls.studentCount >= 15 && cls.studentCount < cls.maxCapacity;
                          const barColor = isFull
                            ? 'bg-[#C83E3B]'
                            : isNear
                              ? 'bg-[#D49A2A]'
                              : 'bg-[#1D4ED8]';
                          const countTextColor = isFull ? 'text-[#8C1922]' : 'text-slate-950';
                          const domMeta = getDomainMeta(cls.focusDomain);
                          const hasConflict = classConflictsMap[cls.classId]?.length > 0;
                          const isNoSchedule = /chưa xếp lịch/i.test(cls.scheduleSummary || '');
                          const teacherInitials = avatarInitials(cls.teacherName, 'GV');

                          return (
                            <tr
                              key={cls.classId}
                              onClick={() => setDetailClassId(cls.classId)}
                              className="h-[78px] hover:bg-blue-50/45 transition-colors cursor-pointer group"
                            >
                              <td className="py-3.5 px-5 align-middle">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[13.5px] font-extrabold text-slate-950 group-hover:text-blue-700 leading-snug transition-colors">
                                    {String(cls.name || '').replace(/—/g, '·')}
                                  </span>
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-300 bg-slate-100 text-[10.5px] font-bold text-slate-700 shrink-0">
                                    <span className="font-mono text-[10px] font-black text-slate-500">{domMeta.tag}</span>
                                    <span>{domMeta.label}</span>
                                  </span>
                                </div>
                                {hasConflict && (
                                  <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#FCE3E1] border border-[#EEACA8] text-[11px] font-bold text-[#8C1922]">
                                    <AlertTriangle className="w-3 h-3 text-[#C83E3B] shrink-0" />
                                    <span className="truncate max-w-[300px]">
                                      Xung đột: {classConflictsMap[cls.classId][0]}
                                    </span>
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-3 align-middle">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {cls.teacherName?.trim() && cls.teacherName.trim() !== 'Chưa phân công' && (
                                    <span className="w-7 h-7 rounded-lg bg-blue-600 border border-blue-600 font-mono text-[10.5px] font-black text-white flex items-center justify-center shrink-0">
                                      {teacherInitials}
                                    </span>
                                  )}
                                  <span className="font-bold text-slate-900 truncate max-w-[170px]" title={cls.teacherName}>
                                    {cls.teacherName}
                                  </span>
                                </div>
                              </td>

                              <td className="py-3.5 px-3 align-middle">
                                {isNoSchedule ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FCE3E1] border-2 border-[#EEACA8] text-[#8C1922] text-xs font-extrabold whitespace-nowrap">
                                    <span className="w-2 h-2 rounded-full bg-[#C83E3B]" />
                                    <span>Chưa xếp lịch</span>
                                  </span>
                                ) : (() => {
                                  const grouped = groupWeeklySchedules(cls.weeklySchedules, cls.scheduleSummary);
                                  return (
                                    <div className="space-y-1">
                                      {grouped.map((g, gIdx) => (
                                        <div key={gIdx} className="flex items-center gap-1.5 flex-wrap">
                                          {g.daysText && (
                                            <span className="px-1.5 py-0.5 rounded-md bg-blue-700 text-white font-mono text-[10.5px] font-extrabold whitespace-nowrap">
                                              {g.daysText}
                                            </span>
                                          )}
                                          {g.time && (
                                            <span className="font-mono text-[12px] font-bold text-slate-800 tabular-nums whitespace-nowrap">
                                              {g.time}
                                            </span>
                                          )}
                                          {g.room && (
                                            <span className="px-1.5 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono text-[10.5px] font-bold text-slate-700 whitespace-nowrap">
                                              {g.room}
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })()}
                              </td>

                              <td className="py-3.5 px-3 text-center align-middle">
                                <div className={`font-mono text-[13px] font-black tabular-nums ${countTextColor}`}>
                                  {cls.studentCount}/{cls.maxCapacity}
                                </div>
                                <div className="w-16 h-2 bg-slate-200 rounded-full mx-auto mt-1.5 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${barColor}`}
                                    style={{
                                      width: `${Math.min(100, Math.round((cls.studentCount / Math.max(1, cls.maxCapacity)) * 100))}%`
                                    }}
                                  />
                                </div>
                              </td>

                              <td className="py-3.5 px-5 text-center align-middle" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => setDetailClassId(cls.classId)}
                                  className="h-9 px-3.5 rounded-xl border-2 border-blue-600/80 bg-blue-50/85 hover:bg-blue-700 hover:border-blue-700 hover:text-white text-blue-800 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_3px_8px_-3px_rgba(29,78,216,0.18)] cursor-pointer transition-all"
                                >
                                  <Eye className="w-3.5 h-3.5 shrink-0" />
                                  <span>Xem chi tiết</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Crisp 2px Pagination Footer */}
                <div className="px-5 py-3 border-t-2 border-slate-200 bg-slate-50/85 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
                    Hiển thị {classDisplayStart}–{classDisplayEnd} / {visibleOpsClasses.length} lớp
                  </span>

                  {totalClassPages > 1 && (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeClassPage <= 1}
                        onClick={() => handleChangeClassOpsPage((p) => Math.max(1, p - 1))}
                        aria-label="Trang trước"
                        className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      {Array.from({ length: totalClassPages }, (_, idx) => idx + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => handleChangeClassOpsPage(pageNum)}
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
                        onClick={() => handleChangeClassOpsPage((p) => Math.min(totalClassPages, p + 1))}
                        aria-label="Trang sau"
                        className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-500 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* SUB-TAB 3: FULL-WIDTH KHÓA HỌC & MỨC HỌC PHÍ */}
            {(classOpsSubTab === 'courses' || classOpsSubTab === 'terms_courses') && (
              <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
                <div className="px-5 py-4 bg-white border-b-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-extrabold text-slate-950">
                        Khóa học &amp; Mức học phí
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                        {coursesList.length} khóa học
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Quản lý chương trình đào tạo, định mức học phí theo buổi và sĩ số chuẩn tối đa 20 học sinh/lớp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenCreateCourse}
                    className="h-10 px-4 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 hover:border-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.45)] cursor-pointer transition-all self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo khóa học</span>
                  </button>
                </div>

                {coursesList.length === 0 ? (
                  <div className="py-14 px-5 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-600">
                      Chưa có khóa học nào cho đợt tuyển sinh này.
                    </p>
                    <button
                      type="button"
                      onClick={handlePrefillSampleCourse}
                      className="h-10 px-4 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50/70 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] cursor-pointer transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                      <span>Nạp khóa học mẫu</span>
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto [overflow-anchor:none]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider text-slate-700">
                          <th className="py-3.5 px-5 font-extrabold min-w-[260px]">Khóa học &amp; Mã</th>
                          <th className="py-3.5 px-3 font-extrabold min-w-[250px]">Cấu trúc &amp; Thời lượng</th>
                          <th className="py-3.5 px-3 font-extrabold text-right min-w-[150px]">Học phí niêm yết</th>
                          <th className="py-3.5 px-3 font-extrabold text-center min-w-[130px]">Lớp đang mở</th>
                          <th className="py-3.5 px-5 font-extrabold text-center min-w-[150px]">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y-2 divide-slate-200/75">
                        {coursesList.map((crs) => (
                          <tr key={crs.courseId} className="hover:bg-blue-50/30 transition-colors">
                            <td className="py-4 px-5 align-middle">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-extrabold text-slate-950">
                                  {crs.name}
                                </span>
                                <span className="px-2 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono text-[10.5px] font-bold text-slate-700">
                                  {crs.code}
                                </span>
                              </div>
                              {crs.progressOverridePct !== null && crs.progressOverridePct !== undefined && (
                                <div className="mt-1.5">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono text-[10.5px] font-bold ${
                                      Number(crs.progressOverridePct) > Number(crs.maxEnrollmentProgressPct || 30)
                                        ? 'bg-[#FCE3E1] border-[#EEACA8] text-[#8C1922]'
                                        : 'bg-slate-100 border-slate-300 text-slate-800'
                                    }`}
                                  >
                                    Tiến độ hiện tại: {crs.progressOverridePct}% (ngưỡng ghi danh {crs.maxEnrollmentProgressPct || 30}%)
                                  </span>
                                </div>
                              )}
                            </td>

                            <td className="py-4 px-3 align-middle font-mono text-xs font-semibold text-slate-700 tabular-nums">
                              <div>
                                {crs.totalSessions || 40} buổi × {Number(crs.pricePerSession || 10000).toLocaleString('vi-VN')}đ
                              </div>
                              <div className="text-[11px] font-sans font-medium text-slate-500 mt-0.5">
                                {crs.durationWeeks} tuần · Trần sĩ số ≤ {crs.maxClassSize || 20} HS/lớp
                              </div>
                            </td>

                            <td className="py-4 px-3 text-right align-middle">
                              <span className="font-mono text-sm font-black text-slate-950 tabular-nums">
                                {Number(crs.tuitionFee || 0).toLocaleString('vi-VN')} ₫
                              </span>
                            </td>

                            <td className="py-4 px-3 text-center align-middle">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-xl border-2 border-blue-200 bg-blue-50/80 font-mono text-xs font-extrabold text-blue-800 tabular-nums">
                                {crs.totalClassesCount || 0} lớp
                              </span>
                            </td>

                            <td className="py-4 px-5 text-center align-middle">
                              <div className="inline-flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditCourse(crs)}
                                  title="Chỉnh sửa khóa học"
                                  className="h-9 px-3 rounded-xl border-2 border-slate-300 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] cursor-pointer transition-all"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Sửa</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCourse(crs)}
                                  title="Xóa khóa học"
                                  aria-label={`Xóa khóa học ${crs.name}`}
                                  className="h-9 px-2.5 rounded-xl border-2 border-slate-300 bg-white hover:border-[#C83E3B] hover:bg-[#FCE3E1]/80 text-slate-600 hover:text-[#8C1922] shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] cursor-pointer transition-all"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* SUB-TAB 4: FULL-WIDTH ĐỢT HỌC / HỌC KỲ */}
            {classOpsSubTab === 'terms' && (
              <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
                <div className="px-5 py-4 bg-white border-b-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-extrabold text-slate-950">
                        Đợt học / Học kỳ
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                        {termsList.length} đợt học
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Quản lý các kỳ học, mốc thời gian và trạng thái vận hành của cơ sở.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTermModal(true)}
                    className="h-10 px-4 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 hover:border-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.45)] cursor-pointer transition-all self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo đợt học</span>
                  </button>
                </div>

                {termsList.length === 0 ? (
                  <div className="py-14 px-5 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-600">
                      Chưa có đợt học nào tại cơ sở này.
                    </p>
                    <button
                      type="button"
                      onClick={handlePrefillSampleTerm}
                      className="h-10 px-4 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50/70 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] cursor-pointer transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                      <span>Nạp đợt học mẫu</span>
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto [overflow-anchor:none]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] uppercase tracking-wider text-slate-700">
                          <th className="py-3.5 px-5 font-extrabold min-w-[280px]">Tên đợt học &amp; Mã</th>
                          <th className="py-3.5 px-3 font-extrabold min-w-[140px]">Năm học</th>
                          <th className="py-3.5 px-3 font-extrabold min-w-[220px]">Thời gian áp dụng</th>
                          <th className="py-3.5 px-5 font-extrabold text-right min-w-[190px]">Trạng thái vận hành</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y-2 divide-slate-200/75">
                        {termsList.map((term) => (
                          <tr key={term.termId} className="hover:bg-blue-50/30 transition-colors">
                            <td className="py-4 px-5 align-middle">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-extrabold text-slate-950">
                                  {String(term.name || '').replace(/—/g, '·')}
                                </span>
                                <span className="px-2 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono text-[10.5px] font-bold text-slate-700">
                                  {term.code}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-3 align-middle font-mono text-xs font-bold text-slate-800 tabular-nums">
                              {term.academicYear}
                            </td>
                            <td className="py-4 px-3 align-middle font-mono text-xs font-semibold text-slate-600 tabular-nums">
                              {term.startDate} → {term.endDate}
                            </td>
                            <td className="py-4 px-5 text-right align-middle">
                              <select
                                value={term.status || 'ACTIVE'}
                                onChange={(e) => handleToggleTermStatus(term, e.target.value)}
                                aria-label={`Trạng thái đợt học ${term.name}`}
                                className="h-9 px-3 rounded-xl border-2 border-slate-300/90 bg-white text-xs font-extrabold text-slate-800 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 cursor-pointer"
                              >
                                <option value="UPCOMING">Sắp diễn ra</option>
                                <option value="ACTIVE">Đang hoạt động</option>
                                <option value="COMPLETED">Đã kết thúc</option>
                                <option value="ARCHIVED">Lưu trữ</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SECTION 3: XẾP LỚP ĐẦU VÀO 4 MIỀN × 3 CẤP BẬC (2px Architectural Matrix)  */}
      {/* ========================================================================= */}
      {resolvedSection === 'clustering' && (() => {
        const domainTierSummary = DOMAIN_ORDER.map((dom) => {
          if (clusterResult?.clusters?.length) {
            const domClusters = clusterResult.clusters.filter(
              (c) => (c.domainCode || c.focusDomain) === dom.code
            );
            const basic = domClusters
              .filter((c) => Number(c.clusterIndex) === 1 || /cơ bản|foundation/i.test(c.tierLabel || c.className || ''))
              .reduce((sum, c) => sum + Number(c.studentCount || 0), 0);
            const accel = domClusters
              .filter((c) => Number(c.clusterIndex) === 2 || /tăng tốc|standard|intermediate/i.test(c.tierLabel || c.className || ''))
              .reduce((sum, c) => sum + Number(c.studentCount || 0), 0);
            const adv = domClusters
              .filter((c) => Number(c.clusterIndex) === 3 || /nâng cao|advanced/i.test(c.tierLabel || c.className || ''))
              .reduce((sum, c) => sum + Number(c.studentCount || 0), 0);
            return { ...dom, basic, accel, adv, total: basic + accel + adv };
          }

          const domClasses = mergedClasses.filter((c) => c.focusDomain === dom.code);
          const basic = domClasses
            .filter((c) => /cơ bản|foundation|nền tảng/i.test(c.name || ''))
            .reduce((sum, c) => sum + Number(c.studentCount || 0), 0);
          const accel = domClasses
            .filter((c) => /tăng tốc|tiêu chuẩn|standard/i.test(c.name || ''))
            .reduce((sum, c) => sum + Number(c.studentCount || 0), 0);
          const adv = domClasses
            .filter((c) => /nâng cao|advanced/i.test(c.name || ''))
            .reduce((sum, c) => sum + Number(c.studentCount || 0), 0);
          return { ...dom, basic, accel, adv, total: basic + accel + adv };
        });

        const totalMatrixStudents = domainTierSummary.reduce((sum, d) => sum + d.total, 0);

        return (
        <div className="space-y-6">
          {/* 1. Unified 2-Zone Masthead + 4-Domain × 3-Tier Stacked Distribution Chart */}
          <form
            onSubmit={handleRunKMeansClustering}
            className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]"
          >
            <div className="flex flex-col xl:flex-row">
              {/* Left Zone: Direct Threshold Configuration & Actions (Zero duplicate title / campus pill) */}
              <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                <div className="space-y-3">
                  {isGlobalRole && (
                    <select
                      value={selectedCampus}
                      onChange={(e) => handleCampusSelectChange(e.target.value)}
                      aria-label="Chọn cơ sở xếp lớp"
                      className="h-9 px-3 rounded-xl border-2 border-slate-300/95 bg-white text-xs font-extrabold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer max-w-[320px]"
                    >
                      {campusesList.length === 0 && <option value="">Đang tải danh sách cơ sở...</option>}
                      {campusesList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.code ? `(${c.code})` : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="grid grid-cols-3 divide-x-2 divide-slate-200/85">
                    <div className="pr-4 sm:pr-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8C1922]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C83E3B] shrink-0" />
                        <span>Cơ bản</span>
                      </div>
                      <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                        &lt;{foundationThresholdPct}%
                      </div>
                      <div className="mt-1.5 text-[11px] font-semibold text-slate-500">
                        Củng cố nền tảng
                      </div>
                    </div>

                    <div className="px-4 sm:px-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-blue-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span>Tăng tốc</span>
                      </div>
                      <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-black tracking-tight text-blue-700 tabular-nums leading-none">
                        {foundationThresholdPct}–{Number(advancedThresholdPct) - 1}%
                      </div>
                      <div className="mt-1.5 text-[11px] font-semibold text-slate-500">
                        Bứt phá điểm số
                      </div>
                    </div>

                    <div className="pl-4 sm:pl-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#0E5138]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                        <span>Nâng cao</span>
                      </div>
                      <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-black tracking-tight text-[#0E5138] tabular-nums leading-none">
                        &ge;{advancedThresholdPct}%
                      </div>
                      <div className="mt-1.5 text-[11px] font-semibold text-slate-500">
                        Luyện mục tiêu cao
                      </div>
                    </div>
                  </div>

                  <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    Cấu hình ngưỡng điểm nắm vững để mô phỏng và xuất bản ma trận xếp lớp tự động theo từng miền năng lực.
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Ngưỡng Cơ bản (&lt;%)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={80}
                      value={foundationThresholdPct}
                      onChange={(e) => setFoundationThresholdPct(e.target.value)}
                      className="w-24 h-10 px-3 rounded-xl border-2 border-slate-300/90 bg-white font-mono text-sm font-black text-slate-950 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Ngưỡng Nâng cao (&ge;%)
                    </label>
                    <input
                      type="number"
                      min={20}
                      max={95}
                      value={advancedThresholdPct}
                      onChange={(e) => setAdvancedThresholdPct(e.target.value)}
                      className="w-24 h-10 px-3 rounded-xl border-2 border-slate-300/90 bg-white font-mono text-sm font-black text-slate-950 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="flex items-center gap-3 max-sm:w-full max-sm:flex-wrap">
                  <button
                    type="submit"
                    disabled={clusteringLoading}
                    className="h-10 whitespace-nowrap px-3 rounded-xl border-2 border-slate-300/95 bg-white hover:bg-blue-50/70 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <Sparkles className={`w-3.5 h-3.5 shrink-0 text-blue-700 ${clusteringLoading ? 'animate-spin' : ''}`} />
                    <span>{clusteringLoading ? 'Đang tính kết quả xếp lớp...' : 'Xem trước kết quả xếp lớp'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={clusteringLoading}
                    onClick={() => executeKMeansClustering(false)}
                    className="h-10 whitespace-nowrap px-3 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 hover:border-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Phê duyệt &amp; Xuất bản</span>
                  </button>
                  </div>
                </div>
              </div>

              {/* Right Zone: 4-Domain × 3-Tier Horizontal Stacked Distribution Chart */}
              <div className="xl:w-[510px] shrink-0 bg-white px-6 py-5 lg:px-7 flex flex-col justify-between gap-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Phân tầng sĩ số 4 Miền × 3 Cấp
                    </div>
                    <div className="text-xs font-bold text-slate-700 mt-0.5 tabular-nums">
                      {clusterResult ? 'Theo kết quả phân cụm mới nhất' : 'Theo sĩ số các lớp hiện tại'} ·{' '}
                      <strong className="font-mono text-slate-950">{totalMatrixStudents} lượt HS</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 text-[10.5px] font-bold text-slate-600 shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-[#C83E3B]" />
                      <span>CB</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-[#1D4ED8]" />
                      <span>TT</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-[#137A55]" />
                      <span>NC</span>
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {domainTierSummary.map((d) => {
                    const bPct = d.total > 0 ? (d.basic / d.total) * 100 : 0;
                    const aPct = d.total > 0 ? (d.accel / d.total) * 100 : 0;
                    const nPct = d.total > 0 ? (d.adv / d.total) * 100 : 0;
                    return (
                      <div key={d.code} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-800 truncate">{d.short}</span>
                          <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums shrink-0">
                            <span className="text-[#8C1922]">{d.basic}</span> ·{' '}
                            <span className="text-blue-800">{d.accel}</span> ·{' '}
                            <span className="text-[#0E5138]">{d.adv}</span>{' '}
                            <span className="text-slate-400">({d.total} HS)</span>
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden flex">
                          {bPct > 0 && (
                            <div
                              title={`${d.short} · Cơ bản: ${d.basic} HS`}
                              className="h-full bg-[#C83E3B] transition-all duration-500"
                              style={{ width: `${bPct}%` }}
                            />
                          )}
                          {aPct > 0 && (
                            <div
                              title={`${d.short} · Tăng tốc: ${d.accel} HS`}
                              className="h-full bg-[#1D4ED8] transition-all duration-500"
                              style={{ width: `${aPct}%` }}
                            />
                          )}
                          {nPct > 0 && (
                            <div
                              title={`${d.short} · Nâng cao: ${d.adv} HS`}
                              className="h-full bg-[#137A55] transition-all duration-500"
                              style={{ width: `${nPct}%` }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-3 border-t-2 border-slate-200 bg-slate-100/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                <input
                  type="checkbox"
                  checked={preserveExistingEnrollments}
                  onChange={(e) => setPreserveExistingEnrollments(e.target.checked)}
                  className="rounded border-slate-400 text-blue-700 focus:ring-blue-600"
                />
                <span>Chỉ xếp học sinh mới chưa có lớp (bảo toàn 100% lớp cũ)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold">
                <input
                  type="checkbox"
                  checked={includeEmptyClasses}
                  onChange={(e) => setIncludeEmptyClasses(e.target.checked)}
                  className="rounded border-slate-400 text-blue-700 focus:ring-blue-600"
                />
                <span>Khởi tạo đủ khung 12 lớp (kể cả lớp 0 HS)</span>
              </label>
            </div>
          </form>

          {clusterError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2 shadow-[0_8px_20px_-8px_rgba(225,29,72,0.18)]">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{clusterError}</span>
            </div>
          )}

          {/* 2. Flat 4-Domain × 3-Tier Matrix Result */}
          {clusterResult && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="px-5 py-3.5 rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-900 font-bold">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      clusterResult.isDryRun ? 'bg-blue-400' : 'bg-blue-700'
                    }`}
                  />
                  <span>
                    {clusterResult.message ||
                      `Đã phân bổ ${clusterResult.totalStudentsClustered} học sinh vào ma trận ${clusterResult.optimalK} lớp.`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {typeof clusterResult.excludedUndiagnosedCount === 'number' && clusterResult.excludedUndiagnosedCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg border-2 border-slate-300 bg-slate-100 text-slate-800 font-bold">
                      Loại trừ {clusterResult.excludedUndiagnosedCount} HS chưa thi đầu vào
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-lg border-2 font-mono font-bold tabular-nums ${
                      clusterResult.isDryRun
                        ? 'bg-slate-100 border-slate-300 text-slate-800'
                        : 'bg-blue-50 border-blue-200 text-blue-800'
                    }`}
                  >
                    {clusterResult.isDryRun ? 'Mô phỏng (chưa lưu)' : 'Đã xuất bản'} · {clusterResult.optimalK} lớp
                  </span>
                </div>
              </div>

              {/* Unified Matrix Table-Grid (4 Domain Rows × 3 Tier Columns) */}
              <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden divide-y-2 divide-slate-200">
                {DOMAIN_ORDER.map((dom) => {
                  const domainClasses = (clusterResult.clusters || []).filter(
                    (c) => c.domainCode === dom.code
                  );
                  const totalInDomain = domainClasses.reduce((acc, c) => acc + (c.studentCount || 0), 0);

                  return (
                    <div key={dom.code}>
                      {/* Domain Row Header */}
                      <div className="px-5 py-3 bg-slate-100/80 border-b-2 border-slate-200 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded-md border-2 border-slate-300 bg-white font-mono text-[10px] font-black text-slate-700">
                            {dom.tag}
                          </span>
                          <h2 className="text-sm font-extrabold text-slate-950">{dom.name}</h2>
                        </div>
                        <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
                          {domainClasses.length} lớp · {totalInDomain} lượt xếp lớp
                        </span>
                      </div>

                      {/* 3 Flat Columns separated by crisp divide-x-2 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 divide-y-2 md:divide-y-0 md:divide-x-2 divide-slate-200">
                        {domainClasses.map((cl) => {
                          const tierCode = cl.tierCode || 'ACCELERATED';
                          const tierLabel =
                            cl.tierName ||
                            (tierCode === 'FOUNDATION'
                              ? 'Cơ bản'
                              : tierCode === 'ADVANCED'
                                ? 'Nâng cao'
                                : 'Tăng tốc');
                          const avgPct = normalizeMasteryPct(cl.averageDomainMastery ?? 0);
                          const barColor =
                            avgPct < 50
                              ? 'bg-[#C83E3B]'
                              : avgPct < 75
                                ? 'bg-[#D49A2A]'
                                : 'bg-[#137A55]';
                          const statusMeta =
                            cl.classStatus === 'READY'
                              ? { dot: 'bg-blue-600', text: 'text-blue-800', label: 'Đủ điều kiện mở lớp' }
                              : cl.classStatus === 'PENDING_MIN_CAPACITY'
                                ? { dot: 'bg-rose-600', text: 'text-rose-700', label: 'Đang gom lớp (< 5 HS)' }
                                : { dot: 'bg-slate-400', text: 'text-slate-600', label: 'Chưa có học sinh' };

                          return (
                            <div
                              key={cl.classId && cl.classId !== '00000000-0000-0000-0000-000000000000' ? cl.classId : `${dom.code}-${cl.clusterIndex}`}
                              className="p-5 flex flex-col justify-between gap-4 hover:bg-blue-50/25 transition-colors"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    {tierLabel}
                                  </span>
                                  <div className="flex items-center gap-1.5 tabular-nums">
                                    {cl.newStudentsAssignedCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setClusterRosterModal(cl);
                                          setClusterRosterTab('NEW');
                                          setClusterRosterPage(1);
                                        }}
                                        title="Xem danh sách học sinh mới được xếp vào lớp"
                                        className="px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer transition-colors"
                                      >
                                        +{cl.newStudentsAssignedCount} mới
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={!cl.studentCount}
                                      onClick={() => {
                                        setClusterRosterModal(cl);
                                        setClusterRosterTab('ALL');
                                        setClusterRosterPage(1);
                                      }}
                                      title={cl.studentCount > 0 ? 'Xem danh sách học sinh trong lớp' : 'Chưa có học sinh'}
                                      className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold transition-colors ${
                                        cl.studentCount > 0
                                          ? 'text-slate-950 hover:bg-slate-100 cursor-pointer underline decoration-slate-300 underline-offset-2'
                                          : 'text-slate-400 cursor-default'
                                      }`}
                                    >
                                      {cl.studentCount}/20 HS
                                    </button>
                                  </div>
                                </div>

                                <h3 className="text-sm font-bold text-slate-950 leading-snug">
                                  {String(cl.className || '').replace(/—/g, '·')}
                                </h3>

                                <div className={`inline-flex items-center gap-1.5 text-xs font-bold ${statusMeta.text}`}>
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dot}`} />
                                  <span>{statusMeta.label}</span>
                                </div>

                                <div className="space-y-1.5 pt-1">
                                  <div className="flex items-center justify-between text-xs tabular-nums">
                                    <span className="text-slate-600 font-medium">Độ nắm vững TB miền</span>
                                    <span className="font-mono font-extrabold text-slate-950">
                                      {cl.studentCount > 0 ? `${avgPct}%` : '—'}
                                    </span>
                                  </div>
                                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${barColor}`}
                                      style={{ width: `${cl.studentCount > 0 ? avgPct : 0}%` }}
                                    />
                                  </div>
                                </div>
                              </div>

                              {cl.classId && cl.classId !== '00000000-0000-0000-0000-000000000000' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenAssignModal({
                                      classId: cl.classId,
                                      name: cl.className,
                                      campusId: selectedCampus,
                                      teacherId: null
                                    })
                                  }
                                  className="h-9 px-3 rounded-xl border-2 border-blue-600/80 bg-blue-50/80 hover:bg-blue-600 hover:text-white text-blue-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_4px_10px_-4px_rgba(29,78,216,0.20)] cursor-pointer transition-all w-full"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Phân công GV</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>
          )}
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SECTION 4: CẢNH BÁO HỌC THUẬT CẤP 3 & HỌP 3 BÊN (MGR_17, MGR_19, MGR_20) */}
      {/* ========================================================================= */}
      {resolvedSection === 'escalations' && (
        <EarlyWarningsMentorPanel
          currentUser={currentUser}
          defaultClassId="ALL"
          classesList={mergedClasses}
          mode="manager"
          campusId={selectedCampus}
          campusName={currentCampusName}
          isGlobalRole={isGlobalRole}
          campusesList={campusesList}
          selectedCampus={selectedCampus}
          onCampusChange={handleCampusSelectChange}
          campusStudentIds={campusStudentsList
            .filter((s) => !s.campusId || !selectedCampus || String(s.campusId) === String(selectedCampus))
            .map((s) => s.id)}
          roleLabel="Quản Lý Học Thuật Cơ Sở (Điều Phối Họp 3 Bên & Cảnh Báo Cấp 3)"
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: PHÂN CÔNG / ĐỔI GIÁO VIÊN PHỤ TRÁCH LỚP (MGR_01, MGR_03, MGR_06, MGR_07) */}
      {/* ========================================================================= */}
      {assignModalClass && (() => {
        const q = assignTeacherSearch.trim().toLowerCase();
        const filteredTeachers = [...campusTeachers]
          .filter((t) => {
            if (!q) return true;
            return `${t.name || ''} ${t.subject || ''}`.toLowerCase().includes(q);
          })
          .sort((a, b) => (a.activeClasses || 0) - (b.activeClasses || 0));

        return (
          <div
            className="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => {
              setAssignModalClass(null);
              setAssignTeacherSearch('');
            }}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.32)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 px-5 py-4 bg-slate-50/80 border-b-2 border-slate-200">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-zinc-950">
                      Phân công Giảng viên phụ trách
                    </h3>
                    <p className="text-xs text-zinc-600 mt-0.5 truncate">
                      {String(assignModalClass.name || '').replace(/—/g, '·')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAssignModalClass(null);
                    setAssignTeacherSearch('');
                    setAssignTeacherPage(1);
                  }}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(() => {
                const pageSize = 5;
                const totalPages = Math.max(1, Math.ceil(filteredTeachers.length / pageSize));
                const safePage = Math.min(assignTeacherPage, totalPages);
                const pagedTeachers = filteredTeachers.slice((safePage - 1) * pageSize, safePage * pageSize);
                const pickedTeacherObj = campusTeachers.find((t) => String(t.id) === String(selectedTeacherForAssign));

                return (
                  <form onSubmit={handleConfirmAssignTeacher}>
                    <div className="p-5 space-y-3">
                      {/* Search box */}
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={assignTeacherSearch}
                          onChange={(e) => {
                            setAssignTeacherSearch(e.target.value);
                            setAssignTeacherPage(1);
                          }}
                          placeholder="Tìm theo tên giảng viên hoặc chuyên môn..."
                          className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-zinc-50/60 focus:bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      {pickedTeacherObj && (
                        <div className="px-3 py-2 rounded-lg bg-blue-50/80 border border-blue-100 flex items-center justify-between gap-2 text-xs">
                          <span className="text-blue-900 truncate">
                            Đang chọn: <strong className="font-semibold">{pickedTeacherObj.name}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedTeacherForAssign('')}
                            className="text-blue-700 hover:underline font-medium shrink-0 cursor-pointer"
                          >
                            Bỏ chọn
                          </button>
                        </div>
                      )}

                      {/* Paginated 5-per-page Teacher List (Fixed min-height so pagination buttons never jump!) */}
                      <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden min-h-[290px] bg-white">
                        {pagedTeachers.length === 0 ? (
                          <div className="py-8 text-center text-xs text-zinc-600">
                            Không tìm thấy giảng viên phù hợp.
                          </div>
                        ) : (
                          pagedTeachers.map((t) => {
                            const isPicked = String(selectedTeacherForAssign) === String(t.id);
                            const loadCls =
                              (t.activeClasses || 0) === 0
                                ? 'text-emerald-700'
                                : 'text-zinc-600';
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setSelectedTeacherForAssign(t.id);
                                  setAssignError('');
                                }}
                                className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                                  isPicked ? 'bg-blue-50/80' : 'bg-white hover:bg-zinc-50'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className={`text-sm font-semibold truncate ${isPicked ? 'text-blue-700' : 'text-zinc-950'}`}>
                                    {t.name}
                                  </div>
                                  <div className="text-xs text-zinc-600 truncate mt-0.5">
                                    {t.subject || 'Giảng viên chuyên môn'}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span className={`text-xs font-medium tabular-nums ${loadCls}`}>
                                    {(t.activeClasses || 0) === 0 ? 'Chưa phân lớp' : `${t.activeClasses} lớp`}
                                  </span>
                                  <span
                                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                      isPicked
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-zinc-300 bg-white'
                                    }`}
                                  >
                                    {isPicked && <CheckCircle2 className="w-3 h-3" />}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {/* Compact Pagination Footer */}
                      {filteredTeachers.length > pageSize && (
                        <div className="flex items-center justify-between text-xs text-zinc-600">
                          <span className="tabular-nums">
                            Trang {safePage} / {totalPages} ({filteredTeachers.length} giảng viên)
                          </span>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setAssignTeacherPage((p) => Math.max(1, p - 1))}
                              className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                            >
                              Trước
                            </button>
                            <button
                              type="button"
                              disabled={safePage >= totalPages}
                              onClick={() => setAssignTeacherPage((p) => Math.min(totalPages, p + 1))}
                              className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                            >
                              Sau
                            </button>
                          </div>
                        </div>
                      )}

                      {assignError && (
                        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                          {assignError}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-zinc-50 border-t border-zinc-200">
                      <button
                        type="button"
                        onClick={() => {
                          setAssignModalClass(null);
                          setAssignTeacherSearch('');
                          setAssignTeacherPage(1);
                        }}
                        className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer transition-colors"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={assignBusy || !selectedTeacherForAssign}
                        className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        {assignBusy ? 'Đang lưu...' : 'Xác nhận phân công'}
                      </button>
                    </div>
                  </form>
                );
              })()}
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 2: TẠO ĐỢT HỌC MỚI (ACADEMIC TERM) — coss.com/ui Dialog */}
      {/* ========================================================================= */}
      {showTermModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowTermModal(false)}
        >
            <div
              className="bg-white rounded-2xl max-w-md w-full border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.32)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-slate-50/80 border-b-2 border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-zinc-950">Tạo đợt học mới</h3>
                  <p className="text-xs text-zinc-600 mt-0.5">Thiết lập kỳ đào tạo mới cho cơ sở.</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleFillSampleTermData}
                  className="h-8 px-2.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                  title="Điền tự động dữ liệu mẫu"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Điền mẫu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTermModal(false)}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateTermSubmit}>
              <div className="p-5 space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Mã đợt học</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: DOT1_2026"
                      value={termForm.code}
                      onChange={(e) => setTermForm({ ...termForm, code: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Năm học</label>
                    <input
                      type="text"
                      required
                      value={termForm.academicYear}
                      onChange={(e) => setTermForm({ ...termForm, academicYear: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">Tên đợt học</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Đợt 1 - Luyện thi ĐGNL ĐHQG-HCM 2026"
                    value={termForm.name}
                    onChange={(e) => setTermForm({ ...termForm, name: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Ngày bắt đầu</label>
                    <input
                      type="date"
                      required
                      value={termForm.startDate}
                      onChange={(e) => setTermForm({ ...termForm, startDate: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Ngày kết thúc</label>
                    <input
                      type="date"
                      required
                      value={termForm.endDate}
                      onChange={(e) => setTermForm({ ...termForm, endDate: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTermModal(false)}
                  className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={termBusy}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {termBusy ? 'Đang tạo...' : 'Tạo đợt học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: TẠO / SỬA KHÓA HỌC (COURSE) — coss.com/ui Dialog */}
      {/* ========================================================================= */}
      {showCourseModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => {
            setShowCourseModal(false);
            setEditingCourseId(null);
          }}
        >
            <div
              className="bg-white rounded-2xl max-w-md w-full border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.32)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-slate-50/80 border-b-2 border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-zinc-950">
                    {editingCourseId ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}
                  </h3>
                  <p className="text-xs text-zinc-600 mt-0.5">Số buổi chuẩn, đơn giá và mức học phí.</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!editingCourseId && (
                  <button
                    type="button"
                    onClick={handleFillSampleCourseData}
                    className="h-8 px-2.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                    title="Điền tự động dữ liệu mẫu"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Điền mẫu</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowCourseModal(false);
                    setEditingCourseId(null);
                  }}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateCourseSubmit}>
              <div className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">Mã khóa học</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: CRS_DOT1_2026"
                    value={courseForm.code}
                    onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">Tên khóa học</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Khóa Luyện Thi ĐGNL Trọn Gói Đợt 1"
                    value={courseForm.name}
                    onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Số buổi chuẩn</label>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      value={courseForm.totalSessions}
                      onChange={(e) => {
                        const nextSessions = e.target.value;
                        setCourseForm((prev) => ({
                          ...prev,
                          totalSessions: nextSessions,
                          tuitionFee: computeCourseTuitionTotal(nextSessions, prev.pricePerSession)
                        }));
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Đơn giá / buổi (VND)</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={courseForm.pricePerSession}
                      onChange={(e) => {
                        const nextUnit = e.target.value;
                        setCourseForm((prev) => ({
                          ...prev,
                          pricePerSession: nextUnit,
                          tuitionFee: computeCourseTuitionTotal(prev.totalSessions, nextUnit)
                        }));
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Số tuần học</label>
                    <input
                      type="number"
                      min="4"
                      max="52"
                      value={courseForm.durationWeeks}
                      onChange={(e) => setCourseForm({ ...courseForm, durationWeeks: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Tổng học phí (VND)</label>
                    <input
                      type="number"
                      min="0"
                      value={courseForm.tuitionFee}
                      onChange={(e) => {
                        const nextFee = e.target.value;
                        setCourseForm((prev) => ({
                          ...prev,
                          tuitionFee: nextFee,
                          pricePerSession:
                            String(nextFee).trim() === ''
                              ? ''
                              : computeCoursePricePerSession(nextFee, prev.totalSessions)
                        }));
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-zinc-50 font-semibold text-zinc-950 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Ngưỡng đóng cổng (%)</label>
                    <input
                      type="number"
                      min="5"
                      max="100"
                      value={courseForm.maxEnrollmentProgressPct}
                      onChange={(e) => setCourseForm({ ...courseForm, maxEnrollmentProgressPct: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Tiến độ khóa (% tùy chọn)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Tự động từ buổi học"
                      value={courseForm.progressOverridePct}
                      onChange={(e) => setCourseForm({ ...courseForm, progressOverridePct: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 tabular-nums focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCourseModal(false);
                    setEditingCourseId(null);
                  }}
                  className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={courseBusy}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {courseBusy ? 'Đang lưu...' : 'Lưu khóa học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: MỞ LỚP HỌC MỚI KÈM LỊCH HỌC TUẦN — coss.com/ui Dialog */}
      {/* ========================================================================= */}
      {showCreateClassModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowCreateClassModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.32)] overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-slate-50/80 border-b-2 border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-zinc-950">Mở lớp học mới</h3>
                  <p className="text-xs text-zinc-600 mt-0.5">Trần sĩ số chuẩn tối đa 20 học sinh/lớp.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateClassModal(false)}
                aria-label="Đóng"
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClassSubmit} className="flex-1 overflow-y-auto flex flex-col">
              <div className="p-5 space-y-3.5 text-xs flex-1">
                <div>
                  <label className="block font-medium text-zinc-700 mb-1">Tên lớp học</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Toán & Tư duy Logic - Tăng tốc 01"
                    value={classForm.name}
                    onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Thuộc đợt học</label>
                    <select
                      value={classForm.termId}
                      onChange={(e) => setClassForm({ ...classForm, termId: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">-- Chọn đợt học --</option>
                      {termsList.map((t) => (
                        <option key={t.termId} value={t.termId}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Thuộc khóa học</label>
                    <select
                      value={classForm.courseId}
                      onChange={(e) => setClassForm({ ...classForm, courseId: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">-- Chọn khóa học --</option>
                      {coursesList.map((c) => (
                        <option key={c.courseId} value={c.courseId}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Miền kiến thức</label>
                    <select
                      value={classForm.focusDomain}
                      onChange={(e) => setClassForm({ ...classForm, focusDomain: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                    >
                      {DOMAIN_ORDER.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-zinc-700 mb-1">Giảng viên đứng lớp</label>
                    <select
                      value={classForm.teacherId}
                      onChange={(e) => setClassForm({ ...classForm, teacherId: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">-- Chọn giảng viên --</option>
                      {campusTeachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.activeClasses} lớp)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900">Lịch học cố định hằng tuần</span>
                    <span className="text-xs text-zinc-500">Tự động kiểm tra trùng phòng & GV</span>
                  </div>

                  {/* 2x2 grid so time inputs never truncate PM/AM */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-zinc-700 mb-1">Thứ trong tuần</label>
                      <select
                        value={classForm.dayOfWeek}
                        onChange={(e) => setClassForm({ ...classForm, dayOfWeek: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                      >
                        {Object.entries(DAY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-700 mb-1">Phòng học</label>
                      <input
                        type="text"
                        placeholder="VD: P.301"
                        value={classForm.room}
                        onChange={(e) => setClassForm({ ...classForm, room: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Giờ bắt đầu</label>
                      <TimeSlotSelect
                        ariaLabel="Giờ bắt đầu"
                        value={classForm.startTime}
                        maxTime="21:30"
                        onChange={(nextStart) =>
                          setClassForm((prev) => ({
                            ...prev,
                            startTime: nextStart,
                            endTime: resolveNextValidEndTime(nextStart, prev.startTime, prev.endTime)
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Giờ kết thúc</label>
                      <TimeSlotSelect
                        ariaLabel="Giờ kết thúc"
                        value={classForm.endTime}
                        minTime={classForm.startTime}
                        showDurationFrom={classForm.startTime}
                        onChange={(nextEnd) =>
                          setClassForm((prev) => ({ ...prev, endTime: nextEnd }))
                        }
                      />
                    </div>
                  </div>

                  {/* Quick Room Suggestion Chips */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs text-zinc-600 font-medium">Gợi ý phòng:</span>
                    {['P.301', 'P.302', 'P.303', 'P.304', 'P.305', 'Lab 01', 'Lab 02'].map((rm) => (
                      <button
                        key={rm}
                        type="button"
                        onClick={() => setClassForm({ ...classForm, room: rm })}
                        className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          classForm.room === rm
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {rm}
                      </button>
                    ))}
                  </div>

                  {createClassConflict && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-rose-900">Không thể mở lớp do xung đột lịch</div>
                        <div className="mt-0.5">{createClassConflict.message}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCreateClassModal(false)}
                  className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={createClassBusy || !!createClassConflict}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {createClassBusy ? 'Đang mở lớp...' : 'Mở lớp & Sinh lịch học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: QUẢN LÝ THỜI KHÓA BIỂU & BUỔI HỌC OFFLINE CỦA LỚP (CLEAN 2-COL) */}
      {/* ========================================================================= */}
      {scheduleModalClass && (() => {
        const weeklySlots = Array.isArray(scheduleModalClass.weeklySchedules)
          ? scheduleModalClass.weeklySchedules
          : [];
        const currentDurationLabel = computeSlotDurationLabel(
          scheduleSlotForm.startTime,
          scheduleSlotForm.endTime
        );
        const upcomingList = classSessions.filter((s) => String(s.status || '').toUpperCase() !== 'COMPLETED');
        const completedList = classSessions.filter((s) => String(s.status || '').toUpperCase() === 'COMPLETED');
        const activeFilter =
          sessionStatusFilter === 'UPCOMING' && upcomingList.length === 0 && completedList.length > 0
            ? 'ALL'
            : sessionStatusFilter;
        const filteredSessions =
          activeFilter === 'UPCOMING'
            ? upcomingList
            : activeFilter === 'COMPLETED'
              ? completedList
              : classSessions;
        const pageSize = 6;
        const totalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));
        const safePage = Math.min(sessionPage, totalPages);
        const pageItems = filteredSessions.slice((safePage - 1) * pageSize, safePage * pageSize);

        return (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setScheduleModalClass(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.34)] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Clean Monochrome Modal Header */}
            <div className="px-6 py-4 bg-white border-b-2 border-slate-200 flex items-start justify-between gap-4 shrink-0">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  <Calendar className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3
                    className="text-base font-extrabold text-slate-950 leading-snug truncate"
                    title={scheduleModalClass.name}
                  >
                    {String(scheduleModalClass.name || '').replace(/—/g, '·')}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono font-bold text-slate-800 tabular-nums">
                      {weeklySlots.length} ca/tuần
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono font-bold text-slate-800 tabular-nums">
                      {classSessions.length} buổi Offline
                    </span>
                    <span className="text-slate-500 truncate max-w-[360px]">
                      {formatCompactSchedule(scheduleModalClass.scheduleSummary, weeklySlots)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setScheduleModalClass(null)}
                aria-label="Đóng"
                className="w-9 h-9 rounded-xl border-2 border-slate-300/90 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-600 flex items-center justify-center cursor-pointer shrink-0 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Structured 2-Column Body */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/55">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN (7 Cols): Weekly Slots + Time-Select Editor */}
                <div className="lg:col-span-7 space-y-5">
                  {/* 1. Current Weekly Slots */}
                  <div className="rounded-2xl border-2 border-slate-300/90 bg-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.12)] overflow-hidden">
                    <div className="px-4 py-3 border-b-2 border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Ca học cố định trong tuần ({weeklySlots.length})
                      </h4>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Lặp hằng tuần
                      </span>
                    </div>

                    {weeklySlots.length === 0 ? (
                      <div className="px-4 py-5 flex items-center gap-3 text-xs text-slate-600">
                        <span className="w-9 h-9 rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </span>
                        <div className="leading-relaxed">
                          <div className="font-bold text-slate-800">Chưa có ca học cố định</div>
                          <div className="text-slate-500">
                            Chọn thứ, khung giờ 24h và phòng học ở khung bên dưới để khởi tạo lịch cho lớp.
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="divide-y-2 divide-slate-100">
                        {weeklySlots.map((slot, sIdx) => {
                          const isEditing = editingSlotIdx === sIdx;
                          const slotStart = String(slot.startTime || '').slice(0, 5);
                          const slotEnd = String(slot.endTime || '').slice(0, 5);
                          const slotDur = computeSlotDurationLabel(slotStart, slotEnd);
                          return (
                            <div
                              key={`slot-${sIdx}`}
                              className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                                isEditing ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50/80'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white font-mono font-extrabold flex items-center justify-center text-[11px] shrink-0 tabular-nums">
                                  #{sIdx + 1}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-extrabold text-slate-950 font-mono tabular-nums">
                                      {DAY_LABELS[slot.dayOfWeek] || `Thứ ${slot.dayOfWeek}`} · {slotStart}–{slotEnd}
                                    </span>
                                    {slotDur && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-600">
                                        {slotDur}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-slate-500 mt-0.5">
                                    Phòng <strong className="text-slate-900">{slot.room || 'Chưa xếp'}</strong>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleStartEditSlot(slot, sIdx)}
                                  className="h-8 px-2.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                                  <span>Sửa</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteWeeklySlot(sIdx)}
                                  disabled={scheduleSaving}
                                  className="w-8 h-8 rounded-xl border-2 border-transparent hover:border-[#EEACA8] text-slate-500 hover:text-[#8C1922] hover:bg-[#FCE3E1]/70 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
                                  title="Xóa ca học này"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 2. Add / Edit Slot Form (Strict 24h Select-Only Time Picker, Monochrome Polish) */}
                  <form
                    onSubmit={handleSaveWeeklySlotAndGenerate}
                    className="rounded-2xl border-2 border-slate-300/90 bg-white p-4 sm:p-5 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.12)] space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-slate-100">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-extrabold text-slate-950">
                          {editingSlotIdx !== null
                            ? `Cập nhật Ca học #${editingSlotIdx + 1}`
                            : 'Thêm ca học mới'}
                        </h4>
                        {currentDurationLabel && (
                          <span className="px-2 py-0.5 rounded-md border border-slate-300 bg-slate-100 font-mono text-[11px] font-bold text-slate-700 tabular-nums">
                            {currentDurationLabel}
                          </span>
                        )}
                      </div>
                      {editingSlotIdx !== null && (
                        <button
                          type="button"
                          onClick={handleCancelEditSlot}
                          className="text-xs text-slate-600 hover:text-slate-950 underline font-bold cursor-pointer"
                        >
                          Hủy sửa
                        </button>
                      )}
                    </div>

                    {/* Quick Shift Presets (1-click 24h shift selector) */}
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Chọn nhanh khung ca chuẩn
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {STANDARD_SHIFT_PRESETS.map((preset) => {
                          const isPresetActive =
                            scheduleSlotForm.startTime === preset.start &&
                            scheduleSlotForm.endTime === preset.end;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setScheduleSlotForm((prev) => ({
                                  ...prev,
                                  startTime: preset.start,
                                  endTime: preset.end
                                }))
                              }
                              className={`h-8 px-2.5 rounded-xl border-2 text-[11px] font-bold font-mono tabular-nums cursor-pointer transition-all ${
                                isPresetActive
                                  ? 'bg-blue-700 border-blue-700 text-white shadow-xs'
                                  : 'bg-slate-50 border-slate-200 hover:border-blue-500 text-slate-700 hover:text-blue-800 hover:bg-white'
                              }`}
                            >
                              {preset.label} · {preset.start}–{preset.end}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Labelled 2x2 Input Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Thứ trong tuần
                        </label>
                        <select
                          value={scheduleSlotForm.dayOfWeek}
                          onChange={(e) =>
                            setScheduleSlotForm({ ...scheduleSlotForm, dayOfWeek: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border-2 border-slate-300/90 bg-white text-xs font-bold text-slate-900 shadow-[0_3px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 cursor-pointer"
                        >
                          {Object.entries(DAY_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Phòng học
                        </label>
                        <input
                          type="text"
                          placeholder="VD: P.301"
                          value={scheduleSlotForm.room}
                          onChange={(e) =>
                            setScheduleSlotForm({ ...scheduleSlotForm, room: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border-2 border-slate-300/90 bg-white font-mono text-xs font-bold text-slate-900 shadow-[0_3px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Giờ bắt đầu
                        </label>
                        <TimeSlotSelect
                          ariaLabel="Giờ bắt đầu"
                          value={scheduleSlotForm.startTime}
                          maxTime="21:30"
                          onChange={(nextStart) =>
                            setScheduleSlotForm((prev) => ({
                              ...prev,
                              startTime: nextStart,
                              endTime: resolveNextValidEndTime(nextStart, prev.startTime, prev.endTime)
                            }))
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Giờ kết thúc
                        </label>
                        <TimeSlotSelect
                          ariaLabel="Giờ kết thúc"
                          value={scheduleSlotForm.endTime}
                          minTime={scheduleSlotForm.startTime}
                          showDurationFrom={scheduleSlotForm.startTime}
                          onChange={(nextEnd) =>
                            setScheduleSlotForm((prev) => ({ ...prev, endTime: nextEnd }))
                          }
                        />
                      </div>
                    </div>

                    {/* Restrained Monochrome Room Suggestion Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mr-1">
                        Phòng:
                      </span>
                      {['P.301', 'P.302', 'P.303', 'P.304', 'P.305', 'Lab 01', 'Lab 02'].map((rm) => (
                        <button
                          key={rm}
                          type="button"
                          onClick={() => setScheduleSlotForm({ ...scheduleSlotForm, room: rm })}
                          className={`h-7 px-2.5 rounded-lg border-2 font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                            scheduleSlotForm.room === rm
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-blue-500 hover:text-blue-800'
                          }`}
                        >
                          {rm}
                        </button>
                      ))}
                    </div>

                    {scheduleSlotConflict && (
                      <div className="p-3 rounded-xl bg-[#FCE3E1]/80 border-2 border-[#EEACA8] text-[#8C1922] text-xs flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#C83E3B] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">Xung đột lịch hoặc phòng học</div>
                          <div className="mt-0.5">{scheduleSlotConflict.message}</div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-2 border-t-2 border-slate-100">
                      {editingSlotIdx !== null && (
                        <button
                          type="button"
                          onClick={handleCancelEditSlot}
                          className="h-9 px-3.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-600 text-slate-700 hover:text-blue-800 text-xs font-bold cursor-pointer transition-colors"
                        >
                          Hủy
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={scheduleSaving || !!scheduleSlotConflict}
                        className="h-10 px-5 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shadow-[0_10px_20px_-6px_rgba(29,78,216,0.45)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        {scheduleSaving
                          ? 'Đang đồng bộ...'
                          : editingSlotIdx !== null
                            ? 'Lưu thay đổi & Đồng bộ'
                            : 'Lưu ca học & Sinh buổi học'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* RIGHT COLUMN (5 Cols): Generated Offline Sessions Panel */}
                <div className="lg:col-span-5 rounded-2xl border-2 border-slate-300/90 bg-white shadow-[0_10px_24px_-12px_rgba(15,23,42,0.12)] overflow-hidden flex flex-col">
                  <div className="px-4 py-3 border-b-2 border-slate-200 bg-slate-50/70 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Buổi học Offline ({classSessions.length})
                      </h4>
                      {totalPages > 1 && (
                        <span className="font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                          {safePage}/{totalPages}
                        </span>
                      )}
                    </div>

                    {classSessions.length > 0 && (
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border-2 border-slate-200 bg-slate-100">
                        {[
                          { key: 'UPCOMING', label: `Sắp học (${upcomingList.length})` },
                          { key: 'COMPLETED', label: `Xong (${completedList.length})` },
                          { key: 'ALL', label: `Tất cả (${classSessions.length})` }
                        ].map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => {
                              setSessionStatusFilter(t.key);
                              setSessionPage(1);
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                              activeFilter === t.key
                                ? 'bg-blue-700 text-white shadow-xs'
                                : 'text-slate-600 hover:text-blue-800'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-h-[348px] flex flex-col justify-between [overflow-anchor:none]">
                    {sessionsLoading ? (
                      <div className="flex-1 flex items-center justify-center p-6 text-xs font-medium text-slate-500">
                        Đang tải danh sách buổi học...
                      </div>
                    ) : pageItems.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
                        <span className="w-10 h-10 rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-400 flex items-center justify-center">
                          <Calendar className="w-4.5 h-4.5" />
                        </span>
                        <div className="text-xs font-bold text-slate-700">Chưa có buổi học Offline</div>
                        <p className="text-[11px] text-slate-500 max-w-[220px] leading-relaxed">
                          Sau khi lưu ca học cố định bên trái, hệ thống sẽ tự sinh lịch từng buổi tại đây.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y-2 divide-slate-100">
                        {pageItems.map((ses) => {
                          const statusUpper = String(ses.status || '').toUpperCase();
                          const statusMeta =
                            statusUpper === 'COMPLETED'
                              ? { dot: 'bg-[#137A55]', text: 'text-[#0E5138]', label: 'Hoàn thành' }
                              : statusUpper === 'CANCELLED'
                                ? { dot: 'bg-[#C83E3B]', text: 'text-[#8C1922]', label: 'Đã hủy' }
                                : { dot: 'bg-blue-700', text: 'text-blue-800', label: 'Đã lên lịch' };
                          return (
                            <div
                              key={ses.sessionId}
                              className="px-4 py-2.5 flex items-center justify-between gap-2.5 hover:bg-slate-50/80 transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-950 tabular-nums truncate">
                                  Buổi #{ses.sessionNo} · {ses.dayOfWeekLabel || ''} ({ses.sessionDate})
                                </div>
                                <div className="font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                                  {String(ses.startTime || '').slice(0, 5)}–{String(ses.endTime || '').slice(0, 5)} ·{' '}
                                  <span className="font-bold text-slate-800">{ses.room}</span>
                                </div>
                              </div>
                              <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold shrink-0 whitespace-nowrap ${statusMeta.text}`}>
                                <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
                                <span>{statusMeta.label}</span>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {totalPages > 1 && (
                      <div className="px-4 py-2.5 border-t-2 border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600">
                        <span className="font-mono text-[11px] font-bold tabular-nums">
                          Trang {safePage} / {totalPages}
                        </span>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setSessionPage((p) => Math.max(1, p - 1))}
                            className="h-7 px-2.5 rounded-lg border-2 border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-[11px] font-bold cursor-pointer disabled:opacity-40"
                          >
                            Trước
                          </button>
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setSessionPage((p) => Math.min(totalPages, p + 1))}
                            className="h-7 px-2.5 rounded-lg border-2 border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-[11px] font-bold cursor-pointer disabled:opacity-40"
                          >
                            Sau
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Footer */}
            <div className="px-6 py-3.5 border-t-2 border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs font-medium text-slate-500">
                Hệ thống tự động kiểm tra trùng phòng học và trùng lịch giảng viên.
              </span>
              <button
                type="button"
                onClick={() => setScheduleModalClass(null)}
                className="h-9 px-4 rounded-xl border-2 border-slate-300 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-800 text-xs font-extrabold cursor-pointer transition-all"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 6: XẾP / CHUYỂN HỌC SINH & TỰ ĐỘNG TRÀN LỚP 20/20 — coss.com/ui Dialog */}
      {/* ========================================================================= */}
      {enrollModalClass && (() => {
        const sQuery = enrollStudentSearch.trim().toLowerCase();
        const eligibleStudents = campusStudentsList
          .filter(
            (s) =>
              (!s.campusId || !selectedCampus || String(s.campusId) === String(selectedCampus)) &&
              (!sQuery ||
                String(s.name || '').toLowerCase().includes(sQuery) ||
                String(s.email || '').toLowerCase().includes(sQuery))
          );
        const pageSize = 5;
        const totalPages = Math.max(1, Math.ceil(eligibleStudents.length / pageSize));
        const safePage = Math.min(enrollStudentPage, totalPages);
        const pagedStudents = eligibleStudents.slice((safePage - 1) * pageSize, safePage * pageSize);
        const pickedStudentObj = campusStudentsList.find((s) => String(s.id) === String(studentIdToEnroll));

        return (
          <div
            className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => {
              setEnrollModalClass(null);
              setEnrollStudentSearch('');
              setEnrollStudentPage(1);
            }}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.32)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-slate-50/80 border-b-2 border-slate-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-zinc-950">Xếp / Chuyển học sinh vào lớp</h3>
                    <p className="text-xs text-zinc-600 mt-0.5 truncate">
                      {String(enrollModalClass.name || '').replace(/—/g, '·')} ·{' '}
                      <span className="font-semibold text-zinc-900 tabular-nums">
                        {enrollModalClass.studentCount}/{enrollModalClass.maxCapacity} HS
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEnrollModalClass(null);
                    setEnrollStudentSearch('');
                    setEnrollStudentPage(1);
                  }}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEnrollOrTransferStudentSubmit}>
                <div className="p-5 space-y-3 text-xs">
                  <p className="text-xs text-zinc-600">
                    Mỗi lớp tối đa <strong className="font-semibold text-zinc-900">20 học sinh</strong>. Khi lớp đã đủ 20/20, hệ thống tự động mở lớp song song mới cho học sinh tiếp theo.
                  </p>

                  {/* Search student */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={enrollStudentSearch}
                      onChange={(e) => {
                        setEnrollStudentSearch(e.target.value);
                        setEnrollStudentPage(1);
                      }}
                      placeholder="Tìm theo tên hoặc email học viên trong cơ sở..."
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-zinc-50/60 focus:bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  {pickedStudentObj && (
                    <div className="px-3 py-2 rounded-lg bg-blue-50/80 border border-blue-100 flex items-center justify-between gap-2 text-xs">
                      <span className="text-blue-900 truncate">
                        Đang chọn: <strong className="font-semibold">{pickedStudentObj.name}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setStudentIdToEnroll('')}
                        className="text-blue-700 hover:underline font-medium shrink-0 cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  )}

                  {/* Paginated 5-per-page Student List (Fixed min-height so pagination buttons never jump!) */}
                  <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden min-h-[290px] bg-white">
                    {pagedStudents.length === 0 ? (
                      <div className="py-8 text-center text-xs text-zinc-600">
                        Không tìm thấy học viên phù hợp trong cơ sở.
                      </div>
                    ) : (
                      pagedStudents.map((s) => {
                        const isPicked = String(studentIdToEnroll) === String(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setStudentIdToEnroll(s.id)}
                            className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                              isPicked ? 'bg-blue-50/80' : 'bg-white hover:bg-zinc-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className={`text-sm font-medium truncate ${isPicked ? 'text-blue-700' : 'text-zinc-950'}`}>
                                {s.name}
                              </div>
                              <div className="text-xs text-zinc-600 truncate">{s.email}</div>
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                isPicked
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-zinc-300 bg-white'
                              }`}
                            >
                              {isPicked && <CheckCircle2 className="w-3 h-3" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Compact Pagination Footer */}
                  {eligibleStudents.length > pageSize && (
                    <div className="flex items-center justify-between text-xs text-zinc-600">
                      <span className="tabular-nums">
                        Trang {safePage} / {totalPages} ({eligibleStudents.length} học viên)
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setEnrollStudentPage((p) => Math.max(1, p - 1))}
                          className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                        >
                          Trước
                        </button>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setEnrollStudentPage((p) => Math.min(totalPages, p + 1))}
                          className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                        >
                          Sau
                        </button>
                      </div>
                    </div>
                  )}

                  {enrollResultNotice && (
                    <div
                      className={`p-3 rounded-lg border text-xs space-y-1 ${
                        enrollResultNotice.isOverflowTriggered
                          ? 'bg-blue-50 border-blue-200 text-blue-900'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <div className="font-semibold">{enrollResultNotice.message}</div>
                      <div className="text-xs">
                        Lớp chính thức: <strong>{enrollResultNotice.enrolledClassName}</strong> · Sĩ số:{' '}
                        <strong className="tabular-nums">
                          {enrollResultNotice.currentEnrolledCount}/{enrollResultNotice.maxCapacity} HS
                        </strong>{' '}
                        {enrollResultNotice.isFull ? '(Đầy 20/20)' : ''}
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEnrollModalClass(null);
                      setEnrollStudentSearch('');
                      setEnrollStudentPage(1);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer transition-colors"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    disabled={enrollBusy || !studentIdToEnroll}
                    className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {enrollBusy ? 'Đang xử lý...' : 'Xác nhận xếp lớp'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 7: XEM DANH SÁCH HỌC SINH TRONG Ô MA TRẬN XẾP LỚP (MỚI XẾP / TẤT CẢ) */}
      {/* ========================================================================= */}
      {clusterRosterModal && (() => {
        const allIds = Array.isArray(clusterRosterModal.studentIds) ? clusterRosterModal.studentIds : [];
        const newCount = Number(clusterRosterModal.newStudentsAssignedCount || 0);
        const existingCount = Math.max(0, allIds.length - newCount);
        const studentLookup = new Map(campusStudentsList.map((s) => [String(s.id).toLowerCase(), s]));

        const enriched = allIds.map((sid, idx) => {
          const key = String(sid || '').toLowerCase();
          const info = studentLookup.get(key);
          const isNew = newCount > 0 && idx >= existingCount;
          return {
            id: sid,
            name: info?.name || `Học viên #${String(sid || '').slice(0, 8).toUpperCase()}`,
            email: info?.email || '',
            isNew
          };
        });

        // Show newest first when viewing ALL so newly added students are immediately visible
        const newList = enriched.filter((s) => s.isNew);
        const activeTab = clusterRosterTab === 'NEW' && newList.length === 0 ? 'ALL' : clusterRosterTab;
        const visibleList =
          activeTab === 'NEW'
            ? newList
            : [...newList, ...enriched.filter((s) => !s.isNew)];

        const pageSize = 5;
        const totalPages = Math.max(1, Math.ceil(visibleList.length / pageSize));
        const safePage = Math.min(clusterRosterPage, totalPages);
        const pagedList = visibleList.slice((safePage - 1) * pageSize, safePage * pageSize);

        return (
          <div
            className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => setClusterRosterModal(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full border-2 border-slate-300/95 shadow-[0_28px_60px_-14px_rgba(15,23,42,0.32)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-slate-50/80 border-b-2 border-slate-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-zinc-950 truncate">
                      {String(clusterRosterModal.className || '').replace(/—/g, '·')}
                    </h3>
                    <p className="text-xs text-zinc-600 mt-0.5 tabular-nums">
                      Sĩ số {clusterRosterModal.studentCount}/20 HS
                      {newCount > 0 ? ` · +${newCount} học sinh mới xếp bổ sung` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClusterRosterModal(null)}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                {newList.length > 0 && (
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-100 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        setClusterRosterTab('NEW');
                        setClusterRosterPage(1);
                      }}
                      className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                        activeTab === 'NEW' ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Mới xếp (+{newList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setClusterRosterTab('ALL');
                        setClusterRosterPage(1);
                      }}
                      className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                        activeTab === 'ALL' ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Tất cả ({enriched.length})
                    </button>
                  </div>
                )}

                <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden h-[310px] bg-white">
                  {pagedList.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-zinc-600">
                      Chưa có học sinh nào trong danh sách này.
                    </div>
                  ) : (
                    pagedList.map((stu) => {
                      const initials = avatarInitials(String(stu.name || '').replace(/^H?c vi?n\s*#/i, ''), 'HS');

                      return (
                        <div
                          key={stu.id}
                          className="h-[62px] px-4 flex items-center justify-between gap-3 hover:bg-zinc-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                                stu.isNew
                                  ? 'bg-blue-600 text-white border border-blue-600'
                                  : 'bg-blue-600 text-white border border-blue-600'
                              }`}
                            >
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-zinc-950 truncate">{stu.name}</div>
                              <div className="text-xs text-zinc-600 truncate">
                                {stu.email || 'Chưa cập nhật email'}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${
                              stu.isNew
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            {stu.isNew ? 'Mới xếp' : 'Đang học'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Fixed-height pagination slot so switching between Mới xếp & Tất cả never jumps */}
                <div className="h-7 flex items-center justify-between text-xs text-zinc-600">
                  <span className="tabular-nums">
                    {visibleList.length > pageSize
                      ? `Trang ${safePage} / ${totalPages} (${visibleList.length} học sinh)`
                      : `Tổng ${visibleList.length} học sinh`}
                  </span>
                  {visibleList.length > pageSize && (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setClusterRosterPage((p) => Math.max(1, p - 1))}
                        className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                      >
                        Trước
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setClusterRosterPage((p) => Math.min(totalPages, p + 1))}
                        className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                      >
                        Sau
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setClusterRosterModal(null)}
                  className="h-9 px-4 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium cursor-pointer transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {(() => {
        const selectedDetailClass = detailClassId
          ? mergedClasses.find((c) => c.classId === detailClassId) || null
          : null;
        if (!selectedDetailClass) return null;
        return (
          <ManagerClassDetailDrawer
            cls={selectedDetailClass}
            domainMeta={getDomainMeta(selectedDetailClass.focusDomain)}
            conflicts={classConflictsMap[selectedDetailClass.classId] || []}
            studentsDirectory={campusStudentsList}
            weeklyGroups={groupWeeklySchedules(
              selectedDetailClass.weeklySchedules,
              selectedDetailClass.scheduleSummary
            )}
            refreshTick={classDetailRefreshTick}
            onClose={() => setDetailClassId(null)}
            onOpenEnroll={(targetCls) => {
              setEnrollModalClass(targetCls);
              setStudentIdToEnroll('');
              setEnrollResultNotice(null);
            }}
            onOpenSchedule={(targetCls) => handleOpenScheduleModal(targetCls)}
            onOpenAssignTeacher={(targetCls) => handleOpenAssignModal(targetCls)}
          />
        );
      })()}
    </div>
  );
}
