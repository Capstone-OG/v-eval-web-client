/**
 * Pure helpers cho Luồng 2: Mục tiêu điểm V-ACT, Báo giá học phí theo số buổi còn lại (trừ thẳng buổi đã qua),
 * Ngưỡng đóng cổng 30% tiến độ và Dự kiến phân nhóm K-Means.
 */

import { getPaymentStatusView } from './paymentStatus.js';

export const DEFAULT_TARGET_SCORE = 850;
export const MIN_TARGET_SCORE = 400;
export const MAX_TARGET_SCORE = 1200;
export const TARGET_SCORE_PRESETS = [750, 850, 950, 1050];

export function isCourseExpired(pkg, now = new Date()) {
  const end = /^(\d{4}-\d{2}-\d{2})/.exec(String(pkg?.endDate || ''))?.[1];
  if (!end) return false;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(now);
  return today > end;
}

export function getCourseProgressLabel(pkg, now = new Date()) {
  if (isCourseExpired(pkg, now)) return 'Đã kết thúc';
  const progress = Number(pkg?.courseProgressPct || 0);
  if (progress > 0) return `Đã học ${progress}%`;

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(now);
  const start = /^(\d{4}-\d{2}-\d{2})/.exec(String(pkg?.startDate || ''))?.[1];
  const end = /^(\d{4}-\d{2}-\d{2})/.exec(String(pkg?.endDate || ''))?.[1];
  if (end && today > end) return 'Đã kết thúc';
  if (start) return today >= start ? 'Đã khai giảng' : 'Chưa khai giảng';
  return String(pkg?.termStatus || '').toUpperCase() === 'ONGOING'
    ? 'Đã khai giảng'
    : 'Chưa khai giảng';
}

export function clampTargetScore(raw, fallback = DEFAULT_TARGET_SCORE) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(MAX_TARGET_SCORE, Math.max(MIN_TARGET_SCORE, Math.round(num)));
}

export function computeCourseTuitionTotal(totalSessions = 40, pricePerSession = 10000) {
  const sessions = Math.max(1, Math.round(Number(totalSessions) || 40));
  const unit = Math.max(0, Math.round(Number(pricePerSession) || 0));
  return sessions * unit;
}

export function computeCoursePricePerSession(tuitionFee = 0, totalSessions = 40) {
  const sessions = Math.max(1, Math.round(Number(totalSessions) || 40));
  const fee = Math.max(0, Number(tuitionFee) || 0);
  return Math.round(fee / sessions);
}

export function resolveConsistentPricePerSession(tuitionFee, pricePerSession, totalSessions = 40) {
  const sessions = Math.max(1, Math.round(Number(totalSessions) || 40));
  const fee = Number(tuitionFee);
  const unit = Number(pricePerSession);
  if (Number.isFinite(fee) && fee > 0) {
    const derived = Math.round(fee / sessions);
    if (!Number.isFinite(unit) || unit <= 0 || Math.abs(unit * sessions - fee) > sessions) {
      return derived;
    }
    return Math.round(unit);
  }
  return Number.isFinite(unit) && unit > 0 ? Math.round(unit) : 10000;
}

