/**
 * Pure helpers cho Luồng 2: Mục tiêu điểm V-ACT, Báo giá học phí theo số buổi còn lại (trừ thẳng buổi đã qua),
 * Ngưỡng đóng cổng 30% tiến độ, Dự kiến phân nhóm K-Means & Duyệt nâng nhóm Nâng cao > 80%.
 */

export const DEFAULT_TARGET_SCORE = 850;
export const MIN_TARGET_SCORE = 400;
export const MAX_TARGET_SCORE = 1200;
export const TARGET_SCORE_PRESETS = [750, 850, 950, 1050];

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
  const fallbackUnit = Number(pkg.pricePerSession) > 0
    ? Number(pkg.pricePerSession)
    : (fallbackSessions > 0 ? Math.round(Number(pkg.price || 0) / fallbackSessions) : 10000);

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
      startDate: null,
      endDate: null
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
    startDate: quote.startDate || null,
    endDate: quote.endDate || null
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

  const originalAmount = totalSessions * unitPrice;
  const passedDiscountAmount = passedSessions * unitPrice;
  const payableAmount = payableSessions * unitPrice;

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

export function normalizePromotionList(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.value)) return raw.value;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
}

