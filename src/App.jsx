import AdminWorkspace from './components/admin/AdminWorkspace';
import { toast } from './context/ToastContext';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  CreditCard,
  Crown,
  FileSpreadsheet,
  GraduationCap,
  HeartHandshake,
  History,
  LayoutGrid,
  Network,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users
} from 'lucide-react';
import Sidebar from './components/layout/Sidebar';
import MobileSidebar from './components/layout/MobileSidebar';
import { accountGreeting } from './utils/accountPresentation';
import { reconcileStudentDashboardScore } from './utils/studentScore';
import { outcomeService } from './services/outcomeService';
import Navbar from './components/layout/Navbar';
import HeroBanner from './components/dashboard/HeroBanner';
import DiagnosticOnboardingCard from './components/dashboard/DiagnosticOnboardingCard';
import MetricsGrid from './components/dashboard/MetricsGrid';
import StudentParentLinkCard from './components/dashboard/StudentParentLinkCard';
import ParentDashboardView from './components/dashboard/ParentDashboardView';
import ParentChildResultsView from './components/dashboard/ParentChildResultsView';
import ParentEarlyWarningsAndTeacherView from './components/dashboard/ParentEarlyWarningsAndTeacherView';
import TeacherDashboardView from './components/dashboard/TeacherDashboardView';
import TeacherPortalView from './components/dashboard/TeacherPortalView';
import TeacherSubmissionHistoryView from './components/dashboard/TeacherSubmissionHistoryView';
import CampusManagerDashboardView from './components/dashboard/CampusManagerDashboardView';
import AcademicManagerDashboardView from './components/dashboard/AcademicManagerDashboardView';
import PostExamOutcomeReportPanel from './components/dashboard/PostExamOutcomeReportPanel';
import DirectorCurriculumDagView from './components/curriculum/DirectorCurriculumDagView';
import AiTutorModerationView from './components/dashboard/AiTutorModerationView';
import RoadmapApprovalStudioView from './components/dashboard/RoadmapApprovalStudioView';
import LearningAnalyticsView from './components/dashboard/LearningAnalyticsView';
import StudentScheduleView from './components/dashboard/StudentScheduleView';
import TeacherScheduleView from './components/dashboard/TeacherScheduleView';
import PublicLandingPage from './components/landing/PublicLandingPage';
import WebLoginPage from './components/auth/WebLoginPage';
import AccountProvisioningView from './components/admin/AccountProvisioningView';
import DiagnosticAssessmentPage from './components/diagnostic/DiagnosticAssessmentPage';
import SubmissionHistoryView from './components/diagnostic/SubmissionHistoryView';
import StudentHistoryPage from './components/diagnostic/StudentHistoryPage';
import AccountSettingsPage from './components/settings/AccountSettingsPage';
import StudentExamOutcomeCard from './components/settings/StudentExamOutcomeCard';
import CurriculumExplorerView from './components/curriculum/CurriculumExplorerView';
import TextbookStandardView from './components/curriculum/TextbookStandardView';
import TextbookIngestView from './components/curriculum/TextbookIngestView';
import TextbookStudioView from './components/curriculum/TextbookStudioView';
import ExamBankView from './components/curriculum/ExamBankView';
import ExamIngestView from './components/curriculum/ExamIngestView';
import ExamStudioView from './components/curriculum/ExamStudioView';
import StudentRoadmapWorkspace from './components/roadmap/StudentRoadmapWorkspace';
import StudentMockExamPage from './components/mock/StudentMockExamPage';
import StudentFoundationKnowledgeView from './components/curriculum/StudentFoundationKnowledgeView';
import StudentBookmarkDrawer from './components/common/StudentBookmarkDrawer';
import TuitionPaymentView from './components/payment/TuitionPaymentView';
import useStudentActivation from './hooks/useStudentActivation';
import StudentActivationGuide, { ActivationChecklist } from './components/activation/StudentActivationGuide';
import DiagnosticRequiredGateScreen from './components/activation/DiagnosticRequiredGateScreen';
import { canStudentOpenPaidModal, getDiagnosticGateState, getStudentTabGate, PAID_STUDENT_TABS } from './utils/studentActivation';
import {
  AdaptiveQuizModal,
  RadarChartModal,
  AISocraticTutorModal
} from './components/modals';
import MockAssessmentPage from './components/diagnostic/MockAssessmentPage';
import { authService } from './services/authService';
import { Bot, CheckCircle2 } from 'lucide-react';
import { ScorePredictionPanel, MistakeNotebookSM2View, StudentWorksheetsSection } from './components/dashboard';
import { practiceService } from './services/practiceService';
import { userService } from './services/userService';
import { tokenStorage } from './services/apiClient';
import {
  subscribeBackgroundMockSubmits,
  dismissBackgroundMockSubmit
} from './utils/backgroundMockSubmit';

