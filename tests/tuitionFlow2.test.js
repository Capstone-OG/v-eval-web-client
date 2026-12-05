import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../src/services/apiClient.js';
import paymentService from '../src/services/paymentService.js';
import { practiceService } from '../src/services/practiceService.js';
import {
  clampTargetScore,
  computeCoursePriceBreakdown,
  computeCourseTuitionTotal,
  formatPayableSessionsSummary,
  mergeCourseWithQuote,
  normalizePromotionList
} from '../src/utils/tuitionFlow2.js';

test('clampTargetScore keeps target scores inside valid 400..1200 range', () => {
  assert.equal(clampTargetScore(200), 400);
  assert.equal(clampTargetScore(1500), 1200);
  assert.equal(clampTargetScore(920), 920);
  assert.equal(clampTargetScore('', 850), 850);
});

test('computeCourseTuitionTotal computes totalSessions * pricePerSession accurately', () => {
  assert.equal(computeCourseTuitionTotal(40, 10000), 400000);
  assert.equal(computeCourseTuitionTotal(32, 10000), 320000);
});

test('mergeCourseWithQuote handles Khanh Vy 8 exempt sessions and July 80% blocked course', () => {
  const pkg2 = mergeCourseWithQuote(
    { id: 'c2', courseId: 'c2', name: 'Khoa 2', price: 400000, totalSessions: 40, pricePerSession: 10000 },
    {
      courseId: 'c2',
      isEnrollmentClosed: false,
      courseProgressPct: 0,
      maxEnrollmentProgressPct: 30,
      totalSessions: 40,
      remainingSessions: 40,
      exemptSessions: 8,
      makeupSessions: 0,
      payableSessions: 32,
      unitPrice: 10000,
      originalAmount: 400000,
      discountAmount: 80000,
      finalAmount: 320000,
      exemptSkills: [{ skillId: 's1', skillName: 'Ham so', masteryScore: 0.92 }]
    }
  );
  assert.equal(pkg2.isEnrollmentClosed, false);
  assert.equal(pkg2.finalAmount, 320000);
  assert.equal(pkg2.payableSessions, 32);
  assert.equal(pkg2.exemptSessions, 8);
  assert.equal(pkg2.makeupUnitPrice, 2000);
  assert.equal(pkg2.exemptSkills.length, 1);

  const pkgMid = mergeCourseWithQuote(
    { id: 'c-mid', courseId: 'c-mid', name: 'Dot 1', price: 400000, totalSessions: 40, pricePerSession: 10000 },
    {
      courseId: 'c-mid',
      isEnrollmentClosed: false,
      courseProgressPct: 30,
      maxEnrollmentProgressPct: 30,
      totalSessions: 40,
      passedSessions: 12,
      remainingSessions: 28,
      exemptSessions: 1,
      makeupSessions: 11,
      payableSessions: 38,
      unitPrice: 10000,
      makeupUnitPrice: 2000,
      originalAmount: 400000,
      discountAmount: 108000,
      finalAmount: 292000
    }
  );
  assert.equal(pkgMid.makeupUnitPrice, 2000);
  assert.equal(pkgMid.finalAmount, 292000);
  assert.equal(pkgMid.discountAmount, 108000);

  const pkg1 = mergeCourseWithQuote(
    { id: 'c1', courseId: 'c1', name: 'Khoa 1 T7', price: 400000 },
    {
      courseId: 'c1',
      isEnrollmentClosed: true,
      blockReason: 'Da chay 80%, vuot nguong 30%',
      courseProgressPct: 80,
      maxEnrollmentProgressPct: 30,
      suggestedCourse: { courseId: 'c2', name: 'Khoa 2' },
      originalAmount: 400000,
      finalAmount: 0
    }
  );
  assert.equal(pkg1.isEnrollmentClosed, true);
  assert.equal(pkg1.suggestedCourse.courseId, 'c2');
  assert.equal(pkg1.price, 400000);
});

