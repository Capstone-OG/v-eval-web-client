/**
 * Pure helpers cho Luồng 2: Mục tiêu điểm V-ACT, Báo giá học phí cá nhân hóa theo đồ thị kỹ năng,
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
      makeupUnitPrice: Math.round(fallbackUnit * 0.2),
      originalAmount: Number(pkg.price || fallbackSessions * fallbackUnit),
      discountAmount: 0,
      finalAmount: Number(pkg.price || fallbackSessions * fallbackUnit),
      hasDiagnosticBaseline: false,
      assessedSkillCount: 0,
      exemptSkills: [],
      makeupSkills: [],
      placementPreview: null
    };
  }

  return {
    ...pkg,
    hasQuote: true,
    isEnrollmentClosed: Boolean(quote.isEnrollmentClosed),
    blockReason: quote.blockReason || null,
    suggestedCourse: quote.suggestedCourse || null,
    courseProgressPct: Number(quote.courseProgressPct ?? 0),
    maxEnrollmentProgressPct: Number(quote.maxEnrollmentProgressPct ?? 30),
    totalSessions: Number(quote.totalSessions ?? fallbackSessions),
    passedSessions: Number(quote.passedSessions ?? 0),
    remainingSessions: Number(quote.remainingSessions ?? fallbackSessions),
    exemptSessions: Number(quote.exemptSessions ?? 0),
    makeupSessions: Number(quote.makeupSessions ?? 0),
    payableSessions: Number(quote.payableSessions ?? fallbackSessions),
    unitPrice: Number(quote.unitPrice ?? fallbackUnit),
    makeupUnitPrice: Number(quote.makeupUnitPrice ?? Math.round(Number(quote.unitPrice ?? fallbackUnit) * 0.2)),
    originalAmount: Number(quote.originalAmount ?? (fallbackSessions * fallbackUnit)),
    discountAmount: Number(quote.discountAmount ?? 0),
    finalAmount: Number(quote.finalAmount ?? pkg.price ?? 0),
    price: quote.isEnrollmentClosed ? Number(quote.originalAmount ?? pkg.price ?? 0) : Number(quote.finalAmount ?? pkg.price ?? 0),
    hasDiagnosticBaseline: Boolean(quote.hasDiagnosticBaseline),
    assessedSkillCount: Number(quote.assessedSkillCount ?? 0),
    exemptSkills: Array.isArray(quote.exemptSkills) ? quote.exemptSkills : [],
    makeupSkills: Array.isArray(quote.makeupSkills) ? quote.makeupSkills : [],
    placementPreview: quote.placementPreview || null
  };
}

export function computeCoursePriceBreakdown(pkg) {
  const unitPrice = Math.max(0, Number(pkg?.unitPrice || 0));
  const makeupUnitPrice = Math.max(
    0,
    Number(pkg?.makeupUnitPrice ?? Math.round(unitPrice * 0.2))
  );
  const totalSessions = Math.max(0, Number(pkg?.totalSessions || 0));
  const remainingSessions = Math.max(0, Number(pkg?.remainingSessions ?? totalSessions));
  const exemptSessions = Math.max(0, Math.min(remainingSessions, Number(pkg?.exemptSessions || 0)));
  const directSessions = Math.max(0, remainingSessions - exemptSessions);
  const makeupSessions = Math.max(0, Number(pkg?.makeupSessions || 0));

  const remainingAmount = remainingSessions * unitPrice;
  const exemptAmount = exemptSessions * unitPrice;
  const directAmount = directSessions * unitPrice;
  const makeupAmount = makeupSessions * makeupUnitPrice;

  const summaryLabel = pkg?.isEnrollmentClosed
    ? `/ ${totalSessions} buổi`
    : makeupSessions > 0
      ? `/ ${directSessions} buổi trực tiếp + ${makeupSessions} video`
      : `/ ${directSessions} buổi trực tiếp`;

  return {
    unitPrice,
    makeupUnitPrice,
    totalSessions,
    remainingSessions,
    exemptSessions,
    directSessions,
    makeupSessions,
    remainingAmount,
    exemptAmount,
    directAmount,
    makeupAmount,
    summaryLabel
  };
}

export function formatPayableSessionsSummary(data) {
  const payable = Math.max(0, Number(data?.payableSessions || 0));
  const makeup = Math.max(0, Number(data?.makeupSessions || 0));
  const exempt = Math.max(0, Number(data?.exemptSessions || 0));
  const direct = Math.max(0, payable - makeup);
  const parts = [`${direct} buổi trực tiếp`];
  if (makeup > 0) parts.push(`+${makeup} video`);
  if (exempt > 0) parts.push(`Miễn ${exempt}`);
  return parts.join(' • ');
}

export function normalizePromotionList(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.value)) return raw.value;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
}

