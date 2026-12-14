import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWeeklyCompanionTip,
  formatCompactAlertBanner,
  formatCompactClassLabel,
  formatParentAlertSummary,
  getPillarStatusBadge,
  getReadinessGaugeMetrics,
  normalizeSubmissionScore1200,
  parseParentAlertBreakdown,
  resolveDomainRadarChartData,
  resolveParentForecastSummary,
  resolveRecentExamsSeries,
  resolveWeeklyActivityStrip
} from '../src/utils/parentDashboardAnalytics.js';

test('resolveParentForecastSummary ignores zero placeholders from empty forecast and returns null without exams', () => {
  const summary = resolveParentForecastSummary({
    childForecast: {
      forecast: {
        predictedScore: 0,
        scoreRange: { min: 0, max: 0 },
        calculationSource: 'NONE'
      }
    },
    childDashboard: {
      currentEstimatedScore: 0,
      confidenceInterval: '0 - 0',
      targetScore: 900
    },
    currentChild: { targetScore: 900 }
  });

  assert.equal(summary.projectedScore, null);
  assert.equal(summary.ciLower, null);
  assert.equal(summary.ciUpper, null);
  assert.equal(summary.targetScore, 900);
  assert.equal(summary.targetProgressPct, null);
});

test('resolveParentForecastSummary falls back from zero forecast to childDashboard or scaled diagnostic exam score', () => {
  const fromDash = resolveParentForecastSummary({
    childForecast: {
      forecast: { predictedScore: 0, scoreRange: { min: 0, max: 0 } }
    },
    childDashboard: {
      currentEstimatedScore: 840,
      confidenceInterval: '795 - 885',
      targetScore: 900
    }
  });

  assert.equal(fromDash.projectedScore, 840);
  assert.equal(fromDash.ciLower, 795);
  assert.equal(fromDash.ciUpper, 885);
  assert.equal(fromDash.pointsRemaining, 60);
  assert.equal(fromDash.targetProgressPct, 93.3);

  const fromExam = resolveParentForecastSummary({
    childForecast: { forecast: { predictedScore: 0, scoreRange: { min: 0, max: 0 } } },
    currentChild: { targetScore: 900 },
    recentExams: [{ totalScore: 24, totalCorrect: 24, totalQuestions: 30 }]
  });
  assert.equal(fromExam.projectedScore, 960);
});

test('normalizeSubmissionScore1200 scales raw diagnostic scores cleanly while preserving 1200-scale mock scores', () => {
  assert.equal(normalizeSubmissionScore1200({ totalScore: 24, totalCorrect: 24, totalQuestions: 30 }), 960);
  assert.equal(normalizeSubmissionScore1200({ score: 880, totalCorrect: 88, totalQuestions: 120 }), 880);
  assert.equal(normalizeSubmissionScore1200({ totalScore: 0, totalCorrect: 0, totalQuestions: 30 }), null);
});

test('resolveDomainRadarChartData maps 4 domains cleanly for horizontal comparison bar chart', () => {
  const data = resolveDomainRadarChartData({
    radarCompetency: [
      { domainCode: 'DOM_LANG', domainName: 'Sử dụng Ngôn ngữ (Việt - Anh)', studentScore: 75, targetScore: 75 },
      { domainCode: 'DOM_MATH', domainName: 'Toán học, Tư duy Logic & Phân tích số liệu', studentScore: 52.5, targetScore: 80 },
      { domainCode: 'DOM_NAT_SCI', domainName: 'Giải quyết vấn đề - Khoa học Tự nhiên', studentScore: 30, targetScore: 75 },
      { domainCode: 'DOM_SOC_SCI', domainName: 'Giải quyết vấn đề - Khoa học Xã hội', studentScore: 85, targetScore: 73 }
    ]
  });

  assert.equal(data.length, 4);
  assert.equal(data[0].shortLabel, 'Ngôn ngữ');
  assert.equal(data[1].shortLabel, 'Toán & Logic');
  assert.equal(data[1].gap, 27.5);
  assert.equal(data[3].gap, 0);
});

test('resolveRecentExamsSeries deduplicates, scales scores, and provides chronological chart order', () => {
  const result = resolveRecentExamsSeries(
    [
      {
        submissionId: 'sub-2',
        examTitle: 'Khảo sát lần 2',
        totalScore: 24,
        totalCorrect: 24,
        totalQuestions: 30,
        completedAt: '2026-12-10T08:00:00Z'
      },
      {
        submissionId: 'sub-1',
        examTitle: 'Khảo sát lần 1',
        totalScore: 18,
        totalCorrect: 18,
        totalQuestions: 30,
        completedAt: '2026-12-01T08:00:00Z'
      }
    ],
    {
      recentMockExams: [
        {
          submissionId: 'sub-2',
          examTitle: 'Khảo sát lần 2',
          score: 960,
          totalCorrect: 24,
          totalQuestions: 30,
          completedAt: '2026-12-10T08:00:00Z'
        }
      ]
    },
    900
  );

  assert.equal(result.listItems.length, 2);
  assert.equal(result.listItems[0].key, 'sub-2');
  assert.equal(result.chartData[0].key, 'sub-1');
  assert.equal(result.chartData[0].score1200, 720);
  assert.equal(result.chartData[1].key, 'sub-2');
  assert.equal(result.chartData[1].score1200, 960);
  assert.equal(result.chartData[1].targetLine, 900);
});

