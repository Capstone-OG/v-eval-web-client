const SHORT_DOMAIN_MAP = {
  DOM_LANG: 'Ngôn ngữ',
  DOM_MATH: 'Toán & Logic',
  DOM_NAT_SCI: 'KHTN',
  DOM_SOC_SCI: 'KHXH'
};

const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function parsePositiveNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function parsePositiveRange(str) {
  const m = String(str || '').match(/(\d+)\s*[-–—]\s*(\d+)/);
  if (!m) return null;
  const min = Number(m[1]);
  const max = Number(m[2]);
  if (!Number.isFinite(min) || !Number(max) || min <= 0 || max <= 0 || min > max) {
    return null;
  }
  return { min, max };
}

/**
 * Scale an exam submission's raw score onto the 1200-point V-ACT scale when needed.
 */
export function normalizeSubmissionScore1200(exam = {}) {
  const rawScore = Number(exam.score ?? exam.totalScore ?? 0);
  const totalCorrect = Number(exam.totalCorrect ?? 0);
  const totalQuestions = Number(exam.totalQuestions ?? 0);

  if (Number.isFinite(rawScore) && rawScore > 0) {
    if (totalQuestions > 0 && rawScore <= totalQuestions && totalQuestions <= 120) {
      const numerator = totalCorrect > 0 ? totalCorrect : rawScore;
      return Math.min(1200, Math.max(0, Math.round((numerator / totalQuestions) * 1200)));
    }
    return Math.min(1200, Math.max(0, Math.round(rawScore)));
  }

  if (totalQuestions > 0 && totalCorrect > 0) {
    return Math.min(1200, Math.max(0, Math.round((totalCorrect / totalQuestions) * 1200)));
  }

  return null;
}

/**
 * Resolve forecast score, confidence band, target score and progress without displaying misleading 0 / 0-0 placeholders.
 */
export function resolveParentForecastSummary({
  childForecast = null,
  childDashboard = null,
  currentChild = null,
  childRoadmap = null,
  recentExams = []
} = {}) {
  const normalizedExamScores = (Array.isArray(recentExams) ? recentExams : [])
    .map(normalizeSubmissionScore1200)
    .filter((v) => v !== null && v > 0);

  const projectedScore =
    parsePositiveNumber(childForecast?.forecast?.predictedScore) ??
    parsePositiveNumber(childForecast?.projectedScore) ??
    parsePositiveNumber(childDashboard?.currentEstimatedScore) ??
    (normalizedExamScores.length > 0 ? normalizedExamScores[0] : null);

  const forecastMin = parsePositiveNumber(childForecast?.forecast?.scoreRange?.min ?? childForecast?.confidenceInterval?.lower);
  const forecastMax = parsePositiveNumber(childForecast?.forecast?.scoreRange?.max ?? childForecast?.confidenceInterval?.upper);
  const dashRange = parsePositiveRange(childDashboard?.confidenceInterval);

  let ciLower = null;
  let ciUpper = null;
  if (forecastMin !== null && forecastMax !== null && forecastMin <= forecastMax) {
    ciLower = Math.round(forecastMin);
    ciUpper = Math.round(forecastMax);
  } else if (dashRange) {
    ciLower = dashRange.min;
    ciUpper = dashRange.max;
  }

  const targetScore =
    parsePositiveNumber(childForecast?.balanceSheet?.targetScore) ??
    parsePositiveNumber(childDashboard?.targetScore) ??
    parsePositiveNumber(currentChild?.targetScore) ??
    parsePositiveNumber(childRoadmap?.targetScore);

  const targetProgressPct =
    projectedScore !== null && targetScore !== null
      ? Math.min(100, Math.round((projectedScore / targetScore) * 1000) / 10)
      : null;

  const pointsRemaining =
    projectedScore !== null && targetScore !== null
      ? Math.max(0, Math.round(targetScore - projectedScore))
      : null;

  return {
    projectedScore: projectedScore !== null ? Math.round(projectedScore) : null,
    ciLower,
    ciUpper,
    targetScore: targetScore !== null ? Math.round(targetScore) : null,
    targetProgressPct,
    pointsRemaining
  };
}

/**
 * Transform GetStudentDashboard radarCompetency list into clean horizontal/bar chart records.
 */
