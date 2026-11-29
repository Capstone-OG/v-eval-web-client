import React, { useState, useEffect } from 'react';
import { motion, useScroll, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Target,
  GitFork,
  UserCheck,
  Bot,
  Award,
  PlayCircle,
  Lock,
  UserPlus,
  GraduationCap,
  Users,
  BookOpen,
  Building2,
  CheckCircle2,
  Info
} from 'lucide-react';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import studentsOriginal from '../../assets/students_original.png';
import vietnameseStudentReal from '../../assets/vietnamese_student_real.jpg';
import { contentService } from '../../services/contentService';
import { userService } from '../../services/userService';

export default function PublicLandingPage({ currentUser, onOpenLogin, onOpenRegister, onOpenDiagnostic, onOpenDashboard, onOpenArchModal }) {
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('hero');

  // Dynamic Real-time Platform Metrics (Fetched live from backend with verified Supabase defaults)
  const [platformStats, setPlatformStats] = useState({
    questionCount: 6368,
    skillCount: 1877,
    examCount: 26,
    campusCount: 2
  });

  useEffect(() => {
    let isMounted = true;
    const fetchLiveStats = async () => {
      try {
        const [examsRes, campusesRes, questionsRes, skillsRes] = await Promise.allSettled([
          contentService.getMockExams({ limit: 100 }),
          userService.getCampuses(),
          contentService.getQuestions({ limit: 1 }),
          contentService.getSkillsTree()
        ]);

        if (!isMounted) return;

        setPlatformStats((prev) => {
          const next = { ...prev };
          if (examsRes.status === 'fulfilled' && examsRes.value) {
            const list = Array.isArray(examsRes.value)
              ? examsRes.value
              : examsRes.value.items || examsRes.value.data;
            if (Array.isArray(list) && list.length > 0) next.examCount = list.length;
          }
          if (campusesRes.status === 'fulfilled' && Array.isArray(campusesRes.value) && campusesRes.value.length > 0) {
            next.campusCount = campusesRes.value.length;
          }
          if (questionsRes.status === 'fulfilled' && questionsRes.value) {
            const total = questionsRes.value.totalCount || questionsRes.value.total || questionsRes.value.count;
            if (typeof total === 'number' && total > 0) next.questionCount = total;
          }
          if (skillsRes.status === 'fulfilled' && skillsRes.value) {
            let total = 0;
            const tree = Array.isArray(skillsRes.value)
              ? skillsRes.value
              : skillsRes.value.skills || skillsRes.value.data;
            if (Array.isArray(tree)) {
              tree.forEach((node) => {
                if (Array.isArray(node.skills)) total += node.skills.length;
                else if (Array.isArray(node.children)) total += node.children.length;
                else total += 1;
              });
            }
            next.skillCount = total > 50 ? total : 1877;
          }
          return next;
        });
      } catch {
        // Fallback gracefully to verified Supabase metrics
      }
    };
    fetchLiveStats();
    return () => {
      isMounted = false;
    };
  }, []);

  // ScrollSpy listener to detect current active section when scrolling
  useEffect(() => {
    const handleScroll = () => {
      const sections = ['hero', 'tech-grid', 'process-steps', 'roles'];
      const scrollPosition = window.scrollY + 200;

      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Live Toast Activity Notification State (Trung thực, mang tính minh họa thực tế)
  const liveActivities = [
    "Cơ sở 1 (Thủ Đức) đã sẵn sàng bài kiểm tra chẩn đoán năng lực 30 câu (45 phút).",
    "Hệ thống tự động cập nhật 26 bộ đề thi chuẩn cấu trúc 120 câu ĐHQG-HCM.",
    "Gia sư AI Socratic đã hỗ trợ giải đáp phương pháp cho bài tập Logic & Số liệu.",
    "Ngân hàng đề thi vận hành 6.368 câu hỏi chuẩn hóa tham số tâm trắc học IRT 2PL.",
  ];
  const [actIdx, setActIdx] = useState(0);
  const [actVisible, setActVisible] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setActVisible(false);
      setTimeout(() => {
        setActIdx((prev) => (prev + 1) % liveActivities.length);
        setActVisible(true);
      }, 500);
    }, 4500);
    return () => clearInterval(timer);
  }, [liveActivities.length]);

  const { scrollY } = useScroll();

  useEffect(() => {
    return scrollY.onChange((latest) => {
      setShowStickyBar(latest > 400);
    });
  }, [scrollY]);

  // Core Tech List
  const techCards = [
    {
      id: 'dag',
      title: 'Học theo thứ tự, tập trung vào phần còn yếu',
      icon: GitFork,
      badge: 'SẮP XẾP NỘI DUNG ÔN TẬP',
      badgeColor: 'bg-blue-100 text-blue-900 border-blue-200',
      color: 'from-blue-600 to-indigo-600',
      desc: 'Các bài học được sắp xếp từ nền tảng đến nâng cao theo Đồ thị tri thức DAG. Khi bạn gặp khó ở một dạng bài, lộ trình sẽ tự động bổ sung phần kiến thức tiên quyết cần củng cố.',
      subTag1: 'Học nền tảng trước, nâng cao sau',
      subTag2: 'Củng cố kiến thức tiên quyết còn hổng'
    },
    {
      id: 'irt',
      title: 'Định lượng năng lực theo mô hình IRT 2PL',
      icon: Target,
      badge: 'ĐÁNH GIÁ NĂNG LỰC',
      badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      color: 'from-emerald-500 to-teal-600',
      desc: 'Sử dụng mô hình Item Response Theory 2 tham số (độ phân biệt a và độ khó b) để ước lượng năng lực thực tế, tính khoảng tin cậy 95% SEM và đưa ra dự báo điểm số khách quan.',
      subTag1: 'Ước lượng năng lực qua từng câu hỏi',
      subTag2: 'Khoảng tin cậy 95% chuẩn tâm trắc học'
    },
    {
      id: 'socratic',
      title: 'Gia sư AI gợi ý phương pháp giải Socratic',
      icon: Bot,
      badge: 'HỎI ĐÁP KHI HỌC',
      badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
      color: 'from-amber-500 to-orange-600',
      desc: 'Gia sư AI không đưa ra đáp án trực tiếp mà đặt câu hỏi gợi mở, hướng dẫn từng bước tư duy để bạn tự tìm ra lời giải và hiểu sâu bản chất vấn đề.',
      subTag1: 'Gợi mở phương pháp từng bước',
      subTag2: 'Bám sát nội dung và phân môn học tập'
    },
    {
      id: 'lockdown',
      title: 'Phòng thi thử trực tuyến có giám sát',
      icon: Lock,
      badge: 'MÔ PHỎNG PHÒNG THI',
      badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-200',
      color: 'from-indigo-600 to-violet-600',
      desc: 'Trải nghiệm thi thử 120 câu / 150 phút chuẩn ma trận ĐHQG-HCM với cơ chế toàn màn hình, ghi nhận chuyển tab và đếm ngược thời gian như khi tham gia kỳ thi thực tế.',
      subTag1: '120 câu / 150 phút chuẩn cấu trúc ĐHQG',
      subTag2: 'Giám sát chuyển tab và toàn màn hình'
    }
  ];

  // 4 Steps Process Flow
  const processSteps = [
    {
      step: '01',
      title: 'Kiểm tra đầu vào (30 câu, 45 phút)',
      desc: 'Làm bài kiểm tra đầu vào 30 câu trong 45 phút để định vị năng lực hiện tại và nhận diện các lỗ hổng kiến thức cốt lõi.',
      linkText: 'Khảo sát năng lực ngay →'
    },
    {
      step: '02',
      title: 'Nhận lộ trình học thích ứng',
      desc: 'Lộ trình chặng ZPD được tự động xây dựng từ kết quả đầu vào, sắp xếp thứ tự ưu tiên các kỹ năng cần củng cố.',
      linkText: 'Khám phá sơ đồ lộ trình →'
    },
    {
      step: '03',
      title: 'Luyện tập với gia sư AI Socratic',
      desc: 'Làm bài tập vi mô theo năng lực. Khi gặp dạng bài khó, gia sư AI sẽ đặt câu hỏi gợi mở để bạn tự tìm ra cách giải.',
      linkText: 'Trải nghiệm AI Socratic →'
    },
    {
      step: '04',
      title: 'Thi thử 120 câu có giám sát',
      desc: 'Làm bài thi thử 120 câu / 150 phút trong môi trường áp lực phòng thi, nhận phân tích phổ điểm và toa thuốc bù điểm.',
      linkText: 'Vào phòng thi thử 120 câu →'
    }
  ];

  // 4 Roles Matrix (Dành cho ai - Thay thế cho phần review cũ)
  const roleCards = [
    {
      id: 'student',
      title: 'Học sinh & Sĩ tử ĐGNL',
      badge: 'NGƯỜI HỌC',
      badgeColor: 'bg-blue-100 text-blue-900 border-blue-200',
      icon: GraduationCap,
      color: 'from-blue-600 to-indigo-600',
      desc: 'Được định vị năng lực qua bài chẩn đoán 30 câu, học theo lộ trình thích ứng ZPD, tương tác với gia sư AI Socratic và thi thử với 26 bộ đề chuẩn 120 câu.',
      features: [
        'Bài chẩn đoán 30 câu (45 phút) định vị năng lực',
        'Lộ trình cá nhân hóa PLAR theo chặng ZPD',
        'Gia sư AI gợi mở phương pháp giải Socratic',
        'Phòng thi thử 120 câu / 150 phút có giám sát'
      ]
    },
    {
      id: 'parent',
      title: 'Phụ huynh học sinh',
      badge: 'ĐỒNG HÀNH',
      badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      icon: Users,
      color: 'from-emerald-500 to-teal-600',
      desc: 'Minh bạch hóa tiến độ học tập của con qua bản đồ nhiệt năng lực, thanh toán học phí tiện lợi qua PayOS và nhận cảnh báo sớm để kịp thời đồng hành.',
      features: [
        'Theo dõi tiến độ và bản đồ nhiệt 4 phân môn',
        'Thanh toán học phí an toàn qua cổng PayOS',
        'Nhận thông báo cảnh báo sớm khi con sa sút',
        'Xác nhận lịch họp 3 bên trao đổi với giáo viên'
      ]
    },
    {
      id: 'teacher',
      title: 'Giảng viên & Trợ giảng',
      badge: 'HỌC VỤ & ĐÀO TẠO',
      badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-200',
      icon: BookOpen,
      color: 'from-indigo-600 to-violet-600',
      desc: 'Giám sát phòng thi trực tuyến thời gian thực, rà soát lộ trình thích ứng, chia nhóm vi mô 3–5 học sinh và can thiệp hỗ trợ các ca học vụ nguy cơ.',
      features: [
        'Giám sát thi thời gian thực và ghi nhận vi phạm',
        'Rà soát và tinh chỉnh lộ trình học thích ứng',
        'Tổ chức nhóm học vi mô 3–5 học sinh cùng trình độ',
        'Xử lý cảnh báo học vụ Cấp 1 & Cấp 2 kịp thời'
      ]
    },
    {
      id: 'manager',
      title: 'Quản lý cơ sở đào tạo',
      badge: 'ĐIỀU PHỐI CƠ SỞ',
      badgeColor: 'bg-purple-100 text-purple-900 border-purple-200',
      icon: Building2,
      color: 'from-purple-600 to-pink-600',
      desc: 'Điều phối toàn diện cơ sở: xếp 12 lớp chuyên đề theo Ma trận 4×3 (trần 20 HS/lớp), quản lý thời khóa biểu chặn trùng lịch và xử lý cảnh báo Cấp 3.',
      features: [
        'Mô phỏng & xuất bản 12 lớp Ma trận 4×3 (trần 20 HS)',
        'Kiểm tra xung đột phòng và giảng viên thời gian thực',
        'Phê duyệt lộ trình cấp cơ sở và xử lý ca ngoại lệ',
        'Chủ trì lịch họp 3 bên cho cảnh báo Cấp 3 nguy cơ'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-900 flex flex-col font-sans selection:bg-[#FACC15] selection:text-slate-950 relative overflow-x-clip">

      {/* 1. MODULAR TOP HEADER */}
      <PublicHeader
        currentUser={currentUser}
        onOpenLogin={onOpenLogin}
        onOpenRegister={onOpenRegister}
        onOpenDashboard={onOpenDashboard}
        onOpenDiagnostic={onOpenDiagnostic}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeSection={activeSection}
      />

      {/* 2. HERO SECTION - WITH ATMOSPHERIC CLASSROOM BACKGROUND BLEND */}
      <div id="hero">
      <section className="relative min-h-[660px] lg:min-h-[720px] w-full flex items-center overflow-hidden bg-gradient-to-b from-[#FDFBF7] via-blue-50/20 to-white pt-8 pb-16">

        {/* MỀM MẠI: Dải lụa Aurora Mesh Gradient mượt mà, KHÔNG DÙNG CHẤM BI */}
        <div className="absolute -top-32 left-1/4 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-blue-400/15 via-indigo-300/10 to-transparent blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 left-10 w-[450px] h-[450px] rounded-full bg-cyan-300/15 blur-[120px] pointer-events-none" />

        {/* ATMOSPHERIC CLASSROOM BACKGROUND OVERLAY - CLEAN & SUBTLE */}
        <div className="absolute top-0 right-0 w-full lg:w-[48%] h-full pointer-events-none z-0 overflow-hidden select-none opacity-10">
          <img
            src={studentsOriginal}
            alt="Lớp học sinh ĐGNL"
            className="w-full h-full object-cover object-center filter blur-[2px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7] via-[#FDFBF7]/90 to-transparent"></div>
        </div>

        {/* Ambient Glowing Orbs */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] rounded-full bg-blue-500/10 blur-[140px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto w-full px-6 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">

          {/* LEFT COLUMN (7 Spans: Headline, Copy, Action CTAs, Stat Badges) */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6 text-left"
          >

            {/* Top Tagline Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50/90 border border-blue-200 text-blue-900 text-xs font-extrabold uppercase tracking-wider shadow-xs backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span>
              <span>V-EVAL | Ôn thi ĐGNL ĐHQG TP.HCM</span>
            </div>

            {/* Huge Headline */}
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-normal leading-[1.15] text-slate-950 font-sans">
                Ôn thi ĐGNL ĐHQG <br />
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent">
                  theo trình độ của bạn
                </span>
              </h1>
            </div>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed max-w-2xl">
              Đánh giá năng lực đầu vào bằng bài chẩn đoán 30 câu (45 phút), nhận lộ trình thích ứng và luyện tập với 26 bộ đề thi chuẩn cấu trúc 120 câu ĐHQG-HCM có gia sư AI hướng dẫn.
            </p>

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <motion.button
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={onOpenDiagnostic}
                className="flex items-center gap-2 px-8 py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-xl shadow-blue-500/25 transition-all cursor-pointer"
              >
                <span>Làm bài chẩn đoán (30 câu, 45 phút)</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenDashboard}
                className="flex items-center gap-2 px-6 py-4 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-extrabold text-sm transition-all shadow-xs cursor-pointer"
              >
                <PlayCircle className="w-4.5 h-4.5 text-blue-600" />
                <span>Phòng thi thử (120 câu, 150 phút)</span>
              </motion.button>
            </div>

            {/* Stats Summary Counter Strip */}
            <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-slate-200/80 max-w-2xl">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 font-sans tracking-tight">
                  {platformStats.questionCount.toLocaleString('vi-VN')}+
                </div>
                <div className="text-xs text-slate-500 font-semibold mt-0.5">Câu hỏi gắn tham số IRT 2PL</div>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 font-sans tracking-tight">
                  {platformStats.skillCount.toLocaleString('vi-VN')}+
                </div>
                <div className="text-xs text-slate-500 font-semibold mt-0.5">Kỹ năng vi mô cây DAG</div>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 font-sans tracking-tight">
                  {platformStats.examCount}
                </div>
                <div className="text-xs text-slate-500 font-semibold mt-0.5">Bộ đề mô phỏng cấu trúc V-ACT</div>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 font-sans tracking-tight">
                  {platformStats.campusCount} Cơ sở
                </div>
                <div className="text-xs text-slate-500 font-semibold mt-0.5">Thủ Đức & Quận 10 (TP.HCM)</div>
              </div>
            </div>

          </motion.div>

          {/* RIGHT COLUMN (5 Spans: Compact Storytelling Diagnostic Showcase Card - Viewport Optimized) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="lg:col-span-5 relative"
          >
            {/* Background Ambient Glow Halo */}
            <div className="absolute -inset-2 rounded-[32px] bg-gradient-to-r from-blue-500/15 via-indigo-500/15 to-cyan-400/15 blur-xl pointer-events-none"></div>

            {/* Main Interactive Student Showcase Card (Compact Height <= 440px) */}
            <div className="relative bg-white/95 border border-slate-200/90 rounded-[24px] p-5 shadow-xl backdrop-blur-xl space-y-3">

              {/* Card Header: Title & Clear "Dữ liệu minh họa" Badge */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                    <UserCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900 leading-tight">Ví dụ kết quả chẩn đoán</div>
                    <div className="text-[10px] text-slate-500 font-medium">Học viên mẫu • Khóa luyện thi ĐGNL 2026</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[10px] tracking-wide">
                  Dữ liệu minh họa
                </span>
              </div>

              {/* Unified Score & Continuous Visual Range Bar (0 - 1200) */}
              <div className="bg-slate-50/90 p-3 rounded-2xl border border-slate-200/80 space-y-2">
                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Điểm ước lượng</span>
                    <div className="text-2xl font-black text-slate-950 font-sans tracking-tight leading-none mt-0.5">
                      745 <span className="text-xs font-semibold text-slate-400">/ 1200</span>
                    </div>
                  </div>
                  <div className="text-right pb-0.5">
                    <span
                      title="Khoảng ước lượng phản ánh sai số đo lường chuẩn của mô hình IRT 2PL"
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-700 bg-blue-50/90 px-2 py-0.5 rounded-lg border border-blue-200/80 cursor-help"
                    >
                      <span>Khoảng 95%: 715–775</span>
                      <Info className="w-3 h-3 text-blue-500 shrink-0" />
                    </span>
                  </div>
                </div>

                {/* Range Bar Graphic 0 - 1200 with Distinct 95% Confidence Interval Band */}
                <div className="space-y-1 pt-0.5">
                  <div className="relative w-full h-2.5 bg-slate-200/80 rounded-full overflow-visible border border-slate-300/50">
                    {/* Active SEM 95% interval band: centered around 745 (62%), width 14% (55% to 69%) with clear end brackets */}
                    <div
                      className="absolute top-0 bottom-0 bg-blue-100/90 border-x-2 border-blue-600 rounded-xs"
                      style={{ left: '55%', width: '14%' }}
                    />
                    {/* Estimated Point Indicator inside the band */}
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full shadow-xs z-10"
                      style={{ left: 'calc(62% - 7px)' }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[11px] font-bold text-slate-500 px-0.5">
                    <span>0</span>
                    <span>1200</span>
                  </div>
                </div>
              </div>

              {/* 4 Competency Domains Breakdown (compact height ~26px each) */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-500 uppercase tracking-wider pb-0.5 border-b border-slate-100">
                  <span>Mức độ nắm vững</span>
                  <span>Tỷ lệ thành thạo</span>
                </div>

                {/* 1. Ngôn ngữ (78%) */}
                <div className="space-y-1" title="Tiếng Việt & Tiếng Anh">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Ngôn ngữ</span>
                    <span className="text-slate-900 font-black">78%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full w-[78%]" />
                  </div>
                </div>

                {/* 2. Toán - Logic (54% - Weak Spot highlighted in Amber/Orange) */}
                <div className="space-y-1 p-2 rounded-xl bg-amber-50/80 border border-amber-200" title="Toán học, Tư duy Logic & Số liệu">
                  <div className="flex justify-between items-center text-xs font-bold text-amber-950">
                    <span className="flex items-center gap-1.5">
                      <span>Toán – Logic</span>
                      <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-200/80 px-1.5 py-0.2 rounded">
                        Cần cải thiện
                      </span>
                    </span>
                    <span className="text-amber-800 font-black">54%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-amber-100 overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full w-[54%]" />
                  </div>
                </div>

                {/* 3. Khoa học Tự nhiên (74%) */}
                <div className="space-y-1" title="Vật lý, Hóa học, Sinh học">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Khoa học tự nhiên</span>
                    <span className="text-slate-900 font-black">74%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full w-[74%]" />
                  </div>
                </div>

                {/* 4. Khoa học Xã hội (68%) */}
                <div className="space-y-1" title="Lịch sử, Địa lý">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Khoa học xã hội</span>
                    <span className="text-slate-900 font-black">68%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full w-[68%]" />
                  </div>
                </div>
              </div>

              {/* System Recommendation Box (Compact 2-line version) */}
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs">
                <p className="text-[11px] text-slate-700 leading-snug">
                  <strong className="text-blue-900 font-extrabold flex items-center gap-1 mb-0.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 inline shrink-0" />
                    Khuyến nghị ôn tập:
                  </strong>
                  3 kỹ năng còn hổng ở <strong>Toán – Logic</strong>. Lộ trình học đã tự động bỏ qua phần <strong>Ngôn ngữ</strong> bạn đã vững.
                </p>
              </div>

              {/* Academic Disclaimer Note with Info Icon */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium pt-0.5 border-t border-slate-100">
                <span className="flex items-center gap-1">
                  <Info className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>Ước lượng theo mô hình IRT 2PL</span>
                </span>
                <span>Thang chuẩn 1200</span>
              </div>

            </div>

          </motion.div>

        </div>
      </section>

      {/* Introductory platform metrics */}
      <section id="hero-stats" className="w-full px-6 lg:px-14 py-12 bg-gradient-to-r from-blue-50/40 via-white to-indigo-50/40 border-y border-slate-200/80 relative overflow-hidden">
        {/* Ambient glow in stats */}
        <div className="absolute -top-12 left-1/4 w-80 h-40 bg-blue-400/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute -bottom-12 right-1/4 w-80 h-40 bg-emerald-400/10 rounded-full blur-[80px] pointer-events-none" />

        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">

          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="relative p-6 rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-md text-center space-y-2 hover:border-blue-400 hover:shadow-xl hover:shadow-blue-500/10 transition-all overflow-hidden group"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-blue-600" />
            <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-blue-600 font-sans tracking-tight">
              {platformStats.examCount}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">Đề Thi Chuẩn Ma Trận ĐHQG</div>
            <div className="text-[11px] text-slate-500 font-medium">120 câu / 150 phút chuẩn đợt 1 & đợt 2</div>
          </motion.div>

          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="relative p-6 rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-md text-center space-y-2 hover:border-indigo-400 hover:shadow-xl hover:shadow-indigo-500/10 transition-all overflow-hidden group"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-600" />
            <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 font-sans tracking-tight">
              {platformStats.questionCount.toLocaleString('vi-VN')}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">Câu Hỏi Chuẩn Hóa IRT 2PL</div>
            <div className="text-[11px] text-slate-500 font-medium">Định lượng độ khó b và độ phân biệt a</div>
          </motion.div>

          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="relative p-6 rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-md text-center space-y-2 hover:border-cyan-400 hover:shadow-xl hover:shadow-cyan-500/10 transition-all overflow-hidden group"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-cyan-600" />
            <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-blue-600 font-sans tracking-tight">
              {platformStats.skillCount.toLocaleString('vi-VN')}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">Kỹ Năng Vi Mô Cây Tri Thức</div>
            <div className="text-[11px] text-slate-500 font-medium">Đồ thị DAG phân cấp tiên quyết và trọng số</div>
          </motion.div>

          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="relative p-6 rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-md text-center space-y-2 hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-500/10 transition-all overflow-hidden group"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600" />
            <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-emerald-600 font-sans tracking-tight">
              {platformStats.campusCount} Cơ Sở
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900">Tích Hợp Học Vụ Đa Tầng</div>
            <div className="text-[11px] text-slate-500 font-medium">Học sinh • Phụ huynh • Giảng viên • Quản lý</div>
          </motion.div>

        </div>
      </section>
      </div>

      {/* 4. BỘ TỨ CÔNG NGHỆ ĐỘC QUYỀN DẪN LỐI ĐIỂM 900+ */}
      <section id="tech-grid" className="py-24 px-6 lg:px-14 bg-[#FDFBF7] relative overflow-hidden">

        {/* LỚP ẢNH HỌC ĐƯỜNG MỜ THỰC TẾ (Atmospheric Classroom Background Blend) */}
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none">
          <img
            src={studentsOriginal}
            alt=""
            className="w-full h-full object-cover object-center opacity-12 lg:opacity-18 filter saturate-140 blur-[1px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FDFBF7] via-[#FDFBF7]/85 to-[#FDFBF7]" />
        </div>

        {/* PHONG CÁCH MỚI: BẢN VẼ KỸ THUẬT (ARCHITECTURAL BLUEPRINT GRID - KHÔNG DÙNG CHẤM BI) */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40 z-0"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(148, 163, 184, 0.35) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(148, 163, 184, 0.35) 1px, transparent 1px)
            `,
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 80%)'
          }}
        />

        {/* ĐỒ THỊ CÂY TRI THỨC DAG NỐI MẠNG MỜ (Knowledge Graph Network SVG) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20 z-0" xmlns="http://www.w3.org/2000/svg">
          <line x1="8%" y1="20%" x2="25%" y2="40%" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="6 4" />
          <line x1="25%" y1="40%" x2="18%" y2="70%" stroke="#6366f1" strokeWidth="1.5" />
          <line x1="85%" y1="15%" x2="72%" y2="35%" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="6 4" />
          <line x1="72%" y1="35%" x2="90%" y2="65%" stroke="#3b82f6" strokeWidth="1.5" />
          <circle cx="8%" cy="20%" r="5" fill="#3b82f6" />
          <circle cx="25%" cy="40%" r="7" fill="#6366f1" />
          <circle cx="18%" cy="70%" r="4" fill="#3b82f6" />
          <circle cx="85%" cy="15%" r="6" fill="#06b6d4" />
          <circle cx="72%" cy="35%" r="7" fill="#3b82f6" />
          <circle cx="90%" cy="65%" r="5" fill="#8b5cf6" />
        </svg>

        {/* Dải lụa cực quang Aurora Mesh Gradient mượt mà */}
        <div className="absolute -top-32 left-1/12 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-blue-400/18 to-cyan-300/15 blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-32 right-1/12 w-[650px] h-[650px] rounded-full bg-gradient-to-tr from-indigo-500/18 to-purple-400/15 blur-[150px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[450px] rounded-full bg-blue-100/40 blur-[170px] pointer-events-none" />

        {/* Vệt trang trí hình học vi mô mờ (Decorative Math/IRT Accents) ở 2 biên */}
        <div className="absolute top-16 left-6 text-slate-400/50 text-7xl font-serif font-black select-none pointer-events-none hidden xl:block">
          &Theta;
        </div>
        <div className="absolute bottom-20 right-8 text-slate-400/50 text-6xl font-serif font-black select-none pointer-events-none hidden xl:block">
          &int;
        </div>

        <div className="max-w-7xl mx-auto space-y-12 relative z-10">

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-3xl mx-auto space-y-4"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-blue-100 border border-blue-200 text-blue-800 text-xs font-black uppercase tracking-wider mb-2 shadow-xs">
              KHOA HỌC KHẢO THÍ HIỆN ĐẠI
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-slate-950 font-sans tracking-tight">
              Bạn có thể học gì với V-Eval?
            </h2>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Bắt đầu từ bài kiểm tra đầu vào, ôn những phần còn yếu rồi thi thử để xem mình đã tiến bộ đến đâu.
            </p>
          </motion.div>

          {/* Grid 2x2 Tech Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {techCards.map((card, idx) => {
              const Icon = card.icon;
              const stepNumber = `0${idx + 1}`;
              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  whileHover={{ scale: 1.02, y: -4 }}
                  className="relative p-8 rounded-3xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg shadow-slate-200/50 space-y-5 hover:border-blue-400/80 hover:shadow-2xl hover:shadow-blue-500/10 transition-all flex flex-col justify-between group overflow-hidden"
                >
                  {/* Watermark Số Thứ Tự Lớn Chìm (01, 02, 03, 04) - Tạo chiều sâu phân lớp thị giác */}
                  <span className="absolute -top-2 right-4 text-7xl sm:text-8xl font-black text-slate-100 select-none pointer-events-none group-hover:text-blue-50/80 group-hover:scale-105 transition-all duration-300 font-sans">
                    {stepNumber}
                  </span>

                  {/* Dải gradient mỏng tinh tế ở đỉnh Card khi hover */}
                  <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />

                  <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between">
                      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${card.color} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${card.badgeColor} shadow-2xs`}>
                        {card.badge}
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-slate-950 group-hover:text-blue-600 transition-colors">
                      {card.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                      {card.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700 relative z-10">
                    <span className="px-3 py-1 bg-slate-50/90 rounded-xl border border-slate-200/80 group-hover:bg-blue-50/50 group-hover:border-blue-200 transition-colors">{card.subTag1}</span>
                    <span className="px-3 py-1 bg-slate-50/90 rounded-xl border border-slate-200/80 group-hover:bg-blue-50/50 group-hover:border-blue-200 transition-colors">{card.subTag2}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

        </div>
      </section>

      {/* 5. LỘ TRÌNH 4 BƯỚC CHINH PHỤC ĐIỂM SỐ 900+ MỤC TIÊU */}
      <section id="process-steps" className="py-24 px-6 lg:px-14 bg-white border-t border-slate-200/80 relative overflow-hidden">

        {/* LỚP ẢNH NỀN HỌC ĐƯỜNG THỰC TẾ (Atmospheric Photo Overlay) */}
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none">
          <img
            src={vietnameseStudentReal}
            alt=""
            className="w-full h-full object-cover object-center opacity-10 lg:opacity-15 filter saturate-140 blur-[1px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white via-white/85 to-white" />
        </div>

        {/* Lưới kẻ chỉ kỹ thuật (Blueprint Grid Lines - Không dùng chấm bi) */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30 z-0"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(148, 163, 184, 0.3) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(148, 163, 184, 0.3) 1px, transparent 1px)
            `,
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 85%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 85%)'
          }}
        />

        {/* Ambient Glows for Process Steps */}
        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-400/12 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 right-0 w-[500px] h-[500px] bg-blue-500/12 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-12 relative z-10">

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-3xl mx-auto space-y-4"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-black uppercase tracking-wider mb-2 shadow-xs">
              QUY TRÌNH HỌC TẬP THÍCH ỨNG
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-slate-950 font-sans tracking-tight">
              4 bước để bắt đầu ôn tập
            </h2>
            <p className="text-sm text-slate-600 font-medium">
              Lộ trình học thích ứng kết hợp Vùng phát triển gần nhất (ZPD) và Cây tri thức định hướng (DAG), giúp tập trung chính xác vào lỗ hổng kiến thức cốt lõi.
            </p>
          </motion.div>

          {/* 4 Process Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {/* Connecting Roadmap Line on Desktop */}
            <div className="hidden lg:block absolute top-12 left-10 right-10 h-0.5 border-t-2 border-dashed border-blue-200/80 -z-0 pointer-events-none" />

            {processSteps.map((st, idx) => (
              <motion.div
                key={st.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                whileHover={{ scale: 1.03, y: -4 }}
                className="relative p-6 rounded-3xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg shadow-slate-200/50 space-y-4 hover:border-emerald-400/80 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all flex flex-col justify-between group overflow-hidden z-10"
              >
                {/* Watermark Step Number Chìm */}
                <span className="absolute -bottom-2 -right-1 text-6xl font-black text-slate-100 select-none pointer-events-none group-hover:text-emerald-50/80 transition-colors font-sans">
                  {st.step}
                </span>

                <div className="space-y-3 relative z-10">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-sm shadow-md font-sans group-hover:scale-110 transition-transform">
                    {st.step}
                  </div>
                  <h3 className="text-base font-black text-slate-950 group-hover:text-blue-600 transition-colors">
                    {st.title}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {st.desc}
                  </p>
                </div>

                <button
                  onClick={idx === 0 ? onOpenDiagnostic : onOpenDashboard}
                  className="text-xs font-extrabold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors pt-2 border-t border-slate-100 relative z-10 cursor-pointer"
                >
                  <span>{st.linkText}</span>
                </button>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* 6. DÀNH CHO AI - PHÂN QUYỀN THEO 4 VAI TRÒ HỌC VỤ */}
      <section id="roles" className="py-24 px-6 lg:px-14 bg-[#FDFBF7] relative overflow-hidden border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto space-y-12 relative z-10">

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-3xl mx-auto space-y-4"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-blue-100 border border-blue-300 text-blue-900 text-xs font-black uppercase tracking-wider mb-2 shadow-xs">
              HỆ SINH THÁI GIÁO DỤC TOÀN DIỆN
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-slate-950 font-sans tracking-tight">
              Giải pháp học vụ dành cho ai?
            </h2>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Hệ thống V-Eval được thiết kế chuyên biệt cho 4 vai trò trong chu trình đào tạo và luyện thi Đánh giá năng lực.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {roleCards.map((role, idx) => {
              const Icon = role.icon;
              return (
                <motion.div
                  key={role.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  whileHover={{ scale: 1.02, y: -4 }}
                  className="relative p-6 rounded-3xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg shadow-slate-200/50 space-y-4 flex flex-col justify-between hover:border-blue-400 hover:shadow-2xl hover:shadow-blue-500/10 transition-all overflow-hidden group"
                >
                  <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${role.color}`} />

                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center justify-between">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${role.color} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border ${role.badgeColor}`}>
                        {role.badge}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-slate-950 group-hover:text-blue-600 transition-colors pt-1">
                      {role.title}
                    </h3>

                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      {role.desc}
                    </p>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      {role.features.map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-start gap-1.5 text-[11px] text-slate-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </motion.div>
              );
            })}
          </div>

        </div>
      </section>

      {/* 7. CALL TO ACTION BANNER */}
      <section className="py-16 px-6 lg:px-14 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 text-white p-10 lg:p-14 shadow-2xl text-center space-y-6">

            {/* Ambient Orbs inside Banner */}
            <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-cyan-400/20 blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none"></div>

            <div className="relative z-10 max-w-3xl mx-auto space-y-4">
              <span className="px-4 py-1.5 rounded-full bg-white/15 border border-white/20 backdrop-blur-md text-cyan-200 text-xs font-black uppercase tracking-wider">
                ĐỒ ÁN TỐT NGHIỆP FA26SE090 • ĐẠI HỌC FPT TP.HCM
              </span>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight mt-3">
                Bắt đầu hành trình chuẩn bị cho kỳ thi ĐGNL ĐHQG-HCM
              </h2>

              <p className="text-sm text-blue-100 font-medium leading-relaxed max-w-2xl mx-auto">
                Làm bài chẩn đoán 30 câu (45 phút) để nhận đánh giá năng lực ban đầu và tiếp cận lộ trình thích ứng cá nhân hóa.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <button
                  onClick={onOpenDiagnostic}
                  className="px-8 py-4 rounded-full bg-white text-blue-800 font-black text-xs sm:text-sm hover:bg-blue-50 transition-all shadow-xl hover:scale-105 cursor-pointer"
                >
                  Làm bài chẩn đoán (30 câu, 45 phút)
                </button>

                <button
                  onClick={() => (onOpenRegister ? onOpenRegister() : onOpenLogin && onOpenLogin('register'))}
                  className="px-6 py-4 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-md text-white font-extrabold text-xs sm:text-sm transition-all cursor-pointer"
                >
                  Đăng ký tài khoản học viên
                </button>
              </div>

              <div className="text-[11px] text-cyan-200 font-medium pt-2">
                Hệ thống mở trải nghiệm khảo sát chẩn đoán miễn phí • Dữ liệu mã hóa và bảo mật theo chuẩn RBAC.
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 8. MODULAR FOOTER */}
      <PublicFooter
        onOpenLogin={onOpenLogin}
        onOpenDiagnostic={onOpenDiagnostic}
      />

    </div>
  );
}