const ROLE_PORTAL_DEFINITIONS = {
  student: {
    code: 'STUDENT PORTAL',
    title: 'Không Gian Học Viên ĐGNL Cá Nhân Hóa',
    subtitle: 'Đo lường năng lực IRT 2PL, Lộ trình thích ứng ZPD & Gia sư AI Socratic 24/7',
    defaultTab: 'dashboard',
    icon: GraduationCap,
    accentBadge: 'bg-blue-50 text-blue-700 border-blue-200',
    tabs: [
      { id: 'dashboard', label: 'Tổng quan Học tập', icon: LayoutGrid },
      { id: 'diagnostic', label: 'Khảo thí & Chẩn đoán', icon: ClipboardCheck },
      { id: 'history', label: 'Lịch sử làm bài', icon: History },
      { id: 'roadmap', label: 'Cây tri thức & Lộ trình', icon: Network },
      { id: 'schedule', label: 'Thời khóa biểu & Điểm danh', icon: Calendar },
      { id: 'worksheets', label: 'Phiếu bài tập', icon: FileSpreadsheet },
      { id: 'analytics', label: 'Học bạ & Dự báo', icon: BarChart3 },
      { id: 'outcomes', label: 'Kết quả thi thật ĐGNL', icon: TrendingUp },
      { id: 'tuition', label: 'Học phí & Gói học', icon: CreditCard }
    ]
  },
  parent: {
    code: 'KHÔNG GIAN PHỤ HUYNH',
    title: 'Cổng Phụ Huynh Đồng Hành Cùng Con',
    subtitle: 'Theo dõi mức độ sẵn sàng thi, thời lượng tự học thực tế & Học phí trực tuyến',
    defaultTab: 'dashboard',
    icon: HeartHandshake,
    accentBadge: 'bg-amber-50 text-amber-800 border-amber-200',
    tabs: [
      { id: 'dashboard', label: 'Tổng quan đồng hành', icon: HeartHandshake },
      { id: 'results', label: 'Tiến độ & Kết quả của con', icon: BarChart3 },
      { id: 'warnings', label: 'Cảnh báo & Trao đổi Giáo viên', icon: AlertTriangle },
      { id: 'tuition', label: 'Học phí & Lịch sử giao dịch', icon: CreditCard }
    ]
  },
  teacher: {
    code: 'TEACHER PEDAGOGICAL PORTAL',
    title: 'Cổng Giảng Viên & Sư Phạm ĐGNL',
    subtitle: 'Theo dõi tiến độ học tập của lớp, xếp nhóm hỗ trợ và biên soạn câu hỏi ôn luyện',
    defaultTab: 'dashboard',
    icon: BookOpen,
    accentBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    tabs: [
      { id: 'dashboard', label: 'Lớp học & Tiến độ', icon: LayoutGrid },
      { id: 'schedule', label: 'Thời khóa biểu & Điểm danh', icon: Calendar },
      { id: 'history', label: 'Lịch sử làm bài', icon: History },
      { id: 'roadmap', label: 'Khung chương trình', icon: BookOpen },
      { id: 'textbook-standard', label: 'Sách giáo khoa (SGK)', icon: BookOpen },
      { id: 'exam-bank', label: 'Kho đề thi đã xuất bản', icon: FileSpreadsheet },
      { id: 'ai_moderation', label: 'Kiểm duyệt gia sư AI', icon: Bot }
    ]
  },
  manager: {
    code: 'CAMPUS MANAGER PORTAL',
    title: 'Cổng Quản Lý Học Thuật Cơ Sở',
    subtitle: 'Điều phối lớp học, Xếp lớp phân tầng 4 Miền × 3 Cấp bậc & Quản trị chất lượng cơ sở',
    defaultTab: 'dashboard',
    icon: Briefcase,
    accentBadge: 'bg-blue-50 text-blue-700 border-blue-200',
    tabs: [
      { id: 'dashboard', label: 'Tổng quan cơ sở', icon: Building2 },
      { id: 'classes_schedule', label: 'Lớp học & Lịch giảng', icon: Calendar },
      { id: 'clustering', label: 'Xếp lớp 4 Miền × 3 Cấp', icon: Sparkles },
      { id: 'roadmap_approval', label: 'Duyệt lộ trình học', icon: ClipboardCheck },
      { id: 'escalations', label: 'Cảnh báo & Họp 3 bên', icon: BarChart3 },
      { id: 'ai_moderation', label: 'Kiểm duyệt Gia sư AI', icon: Bot },
      { id: 'outcomes', label: 'Hiệu quả đào tạo', icon: TrendingUp },
      { id: 'analytics', label: 'Tổng quan cơ sở', icon: BarChart3 }
    ]
  },
  director: {
    code: 'ACADEMIC DIRECTOR PORTAL',
    title: 'Cổng Giám Đốc Học Thuật Liên Cơ Sở',
    subtitle: 'Quản trị Đồ thị Tri thức DAG 4 tầng, Ngân hàng Câu hỏi IRT 2PL, Kiểm duyệt AI & Kho học liệu RAG',
    defaultTab: 'dashboard',
    icon: Crown,
    accentBadge: 'bg-purple-50 text-purple-800 border-purple-200',
    tabs: [
      { id: 'dashboard', label: 'Tổng quan & Báo cáo Liên Cơ sở', icon: Building2 },
      { id: 'outcomes', label: 'Đánh giá Hiệu quả Đào tạo', icon: TrendingUp },
      { id: 'roadmap', label: 'Đồ thị Tri thức DAG 4 Tầng', icon: Network },
      { id: 'textbook-standard', label: '1. Sách Giáo Khoa Chuẩn', icon: BookOpen },
      { id: 'textbook-ingest', label: '2. Nạp Tài Liệu SGK', icon: BookOpenCheck },
      { id: 'textbook-studio', label: '3. Studio Biên Soạn SGK', icon: BookOpenCheck },
      { id: 'exam-bank', label: 'Kho Đề', icon: FileSpreadsheet },
      { id: 'exam-ingest', label: 'Phân Tích Đề', icon: Sparkles },
      { id: 'exam-studio', label: 'Studio Biên Soạn', icon: FileSpreadsheet },
      { id: 'ai_moderation', label: 'Kiểm duyệt Câu hỏi & Gia sư AI', icon: Bot },
      { id: 'teacher_heatmap', label: 'Giám sát Ma trận Lớp học', icon: LayoutGrid },
      { id: 'provision', label: 'Cấp phát Tài khoản', icon: UserPlus },
      { id: 'analytics', label: 'Báo cáo Học thuật Toàn trường', icon: BarChart3 }
    ]
  },
  admin: {
    code: 'SYSTEM ADMIN PORTAL',
    title: 'Quản trị hệ thống V-Eval',
    subtitle: 'Tài khoản, phân quyền, cơ sở đào tạo & giám sát vận hành',
    defaultTab: 'dashboard',
    icon: ShieldCheck,
    accentBadge: 'bg-rose-50 text-rose-700 border-rose-200',
    tabs: [
      { id: 'dashboard', label: 'Tổng quan', icon: BarChart3 },
      { id: 'provision', label: 'Tài khoản', icon: Users },
      { id: 'campuses', label: 'Cơ sở đào tạo', icon: Building2 },
      { id: 'operations', label: 'Giám sát & Sao lưu', icon: LayoutGrid }
    ]
  }
};