export function resolveDomainRadarChartData(childDashboard = null) {
  const rawList = childDashboard?.radarCompetency || childDashboard?.domainBreakdown || [];
  if (!Array.isArray(rawList) || rawList.length === 0) return [];

  return rawList.map((item) => {
    const code = item.domainCode || item.domainId || '';
    const fullName = item.domainName || item.domain || 'Lĩnh vực';
    const shortLabel = SHORT_DOMAIN_MAP[code] || fullName.split('-')[0].split('(')[0].trim();
    const studentScore = Math.min(
      100,
      Math.max(0, Math.round(Number(item.studentScore ?? item.mastery ?? item.score ?? 0) * 10) / 10)
    );
    const targetScore = Math.min(
      100,
      Math.max(50, Math.round(Number(item.targetScore || 75) * 10) / 10)
    );

    return {
      domainCode: code || shortLabel,
      fullName,
      shortLabel,
      studentScore,
      targetScore,
      gap: Math.round(Math.max(0, targetScore - studentScore) * 10) / 10
    };
  });
}

/**
 * Merge and chronologically order recent diagnostic/mock exams for both the score trend chart and exam history list.
 */
export function resolveRecentExamsSeries(recentExams = [], childDashboard = null, targetScore = 900) {
  const merged = [];
  const seenIds = new Set();

  const pushUnique = (item) => {
    if (!item) return;
    const key = String(item.submissionId || item.id || `${item.completedAt || item.submittedAt}-${item.examTitle || ''}`);
    if (seenIds.has(key)) return;
    seenIds.add(key);
    merged.push(item);
  };

  (Array.isArray(childDashboard?.recentMockExams) ? childDashboard.recentMockExams : []).forEach(pushUnique);
  (Array.isArray(recentExams) ? recentExams : []).forEach(pushUnique);

  const normalized = merged
    .map((exam, index) => {
      const dateRaw = exam.completedAt || exam.submittedAt || null;
      const parsedDate = dateRaw ? new Date(dateRaw) : null;
      const validTime = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.getTime() : 0;
      const score1200 = normalizeSubmissionScore1200(exam);
      const totalQuestions = Number(exam.totalQuestions ?? 0);
      const totalCorrect = Number(exam.totalCorrect ?? 0);
      const departures = Number(exam.tabDepartureCount ?? 0);
      const isFlagged = departures >= 3 || exam.integrityStatus === 'FLAGGED_FOR_REVIEW';

      return {
        key: String(exam.submissionId || exam.id || `exam-${index}`),
        examTitle: exam.examTitle || (totalQuestions >= 100 ? `Đề Thi Thử ĐGNL (${totalQuestions} câu)` : `Bài Khảo Sát ĐGNL (${totalQuestions || 30} câu)`),
        score1200,
        totalCorrect,
        totalQuestions,
        submittedDate: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
        shortDate: parsedDate && !Number.isNaN(parsedDate.getTime())
          ? `${parsedDate.getDate()}/${parsedDate.getMonth() + 1}`
          : `Lần ${index + 1}`,
        validTime,
        departures,
        isFlagged
      };
    })
    .filter((item) => item.score1200 !== null);

  const newestFirst = [...normalized].sort((a, b) => b.validTime - a.validTime).slice(0, 5);
  const chronological = [...newestFirst].reverse().map((item, idx) => ({
    ...item,
    label: `${item.shortDate} (#${idx + 1})`,
    targetLine: targetScore > 0 ? targetScore : 900
  }));

  return {
    listItems: newestFirst,
    chartData: chronological
  };
}

/**
 * Map StreakAnalytics.WeeklyActivityDays (7 booleans ending today) into labeled weekday pills.
 */
export function resolveWeeklyActivityStrip(childDashboard = null, referenceDate = new Date()) {
  const days = Array.isArray(childDashboard?.streakAnalytics?.weeklyActivityDays)
    ? childDashboard.streakAnalytics.weeklyActivityDays
    : [];

  const slots = [];
  const padded = days.length === 7 ? days : Array(7).fill(false);

  for (let i = 0; i < 7; i++) {
    const offset = i - 6; // -6 .. 0 (today)
    const d = new Date(referenceDate);
    d.setDate(d.getDate() + offset);
    slots.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      label: WEEKDAY_LABELS[d.getDay()],
      isToday: offset === 0,
      active: Boolean(padded[i])
    });
  }

  return {
    days: slots,
    activeCount: slots.filter((s) => s.active).length
  };
}

/**
 * Visual gauge metadata for the Exam Readiness card (0-100).
 */