test('computeCoursePriceBreakdown reconciles direct sessions and recorded videos cleanly', () => {
  const dot1 = computeCoursePriceBreakdown({
    isEnrollmentClosed: false,
    totalSessions: 40,
    remainingSessions: 28,
    exemptSessions: 3,
    makeupSessions: 11,
    unitPrice: 10000,
    makeupUnitPrice: 2000
  });
  assert.equal(dot1.remainingAmount, 280000);
  assert.equal(dot1.exemptAmount, 30000);
  assert.equal(dot1.directSessions, 25);
  assert.equal(dot1.directAmount, 250000);
  assert.equal(dot1.makeupAmount, 22000);
  assert.equal(dot1.directAmount + dot1.makeupAmount, 272000);
  assert.equal(dot1.summaryLabel, '/ 25 buổi trực tiếp + 11 video');

  const dot2 = computeCoursePriceBreakdown({
    isEnrollmentClosed: false,
    totalSessions: 40,
    remainingSessions: 40,
    exemptSessions: 5,
    makeupSessions: 0,
    unitPrice: 10000
  });
  assert.equal(dot2.directSessions, 35);
  assert.equal(dot2.directAmount, 350000);
  assert.equal(dot2.summaryLabel, '/ 35 buổi trực tiếp');

  assert.equal(
    formatPayableSessionsSummary({ payableSessions: 36, makeupSessions: 11, exemptSessions: 3 }),
    '25 buổi trực tiếp • +11 video • Miễn 3'
  );
  assert.equal(
    formatPayableSessionsSummary({ payableSessions: 35, makeupSessions: 0, exemptSessions: 5 }),
    '35 buổi trực tiếp • Miễn 5'
  );
});

test('paymentService and practiceService Flow 2 endpoints hit exact backend routes', async () => {
  const origGet = apiClient.get;
  const origPost = apiClient.post;
  const calls = [];

  apiClient.get = async (url, config) => {
    calls.push({ method: 'GET', url, config });
    return { data: [] };
  };
  apiClient.post = async (url, body) => {
    calls.push({ method: 'POST', url, body });
    return { data: { ok: true } };
  };

  try {
    await paymentService.getTuitionQuote('stu-1', 'crs-2');
    await paymentService.getCourseQuotes('stu-1', 'camp-1');
    await practiceService.getPromotionRecommendations({ campusId: 'camp-1', status: 'PENDING' });
    await practiceService.reviewPromotionRecommendation('rec-1', {
      decision: 'APPROVED',
      targetClassId: 'cls-adv',
      reviewNotes: 'Mastery 88%'
    });

    assert.equal(calls.length, 4);
    assert.deepEqual(calls[0], {
      method: 'GET',
      url: '/api/practice/payments/quote',
      config: { params: { studentId: 'stu-1', courseId: 'crs-2' } }
    });
    assert.deepEqual(calls[1], {
      method: 'GET',
      url: '/api/practice/payments/quotes',
      config: { params: { studentId: 'stu-1', campusId: 'camp-1' } }
    });
    assert.deepEqual(calls[2], {
      method: 'GET',
      url: '/api/practice/classes/promotion-recommendations',
      config: { params: { campusId: 'camp-1', status: 'PENDING' } }
    });
    assert.equal(calls[3].url, '/api/practice/classes/promotion-recommendations/rec-1/review');
    assert.equal(calls[3].body.decision, 'APPROVED');
  } finally {
    apiClient.get = origGet;
    apiClient.post = origPost;
  }
});

test('normalizePromotionList safely handles array, Result wrapper or empty payload', () => {
  assert.deepEqual(normalizePromotionList([{ recommendationId: '1' }]), [{ recommendationId: '1' }]);
  assert.deepEqual(normalizePromotionList({ value: [{ recommendationId: '2' }] }), [{ recommendationId: '2' }]);
  assert.deepEqual(normalizePromotionList(null), []);
});

