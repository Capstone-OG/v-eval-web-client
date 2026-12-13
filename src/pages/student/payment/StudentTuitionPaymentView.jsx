import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowRight,
  FileText,
  RefreshCw,
  Eye,
  Calendar,
  BookOpen,
  ChevronDown,
  Target,
  X,
  Lock
} from 'lucide-react';
import PayOsCheckoutModal from '../../../components/modals/PayOsCheckoutModal.jsx';
import paymentService from '../../../services/paymentService.js';
import { getPaymentStatusView, refreshPendingPayments, getPaymentContinuation } from '../../../utils/paymentStatus.js';
import { useToast } from '../../../context/ToastContext.jsx';
import { practiceService } from '../../../services/practiceService.js';
import { userService } from '../../../services/userService.js';
import { tokenStorage } from '../../../services/apiClient.js';
import { setTuitionPaid } from '../../../components/curriculum/curriculumAccess.js';
import { formatCompactClassLabel } from '../../../utils/parentDashboardAnalytics.js';
import {
  clampTargetScore,
  getCourseProgressLabel,
  isCourseExpired,
  computeCoursePriceBreakdown,
  formatVnd,
  isPendingTransactionAmountCurrent,
  mergeCourseWithQuote,
  resolveCoursePaymentLink
} from '../../../utils/tuitionFlow2.js';

function formatShortVnDate(raw) {
  if (!raw) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(raw);
}

