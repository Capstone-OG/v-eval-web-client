import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Lock,
  Users,
  UserCheck,
  GraduationCap,
  Sparkles,
  Plus,
  CheckCircle2,
  BarChart3,
  Layers,
  Calendar,
  TrendingUp,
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
  Trash2,
  X,
  Search,
  ArrowUpRight
} from 'lucide-react';
import { userService } from '../../services/userService';
import { practiceService } from '../../services/practiceService';
import { toast } from '../../context/ToastContext';
import EarlyWarningsMentorPanel from './EarlyWarningsMentorPanel';
import PromotionRecommendationsPanel from '../classes/PromotionRecommendationsPanel';
import { computeCourseTuitionTotal } from '../../utils/tuitionFlow2';

const DOMAIN_ORDER = [
  { code: 'DOM_LANG', short: 'Ngôn ngữ', name: 'Sử dụng Ngôn ngữ', icon: BookOpen },
  { code: 'DOM_MATH', short: 'Toán & Logic', name: 'Toán & Tư duy Logic', icon: Zap },
  { code: 'DOM_NAT_SCI', short: 'KH Tự nhiên', name: 'Khoa học Tự nhiên', icon: Sparkles },
  { code: 'DOM_SOC_SCI', short: 'KH Xã hội', name: 'Khoa học Xã hội', icon: Layers }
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

  const [campusesList, setCampusesList] = useState([]);
  const [selectedCampus, setSelectedCampus] = useState(assignedCampusId || '');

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
  const [teacherOpsSearch, setTeacherOpsSearch] = useState('');
  const [teacherOpsPage, setTeacherOpsPage] = useState(1);
  const [enrollStudentSearch, setEnrollStudentSearch] = useState('');
  const [enrollStudentPage, setEnrollStudentPage] = useState(1);
  const [clusterRosterModal, setClusterRosterModal] = useState(null);
  const [clusterRosterTab, setClusterRosterTab] = useState('ALL');
  const [clusterRosterPage, setClusterRosterPage] = useState(1);
  const [promotionPendingCount, setPromotionPendingCount] = useState(0);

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
        userService.getUsers({ role: 'STUDENT', page: 1, pageSize: 100 }).catch(() => ({ items: [] }))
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

  // Preload pending promotion count so the Sub-tab 3 badge is always accurate
  useEffect(() => {
    if (!selectedCampus) {
      setPromotionPendingCount(0);
      return;
    }
    let cancelled = false;
    practiceService
      .getPromotionRecommendations({ campusId: selectedCampus, status: 'PENDING' })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : Array.isArray(res?.data) ? res.data : [];
        setPromotionPendingCount(list.length);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedCampus]);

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
    const pricePerSession = Number(crs.pricePerSession || (totalSessions > 0 ? Math.round(Number(crs.tuitionFee || 0) / totalSessions) : 10000));
    setCourseForm({
      code: crs.code || '',
      name: crs.name || '',
      planType: crs.planType || 'STANDARD',
      durationWeeks: crs.durationWeeks || 12,
      totalSessions,
      pricePerSession,
      tuitionFee: Number(crs.tuitionFee || computeCourseTuitionTotal(totalSessions, pricePerSession)),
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
      const pricePerSession = Math.max(0, Number(courseForm.pricePerSession || 10000));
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
          tuitionFee: Number(courseForm.tuitionFee || computeCourseTuitionTotal(totalSessions, pricePerSession)),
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
          tuitionFee: Number(courseForm.tuitionFee || computeCourseTuitionTotal(totalSessions, pricePerSession)),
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
    let missingOps = 0;
    let full = 0;
    for (const cls of mergedClasses) {
      if (resolveClassRiskLevel(cls) === 'HIGH_RISK') highRisk++;
      const noSchedule = !cls.scheduleSummary || /chưa xếp lịch/i.test(cls.scheduleSummary);
      const lowCap = Number(cls.studentCount || 0) < 5;
      if (noSchedule || lowCap) missingOps++;
      if (cls.studentCount >= cls.maxCapacity) full++;
    }
    return { highRisk, missingOps, full };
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

  const formatCompactSchedule = (summary) => {
    const raw = String(summary || '').trim();
    if (!raw || /chưa xếp lịch/i.test(raw)) return 'Chưa xếp lịch';
    return raw
      .replace(/Thứ\s+Hai/gi, 'T2')
      .replace(/Thứ\s+Ba/gi, 'T3')
      .replace(/Thứ\s+Tư/gi, 'T4')
      .replace(/Thứ\s+Năm/gi, 'T5')
      .replace(/Thứ\s+Sáu/gi, 'T6')
      .replace(/Thứ\s+Bảy/gi, 'T7')
      .replace(/Chủ\s+Nhật/gi, 'CN')
      .replace(/\s*•\s*CS\d+[–-]/g, ' · ')
      .replace(/[()]/g, '')
      .replace(/;\s*/g, ' | ');
  };

  const managerDisplayName =
    currentUser?.fullName || currentUser?.email || 'Quản lý Học thuật Cơ sở';

  const sectionHeaderMeta = {
    dashboard: {
      title: 'Tổng quan & Điều phối Cơ sở',
      subtitle: 'Giám sát chất lượng 4 miền năng lực, sĩ số lớp và hàng đợi xử lý trong cơ sở phụ trách.'
    },
    classes_schedule: {
      title: 'Đợt học, Lớp học & Phân công Giảng viên',
      subtitle: 'Quản lý đợt đào tạo, khóa học, lịch học tuần và phân công giảng viên theo trần 20 HS/lớp.'
    },
    clustering: {
      title: 'Xếp lớp Đầu vào 4 Miền × 3 Cấp bậc',
      subtitle: 'Phân tầng học sinh theo ngưỡng 50% / 75%, đóng gói lớp tối đa 20 HS và bảo toàn học sinh cũ.'
    },
    escalations: {
      title: 'Cảnh báo Cấp 3 & Họp 3 bên',
      subtitle: 'Tiếp nhận hồ sơ chuyển cấp từ giảng viên và lập lịch họp 3 bên cùng phụ huynh.'
    }
  }[resolvedSection] || {
    title: 'Điều phối Học thuật Cơ sở',
    subtitle: 'Quản lý vận hành cơ sở đào tạo V-Eval.'
  };

  return (
    <div className="space-y-6 w-full pb-12">
      {/* 1. Clean coss-style Page Header (No gradient hero, no nested glass cards) */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-600">
            <span>{managerDisplayName}</span>
            <span className="text-zinc-300">/</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-800 font-semibold">
              <Building2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span className="truncate max-w-[360px]" title={currentCampusName}>
                {currentCampusName || 'Đang tải thông tin cơ sở...'}
              </span>
            </span>
            {!isGlobalRole && (
              <span className="inline-flex items-center gap-1 text-zinc-600">
                <Lock className="w-3 h-3 text-zinc-500" />
                <span>Cố định theo quyền cơ sở</span>
              </span>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            {sectionHeaderMeta.title}
          </h1>
          <p className="text-sm text-zinc-600">
            {sectionHeaderMeta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isGlobalRole && (
            <select
              value={selectedCampus}
              onChange={(e) => handleCampusSelectChange(e.target.value)}
              aria-label="Chọn cơ sở điều phối"
              className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-400 cursor-pointer max-w-[240px]"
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
            className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-zinc-600 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          {resolvedSection === 'dashboard' && (
            <button
              type="button"
              onClick={handleExportCampusReport}
              className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất báo cáo (.csv)</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile-only Section Switcher (Desktop already uses Sidebar; eliminates redundant tab bar!) */}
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
              className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                isActive
                  ? 'bg-zinc-900 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 2. Unified Flat KPI Strip — Shown ONLY on Dashboard overview tab */}
      {resolvedSection === 'dashboard' && (
      <section className="rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
            <span>Tổng học viên cơ sở</span>
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] leading-tight font-bold tracking-tight text-zinc-950 tabular-nums">
              {totalCampusStudents}
            </span>
            <span className="text-xs text-zinc-600">học viên</span>
          </div>
          <p className="text-xs text-zinc-600 tabular-nums">
            Sĩ số TB:{' '}
            <span className="font-semibold text-blue-700">
              {mergedClasses.length > 0
                ? `${Math.round(totalCampusStudents / mergedClasses.length)}/20 HS`
                : '0/20 HS'}
            </span>
          </p>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
            <span>Giảng viên phụ trách</span>
            <span className="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-700 inline-flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] leading-tight font-bold tracking-tight text-zinc-950 tabular-nums">
              {campusTeachers.length}
            </span>
            <span className="text-xs text-zinc-600">giảng viên</span>
          </div>
          <p className="text-xs text-zinc-600 tabular-nums">
            Đang đứng lớp:{' '}
            <span className="font-semibold text-zinc-900">
              {campusTeachers.filter((t) => t.activeClasses > 0).length} giảng viên
            </span>
          </p>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
            <span>Lớp học & Vận hành</span>
            <span className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
              operationalStats.missingOps > 0 ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-600'
            }`}>
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] leading-tight font-bold tracking-tight text-zinc-950 tabular-nums">
              {mergedClasses.length}
            </span>
            <span className="text-xs text-zinc-600">lớp ({termsList.length} đợt)</span>
          </div>
          <p className="text-xs text-zinc-600 tabular-nums">
            {operationalStats.missingOps > 0 ? (
              <span className="text-amber-700 font-semibold">
                {operationalStats.missingOps} lớp thiếu lịch / dưới 5 HS
              </span>
            ) : (
              <span>Đầy sĩ số: {operationalStats.full} lớp</span>
            )}
          </p>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
            <span>Độ làm chủ 4 miền TB</span>
            <span className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${
              overallCampusMasteryPct >= 65 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}>
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-[28px] leading-tight font-bold tracking-tight tabular-nums ${
              overallCampusMasteryPct >= 65 ? 'text-emerald-700' : overallCampusMasteryPct > 0 ? 'text-rose-700' : 'text-zinc-950'
            }`}>
              {overallCampusMasteryPct}%
            </span>
            <span className="text-xs text-zinc-600">toàn cơ sở</span>
          </div>
          <p className="text-xs text-zinc-600 flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                overallCampusMasteryPct === 0
                  ? 'bg-zinc-400'
                  : overallCampusMasteryPct >= 65
                    ? 'bg-emerald-600'
                    : 'bg-rose-600'
              }`}
            />
            <span className="font-medium text-zinc-800">
              {operationalStats.highRisk > 0
                ? `${operationalStats.highRisk} lớp nguy cơ cao`
                : overallCampusMasteryPct >= 65
                  ? 'Đạt ngưỡng ổn định'
                  : 'Cần tăng cường phụ đạo'}
            </span>
          </p>
        </div>
      </section>
      )}

      {/* ========================================================================= */}
      {/* SECTION 1: TỔNG QUAN & ĐỐI SÁNH CHẤT LƯỢNG CƠ SỞ (MGR_16, MGR_18, MGR_21) */}
      {/* ========================================================================= */}
      {resolvedSection === 'dashboard' && (
        <div className="space-y-5">
          {/* 4-Domain Mastery Strip (Domain identity dot + 3-tier mastery color: <50% red, 50-74% amber, >=75% emerald) */}
          {(campusHeatmap?.domainAverages || []).length > 0 && (
            <section className="rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
              {campusHeatmap.domainAverages.map((dom) => {
                const pct = normalizeMasteryPct(dom.averageMastery);
                const isSelected = filterDomainCode === dom.domainCode;
                const domainDotCls =
                  dom.domainCode === 'DOM_LANG'
                    ? 'bg-amber-500'
                    : dom.domainCode === 'DOM_MATH'
                      ? 'bg-blue-600'
                      : dom.domainCode === 'DOM_NAT_SCI'
                        ? 'bg-teal-600'
                        : 'bg-violet-600';
                const tierColor =
                  pct < 50
                    ? { bar: 'bg-rose-600', text: 'text-rose-700' }
                    : pct < 75
                      ? { bar: 'bg-amber-500', text: 'text-amber-700' }
                      : { bar: 'bg-emerald-600', text: 'text-emerald-700' };

                return (
                  <button
                    key={dom.domainCode}
                    type="button"
                    onClick={() =>
                      setFilterDomainCode((prev) => (prev === dom.domainCode ? 'ALL' : dom.domainCode))
                    }
                    className={`p-4 text-left hover:bg-zinc-50 transition-colors cursor-pointer space-y-2.5 ${
                      isSelected ? 'bg-blue-50/60' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${domainDotCls}`} />
                        <span className={`font-semibold truncate ${isSelected ? 'text-blue-700' : 'text-zinc-900'}`}>
                          {dom.domainName}
                        </span>
                      </span>
                      <span className={`text-sm font-bold tabular-nums ${tierColor.text}`}>
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${tierColor.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </section>
          )}

          {/* Comparative Class Quality Data Table (Single clean surface, zero nested cards, >= 12px text) */}
          <section className="rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] overflow-hidden">
            {/* Table Header & Segmented Quick Filters */}
            <div className="px-5 py-4 border-b border-zinc-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-950">
                  Đối sánh chất lượng lớp học trong cơ sở
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Hiển thị {dashboardTableClasses.length} / {mergedClasses.length} lớp · Cột in đậm tương ứng miền chuyên môn của lớp.
                </p>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-100 w-fit">
                {[
                  { key: 'ALL', label: `Tất cả (${filteredClasses.length})` },
                  { key: 'HIGH_RISK', label: `Nguy cơ cao (${operationalStats.highRisk})` },
                  { key: 'MISSING_OPS', label: `Thiếu lịch/GV (${operationalStats.missingOps})` },
                  { key: 'FULL', label: `Đầy sĩ số (${operationalStats.full})` }
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDashboardQuickFilter(opt.key)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      dashboardQuickFilter === opt.key
                        ? 'bg-white text-zinc-950 shadow-2xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Flat Filter Toolbar */}
            <div className="px-5 py-3 border-b border-zinc-200 bg-zinc-50/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={dashboardSearch}
                  onChange={(e) => setDashboardSearch(e.target.value)}
                  placeholder="Tìm tên lớp, giảng viên..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400"
                />
              </div>

              <select
                value={filterTermId}
                onChange={(e) => setFilterTermId(e.target.value)}
                aria-label="Lọc theo Đợt học"
                className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-400"
              >
                <option value="ALL">Tất cả Đợt học ({termsList.length})</option>
                {termsList.map((t) => (
                  <option key={t.termId} value={t.termId}>
                    {t.name} ({t.academicYear})
                  </option>
                ))}
              </select>

              <select
                value={filterCourseId}
                onChange={(e) => setFilterCourseId(e.target.value)}
                aria-label="Lọc theo Khóa học"
                className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-400"
              >
                <option value="ALL">Tất cả Khóa học ({coursesList.length})</option>
                {coursesList.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>

              <select
                value={filterDomainCode}
                onChange={(e) => setFilterDomainCode(e.target.value)}
                aria-label="Lọc theo Miền năng lực"
                className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-400"
              >
                <option value="ALL">Tất cả 4 Miền ĐGNL</option>
                {DOMAIN_ORDER.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={filterTeacherId}
                onChange={(e) => setFilterTeacherId(e.target.value)}
                aria-label="Lọc theo Giảng viên"
                className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-400"
              >
                <option value="ALL">Tất cả Giảng viên ({campusTeachers.length})</option>
                {campusTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.activeClasses} lớp)
                  </option>
                ))}
              </select>
            </div>

            {/* Clean Data Table */}
            <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-10 bg-zinc-50 border-b border-zinc-200 text-zinc-700">
                  <tr>
                    <th className="py-3 px-4 font-semibold min-w-[260px]">Lớp học & Giảng viên</th>
                    <th className="py-3 px-3 font-semibold text-center min-w-[96px]">Sĩ số</th>
                    {DOMAIN_ORDER.filter(
                      (d) => filterDomainCode === 'ALL' || d.code === filterDomainCode
                    ).map((d) => (
                      <th key={d.code} className="py-3 px-3 font-semibold text-center min-w-[112px]">
                        {d.short}
                      </th>
                    ))}
                    <th className="py-3 px-3 font-semibold text-left min-w-[125px]">Trạng thái</th>
                    <th className="py-3 px-4 font-semibold text-right min-w-[175px]">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {dashboardTableClasses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 px-4 text-center text-sm text-zinc-600">
                        Không có lớp học nào khớp với bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    dashboardTableClasses.map((cls) => {
                      const domMap = new Map(
                        (cls.domainMasteries || []).map((m) => [m.domainCode, m])
                      );
                      const hasHighRedZone = (cls.domainMasteries || []).some(
                        (m) => normalizeMasteryPct(m.strugglingRate) > 20
                      );
                      const isFull = cls.studentCount >= cls.maxCapacity;
                      const isNearFull = cls.studentCount >= 15 && cls.studentCount < cls.maxCapacity;
                      const capBarCls = isFull
                        ? 'bg-rose-600'
                        : isNearFull
                          ? 'bg-amber-600'
                          : 'bg-zinc-900';

                      const riskLevel = resolveClassRiskLevel(cls);
                      const riskMeta =
                        riskLevel === 'HIGH_RISK'
                          ? { dot: 'bg-rose-600', text: 'text-rose-700', label: 'Nguy cơ cao' }
                          : riskLevel === 'MEDIUM_RISK'
                            ? { dot: 'bg-amber-600', text: 'text-amber-700', label: 'Cần theo dõi' }
                            : { dot: 'bg-emerald-600', text: 'text-emerald-700', label: 'Ổn định' };

                      return (
                        <tr key={cls.classId} className="hover:bg-zinc-50/70 transition-colors">
                          <td className="py-3.5 px-4 align-middle">
                            <div className="font-semibold text-zinc-950 text-sm leading-snug">
                              {String(cls.name || '').replace(/—/g, '·')}
                            </div>
                            <div className="text-xs text-zinc-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-medium text-zinc-800">{cls.teacherName}</span>
                              <span className="text-zinc-300">·</span>
                              <span
                                className={
                                  /chưa xếp lịch/i.test(cls.scheduleSummary || '')
                                    ? 'text-amber-700 font-medium'
                                    : 'text-zinc-600'
                                }
                              >
                                {formatCompactSchedule(cls.scheduleSummary)}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-center align-middle">
                            <div className="font-semibold text-zinc-950 text-[13px] tabular-nums">
                              {cls.studentCount}/{cls.maxCapacity}
                            </div>
                            <div className="w-14 h-1.5 bg-zinc-200 rounded-full mx-auto mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isFull ? 'bg-rose-600' : isNearFull ? 'bg-amber-500' : 'bg-blue-600'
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
                            const valColor =
                              avgPct < 50 || weakPct > 20
                                ? 'text-rose-700'
                                : avgPct < 70
                                  ? 'text-amber-700'
                                  : 'text-emerald-700';

                            return (
                              <td
                                key={d.code}
                                className={`py-3.5 px-3 text-center align-middle tabular-nums ${
                                  isPrimaryDomain ? 'bg-zinc-50/60' : ''
                                }`}
                              >
                                <div
                                  className={`text-[13px] ${
                                    isPrimaryDomain ? `font-semibold ${valColor}` : 'font-medium text-zinc-600'
                                  }`}
                                >
                                  {avgPct}%
                                </div>
                                <div
                                  className={`text-xs mt-0.5 ${
                                    weakPct > 20 ? 'text-rose-700 font-medium' : 'text-zinc-600'
                                  }`}
                                >
                                  Yếu: {weakPct}%
                                </div>
                              </td>
                            );
                          })}

                          <td className="py-3.5 px-3 align-middle">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${riskMeta.text}`}>
                              <span className={`w-2 h-2 rounded-full shrink-0 ${riskMeta.dot}`} />
                              <span>{riskMeta.label}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right align-middle">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenAssignModal(cls)}
                                className="h-8 px-2.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 font-medium text-xs cursor-pointer transition-colors"
                              >
                                Phân công GV
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenScheduleModal(cls)}
                                className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium text-xs cursor-pointer transition-colors"
                              >
                                Lịch học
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
          </section>
        </div>
      )}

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

        const getDomainMeta = (code) => {
          switch (code) {
            case 'DOM_LANG':
              return { label: 'Ngôn ngữ', dot: 'bg-amber-500' };
            case 'DOM_MATH':
              return { label: 'Toán & Logic', dot: 'bg-blue-600' };
            case 'DOM_NAT_SCI':
              return { label: 'KH Tự nhiên', dot: 'bg-teal-600' };
            case 'DOM_SOC_SCI':
              return { label: 'KH Xã hội', dot: 'bg-violet-600' };
            default:
              return { label: 'Nền tảng chung', dot: 'bg-zinc-400' };
          }
        };

        return (
          <div className="space-y-5">
            {/* Clean coss-style Sub-Tab Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200">
              <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Phân mục điều phối lớp học">
                {[
                  { id: 'classes', label: 'Lớp học & Giảng viên', count: mergedClasses.length },
                  { id: 'terms_courses', label: 'Đợt học & Khóa học', count: termsList.length + coursesList.length },
                  { id: 'promotions', label: 'Duyệt lên lớp Nâng cao', count: promotionPendingCount, highlight: promotionPendingCount > 0 }
                ].map((tab) => {
                  const isActive = classOpsSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setClassOpsSubTab(tab.id)}
                      className={`px-3.5 py-2.5 text-sm font-medium border-b-2 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                        isActive
                          ? 'border-blue-600 text-blue-700'
                          : 'border-transparent text-zinc-600 hover:text-zinc-900 hover:border-zinc-300'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                          tab.highlight
                            ? 'bg-amber-100 text-amber-800'
                            : isActive
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* SUB-TAB 1: LỚP HỌC & GIẢNG VIÊN */}
            {classOpsSubTab === 'classes' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left 7 Cols: Flat Class Directory */}
                <section className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white overflow-hidden">
                  <div className="px-5 py-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-zinc-950">
                        Danh sách lớp học ({visibleOpsClasses.length})
                      </h2>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        Sĩ số chuẩn tối đa 20 học sinh/lớp. Xếp học sinh, phân công giảng viên và lịch phòng học.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenCreateClassModal}
                      className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Mở lớp mới</span>
                    </button>
                  </div>

                  {/* Search + Domain Filter Toolbar */}
                  <div className="px-5 py-3 border-b border-zinc-200 bg-zinc-50/50 space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={classOpsSearch}
                        onChange={(e) => setClassOpsSearch(e.target.value)}
                        placeholder="Tìm theo tên lớp, giảng viên hoặc phòng học..."
                        className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFilterDomainCode('ALL')}
                        className={`h-8 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                          filterDomainCode === 'ALL'
                            ? 'bg-zinc-900 text-white'
                            : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        Tất cả ({mergedClasses.length})
                      </button>
                      {DOMAIN_ORDER.map((dom) => {
                        const cnt = mergedClasses.filter((c) => c.focusDomain === dom.code).length;
                        const active = filterDomainCode === dom.code;
                        const meta = getDomainMeta(dom.code);
                        return (
                          <button
                            key={dom.code}
                            type="button"
                            onClick={() => setFilterDomainCode(dom.code)}
                            className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              active
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full shrink-0 ${active ? 'bg-white' : meta.dot}`} />
                            <span>{dom.short} ({cnt})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Flat divide-y Class List (Zero nested cards) */}
                  <div className="divide-y divide-zinc-200 max-h-[640px] overflow-y-auto">
                    {visibleOpsClasses.length === 0 ? (
                      <p className="text-sm text-zinc-600 py-10 text-center">
                        Không tìm thấy lớp học nào khớp bộ lọc hiện tại.
                      </p>
                    ) : (
                      visibleOpsClasses.map((cls) => {
                        const isFull = cls.studentCount >= cls.maxCapacity;
                        const isNear = cls.studentCount >= 15 && cls.studentCount < cls.maxCapacity;
                        const barColor = isFull
                          ? 'bg-rose-600'
                          : isNear
                            ? 'bg-amber-500'
                            : 'bg-blue-600';
                        const countTextColor = isFull
                          ? 'text-rose-700'
                          : isNear
                            ? 'text-amber-700'
                            : 'text-zinc-900';
                        const domMeta = getDomainMeta(cls.focusDomain);
                        const hasConflict = classConflictsMap[cls.classId]?.length > 0;
                        const isNoSchedule = /chưa xếp lịch/i.test(cls.scheduleSummary || '');

                        return (
                          <div
                            key={cls.classId}
                            className="px-5 py-4 hover:bg-zinc-50/70 transition-colors space-y-3"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-zinc-950 leading-snug">
                                    {String(cls.name || '').replace(/—/g, '·')}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                                    <span className={`w-2 h-2 rounded-full shrink-0 ${domMeta.dot}`} />
                                    <span>{domMeta.label}</span>
                                  </span>
                                </div>

                                <div className="text-xs text-zinc-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span>
                                    GV: <strong className="font-medium text-zinc-900">{cls.teacherName}</strong>
                                  </span>
                                  <span className="text-zinc-300">·</span>
                                  <span className={isNoSchedule ? 'text-amber-700 font-medium' : 'text-zinc-600'}>
                                    {formatCompactSchedule(cls.scheduleSummary)}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right shrink-0 space-y-1">
                                <div className={`text-xs font-semibold tabular-nums ${countTextColor}`}>
                                  {cls.studentCount}/{cls.maxCapacity} {isFull ? 'Đầy' : 'HS'}
                                </div>
                                <div className="w-20 h-1.5 bg-zinc-200 rounded-full overflow-hidden ml-auto">
                                  <div
                                    className={`h-full rounded-full ${barColor}`}
                                    style={{
                                      width: `${Math.min(100, Math.round((cls.studentCount / Math.max(1, cls.maxCapacity)) * 100))}%`
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            {hasConflict && (
                              <div className="px-3 py-2 rounded-lg bg-rose-50 border-l-2 border-rose-600 text-xs text-rose-800 space-y-0.5">
                                <div className="font-semibold text-rose-900 flex items-center gap-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  <span>Xung đột lịch hoặc phòng học</span>
                                </div>
                                {classConflictsMap[cls.classId].map((msg, idx) => (
                                  <div key={idx} className="text-rose-800">· {msg}</div>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEnrollModalClass(cls);
                                  setStudentIdToEnroll('');
                                  setEnrollResultNotice(null);
                                }}
                                className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5 text-zinc-600" />
                                <span>Xếp / Chuyển HS</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenScheduleModal(cls)}
                                className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Calendar className="w-3.5 h-3.5 text-zinc-600" />
                                <span>Lịch học & Phòng</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenAssignModal(cls)}
                                className="h-8 px-3 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Phân công GV</span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* Right 5 Cols: Compact Campus Teacher Roster (Search + 6/page pagination, honest class count without fake /4 cap) */}
                {(() => {
                  const tQuery = teacherOpsSearch.trim().toLowerCase();
                  const filteredRoster = campusTeachers.filter((t) => {
                    if (!tQuery) return true;
                    return (
                      String(t.name || '').toLowerCase().includes(tQuery) ||
                      String(t.subject || '').toLowerCase().includes(tQuery) ||
                      String(t.email || '').toLowerCase().includes(tQuery)
                    );
                  });
                  const pageSize = 6;
                  const totalPages = Math.max(1, Math.ceil(filteredRoster.length / pageSize));
                  const safePage = Math.min(teacherOpsPage, totalPages);
                  const pagedTeachers = filteredRoster.slice((safePage - 1) * pageSize, safePage * pageSize);

                  return (
                    <section className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white overflow-hidden">
                      <div className="px-5 py-4 border-b border-zinc-200">
                        <h2 className="text-base font-semibold text-zinc-950">
                          Đội ngũ giảng viên ({campusTeachers.length})
                        </h2>
                        <p className="text-xs text-zinc-600 mt-0.5">
                          Danh sách giảng viên thuộc cơ sở và số lớp hiện đang phụ trách.
                        </p>
                      </div>

                      <div className="px-5 py-3 border-b border-zinc-200 bg-zinc-50/50">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={teacherOpsSearch}
                            onChange={(e) => {
                              setTeacherOpsSearch(e.target.value);
                              setTeacherOpsPage(1);
                            }}
                            placeholder="Tìm tên giảng viên hoặc chuyên môn..."
                            className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-400"
                          />
                        </div>
                      </div>

                      <div className="divide-y divide-zinc-200">
                        {pagedTeachers.length === 0 ? (
                          <p className="text-sm text-zinc-600 py-10 text-center">
                            Không tìm thấy giảng viên phù hợp.
                          </p>
                        ) : (
                          pagedTeachers.map((t) => {
                            const count = Number(t.activeClasses || 0);
                            return (
                              <div
                                key={t.id}
                                className="px-5 py-3 hover:bg-zinc-50/70 transition-colors flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-zinc-950 truncate">
                                    {t.name}
                                  </div>
                                  <div className="text-xs text-zinc-600 truncate mt-0.5">
                                    <span className="text-zinc-700 font-medium">{t.subject}</span>
                                    {t.email ? ` · ${t.email}` : ''}
                                  </div>
                                </div>

                                <span
                                  className={`px-2.5 py-1 rounded-md text-xs font-medium shrink-0 tabular-nums ${
                                    count === 0
                                      ? 'bg-zinc-100 text-zinc-600'
                                      : 'bg-blue-50 text-blue-700'
                                  }`}
                                >
                                  {count === 0 ? 'Chưa phân lớp' : `${count} lớp`}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {totalPages > 1 && (
                        <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50/50 flex items-center justify-between text-xs text-zinc-600">
                          <span className="tabular-nums">
                            Trang {safePage} / {totalPages}
                          </span>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setTeacherOpsPage((p) => Math.max(1, p - 1))}
                              className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                            >
                              Trước
                            </button>
                            <button
                              type="button"
                              disabled={safePage >= totalPages}
                              onClick={() => setTeacherOpsPage((p) => Math.min(totalPages, p + 1))}
                              className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                            >
                              Sau
                            </button>
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })()}
              </div>
            )}

            {/* SUB-TAB 2: ĐỢT HỌC & KHÓA HỌC */}
            {classOpsSubTab === 'terms_courses' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Academic Terms (Đợt học) */}
                <section className="lg:col-span-6 rounded-xl border border-zinc-200 bg-white overflow-hidden">
                  <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-zinc-950">
                        Đợt học / Học kỳ ({termsList.length})
                      </h2>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        Quản lý kỳ học và trạng thái vận hành của cơ sở.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTermModal(true)}
                      className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tạo đợt học</span>
                    </button>
                  </div>

                  <div className="divide-y divide-zinc-200">
                    {termsList.length === 0 ? (
                      <div className="py-10 px-5 text-center space-y-3">
                        <p className="text-sm text-zinc-600">
                          Chưa có đợt học nào tại cơ sở này.
                        </p>
                        <button
                          type="button"
                          onClick={handlePrefillSampleTerm}
                          className="h-9 px-3.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Nạp đợt học mẫu</span>
                        </button>
                      </div>
                    ) : (
                      termsList.map((term) => (
                        <div
                          key={term.termId}
                          className="px-5 py-4 hover:bg-zinc-50/70 transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-sm font-semibold text-zinc-950">
                              {String(term.name || '').replace(/—/g, '·')}{' '}
                              <span className="text-xs font-medium text-blue-700">({term.code})</span>
                            </div>
                            <div className="text-xs text-zinc-600 tabular-nums">
                              Năm học {term.academicYear} · {term.startDate} đến {term.endDate}
                            </div>
                          </div>
                          <select
                            value={term.status || 'ACTIVE'}
                            onChange={(e) => handleToggleTermStatus(term, e.target.value)}
                            aria-label={`Trạng thái đợt học ${term.name}`}
                            className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-400 cursor-pointer shrink-0"
                          >
                            <option value="UPCOMING">Sắp diễn ra</option>
                            <option value="ACTIVE">Đang hoạt động</option>
                            <option value="COMPLETED">Đã kết thúc</option>
                            <option value="ARCHIVED">Lưu trữ</option>
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* Courses (Khóa học & Học phí) */}
                <section className="lg:col-span-6 rounded-xl border border-zinc-200 bg-white overflow-hidden">
                  <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-zinc-950">
                        Khóa học & Mức học phí ({coursesList.length})
                      </h2>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        Định mức học phí và sĩ số tối đa 20 học sinh/lớp.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenCreateCourse}
                      className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tạo khóa học</span>
                    </button>
                  </div>

                  <div className="divide-y divide-zinc-200">
                    {coursesList.length === 0 ? (
                      <div className="py-10 px-5 text-center space-y-3">
                        <p className="text-sm text-zinc-600">
                          Chưa có khóa học nào cho đợt tuyển sinh này.
                        </p>
                        <button
                          type="button"
                          onClick={handlePrefillSampleCourse}
                          className="h-9 px-3.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Nạp khóa học mẫu</span>
                        </button>
                      </div>
                    ) : (
                      coursesList.map((crs) => (
                        <div
                          key={crs.courseId}
                          className="px-5 py-4 hover:bg-zinc-50/70 transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="text-sm font-semibold text-zinc-950">
                              {crs.name}{' '}
                              <span className="text-xs font-medium text-blue-700">({crs.code})</span>
                            </div>
                            <div className="text-xs text-zinc-600 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                              <span>
                                {crs.totalSessions || 40} buổi × {Number(crs.pricePerSession || 10000).toLocaleString('vi-VN')}đ · {crs.durationWeeks} tuần · Tối đa {crs.maxClassSize || 20} HS/lớp
                              </span>
                              {crs.progressOverridePct !== null && crs.progressOverridePct !== undefined && (
                                <span
                                  className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                                    Number(crs.progressOverridePct) > Number(crs.maxEnrollmentProgressPct || 30)
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  Tiến độ {crs.progressOverridePct}%
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right tabular-nums">
                              <div className="text-sm font-semibold text-zinc-950">
                                {Number(crs.tuitionFee || 0).toLocaleString('vi-VN')} ₫
                              </div>
                              <div className="text-xs text-zinc-600">
                                {crs.totalClassesCount || 0} lớp đang mở
                              </div>
                            </div>
                            <div className="flex items-center gap-1 border-l border-zinc-200 pl-3">
                              <button
                                type="button"
                                onClick={() => handleOpenEditCourse(crs)}
                                title="Chỉnh sửa khóa học"
                                className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 hover:text-zinc-900 cursor-pointer transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCourse(crs)}
                                title="Xóa khóa học"
                                className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-rose-50 text-zinc-600 hover:text-rose-700 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* SUB-TAB 3: DUYỆT LÊN LỚP NÂNG CAO */}
            {classOpsSubTab === 'promotions' && (
              <PromotionRecommendationsPanel
                campusId={selectedCampus}
                availableClasses={mergedClasses}
                onPromoted={loadCampusOperationalData}
                onCountChange={setPromotionPendingCount}
              />
            )}
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SECTION 3: XẾP LỚP ĐẦU VÀO 4 MIỀN × 3 CẤP BẬC (coss.com/ui Flat Matrix)   */}
      {/* ========================================================================= */}
      {resolvedSection === 'clustering' && (
        <div className="space-y-5">
          {/* 1. Single Flat Configuration & Action Bar (No duplicate title, no purple AI callout) */}
          <form
            onSubmit={handleRunKMeansClustering}
            className="rounded-xl border border-zinc-200 bg-white overflow-hidden"
          >
            <div className="p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Ngưỡng Cơ bản (&lt; %)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={80}
                    value={foundationThresholdPct}
                    onChange={(e) => setFoundationThresholdPct(e.target.value)}
                    className="w-28 h-9 px-3 rounded-lg border border-zinc-200 bg-white text-sm font-semibold text-zinc-950 tabular-nums focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Ngưỡng Nâng cao (&ge; %)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={95}
                    value={advancedThresholdPct}
                    onChange={(e) => setAdvancedThresholdPct(e.target.value)}
                    className="w-28 h-9 px-3 rounded-lg border border-zinc-200 bg-white text-sm font-semibold text-zinc-950 tabular-nums focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="text-xs text-zinc-600 pb-2 tabular-nums">
                  Cơ bản &lt;{foundationThresholdPct}% · Tăng tốc {foundationThresholdPct}%–{Number(advancedThresholdPct) - 1}% · Nâng cao &ge;{advancedThresholdPct}%
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={clusteringLoading}
                  className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-blue-600 ${clusteringLoading ? 'animate-spin' : ''}`} />
                  <span>{clusteringLoading ? 'Đang mô phỏng...' : 'Chạy mô phỏng'}</span>
                </button>
                <button
                  type="button"
                  disabled={clusteringLoading}
                  onClick={() => executeKMeansClustering(false)}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Phê duyệt &amp; Xuất bản</span>
                </button>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50/60 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-700">
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={preserveExistingEnrollments}
                  onChange={(e) => setPreserveExistingEnrollments(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Chỉ xếp học sinh mới chưa có lớp (bảo toàn 100% lớp cũ)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={includeEmptyClasses}
                  onChange={(e) => setIncludeEmptyClasses(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Khởi tạo đủ khung 12 lớp (kể cả lớp 0 HS)</span>
              </label>
            </div>
          </form>

          {clusterError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{clusterError}</span>
            </div>
          )}

          {/* 2. Flat 4-Domain × 3-Tier Matrix Result (Zero nested cards, >= 12px text, WCAG AA) */}
          {clusterResult && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="px-5 py-3.5 rounded-xl border border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-zinc-800 font-medium">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      clusterResult.isDryRun ? 'bg-amber-500' : 'bg-emerald-600'
                    }`}
                  />
                  <span>
                    {clusterResult.message ||
                      `Đã phân bổ ${clusterResult.totalStudentsClustered} học sinh vào ma trận ${clusterResult.optimalK} lớp.`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {typeof clusterResult.excludedUndiagnosedCount === 'number' && clusterResult.excludedUndiagnosedCount > 0 && (
                    <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 font-medium">
                      Loại trừ {clusterResult.excludedUndiagnosedCount} HS chưa thi đầu vào
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-md font-medium tabular-nums ${
                      clusterResult.isDryRun
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {clusterResult.isDryRun ? 'Mô phỏng (chưa lưu)' : 'Đã xuất bản'} · {clusterResult.optimalK} lớp
                  </span>
                </div>
              </div>

              {/* Unified Matrix Table-Grid (4 Domain Rows × 3 Tier Columns) */}
              <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden divide-y divide-zinc-200">
                {DOMAIN_ORDER.map((dom) => {
                  const domainClasses = (clusterResult.clusters || []).filter(
                    (c) => c.domainCode === dom.code
                  );
                  const totalInDomain = domainClasses.reduce((acc, c) => acc + (c.studentCount || 0), 0);
                  const domainDotCls =
                    dom.code === 'DOM_LANG'
                      ? 'bg-amber-500'
                      : dom.code === 'DOM_MATH'
                        ? 'bg-blue-600'
                        : dom.code === 'DOM_NAT_SCI'
                          ? 'bg-teal-600'
                          : 'bg-violet-600';

                  return (
                    <div key={dom.code}>
                      {/* Domain Row Header */}
                      <div className="px-5 py-3 bg-zinc-50/70 border-b border-zinc-200 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${domainDotCls}`} />
                          <h2 className="text-sm font-semibold text-zinc-950">{dom.name}</h2>
                        </div>
                        <span className="text-xs font-medium text-zinc-600 tabular-nums">
                          {domainClasses.length} lớp · {totalInDomain} lượt xếp lớp
                        </span>
                      </div>

                      {/* 3 Flat Columns separated by crisp divide-x (Zero nested cards!) */}
                      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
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
                              ? 'bg-rose-600'
                              : avgPct < 75
                                ? 'bg-amber-500'
                                : 'bg-emerald-600';
                          const statusMeta =
                            cl.classStatus === 'READY'
                              ? { dot: 'bg-emerald-600', text: 'text-emerald-700', label: 'Đủ điều kiện mở lớp' }
                              : cl.classStatus === 'PENDING_MIN_CAPACITY'
                                ? { dot: 'bg-amber-500', text: 'text-amber-700', label: 'Đang gom lớp (< 5 HS)' }
                                : { dot: 'bg-zinc-400', text: 'text-zinc-600', label: 'Chưa có học sinh' };

                          return (
                            <div
                              key={cl.classId && cl.classId !== '00000000-0000-0000-0000-000000000000' ? cl.classId : `${dom.code}-${cl.clusterIndex}`}
                              className="p-5 flex flex-col justify-between gap-4 hover:bg-zinc-50/50 transition-colors"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-zinc-600">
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
                                        className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer transition-colors"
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
                                      className={`px-2 py-0.5 rounded-md text-xs font-semibold transition-colors ${
                                        cl.studentCount > 0
                                          ? 'text-zinc-900 hover:bg-zinc-100 cursor-pointer underline decoration-zinc-300 underline-offset-2'
                                          : 'text-zinc-500 cursor-default'
                                      }`}
                                    >
                                      {cl.studentCount}/20 HS
                                    </button>
                                  </div>
                                </div>

                                <h3 className="text-sm font-semibold text-zinc-950 leading-snug">
                                  {String(cl.className || '').replace(/—/g, '·')}
                                </h3>

                                <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusMeta.text}`}>
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dot}`} />
                                  <span>{statusMeta.label}</span>
                                </div>

                                <div className="space-y-1.5 pt-1">
                                  <div className="flex items-center justify-between text-xs tabular-nums">
                                    <span className="text-zinc-600">Độ nắm vững TB miền</span>
                                    <span className="font-semibold text-zinc-950">
                                      {cl.studentCount > 0 ? `${avgPct}%` : '—'}
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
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
                                  className="h-8 px-3 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors w-full"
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
      )}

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
              className="bg-white rounded-xl max-w-md w-full border border-zinc-200 shadow-2xl ring-1 ring-zinc-950/5 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 px-5 py-4 bg-zinc-50/70 border-b border-zinc-200">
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
            className="bg-white rounded-xl max-w-md w-full border border-zinc-200 shadow-2xl ring-1 ring-zinc-950/5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-zinc-50/70 border-b border-zinc-200 flex items-center justify-between gap-3">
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
            className="bg-white rounded-xl max-w-md w-full border border-zinc-200 shadow-2xl ring-1 ring-zinc-950/5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-zinc-50/70 border-b border-zinc-200 flex items-center justify-between gap-3">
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
                      onChange={(e) => setCourseForm({ ...courseForm, tuitionFee: e.target.value })}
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
            className="bg-white rounded-xl max-w-lg w-full border border-zinc-200 shadow-2xl ring-1 ring-zinc-950/5 overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-zinc-50/70 border-b border-zinc-200 flex items-center justify-between gap-3 shrink-0">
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
                      <label className="block font-medium text-zinc-700 mb-1">Giờ bắt đầu</label>
                      <input
                        type="time"
                        value={classForm.startTime}
                        onChange={(e) => setClassForm({ ...classForm, startTime: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-zinc-700 mb-1">Giờ kết thúc</label>
                      <input
                        type="time"
                        value={classForm.endTime}
                        onChange={(e) => setClassForm({ ...classForm, endTime: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-zinc-900 focus:outline-none focus:border-blue-600"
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
      {/* RIGHT SHEET / DRAWER: QUẢN LÝ THỜI KHÓA BIỂU & BUỔI HỌC OFFLINE CỦA LỚP */}
      {/* ========================================================================= */}
      {scheduleModalClass && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-[1px] flex justify-end"
          onClick={() => setScheduleModalClass(null)}
        >
          <div
            className="bg-white w-full max-w-xl h-full border-l border-zinc-200 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Sheet Header */}
            <div className="px-6 py-4 border-b border-zinc-200 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="text-xs font-medium text-zinc-600">Thời khóa biểu & Buổi học Offline</div>
                <h3 className="text-base font-semibold text-zinc-950 mt-0.5 truncate">
                  {String(scheduleModalClass.name || '').replace(/—/g, '·')}
                </h3>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Lịch hiện tại: {formatCompactSchedule(scheduleModalClass.scheduleSummary)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalClass(null)}
                aria-label="Đóng"
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Sheet Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* 1. Weekly Slots */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-zinc-950">
                    Ca học cố định trong tuần ({Array.isArray(scheduleModalClass.weeklySchedules) ? scheduleModalClass.weeklySchedules.length : 0})
                  </h4>
                  <span className="text-xs text-zinc-600">Tự động đối chiếu trùng phòng & GV</span>
                </div>

                {(!scheduleModalClass.weeklySchedules || scheduleModalClass.weeklySchedules.length === 0) ? (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    Lớp chưa có ca học cố định nào. Hãy thiết lập ít nhất 1 ca học ở biểu mẫu bên dưới.
                  </div>
                ) : (
                  <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-200 overflow-hidden">
                    {scheduleModalClass.weeklySchedules.map((slot, sIdx) => {
                      const isEditing = editingSlotIdx === sIdx;
                      return (
                        <div
                          key={`slot-${sIdx}`}
                          className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                            isEditing ? 'bg-blue-50/60' : 'bg-white hover:bg-zinc-50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 font-semibold flex items-center justify-center text-xs shrink-0 tabular-nums">
                              #{sIdx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-zinc-950 tabular-nums">
                                {DAY_LABELS[slot.dayOfWeek] || `Thứ ${slot.dayOfWeek}`} · {String(slot.startTime || '').slice(0, 5)}–{String(slot.endTime || '').slice(0, 5)}
                              </div>
                              <div className="text-xs text-zinc-600">
                                Phòng học: <span className="font-medium text-zinc-900">{slot.room || 'Chưa xếp'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditSlot(slot, sIdx)}
                              className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-zinc-600" />
                              <span>Đổi phòng/giờ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWeeklySlot(sIdx)}
                              disabled={scheduleSaving}
                              className="w-8 h-8 rounded-lg text-zinc-500 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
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

              {/* 2. Add / Edit Slot Form */}
              <form
                onSubmit={handleSaveWeeklySlotAndGenerate}
                className="pt-5 border-t border-zinc-200 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-zinc-950">
                    {editingSlotIdx !== null
                      ? `Cập nhật Ca học #${editingSlotIdx + 1}`
                      : 'Thêm ca học mới & đồng bộ buổi học'}
                  </h4>
                  {editingSlotIdx !== null && (
                    <button
                      type="button"
                      onClick={handleCancelEditSlot}
                      className="text-xs text-zinc-600 hover:text-zinc-950 underline font-medium cursor-pointer"
                    >
                      Hủy chỉnh sửa
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <select
                    value={scheduleSlotForm.dayOfWeek}
                    onChange={(e) =>
                      setScheduleSlotForm({ ...scheduleSlotForm, dayOfWeek: e.target.value })
                    }
                    className="h-9 px-2.5 rounded-lg border border-zinc-300 bg-white text-xs font-medium text-zinc-900 focus:outline-none focus:border-blue-600"
                  >
                    {Object.entries(DAY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={scheduleSlotForm.startTime}
                    onChange={(e) =>
                      setScheduleSlotForm({ ...scheduleSlotForm, startTime: e.target.value })
                    }
                    className="h-9 px-2.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="time"
                    value={scheduleSlotForm.endTime}
                    onChange={(e) =>
                      setScheduleSlotForm({ ...scheduleSlotForm, endTime: e.target.value })
                    }
                    className="h-9 px-2.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="text"
                    placeholder="Phòng (P.302)"
                    value={scheduleSlotForm.room}
                    onChange={(e) =>
                      setScheduleSlotForm({ ...scheduleSlotForm, room: e.target.value })
                    }
                    className="h-9 px-2.5 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                {/* Quick Room Chips */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-zinc-600 font-medium">Gợi ý phòng:</span>
                  {['P.301', 'P.302', 'P.303', 'P.304', 'P.305', 'Lab 01', 'Lab 02'].map((rm) => (
                    <button
                      key={rm}
                      type="button"
                      onClick={() => setScheduleSlotForm({ ...scheduleSlotForm, room: rm })}
                      className={`h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        scheduleSlotForm.room === rm
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {rm}
                    </button>
                  ))}
                </div>

                {scheduleSlotConflict && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-rose-900">Xung đột lịch hoặc phòng học</div>
                      <div className="mt-0.5">{scheduleSlotConflict.message}</div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  {editingSlotIdx !== null && (
                    <button
                      type="button"
                      onClick={handleCancelEditSlot}
                      className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium cursor-pointer"
                    >
                      Hủy
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={scheduleSaving || !!scheduleSlotConflict}
                    className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {scheduleSaving
                      ? 'Đang đồng bộ...'
                      : editingSlotIdx !== null
                        ? 'Lưu thay đổi & Đồng bộ'
                        : 'Lưu ca học & Sinh buổi học'}
                  </button>
                </div>
              </form>

              {/* 3. Generated Offline Sessions (With status tabs + 6/page pagination so drawer stays crisp!) */}
              {(() => {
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
                  <div className="pt-5 border-t border-zinc-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-zinc-950">
                        Buổi học Offline ({classSessions.length})
                      </h4>

                      {classSessions.length > 0 && (
                        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-zinc-100 w-fit">
                          {[
                            { key: 'UPCOMING', label: `Sắp học (${upcomingList.length})` },
                            { key: 'COMPLETED', label: `Đã xong (${completedList.length})` },
                            { key: 'ALL', label: `Tất cả (${classSessions.length})` }
                          ].map((t) => (
                            <button
                              key={t.key}
                              type="button"
                              onClick={() => {
                                setSessionStatusFilter(t.key);
                                setSessionPage(1);
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                                activeFilter === t.key
                                  ? 'bg-white text-zinc-950 shadow-2xs'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {sessionsLoading ? (
                      <p className="text-xs text-zinc-600 py-6 text-center">Đang tải danh sách buổi học...</p>
                    ) : pageItems.length === 0 ? (
                      <p className="text-xs text-zinc-600 py-6 text-center">
                        Không có buổi học nào thuộc mục đang chọn.
                      </p>
                    ) : (
                      <>
                        <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
                          {pageItems.map((ses) => {
                            const statusUpper = String(ses.status || '').toUpperCase();
                            const statusMeta =
                              statusUpper === 'COMPLETED'
                                ? { dot: 'bg-emerald-600', text: 'text-emerald-700', label: 'Đã hoàn thành' }
                                : statusUpper === 'CANCELLED'
                                  ? { dot: 'bg-rose-600', text: 'text-rose-700', label: 'Đã hủy' }
                                  : { dot: 'bg-blue-600', text: 'text-blue-700', label: 'Đã lên lịch' };
                            return (
                              <div
                                key={ses.sessionId}
                                className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-zinc-50 transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-zinc-950 tabular-nums">
                                    Buổi #{ses.sessionNo} · {ses.dayOfWeekLabel || ''} ({ses.sessionDate})
                                  </div>
                                  <div className="text-xs text-zinc-600 mt-0.5 tabular-nums">
                                    {String(ses.startTime || '').slice(0, 5)}–{String(ses.endTime || '').slice(0, 5)} · Phòng{' '}
                                    <span className="font-medium text-zinc-900">{ses.room}</span>
                                  </div>
                                </div>
                                <span className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${statusMeta.text}`}>
                                  <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
                                  <span>{statusMeta.label}</span>
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {totalPages > 1 && (
                          <div className="flex items-center justify-between text-xs text-zinc-600 pt-1">
                            <span className="tabular-nums">
                              Trang {safePage} / {totalPages}
                            </span>
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() => setSessionPage((p) => Math.max(1, p - 1))}
                                className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                              >
                                Trước
                              </button>
                              <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() => setSessionPage((p) => Math.min(totalPages, p + 1))}
                                className="h-7 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-medium cursor-pointer disabled:opacity-40"
                              >
                                Sau
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Sticky Sheet Footer */}
            <div className="px-6 py-3.5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={() => setScheduleModalClass(null)}
                className="h-9 px-4 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-medium cursor-pointer transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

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
              className="bg-white rounded-xl max-w-md w-full border border-zinc-200 shadow-2xl ring-1 ring-zinc-950/5 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-zinc-50/70 border-b border-zinc-200 flex items-start justify-between gap-3">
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
              className="bg-white rounded-xl max-w-md w-full border border-zinc-200 shadow-2xl ring-1 ring-zinc-950/5 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-zinc-50/70 border-b border-zinc-200 flex items-start justify-between gap-3">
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
                      const initials = String(stu.name || 'HS')
                        .replace(/^Học viên\s*#/i, '')
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join('')
                        .toUpperCase() || 'HS';

                      return (
                        <div
                          key={stu.id}
                          className="h-[62px] px-4 flex items-center justify-between gap-3 hover:bg-zinc-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                                stu.isNew
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                  : 'bg-zinc-100 text-zinc-700 border border-zinc-200/80'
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
    </div>
  );
}
