import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldAlert,
  AlertOctagon,
  AlertTriangle,
  Compass,
  CheckCircle2,
  CalendarClock,
  FileCheck2,
  RefreshCw,
  MapPin,
  Target,
  X
} from 'lucide-react';
import { practiceService, FLOW5_DEFAULTS } from '../../services/practiceService';
import { userService } from '../../services/userService';
import { parentTeacherMessagingStore } from '../../utils/parentTeacherMessagingStore';
import { Building2, MessageSquare, Send, ArrowUpRight, Search, ArrowRight } from 'lucide-react';
import { toast } from '../../context/ToastContext';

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
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [managerSearch, setManagerSearch] = useState('');
  const [managerPage, setManagerPage] = useState(1);
  const [selectedManagerAlertId, setSelectedManagerAlertId] = useState(null);
  const [managerDrawerTab, setManagerDrawerTab] = useState('MEETING');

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
        // In Manager mode, fetch all statuses once so switching ALL / ACTIVE / RESOLVED is 0ms instant client-side!
        const isResolvedParam = isManagerMode
          ? null
          : statusFilter === 'ACTIVE'
            ? false
            : statusFilter === 'RESOLVED'
              ? true
              : null;

        const data = await practiceService.getEarlyWarningsDashboard({
          classId: classFilter === 'ALL' ? null : classFilter,
          alertType: alertTypeFilter === 'ALL' ? null : alertTypeFilter,
          isResolved: isResolvedParam,
          mentorId: currentUser?.id
        });
        setDashboardData(data);
      } finally {
        setLoading(false);
      }
    },
    [classFilter, alertTypeFilter, isManagerMode ? 'MANAGER_ALL' : statusFilter, currentUser?.id, isManagerMode]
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

  const rawAlerts = dashboardData?.alerts || [];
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

  const alerts = useMemo(() => {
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
    const redList = alerts;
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
  }, [isManagerMode, dashboardData, alerts]);

  const formatCompactDateTime = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  };

  const cleanAlertMessage = (msg) =>
    String(msg || '')
      .replace(/—/g, '·')
      .replace(/^\s*(?:\[Cấp\s*\d+[^\]]*\]\s*|Cảnh báo nguy cơ cao\s*\(Mức Đỏ\)\s*:\s*)/i, '')
      .trim();

  const resolveStudyHoursDisplay = (al) => {
    if (al.weeklyStudyHours !== null && al.weeklyStudyHours !== undefined) {
      return `${al.weeklyStudyHours}${al.committedStudyHours ? `/${al.committedStudyHours}h` : 'h'}`;
    }
    const m = String(al.message || '').match(/(\d+(?:[.,]\d+)?)\s*(?:giờ|h)(?:\s*\/\s*(\d+(?:[.,]\d+)?)\s*(?:giờ|h))?/i);
    if (m) {
      const hrs = m[1].replace(',', '.');
      const cap = m[2] ? m[2].replace(',', '.') : '10';
      return `${hrs}/${cap}h`;
    }
    return null;
  };

  const summarizeAlertReason = (al) => {
    const parts = [];
    const studyText = resolveStudyHoursDisplay(al);
    if (studyText) {
      parts.push(`Tự học thấp (${studyText})`);
    }
    const readyMatch = String(al.message || '').match(/sẵn sàng thi\s*(\d+(?:[.,]\d+)?\/100)/i);
    if (readyMatch) {
      parts.push(`Sẵn sàng thi ${readyMatch[1]}`);
    }
    if (al.studyCommitmentPct !== null && al.studyCommitmentPct !== undefined) {
      parts.push(`Cam kết ${al.studyCommitmentPct}%`);
    }
    if (Number(al.flaggedSubmissionsCount || 0) > 0) {
      parts.push(`${al.flaggedSubmissionsCount} bài vi phạm`);
    }
    if (parts.length > 0) return parts.join(' · ');
    return cleanAlertMessage(al.message);
  };

  const openManagerDrawer = (al, tab = 'MEETING') => {
    setSelectedManagerAlertId(al.alertId);
    setManagerDrawerTab(tab);
    setCounselingTarget(null);
    setResolveTarget(null);
    setCounselingDate(
      al.counselingDate
        ? (() => {
            const d = new Date(al.counselingDate);
            if (Number.isNaN(d.getTime())) return getDefaultFutureDateTimeLocal();
            const pad = (n) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
          })()
        : getDefaultFutureDateTimeLocal()
    );
    setCounselingFormat(al.counselingFormat === 'ONLINE' ? 'ONLINE' : 'OFFLINE');
    setCounselingLocation(al.counselingLocation || 'Phòng tư vấn học đường - Cơ sở chính');
    const suggested = al.proposedTargetScore
      ? al.proposedTargetScore
      : al.targetScore
        ? al.targetScore
        : al.currentPredictedScore
          ? Math.min(1200, Math.round((al.currentPredictedScore + 100) / 10) * 10)
          : 900;
    setProposedTargetScore(suggested);
    setMentorNotes(
      al.currentPredictedScore
        ? `Đề xuất lộ trình củng cố mốc khả thi ${suggested}đ dựa trên kết quả hiện tại (${al.currentPredictedScore}đ).`
        : `Đề xuất lộ trình củng cố mốc mục tiêu ${suggested}đ.`
    );
    setResolutionNotes('');
  };

  const handleInlineManagerSchedule = async (e, al) => {
    e.preventDefault();
    if (!al || submittingCounseling) return;
    const chosenMs = new Date(counselingDate).getTime();
    if (Number.isNaN(chosenMs) || chosenMs <= Date.now()) {
      toast.warning('Thời gian hẹn họp 3 bên phải nằm trong tương lai!');
      return;
    }
    const numericScore = Number(proposedTargetScore);
    if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 1200) {
      toast.warning('Điểm mục tiêu đề xuất phải nằm trong thang 0 đến 1200 điểm!');
      return;
    }
    setSubmittingCounseling(true);
    try {
      const res = await practiceService.scheduleAlertCounseling(al.alertId, {
        mentorId: currentUser?.id,
        counselingDate: new Date(counselingDate).toISOString(),
        counselingFormat,
        counselingLocation,
        proposedTargetScore: numericScore,
        mentorNotes
      });
      toast.success(res?.message || `Đã lưu lịch họp 3 bên cho ${al.studentName}!`);
      await loadAlertsDashboard(true);
    } catch (err) {
      toast.error(err?.message || 'Không thể lưu lịch họp 3 bên lúc này.');
    } finally {
      setSubmittingCounseling(false);
    }
  };

  const handleInlineManagerResolve = async (e, al) => {
    e.preventDefault();
    if (!al || !resolutionNotes.trim() || submittingResolve) return;
    setSubmittingResolve(true);
    try {
      const res = await practiceService.resolveEarlyWarningAlert(al.alertId, {
        mentorId: currentUser?.id,
        resolutionNotes: resolutionNotes.trim()
      });
      toast.success(res?.message || `Đã lưu biên bản và đóng cảnh báo cho ${al.studentName}!`);
      setResolutionNotes('');
      await loadAlertsDashboard(true);
    } catch (err) {
      toast.error(err?.message || 'Không thể lưu biên bản lúc này.');
    } finally {
      setSubmittingResolve(false);
    }
  };

  const selectedManagerAlert = useMemo(
    () => (selectedManagerAlertId ? alerts.find((a) => a.alertId === selectedManagerAlertId) || null : null),
    [alerts, selectedManagerAlertId]
  );

  return (
    <>
      {isManagerMode ? (() => {
        const q = managerSearch.trim().toLowerCase();
        const countUnscheduled = alerts.filter((a) => !a.resolvedAt && !a.counselingDate).length;
        const countScheduled = alerts.filter((a) => !a.resolvedAt && Boolean(a.counselingDate)).length;
        const countResolved = alerts.filter((a) => Boolean(a.resolvedAt)).length;

        const filteredManagerAlerts = alerts.filter((a) => {
          const isRes = Boolean(a.resolvedAt);
          const hasMeeting = Boolean(a.counselingDate);
          if (statusFilter === 'UNSCHEDULED' && (isRes || hasMeeting)) return false;
          if (statusFilter === 'SCHEDULED' && (isRes || !hasMeeting)) return false;
          if (statusFilter === 'ACTIVE' && isRes) return false;
          if (statusFilter === 'RESOLVED' && !isRes) return false;
          if (!q) return true;
          return (
            String(a.studentName || '').toLowerCase().includes(q) ||
            String(a.message || '').toLowerCase().includes(q)
          );
        });
        const pageSize = 8;
        const totalPages = Math.max(1, Math.ceil(filteredManagerAlerts.length / pageSize));
        const safePage = Math.min(managerPage, totalPages);
        const startIdx = (safePage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, filteredManagerAlerts.length);
        const pagedAlerts = filteredManagerAlerts.slice(startIdx, endIdx);
        const unreadParentMsgs = parentMessages.filter((m) => m.status === 'unread' || !m.reply).length;

        return (
          <div className="space-y-5">
            {/* 1. Flat 3-Column Stat Strip (Matches Tab 1 KPI Strip, Zero nested cards) */}
            <section className="rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                  <span>Cảnh báo Cấp 3 (Mức đỏ)</span>
                  <span className="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-700 inline-flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[28px] leading-tight font-bold tracking-tight text-zinc-950 tabular-nums">
                    {kpiStats.total}
                  </span>
                  <span className="text-xs text-zinc-600">hồ sơ thuộc cơ sở</span>
                </div>
              </div>

              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                  <span>Chờ họp 3 bên</span>
                  <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-700 inline-flex items-center justify-center shrink-0">
                    <CalendarClock className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[28px] leading-tight font-bold tracking-tight text-rose-700 tabular-nums">
                    {kpiStats.active}
                  </span>
                  <span className="text-xs text-zinc-600">cần triệu tập phụ huynh</span>
                </div>
              </div>

              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                  <span>Đã họp &amp; Lưu biên bản</span>
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[28px] leading-tight font-bold tracking-tight text-emerald-700 tabular-nums">
                    {kpiStats.resolved}
                  </span>
                  <span className="text-xs text-zinc-600">đã hoàn tất xử lý</span>
                </div>
              </div>
            </section>

            {/* 2. Unified Case Triage Table (Zero nested cards, >= 12px text, 8/page pagination) */}
            <section className="rounded-xl border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05)] overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-zinc-950">
                    Hồ sơ cảnh báo Cấp 3 ({filteredManagerAlerts.length})
                  </h2>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Chọn học sinh để mở ngăn chi tiết lập lịch họp 3 bên, xem phản hồi phụ huynh và lưu biên bản.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-100 text-xs font-medium">
                    {[
                      { id: 'ALL', label: `Tất cả (${alerts.length})` },
                      { id: 'UNSCHEDULED', label: `Chưa đặt lịch (${countUnscheduled})` },
                      { id: 'SCHEDULED', label: `Đã đặt lịch (${countScheduled})` },
                      { id: 'RESOLVED', label: `Đã đóng (${countResolved})` }
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setStatusFilter(st.id);
                          setManagerPage(1);
                        }}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors tabular-nums ${
                          statusFilter === st.id
                            ? 'bg-white text-zinc-950 shadow-2xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveMessageTarget(null);
                      setIsMessageModalOpen(true);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Hộp thư Phụ huynh</span>
                    {unreadParentMsgs > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-semibold tabular-nums">
                        {unreadParentMsgs}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Flat Search & Class Filter Toolbar */}
              <div className="px-5 py-3 border-b border-zinc-200 bg-zinc-50/50 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={managerSearch}
                    onChange={(e) => {
                      setManagerSearch(e.target.value);
                      setManagerPage(1);
                    }}
                    placeholder="Tìm theo tên học sinh hoặc lý do cảnh báo..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <select
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    setManagerPage(1);
                  }}
                  aria-label="Lọc theo lớp"
                  className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-blue-600 cursor-pointer max-w-xs"
                >
                  <option value="ALL">Tất cả các lớp cơ sở</option>
                  {classesList.map((cls) => (
                    <option key={cls.id || cls.classId} value={cls.id || cls.classId}>
                      {String(cls.name || cls.className || `Lớp ${cls.code || cls.id}`).replace(/—/g, '·')}
                    </option>
                  ))}
                </select>
              </div>

              {/* Clean 5-Column Table */}
              {loading && !dashboardData ? (
                <div className="py-16 text-center text-xs text-zinc-600">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                  Đang tải danh sách hồ sơ cảnh báo...
                </div>
              ) : filteredManagerAlerts.length === 0 ? (
                <div className="py-16 px-5 text-center text-sm text-zinc-600">
                  Không có hồ sơ cảnh báo Cấp 3 nào khớp bộ lọc hiện tại.
                </div>
              ) : (
                <>
                  <div className={`overflow-x-auto ${totalPages > 1 ? 'min-h-[540px]' : ''}`}>
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700">
                        <tr>
                          <th className="py-3 px-5 min-w-[280px]">Học sinh &amp; Lý do cảnh báo</th>
                          <th className="py-3 px-4 text-center w-[150px] whitespace-nowrap">Dự kiến / Mục tiêu</th>
                          <th className="py-3 px-4 text-center w-[150px] whitespace-nowrap">Tự học / Chuyên cần</th>
                          <th className="py-3 px-4 text-left w-[170px] whitespace-nowrap">Tiến độ họp 3 bên</th>
                          <th className="py-3 px-5 text-right w-[160px] whitespace-nowrap">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {pagedAlerts.map((alert) => {
                          const isResolved = Boolean(alert.resolvedAt);
                          const hasScore = alert.currentPredictedScore !== null && alert.currentPredictedScore !== undefined;
                          const deficit = hasScore
                            ? (alert.deficitScore ?? Math.max(0, (alert.targetScore || 0) - alert.currentPredictedScore))
                            : 0;
                          const initials = String(alert.studentName || 'HS')
                            .trim()
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((p) => p[0])
                            .join('')
                            .toUpperCase() || 'HS';

                          const meetingMeta = isResolved
                            ? { dot: 'bg-emerald-600', text: 'text-emerald-700', label: 'Đã lưu biên bản' }
                            : alert.counselingDate
                              ? alert.counselingStatus === 'PARENT_CONFIRMED'
                                ? { dot: 'bg-emerald-600', text: 'text-emerald-700', label: 'Phụ huynh xác nhận' }
                                : { dot: 'bg-blue-600', text: 'text-blue-700', label: 'Đã đặt lịch họp' }
                              : { dot: 'bg-rose-600', text: 'text-rose-700', label: 'Chưa đặt lịch họp' };

                          return (
                            <tr
                              key={alert.alertId}
                              onClick={() => openManagerDrawer(alert, 'MEETING')}
                              className="group bg-white hover:bg-zinc-50/80 transition-colors cursor-pointer"
                            >
                              <td className="py-3.5 px-5 align-middle">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="w-9 h-9 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-semibold flex items-center justify-center shrink-0">
                                    {initials}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm font-semibold text-zinc-950 group-hover:text-blue-700 transition-colors truncate">
                                      {alert.studentName || 'Học sinh V-Eval'}
                                    </div>
                                    <p
                                      title={cleanAlertMessage(alert.message)}
                                      className="text-xs text-zinc-600 truncate max-w-lg mt-0.5 tabular-nums"
                                    >
                                      {summarizeAlertReason(alert)}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3.5 px-4 text-center align-middle tabular-nums whitespace-nowrap">
                                {hasScore ? (
                                  <div>
                                    <div className="text-xs font-semibold text-zinc-950">
                                      {alert.currentPredictedScore}đ / {alert.targetScore}đ
                                    </div>
                                    <div
                                      className={`text-xs font-medium mt-0.5 ${
                                        deficit > 0 ? 'text-rose-700' : 'text-emerald-700'
                                      }`}
                                    >
                                      {deficit > 0 ? `Thiếu ${deficit}đ` : 'Đạt mục tiêu'}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-xs text-zinc-500">Chưa có dự báo</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-center align-middle tabular-nums whitespace-nowrap">
                                {(() => {
                                  const studyText = resolveStudyHoursDisplay(alert);
                                  return (
                                    <div className="space-y-0.5 text-xs">
                                      {studyText ? (
                                        <div className="font-medium text-zinc-900">
                                          Tự học: {studyText}
                                        </div>
                                      ) : null}
                                      {alert.attendanceRate !== null && alert.attendanceRate !== undefined ? (
                                        <div
                                          className={
                                            alert.attendanceRate < 50
                                              ? 'text-rose-700 font-medium'
                                              : 'text-zinc-600'
                                          }
                                        >
                                          Chuyên cần: {alert.attendanceRate}%
                                        </div>
                                      ) : null}
                                      {!studyText && alert.attendanceRate == null && (
                                        <span className="text-zinc-500">Chưa ghi nhận</span>
                                      )}
                                    </div>
                                  );
                                })()}
                              </td>

                              <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                                <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${meetingMeta.text}`}>
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${meetingMeta.dot}`} />
                                  <span>{meetingMeta.label}</span>
                                </div>
                                {alert.counselingDate && !isResolved && (
                                  <div className="text-xs text-zinc-600 mt-0.5 tabular-nums">
                                    {formatCompactDateTime(alert.counselingDate)}
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-5 text-right align-middle whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openManagerDrawer(alert, 'MEETING');
                                  }}
                                  className="h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white text-xs font-medium text-zinc-800 whitespace-nowrap transition-colors cursor-pointer"
                                >
                                  <span>Xử lý &amp; Lịch họp</span>
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  {totalPages > 1 && (
                    <div className="px-5 py-3 border-t border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
                      <span className="tabular-nums">
                        Hiển thị <strong className="font-semibold text-zinc-900">{startIdx + 1}–{endIdx}</strong> / {filteredManagerAlerts.length} hồ sơ
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setManagerPage((p) => Math.max(1, p - 1))}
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
                          onClick={() => setManagerPage((p) => Math.min(totalPages, p + 1))}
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

            {/* 3. Right Slide-Over Case Detail Drawer (Tripartite Meeting + Parent Notes + Minutes) */}
            {selectedManagerAlert && (() => {
              const al = selectedManagerAlert;
              const isResolved = Boolean(al.resolvedAt);
              const hasScore = al.currentPredictedScore !== null && al.currentPredictedScore !== undefined;
              const deficit = hasScore
                ? (al.deficitScore ?? Math.max(0, (al.targetScore || 0) - al.currentPredictedScore))
                : 0;
              const studentMsgs = parentMessages.filter((m) => String(m.studentId) === String(al.studentId));
              const minuteEntries = al.resolutionNotes
                ? String(al.resolutionNotes).split(/\s*\|\s*/).filter(Boolean)
                : [];

              return (
                <div
                  className="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-[1px] flex justify-end"
                  onClick={() => setSelectedManagerAlertId(null)}
                >
                  <div
                    className="bg-white w-full max-w-xl h-full border-l border-zinc-200 shadow-2xl flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Sticky Drawer Header + Inline Workspace Tabs */}
                    <div className="px-6 pt-4 pb-0 bg-zinc-50/70 border-b border-zinc-200 shrink-0 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                            <span className="w-2 h-2 rounded-full bg-rose-600" />
                            <span>Hồ sơ Cảnh báo Cấp 3</span>
                          </div>
                          <h3 className="text-base font-semibold text-zinc-950 mt-0.5 truncate">
                            {al.studentName}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedManagerAlertId(null)}
                          aria-label="Đóng"
                          className="w-8 h-8 rounded-lg hover:bg-zinc-100 text-zinc-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 -mb-px">
                        {[
                          { id: 'MEETING', label: 'Hồ sơ & Lịch họp 3 bên' },
                          { id: 'MINUTES', label: `Biên bản họp (${minuteEntries.length})` }
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setManagerDrawerTab(tab.id)}
                            className={`px-3 py-2 text-xs font-medium border-b-2 cursor-pointer transition-colors ${
                              managerDrawerTab === tab.id
                                ? 'border-blue-600 text-blue-700'
                                : 'border-transparent text-zinc-600 hover:text-zinc-950'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Scrollable Drawer Body */}
                    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
                      {managerDrawerTab === 'MEETING' ? (
                        <>
                          {/* Key Metrics Grid */}
                          <div className="rounded-xl border border-zinc-200 grid grid-cols-3 divide-x divide-zinc-200 bg-white">
                            <div className="p-3.5">
                              <div className="text-zinc-600">Dự kiến / Mục tiêu</div>
                              <div className="text-sm font-semibold text-zinc-950 mt-1 tabular-nums">
                                {hasScore ? `${al.currentPredictedScore}đ / ${al.targetScore}đ` : 'Chưa có'}
                              </div>
                              {hasScore && (
                                <div className={`mt-0.5 font-medium ${deficit > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                                  {deficit > 0 ? `Thiếu ${deficit}đ` : 'Đạt mục tiêu'}
                                </div>
                              )}
                            </div>
                            <div className="p-3.5">
                              <div className="text-zinc-600">Tự học 7 ngày</div>
                              <div className="text-sm font-semibold text-zinc-950 mt-1 tabular-nums">
                                {resolveStudyHoursDisplay(al) || 'Chưa ghi nhận'}
                              </div>
                              {al.studyCommitmentPct != null && (
                                <div className="text-zinc-600 mt-0.5 tabular-nums">Cam kết {al.studyCommitmentPct}%</div>
                              )}
                            </div>
                            <div className="p-3.5">
                              <div className="text-zinc-600">Chuyên cần lớp</div>
                              <div className="text-sm font-semibold text-zinc-950 mt-1 tabular-nums">
                                {al.attendanceRate != null ? `${al.attendanceRate}%` : 'Chưa có'}
                              </div>
                              {Number(al.flaggedSubmissionsCount || 0) > 0 && (
                                <div className="text-rose-700 font-medium mt-0.5">
                                  {al.flaggedSubmissionsCount} bài vi phạm
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Full Warning Reason (Structured scannable callout) */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-semibold text-zinc-950">Nội dung cảnh báo</h4>
                            <div className="rounded-lg bg-rose-50/50 border-l-2 border-rose-500 px-3.5 py-2.5 space-y-1.5">
                              {cleanAlertMessage(al.message)
                                .split(/\s*·\s*|\.\s+/)
                                .map((s) => s.trim().replace(/\.$/, ''))
                                .filter(Boolean)
                                .map((line, idx) => (
                                  <div key={idx} className="flex items-start gap-2 text-[13px] text-zinc-900 leading-relaxed">
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 mt-2" />
                                    <span>{line}.</span>
                                  </div>
                                ))}
                            </div>
                          </div>

                          {/* Teacher Escalation Note */}
                          {al.escalatedAt && (
                            <div className="pt-4 border-t border-zinc-200 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-sm font-semibold text-zinc-950">Bàn giao từ Giảng viên</h4>
                                <span className="text-xs text-zinc-600 tabular-nums">
                                  {formatCompactDateTime(al.escalatedAt)}
                                </span>
                              </div>
                              {al.escalationNotes && (
                                <p className="text-xs text-zinc-700 leading-relaxed max-w-prose">
                                  {al.escalationNotes}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Existing Scheduled Meeting Status */}
                          {al.counselingDate && (
                            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-blue-900">Lịch họp hiện tại</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                    al.counselingStatus === 'PARENT_CONFIRMED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : al.counselingStatus === 'COMPLETED'
                                        ? 'bg-zinc-100 text-zinc-700'
                                        : 'bg-amber-50 text-amber-800'
                                  }`}
                                >
                                  {al.counselingStatus === 'PARENT_CONFIRMED'
                                    ? 'Phụ huynh đã xác nhận'
                                    : al.counselingStatus === 'COMPLETED'
                                      ? 'Đã hoàn tất họp'
                                      : 'Chờ phụ huynh xác nhận'}
                                </span>
                              </div>
                              <div className="text-xs text-zinc-800 tabular-nums">
                                <strong>{formatCompactDateTime(al.counselingDate)}</strong> ·{' '}
                                {al.counselingFormat === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'} ·{' '}
                                {al.counselingLocation || 'Cơ sở chính'}
                              </div>
                              {al.parentNotes && (
                                <div className="pt-1.5 border-t border-blue-200/60 text-xs text-emerald-800">
                                  <strong className="font-semibold">Phản hồi Phụ huynh:</strong> {al.parentNotes}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Inline Schedule Meeting Form (No nested modal needed!) */}
                          {!isResolved && (
                            <form
                              onSubmit={(e) => handleInlineManagerSchedule(e, al)}
                              className="pt-4 border-t border-zinc-200 space-y-3"
                            >
                              <h4 className="text-sm font-semibold text-zinc-950">
                                {al.counselingDate ? 'Cập nhật lịch họp 3 bên' : 'Lập lịch họp 3 bên mới'}
                              </h4>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-medium text-zinc-700 mb-1">Ngày &amp; giờ hẹn</label>
                                  <input
                                    type="datetime-local"
                                    required
                                    value={counselingDate}
                                    onChange={(e) => setCounselingDate(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                                  />
                                </div>
                                <div>
                                  <label className="block font-medium text-zinc-700 mb-1">Mục tiêu đề xuất (0–1200đ)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={1200}
                                    step={10}
                                    required
                                    value={proposedTargetScore}
                                    onChange={(e) => setProposedTargetScore(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-900 tabular-nums focus:outline-none focus:border-blue-600"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block font-medium text-zinc-700 mb-1">Hình thức họp</label>
                                  <select
                                    value={counselingFormat}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setCounselingFormat(val);
                                      setCounselingLocation(
                                        val === 'ONLINE'
                                          ? 'Google Meet trực tuyến (link gửi qua cổng phụ huynh)'
                                          : 'Phòng tư vấn học đường - Cơ sở chính'
                                      );
                                    }}
                                    className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                                  >
                                    <option value="OFFLINE">Trực tiếp tại cơ sở</option>
                                    <option value="ONLINE">Trực tuyến (Google Meet)</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block font-medium text-zinc-700 mb-1">Địa điểm / Link họp</label>
                                  <input
                                    type="text"
                                    required
                                    value={counselingLocation}
                                    onChange={(e) => setCounselingLocation(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block font-medium text-zinc-700 mb-1">Ghi chú gửi Phụ huynh &amp; Giảng viên</label>
                                <textarea
                                  rows={2}
                                  value={mentorNotes}
                                  onChange={(e) => setMentorNotes(e.target.value)}
                                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 focus:outline-none focus:border-blue-600"
                                />
                              </div>

                              <div className="flex justify-end">
                                <button
                                  type="submit"
                                  disabled={submittingCounseling}
                                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                  <CalendarClock className="w-3.5 h-3.5" />
                                  <span>{submittingCounseling ? 'Đang lưu lịch...' : al.counselingDate ? 'Cập nhật lịch họp' : 'Lưu lịch họp 3 bên'}</span>
                                </button>
                              </div>
                            </form>
                          )}

                          {/* Parent Messages Shortcut */}
                          {studentMsgs.length > 0 && (
                            <div className="pt-4 border-t border-zinc-200">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMessageTarget({ studentId: al.studentId, studentName: al.studentName });
                                  setIsMessageModalOpen(true);
                                }}
                                className="h-9 px-3.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Xem tin nhắn từ Phụ huynh ({studentMsgs.length})</span>
                              </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          {/* Saved Minutes List */}
                          <div className="space-y-2">
                            <h4 className="text-sm font-semibold text-zinc-950">
                              Lịch sử biên bản xử lý ({minuteEntries.length})
                            </h4>
                            {minuteEntries.length === 0 ? (
                              <p className="text-xs text-zinc-600">Chưa có biên bản họp nào được lưu cho hồ sơ này.</p>
                            ) : (
                              <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-200 overflow-hidden">
                                {minuteEntries.map((entry, idx) => (
                                  <div key={idx} className="px-4 py-3 text-xs text-zinc-700 leading-relaxed">
                                    {entry}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Inline Resolve & Save Minutes Form */}
                          {!isResolved && (
                            <form
                              onSubmit={(e) => handleInlineManagerResolve(e, al)}
                              className="pt-4 border-t border-zinc-200 space-y-3"
                            >
                              <h4 className="text-sm font-semibold text-zinc-950">
                                Ghi nhận biên bản họp &amp; Đóng cảnh báo
                              </h4>

                              <div className="space-y-1.5">
                                <div className="text-xs font-medium text-zinc-600">Chọn nhanh mẫu biên bản:</div>
                                <div className="flex flex-col gap-1.5">
                                  {QUICK_RESOLUTION_TEMPLATES.map((tpl, i) => (
                                    <button
                                      key={i}
                                      type="button"
                                      onClick={() => setResolutionNotes(tpl)}
                                      className="text-left px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50/70 hover:bg-blue-50/60 hover:border-blue-200 text-xs text-zinc-700 cursor-pointer transition-colors"
                                    >
                                      + {tpl}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <label className="block font-medium text-zinc-700 mb-1">
                                  Nội dung biên bản can thiệp <span className="text-rose-600">*</span>
                                </label>
                                <textarea
                                  rows={4}
                                  required
                                  value={resolutionNotes}
                                  onChange={(e) => setResolutionNotes(e.target.value)}
                                  placeholder="Nhập kết luận buổi họp 3 bên và cam kết hỗ trợ học sinh..."
                                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:border-blue-600"
                                />
                              </div>

                              <div className="flex justify-end">
                                <button
                                  type="submit"
                                  disabled={submittingResolve || !resolutionNotes.trim()}
                                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                  <FileCheck2 className="w-3.5 h-3.5" />
                                  <span>{submittingResolve ? 'Đang lưu...' : 'Lưu biên bản & Đóng cảnh báo'}</span>
                                </button>
                              </div>
                            </form>
                          )}
                        </>
                      )}
                    </div>

                    {/* Sticky Drawer Footer */}
                    <div className="px-6 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-2 shrink-0">
                      {isResolved ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Đã đóng hồ sơ ({new Date(al.resolvedAt).toLocaleDateString('vi-VN')})</span>
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-600">
                          {managerDrawerTab === 'MEETING' ? 'Bước 1: Đặt lịch họp 3 bên' : 'Bước 2: Lưu biên bản để đóng hồ sơ'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedManagerAlertId(null)}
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
      })() : (
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-200/80 shadow-xs space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Theo Dõi Học Sinh Cần Hỗ Trợ
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                Phân quyền: {roleLabel}
              </span>
            </div>
            <h2 className="text-lg lg:text-xl font-black text-slate-900">
              Danh Sách Học Sinh Cần Hỗ Trợ & Lịch Tư Vấn
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Theo dõi các học sinh có xu hướng giảm sút hoặc chưa đạt mục tiêu, ghi nhận nội dung hỗ trợ và tổ chức buổi tư vấn (Thầy cô - Học sinh - Phụ huynh) để điều chỉnh kế hoạch học tập.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => {
                setActiveMessageTarget(null);
                setIsMessageModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center gap-2 transition-all shadow-xs cursor-pointer"
              title="Xem và phản hồi tin nhắn từ Phụ huynh học sinh"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Hộp Thư Phụ Huynh</span>
              {parentMessages.filter((m) => m.status === 'unread' || !m.reply).length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
              )}
            </button>

            <button
              type="button"
              onClick={() => loadAlertsDashboard(false)}
              className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới cảnh báo</span>
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className={`grid grid-cols-2 ${isManagerMode ? 'sm:grid-cols-3' : 'sm:grid-cols-3 xl:grid-cols-6'} gap-3.5`}>
          <div className="p-4 rounded-2xl bg-white border border-rose-200 card-shadow hover:border-rose-400 transition-all">
            <div className="text-[10px] font-black tracking-wider uppercase text-rose-700">
              {isManagerMode ? 'Cảnh báo Cấp 3 (Mức Đỏ)' : 'Tổng cảnh báo'}
            </div>
            <div className="text-2xl font-black text-rose-600 mt-1">
              {kpiStats.total}
            </div>
            <div className="text-[10px] text-rose-600 font-semibold mt-0.5">
              {isManagerMode ? 'Thuộc cơ sở phụ trách' : 'Toàn lớp / cơ sở'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-indigo-200 card-shadow hover:border-indigo-400 transition-all">
            <div className="text-[10px] font-black tracking-wider uppercase text-indigo-700">
              {isManagerMode ? 'Chờ Họp 3 Bên' : 'Chờ can thiệp'}
            </div>
            <div className="text-2xl font-black text-indigo-700 mt-1">
              {kpiStats.active}
            </div>
            <div className="text-[10px] text-indigo-600 font-semibold mt-0.5">
              {isManagerMode ? 'Cần triệu tập Phụ huynh' : 'Cần xử lý gấp'}
            </div>
          </div>

          {!isManagerMode && (
            <>
              <div className="p-4 rounded-2xl bg-white border border-rose-200 card-shadow hover:border-rose-400 transition-all">
                <div className="text-[10px] font-black tracking-wider uppercase text-rose-700">Cảnh báo Đỏ</div>
                <div className="text-2xl font-black text-rose-600 mt-1">
                  {kpiStats.red}
                </div>
                <div className="text-[10px] text-rose-600 font-semibold mt-0.5">Nguy cơ cao</div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-amber-200 card-shadow hover:border-amber-400 transition-all">
                <div className="text-[10px] font-black tracking-wider uppercase text-amber-800">Nhắc nhở Vàng</div>
                <div className="text-2xl font-black text-amber-600 mt-1">
                  {kpiStats.yellow}
                </div>
                <div className="text-[10px] text-amber-700 font-semibold mt-0.5">Chậm tiến độ tuần</div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-purple-200 card-shadow hover:border-purple-400 transition-all">
                <div className="text-[10px] font-black tracking-wider uppercase text-purple-800">Mục tiêu lệch</div>
                <div className="text-2xl font-black text-purple-700 mt-1">
                  {kpiStats.goal}
                </div>
                <div className="text-[10px] text-purple-700 font-semibold mt-0.5">Cần điều chỉnh</div>
              </div>
            </>
          )}

          <div className="p-4 rounded-2xl bg-white border border-emerald-200 card-shadow hover:border-emerald-400 transition-all">
            <div className="text-[10px] font-black tracking-wider uppercase text-emerald-700">
              {isManagerMode ? 'Đã Họp & Lưu Biên Bản' : 'Đã xử lý'}
            </div>
            <div className="text-2xl font-black text-emerald-600 mt-1">
              {kpiStats.resolved}
            </div>
            <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">Đã lưu biên bản</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
            >
              <option value="ALL">Tất cả các lớp phụ trách</option>
              {classesList.map((cls) => (
                <option key={cls.id || cls.classId} value={cls.id || cls.classId}>
                  {cls.name || cls.className || `Lớp ${cls.code || cls.id}`}
                </option>
              ))}
            </select>

            {(isManagerMode
              ? [{ id: 'RED', label: 'Cảnh báo Cấp 3 — Nguy Cơ Cao (Quản lý cơ sở chủ trì Họp 3 bên)' }]
              : [
                  { id: 'ALL', label: 'Tất cả mức độ' },
                  { id: 'RED', label: 'Cảnh báo Đỏ' },
                  { id: 'UNREALISTIC_GOAL', label: 'Mục tiêu cần hiệu chỉnh' },
                  { id: 'YELLOW', label: 'Nhắc nhở Vàng' }
                ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAlertTypeFilter(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  alertTypeFilter === item.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { id: 'ALL', label: 'Tất cả trạng thái' },
              { id: 'ACTIVE', label: 'Chờ can thiệp' },
              { id: 'RESOLVED', label: 'Đã đóng' }
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Alert Cards List */}
        {loading && !dashboardData ? (
          <div className="py-10 text-center text-xs text-slate-500 font-semibold">
            Đang tải danh sách học sinh thuộc diện cảnh báo sớm...
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-bold">
            Không có học sinh nào nằm trong diện cảnh báo theo bộ lọc hiện tại.
          </div>
        ) : (
          <div className="space-y-3.5">
            {alerts.map((alert) => {
              const meta = ALERT_BADGE_META[alert.alertType] || ALERT_BADGE_META.YELLOW;
              const TierIcon = meta.icon;
              const isResolved = Boolean(alert.resolvedAt);

              return (
                <div
                  key={alert.alertId}
                  className={`p-5 rounded-2xl border-2 transition-all space-y-3 ${
                    isResolved ? 'border-emerald-200 bg-emerald-50/25' : meta.rowCls
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 ${meta.badgeCls}`}>
                        <TierIcon className="w-3.5 h-3.5" />
                        {meta.label}
                      </span>
                      <span className="text-sm font-black text-slate-900">
                        {alert.studentName || 'Học sinh V-Eval'}
                      </span>
                      {alert.currentPredictedScore !== null && alert.currentPredictedScore !== undefined && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                          Điểm dự kiến: <strong className="text-indigo-700">{alert.currentPredictedScore}đ</strong> / Mục tiêu:{' '}
                          <strong>{alert.targetScore}đ</strong>{' '}
                          <span className="text-rose-600 font-extrabold">
                            (Thiếu {alert.deficitScore ?? Math.max(0, (alert.targetScore || 0) - alert.currentPredictedScore)}đ)
                          </span>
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
                      {alert.attendanceRate !== null && alert.attendanceRate !== undefined && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                          Điểm danh lớp: <strong className={alert.attendanceRate < 50 ? 'text-rose-600' : 'text-emerald-700'}>{alert.attendanceRate}%</strong>
                        </span>
                      )}
                      {Number(alert.flaggedSubmissionsCount || 0) > 0 && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-rose-100 border border-rose-300 text-xs font-black text-rose-800">
                          Cờ thi thử: {alert.flaggedSubmissionsCount} bài vi phạm
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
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
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 font-medium leading-relaxed">
                    {alert.message}
                  </p>

                  {/* Banner hướng dẫn phân cấp xử lý sư phạm */}
                  <div className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 text-[10px] font-extrabold uppercase shrink-0 w-fit">
                      {meta.tierLabel || 'Phân cấp'}
                    </span>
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
      </div>
      )}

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