export default function StudentTuitionPaymentView({
  currentUser,
  onBeforePayment,
  isParent = false,
  activeChild = null,
  childrenList = [],
  onSelectChildId,
  onNavigateRoadmap,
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
  const [showOtherCourses, setShowOtherCourses] = useState(false);
  const [goalScore, setGoalScore] = useState(() =>
    clampTargetScore(selectedChild?.targetScore ?? currentUser?.targetScore, 850)
  );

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
      const durationWeeks = Number(c.durationWeeks || 14);
      const progressPctForTime = Number(quote?.courseProgressPct ?? c.progressOverridePct ?? 0);
      const elapsedWeeks = Math.min(durationWeeks, Math.max(0, Math.round((durationWeeks * progressPctForTime) / 100)));
      const formatShortDateVn = (raw) => {
        if (!raw) return '';
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw));
        return match ? `${match[3]}/${match[2]}/${match[1]}` : String(raw);
      };
      const termStart = formatShortDateVn(quote?.startDate || matchedTerm?.startDate);
      const termEnd = formatShortDateVn(quote?.endDate || matchedTerm?.endDate);
      const dateRangeText =
        termStart && termEnd
          ? `Thời gian: ${termStart} → ${termEnd}`
          : isClosedByQuote
            ? `Thời gian: ${durationWeeks} tuần (đã học ~${elapsedWeeks}/${durationWeeks} tuần)`
            : `Thời gian: ${durationWeeks} tuần học tập`;

      const basePkg = {
        id: c.courseId,
        courseId: c.courseId,
        termId: matchedTerm?.termId || null,
        termStatus: matchedTerm?.status || null,
        startDate: matchedTerm?.startDate || null,
        endDate: matchedTerm?.endDate || null,
        code: c.code,
        name: c.name,
        planType: c.planType || `TERM_${dotNumber}`,
        durationWeeks: c.durationWeeks || 14,
        maxClassSize: c.maxClassSize || 20,
        price: Number(c.tuitionFee || 0),
        totalSessions: c.totalSessions || 40,
        pricePerSession: c.pricePerSession || 10000,
        maxEnrollmentProgressPct: c.maxEnrollmentProgressPct || 30,
        progressOverridePct: c.progressOverridePct ?? null,
        totalClassesCount: c.totalClassesCount || 0,
        badge: isClosedByQuote ? 'Khóa trước' : `Đợt ${dotNumber}`,
        isPopular: !isClosedByQuote && dotNumber === 1,
        highlightColor: isClosedByQuote
          ? 'from-rose-600 to-rose-700'
          : dotNumber === 1 ? 'from-blue-600 to-indigo-600' : 'from-indigo-600 to-purple-600',
        description: dateRangeText,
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
        const confirmedNow = refreshed.some((item) => getPaymentStatusView(item.status).success);
        const latestStatus = confirmedNow && statusRes.isPaid !== true
          ? await paymentService.getStudentTuitionStatus(studentId).catch(() => statusRes)
          : statusRes;
        if (request !== tuitionRequest.current) return;
        setTuitionStatus(latestStatus);
        setTransactionHistory(refreshed);
        setSelectedReceipt((previous) => previous
          ? refreshed.find((item) => previous.paymentId ? item.paymentId === previous.paymentId : String(item.orderCode) === String(previous.orderCode)) || previous
          : null);
        const paid = latestStatus?.isPaid === true || confirmedNow;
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
    setShowOtherCourses(false);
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
    if (isPaid) {
      notifyError('Học viên đã kích hoạt đợt học hiện tại, các đợt học khác đang tạm khóa.');
      return;
    }
    if (isCourseExpired(pkg)) {
      notifyError('Khóa học đã hết hạn, không thể đăng ký hoặc thanh toán.');
      return;
    }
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
        totalSessions: pkg.totalSessions,
        passedSessions: pkg.passedSessions,
        payableSessions: result.payableSessions ?? pkg.payableSessions,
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

  const isTransactionExpired = (transaction) => isCourseExpired(
    resolvedPackages.find((pkg) => transaction?.courseId
      ? String(pkg.courseId).toLowerCase() === String(transaction.courseId).toLowerCase()
      : pkg.name === transaction?.courseName)
  );

  const handleResumePayment = async (transaction) => {
    if (resumeBusy.current || isLoading || coursesLoading) return;
    if (isTransactionExpired(transaction)) {
      notifyError('Khóa học đã hết hạn, không thể tiếp tục thanh toán.');
      return;
    }
    if (isPaid) {
      notifyError('Học viên đã kích hoạt đợt học hiện tại, không thể tiếp tục giao dịch đợt khác.');
      return;
    }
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
          studentName: isParent
            ? (selectedChild?.studentName || 'Học viên')
            : (currentUser?.fullName || 'Học viên V-Eval'),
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

  const activePaidTransaction = useMemo(() => {
    if (!isPaid || !Array.isArray(transactionHistory) || transactionHistory.length === 0) {
      return null;
    }
    const statusCourseId = String(tuitionStatus?.courseId || '').trim().toLowerCase();
    const statusCourseName = String(tuitionStatus?.courseName || '').trim().toLowerCase();
    const successList = transactionHistory.filter((tx) => getPaymentStatusView(tx.status).success);
    if (successList.length === 0) return null;

    return (
      successList.find((tx) => {
        const txId = String(tx.courseId || '').trim().toLowerCase();
        const txName = String(tx.courseName || '').trim().toLowerCase();
        return (statusCourseId && txId && statusCourseId === txId) ||
          (statusCourseName && txName && statusCourseName === txName);
      }) || successList[0]
    );
  }, [isPaid, transactionHistory, tuitionStatus?.courseId, tuitionStatus?.courseName]);

  const compactAssignedClass = formatCompactClassLabel(tuitionStatus?.assignedClassName || '');
  const activeStartDate = formatShortVnDate(tuitionStatus?.startDate);
  const activeEndDate = formatShortVnDate(tuitionStatus?.endDate);
  const activeDateRange = activeStartDate && activeEndDate ? `${activeStartDate} → ${activeEndDate}` : '';

  const linkedPackages = useMemo(
    () =>
      resolvedPackages.map((pkg) => ({
        pkg,
        link: resolveCoursePaymentLink({
          pkg,
          transactionHistory,
          tuitionStatus,
          isPaid
        })
      })),
    [resolvedPackages, transactionHistory, tuitionStatus, isPaid]
  );

  const otherCourses = useMemo(
    () => linkedPackages.filter(({ link }) => link.state !== 'paid'),
    [linkedPackages]
  );

  const formatPlacementClass = (placementPreview) => {
    if (!placementPreview) return null;
    return (
      placementPreview.candidateClassName ||
      `${placementPreview.dominantWeakDomainName} (${
        placementPreview.recommendedTier === 'FOUNDATION'
          ? 'Cơ bản'
          : placementPreview.recommendedTier === 'ACCELERATED'
            ? 'Tăng tốc'
            : 'Nâng cao'
      })`
    );
  };

  const renderChildSelector = () => {
    if (!isParent || childrenList.length <= 1) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Học sinh:</span>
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
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                isCur
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              {c.studentName || `Con ${idx + 1}`}
            </button>
          );
        })}
      </div>
    );
  };

  const renderTransactionHistorySection = () => (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3.5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-extrabold text-slate-900">
            Lịch sử giao dịch &amp; Biên lai
          </h3>
          {transactionHistory.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
              {transactionHistory.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            loadTuitionAndHistory();
            loadCampusTermsAndCourses();
          }}
          disabled={isSyncing || coursesLoading}
          className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing || coursesLoading ? 'animate-spin text-blue-600' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-y border-slate-100">
            <tr>
              <th className="py-2.5 px-3.5">Mã đơn</th>
              <th className="py-2.5 px-3.5">Đợt / Khóa học</th>
              <th className="py-2.5 px-3.5">Số tiền</th>
              <th className="py-2.5 px-3.5">Kênh</th>
              <th className="py-2.5 px-3.5">Thời gian</th>
              <th className="py-2.5 px-3.5 text-center">Trạng thái</th>
              <th className="py-2.5 px-3.5 text-center">Biên lai</th>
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
                const matchedPkg = resolvedPackages.find((p) => {
                  const pId = String(p.courseId || p.id || '').trim().toLowerCase();
                  const txId = String(tx.courseId || '').trim().toLowerCase();
                  if (pId && txId) return pId === txId;
                  return String(p.name || '').trim().toLowerCase() === String(tx.courseName || '').trim().toLowerCase();
                });
                const canResumePending =
                  !isPaid &&
                  statusView.kind === 'pending' &&
                  Boolean(tx.orderCode) &&
                  isPendingTransactionAmountCurrent(tx, matchedPkg);

                return (
                  <tr key={tx.paymentId || tx.id || idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3.5 font-mono font-bold text-slate-800">
                      {orderCodeDisplay}
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-slate-900">
                      {tx.courseName || 'Khóa Luyện Thi Đánh Giá Năng Lực'}
                    </td>
                    <td className="py-3 px-3.5 font-extrabold text-slate-900 tabular-nums">
                      {formattedAmount}
                    </td>
                    <td className="py-3 px-3.5 text-slate-600 font-medium">
                      {tx.counterAccountBankName || (!tx.method || /payos/i.test(tx.method) ? 'Chuyển khoản QR' : tx.method)}
                    </td>
                    <td className="py-3 px-3.5 text-slate-500 tabular-nums">
                      {formattedDate}
                    </td>
                    <td className="py-3 px-3.5 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusView.tone}`}>
                        {statusView.success ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        <span>{statusView.label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-center">
                      {canResumePending && (
                        <button
                          type="button"
                          onClick={() => handleResumePayment(tx)}
                          disabled={resumingOrder !== null || isLoading || coursesLoading || isTransactionExpired(tx)}
                          className="mr-2 my-0.5 inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600 disabled:opacity-50 cursor-pointer disabled:cursor-wait"
                        >
                          <CreditCard className="h-3 w-3" />
                          {resumingOrder === tx.orderCode ? 'Đang kiểm tra…' : 'Thanh toán'}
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
                <td colSpan={7} className="py-7 px-4 text-center text-xs text-slate-500 font-medium">
                  {isSyncing ? 'Đang làm mới lịch sử giao dịch...' : 'Chưa có giao dịch học phí nào được ghi nhận.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-in w-full pb-12">
      {isPaid ? (
        <>
          {/* ================================================================= */}
          {/* CHẾ ĐỘ ĐÃ ĐÓNG HỌC PHÍ — 1 THẺ HIỆN TẠI + BẢNG BIÊN LAI + GẬP GỌN */}
          {/* ================================================================= */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            {isParent && childrenList.length > 1 && (
              <div className="px-5 pt-4">{renderChildSelector()}</div>
            )}

            {/* Top Identity Strip */}
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-50/60 via-white to-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-100/80 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                      {tuitionStatus?.courseName || 'Khóa Luyện Thi Đánh Giá Năng Lực'}
                    </h1>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      <span>Đã kích hoạt</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Đợt học hiện tại đã hoàn tất học phí và mở khóa đầy đủ lộ trình.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                {activePaidTransaction && (
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(activePaidTransaction)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Xem biên lai</span>
                  </button>
                )}

                {onNavigateRoadmap && (
                  <button
                    type="button"
                    onClick={onNavigateRoadmap}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <span>Vào lộ trình</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Bottom 4-Column Full-Width Key-Value Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-100 bg-slate-50/45">
              <div className="px-5 py-3.5 space-y-0.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Học viên
                </span>
                <span className="text-sm font-bold text-slate-900 block truncate">
                  {isParent
                    ? (selectedChild?.studentName || 'Học viên')
                    : (currentUser?.fullName || 'Học viên V-Eval')}
                </span>
                <span className="text-[11px] text-slate-500 block truncate">
                  Trạng thái: Đang theo học
                </span>
              </div>

              <div className="px-5 py-3.5 space-y-0.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Lớp đang học
                </span>
                <span className="text-sm font-bold text-slate-900 block truncate">
                  {compactAssignedClass || 'Lớp ĐGNL'}
                </span>
                <span className="text-[11px] text-slate-500 block truncate">
                  Đã đồng bộ lịch học
                </span>
              </div>

              <div className="px-5 py-3.5 space-y-0.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Thời hạn khóa học
                </span>
                <span className="text-sm font-bold text-slate-900 block">
                  {tuitionStatus?.durationWeeks || 12} tuần
                </span>
                <span className="text-[11px] text-slate-500 block truncate tabular-nums">
                  {activeDateRange || 'Đang diễn ra'}
                </span>
              </div>

              <div className="px-5 py-3.5 space-y-0.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Đã thanh toán
                </span>
                <span className="text-sm font-extrabold text-emerald-700 block tabular-nums">
                  {activePaidTransaction ? formatVnd(activePaidTransaction.amount || 0) : 'Đã xác nhận'}
                </span>
                <span className="text-[11px] text-slate-500 block truncate font-mono">
                  {activePaidTransaction?.orderCode
                    ? `#${activePaidTransaction.orderCode}`
                    : 'Chuyển khoản QR'}
                </span>
              </div>
            </div>
          </div>

          {/* Bảng Lịch sử giao dịch & Biên lai lên ngay trên màn hình chính */}
          {renderTransactionHistorySection()}

          {/* Thanh gập gọn các đợt học khác (mặc định đóng để màn hình sạch tuyệt đối) */}
          {otherCourses.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowOtherCourses((prev) => !prev)}
                aria-expanded={showOtherCourses}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Các đợt học khác tại cơ sở ({otherCourses.length} đợt)</span>
                  <span className="hidden sm:inline text-[11px] font-medium text-slate-400">
                    · Tạm khóa khi đang học đợt hiện tại
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform ${showOtherCourses ? 'rotate-180' : ''}`}
                />
              </button>

              {showOtherCourses && (
                <div className="border-t border-slate-100 p-4 sm:p-5 bg-slate-50/40">
                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      otherCourses.length === 1 ? 'max-w-xl' : 'md:grid-cols-2'
                    }`}
                  >
                    {otherCourses.map(({ pkg, link }) => {
                      const isExpired = isCourseExpired(pkg);
                const isClosed = link.state === 'closed';
                      const periodText = String(pkg.description || '').replace(/^Thời gian:\s*/i, '').trim();
                      const breakdown = computeCoursePriceBreakdown(pkg);
                      const hasDiscount = pkg.discountAmount > 0 && pkg.passedSessions > 0;
                      const placementClass = formatPlacementClass(pkg.placementPreview);

                      return (
                        <div
                          key={pkg.id}
                          className="rounded-2xl p-4 sm:p-5 bg-white border border-slate-200/90 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            {/* Badge trạng thái + Tiến độ */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  isClosed
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                <Lock className="w-3 h-3" />
                                <span>{isExpired ? 'Đã hết hạn' : isClosed ? 'Đã ngừng nhận' : 'Đã khóa'}</span>
                              </span>
                              <span className={`text-[11px] font-semibold ${isClosed ? 'text-rose-600' : 'text-slate-500'}`}>
                                {getCourseProgressLabel(pkg)}
                              </span>
                            </div>

                            {/* Tên đợt, thời gian & thanh tiến độ */}
                            <div className="space-y-1.5">
                              <h4 title={pkg.name} className="text-sm font-bold text-slate-900 leading-snug truncate">
                                {pkg.name}
                              </h4>
                              <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                                <Calendar className={`w-3.5 h-3.5 shrink-0 ${isClosed ? 'text-rose-400' : 'text-blue-500'}`} />
                                <span>{periodText}</span>
                              </p>
                              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isClosed ? 'bg-rose-400' : 'bg-blue-400'}`}
                                  style={{ width: `${Math.min(100, Math.round(pkg.courseProgressPct))}%` }}
                                />
                              </div>
                            </div>

                            {/* Giá & Chi tiết buổi học giống chế độ chưa thanh toán */}
                            {isClosed ? (
                              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80 space-y-1.5 text-xs">
                                <div className="flex items-start gap-1.5 text-rose-700 font-semibold">
                                  <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span>{isExpired ? 'Khóa học đã hết hạn, không thể đăng ký hoặc thanh toán.' : `Đã vượt ngưỡng ${pkg.maxEnrollmentProgressPct}% tiến độ nên tạm đóng nhận học viên mới.`}</span>
                                </div>
                                <div className="text-[11px] text-slate-600 pl-5">
                                  Còn {breakdown.remainingSessions}/{breakdown.totalSessions} buổi · Đơn giá {formatVnd(pkg.unitPrice)}/buổi
                                </div>
                                {pkg.suggestedCourse?.name && (
                                  <div className="text-[11px] text-slate-600 pl-5">
                                    Đề xuất: <strong className="text-blue-700">{pkg.suggestedCourse.name}</strong>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <>
                                <div className="pt-2.5 border-t border-slate-100 space-y-1">
                                  <div className="flex items-baseline gap-1.5 flex-wrap">
                                    <span className="text-xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                                      {formatVnd(pkg.finalAmount)}
                                    </span>
                                    <span className="text-xs text-slate-500 font-medium">
                                      {breakdown.summaryLabel}
                                    </span>
                                  </div>
                                  {hasDiscount ? (
                                    <div className="flex items-center gap-2 text-xs flex-wrap">
                                      <span className="line-through text-slate-400">{formatVnd(pkg.originalAmount)}</span>
                                      <span className="text-emerald-700 font-semibold">
                                        Trừ {pkg.passedSessions} buổi đã qua (−{formatVnd(pkg.discountAmount)})
                                      </span>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-500">
                                      Học phí nguyên khóa ({breakdown.totalSessions} buổi)
                                    </p>
                                  )}
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50/85 border border-slate-200/70 space-y-1.5 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-slate-500">Số buổi học</span>
                                    <span className="font-semibold text-slate-800">
                                      {breakdown.payableSessions} / {breakdown.totalSessions} buổi ({pkg.durationWeeks || 14} tuần)
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-slate-500">Đơn giá / Sĩ số</span>
                                    <span className="font-semibold text-slate-800">
                                      {formatVnd(pkg.unitPrice)}/buổi · ≤{pkg.maxClassSize || 20} HV
                                    </span>
                                  </div>
                                  {placementClass && (
                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                                      <span className="text-slate-500 shrink-0">Lớp dự kiến</span>
                                      <span className="font-bold text-blue-700 truncate">{placementClass}</span>
                                    </div>
                                  )}
                                </div>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled
                            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-not-allowed"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>{isClosed ? 'Đã ngừng nhận đăng ký' : 'Đã khóa (Đang học đợt hiện tại)'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* ================================================================= */}
          {/* CHẾ ĐỘ CHƯA ĐÓNG HỌC PHÍ — BANNER TINH TẾ + 3 THẺ + DẢI QUYỀN LỢI */}
          {/* ================================================================= */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/45 to-white border border-blue-200/75 shadow-2xs p-4 sm:p-5 space-y-3">
            {renderChildSelector()}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/20">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                      {isParent && selectedChild?.studentName
                        ? `Nộp học phí — ${selectedChild.studentName}`
                        : 'Kích hoạt khóa học & Lộ trình cá nhân'}
                    </h1>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                      <Clock className="w-3 h-3" />
                      <span>Chưa kích hoạt</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Thanh toán chuyển khoản VietQR tự động kích hoạt · Khóa đang chạy trừ thẳng buổi đã qua, đóng nhận khi vượt 30%.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-200/80 text-xs font-bold text-blue-700 shadow-2xs">
                  <Target className="w-3.5 h-3.5" />
                  <span>Mục tiêu {goalScore}đ</span>
                </span>

                <button
                  type="button"
                  onClick={() => {
                    loadTuitionAndHistory();
                    loadCampusTermsAndCourses();
                  }}
                  disabled={isSyncing || coursesLoading}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing || coursesLoading ? 'animate-spin text-blue-600' : ''}`} />
                  <span>Làm mới</span>
                </button>
              </div>
            </div>
          </div>

          {coursesLoading ? (
            <div className="py-12 text-center text-xs font-semibold text-slate-500 animate-pulse">
              Đang tải danh sách đợt học của cơ sở...
            </div>
          ) : linkedPackages.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">
                Hiện chưa có đợt học nào đang mở nhận đăng ký
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Vui lòng liên hệ Quản lý cơ sở để biết lịch khai giảng đợt tiếp theo.
              </p>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 ${
                linkedPackages.length === 1
                  ? 'max-w-lg'
                  : linkedPackages.length === 2
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-3'
              }`}
            >
              {linkedPackages.map(({ pkg, link }) => {
                const isExpired = isCourseExpired(pkg);
                const isClosed = link.state === 'closed';
                const isPending = link.state === 'pending';
                const isOpen = link.state === 'open';
                const isSelected = isOpen && selectedPlan === pkg.id;
                const breakdown = computeCoursePriceBreakdown(pkg);
                const hasDiscount = pkg.discountAmount > 0 && pkg.passedSessions > 0;
                const periodText = String(pkg.description || '').replace(/^Thời gian:\s*/i, '').trim();
                const placementClass = formatPlacementClass(pkg.placementPreview);

                return (
                  <div
                    key={pkg.id}
                    onClick={() => {
                      if (isOpen) setSelectedPlan(pkg.id);
                    }}
                    className={`rounded-2xl transition-all flex flex-col justify-between overflow-hidden ${
                      isPending
                        ? 'bg-white border border-amber-300 ring-2 ring-amber-400/15 shadow-sm'
                        : isClosed
                          ? 'bg-slate-50/85 border border-slate-200/80 opacity-85'
                          : isSelected
                            ? 'bg-white border border-blue-500 ring-2 ring-blue-500/15 shadow-md shadow-blue-900/5 cursor-pointer'
                            : 'bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-sm cursor-pointer'
                    }`}
                  >
                    {/* Top subtle accent stripe */}
                    <div
                      className={`h-1 w-full ${
                        isPending
                          ? 'bg-amber-400'
                          : isClosed
                            ? 'bg-rose-300/70'
                            : isSelected
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                              : 'bg-slate-100'
                      }`}
                    />

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3.5">
                        {/* Badge trạng thái + Tiến độ */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                isPending
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : isClosed
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : isSelected
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {isPending ? (
                                <>
                                  <Clock className="w-3 h-3" />
                                  <span>Chờ thanh toán</span>
                                </>
                              ) : isClosed ? (
                                <>
                                  <Lock className="w-3 h-3" />
                                  <span>{isExpired ? 'Đã hết hạn' : 'Đã ngừng nhận'}</span>
                                </>
                              ) : (
                                <span>{pkg.badge}</span>
                              )}
                            </span>

                            {isSelected && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                Đang chọn
                              </span>
                            )}
                          </div>

                          <span className={`text-[11px] font-semibold whitespace-nowrap ${isClosed ? 'text-rose-600' : 'text-slate-500'}`}>
                            {getCourseProgressLabel(pkg)}
                          </span>
                        </div>

                        {/* Tên đợt, thời gian & thanh tiến độ */}
                        <div className="space-y-1.5">
                          <h3 title={pkg.name} className="text-sm font-extrabold text-slate-900 leading-snug truncate">
                            {pkg.name}
                          </h3>
                          <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                            <Calendar className={`w-3.5 h-3.5 shrink-0 ${isClosed ? 'text-rose-400' : 'text-blue-600'}`} />
                            <span>{periodText}</span>
                          </p>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isClosed ? 'bg-rose-400' : 'bg-gradient-to-r from-blue-500 to-indigo-500'}`}
                              style={{ width: `${Math.min(100, Math.round(pkg.courseProgressPct))}%` }}
                            />
                          </div>
                        </div>

                        {/* Giá & Chi tiết buổi học */}
                        {isClosed ? (
                          <>
                            <div className="pt-3 border-t border-slate-200/70 space-y-1">
                              <div className="text-sm font-bold text-slate-500">
                                Khóa học đã đóng tuyển sinh mới
                              </div>
                              <p className="text-xs text-slate-500">
                                Còn {breakdown.remainingSessions}/{breakdown.totalSessions} buổi · Tiến độ {pkg.courseProgressPct}%
                              </p>
                            </div>

                            <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/80 space-y-1.5 text-xs">
                              <div className="flex items-start gap-1.5 text-rose-700 font-semibold">
                                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span>{isExpired ? 'Khóa học đã hết hạn, không thể đăng ký hoặc thanh toán.' : `Vượt ngưỡng ${pkg.maxEnrollmentProgressPct}% tiến độ nên tạm đóng nhận học viên mới.`}</span>
                              </div>
                              {pkg.suggestedCourse?.name && (
                                <div className="text-[11px] text-slate-600 pl-5">
                                  Đề xuất: <strong className="text-blue-700">{pkg.suggestedCourse.name}</strong>
                                </div>
                              )}
                            </div>

                            <div className="p-3.5 rounded-xl bg-white/80 border border-slate-200/70 space-y-2 text-xs text-slate-500">
                              <div className="flex items-center justify-between gap-2">
                                <span>Thời lượng gốc</span>
                                <span className="font-semibold text-slate-700">
                                  {pkg.durationWeeks || 14} tuần · {breakdown.totalSessions} buổi
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span>Đơn giá / Sĩ số</span>
                                <span className="font-semibold text-slate-700">
                                  {formatVnd(pkg.unitPrice)}/buổi · ≤{pkg.maxClassSize || 20} HV
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                                <span>Quy định tuyển sinh</span>
                                <span className="font-semibold text-rose-600">Đóng khi &gt;{pkg.maxEnrollmentProgressPct}%</span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="pt-3 border-t border-slate-100 space-y-1">
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className={`text-2xl font-black tracking-tight tabular-nums ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                  {formatVnd(pkg.finalAmount)}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">
                                  {breakdown.summaryLabel}
                                </span>
                              </div>

                              {hasDiscount ? (
                                <div className="flex items-center gap-2 text-xs flex-wrap">
                                  <span className="line-through text-slate-400">{formatVnd(pkg.originalAmount)}</span>
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                                    Trừ {pkg.passedSessions} buổi đã qua (−{formatVnd(pkg.discountAmount)})
                                  </span>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-500">
                                  Học phí nguyên khóa ({breakdown.totalSessions} buổi)
                                </p>
                              )}
                            </div>

                            <div className="p-3.5 rounded-xl bg-slate-50/85 border border-slate-200/70 space-y-2 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500">Số buổi học</span>
                                <span className="font-semibold text-slate-800">
                                  {breakdown.payableSessions} / {breakdown.totalSessions} buổi ({pkg.durationWeeks || 14} tuần)
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500">Đơn giá / Sĩ số</span>
                                <span className="font-semibold text-slate-800">
                                  {formatVnd(pkg.unitPrice)}/buổi · ≤{pkg.maxClassSize || 20} HV
                                </span>
                              </div>
                              {placementClass && (
                                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                                  <span className="text-slate-500 shrink-0">Lớp dự kiến</span>
                                  <span className="font-bold text-blue-700 truncate">{placementClass}</span>
                                </div>
                              )}
                            </div>

                            <ul className="space-y-2 pt-1 text-xs text-slate-600">
                              {[
                                'Lộ trình cá nhân hóa theo năng lực đầu vào',
                                'Luyện tập thích ứng & Sổ tay ôn lỗi sai SM-2',
                                'Gia sư AI gợi mở từng bước & Thi thử 120 câu',
                                'Xếp lớp cơ sở, thời khóa biểu & điểm danh'
                              ].map((perkText) => (
                                <li key={perkText} className="flex items-start gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  <span className="leading-snug">{perkText}</span>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>

                      {/* Nút hành động phân cấp rõ ràng giữa thẻ đang chọn vs thẻ còn lại */}
                      <div className="pt-1">
                        {isPending ? (
                          <button
                            type="button"
                            disabled={resumingOrder !== null || isLoading}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleResumePayment(link.transaction);
                            }}
                            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {resumingOrder === link.transaction.orderCode ? 'Đang kiểm tra…' : 'Tiếp tục thanh toán VietQR'}
                            </span>
                          </button>
                        ) : isClosed ? (
                          <button
                            type="button"
                            disabled
                            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-not-allowed"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Đã ngừng nhận đăng ký</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCreatePayment(pkg);
                            }}
                            className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                              isSelected
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-sm shadow-blue-600/20'
                                : 'bg-blue-50/80 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200/80 hover:border-blue-600'
                            }`}
                          >
                            <span>Thanh toán VietQR</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Chỉ hiện bảng Lịch sử bên dưới khi đã có giao dịch cũ/đang chờ */}
          {transactionHistory.length > 0 && renderTransactionHistorySection()}
        </>
      )}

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

              {!isPaid && receiptView.kind === 'pending' && selectedReceipt.orderCode && (
                <button
                  type="button"
                  onClick={() => handleResumePayment(selectedReceipt)}
                  disabled={resumingOrder !== null || isLoading || coursesLoading || isTransactionExpired(selectedReceipt)}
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
