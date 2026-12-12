import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Compass,
  CheckCircle2,
  CalendarClock,
  FileCheck2,
  RefreshCw,
  MapPin,
  Target,
  Users,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X
} from 'lucide-react';
import { practiceService } from '../../services/practiceService';
import { userService } from '../../services/userService';
import { parentTeacherMessagingStore } from '../../utils/parentTeacherMessagingStore';
import { Building2, MessageSquare, Send, ArrowUpRight } from 'lucide-react';
import { PieChart, Pie, Cell } from 'recharts';
import { toast } from '../../context/ToastContext';
import EarlyWarningDetailModal from '../modals/EarlyWarningDetailModal';

const ALERT_BADGE_META = {
  RED: {
    tierLabel: 'Cấp 3 — Nguy cơ cao',
    handlerLabel: 'Quản lý cơ sở chủ trì họp 3 bên',
    handlerDesc: 'Học sinh sa sút nghiêm trọng (> 7 ngày). Giảng viên chuyển cấp hồ sơ để Quản lý cơ sở tổ chức Họp 3 bên.',
    label: 'Cấp 3 — Nguy Cơ Cao',
    badgeCls: 'bg-rose-600 text-white',
    rowCls: 'border-rose-300 bg-rose-50/40',
    icon: AlertOctagon
  },
  YELLOW: {
    tierLabel: 'Cấp 1 — Nhắc nhở',
    handlerLabel: 'Giảng viên trực tiếp kèm cặp',
    handlerDesc: 'Học sinh giảm nhịp tự học hoặc chuyên cần. Giảng viên trực tiếp kèm cặp và giao bài tập củng cố tại lớp.',
    label: 'Cấp 1 — Nhắc Nhở',
    badgeCls: 'bg-amber-500 text-white',
    rowCls: 'border-amber-200 bg-amber-50/35',
    icon: AlertTriangle
  },
  UNREALISTIC_GOAL: {
    tierLabel: 'Cấp 2 — Lệch mục tiêu',
    handlerLabel: 'Tư vấn điều chỉnh sư phạm',
    handlerDesc: 'Điểm dự kiến chênh lệch với mục tiêu. Giảng viên tư vấn điều chỉnh phương pháp học tập.',
    label: 'Cấp 2 — Lệch Mục Tiêu',
    badgeCls: 'bg-purple-600 text-white',
    rowCls: 'border-purple-200 bg-purple-50/40',
    icon: Compass
  }
};

const ALERTS_PER_PAGE = 5;

const getPaginationTokens = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const tokens = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) tokens.push(`ellipsis-${i}`);
    tokens.push(sorted[i]);
  }
  return tokens;
};

const QUICK_RESOLUTION_TEMPLATES = [
  'Đã định hướng học sinh bám sát Toa bù điểm Knapsack ROI và theo dõi thêm 7 ngày tới.',
  'Đã kèm 1-1 theo nhóm và giao phiếu bài tập trọng tâm bổ trợ kiến thức.',
  'Đã trao đổi trực tiếp với học sinh, rà soát lại sổ tay câu sai và thống nhất lịch tự học mỗi tối.',
  'Đã gửi thông tin tiến độ học tập sang Cổng Phụ huynh để phối hợp nhắc nhở chuyên cần.'
];