export default function App() {
  // Check existing token in localStorage to restore session
  const [mobileNavigation, setMobileNavigation] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const greetedUserRef = useRef(null);
  const closeNavigation = useCallback(() => setMobileNavigation(false), []);
  const [currentUser, setCurrentUser] = useState(() =>
    authService.isAuthenticated() ? authService.getCurrentUser() : null
  );

  // View State: 'landing' (Public Home), 'login' (Web Auth), 'dashboard' (Dedicated Role Portal)
  const [appView, setAppView] = useState(() =>
    authService.isAuthenticated() ? 'dashboard' : 'landing'
  );
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [directorCurriculumMode, setDirectorCurriculumMode] = useState('dag'); // 'dag' | 'textbook'

  // Role State ('student' | 'parent' | 'teacher' | 'manager' | 'admin')
  const [role, setRole] = useState(() => {
    const savedUser = authService.getCurrentUser();
    return authService.resolveAppRole(savedUser);
  });

  // Active Tab inside the current role's portal (persist in sessionStorage so F5 stays on current page)
  const [activeTab, setActiveTab] = useState(() => {
    const savedUser = authService.getCurrentUser();
    const initialRole = authService.resolveAppRole(savedUser);
    const uid = savedUser?.userId || savedUser?.id || savedUser?.studentId;
    const defaultTab = ROLE_PORTAL_DEFINITIONS[initialRole]?.defaultTab || 'dashboard';
    if (!uid) return defaultTab;
    try {
      const savedTab = sessionStorage.getItem(`veval_active_tab_${uid}`);
      if (savedTab && savedTab !== 'login' && savedTab !== 'landing') {
        return savedTab;
      }
    } catch { /* ignore */ }
    return defaultTab;
  });

  useEffect(() => {
    if (appView !== 'dashboard' || !currentUser) {
      greetedUserRef.current = null;
      return;
    }
    if (role === 'student' || role === 'parent' || role === 'manager' || role === 'admin') {
      return;
    }
    const uid = currentUser.userId || currentUser.id || currentUser.email || role;
    const key = `${role}:${uid}`;
    if (greetedUserRef.current === key) return;
    greetedUserRef.current = key;

    toast.info(accountGreeting(role, currentUser), {
      title: 'Chào mừng trở lại',
      duration: 4000
    });
  }, [appView, role, currentUser]);

  // Tự động thu gọn sidebar khi vào Phân Tích Đề / Studio để tối đa không gian làm việc
  useEffect(() => {
    if (
      activeTab === 'exam-ingest' ||
      activeTab === 'exam-studio' ||
      activeTab === 'textbook-studio'
    ) {
      setIsSidebarCollapsed(true);
    }
  }, [activeTab]);

  // Latest diagnostic assessment result
  const [latestDiagnosticResult, setLatestDiagnosticResult] = useState(null);
  const [roadmapDagFocus, setRoadmapDagFocus] = useState(null);
  const [selectedQuickStudySkill, setSelectedQuickStudySkill] = useState(null);
  const [backgroundMockJobs, setBackgroundMockJobs] = useState([]);
  useEffect(() => subscribeBackgroundMockSubmits(setBackgroundMockJobs), []);
  const activation = useStudentActivation(currentUser, role === 'student' && appView === 'dashboard');
  const [showActivationGuide, setShowActivationGuide] = useState(false);
  const [guideProfile, setGuideProfile] = useState(false);
  const [pendingProfileCheck, setPendingProfileCheck] = useState(null);
  const activationUserId = currentUser?.userId || currentUser?.id || currentUser?.studentId;
  const promptedProfileUidRef = useRef(new Set());
  useEffect(() => {
    if (appView !== 'dashboard' || !activationUserId) {
      promptedProfileUidRef.current.clear();
      return;
    }
    if (
      role === 'student' &&
      activation.step === 'profile' &&
      !pendingProfileCheck &&
      activeTab !== 'settings' &&
      activeTab !== 'diagnostic' &&
      !promptedProfileUidRef.current.has(activationUserId)
    ) {
      promptedProfileUidRef.current.add(activationUserId);
      setShowActivationGuide(true);
    }
  }, [appView, activationUserId, role, activation.step, pendingProfileCheck, activeTab]);
  useEffect(() => {
    if (!pendingProfileCheck) return;
    if (pendingProfileCheck !== activationUserId || role !== 'student') {
      setPendingProfileCheck(null);
      return;
    }
    if (activation.step === 'loading') return;
    setPendingProfileCheck(null);
    if (activation.step === 'payment' || activation.step === 'ready') {
      setGuideProfile(false);
      setActiveTab(activation.step === 'ready' ? 'roadmap' : 'tuition');
      toast.success(activation.step === 'ready' ? 'Hồ sơ đã đầy đủ. Bạn có thể bắt đầu học.' : 'Hồ sơ đã đầy đủ. Tiếp theo, hãy chọn gói học và thanh toán.');
    } else if (activation.step === 'profile') {
      toast.warning(`Đã lưu hồ sơ. Bạn cần bổ sung: ${activation.missing.join(', ')}.`);
    } else if (activation.step === 'error') {
      toast.warning('Hồ sơ đã lưu thành công nhưng chưa kiểm tra được bước tiếp theo. Bạn có thể mở Học phí & Gói học để tiếp tục.');
    }
  }, [pendingProfileCheck, activationUserId, role, activation.step, activation.missing]);
  const openRoadmap = () => {
    if (role === 'student' && activation.step !== 'ready') setShowActivationGuide(true);
    else setActiveTab('roadmap');
  };
  useEffect(() => {
    if (showActivationGuide && role === 'student' && activation.step === 'ready') {
      setShowActivationGuide(false);
      setActiveTab('roadmap');
    }
  }, [showActivationGuide, role, activation.step]);
  const continueActivation = () => {
    if (activation.step === 'error') { activation.refresh(); return; }
    setShowActivationGuide(false);
    if (activation.step === 'profile') { setGuideProfile(true); setActiveTab('settings'); }
    else if (activation.step === 'payment') setActiveTab('tuition');
    else if (activation.step === 'diagnostic') setActiveTab('diagnostic');
    else if (activation.step === 'ready') setActiveTab('roadmap');
  };

  // Interactive Modal States: 'adaptive' | 'mock' | 'ai' | 'radar' | null
  const [activeModal, setActiveModal] = useState(null);
  const [aiTutorInitialContext, setAiTutorInitialContext] = useState(null);
  const [selectedPlarNodeId, setSelectedPlarNodeId] = useState(() => {
    const savedUser = authService.getCurrentUser();
    const uid = savedUser?.userId || savedUser?.id || savedUser?.studentId;
    if (!uid) return null;
    try {
      return sessionStorage.getItem(`veval_plar_node_${uid}`) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const uid = currentUser?.userId || currentUser?.id || currentUser?.studentId;
    if (!uid || appView !== 'dashboard') return;
    try {
      sessionStorage.setItem(`veval_active_tab_${uid}`, activeTab);
      if (selectedPlarNodeId) {
        sessionStorage.setItem(`veval_plar_node_${uid}`, selectedPlarNodeId);
      } else {
        sessionStorage.removeItem(`veval_plar_node_${uid}`);
      }
    } catch { /* ignore */ }
  }, [currentUser, appView, activeTab, selectedPlarNodeId]);

  // Real Backend Portal Metrics State
  const [studentDashboard, setStudentDashboard] = useState(null);
  const [academicTerms, setAcademicTerms] = useState([]);
  const [parentPortalData, setParentPortalData] = useState(null);
  const [parentActiveChildId, setParentActiveChildId] = useState(null);
  const [teacherHeatmapData, setTeacherHeatmapData] = useState(null);
  const [managerPortalData, setManagerPortalData] = useState(null);
  const [campusesCount, setCampusesCount] = useState(0);
  const [teachersCount, setTeachersCount] = useState(0);
  const [totalUsersCount, setTotalUsersCount] = useState(0);

  const loadRolePortalBackendMetrics = useCallback(async (activeRole, userObj) => {
    if (!authService.isAuthenticated()) return;
    const uid = userObj?.userId || userObj?.id || userObj?.studentId;

    try {
      if (activeRole === 'student') {
        const [dashboard, history, forecast, outcome, termsRes] = await Promise.allSettled([
          practiceService.getStudentDashboard(uid),
          practiceService.getDiagnosticHistory(uid),
          practiceService.getMyForecast(uid),
          outcomeService.getMyOutcome(),
          practiceService.getAcademicTerms()
        ]);
        const signedInUser = authService.getCurrentUser();
        if (!uid || (signedInUser?.userId || signedInUser?.id || signedInUser?.studentId) !== uid) return;

        if (termsRes.status === 'fulfilled' && Array.isArray(termsRes.value)) {
          setAcademicTerms(termsRes.value);
        }

        const historyList = history.status === 'fulfilled' && Array.isArray(history.value)
          ? history.value
          : [];
        const latest = historyList
          .filter((item) =>
            String(item.studentId || '').toLowerCase() === String(uid).toLowerCase() &&
            item.status === 'COMPLETED' &&
            item.examType === 'DIAGNOSTIC'
          )
          .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))[0] || null;
        setLatestDiagnosticResult(latest);

        const baseDashboard = dashboard.status === 'fulfilled' ? dashboard.value : null;
        const forecastData = forecast.status === 'fulfilled' ? forecast.value : null;
        const outcomeData = outcome.status === 'fulfilled' ? outcome.value : null;

        const dashboardWithDates = baseDashboard || outcomeData?.activeCourseEndDate
          ? {
              ...(baseDashboard || {}),
              activeCourseEndDate: outcomeData?.activeCourseEndDate || baseDashboard?.activeCourseEndDate || null,
            }
          : null;

        const reconciledDashboard = reconcileStudentDashboardScore(
          dashboardWithDates,
          historyList,
          latest,
          forecastData,
          outcomeData
        );

        if (reconciledDashboard) {
          setStudentDashboard(reconciledDashboard);
        }
      } else if (activeRole === 'parent') {
        const pData = await practiceService.getParentDashboard(uid);
        setParentPortalData(pData);
        if (pData?.children?.length > 0) {
          setParentActiveChildId((prev) => prev || pData.children[0].studentId);
        }
      } else if (activeRole === 'teacher') {
        // TeacherPortalView loads scoped live data; do not substitute a default class.
        setTeacherHeatmapData(null);
      } else if (activeRole === 'manager' || activeRole === 'director' || activeRole === 'admin') {
        const scopedCampusId = activeRole === 'manager' ? (userObj?.campusId || null) : null;
        const [campusesRes, campusHm, usersRes, teachersRes, classesRes] = await Promise.all([
          userService.getCampuses().catch(() => []),
          practiceService.getCampusComparativeHeatmap(userObj?.campusId).catch(() => null),
          userService.getUsers({ page: 1, pageSize: 50 }).catch(() => ({ items: [], totalCount: 0 })),
          userService
            .getUsers({ role: 'TEACHER', page: 1, pageSize: 200, ...(scopedCampusId ? { campusId: scopedCampusId } : {}) })
            .catch(() => ({ items: [], totalCount: 0 })),
          practiceService.getClasses(scopedCampusId ? { campusId: scopedCampusId } : {}).catch(() => [])
        ]);
        const cList = Array.isArray(campusesRes) ? campusesRes : [];
        const uList = Array.isArray(usersRes?.items) ? usersRes.items : [];
        const tList = Array.isArray(teachersRes?.items) ? teachersRes.items : [];
        const scopedTeachers = scopedCampusId
          ? tList.filter((t) => !t.campusId || String(t.campusId) === String(scopedCampusId))
          : tList;
        const classList = Array.isArray(classesRes) ? classesRes : [];
        setCampusesCount(activeRole === 'manager' ? 1 : cList.length);
        setManagerPortalData(campusHm ? { ...campusHm, totalClasses: classList.length } : { totalClasses: classList.length });
        setTotalUsersCount(Number(usersRes?.totalCount ?? uList.length));
        setTeachersCount(scopedTeachers.length);
      }
    } catch (err) {
      console.warn('[App] Could not fetch role portal metrics:', err?.message);
    }
  }, []);

  // Sync authenticated user profile and real Backend metrics on mount & submission updates
  useEffect(() => {
    if (!authService.isAuthenticated()) return;

    let isMounted = true;
    const reqSession = tokenStorage.getSessionVersion();
    authService
      .fetchCurrentUserProfile()
      .then((me) => {
        // Chặn Race Condition: nếu người dùng đã bấm Logout trong lúc request /users/me đang chạy -> hủy ngay
        if (
          !isMounted ||
          !me ||
          !authService.isAuthenticated() ||
          tokenStorage.getSessionVersion() !== reqSession
        ) {
          return;
        }
        const resolvedRole = authService.resolveAppRole(me);
        const enriched = {
          ...authService.getCurrentUser(),
          ...me,
          id: me.userId || me.id || authService.getCurrentUser()?.id,
          userId: me.userId || me.id || authService.getCurrentUser()?.userId,
          role: resolvedRole
        };
        tokenStorage.setTokens(
          tokenStorage.getAccessToken(),
          tokenStorage.getRefreshToken(),
          enriched
        );
        setCurrentUser(enriched);
        setRole(resolvedRole);
        loadRolePortalBackendMetrics(resolvedRole, enriched);
      })
      .catch(() => {
        if (!isMounted || !authService.isAuthenticated() || tokenStorage.getSessionVersion() !== reqSession) {
          return;
        }
        const saved = authService.getCurrentUser();
        const resolvedRole = authService.resolveAppRole(saved);
        setRole(resolvedRole);
        loadRolePortalBackendMetrics(resolvedRole, saved);
      });

    return () => {
      isMounted = false;
    };
  }, [loadRolePortalBackendMetrics]);

  useEffect(() => {
    const handleSubUpdated = () => {
      if (authService.isAuthenticated()) {
        loadRolePortalBackendMetrics(role, currentUser);
      }
    };
    window.addEventListener('veval:submission-updated', handleSubUpdated);
    return () => window.removeEventListener('veval:submission-updated', handleSubUpdated);
  }, [role, currentUser, loadRolePortalBackendMetrics]);

  const handleOpenAdaptiveQuiz = () => {
    setActiveTab('adaptive-practice');
  };

  const handleOpenMockExam = () => {
    setActiveModal(null);
    setActiveTab('mock');
  };

  const openAiTutor = () => {
    if (!canStudentOpenPaidModal({ role, activationStep: activation.step })) {
      setShowActivationGuide(true);
      return;
    }
    setAiTutorInitialContext(null);
    setActiveModal('ai');
  };

  const handleOpenAiTutorWithQuestion = (questionContext) => {
    // Không mở Gia sư AI trong khi đang ở phòng thi chẩn đoán, phòng thi thử, hoặc chưa kích hoạt học phí
    if (activeTab === 'diagnostic' || activeTab === 'mock' || activeTab === 'mock-exam') {
      return;
    }
    if (!canStudentOpenPaidModal({ role, activationStep: activation.step })) {
      setShowActivationGuide(true);
      return;
    }
    if (typeof questionContext === 'string') {
      setAiTutorInitialContext({
        skill: 'Giải đáp Tư duy ĐGNL',
        question: questionContext
      });
    } else if (questionContext && typeof questionContext === 'object') {
      const normalizedQuestion =
        questionContext.question ||
        questionContext.questionContent ||
        questionContext.content ||
        '';
      const normalizedSkill =
        questionContext.skill ||
        questionContext.skillName ||
        questionContext.topic ||
        'Giải đáp Tư duy ĐGNL';
      const normalizedWrong =
        questionContext.selectedWrong ||
        questionContext.studentWrongOption ||
        questionContext.studentChoice ||
        undefined;
      const normalizedCorrect =
        questionContext.correctOption ||
        questionContext.correctChoice ||
        undefined;
      setAiTutorInitialContext({
        ...questionContext,
        question: normalizedQuestion,
        skill: normalizedSkill,
        selectedWrong: normalizedWrong,
        correctOption: normalizedCorrect
      });
    } else {
      setAiTutorInitialContext(null);
    }
    setActiveModal('ai');
  };

  // Login Handler: Route each authenticated user directly into their Backend role's Portal & Default Page
  const handleLoginSuccess = (targetRole, loggedUser) => {
    const resolvedRole =
      authService.resolveAppRole(loggedUser) || targetRole || 'student';
    const validRole = ROLE_PORTAL_DEFINITIONS[resolvedRole] ? resolvedRole : 'student';

    const finalUser = loggedUser || authService.getCurrentUser();
    setRole(validRole);
    setLatestDiagnosticResult(null);
    setShowActivationGuide(false);
    setGuideProfile(false);
    setCurrentUser(finalUser);
    setActiveTab(ROLE_PORTAL_DEFINITIONS[validRole].defaultTab);
    setAppView('dashboard');
    toast.success('Đăng nhập thành công.');
    loadRolePortalBackendMetrics(validRole, finalUser);
  };

  // Logout Handler (Optimistic clear: xóa token & state ngay lập tức, thu hồi refresh token ở nền)
  const handleLogout = async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    tokenStorage.clearTokens();
    setLatestDiagnosticResult(null);
    setShowActivationGuide(false);
    setGuideProfile(false);
    closeNavigation();
    setCurrentUser(null);
    setStudentDashboard(null);
    setParentPortalData(null);
    setTeacherHeatmapData(null);
    setManagerPortalData(null);
    setRole('student');
    setActiveTab('dashboard');
    setAppView('landing');
    toast.success('Đã đăng xuất khỏi tài khoản.');

    if (refreshToken) {
      authService.logout(refreshToken).catch(() => {});
    }
  };

  // 1. PUBLIC LANDING PAGE (Reference Home Template)
  if (appView === 'landing') {
    return (
      <>
        <PublicLandingPage
          currentUser={currentUser}
          onOpenLogin={(mode) => {
            setAuthInitialMode(mode === 'register' ? 'register' : 'login');
            setAppView('login');
          }}
          onOpenRegister={() => {
            setAuthInitialMode('register');
            setAppView('login');
          }}
          onOpenDashboard={() => {
            if (authService.isAuthenticated()) {
              const authUser = authService.getCurrentUser();
              const authRole = authService.resolveAppRole(authUser);
              setRole(authRole);
              setActiveTab(ROLE_PORTAL_DEFINITIONS[authRole]?.defaultTab || 'dashboard');
              setAppView('dashboard');
            } else {
              setAuthInitialMode('login');
              setAppView('login');
            }
          }}
          onOpenDiagnostic={() => {
            if (authService.isAuthenticated()) {
              const authUser = authService.getCurrentUser();
              const authRole = authService.resolveAppRole(authUser);
              setRole(authRole);
              setActiveTab('diagnostic');
              setAppView('dashboard');
            } else {
              setAuthInitialMode('login');
              setAppView('login');
            }
          }}
        />
      </>
    );
  }

  // 2. WEB LOGIN / REGISTER PAGE (or unauthenticated guard)
  if (appView === 'login' || !authService.isAuthenticated()) {
    return (
      <WebLoginPage
        initialMode={authInitialMode}
        onNavigateHome={() => setAppView('landing')}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // 3. DEDICATED ROLE PORTALS (Synchronized with Home Page Color Palette #FDFBF7)
  const isDirector = (currentUser?.roles || []).some(
    (r) => String(r).toUpperCase().includes('DIRECTOR')
  );
  const basePortal = ROLE_PORTAL_DEFINITIONS[role] || ROLE_PORTAL_DEFINITIONS.student;
  const currentPortal =
    role === 'manager' && isDirector
      ? {
          ...basePortal,
          code: 'ACADEMIC DIRECTOR PORTAL',
          title: 'Cổng Giám Đốc Học Thuật Liên Cơ Sở',
          subtitle:
            'Toàn quyền học thuật liên cơ sở, Giám sát chất lượng & Khung chương trình chuẩn V-ACT 2026',
          icon: Crown,
          accentBadge: 'bg-purple-50 text-purple-700 border-purple-200'
        }
      : basePortal;
  const SUB_TAB_TITLES = {
    'adaptive-practice': 'Luyện tập theo chặng',
    'foundation-knowledge': 'Kiến thức nền',
    'mistake-notebook': 'Sổ tay lỗi sai',
    worksheets: 'Phiếu bài tập',
    'quiz-practice': 'Luyện tập nhanh',
    live: 'Lớp học trực tuyến',
    settings: 'Cài đặt tài khoản',
    mock: 'Thi thử ĐGNL'
  };
  const pageTitle =
    SUB_TAB_TITLES[activeTab] ||
    currentPortal.tabs.find((tab) => tab.id === activeTab)?.label ||
    'Tổng quan';

  const parentChildren = parentPortalData?.children || [];
  const activeChild =
    parentChildren.find((c) => c.studentId === parentActiveChildId) ||
    parentChildren[0] ||
    null;
  const activeChildId = activeChild?.studentId || null;

  const renderRolePortalContent = () => {
    if (role === 'admin' && activeTab !== 'settings') return <AdminWorkspace activeTab={activeTab} currentUser={currentUser} onNavigate={setActiveTab} />;
    if (role === 'student') {
      if (activation.step === 'loading' && PAID_STUDENT_TABS.has(activeTab)) {
        return (
          <div role="status" className="mx-auto max-w-xl student-paper rounded-2xl p-6 sm:p-8 text-center text-sm font-medium text-[#5C5447]">
            Đang kiểm tra trạng thái kích hoạt tài khoản…
          </div>
        );
      }
      if (getStudentTabGate({ role, activeTab, activationStep: activation.step }) === 'blocked') {
        return (
          <div className="mx-auto max-w-xl student-paper rounded-2xl p-6 sm:p-8">
            <ActivationChecklist activation={activation} onAction={continueActivation} />
          </div>
        );
      }
    }
    if (activeTab === 'mock') return <MockAssessmentPage currentUser={currentUser} onClose={() => setActiveTab('dashboard')} />;
    if (activeTab === 'settings') {
      return <AccountSettingsPage currentUser={currentUser} onUpdateUser={setCurrentUser}
        activationGuidance={(guideProfile || pendingProfileCheck === activationUserId) && role === 'student'}
        activationChecking={pendingProfileCheck === activationUserId}
        onProfileSaved={() => {
          if (role === 'student') {
            setShowActivationGuide(false);
            setPendingProfileCheck(activationUserId);
            activation.refresh();
          }
        }}
        activeRole={role} onNavigateTab={setActiveTab} onLogout={handleLogout} />;
    }
    if (role === 'parent' && activeTab === 'results') {
      return (
        <ParentChildResultsView
          key={`parent-results-${activeChildId}`}
          currentUser={currentUser}
          activeChild={activeChild}
          activeChildId={activeChildId}
          childrenList={parentChildren}
          onSelectChildId={setParentActiveChildId}
          onNavigateTab={setActiveTab}
        />
      );
    }
    if (role === 'parent' && activeTab === 'warnings') {
      return (
        <ParentEarlyWarningsAndTeacherView
          key={`parent-warnings-${activeChildId}`}
          currentUser={currentUser}
          activeChild={activeChild}
          activeChildId={activeChildId}
          childrenList={parentChildren}
          onSelectChildId={setParentActiveChildId}
          onNavigateTab={setActiveTab}
        />
      );
    }
    if (role === 'teacher') {
      if (activeTab === 'dashboard' || activeTab === 'teacher_heatmap' || activeTab === 'proctoring' || activeTab === 'analytics') {
        const viewMode = activeTab === 'proctoring' ? 'proctoring' : activeTab === 'analytics' ? 'warnings' : 'heatmap';
        return (
          <TeacherDashboardView
            currentUser={currentUser}
            onOpenAdaptiveQuiz={handleOpenAdaptiveQuiz}
            initialView={viewMode}
          />
        );
      }
      if (activeTab === 'schedule') {
        return (
          <TeacherScheduleView currentUser={currentUser} />
        );
      }
      if (activeTab === 'roadmap_approval') {
        return <RoadmapApprovalStudioView mode="teacher" />;
      }
      if (activeTab === 'ai_moderation') {
        return (
          <AiTutorModerationView
            currentUser={currentUser}
            role={role}
            onBackToDashboard={() => setActiveTab('dashboard')}
          />
        );
      }
      if (activeTab === 'history') {
        return (
          <TeacherSubmissionHistoryView
            key={`${currentUser?.userId || currentUser?.id}:${activeTab}`}
            currentUser={currentUser}
            onNavigate={setActiveTab}
          />
        );
      }
    }
    if (activeTab === 'adaptive-practice') {
      return (
        <StudentRoadmapWorkspace
          viewMode="study"
          initialNodeId={selectedPlarNodeId}
          initialQuickStudySkill={selectedQuickStudySkill}
          onBackToRoadmap={() => {
            setSelectedQuickStudySkill(null);
            setActiveTab('roadmap');
          }}
          onNavigateDiagnostic={() => setActiveTab('diagnostic')}
          onNavigateDashboard={() => setActiveTab('dashboard')}
          onNavigateTuition={() => setActiveTab('tuition')}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (activeTab === 'foundation-knowledge') {
      return (
        <StudentFoundationKnowledgeView
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (role === 'student' && activeTab === 'worksheets') {
      return (
        <StudentWorksheetsSection
          key={currentUser?.userId || currentUser?.id || currentUser?.studentId}
          studentId={currentUser?.userId || currentUser?.id || currentUser?.studentId}
          standalone
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (activeTab === 'mistake-notebook') {
      return (
        <MistakeNotebookSM2View
          currentUser={currentUser}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (activeTab === 'quiz-practice') {
      return (
        <AdaptiveQuizModal
          isOpen={true}
          isEmbedded={true}
          onClose={() => setActiveTab('dashboard')}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (activeTab === 'mock-exam') {
      return (
        <StudentMockExamPage
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
          onNavigateHistory={() => setActiveTab('history')}
        />
      );
    }

    if (activeTab === 'diagnostic') {
      return (
        <DiagnosticAssessmentPage
          key={currentUser?.userId || currentUser?.id || 'guest'}
          currentUser={currentUser}
          isEmbedded={true}
          onNavigateDashboard={() => setActiveTab('dashboard')}
          onNavigateHistory={() => setActiveTab('history')}
          onNavigateRoadmap={openRoadmap}
          onNavigateTuition={() => setActiveTab('tuition')}
          onCompleteDiagnostic={(res) => {
            setLatestDiagnosticResult(res);
            const uid = currentUser?.userId || currentUser?.id || currentUser?.studentId;
            if (uid) {
              practiceService.getStudentDashboard(uid, { forceRefresh: true })
                .then((freshDashboard) => {
                  setStudentDashboard(reconcileStudentDashboardScore(freshDashboard, [], res));
                })
                .catch(() => {});
            }
            activation.refresh();
            setShowActivationGuide(true);
          }}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (activeTab === 'history' && role === 'student') {
      return (
        <StudentHistoryPage
          key={currentUser?.userId || currentUser?.id || 'guest'}
          currentUser={currentUser}
          onOpenDiagnostic={() => setActiveTab('diagnostic')}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }
    if (activeTab === 'history' && role === 'director') {
      return (
        <TeacherSubmissionHistoryView
          key={`${currentUser?.userId || currentUser?.id}:${role}:${activeTab}`}
          currentUser={currentUser}
          role="director"
          onNavigate={setActiveTab}
        />
      );
    }
    if (activeTab === 'history') {
      return (
        <SubmissionHistoryView
          key={`history_${role}_${activeChildId || 'default'}`}
          isParent={role === 'parent'}
          studentId={role === 'parent' ? activeChildId : (currentUser?.id || currentUser?.userId)}
          studentName={role === 'parent' ? activeChild?.studentName : (currentUser?.fullName || null)}
          childrenList={role === 'parent' ? parentChildren : []}
          onSelectChildId={role === 'parent' ? setParentActiveChildId : undefined}
          onStartNewDiagnostic={() => setActiveTab('diagnostic')}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    // Guard: Giảng viên chỉ có quyền tra cứu SGK chuẩn và Kho đề đã xuất bản; ẩn & chặn các trang Ingest & Studio
    if (role === 'teacher' && (activeTab === 'textbook-ingest' || activeTab === 'textbook-studio')) {
      return (
        <TextbookStandardView
          role={role}
          onNavigateTab={setActiveTab}
          onBack={() => setActiveTab('roadmap')}
          isSidebarCollapsed={isSidebarCollapsed}
        />
      );
    }
    if (role === 'teacher' && (activeTab === 'exam-ingest' || activeTab === 'exam-studio')) {
      return <ExamBankView role={role} onNavigateTab={setActiveTab} />;
    }

    if (activeTab === 'textbook-standard') {
      return (
        <TextbookStandardView
          role={role}
          onNavigateTab={setActiveTab}
          onBack={() => setActiveTab('roadmap')}
          isSidebarCollapsed={isSidebarCollapsed}
        />
      );
    }
    if (activeTab === 'textbook-ingest') {
      return <TextbookIngestView role={role} onNavigateTab={setActiveTab} onBack={() => setActiveTab('roadmap')} />;
    }
    if (activeTab === 'textbook-studio') {
      return <TextbookStudioView role={role} onNavigateTab={setActiveTab} onBack={() => setActiveTab('textbook-standard')} />;
    }
    if (activeTab === 'exam-bank') {
      return <ExamBankView role={role} onNavigateTab={setActiveTab} />;
    }
    if (activeTab === 'exam-ingest') {
      return <ExamIngestView role={role} onNavigateTab={setActiveTab} />;
    }
    if (activeTab === 'exam-studio') {
      return <ExamStudioView role={role} onNavigateTab={setActiveTab} />;
    }
    if (activeTab === 'roadmap' && role !== 'parent') {
      if (role === 'student' && activation.step !== 'ready') {
        return <div className="mx-auto max-w-xl student-paper rounded-2xl p-6 sm:p-8"><ActivationChecklist activation={activation} onAction={continueActivation} /></div>;
      }
      if (role === 'student') {
        return (
          <StudentRoadmapWorkspace
            viewMode="map"
            dagFocus={roadmapDagFocus}
            onOpenPlarNode={(nodeId) => {
              setSelectedQuickStudySkill(null);
              setSelectedPlarNodeId(nodeId);
              setActiveTab('adaptive-practice');
            }}
            onOpenQuickStudySkill={(skill) => {
              setSelectedQuickStudySkill(skill);
              setActiveTab('adaptive-practice');
            }}
            onNavigateDiagnostic={() => setActiveTab('diagnostic')}
            onNavigateDashboard={() => setActiveTab('dashboard')}
            onNavigateTuition={() => setActiveTab('tuition')}
            onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
          />
        );
      }
      if (role === 'director' || isDirector) {
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                  Quản lý Khung Chương trình V-ACT 2026
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chuyển đổi giữa cấu trúc Sách giáo khoa 4 tầng và Sơ đồ DAG kỹ năng theo quan hệ tiên quyết thực tế.
                </p>
              </div>
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/90">
                <button
                  type="button"
                  onClick={() => setDirectorCurriculumMode('textbook')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    directorCurriculumMode === 'textbook'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Theo Sách giáo khoa
                </button>
                <button
                  type="button"
                  onClick={() => setDirectorCurriculumMode('dag')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    directorCurriculumMode === 'dag'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sơ đồ DAG Kỹ năng
                </button>
              </div>
            </div>

            {directorCurriculumMode === 'dag' ? (
              <DirectorCurriculumDagView
                onSwitchToTextbook={() => setDirectorCurriculumMode('textbook')}
              />
            ) : (
              <CurriculumExplorerView
                role={role}
                embeddedInDirectorWorkspace
                currentUser={currentUser}
                latestDiagnosticResult={latestDiagnosticResult}
                onNavigateTuition={() => setActiveTab('tuition')}
                onNavigateDiagnostic={() => setActiveTab('diagnostic')}
                onStartTopicQuiz={handleOpenAdaptiveQuiz}
                onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
              />
            )}
          </div>
        );
      }
      return (
        <CurriculumExplorerView
          role={role === 'parent' ? 'student' : role}
          tuitionPaid={role === 'student' ? activation.paid : undefined}
          currentUser={currentUser}
          latestDiagnosticResult={latestDiagnosticResult}
          onNavigateTuition={() => setActiveTab('tuition')}
          onNavigateDiagnostic={() => setActiveTab('diagnostic')}
          onStartTopicQuiz={handleOpenAdaptiveQuiz}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
        />
      );
    }

    if (activeTab === 'schedule') {
      return (
        <StudentScheduleView
          studentId={currentUser?.userId || currentUser?.id || currentUser?.studentId}
          onOpenPracticeModal={handleOpenAdaptiveQuiz}
          onOpenAiTutor={openAiTutor}
          onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
          onNavigateRoadmap={openRoadmap}
        />
      );
    }

    if (activeTab === 'tuition') {
      return (
        <TuitionPaymentView
          key={role === 'parent' ? `parent-tuition-${activeChildId}` : 'student-tuition'}
          currentUser={currentUser}
          isParent={role === 'parent'}
          activeChild={activeChild}
          childrenList={parentChildren}
          onSelectChildId={setParentActiveChildId}
          onBeforePayment={() => {
            if (role === 'student' && !['payment', 'ready'].includes(activation.step)) {
              setShowActivationGuide(true);
              return false;
            }
            return true;
          }}
          onBackToDashboard={() => setActiveTab('dashboard')}
          onNavigateRoadmap={role === 'parent' ? undefined : openRoadmap}
          onNavigateAdaptive={role === 'parent' ? undefined : () => setActiveTab('roadmap')}
          onNavigateSchedule={role === 'parent' ? undefined : () => setActiveTab('schedule')}
          onNavigateAiTutor={role === 'parent' ? undefined : openAiTutor}
        />
      );
    }

    const isDirectorUser =
      role === 'director' ||
      (Array.isArray(currentUser?.roles) &&
        currentUser.roles.some((r) => String(r).toUpperCase().includes('DIRECTOR'))) ||
      String(currentUser?.email || '').toLowerCase().startsWith('director');

    if (activeTab === 'outcomes' || activeTab === 'training_reports') {
      if (isDirectorUser || role === 'admin') {
        return (
          <PostExamOutcomeReportPanel
            currentUser={currentUser}
            mode="director"
          />
        );
      }
      if (role === 'manager') {
        return (
          <PostExamOutcomeReportPanel
            currentUser={currentUser}
            mode="manager"
            campusId={currentUser?.campusId || null}
          />
        );
      }
      if (role === 'student') {
        return (
          <StudentExamOutcomeCard
            currentTargetScore={studentDashboard?.targetScore || currentUser?.targetScore || null}
          />
        );
      }
    }

    if (isDirectorUser && ['dashboard', 'analytics', 'teacher_heatmap', 'provision'].includes(activeTab)) {
      return (
        <CampusManagerDashboardView
          currentUser={currentUser}
          mode="director"
          onNavigateTab={setActiveTab}
        />
      );
    }

    if (
      role === 'manager' &&
      !isDirectorUser &&
      ['dashboard', 'classes_schedule', 'clustering', 'escalations', 'analytics'].includes(activeTab)
    ) {
      return (
        <AcademicManagerDashboardView
          currentUser={currentUser}
          activeSection={activeTab === 'analytics' ? 'dashboard' : activeTab}
          onNavigateSection={setActiveTab}
        />
      );
    }

    if (activeTab === 'analytics' && role !== 'parent') {
      return (
        <LearningAnalyticsView
          currentUser={currentUser}
          onStartDiagnostic={() => setActiveTab('diagnostic')}
          onStartAdaptiveQuiz={handleOpenAdaptiveQuiz}
          onOpenZPD={handleOpenAdaptiveQuiz}
          onOpenRoadmap={() => setActiveTab('roadmap')}
          onOpenPrescriptionInDag={(focusPayload) => {
            setRoadmapDagFocus({ ...focusPayload, ts: Date.now() });
            setActiveTab('roadmap');
          }}
          onOpenPlarNode={(nodeId) => {
            setSelectedPlarNodeId(nodeId);
            setActiveTab('adaptive-practice');
          }}
          onOpenHistory={() => setActiveTab('history')}
          onOpenAiTutor={() => {
            setAiTutorInitialContext(null);
            setActiveModal('ai');
          }}
        />
      );
    }

    if (activeTab === 'provision') {
      return (
        <AccountProvisioningView
          onBackToDashboard={() => setActiveTab('dashboard')}
        />
      );
    }

    if (activeTab === 'roadmap_approval') {
      return (
        <RoadmapApprovalStudioView
          mode={isDirectorUser ? 'director' : 'manager'}
          campusId={isDirectorUser ? null : (currentUser?.campusId || null)}
        />
      );
    }

    if (activeTab === 'ai_moderation') {
      return (
        <AiTutorModerationView
          currentUser={currentUser}
          role={role}
          onBackToDashboard={() => setActiveTab('dashboard')}
        />
      );
    }

    if (activeTab === 'teacher_heatmap') {
      return (
        <TeacherDashboardView
          onOpenAdaptiveQuiz={handleOpenAdaptiveQuiz}
        />
      );
    }

    // Default 'dashboard' tab per role -> Each role has its own dedicated flagship home page
    switch (role) {
      case 'parent':
        return (
          <ParentDashboardView
            key={`parent-dashboard-${activeChildId}`}
            currentUser={currentUser}
            activeChild={activeChild}
            activeChildId={activeChildId}
            childrenList={parentChildren}
            onSelectChildId={setParentActiveChildId}
            onPortalLoaded={setParentPortalData}
            onNavigateTuition={() => setActiveTab('tuition')}
            onNavigateWarnings={() => setActiveTab('warnings')}
            onNavigateResults={() => setActiveTab('results')}
          />
        );

      case 'teacher':
        return (
          <TeacherDashboardView
            onOpenAdaptiveQuiz={handleOpenAdaptiveQuiz}
          />
        );

      case 'director':
        return (
          <CampusManagerDashboardView
            currentUser={currentUser}
            mode="director"
            onNavigateTab={setActiveTab}
          />
        );

      case 'manager':
        return (
          <AcademicManagerDashboardView
            currentUser={currentUser}
            activeSection="dashboard"
            onNavigateSection={setActiveTab}
          />
        );

      case 'admin':
        return (
          <CampusManagerDashboardView
            currentUser={currentUser}
            onOpenProvisioning={() => setActiveTab('provision')}
          />
        );

      case 'student':
      default:
        return (
          <div className="space-y-5 max-w-[1380px] mx-auto">
            <HeroBanner
              currentUser={currentUser}
              studentDashboard={studentDashboard}
              academicTerms={academicTerms}
              activation={activation}
              onOpenAdaptiveQuiz={openRoadmap}
              onOpenDiagnostic={() => setActiveTab('diagnostic')}
              latestDiagnosticResult={latestDiagnosticResult}
            />
            <MetricsGrid
              studentDashboard={studentDashboard}
              currentUser={currentUser}
              onOpenRadar={() => setActiveModal('radar')}
              onOpenDAG={openRoadmap}
              onOpenZPD={handleOpenAdaptiveQuiz}
              onOpenAnalytics={() => setActiveTab('analytics')}
            />
            {activation.paid && (
              <StudentWorksheetsSection
                studentId={currentUser?.userId || currentUser?.id || currentUser?.studentId}
                onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
              />
            )}
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
              <DiagnosticOnboardingCard
                activation={activation}
                studentDashboard={studentDashboard}
                key={currentUser?.userId || currentUser?.id || currentUser?.studentId}
                currentUser={currentUser}
                onOpenDiagnostic={() => setActiveTab('diagnostic')}
                onOpenRoadmap={openRoadmap}
              />
              <StudentParentLinkCard currentUser={currentUser} />
            </div>
          </div>
        );
    }
  };

  const portalMetrics = {
    currentUser,
    activation,
    studentDashboard,
    academicTerms,
    parentPortalData,
    parentActiveChildId,
    setParentActiveChildId,
    activeChild,
    teacherHeatmapData,
    managerPortalData,
    campusesCount,
    teachersCount,
    totalUsersCount
  };

  const diagnosticGateState = getDiagnosticGateState({
    role,
    appView,
    activeTab,
    activationStep: activation.step,
    activationRoadmapActive: activation.roadmapActive,
    latestDiagnosticResult,
    studentDashboard
  });

  if (diagnosticGateState !== 'allow') {
    return (
      <DiagnosticRequiredGateScreen
        checking={diagnosticGateState === 'checking'}
        studentName={currentUser?.fullName}
        studentEmail={currentUser?.email}
        onStartDiagnostic={() => {
          setShowActivationGuide(false);
          setActiveModal(null);
          setActiveTab('diagnostic');
        }}
        onLogout={handleLogout}
      />
    );
  }

  const isStudentPortal = role === 'student';

  return (
      <div
        data-portal={isStudentPortal ? 'student' : role}
        className={`h-screen w-full ${isStudentPortal ? 'bg-student-desk text-[#3A352F]' : 'bg-[#FDFBF7] text-slate-900'} flex flex-col font-sans selection:bg-[#F8EDA8] selection:text-[#3A352F] relative overflow-hidden`}
      >
        {!isStudentPortal && (
          <>
            {/* Ambient Home-Style Background Glows */}
            <div className="fixed -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-blue-500/8 blur-[130px] pointer-events-none z-0"></div>
            <div className="fixed top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-[#FACC15]/10 blur-[130px] pointer-events-none z-0"></div>
          </>
        )}

          <div className="flex flex-1 relative z-10 min-h-0 overflow-hidden">
            {/* Left Role-Dedicated Sidebar */}
            <Sidebar
              role={role}
              activeTab={activeTab}
              setActiveTab={(tab) => tab === 'roadmap' ? openRoadmap() : setActiveTab(tab)}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
              onOpenLiveClass={() => setActiveTab('live')}
              onOpenAdaptiveQuiz={handleOpenAdaptiveQuiz}
              onOpenMockExam={handleOpenMockExam}
              onOpenAiTutor={openAiTutor}
              latestDiagnosticResult={latestDiagnosticResult}
              portalMetrics={portalMetrics}
            />

            {mobileNavigation && <MobileSidebar role={role} activeTab={activeTab}
              onClose={closeNavigation} setActiveTab={(tab) => tab === 'roadmap' ? openRoadmap() : setActiveTab(tab)}
              onOpenAdaptiveQuiz={handleOpenAdaptiveQuiz} onOpenMockExam={handleOpenMockExam}
              onOpenAiTutor={openAiTutor}
              latestDiagnosticResult={latestDiagnosticResult} portalMetrics={portalMetrics} />}

            {/* Main Role Portal Content Column */}
              <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto [scrollbar-gutter:stable]">
                {/* Top Role-Aware Navbar */}
                <Navbar
                  role={role}
                  activeTab={activeTab}
                  pageTitle={pageTitle}
                  isSidebarCollapsed={isSidebarCollapsed}
                  onToggleSidebar={() => setIsSidebarCollapsed(prev => !prev)}
                  onSelectChildId={setParentActiveChildId}
                  onOpenNavigation={() => setMobileNavigation(true)}
                  currentUser={currentUser}
                  portalMetrics={portalMetrics}
                  onLogout={handleLogout}
                  onOpenLandingPage={() => setAppView('landing')}
                  onOpenSettings={() => setActiveTab('settings')}
                />

                {/* Main Workspace Container */}
                <main className="min-w-0 flex-1 p-4 sm:p-6 w-full max-w-full">
                  {renderRolePortalContent()}
                </main>
              </div>
            </div>

            {/* Interactive Modals */}
            <StudentActivationGuide open={showActivationGuide && role === 'student'} onClose={() => setShowActivationGuide(false)} activation={activation} onAction={continueActivation} />
            <AdaptiveQuizModal
              isOpen={activeModal === 'adaptive' && canStudentOpenPaidModal({ role, activationStep: activation.step })}
              onClose={() => setActiveModal(null)}
              onOpenAiTutorWithContext={handleOpenAiTutorWithQuestion}
            />

            <RadarChartModal
              isOpen={activeModal === 'radar'}
              onClose={() => setActiveModal(null)}
              studentDashboard={studentDashboard}
              onOpenFullAnalytics={() => setActiveTab('analytics')}
            />

            <AISocraticTutorModal
              isOpen={activeModal === 'ai' && canStudentOpenPaidModal({ role, activationStep: activation.step })}
              onClose={() => setActiveModal(null)}
              initialContext={aiTutorInitialContext}
            />

            {role === 'student' && (
              <StudentBookmarkDrawer
                showStudyTools={['roadmap', 'adaptive-practice', 'foundation-knowledge', 'mistake-notebook', 'quiz-practice'].includes(activeTab) && canStudentOpenPaidModal({ role, activationStep: activation.step })}
                onOpenAiTutor={openAiTutor}
                onDropQuestionToAi={handleOpenAiTutorWithQuestion}
              />
            )}

            {/* Floating Background 120Q Mock Exam Grading Status Pill */}
            {role === 'student' && backgroundMockJobs.filter((j) => !activationUserId || j.studentId === activationUserId).length > 0 && (
              <div className="fixed bottom-5 right-5 z-[120] flex flex-col gap-2 max-w-sm">
                {backgroundMockJobs
                  .filter((j) => !activationUserId || j.studentId === activationUserId)
                  .slice(0, 2)
                  .map((job) => (
                    <div
                      key={job.submissionId}
                      className={`rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm flex items-center justify-between gap-3 text-xs ${
                        job.status === 'COMPLETED'
                          ? 'bg-emerald-50/95 border-emerald-300 text-emerald-950'
                          : job.status === 'FAILED'
                          ? 'bg-rose-50/95 border-rose-300 text-rose-900'
                          : 'bg-white/95 border-blue-200 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        {job.status === 'SUBMITTING' && (
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-blue-600 border-t-transparent animate-spin shrink-0" />
                        )}
                        {job.status === 'COMPLETED' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {job.status === 'FAILED' && (
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold truncate">
                            {job.status === 'SUBMITTING'
                              ? `Đang chấm bài thi thử (${job.totalQuestions} câu)...`
                              : job.status === 'COMPLETED'
                              ? `Có kết quả: ${job.result?.totalScore ?? 0} điểm`
                              : 'Chưa hoàn tất chấm bài'}
                          </div>
                          <div className="text-[11px] opacity-80 truncate">{job.examTitle}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {job.status === 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() => {
                              dismissBackgroundMockSubmit(job.submissionId);
                              setActiveTab('history');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                          >
                            Xem kết quả
                          </button>
                        )}
                        {job.status !== 'SUBMITTING' && (
                          <button
                            type="button"
                            onClick={() => dismissBackgroundMockSubmit(job.submissionId)}
                            className="px-1.5 py-1 rounded-lg hover:bg-black/5 font-bold cursor-pointer"
                            aria-label="Đóng thông báo"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
          );
}
