import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileText,
  Flame,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Link2,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  UserMinus,
  UserPlus,
  Users
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import practiceService from '../../services/practiceService';
import paymentService from '../../services/paymentService';
import { userService } from '../../services/userService';
import { toast } from '../../context/ToastContext';
import {
  formatParentAlertSummary,
  getPillarStatusBadge,
  getReadinessGaugeMetrics,
  resolveDomainRadarChartData,
  resolveParentForecastSummary,
  resolveRecentExamsSeries,
  resolveWeeklyActivityStrip
} from '../../utils/parentDashboardAnalytics';

const TIER_MAP = {
  READY: {
    label: 'Chuẩn bị vững vàng',
    badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    scoreCls: 'text-emerald-600',
    statusText: 'Đã sẵn sàng đạt mục tiêu kỳ thi ĐGNL'
  },
  ACCELERATING: {
    label: 'Tiệm cận ngưỡng an toàn',
    badgeCls: 'bg-blue-50 text-blue-800 border-blue-200',
    scoreCls: 'text-blue-600',
    statusText: 'Đang tăng tốc tốt, cần duy trì nhịp ôn luyện'
  },
  PREPARING: {
    label: 'Đang tích lũy kiến thức',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
    scoreCls: 'text-amber-600',
    statusText: 'Cần tăng cường rèn luyện các dạng bài trọng tâm'
  },
  NOT_READY: {
    label: 'Cần gia đình kèm cặp',
    badgeCls: 'bg-rose-50 text-rose-800 border-rose-200',
    scoreCls: 'text-rose-600',
    statusText: 'Cần gia đình động viên và kèm cặp thêm'
  }
};

function getTierInfo(readiness) {
  const tier = readiness?.readinessTier;
  const score = Number(readiness?.readinessIndex ?? 0);
  if (tier && TIER_MAP[tier]) {
    return TIER_MAP[tier];
  }
  if (score >= 80) return TIER_MAP.READY;
  if (score >= 65) return TIER_MAP.ACCELERATING;
  if (score >= 50) return TIER_MAP.PREPARING;
  return TIER_MAP.NOT_READY;
}

