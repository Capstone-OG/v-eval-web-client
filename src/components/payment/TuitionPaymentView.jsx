import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { 
  CreditCard, 
  ShieldCheck, 
  CheckCircle2, 
  Sparkles, 
  Clock, 
  ArrowRight, 
  QrCode, 
  FileText, 
  Award,
  Zap,
  AlertCircle,
  Network,
  RefreshCw,
  Eye,
  Check,
  Calendar,
  Layers,
  GraduationCap,
  MessageSquare,
  BookOpen,
  Printer,
  X,
  Users,
  Lock,
  Target
} from 'lucide-react';
import PayOsCheckoutModal from '../modals/PayOsCheckoutModal';
import paymentService from '../../services/paymentService';
import { getPaymentStatusView, refreshPendingPayments, getPaymentContinuation } from '../../utils/paymentStatus';
import { useToast } from '../../context/ToastContext';
import { practiceService } from '../../services/practiceService';
import { userService } from '../../services/userService';
import { tokenStorage } from '../../services/apiClient';
import { setTuitionPaid } from '../curriculum/curriculumAccess';
import {
  clampTargetScore,
  formatTargetScoreGoalNote,
  formatVnd,
  mergeCourseWithQuote,
  TARGET_SCORE_PRESETS
} from '../../utils/tuitionFlow2';