export function formatVnd(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatTargetScoreGoalNote(score) {
  const s = clampTargetScore(score);
  if (s >= 1000) return 'Nhóm Top 1% ĐGNL — Định hướng Y Dược / Bách Khoa / ĐHQG';
  if (s >= 900) return 'Nhóm Xuất sắc — Mục tiêu các ngành mũi nhọn điểm chuẩn cao';
  if (s >= 800) return 'Nhóm Khá Giỏi — Đảm bảo vùng an toàn đại học top đầu';
  return 'Nhóm Nền tảng — Củng cố vững kiến thức cốt lõi đạt ngưỡng an toàn';
}

/**
 * Kết hợp dữ liệu khóa học từ /api/practice/courses với báo giá cá nhân hóa từ /api/practice/payments/quotes.
 */
export function mergeCourseWithQuote(pkg, quote) {
  if (!pkg) return pkg;
  const fallbackSessions = Number(pkg.totalSessions) > 0 ? Number(pkg.totalSessions) : 40;
  const fallbackFee = Number(pkg.tuitionFee ?? pkg.price ?? 0);
  const fallbackUnit = resolveConsistentPricePerSession(fallbackFee, pkg.pricePerSession, fallbackSessions);

  if (!quote) {
    return {
      ...pkg,
      hasQuote: false,
      isEnrollmentClosed: false,
      blockReason: null,
      suggestedCourse: null,
      courseProgressPct: Number(pkg.progressOverridePct || 0),
      maxEnrollmentProgressPct: Number(pkg.maxEnrollmentProgressPct || 30),
      totalSessions: fallbackSessions,
      passedSessions: 0,
      remainingSessions: fallbackSessions,
      exemptSessions: 0,
      makeupSessions: 0,
      payableSessions: fallbackSessions,
      unitPrice: fallbackUnit,
      makeupUnitPrice: 0,
      originalAmount: Number(pkg.price || fallbackSessions * fallbackUnit),
      discountAmount: 0,
      finalAmount: Number(pkg.price || fallbackSessions * fallbackUnit),
      hasDiagnosticBaseline: false,
      assessedSkillCount: 0,
      exemptSkills: [],
      makeupSkills: [],
      placementPreview: null,
      startDate: pkg.startDate || null,
      endDate: pkg.endDate || null
    };
  }

  const totalSessions = Number(quote.totalSessions ?? fallbackSessions);
  const unitPrice = Number(quote.unitPrice ?? fallbackUnit);
  const passedSessions = Math.max(0, Math.min(totalSessions, Number(quote.passedSessions ?? 0)));
  const remainingSessions = Math.max(0, Number(quote.remainingSessions ?? (totalSessions - passedSessions)));
  const isClosed = Boolean(quote.isEnrollmentClosed);
  const originalAmount = Number(quote.originalAmount ?? (totalSessions * unitPrice));
  const computedRemainingAmount = remainingSessions * unitPrice;
  const rawFinalAmount = quote.finalAmount != null ? Number(quote.finalAmount) : computedRemainingAmount;
  const finalAmount =
    isClosed && rawFinalAmount === 0 && remainingSessions > 0 && unitPrice > 0
      ? computedRemainingAmount
      : rawFinalAmount;
  const discountAmount = Number(quote.discountAmount ?? 0) > 0
    ? Number(quote.discountAmount)
    : Math.max(0, originalAmount - finalAmount);

  return {
    ...pkg,
    hasQuote: true,
    isEnrollmentClosed: isClosed,
    blockReason: quote.blockReason || null,
    suggestedCourse: quote.suggestedCourse || null,
    courseProgressPct: Number(quote.courseProgressPct ?? 0),
    maxEnrollmentProgressPct: Number(quote.maxEnrollmentProgressPct ?? 30),
    totalSessions,
    passedSessions,
    remainingSessions,
    exemptSessions: 0,
    makeupSessions: 0,
    payableSessions: remainingSessions,
    unitPrice,
    makeupUnitPrice: 0,
    originalAmount,
    discountAmount,
    finalAmount,
    price: Number(finalAmount ?? pkg.price ?? 0),
    hasDiagnosticBaseline: Boolean(quote.hasDiagnosticBaseline),
    assessedSkillCount: Number(quote.assessedSkillCount ?? 0),
    exemptSkills: [],
    makeupSkills: [],
    placementPreview: quote.placementPreview || null,
    startDate: quote.startDate || pkg.startDate || null,
    endDate: quote.endDate || pkg.endDate || null
  };
}

export function computeCoursePriceBreakdown(pkg) {
  const unitPrice = Math.max(0, Number(pkg?.unitPrice || 0));
  const totalSessions = Math.max(0, Number(pkg?.totalSessions || 0));
  const remainingSessions = Math.max(0, Math.min(totalSessions || Number.MAX_SAFE_INTEGER, Number(pkg?.remainingSessions ?? totalSessions)));
  const passedSessions = Math.max(
    0,
    Math.min(
      totalSessions,
      pkg?.passedSessions != null ? Number(pkg.passedSessions) : Math.max(0, totalSessions - remainingSessions)
    )
  );
  const payableSessions = remainingSessions;

  const rawOriginalAmount = Number(pkg?.originalAmount ?? 0);
  const originalAmount = rawOriginalAmount > 0 ? rawOriginalAmount : totalSessions * unitPrice;
  const rawPayableAmount = Number(pkg?.finalAmount);
  const payableAmount =
    pkg?.finalAmount != null && Number.isFinite(rawPayableAmount) && (rawPayableAmount > 0 || payableSessions === 0)
      ? rawPayableAmount
      : payableSessions * unitPrice;
  const passedDiscountAmount = Math.max(0, originalAmount - payableAmount);

  const summaryLabel = `/ ${payableSessions} buổi`;

  return {
    unitPrice,
    totalSessions,
    passedSessions,
    remainingSessions,
    payableSessions,
    originalAmount,
    passedDiscountAmount,
    payableAmount,
    summaryLabel
  };
}

export function formatPayableSessionsSummary(data) {
  const payable = Math.max(0, Number(data?.payableSessions ?? data?.remainingSessions ?? 0));
  const passed = Math.max(0, Number(data?.passedSessions || 0));
  const total = Math.max(0, Number(data?.totalSessions || 0));
  if (passed > 0 && total > 0) {
    return `${payable} / ${total} buổi (đã trừ ${passed} buổi qua)`;
  }
  return `${payable} buổi`;
}

function normalizeCourseToken(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function getTransactionTimestamp(tx) {
  const raw = tx?.paidAt || tx?.createdAt || 0;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

export function isPendingTransactionAmountCurrent(tx, pkg) {
  if (!tx || !pkg) return true;
  const currentPayable = Number(pkg.finalAmount ?? pkg.price);
  const txAmount = Number(tx.amount);
  if (!Number.isFinite(currentPayable) || currentPayable <= 0 || !Number.isFinite(txAmount) || txAmount <= 0) {
    return true;
  }
  return Math.round(txAmount) === Math.round(currentPayable);
}

/**
 * Link each course package to real transaction history & active tuition status
 * so paid, pending, closed, and open courses stay synchronized with receipts.
 */
export function resolveCoursePaymentLink({
  pkg = null,
  transactionHistory = [],
  tuitionStatus = null,
  isPaid = false
} = {}) {
  if (!pkg) {
    return { state: 'open', transaction: null };
  }

  const pkgCourseId = normalizeCourseToken(pkg.courseId || pkg.id);
  const pkgName = normalizeCourseToken(pkg.name);

  const matchingTxs = (Array.isArray(transactionHistory) ? transactionHistory : [])
    .filter((tx) => {
      if (!tx) return false;
      const txCourseId = normalizeCourseToken(tx.courseId);
      const txName = normalizeCourseToken(tx.courseName);
      if (pkgCourseId && txCourseId) {
        return pkgCourseId === txCourseId;
      }
      return Boolean(pkgName && txName && pkgName === txName);
    })
    .sort((a, b) => getTransactionTimestamp(b) - getTransactionTimestamp(a));

  const paidTx = matchingTxs.find((tx) => getPaymentStatusView(tx.status).success) || null;
  const statusCourseId = normalizeCourseToken(tuitionStatus?.courseId);
  const statusCourseName = normalizeCourseToken(tuitionStatus?.courseName);
  const matchesActiveStatus = Boolean(
    isPaid &&
      ((pkgCourseId && statusCourseId && pkgCourseId === statusCourseId) ||
        (pkgName && statusCourseName && pkgName === statusCourseName))
  );

  if (paidTx || matchesActiveStatus) {
    return { state: 'paid', transaction: paidTx };
  }

  if (pkg.isEnrollmentClosed || isCourseExpired(pkg)) {
    return { state: 'closed', transaction: null };
  }

  if (isPaid) {
    return { state: 'locked_active', transaction: null };
  }

  const pendingTx =
    matchingTxs.find(
      (tx) =>
        getPaymentStatusView(tx.status).kind === 'pending' &&
        tx.orderCode &&
        isPendingTransactionAmountCurrent(tx, pkg)
    ) || null;
  if (pendingTx) {
    return { state: 'pending', transaction: pendingTx };
  }

  return { state: 'open', transaction: null };
}