test('resolveWeeklyActivityStrip and gauge/pillar helpers calculate accurate labels', () => {
  const strip = resolveWeeklyActivityStrip(
    { streakAnalytics: { weeklyActivityDays: [false, true, true, false, true, false, true] } },
    new Date('2026-12-12T10:00:00') // Saturday
  );
  assert.equal(strip.days.length, 7);
  assert.equal(strip.days[6].label, 'T7');
  assert.equal(strip.days[6].isToday, true);
  assert.equal(strip.activeCount, 4);

  assert.equal(getReadinessGaugeMetrics(53.4).zoneLabel, 'Đang tích lũy');
  assert.equal(getReadinessGaugeMetrics(70).zoneLabel, 'An toàn (≥ 65)');
  assert.equal(getPillarStatusBadge(60).label, 'Khá ổn');
  assert.equal(getPillarStatusBadge(45.3).label, 'Cần củng cố');
});

test('formatParentAlertSummary strips redundant warning prefixes without truncating content', () => {
  const summary = formatParentAlertSummary({
    alertType: 'RED',
    title: 'Cảnh báo học tập Mức 3',
    message:
      'Cảnh báo nguy cơ cao (Mức Đỏ): Học sinh ghi nhận thời lượng tự học tuần chỉ đạt 1.0 giờ (dưới định mức tối thiểu 10h/tuần), chỉ số sẵn sàng thấp.'
  });

  assert.equal(summary.headline, 'Cảnh báo học tập Mức 3');
  assert.equal(
    summary.detail,
    'Học sinh ghi nhận thời lượng tự học tuần chỉ đạt 1.0 giờ (dưới định mức tối thiểu 10h/tuần), chỉ số sẵn sàng thấp.'
  );

  const bracketSummary = formatParentAlertSummary({
    alertType: 'RED',
    message: '[TIER_3_CRITICAL - Tự động nâng cấp do quá hạn 7 ngày] Cảnh báo tiến độ (Mức Vàng): Thời lượng tự học tuần này chỉ đạt 9.8h / 12h khuyến nghị.'
  });
  assert.equal(
    bracketSummary.detail,
    'Thời lượng tự học tuần này chỉ đạt 9.8h / 12h khuyến nghị.'
  );

  const tip = buildWeeklyCompanionTip({
    readiness: { normalizedThetaScore: 60, skillCoverageScore: 45.3, consistencyScore: 49.9 },
    weakestDomain: { shortLabel: 'KHTN', studentScore: 40, targetScore: 72 },
    studyHours: 1,
    recommendedHours: 10
  });
  assert.match(tip, /10 giờ\/tuần/);
  assert.match(tip, /KHTN/);
});

test('formatCompactClassLabel and formatCompactAlertBanner strip long address and escalation text cleanly', () => {
  assert.equal(
    formatCompactClassLabel('Lớp Nền tảng (Foundation) 01 - Cơ sở 1 - Khu đô thị ĐHQG-HCM, TP. Thủ Đức'),
    'Lớp Nền tảng 01'
  );

  const compact = formatCompactAlertBanner({
    alertType: 'RED',
    message:
      'Cảnh báo học tập Mức 3: Học sinh chỉ đạt 0.1/10.0 giờ tự học (1% cam kết) trong 2 tuần liên tiếp. Đề nghị chuyển Quản lý cơ sở chủ trì họp 3 bên cùng Phụ huynh.'
  });
  assert.equal(
    compact.detail,
    'Học sinh chỉ đạt 0.1/10.0 giờ tự học (1% cam kết) trong 2 tuần liên tiếp'
  );
});

test('parseParentAlertBreakdown splits raw alert text into categorized reasons and recommended action', () => {
  const parsed = parseParentAlertBreakdown({
    alertType: 'RED',
    title: 'Cảnh báo học tập Cấp 3 (Cần họp 3 bên)',
    message:
      '[Cấp 3 – Nghiêm trọng] Học sinh chỉ đạt 0.1/10.0 giờ tự học (1% cam kết) trong 2 tuần liên tiếp · Điểm dự báo tụt 500 điểm so với mục tiêu 900. Đề nghị chuyển Quản lý cơ sở chủ trì họp 3 bên cùng Phụ huynh.'
  });

  assert.equal(parsed.isRed, true);
  assert.equal(parsed.reasons.length, 2);
  assert.equal(parsed.reasons[0].category, 'Tự học');
  assert.match(parsed.reasons[0].text, /0\.1\/10\.0 giờ tự học/);
  assert.equal(parsed.reasons[1].category, 'Điểm mục tiêu');
  assert.match(parsed.reasons[1].text, /tụt 500 điểm/);
  assert.equal(
    parsed.recommendedAction,
    'Đề nghị chuyển Quản lý cơ sở chủ trì họp 3 bên cùng Phụ huynh.'
  );
});