export function getReadinessGaugeMetrics(score = 0) {
  const safe = Math.min(100, Math.max(0, Number(score) || 0));
  if (safe >= 80) {
    return { score: safe, stroke: '#10b981', track: '#d1fae5', zoneLabel: 'Sẵn sàng cao' };
  }
  if (safe >= 65) {
    return { score: safe, stroke: '#2563eb', track: '#dbeafe', zoneLabel: 'An toàn (≥ 65)' };
  }
  if (safe >= 50) {
    return { score: safe, stroke: '#d97706', track: '#fef3c7', zoneLabel: 'Đang tích lũy' };
  }
  return { score: safe, stroke: '#e11d48', track: '#ffe4e6', zoneLabel: 'Cần tăng tốc' };
}

/**
 * Qualitative status badge for each of the 3 learning pillars.
 */
export function getPillarStatusBadge(value = 0) {
  const safe = Math.min(100, Math.max(0, Number(value) || 0));
  if (safe >= 75) {
    return { label: 'Tốt', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (safe >= 60) {
    return { label: 'Khá ổn', badgeCls: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  if (safe >= 40) {
    return { label: 'Cần củng cố', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  return { label: 'Mức yếu', badgeCls: 'bg-rose-50 text-rose-700 border-rose-200' };
}

/**
 * Clean repeated severity prefixes and internal bracket tags from alert messages for natural Vietnamese parent display.
 */
export function formatParentAlertSummary(alert = null) {
  if (!alert) return { headline: '', detail: '' };

  const rawTitle = String(alert.title || '').trim();
  const rawBody = String(alert.message || alert.description || '').trim();

  let cleanedBody = rawBody;
  for (let i = 0; i < 4; i++) {
    const next = cleanedBody
      .replace(/^\[[^\]]+\]\s*/i, '')
      .replace(/^(cảnh báo học tập\s*(mức\s*\d+)?\s*(\([^)]*\))?\s*[-–:]?\s*)/i, '')
      .replace(/^(cảnh báo tiến độ\s*(\([^)]*\))?\s*[-–:]?\s*)/i, '')
      .replace(/^(cảnh báo nguy cơ cao\s*(\([^)]*\))?\s*[-–:]?\s*)/i, '')
      .replace(/^(cảnh báo nguy cơ\s*(\([^)]*\))?\s*[-–:]?\s*)/i, '')
      .replace(/^(cảnh báo mức\s*(đỏ|vàng)\s*[-–:]?\s*)/i, '')
      .trim();
    if (next === cleanedBody) break;
    cleanedBody = next;
  }

  if (cleanedBody.length > 0) {
    cleanedBody = cleanedBody.charAt(0).toUpperCase() + cleanedBody.slice(1);
  }

  const isRed =
    String(alert.alertType || '').toUpperCase() === 'RED' ||
    String(alert.alertType || '').toUpperCase() === 'UNREALISTIC_GOAL';

  return {
    headline: rawTitle || (isRed ? 'Cảnh báo học tập Mức 3' : 'Lưu ý học tập'),
    detail: cleanedBody || rawBody
  };
}

/**
 * Derive a single actionable weekly focus tip for parents from readiness pillars, study hours, and weakest domain.
 */
export function buildWeeklyCompanionTip({
  readiness = {},
  weakestDomain = null,
  studyHours = 0,
  recommendedHours = 10
} = {}) {
  const actions = [];
  const thetaScore = Number(readiness.normalizedThetaScore || 0);
  const coverageScore = Number(readiness.skillCoverageScore || 0);
  const consistencyScore = Number(readiness.consistencyScore || 0);

  if (studyHours < recommendedHours * 0.5) {
    actions.push(`nhắc con tăng thời lượng tự học lên tối thiểu ${recommendedHours} giờ/tuần`);
  } else if (consistencyScore < 60) {
    actions.push('duy trì nhịp làm bài đều 20–30 phút mỗi ngày');
  }

  if (weakestDomain && weakestDomain.studentScore < weakestDomain.targetScore) {
    actions.push(`ưu tiên ôn bù mảng ${weakestDomain.shortLabel} (${weakestDomain.studentScore}%)`);
  } else if (coverageScore < 60) {
    actions.push('mở rộng độ phủ sang các chuyên đề còn thiếu');
  }

  if (actions.length === 0 && thetaScore < 65) {
    actions.push('luyện thêm đề tổng hợp để tăng tốc độ phản xạ');
  }

  if (actions.length === 0) {
    return 'Phong độ của con đang ổn định. Phụ huynh tiếp tục động viên con giữ vững nhịp luyện đề mục tiêu.';
  }

  const combined = actions.join(' và ');
  return `Tuần này phụ huynh nên ${combined}.`;
}

/**
 * Strip campus address suffixes and English tier notes from class names for compact parent header display.
 */
export function formatCompactClassLabel(rawGrade = '') {
  return String(rawGrade || '')
    .split(/\s*[-–—]\s*Cơ sở(?=\s|$|\d)/i)[0]
    .replace(/\s*\((?:Foundation|Acceleration|Accelerated|Breakthrough|Advanced)\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract a concise single-line banner message from an alert without repeating escalation action hints.
 */
export function formatCompactAlertBanner(alert = null) {
  const summary = formatParentAlertSummary(alert);
  if (!summary.detail) return summary;

  const compactDetail = summary.detail
    .replace(/\s*Đề nghị chuyển Quản lý cơ sở[\s\S]*$/i, '')
    .replace(/\s*Cần can thiệp sư phạm khẩn cấp[\s\S]*$/i, '')
    .replace(/[.\s]+$/, '')
    .trim();

  return {
    headline: summary.headline,
    detail: compactDetail || summary.detail
  };
}

function classifyAlertReasonCategory(text = '') {
  const lower = String(text || '').toLowerCase();
  if (/tự học|giờ|cam kết|thời lượng/.test(lower)) {
    return { category: 'Tự học', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (/điểm dự báo|mục tiêu|tụt|điểm/.test(lower)) {
    return { category: 'Điểm mục tiêu', badgeCls: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (/vắng|nghỉ|chuyên cần|buổi/.test(lower)) {
    return { category: 'Chuyên cần', badgeCls: 'bg-orange-50 text-orange-800 border-orange-200' };
  }
  if (/kỹ năng|môn|kiến thức|lộ trình/.test(lower)) {
    return { category: 'Kỹ năng', badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  }
  return { category: 'Dấu hiệu', badgeCls: 'bg-slate-100 text-slate-700 border-slate-200' };
}

/**
 * Parse a raw study alert into structured analytical parts (causes & recommended action)
 * so parents can scan each reason and next step separately instead of reading one raw paragraph.
 */
export function parseParentAlertBreakdown(alert = null) {
  if (!alert) {
    return {
      isRed: false,
      severityLabel: 'Mức 2 · Cần lưu ý',
      headline: '',
      reasons: [],
      recommendedAction: null
    };
  }

  const type = String(alert.alertType || '').toUpperCase();
  const isRed = type === 'RED' || type === 'UNREALISTIC_GOAL';
  const summary = formatParentAlertSummary(alert);
  const fullText = String(summary.detail || '').trim();

  let reasonsRaw = fullText;
  let recommendedAction = null;

  const actionMatch = fullText.match(
    /(?:^|[.;·•]\s*)((?:Đề nghị|Khuyến nghị|Cần can thiệp|Vui lòng)[\s\S]+)$/i
  );
  if (actionMatch && actionMatch[1]) {
    recommendedAction = actionMatch[1].trim();
    reasonsRaw = fullText
      .slice(0, actionMatch.index)
      .replace(/[.;·•\s]+$/, '')
      .trim();
  }

  const rawParts = reasonsRaw
    .split(/\s*[·•;]\s*/)
    .map((part) => part.replace(/^[.\s-]+|[.\s]+$/g, '').trim())
    .filter(Boolean);

  const reasons = (rawParts.length > 0 ? rawParts : (reasonsRaw ? [reasonsRaw] : [])).map((part) => {
    const normalized = part.charAt(0).toUpperCase() + part.slice(1);
    const meta = classifyAlertReasonCategory(normalized);
    return {
      category: meta.category,
      badgeCls: meta.badgeCls,
      text: normalized
    };
  });

  return {
    isRed,
    severityLabel: isRed ? 'Mức 3 · Nghiêm trọng' : 'Mức 2 · Cần lưu ý',
    headline:
      alert.title ||
      (isRed ? 'Cảnh báo học tập Cấp 3 (Cần họp 3 bên)' : 'Cảnh báo nhắc nhở học tập'),
    reasons,
    recommendedAction
  };
}