const getDefaultFutureDateTimeLocal = () => {
  const d = new Date(Date.now() + 2 * 86400000);
  d.setHours(19, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function DownwardClassSelect({ value, options, onChange, classesCount }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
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

  const selectedOption = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={rootRef} className="relative inline-block max-w-full">
      <button
        type="button"
        aria-label="Chọn lớp học phụ trách"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center rounded-xl border-2 border-slate-300/90 hover:border-indigo-300 bg-white shadow-[0_6px_14px_-4px_rgba(0,0,0,0.08)] text-xs sm:text-sm font-bold text-slate-900 transition-all cursor-pointer focus:outline-none max-w-[300px] sm:max-w-[380px]"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-2 mr-2.5 bg-blue-50 border-r border-blue-200 text-[11px] font-bold text-blue-700 shrink-0 select-none rounded-l-[10px]">
          <Users className="w-3.5 h-3.5 text-blue-600" />
          <span>{classesCount > 1 ? `Chọn lớp (${classesCount})` : 'Lớp'}</span>
        </span>
        <span className="truncate">{selectedOption?.label || 'Tất cả các lớp'}</span>
        <ChevronDown
          className={`w-4 h-4 text-indigo-500 ml-2 mr-2.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-1.5 z-50 min-w-[260px] max-w-[360px] max-h-64 overflow-y-auto rounded-2xl bg-white border-2 border-slate-200 shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18),0_6px_14px_-2px_rgba(0,0,0,0.08)] p-1.5 space-y-0.5"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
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
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function EarlyWarningsMentorPanel({
  currentUser,
  defaultClassId = 'ALL',
  classesList = [],
  roleLabel = 'Giáo Viên & Cố Vấn Học Tập',
  mode = 'teacher',
  campusId = null,
  campusStudentIds = null
}) {
  const isManagerMode =
    mode === 'manager' ||
    String(roleLabel || '').toLowerCase().includes('quản lý') ||
    (Array.isArray(currentUser?.roles) &&
      currentUser.roles.some((r) => String(r).toUpperCase().includes('MANAGER')));

  const [classFilter, setClassFilter] = useState(defaultClassId || 'ALL');
  const [alertTypeFilter, setAlertTypeFilter] = useState(isManagerMode ? 'RED' : 'ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'RESOLVED'
  const [currentPage, setCurrentPage] = useState(1);
  const [hoveredSliceId, setHoveredSliceId] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [loading, setLoading] = useState(true);

  // Resolve Intervention Modal State
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submittingResolve, setSubmittingResolve] = useState(false);

  // Schedule Tripartite Counseling Modal State
  const [counselingTarget, setCounselingTarget] = useState(null);
  const [counselingDate, setCounselingDate] = useState(getDefaultFutureDateTimeLocal);
  const [counselingFormat, setCounselingFormat] = useState('OFFLINE');
  const [counselingLocation, setCounselingLocation] = useState(
    'Phòng tư vấn học đường - Cơ sở chính'
  );
  const [proposedTargetScore, setProposedTargetScore] = useState(900);
  const [mentorNotes, setMentorNotes] = useState('');
  const [submittingCounseling, setSubmittingCounseling] = useState(false);

  // TCH-05: Escalation state to Branch Manager
  const [escalateTarget, setEscalateTarget] = useState(null);
  const [escalateNotes, setEscalateNotes] = useState('');
  const [submittingEscalate, setSubmittingEscalate] = useState(false);

  // TCH-04: Parent-Teacher Two-Way Messaging
  const [parentMessages, setParentMessages] = useState(() => parentTeacherMessagingStore.getAllMessages());
  const [activeMessageTarget, setActiveMessageTarget] = useState(null); // student object or null for all
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [teacherReplyText, setTeacherReplyText] = useState('');
  const [replyingMsgId, setReplyingMsgId] = useState(null);

  useEffect(() => {
    const unsubscribe = parentTeacherMessagingStore.subscribe(() => {
      setParentMessages(parentTeacherMessagingStore.getAllMessages());
    });
    return () => unsubscribe();
  }, []);

  const handleConfirmEscalate = async (e) => {
    e.preventDefault();
    if (!escalateTarget || !escalateNotes.trim() || submittingEscalate) return;
    setSubmittingEscalate(true);

    try {
      await practiceService.escalateEarlyWarningAlert(escalateTarget.alertId, {
        notes: escalateNotes.trim(),
        targetRecipient: 'CAMPUS_MANAGER'
      });
      toast.success('Đã chuyển cấp cảnh báo lên Quản lý cơ sở thành công! Quản lý cơ sở sẽ chủ trì buổi họp 3 bên.');
      setEscalateTarget(null);
      setEscalateNotes('');
      await loadAlertsDashboard(true);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.message || 'Không thể lưu trạng thái chuyển cấp.');
    } finally {
      setSubmittingEscalate(false);
    }
  };

  const handleSendTeacherReply = (msgId) => {
    if (!teacherReplyText.trim() || !msgId) return;
    parentTeacherMessagingStore.replyToMessage(msgId, {
      text: teacherReplyText.trim(),
      teacherName: currentUser?.fullName || 'Giảng viên phụ trách',
      teacherId: currentUser?.id || currentUser?.userId
    });
    toast.success('Đã gửi phản hồi thành công tới Phụ huynh!');
    setTeacherReplyText('');
    setReplyingMsgId(null);
    setParentMessages(parentTeacherMessagingStore.getAllMessages());
  };

  useEffect(() => {
    if (defaultClassId) {
      setClassFilter(defaultClassId);
    }
  }, [defaultClassId]);

  const loadAlertsDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await practiceService.getEarlyWarningsDashboard({
          classId: classFilter === 'ALL' ? null : classFilter,
          mentorId: currentUser?.id
        });
        setDashboardData(data);
      } finally {
        setLoading(false);
      }
    },
    [classFilter, currentUser?.id]
  );

  useEffect(() => {
    loadAlertsDashboard(false);
  }, [loadAlertsDashboard]);

  useEffect(() => {
    const handleSync = () => loadAlertsDashboard(true);
    window.addEventListener('veval:flow6-updated', handleSync);
    return () => window.removeEventListener('veval:flow6-updated', handleSync);
  }, [loadAlertsDashboard]);

  const openResolveModal = (alert) => {
    setResolveTarget(alert);
    setResolutionNotes('');
  };

  const openCounselingModal = (alert) => {
    setCounselingTarget(alert);
    setCounselingDate(getDefaultFutureDateTimeLocal());
    const suggested = alert.targetScore
      ? alert.targetScore
      : alert.currentPredictedScore
        ? Math.min(1200, Math.round((alert.currentPredictedScore + 100) / 10) * 10)
        : (alert.predictedScore || 900);
    setProposedTargetScore(suggested);
    setMentorNotes(
      alert.currentPredictedScore
        ? `Đề xuất lộ trình củng cố mốc khả thi ${suggested}đ dựa trên kết quả tích lũy hiện tại (${alert.currentPredictedScore}đ).`
        : `Đề xuất lộ trình củng cố mốc mục tiêu ${suggested}đ.`
    );
  };

  const handleConfirmResolve = async (e) => {
    e.preventDefault();
    if (!resolveTarget || !resolutionNotes.trim() || submittingResolve) return;
    setSubmittingResolve(true);
    try {
      const res = await practiceService.resolveEarlyWarningAlert(resolveTarget.alertId, {
        mentorId: currentUser?.id,
        resolutionNotes: resolutionNotes.trim()
      });
      toast.success(res?.message || `Đã ghi nhận can thiệp sư phạm cho ${resolveTarget.studentName}!`);
      setResolveTarget(null);
      setResolutionNotes('');
      await loadAlertsDashboard(true);
    } catch (err) {
      toast.error(err?.message || 'Không thể lưu biên bản can thiệp lúc này.');
    } finally {
      setSubmittingResolve(false);
    }
  };

  const handleConfirmCounseling = async (e) => {
    e.preventDefault();
    if (!counselingTarget || submittingCounseling) return;

    const chosenMs = new Date(counselingDate).getTime();
    if (Number.isNaN(chosenMs) || chosenMs <= Date.now()) {
      toast.warning('Thời gian hẹn tư vấn 3 bên phải nằm trong tương lai!');
      return;
    }

    const numericScore = Number(proposedTargetScore);
    if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 1200) {
      toast.warning('Điểm mục tiêu đề xuất phải nằm trong thang 0 — 1200 điểm!');
      return;
    }

    setSubmittingCounseling(true);
    try {
      const res = await practiceService.scheduleAlertCounseling(counselingTarget.alertId, {
        mentorId: currentUser?.id,
        counselingDate: new Date(counselingDate).toISOString(),
        counselingFormat,
        counselingLocation,
        proposedTargetScore: numericScore,
        mentorNotes
      });
      toast.success(
        res?.message || `Đã đặt lịch tư vấn 3 bên cho ${counselingTarget.studentName} thành công!`
      );
      setCounselingTarget(null);
      await loadAlertsDashboard(true);
    } catch (err) {
      toast.error(err?.message || 'Không thể xếp lịch tư vấn 3 bên lúc này.');
    } finally {
      setSubmittingCounseling(false);
    }
  };

  // Nạp danh sách User từ Identity Service để liên kết FullName động & lọc theo cơ sở (Không hardcode)
  const [identityUsersMap, setIdentityUsersMap] = useState({});
  const [identityCampusMap, setIdentityCampusMap] = useState({});

  useEffect(() => {
    let isMounted = true;
    userService
      .getUsers({ role: 'STUDENT', pageSize: 100 })
      .then((data) => {
        if (!isMounted || !data) return;
        const items = data.items || data.Items || [];
        const map = {};
        const cMap = {};
        for (const u of items) {
          const id = String(u.userId || u.id || '').toLowerCase();
          if (id) {
            if (u.fullName) map[id] = u.fullName;
            if (u.campusId) cMap[id] = String(u.campusId).toLowerCase();
          }
        }
        setIdentityUsersMap(map);
        setIdentityCampusMap(cMap);
      })
      .catch((err) => {
        console.warn('[EarlyWarningsMentorPanel] Không thể nạp danh sách user từ Identity Service:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const rawAlerts = useMemo(() => dashboardData?.alerts || [], [dashboardData?.alerts]);
  const effectiveCampusId = String(campusId || currentUser?.campusId || '').toLowerCase();

  const campusScopedRawAlerts = useMemo(() => {
    return rawAlerts.filter((a) => {
      const idLower = String(a.studentId || '').toLowerCase();
      // Khi ở chế độ Quản lý cơ sở:
      // 1) Chỉ lấy học sinh thuộc đúng cơ sở của Manager đang phụ trách
      if (isManagerMode) {
        if (Array.isArray(campusStudentIds) && campusStudentIds.length > 0) {
          const allowedSet = new Set(campusStudentIds.map((x) => String(x).toLowerCase()));
          if (!allowedSet.has(idLower)) return false;
        } else if (effectiveCampusId && Object.keys(identityCampusMap).length > 0) {
          const stuCampus = identityCampusMap[idLower];
          if (!stuCampus || stuCampus !== effectiveCampusId) return false;
        }
        // 2) Quản lý cơ sở chỉ xử lý Cảnh báo Cấp 3 (Mức Đỏ - RED), còn Cấp 1 & 2 thuộc trách nhiệm của Teacher
        if (String(a.alertType || '').toUpperCase() !== 'RED') return false;
      }
      return true;
    });
  }, [rawAlerts, isManagerMode, campusStudentIds, effectiveCampusId, identityCampusMap]);

  const scopedAlerts = useMemo(() => {
    const seen = new Set();
    return campusScopedRawAlerts
      .map((a) => {
        const idLower = String(a.studentId || '').toLowerCase();
        // 1. Ưu tiên lấy studentName đã resolve từ Backend (qua Identity gRPC)
        // 2. Nếu Backend chưa có tên hoặc trả về prefix mặc định, tra cứu trực tiếp từ Identity REST API
        let displayName = a.studentName;
        if (
          (!displayName || displayName.toLowerCase().startsWith('học sinh') || displayName.toLowerCase().startsWith('học viên')) &&
          identityUsersMap[idLower]
        ) {
          displayName = identityUsersMap[idLower];
        }

        return {
          ...a,
          studentName: displayName || a.studentName || 'Học viên'
        };
      })
      .filter((a) => {
        const key = `${a.studentId}_${a.alertType}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [campusScopedRawAlerts, identityUsersMap]);

  // Build every type/status combination once per data refresh; filter clicks only select an array.
  const alertBuckets = useMemo(() => {
    const buckets = Object.fromEntries(
      ['ALL', 'RED', 'YELLOW', 'UNREALISTIC_GOAL'].map((type) => [
        type, { ALL: [], ACTIVE: [], RESOLVED: [] }
      ])
    );
    for (const alert of scopedAlerts) {
      const type = String(alert.alertType || '').toUpperCase();
      const status = alert.resolvedAt ? 'RESOLVED' : 'ACTIVE';
      buckets.ALL.ALL.push(alert);
      buckets.ALL[status].push(alert);
      if (buckets[type] && type !== 'ALL') {
        buckets[type].ALL.push(alert);
        buckets[type][status].push(alert);
      }
    }
    return buckets;
  }, [scopedAlerts]);

  const alerts = alertBuckets[alertTypeFilter]?.[statusFilter] || [];
  const totalPages = Math.max(1, Math.ceil(alerts.length / ALERTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartOffset = (safePage - 1) * ALERTS_PER_PAGE;
  const paginatedAlerts = alerts.slice(pageStartOffset, pageStartOffset + ALERTS_PER_PAGE);
  const pageStartIdx = alerts.length === 0 ? 0 : pageStartOffset + 1;
  const pageEndIdx = Math.min(pageStartOffset + ALERTS_PER_PAGE, alerts.length);

  const kpiStats = useMemo(() => {
    if (!isManagerMode) {
      return {
        total: dashboardData?.totalAlerts ?? 0,
        active: dashboardData?.activeAlertsCount ?? 0,
        red: dashboardData?.redAlertsCount ?? 0,
        yellow: dashboardData?.yellowAlertsCount ?? 0,
        goal: dashboardData?.unrealisticGoalCount ?? 0,
        resolved: dashboardData?.resolvedAlertsCount ?? 0
      };
    }
    const redList = scopedAlerts;
    const activeRed = redList.filter((a) => !a.resolvedAt).length;
    const resolvedRed = redList.filter((a) => Boolean(a.resolvedAt)).length;
    return {
      total: redList.length,
      active: activeRed,
      red: redList.length,
      yellow: 0,
      goal: 0,
      resolved: resolvedRed
    };
  }, [isManagerMode, dashboardData, scopedAlerts]);

  const classSelectOptions = useMemo(
    () => [
      { value: 'ALL', label: 'Tất cả các lớp phụ trách' },
      ...classesList.map((cls) => ({
        value: cls.id || cls.classId,
        label: cls.name || cls.className || `Lớp ${cls.code || cls.id}`
      }))
    ],
    [classesList]
  );

  const unreadParentCount = useMemo(
    () => parentMessages.filter((m) => m.status === 'unread' || !m.reply).length,
    [parentMessages]
  );

  return (
    <>
      <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-5">
        {/* Clean Header with Class Selector beside Title + Single-Line Actions */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Học Sinh Cần Hỗ Trợ &amp; Lịch Tư Vấn
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi học sinh cần can thiệp sớm, phản hồi phụ huynh và sắp lịch tư vấn 3 bên.
              </p>
            </div>

            <DownwardClassSelect
              value={classFilter}
              options={classSelectOptions}
              classesCount={classesList.length}
              onChange={(val) => {
                setClassFilter(val);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveMessageTarget(null);
                setIsMessageModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer whitespace-nowrap"
              title="Xem và phản hồi tin nhắn từ Phụ huynh học sinh"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Hộp thư Phụ huynh</span>
              {unreadParentCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold tabular-nums">
                  {unreadParentCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => loadAlertsDashboard(false)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-75 text-slate-700 border-2 border-slate-200 hover:border-slate-300 text-xs font-bold transition-colors cursor-pointer disabled:cursor-wait whitespace-nowrap"
              title="Làm mới danh sách cảnh báo"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
              <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
            </button>
          </div>
        </div>

        {/* Single Full-Width Donut Overview Card: 4 Mutually-Exclusive Segments + Compact Totals on Top-Right */}
        {(() => {
          const totalBase =
            kpiStats.total > 0
              ? kpiStats.total
              : isManagerMode
                ? kpiStats.active + kpiStats.resolved
                : kpiStats.red + kpiStats.goal + kpiStats.yellow + kpiStats.resolved;
          const pctOf = (val) => (totalBase > 0 ? Math.round((val / totalBase) * 100) : 0);

          const resolvedPct = pctOf(kpiStats.resolved);

          const donutSlicesRaw = isManagerMode
            ? [
                {
                  id: 'STATUS_ACTIVE',
                  name: 'Chờ họp 3 bên',
                  value: kpiStats.active,
                  color: '#f43f5e'
                },
                {
                  id: 'STATUS_RESOLVED',
                  name: 'Đã xử lý',
                  value: kpiStats.resolved,
                  color: '#10b981'
                }
              ]
            : [
                { id: 'TYPE_RED', name: 'Cảnh báo Đỏ', value: kpiStats.red, color: '#f43f5e' },
                { id: 'TYPE_UNREALISTIC_GOAL', name: 'Mục tiêu lệch', value: kpiStats.goal, color: '#9333ea' },
                { id: 'TYPE_YELLOW', name: 'Nhắc nhở Vàng', value: kpiStats.yellow, color: '#f59e0b' },
                { id: 'STATUS_RESOLVED', name: 'Đã xử lý', value: kpiStats.resolved, color: '#10b981' }
              ];

          const activeDonutData = donutSlicesRaw.filter((d) => d.value > 0);
          const pieData =
            activeDonutData.length > 0
              ? activeDonutData
              : [{ id: 'EMPTY', name: 'Chưa có cảnh báo', value: 1, color: '#e2e8f0' }];

          const applySliceAction = (sliceId) => {
            if (!sliceId || sliceId === 'EMPTY') return;
            if (sliceId === 'STATUS_ACTIVE') {
              setAlertTypeFilter('ALL');
              setStatusFilter((prev) => (prev === 'ACTIVE' ? 'ALL' : 'ACTIVE'));
            } else if (sliceId === 'STATUS_RESOLVED') {
              setAlertTypeFilter('ALL');
              setStatusFilter((prev) => (prev === 'RESOLVED' ? 'ALL' : 'RESOLVED'));
            } else if (sliceId.startsWith('TYPE_')) {
              const typeKey = sliceId.replace('TYPE_', '');
              const nextType = alertTypeFilter === typeKey ? 'ALL' : typeKey;
              setAlertTypeFilter(nextType);
              setStatusFilter('ALL');
            }
            setCurrentPage(1);
          };

          const selectedSliceId = isManagerMode
            ? statusFilter === 'ACTIVE'
              ? 'STATUS_ACTIVE'
              : statusFilter === 'RESOLVED'
                ? 'STATUS_RESOLVED'
                : null
            : alertTypeFilter === 'RED'
              ? 'TYPE_RED'
              : alertTypeFilter === 'UNREALISTIC_GOAL'
                ? 'TYPE_UNREALISTIC_GOAL'
                : alertTypeFilter === 'YELLOW'
                  ? 'TYPE_YELLOW'
                  : statusFilter === 'RESOLVED'
                    ? 'STATUS_RESOLVED'
                    : statusFilter === 'ACTIVE'
                      ? 'STATUS_ACTIVE'
                      : null;

          const activeFocusId = hoveredSliceId || selectedSliceId;

          const donutCenter = (() => {
            if (activeFocusId === 'TYPE_RED') {
              return {
                main: String(kpiStats.red),
                label: 'Cảnh báo Đỏ',
                sub: `${pctOf(kpiStats.red)}%`,
                valueColor: 'text-rose-600'
              };
            }
            if (activeFocusId === 'TYPE_UNREALISTIC_GOAL') {
              return {
                main: String(kpiStats.goal),
                label: 'Mục tiêu lệch',
                sub: `${pctOf(kpiStats.goal)}%`,
                valueColor: 'text-purple-700'
              };
            }
            if (activeFocusId === 'TYPE_YELLOW') {
              return {
                main: String(kpiStats.yellow),
                label: 'Nhắc nhở Vàng',
                sub: `${pctOf(kpiStats.yellow)}%`,
                valueColor: 'text-amber-600'
              };
            }
            if (activeFocusId === 'STATUS_RESOLVED') {
              return {
                main: String(kpiStats.resolved),
                label: 'Đã xử lý',
                sub: `${resolvedPct}%`,
                valueColor: 'text-emerald-600'
              };
            }
            if (activeFocusId === 'STATUS_ACTIVE') {
              return {
                main: String(kpiStats.active),
                label: isManagerMode ? 'Chờ họp 3 bên' : 'Chờ can thiệp',
                sub: `${pctOf(kpiStats.active)}%`,
                valueColor: isManagerMode ? 'text-rose-600' : 'text-indigo-600'
              };
            }
            return {
              main: `${resolvedPct}%`,
              label: 'đã xử lý',
              sub: null,
              valueColor: 'text-emerald-600'
            };
          })();

          const isSliceHighlighted = (sliceId) => {
            if (!activeFocusId || sliceId === 'EMPTY') return true;
            if (activeFocusId === 'STATUS_ACTIVE' && !isManagerMode) {
              return sliceId !== 'STATUS_RESOLVED';
            }
            return activeFocusId === sliceId;
          };

          const overviewMetrics = isManagerMode
            ? [
                {
                  key: 'active',
                  sliceId: 'STATUS_ACTIVE',
                  label: 'Chờ họp 3 bên',
                  value: kpiStats.active,
                  pct: pctOf(kpiStats.active),
                  dotColor: '#f43f5e',
                  valueClass: 'text-rose-600',
                  isActive: statusFilter === 'ACTIVE',
                  onClick: () => applySliceAction('STATUS_ACTIVE')
                },
                {
                  key: 'resolved',
                  sliceId: 'STATUS_RESOLVED',
                  label: 'Đã xử lý',
                  value: kpiStats.resolved,
                  pct: resolvedPct,
                  dotColor: '#10b981',
                  valueClass: 'text-emerald-600',
                  isActive: statusFilter === 'RESOLVED',
                  onClick: () => applySliceAction('STATUS_RESOLVED')
                }
              ]
            : [
                {
                  key: 'red',
                  sliceId: 'TYPE_RED',
                  label: 'Cảnh báo Đỏ',
                  value: kpiStats.red,
                  pct: pctOf(kpiStats.red),
                  dotColor: '#f43f5e',
                  valueClass: 'text-rose-600',
                  isActive: alertTypeFilter === 'RED',
                  onClick: () => applySliceAction('TYPE_RED')
                },
                {
                  key: 'goal',
                  sliceId: 'TYPE_UNREALISTIC_GOAL',
                  label: 'Mục tiêu lệch',
                  value: kpiStats.goal,
                  pct: pctOf(kpiStats.goal),
                  dotColor: '#9333ea',
                  valueClass: 'text-purple-700',
                  isActive: alertTypeFilter === 'UNREALISTIC_GOAL',
                  onClick: () => applySliceAction('TYPE_UNREALISTIC_GOAL')
                },
                {
                  key: 'yellow',
                  sliceId: 'TYPE_YELLOW',
                  label: 'Nhắc nhở Vàng',
                  value: kpiStats.yellow,
                  pct: pctOf(kpiStats.yellow),
                  dotColor: '#f59e0b',
                  valueClass: 'text-amber-600',
                  isActive: alertTypeFilter === 'YELLOW',
                  onClick: () => applySliceAction('TYPE_YELLOW')
                },
                {
                  key: 'resolved',
                  sliceId: 'STATUS_RESOLVED',
                  label: 'Đã xử lý',
                  value: kpiStats.resolved,
                  pct: resolvedPct,
                  dotColor: '#10b981',
                  valueClass: 'text-emerald-600',
                  isActive: alertTypeFilter === 'ALL' && statusFilter === 'RESOLVED',
                  onClick: () => applySliceAction('STATUS_RESOLVED')
                }
              ];

          const isAllActive = alertTypeFilter === 'ALL' && statusFilter === 'ALL';
          const isPendingActive = alertTypeFilter === 'ALL' && statusFilter === 'ACTIVE';

          return (
            <div className="relative bg-white rounded-2xl p-4 sm:p-5 border-2 border-slate-300/90 shadow-[0_12px_28px_-5px_rgba(0,0,0,0.13),0_4px_12px_-2px_rgba(0,0,0,0.07)]">
              {loading && (
                <div className="absolute inset-0 z-10 rounded-2xl bg-white/65 backdrop-blur-[1px] flex items-center justify-center">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border-2 border-slate-200 shadow-[0_6px_16px_-4px_rgba(0,0,0,0.12)] text-xs font-bold text-slate-700">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                    <span>Đang tải dữ liệu cảnh báo...</span>
                  </div>
                </div>
              )}
              <div
                className={`flex flex-col md:flex-row items-center gap-5 sm:gap-6 transition-opacity ${
                  loading ? 'opacity-45 pointer-events-none' : 'opacity-100'
                }`}
              >
              {/* Interactive Donut Chart: Center dynamically reflects clicked/hovered slice */}
              <div
                className="relative w-[164px] h-[164px] shrink-0 flex items-center justify-center"
                onMouseLeave={() => setHoveredSliceId(null)}
              >
                <PieChart width={164} height={164}>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={74}
                    paddingAngle={activeDonutData.length > 1 ? 3 : 0}
                    cornerRadius={6}
                    stroke="none"
                    isAnimationActive={false}
                    onClick={(entry) => applySliceAction(entry?.id)}
                    onMouseEnter={(entry) => {
                      if (entry?.id && entry.id !== 'EMPTY') setHoveredSliceId(entry.id);
                    }}
                    onMouseLeave={() => setHoveredSliceId(null)}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={entry.color}
                        fillOpacity={isSliceHighlighted(entry.id) ? 1 : 0.28}
                        className={entry.id !== 'EMPTY' ? 'cursor-pointer transition-opacity duration-150' : ''}
                      />
                    ))}
                  </Pie>
                </PieChart>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                  <span className={`text-2xl font-black leading-none tabular-nums ${donutCenter.valueColor}`}>
                    {donutCenter.main}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600 mt-1 leading-tight">
                    {donutCenter.label}
                  </span>
                  {donutCenter.sub && (
                    <span className="text-[10px] font-extrabold text-slate-400 mt-0.5 tabular-nums">
                      {donutCenter.sub}
                    </span>
                  )}
                </div>
              </div>

              {/* Subtle Divider */}
              <div className="hidden md:block w-px self-stretch bg-slate-100 shrink-0" />

              {/* Right Side: Compact Totals on Header + 4 Exact Breakdown Items */}
              <div className="flex-1 w-full space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Phân bổ cảnh báo
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isManagerMode && (
                      <button
                        type="button"
                        onClick={() => applySliceAction('STATUS_ACTIVE')}
                        onMouseEnter={() => setHoveredSliceId('STATUS_ACTIVE')}
                        onMouseLeave={() => setHoveredSliceId(null)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer tabular-nums ${
                          isPendingActive
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-indigo-50/80 text-indigo-700 border-indigo-200/80 hover:bg-indigo-100/80'
                        }`}
                        title="Bao gồm Cảnh báo Đỏ, Mục tiêu lệch và Nhắc nhở Vàng chưa xử lý"
                      >
                        <span>Chờ can thiệp:</span>
                        <strong className="font-black">{kpiStats.active}</strong>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setAlertTypeFilter('ALL');
                        setStatusFilter('ALL');
                        setCurrentPage(1);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer tabular-nums ${
                        isAllActive
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/80'
                      }`}
                      title="Hiển thị toàn bộ cảnh báo"
                    >
                      <span>Tổng cảnh báo:</span>
                      <strong className="font-black">{kpiStats.total}</strong>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {overviewMetrics.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      onMouseEnter={() => setHoveredSliceId(item.sliceId)}
                      onMouseLeave={() => setHoveredSliceId(null)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                        item.isActive
                          ? 'bg-indigo-50/75 border-indigo-300 shadow-[0_2px_6px_rgba(0,0,0,0.06)]'
                          : 'bg-slate-50/75 hover:bg-slate-100/80 border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.dotColor }}
                        />
                        <span className="text-xs font-bold text-slate-600 truncate">{item.label}</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                        <span className={`text-xl font-black leading-none ${item.valueClass}`}>{item.value}</span>
                        <span className="text-[11px] font-bold text-slate-400">{item.pct}%</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              </div>
            </div>
          );
        })()}

        {/* Single-Line Filter Toolbar: Level Pills (left) + Status Segmented (right) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Alert Level Segmented Pills (unified single indigo accent + counts) */}
          {!isManagerMode ? (
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-indigo-50/55 rounded-2xl border-2 border-indigo-200/80">
              {[
                { id: 'ALL', label: 'Tất cả mức độ', count: alertBuckets.ALL?.[statusFilter]?.length ?? 0 },
                { id: 'RED', label: 'Cảnh báo Đỏ', count: alertBuckets.RED?.[statusFilter]?.length ?? 0 },
                {
                  id: 'UNREALISTIC_GOAL',
                  label: 'Mục tiêu lệch',
                  count: alertBuckets.UNREALISTIC_GOAL?.[statusFilter]?.length ?? 0
                },
                { id: 'YELLOW', label: 'Nhắc nhở Vàng', count: alertBuckets.YELLOW?.[statusFilter]?.length ?? 0 }
              ].map((item) => {
                const isActive = alertTypeFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAlertTypeFilter(item.id);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer focus:outline-none whitespace-nowrap ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-indigo-700 hover:bg-white/75'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/90 text-indigo-700/80'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          {/* Status Segmented Control */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border-2 border-slate-200/90">
            {[
              { id: 'ALL', label: 'Tất cả', count: alertBuckets[alertTypeFilter]?.ALL?.length ?? 0 },
              { id: 'ACTIVE', label: 'Chờ can thiệp', count: alertBuckets[alertTypeFilter]?.ACTIVE?.length ?? 0 },
              { id: 'RESOLVED', label: 'Đã đóng', count: alertBuckets[alertTypeFilter]?.RESOLVED?.length ?? 0 }
            ].map((st) => {
              const isActive = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-indigo-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{st.label}</span>
                  <span
                    className={`text-[10px] font-extrabold tabular-nums ${
                      isActive ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  >
                    ({st.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Alert Cards List (fixed min-height + pagination so switching tabs never jumps the page) */}
        <div className="relative min-h-[760px] flex flex-col justify-between gap-4">
          {loading && dashboardData && (
            <div className="absolute inset-0 z-10 rounded-2xl bg-white/60 backdrop-blur-[1px] flex items-start justify-center pt-20">
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white border-2 border-slate-200 shadow-[0_8px_20px_-4px_rgba(0,0,0,0.14)] text-xs font-bold text-slate-700">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                <span>Đang tải danh sách học sinh cần hỗ trợ...</span>
              </div>
            </div>
          )}

          {loading && !dashboardData ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
              <span className="text-xs text-slate-500 font-bold">
                Đang tải danh sách học sinh thuộc diện cảnh báo sớm...
              </span>
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-bold">
              Không có học sinh nào nằm trong diện cảnh báo theo bộ lọc hiện tại.
            </div>
          ) : (
            <div className={`space-y-3.5 transition-opacity ${loading ? 'opacity-45 pointer-events-none' : 'opacity-100'}`}>
              {paginatedAlerts.map((alert) => {
              const meta = ALERT_BADGE_META[alert.alertType] || ALERT_BADGE_META.YELLOW;
              const TierIcon = meta.icon;
              const isResolved = Boolean(alert.resolvedAt);

              return (
                <div
                  key={alert.alertId}
                  className={`px-4 py-3 rounded-2xl border-2 transition-all space-y-2 ${
                    isResolved ? 'border-emerald-200 bg-emerald-50/25' : meta.rowCls
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 ${meta.badgeCls}`}>
                        <TierIcon className="w-3.5 h-3.5" />
                        {meta.label}
                      </span>
                      <span className="text-sm font-black text-slate-900">
                        {alert.studentName || 'Học sinh V-Eval'}
                      </span>
                      {alert.currentPredictedScore !== null && alert.currentPredictedScore !== undefined && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                          Điểm dự kiến: <strong className="text-indigo-700">{alert.currentPredictedScore}đ</strong>
                          {alert.targetScore !== null && alert.targetScore !== undefined && (
                            Number(alert.currentPredictedScore) >= Number(alert.targetScore) ? (
                              <span className="ml-2 text-emerald-700">Đã đạt điểm mục tiêu</span>
                            ) : (
                              <span className="ml-2 text-rose-600">Còn thiếu {Math.max(0, Number(alert.targetScore) - Number(alert.currentPredictedScore))}đ</span>
                            )
                          )}
                        </span>
                      )}
                      {alert.weeklyStudyHours !== null && alert.weeklyStudyHours !== undefined && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                          Tự học 7 ngày: <strong className="text-indigo-700">{alert.weeklyStudyHours}</strong>
                          {alert.committedStudyHours ? `/${alert.committedStudyHours}h` : 'h'}
                          {alert.studyCommitmentPct !== null && alert.studyCommitmentPct !== undefined && (
                            <span className="ml-1 text-slate-500">({alert.studyCommitmentPct}%)</span>
                          )}
                        </span>
                      )}
                      {Number(alert.flaggedSubmissionsCount || 0) > 0 && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-rose-100 border border-rose-300 text-xs font-black text-rose-800">
                          Cờ thi thử: {alert.flaggedSubmissionsCount} bài vi phạm
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-start lg:items-end gap-1.5 lg:max-w-sm">
                      {isResolved ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã xử lý ({new Date(alert.resolvedAt).toLocaleDateString('vi-VN')})
                        </span>
                      ) : (
                        <>
                          {/* Nút xem tin nhắn từ phụ huynh nếu có */}
                          {(() => {
                            const studentMsgs = parentMessages.filter((m) => String(m.studentId) === String(alert.studentId));
                            if (studentMsgs.length === 0) return null;
                            const hasUnreplied = studentMsgs.some((m) => !m.reply);
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMessageTarget({ studentId: alert.studentId, studentName: alert.studentName });
                                  setIsMessageModalOpen(true);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                                  hasUnreplied
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs animate-pulse'
                                    : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                                }`}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Phụ huynh nhắn ({studentMsgs.length})</span>
                              </button>
                            );
                          })()}

                          {/* Cảnh báo Cấp 3 (RED):
                              - Nếu là Quản lý cơ sở (isManagerMode): Hiển thị trực tiếp nút "Lập Lịch Họp 3 Bên"
                              - Nếu là Giảng viên (!isManagerMode): Hiển thị nút "Chuyển Lên Quản Lý Cơ Sở (Họp 3 Bên)" */}
                          {alert.alertType === 'RED' && (
                            isManagerMode ? (
                              <button
                                type="button"
                                onClick={() => openCounselingModal(alert)}
                                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                              >
                                <CalendarClock className="w-3.5 h-3.5" />
                                <span>{alert.counselingDate ? 'Cập Nhật Lịch Họp 3 Bên' : 'Lập Lịch Họp 3 Bên'}</span>
                              </button>
                            ) : alert.escalatedAt ? (
                              <span className="px-3 py-1.5 rounded-xl bg-purple-100 text-purple-800 text-xs font-extrabold flex items-center gap-1.5 border border-purple-200">
                                <CheckCircle2 className="w-3.5 h-3.5 text-purple-700" />
                                <span>Cấp 3 – Đã chuyển Quản lý cơ sở</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEscalateTarget(alert);
                                  setEscalateNotes(`Học sinh sa sút nghiêm trọng kéo dài (>7 ngày). Đã can thiệp sư phạm tại lớp nhưng chưa cải thiện, đề nghị Quản lý cơ sở triệu tập cuộc họp 3 bên với Phụ huynh.`);
                                }}
                                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                              >
                                <Building2 className="w-3.5 h-3.5" />
                                <span>Chuyển Lên Quản Lý Cơ Sở (Họp 3 Bên)</span>
                              </button>
                            )
                          )}

                          {(isManagerMode || alert.alertType !== 'RED') && (
                            <button
                              type="button"
                              onClick={() => openResolveModal(alert)}
                              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>
                                {isManagerMode
                                  ? 'Ghi Nhận Biên Bản Họp'
                                  : 'Ghi Nhận Can Thiệp Sư Phạm'}
                              </span>
                            </button>
                          )}
                        </>
                      )}
                      <button type="button" onClick={() => setDetailTarget(alert)}
                        className="group inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 shadow-xs transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 cursor-pointer">
                        <span>Xem chi tiết</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 font-medium leading-relaxed">
                    {String(alert.message || '')
                      .replace(/^Cảnh báo nguy cơ cao \(Mức Đỏ\):\s*/i, '')
                      .replace(/Học sinh ghi nhận thời lượng tự học tuần chỉ đạt\s*/i, 'Tự học ')
                      .replace(/\(dưới định mức tối thiểu\s*([^)]*)\)/i, '(tối thiểu $1)')
                      .replace(/chỉ số sẵn sàng thi/i, 'sẵn sàng thi')
                      .replace(/Cần can thiệp sư phạm khẩn cấp từ Mentor\./i, 'Cần giảng viên hỗ trợ sớm.')}
                  </p>

                  {/* Banner hướng dẫn phân cấp xử lý sư phạm */}
                  <div className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center gap-1.5">
                    <span className="font-bold text-slate-900 shrink-0">
                      {meta.handlerLabel}:
                    </span>
                    <span className="text-slate-600 flex-1 leading-relaxed">
                      {meta.handlerDesc}
                    </span>
                  </div>

                  {/* Hiển thị ghi chú bàn giao từ Giảng viên lên Quản lý cơ sở */}
                  {alert.escalatedAt && (
                    <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 space-y-1">
                      <div className="flex items-center justify-between font-extrabold">
                        <span className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-purple-700" />
                          <span>Giảng viên đã chuyển Quản lý cơ sở tổ chức Họp 3 bên:</span>
                        </span>
                        <span className="text-[10px] text-purple-600 font-normal">
                          {new Date(alert.escalatedAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      {alert.escalationNotes && <p className="italic">&quot;{alert.escalationNotes}&quot;</p>}
                    </div>
                  )}

                  {/* Hiển thị lịch Họp 3 bên & trạng thái Phụ huynh xác nhận */}
                  {alert.counselingDate && (
                    <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200 text-xs text-indigo-950 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold flex items-center gap-1.5 text-indigo-800">
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>
                            Lịch Họp 3 Bên ({alert.counselingFormat === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'}):{' '}
                            {new Date(alert.counselingDate).toLocaleString('vi-VN')}
                          </span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                            alert.counselingStatus === 'PARENT_CONFIRMED'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : alert.counselingStatus === 'COMPLETED'
                                ? 'bg-slate-100 text-slate-700 border-slate-200'
                                : 'bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {alert.counselingStatus === 'PARENT_CONFIRMED'
                            ? 'Phụ huynh đã xác nhận'
                            : alert.counselingStatus === 'COMPLETED'
                              ? 'Đã hoàn tất họp'
                              : 'Chờ phụ huynh xác nhận'}
                        </span>
                      </div>
                      <div className="text-[11px] text-indigo-800">
                        Địa điểm: <strong>{alert.counselingLocation || 'Cơ sở chính'}</strong>
                        {alert.proposedTargetScore ? ` · Mục tiêu đề xuất: ${alert.proposedTargetScore}đ` : ''}
                      </div>
                      {alert.parentNotes && (
                        <div className="text-[11px] text-emerald-800 bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-200">
                          <strong>Phản hồi Phụ huynh:</strong> {alert.parentNotes}
                        </div>
                      )}
                    </div>
                  )}

                  {alert.resolutionNotes && (
                    <div className="p-3 rounded-xl bg-white border border-emerald-200 text-xs text-slate-700">
                      <strong className="text-emerald-700">Biên bản xử lý sư phạm:</strong> {alert.resolutionNotes}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          )}

          {/* Pagination Bar (always anchored at bottom to prevent layout shift) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs min-h-[42px]">
            <span className="text-slate-500 font-medium">
              {alerts.length === 0 ? (
                <>Hiển thị <strong className="text-slate-800">0</strong> cảnh báo</>
              ) : (
                <>
                  Hiển thị <strong className="text-slate-800">{pageStartIdx}–{pageEndIdx}</strong> /{' '}
                  <strong className="text-slate-800">{alerts.length}</strong> cảnh báo
                </>
              )}
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {getPaginationTokens(safePage, totalPages).map((token) =>
                  typeof token === 'string' ? (
                    <span key={token} className="px-1.5 text-slate-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={token}
                      type="button"
                      onClick={() => setCurrentPage(token)}
                      className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        safePage === token
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {token}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {detailTarget && <EarlyWarningDetailModal alert={detailTarget} onClose={() => setDetailTarget(null)} />}

      {/* MODAL 1: RESOLVE EARLY WARNING INTERVENTION */}
      {resolveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                  Biên bản Can thiệp Sư phạm (Resolve Alert)
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                  Xử lý cảnh báo cho: <span className="text-indigo-700">{resolveTarget.studentName}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResolveTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-500">Mẫu ghi chú can thiệp nhanh:</div>
              <div className="flex flex-col gap-1.5">
                {QUICK_RESOLUTION_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setResolutionNotes(tpl)}
                    className="text-left p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-[11px] text-slate-700 font-medium transition-all"
                  >
                    + {tpl}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleConfirmResolve} className="space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Nội dung biện pháp can thiệp đã thực hiện <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={4}
                  required
                  placeholder="Nhập chi tiết phương án hỗ trợ học sinh (sẽ hiển thị trên Hộp thư cảnh báo của Học sinh & Phụ huynh)..."
                  className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolveTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingResolve || !resolutionNotes.trim()}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>{submittingResolve ? 'Đang lưu...' : 'Xác Nhận Đóng Cảnh Báo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SCHEDULE TRIPARTITE GOAL COUNSELING */}
      {counselingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
                  Phiên Tư Vấn 3 Bên: Giáo Viên - Học Sinh - Phụ Huynh
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                  Hiệu chỉnh mục tiêu khả thi cho:{' '}
                  <span className="text-purple-700">{counselingTarget.studentName}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCounselingTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-center justify-between">
              <span>
                Dự báo hiện tại: <strong>{counselingTarget.currentPredictedScore ?? 610}đ</strong>
              </span>
              <span>
                Đích cũ: <strong>{counselingTarget.targetScore ?? 980}đ</strong>
              </span>
              <span className="text-rose-700 font-black">
                Chênh lệch: -{counselingTarget.deficitScore ?? 370}đ
              </span>
            </div>

            <form onSubmit={handleConfirmCounseling} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    Ngày & Giờ hẹn tư vấn <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={counselingDate}
                    onChange={(e) => setCounselingDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">
                    Điểm mục tiêu đề xuất (0 — 1200) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Target className="w-3.5 h-3.5 text-purple-600 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min={0}
                      max={1200}
                      step={10}
                      value={proposedTargetScore}
                      onChange={(e) => setProposedTargetScore(e.target.value)}
                      required
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black text-purple-800 focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Hình thức họp <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'OFFLINE', label: 'Trực tiếp tại cơ sở' },
                    { value: 'ONLINE', label: 'Trực tuyến (Google Meet / Zoom)' }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setCounselingFormat(opt.value);
                        if (opt.value === 'ONLINE' && counselingLocation.includes('Phòng tư vấn')) {
                          setCounselingLocation('Google Meet trực tuyến (link gửi qua cổng phụ huynh)');
                        } else if (opt.value === 'OFFLINE' && counselingLocation.includes('Google Meet')) {
                          setCounselingLocation('Phòng tư vấn học đường - Cơ sở chính');
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        counselingFormat === opt.value
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Địa điểm / Phòng họp trực tuyến <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={counselingLocation}
                    onChange={(e) => setCounselingLocation(e.target.value)}
                    required
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Định hướng lộ trình & Ghi chú gửi Phụ huynh
                </label>
                <textarea
                  value={mentorNotes}
                  onChange={(e) => setMentorNotes(e.target.value)}
                  rows={3}
                  className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/25"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCounselingTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingCounseling}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md"
                >
                  <CalendarClock className="w-4 h-4" />
                  <span>{submittingCounseling ? 'Đang xếp lịch...' : 'Xác Nhận Đặt Lịch Tư Vấn 3 Bên'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 3: ESCALATE TO BRANCH MANAGER (TCH-05) */}
      {escalateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  Chuyển Cấp Cảnh Báo Lên Quản Lý Cơ Sở (Cấp 3)
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                  Bàn giao hồ sơ: <span className="text-rose-700">{escalateTarget.studentName}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEscalateTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
              <p><strong>Lý do chuyển cấp:</strong> {escalateTarget.message}</p>
              <p className="text-[11px] text-rose-700">
                Theo quy trình Core Flow 6, các ca cảnh báo Cấp 3 (nguy cơ cao, sa sút &gt; 7 ngày) sẽ do Quản lý cơ sở chủ trì triệu tập phiên họp 3 bên với Phụ huynh.
              </p>
            </div>

            <form onSubmit={handleConfirmEscalate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Ghi chú bàn giao &amp; Đề xuất giải pháp cho Quản lý cơ sở <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={escalateNotes}
                  onChange={(e) => setEscalateNotes(e.target.value)}
                  placeholder="Ghi rõ tình hình học sinh, các biện pháp kèm cặp sư phạm đã thực hiện tại lớp và nội dung cần trao đổi trong phiên họp 3 bên..."
                  className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/25 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEscalateTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingEscalate || !escalateNotes.trim()}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>{submittingEscalate ? 'Đang bàn giao...' : 'Xác Nhận Bàn Giao Quản Lý Cơ Sở'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: PARENT MESSAGES & TWO-WAY REPLY (TCH-04) */}
      {isMessageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 shrink-0">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Kênh Trao Đổi 2 Chiều Với Phụ Huynh Học Sinh (TCH-04)
                </span>
                <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                  {activeMessageTarget ? `Hộp thư: ${activeMessageTarget.studentName}` : 'Tất cả tin nhắn từ Phụ huynh'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsMessageModalOpen(false);
                  setActiveMessageTarget(null);
                  setReplyingMsgId(null);
                  setTeacherReplyText('');
                }}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Danh sách tin nhắn */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {(() => {
                const targetMsgs = activeMessageTarget
                  ? parentMessages.filter((m) => String(m.studentId) === String(activeMessageTarget.studentId))
                  : parentMessages;

                if (targetMsgs.length === 0) {
                  return (
                    <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                      Chưa có tin nhắn trao đổi nào từ Phụ huynh.
                    </div>
                  );
                }

                return targetMsgs.map((msg) => (
                  <div key={msg.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <strong className="text-blue-900">{msg.parentName || 'Phụ huynh'}</strong>
                        <span className="text-slate-500 ml-1.5">(Học sinh: <strong>{msg.studentName}</strong>)</span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(msg.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>

                    {msg.alertTitle && (
                      <div className="text-[10px] text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 w-fit">
                        Đính kèm cảnh báo: <strong>{msg.alertTitle}</strong>
                      </div>
                    )}

                    <p className="text-xs text-slate-800 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {msg.content}
                    </p>

                    {/* Phản hồi từ Giảng viên */}
                    {msg.reply ? (
                      <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-black text-indigo-900">
                          <span>Phản hồi của Thầy/Cô ({msg.reply.teacherName}):</span>
                          <span className="text-[10px] text-indigo-400 font-normal">
                            {new Date(msg.reply.repliedAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <p className="text-indigo-950 font-medium">{msg.reply.text}</p>
                      </div>
                    ) : (
                      replyingMsgId === msg.id ? (
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <textarea
                            rows={3}
                            value={teacherReplyText}
                            onChange={(e) => setTeacherReplyText(e.target.value)}
                            placeholder="Nhập nội dung phản hồi sư phạm tới Phụ huynh..."
                            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-blue-500 resize-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingMsgId(null);
                                setTeacherReplyText('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              disabled={!teacherReplyText.trim()}
                              onClick={() => handleSendTeacherReply(msg.id)}
                              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <Send className="w-3 h-3" />
                              <span>Gửi phản hồi</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-amber-700 font-bold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            <span>Chưa phản hồi</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingMsgId(msg.id);
                              setTeacherReplyText('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Soạn phản hồi</span>
                          </button>
                        </div>
                      )
                    )}
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
