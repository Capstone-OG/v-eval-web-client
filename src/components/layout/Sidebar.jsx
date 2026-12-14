import BrandLogo from '../common/BrandLogo';
import { isStudentTabLocked } from '../../utils/studentActivation';
import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  FileSpreadsheet,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  ChevronDown,
  CreditCard,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  History,
  LayoutGrid,
  Lock,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Zap
} from 'lucide-react';

export default function Sidebar({
  role = 'student',
  activeTab,
  setActiveTab,
  isCollapsed = false,
  onToggleCollapse,
  onOpenAdaptiveQuiz,
  onOpenMockExam,
  onOpenAiTutor,
  latestDiagnosticResult: _latestDiagnosticResult,
  mobile = false,
  onNavigate,
  portalMetrics = {}
}) {
  // Role-specific menu configurations so each role has its own dedicated pages
  const getRoleNavigation = () => {
    switch (role) {
      case 'parent':
        return [
          {
            sectionTitle: 'Không Gian Phụ Huynh',
            items: [
              {
                id: 'dashboard',
                label: 'Tổng quan',
                sublabel: 'Điểm dự kiến & Sẵn sàng thi',
                icon: HeartHandshake,
                active: activeTab === 'dashboard',
                onClick: () => setActiveTab('dashboard')
              },
              {
                id: 'results',
                label: 'Tiến độ & Kết quả của con',
                sublabel: 'Năng lực 4 môn & Lộ trình',
                icon: BarChart3,
                active: activeTab === 'results',
                onClick: () => setActiveTab('results')
              },
              {
                id: 'warnings',
                label: 'Cảnh báo & Trao đổi Giáo viên',
                sublabel: 'Cảnh báo sớm & Họp 3 bên',
                icon: AlertTriangle,
                active: activeTab === 'warnings',
                onClick: () => setActiveTab('warnings')
              }
            ]
          },
          {
            sectionTitle: 'Dịch Vụ & Học Phí',
            items: [
              {
                id: 'tuition',
                label: 'Học phí & Lịch sử giao dịch',
                sublabel: 'VietQR PayOS & Hóa đơn',
                icon: CreditCard,
                active: activeTab === 'tuition',
                onClick: () => setActiveTab('tuition')
              }
            ]
          }
        ];

      case 'teacher':
        return [
          {
            sectionTitle: 'Quản Lý Lớp Học',
            items: [
              {
                id: 'dashboard',
                label: 'Lớp học & Tiến độ',
                sublabel: 'Tiến độ, cảnh báo & thi thử',
                icon: LayoutGrid,
                active: activeTab === 'dashboard' || activeTab === 'teacher_heatmap' || activeTab === 'proctoring' || activeTab === 'analytics',
                onClick: () => setActiveTab('dashboard')
              },
              {
                id: 'roadmap_approval',
                label: 'Duyệt lộ trình học sinh',
                sublabel: 'Rà soát bản nháp & trình Quản lý cơ sở',
                icon: ClipboardCheck,
                active: activeTab === 'roadmap_approval',
                onClick: () => setActiveTab('roadmap_approval'),
                badge: 'Duyệt'
              },
              {
                id: 'schedule',
                label: 'Thời khóa biểu & Điểm danh',
                sublabel: 'Lịch dạy, phòng học & điểm danh',
                icon: Calendar,
                active: activeTab === 'schedule',
                onClick: () => setActiveTab('schedule')
              },
              {
                id: 'history',
                label: 'Lịch sử làm bài',
                sublabel: 'Tra cứu bài kiểm tra học viên',
                icon: History,
                active: activeTab === 'history',
                onClick: () => setActiveTab('history')
              }
            ]
          },
          {
            sectionTitle: 'Học Liệu & Đề Thi',
            items: [
              {
                id: 'roadmap',
                label: 'Khung chương trình',
                sublabel: 'Tra cứu cây kiến thức & Bloom',
                icon: Network,
                active: activeTab === 'roadmap',
                onClick: () => setActiveTab('roadmap'),
                badge: 'Tra cứu'
              },
              {
                id: 'textbook-standard',
                label: 'Sách giáo khoa (SGK)',
                sublabel: 'Tra cứu SGK chuẩn GDPT 2018',
                icon: BookOpen,
                iconColor: 'from-emerald-500 to-teal-700',
                active: activeTab === 'textbook-standard',
                onClick: () => setActiveTab('textbook-standard'),
                badge: 'Chuẩn'
              },
              {
                id: 'exam-bank',
                label: 'Kho đề thi đã xuất bản',
                sublabel: 'Tra cứu & xem đề khảo thí',
                icon: FileSpreadsheet,
                iconColor: 'from-indigo-500 to-blue-700',
                active: activeTab === 'exam-bank',
                onClick: () => setActiveTab('exam-bank'),
                badge: 'Kho Đề'
              }
            ]
          },
          {
            sectionTitle: 'Kiểm Duyệt & AI',
            items: [
              {
                id: 'ai_moderation',
                label: 'Kiểm duyệt gia sư AI',
                sublabel: 'Đề xuất sửa & Bẫy tư duy lớp mình',
                icon: Bot,
                active: activeTab === 'ai_moderation',
                onClick: () => setActiveTab('ai_moderation'),
                badge: 'Đề xuất'
              }
            ]
          }
        ];

      case 'director':
      case 'manager': {
        const currentRoles = Array.isArray(portalMetrics?.currentUser?.roles)
          ? portalMetrics.currentUser.roles.map((r) => String(r).toUpperCase())
          : [];
        const isDirectorRole =
          role === 'director' ||
          currentRoles.some((r) => r.includes('DIRECTOR')) ||
          String(portalMetrics?.currentUser?.email || '').toLowerCase().startsWith('director');

        if (isDirectorRole) {
          return [
            {
              sectionTitle: 'Quản Trị Học Thuật Liên Cơ Sở',
              items: [
                {
                  id: 'dashboard',
                  label: 'Tổng quan Các Cơ sở',
                  sublabel: 'Giám sát chất lượng liên cơ sở',
                  icon: Building2,
                  active: activeTab === 'dashboard',
                  onClick: () => setActiveTab('dashboard')
                },
                {
                  id: 'outcomes',
                  label: 'Đánh giá Hiệu quả Đào tạo',
                  sublabel: 'Thống kê thi thật & Đối sánh cơ sở',
                  icon: TrendingUp,
                  active: activeTab === 'outcomes' || activeTab === 'training_reports',
                  onClick: () => setActiveTab('outcomes')
                },
                {
                  id: 'history',
                  label: 'Lịch sử làm bài HS',
                  sublabel: 'Tra cứu bài làm & thời gian từng câu',
                  icon: History,
                  active: activeTab === 'history',
                  onClick: () => setActiveTab('history')
                },
                {
                  id: 'roadmap_approval',
                  label: 'Phê duyệt Lộ trình HS',
                  sublabel: 'Duyệt cuối & kích hoạt ACTIVE',
                  icon: ClipboardCheck,
                  active: activeTab === 'roadmap_approval',
                  onClick: () => setActiveTab('roadmap_approval'),
                  badge: 'Duyệt'
                },
                {
                  id: 'ai_moderation',
                  label: 'Kiểm duyệt Gia sư AI',
                  sublabel: 'Báo cáo sai lệch & Bẫy tư duy',
                  icon: Bot,
                  active: activeTab === 'ai_moderation',
                  onClick: () => setActiveTab('ai_moderation')
                },
                {
                  id: 'roadmap',
                  label: 'Quản lý Khung Chương trình',
                  sublabel: 'Đồ thị DAG 4 tầng & Học liệu',
                  icon: Network,
                  active: activeTab === 'roadmap',
                  onClick: () => setActiveTab('roadmap')
                },
                {
                  id: 'textbook-group',
                  label: 'Sách giáo khoa (SGK)',
                  sublabel: 'Chuẩn, Nạp & Studio',
                  icon: BookOpen,
                  iconColor: 'from-emerald-500 to-teal-700',
                  children: [
                    {
                      id: 'textbook-standard',
                      label: '1. Sách Giáo Khoa Chuẩn',
                      badge: 'Khung',
                      active: activeTab === 'textbook-standard',
                      onClick: () => setActiveTab('textbook-standard')
                    },
                    {
                      id: 'textbook-ingest',
                      label: '2. Nạp Tài Liệu SGK',
                      badge: '3 Phần',
                      active: activeTab === 'textbook-ingest',
                      onClick: () => setActiveTab('textbook-ingest')
                    },
                    {
                      id: 'textbook-studio',
                      label: '3. Studio Biên Soạn SGK',
                      badge: 'Studio',
                      active: activeTab === 'textbook-studio',
                      onClick: () => setActiveTab('textbook-studio')
                    }
                  ]
                },
                {
                  id: 'exam-group',
                  label: 'Kho Đề Thi',
                  sublabel: 'Kho đề, Phân tích & Studio',
                  icon: FileSpreadsheet,
                  iconColor: 'from-indigo-500 to-blue-700',
                  children: [
                    {
                      id: 'exam-bank',
                      label: '1. Kho Đề',
                      badge: 'Kho Đề',
                      active: activeTab === 'exam-bank',
                      onClick: () => setActiveTab('exam-bank')
                    },
                    {
                      id: 'exam-ingest',
                      label: '2. Phân Tích Đề',
                      active: activeTab === 'exam-ingest',
                      onClick: () => setActiveTab('exam-ingest')
                    },
                    {
                      id: 'exam-studio',
                      label: '3. Studio Biên Soạn',
                      badge: 'Studio',
                      active: activeTab === 'exam-studio',
                      onClick: () => setActiveTab('exam-studio')
                    }
                  ]
                }
              ]
            }
          ];
        }

        return [
          {
            sectionTitle: 'Vận hành cơ sở',
            items: [
              {
                id: 'dashboard',
                label: 'Tổng quan cơ sở',
                tooltip: 'Bản đồ nhiệt 4 miền & đối sánh chất lượng lớp',
                icon: Building2,
                active: activeTab === 'dashboard' || activeTab === 'analytics',
                onClick: () => setActiveTab('dashboard')
              },
              {
                id: 'classes_schedule',
                label: 'Lớp học & Lịch giảng',
                tooltip: 'Đợt học, khóa học, lớp học & phân công giảng viên',
                icon: Calendar,
                active: activeTab === 'classes_schedule',
                onClick: () => setActiveTab('classes_schedule')
              },
              {
                id: 'clustering',
                label: 'Xếp lớp 4 Miền × 3 Cấp',
                tooltip: 'Xếp lớp đầu vào theo ngưỡng năng lực 4 Miền × 3 Cấp bậc',
                icon: Sparkles,
                active: activeTab === 'clustering',
                onClick: () => setActiveTab('clustering')
              }
            ]
          },
          {
            sectionTitle: 'Chất lượng & Phê duyệt',
            items: [
              {
                id: 'roadmap_approval',
                label: 'Duyệt lộ trình học',
                tooltip: 'Rà soát và phê duyệt lộ trình học viên cơ sở',
                icon: ClipboardCheck,
                active: activeTab === 'roadmap_approval',
                onClick: () => setActiveTab('roadmap_approval')
              },
              {
                id: 'escalations',
                label: 'Cảnh báo & Họp 3 bên',
                tooltip: 'Can thiệp học viên nguy cơ cao Cấp 3 & lưu biên bản',
                icon: Activity,
                active: activeTab === 'escalations',
                onClick: () => setActiveTab('escalations')
              },
              {
                id: 'ai_moderation',
                label: 'Kiểm duyệt Gia sư AI',
                tooltip: 'Thẩm định đề xuất sửa lời giải & bẫy tư duy từ Giảng viên',
                icon: Bot,
                active: activeTab === 'ai_moderation',
                onClick: () => setActiveTab('ai_moderation')
              },
              {
                id: 'outcomes',
                label: 'Hiệu quả đào tạo',
                tooltip: 'Điểm thi ĐGNL thật & mức tiến bộ của khóa',
                icon: TrendingUp,
                active: activeTab === 'outcomes' || activeTab === 'training_reports',
                onClick: () => setActiveTab('outcomes')
              }
            ]
          }
        ];
      }

      case 'admin':
        return [{ sectionTitle: 'Quản trị hệ thống', items: [
          ['dashboard', 'Tổng quan hệ thống', 'Dữ liệu tài khoản & cơ sở', BarChart3, 'from-blue-600 to-indigo-600'],
          ['provision', 'Quản lý tài khoản', 'Cấp tài khoản, bật / tắt truy cập', Users, 'from-emerald-500 to-teal-600'],
          ['campuses', 'Cơ sở đào tạo', 'Danh mục & thông tin liên hệ', Building2, 'from-amber-500 to-orange-600'],
          ['operations', 'Giám sát & Sao lưu', 'Dịch vụ, độ trễ & sao lưu', Activity, 'from-rose-500 to-red-600']
        ].map(([id, label, sublabel, icon, iconColor]) => ({ id, label, sublabel, icon, iconColor, active: activeTab === id, onClick: () => setActiveTab(id) })) }];

      case 'student':
      default:
        return [
          {
            sectionTitle: 'Không Gian Học Viên',
            items: [
              {
                id: 'dashboard',
                label: 'Tổng quan Học tập',
                sublabel: 'Tiến độ cá nhân & Lộ trình hôm nay',
                icon: LayoutGrid,
                iconColor: 'from-slate-700 to-slate-900',
                activeGlow: 'shadow-slate-500/30',
                active: activeTab === 'dashboard',
                onClick: () => setActiveTab('dashboard')
              },
              {
                id: 'diagnostic',
                label: 'Khảo thí & Chẩn đoán',
                sublabel: 'Đề chuẩn hóa năng lực & IRT 2PL',
                icon: ClipboardCheck,
                iconColor: 'from-orange-400 to-rose-500',
                activeGlow: 'shadow-rose-500/30',
                active: activeTab === 'diagnostic',
                onClick: () => setActiveTab('diagnostic'),
                badge: 'Khảo thí'
              },
              {
                id: 'history',
                label: 'Lịch sử làm bài',
                sublabel: 'Đáp án chi tiết & Kết quả thi',
                icon: History,
                iconColor: 'from-amber-400 to-orange-500',
                activeGlow: 'shadow-amber-500/30',
                active: activeTab === 'history',
                onClick: () => setActiveTab('history')
              },
              {
                id: 'roadmap',
                label: 'Dàn kiến thức & Lộ trình',
                sublabel: 'Cây tri thức DAG & Học liệu',
                icon: Network,
                iconColor: 'from-blue-500 to-indigo-600',
                activeGlow: 'shadow-blue-500/30',
                active: activeTab === 'roadmap',
                onClick: () => setActiveTab('roadmap')
              },
              {
                id: 'roadmap_approval',
                label: 'Duyệt lộ trình học sinh',
                sublabel: 'Rà soát bản nháp & trình Quản lý cơ sở',
                icon: ClipboardCheck,
                active: activeTab === 'roadmap_approval',
                onClick: () => setActiveTab('roadmap_approval'),
                badge: 'Duyệt'
              },
              {
                id: 'schedule',
                label: 'Thời khóa biểu & Điểm danh',
                sublabel: 'Lịch học theo kỳ, khóa & chuyên cần',
                icon: Calendar,
                iconColor: 'from-blue-600 via-indigo-600 to-cyan-500',
                activeGlow: 'shadow-blue-500/30',
                active: activeTab === 'schedule',
                onClick: () => setActiveTab('schedule')
              },
              {
                id: 'analytics',
                label: 'Báo cáo & Dự báo Điểm',
                sublabel: 'Phân tích BKT & Điểm mục tiêu',
                icon: BarChart3,
                iconColor: 'from-emerald-400 to-teal-600',
                activeGlow: 'shadow-emerald-500/30',
                active: activeTab === 'analytics',
                onClick: () => setActiveTab('analytics')
              }
            ]
          },
          {
            sectionTitle: 'Luyện Tập & Gia Sư AI',
            items: [
              {
                id: 'adaptive',
                label: 'Luyện tập Thích ứng ZPD',
                sublabel: 'Sinh câu hỏi sát vùng năng lực',
                icon: Zap,
                iconColor: 'from-yellow-400 to-amber-500',
                activeGlow: 'shadow-yellow-500/30',
                active: activeTab === 'adaptive-practice',
                onClick: onOpenAdaptiveQuiz
              },
              {
                id: 'mock',
                label: 'Phòng Thi thử V-ACT',
                sublabel: 'Luyện làm bài có bấm giờ',
                icon: FileCheck2,
                iconColor: 'from-cyan-400 to-blue-500',
                activeGlow: 'shadow-cyan-500/30',
                active: activeTab === 'mock' || activeTab === 'mock-exam',
                onClick: onOpenMockExam
              }
            ]
          },
          {
            sectionTitle: 'Dịch Vụ Học Viên',
            items: [
              {
                id: 'tuition',
                label: 'Học phí theo đợt',
                sublabel: 'Đóng học phí Đợt 1 & Đợt 2 qua PayOS',
                icon: CreditCard,
                iconColor: 'from-indigo-400 to-blue-600',
                activeGlow: 'shadow-indigo-500/30',
                active: activeTab === 'tuition',
                onClick: () => setActiveTab('tuition')
              }
            ]
          }
        ];
    }
  };

  const prevTabRef = React.useRef(activeTab);
  const [expandedGroups, setExpandedGroups] = useState({
    exams: activeTab === 'diagnostic' || activeTab === 'mock-exam' || activeTab === 'quiz-practice',
    'roadmap-group': true,
    'textbook-group': activeTab === 'textbook-standard' || activeTab === 'textbook-ingest' || activeTab === 'textbook-studio',
    'exam-group': activeTab === 'exam-bank' || activeTab === 'exam-ingest' || activeTab === 'exam-studio'
  });

  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      if (activeTab === 'diagnostic' || activeTab === 'mock-exam' || activeTab === 'quiz-practice') {
        setExpandedGroups(prev => ({ ...prev, exams: true }));
      }
      if (activeTab === 'roadmap' || activeTab === 'adaptive-practice' || activeTab === 'foundation-knowledge' || activeTab === 'mistake-notebook' || activeTab === 'worksheets') {
        setExpandedGroups(prev => ({ ...prev, 'roadmap-group': true }));
      }
      if (activeTab === 'textbook-standard' || activeTab === 'textbook-ingest' || activeTab === 'textbook-studio') {
        setExpandedGroups(prev => ({ ...prev, 'textbook-group': true }));
      }
      if (activeTab === 'exam-bank' || activeTab === 'exam-ingest' || activeTab === 'exam-studio') {
        setExpandedGroups(prev => ({ ...prev, 'exam-group': true }));
      }
    }
  }, [activeTab]);

  const toggleGroup = (groupId) => {
    setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  let navSections = getRoleNavigation();
  const studentActivationStep = portalMetrics?.activation?.step;
  if (role === 'student') {
    const withLock = (tabId) => isStudentTabLocked({ role, tabId, activationStep: studentActivationStep });
    // Phân tách chuẩn Core Flow 2 (Lộ trình cá nhân hóa) & Core Flow 3 (Luyện tập P-L-A-R + Sổ tay lỗi sai SM-2)
    const entries = Object.fromEntries(navSections.flatMap((section) => section.items).map((item) => [item.id, item]));
    navSections = [
      { sectionTitle: 'Bàn học', items: [{ ...entries.dashboard, label: 'Tổng quan', sublabel: undefined }] },
      { sectionTitle: 'Học tập', items: [
        {
          id: 'roadmap-group',
          label: 'Lộ trình & Ôn tập',
          icon: Network,
          children: [
            {
              id: 'roadmap',
              label: 'Lộ trình cá nhân',
              active: activeTab === 'roadmap',
              locked: withLock('roadmap'),
              onClick: () => setActiveTab('roadmap')
            },
            {
              id: 'adaptive-practice',
              label: 'Luyện tập theo chặng',
              active: activeTab === 'adaptive-practice',
              locked: withLock('adaptive-practice'),
              onClick: () => setActiveTab('adaptive-practice')
            },
            {
              id: 'worksheets',
              label: 'Phiếu bài tập',
              active: activeTab === 'worksheets',
              locked: withLock('worksheets'),
              onClick: () => setActiveTab('worksheets')
            },
            {
              id: 'foundation-knowledge',
              label: 'Kiến thức nền (SGK)',
              active: activeTab === 'foundation-knowledge',
              locked: withLock('foundation-knowledge'),
              onClick: () => setActiveTab('foundation-knowledge')
            },
            {
              id: 'mistake-notebook',
              label: 'Sổ tay lỗi sai',
              active: activeTab === 'mistake-notebook',
              locked: withLock('mistake-notebook'),
              onClick: () => setActiveTab('mistake-notebook')
            }
          ]
        },
        { ...entries.schedule, label: 'Thời khóa biểu', sublabel: undefined, locked: withLock('schedule') }
      ] },
      { sectionTitle: 'Thi & Điểm số', items: [
        {
          id: 'exams',
          label: 'Phòng thi & Luyện đề',
          icon: ClipboardCheck,
          children: [
            { ...entries.diagnostic, label: 'Đánh giá đầu vào' },
            { ...entries.mock, label: 'Thi thử V-ACT', locked: withLock('mock') },
            {
              id: 'quiz-practice',
              label: 'Luyện tập nhanh',
              active: activeTab === 'quiz-practice',
              locked: withLock('quiz-practice'),
              onClick: () => setActiveTab('quiz-practice')
            }
          ] },
        { ...entries.history, label: 'Bài đã làm', sublabel: undefined },
        { ...entries.analytics, label: 'Học bạ & Dự báo', sublabel: undefined, locked: withLock('analytics') },
        {
          id: 'outcomes',
          label: 'Điểm thi thật ĐGNL',
          icon: Award,
          active: activeTab === 'outcomes',
          locked: withLock('outcomes'),
          onClick: () => setActiveTab('outcomes')
        }
      ] },
      {
        sectionTitle: 'Học phí',
        items: [entries.tuition ? { ...entries.tuition, label: 'Học phí & Gói học', sublabel: undefined, locked: withLock('tuition') } : null].filter(Boolean)
      }
    ];
  }

  const isManagerSidebar = role === 'manager';
  const isStudentSidebar = role === 'student';

  return (
    <aside className={`${mobile ? 'flex w-full min-h-full p-5' : (isCollapsed ? 'hidden lg:flex w-20 p-3 h-full sticky top-0 overflow-y-auto' : (isManagerSidebar || isStudentSidebar ? 'hidden lg:flex w-[264px] px-4 py-5 h-full sticky top-0 overflow-y-auto' : 'hidden lg:flex w-72 p-5 h-full sticky top-0 overflow-y-auto'))} flex-col relative ${isStudentSidebar ? 'student-sidebar-notebook' : isManagerSidebar ? 'border-r border-zinc-200 bg-white' : 'border-r border-slate-200/80 bg-gradient-to-b from-slate-50/80 to-white'} select-none shrink-0 transition-all duration-200`}>
      <div className="space-y-6 shrink-0">
        {/* Brand Identity Header - Synchronized with Home Page (PublicHeader.jsx) */}
        <div className={`flex items-center px-1 ${!isCollapsed ? 'justify-between gap-2' : 'justify-center'}`}>
          {!isCollapsed ? (
            <>
              <BrandLogo className="w-36" />
              {!mobile && onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Thu gọn thanh bên"
                  title="Thu gọn thanh bên"
                  className="inline-flex items-center justify-center rounded-xl p-2 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
            </>
          ) : (
            <div className="w-full flex flex-col items-center gap-2">
              <div className="w-11 h-11 rounded-xl bg-white border border-slate-200/90 flex items-center justify-center p-1 shadow-xs">
                <BrandLogo markOnly className="w-full h-full" />
              </div>
              {!mobile && onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Mở rộng thanh bên"
                  title="Mở rộng thanh bên"
                  className="inline-flex items-center justify-center rounded-xl p-2 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Role-Specific Navigation Sections */}
        <nav className="order-2 space-y-5">
          {navSections.map((section) => (
            <div key={section.sectionTitle} className="space-y-1.5">
              {!isCollapsed ? (
                isStudentSidebar ? (
                  <div className="px-2 pb-1 text-xs font-semibold tracking-wide text-[#736757] flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        section.sectionTitle.includes('Thi')
                          ? 'bg-[#D47264]'
                          : section.sectionTitle.includes('Học')
                            ? 'bg-[#3B7CB8]'
                            : 'bg-[#357A5A]'
                      }`}
                    />
                    <span className="truncate">{section.sectionTitle}</span>
                    <span className="flex-1 min-w-3 border-t border-dashed border-[#D3C7B0]" />
                  </div>
                ) : isManagerSidebar ? (
                  <div className="px-3 pb-1 text-xs font-medium text-zinc-500">
                    {section.sectionTitle}
                  </div>
                ) : (
                  <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                    <span className="truncate">{section.sectionTitle}</span>
                    <span className="h-px flex-1 min-w-3 bg-slate-200/80" />
                  </div>
                )
              ) : (
                <div className={`h-px w-8 mx-auto my-2 ${isStudentSidebar ? 'bg-[#DDD5C3]' : 'bg-slate-200'}`} />
              )}
              <div className="space-y-1">
                {section.items.filter(Boolean).map((item) => {
                  // Keep navigation renderable if a role-specific config omits an icon.
                  const Icon = item.icon || Activity;
                  const iconGradient = item.iconColor || 'from-slate-400 to-slate-600';
                  const glowClass = item.activeGlow || 'shadow-blue-500/30';
                  if (item.children) {
                    const isExpanded = !!expandedGroups[item.id];
                    const activeGroup = item.children.some((child) => child.active);
                    const isTextbookGroup = item.id === 'textbook-group';
                    const isExamGroup = item.id === 'exam-group';
                    const groupIconGradient =
                      item.iconColor ||
                      (isTextbookGroup
                        ? 'from-emerald-500 to-teal-700'
                        : isExamGroup
                        ? 'from-indigo-500 to-blue-700'
                        : 'from-orange-400 to-rose-500');

                    if (isCollapsed) {
                      return (
                        <div key={item.id} className="relative group/collapsed">
                          <button
                            type="button"
                            title={item.label}
                            onClick={() => {
                              onToggleCollapse?.();
                              toggleGroup(item.id);
                            }}
                            className={`flex w-full items-center justify-center rounded-xl p-2.5 transition-colors cursor-pointer bg-transparent ${
                              activeGroup
                                ? 'text-indigo-600'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <Icon className="h-5 w-5 shrink-0" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={`nav-group-${item.id}-${mobile ? 'mobile' : 'desktop'}`}
                          onClick={() => toggleGroup(item.id)}
                          className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                            isStudentSidebar
                              ? activeGroup
                                ? 'border-[1.5px] border-[#8EC2A5] bg-[#EAF6EE] text-[#285E45] font-bold shadow-[2px_2px_0_rgba(110,165,134,0.2)]'
                                : 'border-2 border-transparent text-[#3A352F] hover:border-[#E2DACB] hover:bg-[#F8F5EE]'
                              : activeGroup
                              ? isTextbookGroup
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-950 font-bold'
                                : isExamGroup
                                ? 'border-indigo-200 bg-indigo-50 text-indigo-950 font-bold'
                                : 'border-indigo-100 bg-indigo-50/70 text-indigo-700'
                              : 'border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <span
                              className={`block text-[13px] truncate ${
                                isStudentSidebar
                                  ? activeGroup ? 'font-bold text-[#1C4536]' : 'font-semibold text-[#2E2922]'
                                  : activeGroup ? 'font-extrabold' : 'font-bold text-slate-800'
                              }`}
                            >
                              {item.label}
                            </span>
                            {item.sublabel && <span className="block text-[11px] text-slate-600 font-medium truncate">{item.sublabel}</span>}
                          </div>
                          <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''} ${isStudentSidebar ? 'text-[#5A5246]' : activeGroup ? (isTextbookGroup ? 'text-emerald-700' : 'text-indigo-600') : 'text-slate-400'}`} />
                        </button>
                        <div id={`nav-group-${item.id}-${mobile ? 'mobile' : 'desktop'}`} hidden={!isExpanded}>
                          <div className={`mb-1.5 ml-3 mt-1.5 space-y-1 pl-3 ${isStudentSidebar ? 'border-l-2 border-dashed border-[#C9C0AE]' : isTextbookGroup ? 'border-l border-emerald-200' : isExamGroup ? 'border-l border-indigo-200' : 'border-l border-indigo-100'}`}>
                            {item.children.map((child) => (
                              <button
                                key={child.id}
                                type="button"
                                aria-current={child.active ? 'page' : undefined}
                                onClick={() => { child.onClick?.(); onNavigate?.(); }}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-all cursor-pointer ${
                                  isStudentSidebar
                                    ? child.active
                                      ? 'border-[1.5px] border-[#2A6348] bg-[#357A5A] font-bold text-[#FFFDF8] shadow-[2px_2px_0_rgba(42,99,72,0.24)]'
                                      : 'border-2 border-transparent font-semibold text-[#4F483F] hover:border-[#E2DACB] hover:bg-[#F8F5EE] hover:text-[#3A352F]'
                                    : child.active
                                    ? isTextbookGroup
                                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-sm shadow-emerald-500/25'
                                      : isExamGroup
                                      ? 'bg-gradient-to-r from-[#1E3A5F] to-indigo-600 font-bold text-white shadow-sm shadow-indigo-500/25'
                                      : 'bg-gradient-to-r from-orange-500 to-rose-500 font-bold text-white shadow-sm shadow-orange-500/25'
                                    : isTextbookGroup
                                    ? 'font-medium text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                                    : isExamGroup
                                    ? 'font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-900'
                                    : 'font-medium text-slate-600 hover:bg-orange-50 hover:text-orange-700'
                                }`}
                              >
                                <span className="truncate">{child.label}</span>
                                {child.locked ? (
                                  <Lock className={`w-3.5 h-3.5 shrink-0 ${child.active ? 'text-white/90' : 'text-amber-500'}`} />
                                ) : child.badge && (
                                  <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                                    child.active
                                      ? 'bg-white/20 text-white'
                                      : isTextbookGroup
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : isExamGroup
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : 'bg-orange-50 text-orange-600'
                                  }`}>
                                    {child.badge}
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  if (isCollapsed) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.tooltip ? `${item.label} — ${item.tooltip}` : item.label}
                        aria-current={item.active ? 'page' : undefined}
                        onClick={() => { item.onClick?.(); onNavigate?.(); }}
                        className={`w-full flex items-center justify-center p-2.5 rounded-lg transition-colors cursor-pointer ${
                          item.active
                            ? (isManagerSidebar ? 'bg-blue-50 text-blue-600' : 'bg-transparent text-indigo-600')
                            : (isManagerSidebar ? 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900' : 'bg-transparent text-slate-500 hover:text-slate-900')
                        }`}
                      >
                        <Icon className="w-5 h-5 shrink-0" />
                      </button>
                    );
                  }

                  if (isStudentSidebar) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={item.active ? 'page' : undefined}
                        onClick={() => {
                          item.onClick?.();
                          onNavigate?.();
                        }}
                        title={item.label}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left text-[13px] transition-all cursor-pointer ${
                          item.active
                            ? 'border-[1.5px] border-[#2A6348] bg-[#357A5A] text-[#FFFDF8] font-bold shadow-[2.5px_2.5px_0_rgba(42,99,72,0.26)]'
                            : 'border-2 border-transparent text-[#3A352F] hover:border-[#E2DACB] hover:bg-[#F8F5EE] font-semibold'
                        }`}
                      >
                        <span className="truncate flex-1">{item.label}</span>
                        {item.locked && (
                          <Lock className={`w-3.5 h-3.5 shrink-0 ${item.active ? 'text-white/85' : 'text-[#A16207]'}`} />
                        )}
                      </button>
                    );
                  }

                  if (isManagerSidebar) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={item.active ? 'page' : undefined}
                        onClick={() => {
                          item.onClick?.();
                          onNavigate?.();
                        }}
                        title={item.tooltip || item.label}
                        className={`w-full h-11 flex items-center gap-3 px-3.5 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                          item.active
                            ? 'bg-blue-600 text-white font-semibold shadow-xs'
                            : 'text-zinc-700 hover:bg-zinc-100/80 hover:text-zinc-950 font-medium'
                        }`}
                      >
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            item.active ? 'text-white' : 'text-zinc-500'
                          }`}
                        />
                        <span className="truncate flex-1">{item.label}</span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={item.active ? 'page' : undefined}
                      onClick={() => {
                        item.onClick?.();
                        onNavigate?.();
                      }}
                      title={item.sublabel ? `${item.label} (${item.sublabel})` : item.label}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-left transition-all duration-150 cursor-pointer group border ${
                        item.active
                          ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 border-transparent text-white shadow-md shadow-blue-500/25 font-bold'
                          : 'border-transparent text-slate-700 hover:text-slate-900 hover:bg-slate-100/70 hover:border-slate-200/60 font-medium'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-xs sm:text-sm truncate ${
                            item.active
                              ? 'font-black text-white'
                              : 'font-bold text-slate-800 group-hover:text-slate-900'
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.sublabel && (
                          <span
                            className={`block text-[11px] truncate ${
                              item.active ? 'text-white/95 font-medium' : 'text-slate-600 font-medium'
                            }`}
                          >
                            {item.sublabel}
                          </span>
                        )}
                      </div>

                      {item.locked ? (
                        <Lock className={`w-3.5 h-3.5 shrink-0 ${item.active ? 'text-white/90' : 'text-amber-500'}`} />
                      ) : item.badge && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                            item.active
                              ? 'bg-white/20 text-white border border-white/20'
                              : 'bg-blue-50 text-blue-700 border border-blue-200/80'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