export default function TuitionPaymentView({ 
  currentUser, 
  onBeforePayment,
  isParent = false,
  activeChild = null,
  childrenList = [],
  onSelectChildId,
  onNavigateLive,
  onNavigateRoadmap, 
  onNavigateAdaptive,
  onNavigateSchedule,
  onNavigateAiTutor,
  showToast 
}) {
  const { toast } = useToast();
  const notifySuccess = useCallback((msg) => {
    if (showToast) showToast(msg);
    else toast?.success?.(msg);
  }, [showToast, toast]);
  const notifyError = useCallback((msg) => {
    if (showToast) showToast(msg);
    else toast?.error?.(msg);
  }, [showToast, toast]);
  const [selectedChild, setSelectedChild] = useState(activeChild || childrenList[0] || null);

  useEffect(() => {
    if (activeChild) setSelectedChild(activeChild);
    else if (childrenList.length > 0 && !selectedChild) setSelectedChild(childrenList[0]);
  }, [activeChild, childrenList]);

  const targetStudentId = isParent
    ? (selectedChild?.studentId || selectedChild?.id || null)
    : (currentUser?.userId || currentUser?.id || currentUser?.studentId || null);

  const studentId = targetStudentId;
  const directCampusId = isParent
    ? (selectedChild?.campusId || currentUser?.campusId || null)
    : (currentUser?.campusId || null);

  const [resolvedCampusId, setResolvedCampusId] = useState(directCampusId);

  useEffect(() => {
    let active = true;
    if (directCampusId) {
      setResolvedCampusId(directCampusId);
      return () => { active = false; };
    }

    // Với Phụ huynh: nếu ChildAnalyticsDto chưa trả campusId (trước khi restart BE), thử trích xuất từ hồ sơ học sinh
    if (isParent && studentId) {
      const uuidMatch = String(selectedChild?.school || '').match(
        /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
      );
      if (uuidMatch) {
        setResolvedCampusId(uuidMatch[0]);
        return () => { active = false; };
      }

      userService
        .getUsers({ role: 'STUDENT', pageSize: 100 })
        .then((res) => {
          if (!active) return;
          const items = Array.isArray(res) ? res : (res?.items || res?.data || []);
          const found = items.find((u) => (u.userId || u.id) === studentId);
          if (found?.campusId) {
            setResolvedCampusId(found.campusId);
          } else {
            setResolvedCampusId(null);
          }
        })
        .catch(() => {
          if (active) setResolvedCampusId(null);
        });
    } else {
      setResolvedCampusId(null);
    }

    return () => { active = false; };
  }, [directCampusId, isParent, studentId, selectedChild?.school]);

  const studentCampusId = resolvedCampusId;

  const [selectedPlan, setSelectedPlan] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activePaymentData, setActivePaymentData] = useState(null);
  const [isPaid, setIsPaid] = useState(false);
  const [tuitionStatus, setTuitionStatus] = useState(null);
  const [transactionHistory, setTransactionHistory] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const receiptView = getPaymentStatusView(selectedReceipt?.status);
  const [resumingOrder, setResumingOrder] = useState(null);
  const resumeBusy = useRef(false);
  const tuitionRequest = useRef(0);
  const [dbCourses, setDbCourses] = useState([]);
  const [activeTerms, setActiveTerms] = useState([]);
  const [courseQuotesMap, setCourseQuotesMap] = useState(() => new Map());
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [goalScore, setGoalScore] = useState(() =>
    clampTargetScore(selectedChild?.targetScore ?? currentUser?.targetScore, 850)
  );
  const [expandedQuoteCourseId, setExpandedQuoteCourseId] = useState('');

  useEffect(() => {
    const candidate = selectedChild?.targetScore ?? currentUser?.targetScore;
    if (candidate) {
      setGoalScore(clampTargetScore(candidate, 850));
    }
  }, [selectedChild?.targetScore, currentUser?.targetScore]);

  const loadCampusTermsAndCourses = useCallback(async () => {
    setCoursesLoading(true);
    try {
      const courseParams = studentCampusId
        ? { campusId: studentCampusId, isActive: true }
        : { isActive: true };
      const termParams = studentCampusId
        ? { campusId: studentCampusId }
        : {};

      const [termsRes, coursesRes, quotesRes] = await Promise.all([
        practiceService.getAcademicTerms(termParams).catch(() => []),
        practiceService.getCourses(courseParams).catch(() => []),
        studentId ? paymentService.getCourseQuotes(studentId, studentCampusId).catch(() => []) : Promise.resolve([])
      ]);

      const rawTerms = Array.isArray(termsRes) ? termsRes : [];
      const termsArr = rawTerms
        .filter((t) => t?.isActive !== false && !['COMPLETED', 'ARCHIVED'].includes(String(t?.status || '').toUpperCase()))
        .sort((a, b) => Number(a?.termOrder || 0) - Number(b?.termOrder || 0));
      let coursesArr = Array.isArray(coursesRes) ? coursesRes : [];

      // Nếu tài khoản chưa có campusId hoặc cơ sở chưa tạo khóa riêng, kiểm tra khóa chung đang active
      if (coursesArr.length === 0 && !studentCampusId) {
        const allCourses = await practiceService.getCourses({ isActive: true }).catch(() => []);
        coursesArr = Array.isArray(allCourses) ? allCourses : [];
      }

      const nextQuoteMap = new Map();
      (Array.isArray(quotesRes) ? quotesRes : []).forEach((q) => {
        if (q?.courseId) nextQuoteMap.set(String(q.courseId), q);
      });

      const isClosedCourse = (c) => {
        const q = nextQuoteMap.get(String(c?.courseId));
        return Boolean(q?.isEnrollmentClosed) ||
          (c?.progressOverridePct != null && Number(c.progressOverridePct) > Number(c?.maxEnrollmentProgressPct || 30));
      };
      coursesArr = [...coursesArr].sort((a, b) => Number(isClosedCourse(a)) - Number(isClosedCourse(b)));

      setActiveTerms(termsArr);
      setDbCourses(coursesArr);
      setCourseQuotesMap(nextQuoteMap);
      if (coursesArr.length > 0) {
        const defaultCourse =
          coursesArr.find((c) => !nextQuoteMap.get(String(c.courseId))?.isEnrollmentClosed) ||
          coursesArr[0];
        setSelectedPlan((prev) =>
          coursesArr.some((c) => c.courseId === prev) ? prev : defaultCourse.courseId
        );
      }
    } finally {
      setCoursesLoading(false);
    }
  }, [studentCampusId, studentId]);

  useEffect(() => {
    loadCampusTermsAndCourses();
  }, [loadCampusTermsAndCourses]);

  // Chuẩn hóa danh sách Học phí theo đợt (2 đợt: Đợt 1 & Đợt 2) trực tiếp từ Database (Zero Hardcode)
  const resolvedPackages = useMemo(() => {
    const standardFeatures = [
      'Bài đánh giá năng lực đầu vào 30 câu theo 4 mảng kiến thức',
      'Xếp lớp phù hợp năng lực đầu vào tại cơ sở',
      'Lộ trình học cá nhân hóa và kho bài giảng luyện thi ĐGNL',
      'Gia sư AI hỗ trợ gợi ý cách giải từng bước',
      'Thi thử 120 câu chuẩn cấu trúc ĐHQG-HCM và sổ tay ôn tập lỗi sai'
    ];

    return dbCourses.map((c, idx) => {
      const quote = courseQuotesMap.get(String(c.courseId));
      const isClosedByQuote = Boolean(quote?.isEnrollmentClosed) ||
        (c.progressOverridePct != null && Number(c.progressOverridePct) > Number(c.maxEnrollmentProgressPct || 30));
      const matchedTerm = isClosedByQuote
        ? null
        : (activeTerms.find((t) => Number(t.termOrder) === idx + 1) || activeTerms[idx] || null);
      const dotNumber = matchedTerm?.termOrder || idx + 1;
      const dateRangeText =
        matchedTerm?.startDate && matchedTerm?.endDate
          ? `Thời gian: ${matchedTerm.startDate} → ${matchedTerm.endDate}`
          : isClosedByQuote
            ? 'Khóa khai giảng đợt trước • Đã qua hạn ghép ngang'
            : `Thời lượng ${c.durationWeeks || 14} tuần học tập`;

      const basePkg = {
        id: c.courseId,
        courseId: c.courseId,
        termId: matchedTerm?.termId || null,
        code: c.code,
        name: c.name,
        planType: c.planType || `TERM_${dotNumber}`,
        durationWeeks: c.durationWeeks || 14,
        maxClassSize: c.maxClassSize || 20,
        price: Number(c.tuitionFee || 0),
        totalSessions: c.totalSessions || 40,
        pricePerSession: c.pricePerSession || 300000,
        maxEnrollmentProgressPct: c.maxEnrollmentProgressPct || 30,
        progressOverridePct: c.progressOverridePct ?? null,
        totalClassesCount: c.totalClassesCount || 0,
        badge: isClosedByQuote ? 'Khóa trước' : `Đợt ${dotNumber}`,
        isPopular: !isClosedByQuote && dotNumber === 1,
        highlightColor: isClosedByQuote
          ? 'from-rose-600 to-rose-700'
          : dotNumber === 1 ? 'from-blue-600 to-indigo-600' : 'from-indigo-600 to-purple-600',
        description: `${dateRangeText} • Trần sĩ số chuẩn tối đa ${c.maxClassSize || 20} học sinh/lớp.`,
        features: standardFeatures
      };
      return mergeCourseWithQuote(basePkg, quote);
    });
  }, [dbCourses, activeTerms, courseQuotesMap]);

  // Nạp dữ liệu học phí và lịch sử thanh toán thực tế từ Database Backend
  const loadTuitionAndHistory = useCallback(async () => {
    const request = ++tuitionRequest.current;
    if (!studentId) return;
    setIsSyncing(true);
    try {
      const statusRes = await paymentService.getStudentTuitionStatus(studentId, { throwOnError: true });
      if (request !== tuitionRequest.current) return;
      if (statusRes) {
        setTuitionStatus(statusRes);

        const history = Array.isArray(statusRes.payments) && statusRes.payments.length > 0
          ? statusRes.payments : await paymentService.getStudentPayments(studentId);
        const refreshed = await refreshPendingPayments(history, (orderCode) => paymentService.getPaymentStatus(orderCode), studentId);
        if (request !== tuitionRequest.current) return;
        setTransactionHistory(refreshed);
        setSelectedReceipt((previous) => previous
          ? refreshed.find((item) => previous.paymentId ? item.paymentId === previous.paymentId : String(item.orderCode) === String(previous.orderCode)) || previous
          : null);
        const paid = statusRes.isPaid === true;
        setIsPaid(paid);
        setTuitionPaid(studentId, paid);
      }
    } catch (err) {
      console.warn('[TuitionPaymentView] Không thể đồng bộ trạng thái thanh toán từ server:', err);
    } finally {
      if (request === tuitionRequest.current) setIsSyncing(false);
    }
  }, [studentId]);

  useEffect(() => {
    setIsPaid(false);
    setTuitionStatus(null);
    setTransactionHistory([]);
    setSelectedReceipt(null);
    loadTuitionAndHistory();

    const handleTuitionPaid = (event) => {
      if (!studentId || event.detail?.studentId === studentId) {
        loadTuitionAndHistory();
      }
    };
    window.addEventListener('veval:tuition-paid', handleTuitionPaid);
    return () => {
      tuitionRequest.current++;
      window.removeEventListener('veval:tuition-paid', handleTuitionPaid);
    };
  }, [studentId, loadTuitionAndHistory]);

  const handleCreatePayment = async (pkg) => {
    if (!studentId) { notifyError('Chưa xác định được tài khoản học sinh để thanh toán.'); return; }
    if (pkg?.isEnrollmentClosed) {
      notifyError(pkg.blockReason || 'Khóa học đã vượt ngưỡng tiến độ tuyển sinh 30%.');
      return;
    }
    if (isLoading || resumeBusy.current || onBeforePayment?.() === false) return;
    setIsLoading(true);
    try {
      const parentId = isParent ? (currentUser?.id || currentUser?.userId) : studentId;
      const safeGoalScore = clampTargetScore(goalScore, 850);

      const payload = {
        studentId,
        parentId,
        courseId: pkg.courseId,
        termId: pkg.termId || undefined,
        targetScore: safeGoalScore,
        returnUrl: window.location.origin + '/payment/success',
        cancelUrl: window.location.origin + '/payment/cancel'
      };

      const result = await paymentService.createPaymentLink(payload);

      setActivePaymentData({
        orderCode: result.orderCode,
        checkoutUrl: result.checkoutUrl,
        amount: result.amount ?? pkg.finalAmount ?? pkg.price,
        courseName: pkg.name,
        studentName: isParent
          ? (selectedChild?.studentName || 'Học viên')
          : (currentUser?.fullName || 'Học viên V-Eval'),
        durationWeeks: pkg.durationWeeks,
        payableSessions: result.payableSessions ?? pkg.payableSessions,
        exemptSessions: result.exemptSessions ?? pkg.exemptSessions,
        makeupSessions: result.makeupSessions ?? pkg.makeupSessions,
        targetScore: safeGoalScore
      });

      setIsModalOpen(true);
    } catch (err) {
      console.error('Error creating payment link:', err);
      const errMsg = err?.data?.detail || err?.data?.message || err?.message || 'Không thể tạo link PayOS. Vui lòng thử lại!';
      notifyError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResumePayment = async (transaction) => {
    if (resumeBusy.current || isLoading) return;
    if (onBeforePayment?.() === false) { setSelectedReceipt(null); return; }
    resumeBusy.current = true;
    setResumingOrder(transaction.orderCode);
    try {
      const latest = await paymentService.getPaymentStatus(transaction.orderCode);
      const signedIn = tokenStorage.getUser();
      if ((signedIn?.userId || signedIn?.id || signedIn?.studentId) !== (currentUser?.userId || currentUser?.id || currentUser?.studentId)) return;
      const result = getPaymentContinuation(transaction, latest, studentId);
      const matches = (item) => transaction.paymentId ? item.paymentId === transaction.paymentId : String(item.orderCode) === String(transaction.orderCode);
      setTransactionHistory((items) => items.map((item) => matches(item) ? result.payment : item));
      setSelectedReceipt((previous) => previous && matches(previous) ? result.payment : previous);
      if (result.kind === 'success') {
        await handlePaymentSuccess(result.payment);
      } else if (result.kind === 'unavailable') {
        if (getPaymentStatusView(result.payment.status).kind === 'failed') toast.error(result.message);
        else toast.warning(result.message);
      } else {
        setSelectedReceipt(null);
        setActivePaymentData({
          orderCode: result.payment.orderCode,
          checkoutUrl: result.payment.checkoutUrl,
          amount: result.payment.amount,
          courseName: result.payment.courseName,
          studentName: currentUser?.fullName || 'Học viên V-Eval',
          durationWeeks: resolvedPackages.find((plan) => plan.courseId === result.payment.courseId)?.durationWeeks
        });
        setIsModalOpen(true);
      }
    } catch (error) {
      toast.error(error.message || 'Chưa thể tiếp tục thanh toán. Vui lòng thử lại.');
    } finally {
      resumeBusy.current = false;
      setResumingOrder(null);
    }
  };

  const handlePaymentSuccess = async (paymentInfo) => {
    toast.success('Thanh toán thành công! Học phí của bạn đã được xác nhận.');

    // Nạp lại dữ liệu thực tế từ database
    await loadTuitionAndHistory();

  };

  const handlePaymentFailure = (paymentInfo) => {
    const view = getPaymentStatusView(paymentInfo.status);
    if (view.kind === 'failed') toast.error('Thanh toán không thành công. Vui lòng kiểm tra lại hoặc tạo thanh toán mới.');
    else toast.warning(view.title + '. Bạn có thể tạo thanh toán mới tại trang học phí.');
    setTransactionHistory((items) => items.map((item) => String(item.orderCode) === String(paymentInfo.orderCode) ? { ...item, ...paymentInfo } : item));
    void loadTuitionAndHistory();
  };

  // 6 Quyền lợi & Phân hệ được mở khóa hoàn toàn
  const unlockedPerks = [
    {
      id: 'roadmap',
      title: 'Lộ Trình Cá Nhân Thích Ứng',
      desc: 'Mở khóa 100% các chặng học theo năng lực thực tế, phân bổ dạng bài theo điểm thi đầu vào.',
      icon: Network,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
      action: isParent ? undefined : onNavigateRoadmap,
      actionLabel: isParent ? 'Đã Mở Khóa' : 'Vào Lộ Trình'
    },
    {
      id: 'curriculum',
      title: 'Bài Giảng Chuyên Đề & Video',
      desc: 'Học đầy đủ bài giảng của lớp học phần và lộ trình cá nhân.',
      icon: BookOpen,
      color: 'text-slate-700 bg-slate-100 border-slate-200',
      action: isParent ? undefined : onNavigateRoadmap,
      actionLabel: isParent ? 'Đã Mở Khóa' : 'Xem Bài Học'
    },
    {
      id: 'adaptive',
      title: 'Kho Luyện Tập Thích Ứng',
      desc: 'Sinh câu hỏi bám sát năng lực hiện tại và cập nhật tiến độ liên tục.',
      icon: Zap,
      color: 'text-slate-700 bg-slate-100 border-slate-200',
      action: isParent ? undefined : (onNavigateAdaptive || onNavigateRoadmap),
      actionLabel: isParent ? 'Đã Mở Khóa' : 'Luyện Tập'
    },
    {
      id: 'ai_tutor',
      title: 'Gia Sư AI Gợi Mở',
      desc: isParent ? 'Gia sư AI gợi ý từng bước khi con gặp bài khó.' : 'Gia sư AI gợi ý từng bước khi bạn gặp bài khó.',
      icon: MessageSquare,
      color: 'text-slate-700 bg-slate-100 border-slate-200',
      action: isParent ? undefined : onNavigateAiTutor,
      actionLabel: isParent ? 'Đã Mở Khóa' : 'Hỏi Gia Sư AI'
    },
    {
      id: 'schedule',
      title: 'Thời Khóa Biểu & Điểm Danh',
      desc: 'Tra cứu lịch học định kỳ, lịch bù/dạy thay và chuyên cần tại cơ sở.',
      icon: Calendar,
      color: 'text-slate-700 bg-slate-100 border-slate-200',
      action: isParent ? undefined : onNavigateSchedule,
      actionLabel: isParent ? 'Đã Mở Khóa' : 'Xem Lịch Học'
    },
    {
      id: 'live',
      title: 'Lớp Học Phần & Giáo Viên',
      desc: 'Học tập theo nhóm nhỏ cùng giảng viên phụ trách tại cơ sở.',
      icon: Users,
      color: 'text-slate-700 bg-slate-100 border-slate-200',
      action: isParent ? undefined : onNavigateLive,
      actionLabel: isParent ? 'Đã Mở Khóa' : 'Vào Lớp Học'
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in w-full pb-16">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 rounded-3xl p-6 lg:p-8 text-white border border-blue-800/60 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-2.5">
            <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
            <span>Học Phí &amp; Đăng Ký Đợt Học</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Nộp Học Phí &amp; Kích Hoạt Lộ Trình
          </h1>
          <p className="text-xs sm:text-sm text-blue-200/80 mt-1.5 max-w-2xl leading-relaxed">
            Quét mã QR ngân hàng để thanh toán trực tuyến. Khóa học được kích hoạt tự động ngay sau khi giao dịch thành công.
          </p>
          {isParent && childrenList.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-white/10">
              <span className="text-xs text-slate-300 font-bold">Chọn con để nộp học phí:</span>
              {childrenList.map((c, idx) => {
                const cId = c.studentId || c.id;
                const isCur = (selectedChild?.studentId || selectedChild?.id) === cId;
                return (
                  <button
                    key={cId || idx}
                    type="button"
                    onClick={() => {
                      setSelectedChild(c);
                      if (cId) onSelectChildId?.(cId);
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      isCur
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {c.studentName || `Con ${idx + 1}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              loadTuitionAndHistory();
              loadCampusTermsAndCourses();
            }}
            disabled={isSyncing || coursesLoading}
            className="bg-white/10 hover:bg-white/15 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 text-xs text-white font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-cyan-300' : 'text-slate-300'}`} />
            <span>{isSyncing ? 'Đang làm mới...' : 'Làm mới'}</span>
          </button>

          <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20 text-xs text-white space-y-1 shrink-0">
            <div className="flex items-center gap-2 text-cyan-300 font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Thanh toán chuyển khoản QR</span>
            </div>
            <div className="text-blue-100/90 text-[11px]">
              Tự động kích hoạt ngay khi hoàn tất
            </div>
          </div>
        </div>
      </div>

      {/* Tuition Active Status Card & Quick Navigation */}
      <div className={`p-5 rounded-3xl border shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
        isPaid 
          ? 'bg-linear-to-r from-emerald-50 via-teal-50 to-white border-emerald-200 text-emerald-950' 
          : 'bg-linear-to-r from-amber-50 via-orange-50 to-white border-amber-200 text-amber-950'
      }`}>
        <div className="flex items-start gap-3.5">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
            isPaid ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
          }`}>
            {isPaid ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase">
                {isPaid ? 'Trạng Thái Khóa Học: Đã Kích Hoạt (Đã Đóng Học Phí)' : 'Cần kích hoạt khóa học để xem nội dung'}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                isPaid ? 'bg-emerald-200 text-emerald-900 border-emerald-300' : 'bg-amber-200 text-amber-900 border-amber-300'
              }`}>
                {isPaid ? 'Toàn Quyền Truy Cập' : 'Cần Kích Hoạt'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-2xl font-medium">
              {isPaid 
                ? 'Tài khoản của bạn đã được mở khóa toàn bộ bài giảng chi tiết, video lý thuyết và bài tập củng cố của Lớp học chung & Lộ trình cá nhân.' 
                : 'Chọn đợt học phù hợp (Đợt 1 hoặc Đợt 2) bên dưới và hoàn tất thanh toán để mở khóa bài giảng, bài tập và lộ trình học cá nhân.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 w-full md:w-auto">
          {onNavigateRoadmap && isPaid && (
            <button
              type="button"
              onClick={onNavigateRoadmap}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Network className="w-4 h-4" />
              <span>Đến Lộ Trình Học Tập</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

        </div>
      </div>

      {/* NẾU ĐÃ THANH TOÁN: Hiển thị Thẻ Gói Đang Kích Hoạt & 6 Phân Hệ Đã Mở Khóa */}
      {(
        <div className="space-y-6">
          {/* Active Course Card */}
          {isPaid && <div className="bg-gradient-to-r from-blue-50/70 via-white to-white text-slate-900 rounded-2xl p-6 border border-blue-200/80 border-l-4 border-l-blue-600 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    Đợt học đang kích hoạt
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {tuitionStatus?.courseName || 'Khóa Luyện Thi Đánh Giá Năng Lực'}
                </h2>
              </div>

              {onNavigateRoadmap && (
                <button
                  type="button"
                  onClick={onNavigateRoadmap}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm shadow-blue-600/20 transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <span>Vào lộ trình học</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <span className="text-slate-500 text-[11px] block">Thời hạn khóa học</span>
                <span className="text-sm font-bold text-blue-700 mt-0.5 block">
                  {tuitionStatus?.durationWeeks || 12} tuần học tập
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  {tuitionStatus?.startDate ? `Từ ${tuitionStatus.startDate}` : 'Bắt đầu ngay'} {tuitionStatus?.endDate ? `đến ${tuitionStatus.endDate}` : ''}
                </span>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/90">
                <span className="text-slate-500 text-[11px] block">Lớp học tại cơ sở</span>
                <span className="text-sm font-bold text-slate-900 mt-0.5 block truncate">
                  {tuitionStatus?.assignedClassName || 'Lớp Luyện Thi ĐGNL'}
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Đã đồng bộ lịch học và điểm danh
                </span>
              </div>
            </div>
          </div>

          }
          {/* Membership benefits remain visible before payment. */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Quyền lợi trong đợt học
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${isPaid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {isPaid ? 'Đã mở khóa đầy đủ' : 'Thanh toán để mở khóa'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {unlockedPerks.map((perk) => {
                const IconComponent = perk.icon;
                return (
                  <div 
                    key={perk.id}
                    className="p-4 rounded-xl bg-slate-50/60 border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/20 transition-all flex flex-col justify-between gap-3 group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center border border-blue-100 bg-blue-50/80 text-blue-600 shrink-0">
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                          {perk.title}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {perk.desc}
                      </p>
                    </div>

                    {isPaid && perk.action && (
                      <button
                        type="button"
                        onClick={perk.action}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer pt-1"
                      >
                        <span>{perk.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Active Academic Terms & Courses Grid (Đồng bộ trực tiếp từ AcademicTerms & Courses của cơ sở) */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            {isPaid ? 'Đăng Ký Khóa Học Đợt Tiếp Theo' : 'Chọn Mục Tiêu & Đăng Ký Khóa Học'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
            Hệ thống tự động giảm học phí cho những phần bạn đã nắm vững và gợi ý lớp học phù hợp nhất với trình độ hiện tại.
          </p>
        </div>

        {/* Target Score Setup Bar */}
        <div className="w-full bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/70 border border-indigo-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wide text-indigo-900">
                Điểm mục tiêu bạn muốn đạt trong kỳ thi ĐGNL
              </div>
              <p className="text-xs text-slate-600 mt-0.5 font-medium">
                {formatTargetScoreGoalNote(goalScore)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              {TARGET_SCORE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGoalScore(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    Number(goalScore) === preset
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-indigo-200">
              <input
                type="number"
                min={400}
                max={1200}
                step={10}
                value={goalScore}
                onChange={(e) => setGoalScore(e.target.value)}
                onBlur={() => setGoalScore((prev) => clampTargetScore(prev, 850))}
                className="w-16 text-sm font-black text-indigo-700 text-center outline-none"
                aria-label="Mục tiêu điểm V-ACT"
              />
              <span className="text-[11px] font-bold text-slate-500">/ 1200</span>
            </div>
          </div>
        </div>

        {/* Active Academic Term Schedule Strip */}
        {activeTerms.length > 0 && (
          <div className="w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-700">
                Lịch các đợt học đang mở ({activeTerms.length} đợt)
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Đang nhận đăng ký
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeTerms.map((t, idx) => {
                const isOngoing = String(t.status || '').toUpperCase() === 'ONGOING';
                const formatShortDate = (d) => {
                  if (!d) return '';
                  const parts = String(d).split('-');
                  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : d;
                };
                return (
                  <div
                    key={t.termId || idx}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {t.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {formatShortDate(t.startDate)} – {formatShortDate(t.endDate)}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold shrink-0 border ${
                        isOngoing
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {isOngoing ? 'Đang học' : 'Sắp mở'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {coursesLoading ? (
          <div className="py-12 text-center text-xs font-bold text-slate-500 animate-pulse">
            Đang tải danh sách đợt học và khóa học của cơ sở...
          </div>
        ) : resolvedPackages.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-sm font-extrabold text-slate-800">
              Cơ sở hiện chưa mở khóa học nào cho đợt tuyển sinh này
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Vui lòng liên hệ Quản lý cơ sở để biết lịch khai giảng Đợt 1 / Đợt 2 tiếp theo.
            </p>
          </div>
        ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            resolvedPackages.length === 1
              ? 'max-w-lg mx-auto'
              : resolvedPackages.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-3'
          }`}
        >
          {resolvedPackages.map((pkg) => {
            const isSelected = selectedPlan === pkg.id;
            const formattedPrice = formatVnd(pkg.isEnrollmentClosed ? pkg.originalAmount : pkg.finalAmount);
            const formattedOriginal = formatVnd(pkg.originalAmount);
            const hasDiscount = !pkg.isEnrollmentClosed && pkg.discountAmount > 0;
            const isExpandedSkills = expandedQuoteCourseId === pkg.id;

            return (
              <div 
                key={pkg.id}
                onClick={() => setSelectedPlan(pkg.id)}
                className={`rounded-3xl p-6 sm:p-7 transition-all flex flex-col justify-between relative cursor-pointer ${
                  pkg.isEnrollmentClosed
                    ? 'bg-slate-50/90 border-2 border-rose-200 shadow-xs'
                    : isSelected
                      ? 'bg-white border-2 border-blue-600 shadow-xl shadow-blue-500/10'
                      : pkg.isPopular 
                        ? 'bg-white border-2 border-blue-500/70 shadow-lg shadow-blue-500/10' 
                        : 'bg-white border border-slate-200/90 shadow-sm hover:border-slate-300'
                }`}
              >
                {/* Popular Badge */}
                {pkg.badge && (
                  <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm bg-gradient-to-r ${pkg.isEnrollmentClosed ? 'from-rose-600 to-rose-700' : pkg.highlightColor}`}>
                    {pkg.isEnrollmentClosed ? `${pkg.badge} • Đã ngừng nhận đăng ký` : pkg.badge}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {pkg.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {pkg.description}
                    </p>
                  </div>

                  {/* Course Progress vs 30% Enrollment Gate */}
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-bold gap-2">
                      <span className="text-slate-600">Tình trạng khóa học:</span>
                      <span className={pkg.isEnrollmentClosed ? 'text-rose-700' : 'text-emerald-700'}>
                        {pkg.isEnrollmentClosed
                          ? `Đã học ${pkg.courseProgressPct}% • Đã ngừng nhận đăng ký`
                          : pkg.courseProgressPct > 0
                            ? `Đã học ${pkg.courseProgressPct}% • Còn nhận đăng ký`
                            : 'Khóa mới (Chưa khai giảng)'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pkg.isEnrollmentClosed ? 'bg-rose-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, Math.round(pkg.courseProgressPct))}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    {hasDiscount && (
                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span className="line-through text-slate-400 font-semibold">{formattedOriginal}</span>
                        {pkg.exemptSessions > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                            Giảm {pkg.exemptSessions} buổi bạn đã nắm vững
                          </span>
                        ) : pkg.passedSessions > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-extrabold text-[10px]">
                            Tính theo {pkg.remainingSessions} buổi còn lại của khóa
                          </span>
                        ) : null}
                      </div>
                    )}
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className={`text-2xl sm:text-3xl font-black ${pkg.isEnrollmentClosed ? 'text-slate-400' : 'text-slate-900'}`}>
                        {formattedPrice}
                      </span>
                      <span className="text-xs text-slate-500 font-semibold">
                        / {pkg.isEnrollmentClosed ? pkg.totalSessions : pkg.payableSessions} buổi ({pkg.durationWeeks} tuần)
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Skill Quote Breakdown or Late-Enrollment Block */}
                  {pkg.isEnrollmentClosed ? (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
                      <div className="flex items-start gap-2 font-bold">
                        <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>
                          Khóa này đã học quá {pkg.maxEnrollmentProgressPct}% chương trình nên tạm đóng nhận học viên mới để bạn không bị hổng kiến thức.
                        </span>
                      </div>
                      {pkg.suggestedCourse && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPlan(pkg.suggestedCourse.courseId);
                            notifySuccess(`Đã chuyển sang "${pkg.suggestedCourse.name}".`);
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-white border border-rose-300 hover:bg-rose-100 text-rose-800 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Chuyển sang {pkg.suggestedCourse.name}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-1.5 text-xs">
                      <div className="font-extrabold text-blue-950 flex items-center justify-between">
                        <span>Chi tiết học phí của bạn:</span>
                        <span className="text-blue-700">{formatVnd(pkg.unitPrice)}/buổi</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Số buổi học còn lại:</span>
                        <span className="font-bold text-slate-800">{pkg.remainingSessions} / {pkg.totalSessions} buổi</span>
                      </div>
                      <div className={`flex justify-between ${pkg.exemptSessions > 0 ? 'text-emerald-700' : 'text-slate-500'}`}>
                        <span>Giảm buổi bạn đã nắm vững (≥ 85%):</span>
                        <span className="font-bold">
                          {pkg.exemptSessions > 0
                            ? `−${pkg.exemptSessions} buổi (−${formatVnd(pkg.exemptSessions * pkg.unitPrice)})`
                            : '0 buổi'}
                        </span>
                      </div>
                      {pkg.makeupSessions > 0 && (
                        <div className="flex justify-between text-amber-700">
                          <span>Buổi học bù phần còn yếu:</span>
                          <span className="font-bold">+{pkg.makeupSessions} buổi (+{formatVnd(pkg.makeupSessions * pkg.unitPrice)})</span>
                        </div>
                      )}
                      {pkg.exemptSkills.length > 0 && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedQuoteCourseId(isExpandedSkills ? '' : pkg.id);
                            }}
                            className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                          >
                            {isExpandedSkills ? 'Ẩn danh sách phần đã vững' : `Xem ${pkg.exemptSkills.length} phần kiến thức bạn được miễn học lại`}
                          </button>
                          {isExpandedSkills && (
                            <div className="mt-2 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                              {pkg.exemptSkills.map((sk) => (
                                <span key={sk.skillId} className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  {sk.skillName} ({Math.round(sk.masteryScore * 100)}%)
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {pkg.placementPreview && (
                        <div className="pt-1.5 mt-1 border-t border-blue-200/70 flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-600">Lớp phù hợp với bạn:</span>
                          <span className="font-bold text-indigo-800 text-right">
                            {pkg.placementPreview.candidateClassName || `${pkg.placementPreview.dominantWeakDomainName} • ${pkg.placementPreview.recommendedTierLabel}`}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Features list */}
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Quyền lợi học tập:
                    </div>
                    {pkg.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    type="button"
                    disabled={isLoading || pkg.isEnrollmentClosed}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCreatePayment(pkg);
                    }}
                    className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center justify-center gap-2 ${
                      pkg.isEnrollmentClosed
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : pkg.isPopular 
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/25 cursor-pointer' 
                          : 'bg-slate-900 hover:bg-slate-800 text-white shadow-md cursor-pointer'
                    }`}
                  >
                    {pkg.isEnrollmentClosed ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Khóa Này Đã Ngừng Nhận Đăng Ký</span>
                      </>
                    ) : (
                      <>
                        <span>Xác Nhận Mục Tiêu {clampTargetScore(goalScore)} Điểm &amp; Thanh Toán</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Transaction History Section (Lấy trực tiếp từ Database) */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Lịch Sử Giao Dịch &amp; Biên Lai Học Phí
              </h3>
              <p className="text-xs text-slate-500">
                Thông tin đối soát và biên lai thanh toán học phí của tài khoản
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadTuitionAndHistory}
            disabled={isSyncing}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Tải lại lịch sử</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-y border-slate-100">
              <tr>
                <th className="py-3 px-4">Mã Đơn Hàng</th>
                <th className="py-3 px-4">Khóa Học</th>
                <th className="py-3 px-4">Số Tiền</th>
                <th className="py-3 px-4">Kênh Thanh Toán</th>
                <th className="py-3 px-4">Thời Gian</th>
                <th className="py-3 px-4 text-center">Trạng Thái</th>
                <th className="py-3 px-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactionHistory.length > 0 ? (
                transactionHistory.map((tx, idx) => {
                  const orderCodeDisplay = tx.orderCode ? `#${tx.orderCode}` : (tx.paymentId ? `#${tx.paymentId.slice(0, 8)}` : `#${idx + 1}`);
                  const statusView = getPaymentStatusView(tx.status);
                  const formattedAmount = tx.amount === 0 
                    ? 'Miễn phí' 
                    : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(tx.amount);
                  const formattedDate = tx.paidAt 
                    ? new Date(tx.paidAt).toLocaleString('vi-VN') 
                    : (tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : 'Vừa xong');

                  return (
                    <tr key={tx.paymentId || tx.id || idx} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {orderCodeDisplay}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {tx.courseName || 'Khóa Luyện Thi Đánh Giá Năng Lực'}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-slate-900">
                        {formattedAmount}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {tx.counterAccountBankName || (!tx.method || /payos/i.test(tx.method) ? 'Chuyển khoản QR' : tx.method)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {formattedDate}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border ${statusView.tone}`}>
                          {statusView.success ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          <span>{statusView.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {statusView.kind === 'pending' && tx.orderCode && (
                          <button type="button" onClick={() => handleResumePayment(tx)} disabled={resumingOrder !== null || isLoading}
                            className="mr-2 my-1 inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer disabled:cursor-wait">
                            <CreditCard className="h-3 w-3" />{resumingOrder === tx.orderCode ? 'Đang kiểm tra…' : 'Tiếp tục thanh toán'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(tx)}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-slate-500 font-medium">
                    {isSyncing ? 'Đang làm mới lịch sử giao dịch...' : 'Chưa có giao dịch học phí nào được ghi nhận cho tài khoản này.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PayOS Checkout Modal */}
      <PayOsCheckoutModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paymentData={activePaymentData}
        onPaymentSuccess={handlePaymentSuccess}
        onPaymentFailure={handlePaymentFailure}
        onNavigateRoadmap={onNavigateRoadmap}
      />

      {/* Modal Biên Lai Thu Học Phí (Dạng giấy biên lai thật có đường cắt khoét cung) */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedReceipt(null)}
        >
          <div
            className="max-w-[430px] w-full relative select-text"
            style={{ filter: 'drop-shadow(0 24px 40px rgba(15, 23, 42, 0.35))' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Paper Stub (Compact Header + True transparent semicircular cutout at bottom edges) */}
            <div
              className="rounded-t-2xl px-7 pt-5 pb-5 relative text-center"
              style={{
                background:
                  'radial-gradient(circle 11px at 0% 100%, transparent 10.5px, #FFFDF9 11px) left bottom / 51% 100% no-repeat, radial-gradient(circle 11px at 100% 100%, transparent 10.5px, #FFFDF9 11px) right bottom / 51% 100% no-repeat',
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="absolute top-3.5 right-3.5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700">
                V-Eval Education
              </div>

              <h3 className="mt-1.5 text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-snug px-4">
                {selectedReceipt.courseName || 'Học phí khóa luyện thi ĐGNL'}
              </h3>

              <div className="mt-2.5 flex justify-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    receiptView.success
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : receiptView.kind === 'pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {receiptView.success ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  <span>{receiptView.success ? 'Thanh toán thành công' : receiptView.title}</span>
                </span>
              </div>

              {/* Dashed Tear Line Right Along The Cutout Seam */}
              <div className="absolute left-5 right-5 bottom-0 border-b border-dashed border-slate-300" />
            </div>

            {/* Bottom Paper Body (Taller receipt paper framing the payment details box) */}
            <div
              className="rounded-b-2xl px-7 pt-6 pb-9 space-y-5"
              style={{
                background:
                  'radial-gradient(circle 11px at 0% 0%, transparent 10.5px, #FFFDF9 11px) left top / 51% 100% no-repeat, radial-gradient(circle 11px at 100% 0%, transparent 10.5px, #FFFDF9 11px) right top / 51% 100% no-repeat',
              }}
            >
              {/* Framed Payment Details Box */}
              <div className="rounded-xl border border-slate-200/85 bg-white px-5 py-1.5 divide-y divide-slate-100 text-[13px] shadow-2xs">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Mã đơn</span>
                  <span className="font-mono font-semibold text-slate-900">
                    #{selectedReceipt.orderCode || selectedReceipt.paymentId?.slice(0, 8)}
                  </span>
                </div>

                <div className="py-3 flex items-start justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Học viên</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {isParent ? (selectedChild?.studentName || 'Học viên') : (currentUser?.fullName || 'Học viên V-Eval')}
                  </span>
                </div>

                <div className="py-3 flex items-start justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Đơn vị nhận</span>
                  <span className="font-semibold text-slate-900 text-right">
                    Hệ thống Giáo dục V-Eval
                  </span>
                </div>

                <div className="py-3 flex items-start justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Hình thức</span>
                  <span className="font-medium text-slate-800 text-right">
                    {selectedReceipt.counterAccountBankName || (!selectedReceipt.method || /payos/i.test(selectedReceipt.method) ? 'Chuyển khoản ngân hàng (QR)' : selectedReceipt.method)}
                  </span>
                </div>

                {selectedReceipt.counterAccountName && (
                  <div className="py-3 flex items-start justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Người nộp</span>
                    <span className="font-medium text-slate-800 text-right">
                      {selectedReceipt.counterAccountName}
                    </span>
                  </div>
                )}

                {selectedReceipt.transactionRef && (
                  <div className="py-3 flex items-start justify-between gap-4">
                    <span className="text-slate-500 shrink-0">Mã giao dịch</span>
                    <span className="font-mono text-xs font-medium text-slate-700 text-right">
                      {selectedReceipt.transactionRef}
                    </span>
                  </div>
                )}

                <div className="py-3 flex items-start justify-between gap-4">
                  <span className="text-slate-500 shrink-0">Thời gian</span>
                  <span className="text-slate-700 tabular-nums text-right">
                    {selectedReceipt.paidAt
                      ? new Date(selectedReceipt.paidAt).toLocaleString('vi-VN')
                      : (selectedReceipt.createdAt ? new Date(selectedReceipt.createdAt).toLocaleString('vi-VN') : 'Chưa xác nhận')}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-4">
                  <span className="font-semibold text-slate-700 shrink-0">
                    {receiptView.success ? 'Số tiền đã nộp' : 'Số tiền'}
                  </span>
                  <span className="text-base font-extrabold text-pink-600 tabular-nums text-right">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(selectedReceipt.amount || 0)}
                  </span>
                </div>
              </div>

              {receiptView.kind === 'pending' && selectedReceipt.orderCode && (
                <button
                  type="button"
                  onClick={() => handleResumePayment(selectedReceipt)}
                  disabled={resumingOrder !== null || isLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer disabled:cursor-wait"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>{resumingOrder === selectedReceipt.orderCode ? 'Đang kiểm tra…' : 'Tiếp tục thanh toán'}</span>
                </button>
              )}

              <p className="text-[11px] text-slate-400 text-center pt-2">
                Chứng từ điện tử xác nhận đóng học phí tại V-Eval
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