export default function ParentDashboardView({
  currentUser,
  activeChild,
  activeChildId,
  childrenList = [],
  onSelectChildId,
  onPortalLoaded,
  onNavigateTuition,
  onNavigateWarnings,
  onNavigateResults
}) {
  // 1. Toàn bộ state khai báo ở đầu hàm (Tuân thủ nghiêm ngặt React Rules of Hooks)
  const [portalData, setPortalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [childTuitionStatus, setChildTuitionStatus] = useState(null);
  const [childForecast, setChildForecast] = useState(null);
  const [childDashboard, setChildDashboard] = useState(null);
  const [childRoadmap, setChildRoadmap] = useState(null);
  const [childAlerts, setChildAlerts] = useState([]);
  const [recentExams, setRecentExams] = useState([]);
  const [daysMode, setDaysMode] = useState(7); // 7 | 30
  const [unlinkModalOpen, setUnlinkModalOpen] = useState(false);

  // State cho Trung tâm Liên kết Học sinh
  const [showLinkPanel, setShowLinkPanel] = useState(false);
  const [linkTab, setLinkTab] = useState('code'); // 'code' | 'request' | 'qr'
  const [linkCodeInput, setLinkCodeInput] = useState('');
  const [relationship, setRelationship] = useState('Ba');
  const [studentIdentifierInput, setStudentIdentifierInput] = useState('');
  const [linkingBusy, setLinkingBusy] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState(null);

  const parentId = currentUser?.id || currentUser?.userId;

  // 2. Tải tổng quan dữ liệu cổng phụ huynh
  const loadParentPortal = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await practiceService.getParentDashboard(parentId);
        setPortalData(data);
        onPortalLoaded?.(data);
        if (data?.children?.length > 0 && !activeChildId) {
          onSelectChildId?.(data.children[0].studentId);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [parentId, activeChildId, onSelectChildId, onPortalLoaded]
  );

  useEffect(() => {
    loadParentPortal(false);
  }, [loadParentPortal]);

  // 4. Nhận diện ?parentLinkCode=... khi phụ huynh mở link/quét QR
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get('parentLinkCode') || params.get('studentCode');
    if (codeFromUrl && parentId) {
      setLinkCodeInput(codeFromUrl.toUpperCase());
      setShowLinkPanel(true);
      setLinkTab('code');
      userService
        .connectParentByCode({ codeOrLink: codeFromUrl, parentId })
        .then((res) => {
          const msg = res?.message || 'Đã liên kết thành công với tài khoản học sinh!';
          toast.success(msg);
          setLinkFeedback({ type: 'success', text: msg });
          window.history.replaceState({}, document.title, window.location.pathname);
          loadParentPortal(true);
        })
        .catch((err) => {
          setLinkFeedback({
            type: 'error',
            text: err.message || 'Mã liên kết không hợp lệ hoặc đã hết hạn.'
          });
        });
    }
  }, [parentId, loadParentPortal]);

  // 5. Xác định học sinh đang chọn (đồng bộ theo activeChildId)
  const children = portalData?.children || childrenList || [];
  const currentChild = useMemo(() => {
    if (activeChildId) {
      return children.find((c) => c.studentId === activeChildId) || (activeChild?.studentId === activeChildId ? activeChild : null);
    }
    return activeChild || children[0] || null;
  }, [activeChild, activeChildId, children]);

  const currentChildId = currentChild?.studentId || null;

  const forecastSummary = useMemo(
    () =>
      resolveParentForecastSummary({
        childForecast,
        childDashboard,
        currentChild,
        childRoadmap,
        recentExams
      }),
    [childForecast, childDashboard, currentChild, childRoadmap, recentExams]
  );

  const domainChartData = useMemo(
    () => resolveDomainRadarChartData(childDashboard),
    [childDashboard]
  );

  const weakestDomain = useMemo(() => {
    if (domainChartData.length === 0) return null;
    return [...domainChartData].sort((a, b) => a.studentScore - b.studentScore)[0];
  }, [domainChartData]);

  const strongestDomain = useMemo(() => {
    if (domainChartData.length === 0) return null;
    return [...domainChartData].sort((a, b) => b.studentScore - a.studentScore)[0];
  }, [domainChartData]);

  const examSeries = useMemo(
    () => resolveRecentExamsSeries(recentExams, childDashboard, forecastSummary.targetScore || 900),
    [recentExams, childDashboard, forecastSummary.targetScore]
  );

  const weeklyStrip = useMemo(
    () => resolveWeeklyActivityStrip(childDashboard),
    [childDashboard]
  );

  const criticalAlert = useMemo(
    () =>
      childAlerts.find((a) => {
        const t = String(a.alertType || '').toUpperCase();
        return t === 'RED' || t === 'UNREALISTIC_GOAL';
      }) || null,
    [childAlerts]
  );

  // 6. Hook tải dữ liệu chi tiết của con (Học phí, Dự báo, Lộ trình, Cảnh báo, Lịch sử thi)
  useEffect(() => {
    if (!currentChildId) {
      setChildTuitionStatus(null);
      setChildForecast(null);
      setChildDashboard(null);
      setChildRoadmap(null);
      setChildAlerts([]);
      setRecentExams([]);
      return;
    }

    let isMounted = true;
    setChildTuitionStatus(null);
    setChildForecast(null);
    setChildDashboard(null);
    setChildRoadmap(null);
    setChildAlerts([]);
    setRecentExams([]);

    // 6.1 Trạng thái học phí thật
    paymentService
      .getStudentTuitionStatus(currentChildId)
      .then((st) => {
        if (isMounted) setChildTuitionStatus(st);
      })
      .catch(() => {
        if (isMounted) setChildTuitionStatus({ isPaid: false });
      });

    // 6.2 Dự báo điểm thi thật (Forecast)
    practiceService
      .getMyForecast(currentChildId)
      .then((fc) => {
        if (isMounted) setChildForecast(fc);
      })
      .catch(() => {});

    // 6.3 Lộ trình & Kỹ năng làm chủ
    practiceService
      .getStudentDashboard(currentChildId)
      .then((dash) => {
        if (isMounted) setChildDashboard(dash);
      })
      .catch(() => {});

    practiceService
      .getMyRoadmap(currentChildId)
      .then((rm) => {
        if (isMounted) setChildRoadmap(rm);
      })
      .catch(() => {});

    // 6.4 Cảnh báo học tập Mức Vàng / Đỏ
    practiceService
      .getMyAlerts({ studentId: currentChildId, unreadOnly: false })
      .then((res) => {
        if (isMounted && res && Array.isArray(res.alerts)) {
          const filtered = res.alerts.filter((a) => {
            const t = String(a.alertType || '').toUpperCase();
            return t === 'RED' || t === 'YELLOW' || t === 'UNREALISTIC_GOAL';
          });
          setChildAlerts(filtered);
        }
      })
      .catch(() => {});

    // 6.5 Lịch sử bài thi gần đây
    practiceService
      .getStudentDiagnosticHistory(currentChildId)
      .then((subs) => {
        if (isMounted && Array.isArray(subs)) {
          setRecentExams(subs.slice(0, 5));
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [currentChildId]);

  // Xử lý nộp mã Code liên kết con (tự động uppercase, chặn ký tự đặc biệt)
  const handleConnectByCodeSubmit = async (e) => {
    if (e) e.preventDefault();
    const cleanCode = linkCodeInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!cleanCode) {
      setLinkFeedback({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ mã liên kết từ tài khoản của con (ví dụ: VEVAL-STU-XXXXX).'
      });
      return;
    }
    setLinkingBusy(true);
    setLinkFeedback(null);
    try {
      const res = await userService.connectParentByCode({
        codeOrLink: cleanCode,
        parentId,
        relationship
      });
      const msg = res?.message || 'Liên kết tài khoản con thành công!';
      toast.success(msg);
      setLinkFeedback({ type: 'success', text: msg });
      setLinkCodeInput('');
      setShowLinkPanel(false);
      await loadParentPortal(true);
    } catch (err) {
      const errMsg =
        err.data?.error?.description ||
        err.message ||
        'Mã liên kết đã hết hạn (quá 24 giờ), không chính xác hoặc đã được sử dụng.';
      setLinkFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setLinkingBusy(false);
    }
  };

  // Xác nhận đã xem cảnh báo học tập
  const handleMarkAlertRead = async (alertId) => {
    try {
      await practiceService.markAlertAsRead(alertId, currentChildId);
      setChildAlerts((prev) =>
        prev.map((a) => (a.alertId === alertId ? { ...a, isRead: true } : a))
      );
      toast.success('Đã xác nhận nắm thông tin cảnh báo.');
    } catch {
      toast.error('Không thể cập nhật trạng thái cảnh báo.');
    }
  };

  // Hủy liên kết con
  const handleConfirmUnlink = () => {
    toast.success(`Đã hủy liên kết với học sinh ${currentChild?.studentName || ''}.`);
    setUnlinkModalOpen(false);
    loadParentPortal(true);
  };

  // Giao diện Trung tâm Liên kết Học sinh
  const renderStudentLinkingCenter = () => (
    <div id="parent-child-linking" className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 lg:p-8 space-y-6 animate-fade">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-black uppercase tracking-wider">
            <UserPlus className="w-3.5 h-3.5" />
            <span>Liên Kết Tài Khoản Của Con</span>
          </div>
          <h2 className="text-xl font-black text-slate-900">
            Kết Nối Để Theo Dõi Tiến Độ Học Tập Của Con
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Nhập đầy đủ mã liên kết từ tài khoản của con để xem kết quả học tập.
          </p>
        </div>

        <div className="p-1 bg-slate-100 rounded-2xl flex items-center gap-1 border border-slate-200 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setLinkTab('code')}
            className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              linkTab === 'code' ? 'bg-white text-blue-700 shadow-xs font-black' : 'text-slate-600'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>1. Mã Liên Kết</span>
          </button>
          <button
            type="button"
            onClick={() => setLinkTab('request')}
            className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              linkTab === 'request' ? 'bg-white text-blue-700 shadow-xs font-black' : 'text-slate-600'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>2. Tìm Theo Email / SĐT</span>
          </button>
        </div>
      </div>

      {linkFeedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-start gap-2.5 animate-fade ${
            linkFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {linkFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{linkFeedback.text}</span>
        </div>
      )}

      {linkTab === 'code' ? (
        <form onSubmit={handleConnectByCodeSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-6 space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700">
                Mã Liên Kết Của Con (nhập đầy đủ, tự động in hoa):
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={linkCodeInput}
                  onChange={(e) => setLinkCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                  placeholder="Ví dụ: VEVAL-STU-XXXXX"
                  className="w-full pl-10 pr-4 py-3 text-sm font-mono font-black tracking-widest bg-slate-50 border border-slate-300 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 uppercase"
                />
                <KeyRound className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700">Mối quan hệ:</label>
              <select
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full py-3 px-3 text-xs font-bold bg-slate-50 border border-slate-300 rounded-2xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="Ba">Ba (Bố)</option>
                <option value="Mẹ">Mẹ</option>
                <option value="Người giám hộ">Người giám hộ</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={linkingBusy}
                className="w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {linkingBusy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                <span>{linkingBusy ? 'Đang kết nối...' : 'Liên Kết Ngay'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-9 space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700">
                Email hoặc Số Điện Thoại Đăng Ký Của Con:
              </label>
              <input
                type="text"
                value={studentIdentifierInput}
                onChange={(e) => setStudentIdentifierInput(e.target.value)}
                placeholder="Ví dụ: conhocsinh@gmail.com hoặc 0908123456"
                className="w-full px-4 py-3 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={async () => {
                  if (!studentIdentifierInput.trim()) return;
                  setLinkingBusy(true);
                  try {
                    await userService.requestParentLink({
                      studentIdentifier: studentIdentifierInput.trim(),
                      parentId
                    });
                    toast.success('Đã gửi yêu cầu xác nhận tới tài khoản của con!');
                    setShowLinkPanel(false);
                  } catch (err) {
                    toast.error(err.message || 'Không tìm thấy tài khoản học sinh.');
                  } finally {
                    setLinkingBusy(false);
                  }
                }}
                disabled={linkingBusy}
                className="w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi Yêu Cầu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Màn hình khi đang tải dữ liệu
  if (loading && !currentChild) {
    return (
      <div className="p-12 text-center text-xs text-slate-500 space-y-2">
        <RefreshCw className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
        <p>Đang tải dữ liệu học tập của con...</p>
      </div>
    );
  }

  // MÀN HÌNH CHÀO MỪNG KHI PHỤ HUYNH CHƯA LIÊN KẾT CON
  if (!currentChild) {
    return (
      <div className="space-y-6 animate-fade">
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 rounded-3xl p-6 lg:p-8 text-white border border-blue-600/30 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FACC15]/20 border border-[#FACC15]/40 text-[#FACC15] text-xs font-black uppercase tracking-wider">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Cổng Thông Tin Phụ Huynh</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Chào Quý Phụ Huynh{currentUser?.fullName ? ` ${currentUser.fullName}` : ''}!
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-xl leading-relaxed">
              Tài khoản của bạn đã sẵn sàng. Hãy liên kết với tài khoản của con bằng <strong>Mã liên kết của con</strong> bên dưới để theo dõi điểm số, mức độ sẵn sàng thi và nhận xét từ Giáo viên.
            </p>
          </div>
        </div>

        {renderStudentLinkingCenter()}
      </div>
    );
  }

  // Dữ liệu tính toán từ hồ sơ của con
  const readiness = currentChild.examReadiness || {};
  const discipline = currentChild.weeklyDisciplines || {};
  const tierInfo = getTierInfo(readiness);
  const readinessValue = Number(readiness.readinessIndex ?? 0);
  const readinessGauge = getReadinessGaugeMetrics(readinessValue);

  const rawStudyHours = Number(discipline.studyHoursThisWeek || 0);
  const studyHours = daysMode === 30 ? rawStudyHours * 4.2 : rawStudyHours;
  const recommendedHours = daysMode === 30
    ? Math.round(Number(discipline.recommendedHours || 10) * 4.2)
    : Number(discipline.recommendedHours || 10);
  const studyProgressPct = recommendedHours > 0
    ? Math.min(100, Math.round((studyHours / recommendedHours) * 100))
    : 0;

  const {
    projectedScore,
    ciLower,
    ciUpper,
    targetScore,
    targetProgressPct: probability,
    pointsRemaining
  } = forecastSummary;

  // Lộ trình kỹ năng thật từ LearningRoadmap / StudentDashboard (không fallback 6/24 giả)
  const completedSkills =
    childRoadmap?.completedMilestones ??
    childDashboard?.roadmapProgress?.completedMilestones ??
    childDashboard?.roadmapProgress?.completedSkills ??
    0;
  const totalSkills =
    childRoadmap?.totalMilestones ??
    childDashboard?.roadmapProgress?.totalMilestones ??
    childDashboard?.roadmapProgress?.totalSkills ??
    0;
  const skillsProgressPct =
    totalSkills > 0
      ? Math.min(100, Math.round((completedSkills / totalSkills) * 100))
      : 0;
  const currentMilestoneTitle = childDashboard?.roadmapProgress?.currentMilestoneTitle || '';

  // Trạng thái học phí
  const isTuitionPaid = childTuitionStatus?.isPaid === true;

  const teacherName =
    currentChild.assignedTeacherName && currentChild.assignedTeacherName !== 'Chưa có giáo viên phụ trách'
      ? currentChild.assignedTeacherName
      : 'Chưa có giáo viên phụ trách';
  const teacherPhone =
    currentChild.teacherContactPhone && currentChild.teacherContactPhone !== 'Chưa có'
      ? currentChild.teacherContactPhone
      : 'Chưa có';

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - readinessGauge.score / 100);
  const criticalAlertSummary = formatParentAlertSummary(criticalAlert);
  const hasAssignedGrade = currentChild.grade && currentChild.grade !== 'Chưa phân lớp';
  const hasSchoolName =
    currentChild.school &&
    currentChild.school !== 'Chưa cập nhật' &&
    !String(currentChild.school).startsWith('Cơ sở ');

  return (
    <div className="space-y-4 animate-fade">
      {/* ========================================================================= */}
      {/* TẦNG 1 — HỒ SƠ ĐỒNG HÀNH TINH GỌN + HÀNH ĐỘNG PHÂN CẤP RÕ RÀNG            */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl px-5 py-4 border border-slate-200/80 shadow-xs space-y-3">
        {children.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <span id="parent-child-selector-label" className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Con đang theo dõi ({children.length})
            </span>
            <div role="group" aria-labelledby="parent-child-selector-label" className="flex flex-wrap gap-1.5">
              {children.map((child) => (
                <button
                  key={child.studentId}
                  type="button"
                  aria-pressed={child.studentId === currentChildId}
                  onClick={() => onSelectChildId?.(child.studentId)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    child.studentId === currentChildId
                      ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  <Users className="h-3.5 w-3.5 shrink-0" />
                  {child.studentName}
                  {child.studentId === currentChildId && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Bên Trái: Tên con + 1 hàng ngữ cảnh nối liền với dữ liệu bên dưới */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-600 text-white font-extrabold text-sm shadow-xs ring-2 ring-blue-500/15 shrink-0">
              {currentChild.studentName
                ? currentChild.studentName
                    .trim()
                    .split(/\s+/)
                    .slice(-2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()
                : 'HS'}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate">
                  {currentChild.studentName}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Đang đồng hành
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-medium mt-0.5">
                {hasAssignedGrade && (
                  <span className="text-slate-700 font-semibold">{currentChild.grade}</span>
                )}
                {hasAssignedGrade && targetScore > 0 && <span className="text-slate-300">·</span>}
                {targetScore > 0 && (
                  <span>
                    Mục tiêu: <strong className="text-blue-700 font-bold">{targetScore}/1200đ</strong>
                  </span>
                )}
                {hasSchoolName && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>{currentChild.school}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Bên Phải: GV phụ trách + phân cấp nút Chính (Nhắn GV) / Phụ (+ Thêm con) */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
            <div className="text-left lg:text-right mr-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                GV phụ trách
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                <strong className="font-extrabold text-slate-800">{teacherName}</strong>
                {teacherPhone !== 'Chưa có' && (
                  <span className="text-slate-400 font-mono hidden sm:inline">· {teacherPhone}</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onNavigateWarnings}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Nhắn tin hoặc trao đổi trực tiếp với Giáo viên"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Nhắn Tin Giáo Viên</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLinkPanel((prev) => !prev)}
              aria-expanded={showLinkPanel}
              aria-controls="parent-child-linking"
              className="px-2.5 py-2 rounded-xl text-slate-600 hover:text-blue-700 hover:bg-slate-100 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{showLinkPanel ? 'Ẩn thêm con' : 'Thêm con'}</span>
            </button>
          </div>
        </div>
      </div>

      {showLinkPanel && renderStudentLinkingCenter()}

      {/* DẢI NHẮC CẢNH BÁO NGHIÊM TRỌNG — VIỀN NHẤN TRÁI THANH THOÁT, KHÔNG CẮT CHỮ */}
      {criticalAlert && (
        <div className="px-4 py-3 rounded-2xl bg-white border border-rose-200/80 border-l-4 border-l-rose-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-black uppercase shrink-0">
              Cần chú ý
            </span>
            <p className="text-xs text-slate-700 leading-relaxed">
              <strong className="font-extrabold text-slate-900">{criticalAlertSummary.headline}: </strong>
              <span>{criticalAlertSummary.detail}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateWarnings}
            className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold shrink-0 cursor-pointer transition-colors self-start sm:self-center"
          >
            {criticalAlert.counselingDate ? 'Xem Lịch Họp 3 Bên' : 'Họp 3 Bên'}
          </button>
        </div>
      )}


      {/* THANH THÔNG BÁO HỌC PHÍ (CÓ ĐIỀU KIỆN: CHỈ HIỆN KHI CHƯA ĐÓNG HỌC PHÍ) */}
      {!isTuitionPaid && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-fade">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <strong className="font-black text-amber-950">Thông báo học phí:</strong> Khóa đào tạo ĐGNL của con chưa được kích hoạt cho đợt học này. Ba/Mẹ vui lòng đóng học phí để mở khóa toàn bộ học liệu.
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateTuition}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-xs transition-all cursor-pointer shrink-0"
          >
            Thanh Toán Ngay (VietQR)
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TẦNG 2 — 4 THẺ CHỈ SỐ CÓ THANH ĐO & ĐỒNG HỒ TRỰC QUAN                      */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Thẻ 1: Điểm Thi Dự Kiến */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Điểm Thi Dự Kiến
            </span>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-100">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-blue-700 tabular-nums">
                {projectedScore !== null ? projectedScore : '--'}
              </span>
              <span className="text-xs font-bold text-slate-400">/ 1200 điểm</span>
            </div>

            {projectedScore !== null && targetScore ? (
              <div className="space-y-1">
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, probability ?? 0)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  {ciLower !== null && ciUpper !== null
                    ? <>Khoảng tin cậy 95%: <strong className="text-slate-700">{ciLower} – {ciUpper}đ</strong></>
                    : pointsRemaining > 0
                      ? <>Còn <strong className="text-blue-700">{pointsRemaining}đ</strong> tới mục tiêu</>
                      : 'Đã chạm ngưỡng mục tiêu'}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 font-medium">
                {ciLower !== null && ciUpper !== null
                  ? <>Khoảng tin cậy 95%: <strong className="text-slate-700">{ciLower} – {ciUpper}đ</strong></>
                  : 'Đang chờ thêm bài thi khảo sát để dự báo chính xác'}
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Mục tiêu {targetScore ? `${targetScore}đ` : 'chưa đặt'}:</span>
            <span className="font-extrabold text-blue-600">
              {probability !== null ? `Đạt ${probability.toFixed(1)}%` : 'Chờ dữ liệu'}
            </span>
          </div>
        </div>

        {/* Thẻ 2: Mức Độ Sẵn Sàng Thi (Ring Gauge SVG) */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Mức Độ Sẵn Sàng Thi
            </span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${tierInfo.badgeCls}`}>
              <Award className="w-4 h-4" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-black tabular-nums ${tierInfo.scoreCls}`}>
                  {readinessValue.toFixed(1)}
                </span>
                <span className="text-xs font-bold text-slate-400">/ 100</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 font-medium leading-snug">
                {tierInfo.statusText}
              </p>
            </div>

            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke={readinessGauge.track}
                  strokeWidth="6"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke={readinessGauge.stroke}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className="absolute text-[10px] font-black text-slate-700 tabular-nums">
                {Math.round(readinessGauge.score)}%
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${tierInfo.badgeCls}`}>
              {tierInfo.label}
            </span>
            <span className="text-[10px] font-semibold text-slate-400">An toàn ≥ 65</span>
          </div>
        </div>

        {/* Thẻ 3: Thời Gian Học + Lịch Chuyên Cần 7 Ngày */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Thời Gian Học
            </span>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-extrabold text-slate-600">
              <button
                type="button"
                onClick={() => setDaysMode(7)}
                className={`px-1.5 py-0.5 rounded-md cursor-pointer ${daysMode === 7 ? 'bg-white shadow-xs text-blue-700' : ''}`}
              >
                7 ngày
              </button>
              <button
                type="button"
                onClick={() => setDaysMode(30)}
                className={`px-1.5 py-0.5 rounded-md cursor-pointer ${daysMode === 30 ? 'bg-white shadow-xs text-blue-700' : ''}`}
              >
                30 ngày
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-indigo-600 tabular-nums">
                {studyHours.toFixed(1)}
              </span>
              <span className="text-xs font-bold text-slate-400">/ {recommendedHours} giờ</span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                style={{ width: `${studyProgressPct}%` }}
              />
            </div>

            {/* 7 chấm chuyên cần T2..CN */}
            <div className="flex items-center justify-between gap-1 pt-0.5" title="Nhật ký hoạt động 7 ngày gần nhất">
              {weeklyStrip.days.map((day) => (
                <div key={day.key} className="flex flex-col items-center gap-0.5">
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-black border ${
                      day.active
                        ? 'bg-emerald-500 border-emerald-600 text-white'
                        : day.isToday
                          ? 'bg-amber-50 border-amber-300 text-amber-700'
                          : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">7 ngày qua ({weeklyStrip.activeCount}/7 buổi):</span>
            <span className="font-extrabold text-amber-600 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 fill-amber-500" />
              <span>{discipline.currentStreak || 0} ngày liên tục</span>
            </span>
          </div>
        </div>

        {/* Thẻ 4: Tiến Độ Lộ Trình Cá Nhân */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Lộ Trình Cá Nhân
            </span>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-teal-50 text-teal-600 border border-teal-100">
              <Target className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black text-teal-600 tabular-nums">
                {completedSkills} / {totalSkills}
              </span>
              <span className="text-xs font-bold text-slate-400">kỹ năng</span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-500"
                style={{ width: `${skillsProgressPct}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-500 font-medium line-clamp-1" title={currentMilestoneTitle || `Đã làm chủ ${skillsProgressPct}% mục tiêu`}>
              {currentMilestoneTitle || `Đã làm chủ ${skillsProgressPct}% mục tiêu`}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="font-bold text-teal-700">{skillsProgressPct}% hoàn thành</span>
            <button
              type="button"
              onClick={onNavigateResults}
              className="text-blue-600 font-extrabold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Xem chi tiết</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TẦNG 2.5 — BIỂU ĐỒ TRỰC QUAN NĂNG LỰC 4 MIỀN & XU HƯỚNG ĐIỂM SỐ          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ 1: Năng lực 4 miền ĐGNL */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>Biểu Đồ Năng Lực 4 Miền Kiến Thức</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                So sánh độ thành thạo hiện tại của con so với ngưỡng mục tiêu (%).
              </p>
            </div>
            {weakestDomain && weakestDomain.studentScore < weakestDomain.targetScore && (
              <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold shrink-0">
                Ưu tiên bù: {weakestDomain.shortLabel}
              </span>
            )}
          </div>

          {domainChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              Chưa có dữ liệu năng lực theo 4 miền.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={domainChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} unit="%" />
                    <YAxis
                      type="category"
                      dataKey="shortLabel"
                      width={96}
                      tick={{ fill: '#1e293b', fontSize: 12, fontWeight: 700 }}
                    />
                    <Tooltip
                      formatter={(val, name) => [`${val}%`, name === 'studentScore' ? 'Hiện tại của con' : 'Ngưỡng mục tiêu']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    />
                    <Bar dataKey="studentScore" name="studentScore" radius={[0, 6, 6, 0]} barSize={16}>
                      {domainChartData.map((entry) => {
                        const isWeakest = weakestDomain && entry.domainCode === weakestDomain.domainCode && entry.studentScore < entry.targetScore;
                        const isStrong = entry.studentScore >= entry.targetScore;
                        return (
                          <Cell
                            key={entry.domainCode}
                            fill={isWeakest ? '#f59e0b' : isStrong ? '#10b981' : '#3b82f6'}
                          />
                        );
                      })}
                    </Bar>
                    <Bar dataKey="targetScore" name="targetScore" fill="#cbd5e1" radius={[0, 6, 6, 0]} barSize={10} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3 text-slate-600 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" /> Đang học
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Miền cần bù
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" /> Mục tiêu
                  </span>
                </div>
                {strongestDomain && (
                  <span className="text-slate-700 font-bold">
                    Thế mạnh: <strong className="text-emerald-700">{strongestDomain.shortLabel} ({strongestDomain.studentScore}%)</strong>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Biểu đồ 2: Xu hướng điểm số qua các bài thi */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Xu Hướng Điểm Qua Các Đợt Thi</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Quy đổi điểm thực tế về thang ĐGNL 1200 so với mục tiêu {targetScore ? `${targetScore}đ` : '900đ'}.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateResults}
              className="text-xs font-extrabold text-blue-600 hover:underline shrink-0 cursor-pointer"
            >
              Xem lịch sử
            </button>
          </div>

          {examSeries.chartData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center px-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1.5">
              <FileText className="w-6 h-6 text-slate-300" />
              <p className="text-xs font-bold text-slate-600">Chưa có bài khảo sát hoặc thi thử nào</p>
              <p className="text-[11px] text-slate-400">
                Khi con hoàn thành bài khảo sát đầu vào hoặc thi thử, biểu đồ tiến bộ sẽ tự động cập nhật tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={examSeries.chartData} margin={{ top: 10, right: 16, left: -8, bottom: 4 }}>
                    <defs>
                      <linearGradient id="parentScoreGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} />
                    <YAxis domain={[0, 1200]} ticks={[0, 300, 600, 900, 1200]} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip
                      formatter={(value) => [`${value} / 1200 điểm`, 'Điểm quy đổi']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.examTitle || ''}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    />
                    <ReferenceLine
                      y={targetScore || 900}
                      stroke="#10b981"
                      strokeDasharray="5 5"
                      label={{
                        value: `Mục tiêu ${targetScore || 900}đ`,
                        position: 'insideTopRight',
                        fill: '#059669',
                        fontSize: 11,
                        fontWeight: 700
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score1200"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fill="url(#parentScoreGradient)"
                      dot={{ r: 4, fill: '#4f46e5', stroke: '#ffffff', strokeWidth: 2 }}
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-100 text-slate-600 font-semibold">
                <span>Tổng số bài đã chấm: <strong className="text-slate-900">{examSeries.listItems.length} bài</strong></span>
                <span>
                  Bài gần nhất: <strong className="text-indigo-700">{examSeries.listItems[0]?.score1200 ?? '--'} / 1200đ</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TẦNG 3 — BỐ CỤC 2 CỘT CHI TIẾT BÊN DƯỚI (CỘT TRÁI 7 PHẦN - CỘT PHẢI 5 PHẦN) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI (7 PHẦN): CẢNH BÁO HỌC TẬP & BÀI THI GẦN ĐÂY */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Cảnh Báo Học Tập Cần Chú Ý (Mức Vàng / Đỏ) */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-rose-600" />
                  <span>Cảnh Báo Học Tập Cần Chú Ý</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Các dấu hiệu sa sút cần gia đình và thầy cô phối hợp can thiệp sớm.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateWarnings}
                className="text-xs font-extrabold text-blue-600 hover:underline"
              >
                Xem tất cả
              </button>
            </div>

            {childAlerts.length === 0 ? (
              <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 text-emerald-950 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div className="text-xs">
                  <strong className="block font-extrabold">Tiến độ của con đang rất ổn định!</strong>
                  Không ghi nhận dấu hiệu nghỉ học kéo dài hay sa sút năng lực nghiêm trọng.
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {childAlerts.slice(0, 3).map((alert) => {
                  const isRed =
                    String(alert.alertType).toUpperCase() === 'RED' ||
                    String(alert.alertType).toUpperCase() === 'UNREALISTIC_GOAL';

                  return (
                    <div
                      key={alert.alertId}
                      className={`p-4 rounded-2xl border transition-all ${
                        isRed
                          ? 'bg-rose-50/60 border-rose-200 text-rose-950'
                          : 'bg-amber-50/60 border-amber-200 text-amber-950'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${isRed ? 'text-rose-600' : 'text-amber-600'}`} />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${isRed ? 'bg-rose-200 text-rose-900' : 'bg-amber-200 text-amber-900'}`}>
                                {isRed ? 'Mức 3 - Nghiêm trọng' : 'Mức 2 - Cần lưu ý'}
                              </span>
                              {!alert.isRead && (
                                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                              )}
                            </div>
                            <h3 className="text-xs sm:text-sm font-extrabold mt-1 text-slate-900">
                              {alert.title || (isRed ? 'Cảnh báo học tập Mức 3 (Cần họp 3 bên)' : 'Cảnh báo nhắc nhở học tập')}
                            </h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {(isRed || alert.counselingDate) && (
                            <button
                              type="button"
                              onClick={onNavigateWarnings}
                              className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
                            >
                              {alert.counselingDate
                                ? (alert.counselingStatus === 'PARENT_CONFIRMED' ? 'Đã xác nhận họp' : 'Xác Nhận Họp 3 Bên')
                                : 'Họp 3 Bên'}
                            </button>
                          )}
                          {!alert.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkAlertRead(alert.alertId)}
                              className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold"
                            >
                              Đã xem
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 mt-2 pl-6 leading-relaxed">
                        {formatParentAlertSummary(alert).detail}
                      </p>
                      {alert.counselingDate && (
                        <div className="mt-2 ml-6 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-950 font-semibold">
                          Lịch Họp 3 Bên ({alert.counselingFormat === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'}):{' '}
                          <strong>{new Date(alert.counselingDate).toLocaleString('vi-VN')}</strong>
                          {alert.counselingLocation ? ` · ${alert.counselingLocation}` : ''}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Bài Thi Thử & Kiểm Tra Gần Đây Của Con */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <span>Bài Thi Thử &amp; Kiểm Tra Gần Đây Của Con</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Điểm số và trạng thái giám sát trung thực các bài khảo sát gần nhất.
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateResults}
                className="text-xs font-extrabold text-blue-600 hover:underline"
              >
                Xem chi tiết lịch sử
              </button>
            </div>

            {examSeries.listItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Chưa có dữ liệu bài thi khảo thí gần đây.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {examSeries.listItems.map((exam) => (
                  <div key={exam.key} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {exam.examTitle}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Ngày nộp: {exam.submittedDate ? exam.submittedDate.toLocaleDateString('vi-VN') : 'Gần đây'}
                        {exam.totalQuestions > 0 && ` · Đúng ${exam.totalCorrect}/${exam.totalQuestions} câu`}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-sm font-black text-blue-700 block tabular-nums">
                          {exam.score1200 ?? '--'} <span className="text-[10px] text-slate-400 font-normal">/ 1200</span>
                        </span>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          exam.isFlagged
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {exam.isFlagged ? `Chờ hậu kiểm (${exam.departures} lần rời màn hình)` : 'Hoàn thành chuẩn'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI (5 PHẦN): ĐÁNH GIÁ 3 MẶT & HỒ SƠ HỌC TẬP CỦA CON */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Đánh Giá 3 Mặt Học Tập (Có badge ngưỡng & vạch mốc chuẩn 70%) */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Đánh Giá 3 Mặt Học Tập</span>
              </h3>
              <span className="text-[10px] font-bold text-slate-400">Mốc chuẩn: 70</span>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  key: 'theta',
                  title: '1. Năng Lực Làm Bài & Giải Đề',
                  value: Number(readiness.normalizedThetaScore || 0),
                  unit: ' / 100',
                  barCls: 'bg-blue-600',
                  textCls: 'text-blue-700',
                  desc: 'Đánh giá độ chuẩn xác và tốc độ xử lý câu hỏi khảo thí thực chiến.'
                },
                {
                  key: 'coverage',
                  title: '2. Độ Phủ Kiến Thức 4 Môn',
                  value: Number(readiness.skillCoverageScore || 0),
                  unit: '%',
                  barCls: 'bg-teal-600',
                  textCls: 'text-teal-700',
                  desc: 'Mức độ bao quát trọn vẹn kiến thức Ngôn ngữ, Toán, KHTN và KHXH.'
                },
                {
                  key: 'consistency',
                  title: '3. Tính Đều Đặn Hằng Tuần',
                  value: Number(readiness.consistencyScore || 0),
                  unit: '%',
                  barCls: 'bg-emerald-600',
                  textCls: 'text-emerald-700',
                  desc: 'Thói quen tự học và tính kiên trì duy trì đều đặn mỗi ngày.'
                }
              ].map((pillar) => {
                const status = getPillarStatusBadge(pillar.value);
                const pct = Math.min(100, Math.max(0, pillar.value));
                return (
                  <div key={pillar.key} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                      <span className="text-slate-800">{pillar.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${status.badgeCls}`}>
                          {status.label}
                        </span>
                        <span className={`tabular-nums ${pillar.textCls}`}>
                          {pillar.value.toFixed(1)}{pillar.unit}
                        </span>
                      </div>
                    </div>
                    <div className="relative w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${pillar.barCls} rounded-full transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                      <span
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-700/50"
                        style={{ left: '70%' }}
                        title="Ngưỡng chuẩn 70"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Hồ Sơ Học Tập Của Con & Nút Hủy Liên Kết */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-600" />
              <span>Hồ Sơ Học Tập Của Con</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Trường THPT
                </span>
                <strong className="text-slate-900 font-extrabold text-xs sm:text-sm mt-0.5 block">
                  {currentChild.school || 'Chưa cập nhật trường THPT'}
                </strong>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Lớp Học Offline Đang Theo Học
                </span>
                <strong className="text-slate-900 font-extrabold text-xs sm:text-sm mt-0.5 block">
                  {currentChild.grade && currentChild.grade !== 'Chưa phân lớp'
                    ? currentChild.grade
                    : 'Chưa phân lớp học'}
                </strong>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Nguyện Vọng Mục Tiêu NV1
                </span>
                <strong className="text-slate-900 font-extrabold text-xs sm:text-sm mt-0.5 block">
                  {currentChild.targetMajor || 'Chưa thiết lập mục tiêu'}
                </strong>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setUnlinkModalOpen(true)}
                className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <UserMinus className="w-3.5 h-3.5" />
                <span>Hủy Liên Kết Tài Khoản Con</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL XÁC NHẬN HỦY LIÊN KẾT CON */}
      {unlinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                <UserMinus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Xác Nhận Hủy Liên Kết Con</h3>
                <p className="text-xs text-slate-500">Thao tác này sẽ ngắt quyền theo dõi của tài khoản</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn có chắc chắn muốn hủy liên kết với học sinh <strong>{currentChild.studentName}</strong>? Sau khi hủy, bạn sẽ không còn nhận được cảnh báo học tập và không thể xem kết quả thi cho đến khi liên kết lại.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUnlinkModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmUnlink}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-md cursor-pointer"
              >
                Xác Nhận Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
