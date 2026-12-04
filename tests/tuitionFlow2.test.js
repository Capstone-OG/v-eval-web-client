import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../src/services/apiClient.js';
import paymentService from '../src/services/paymentService.js';
import { practiceService } from '../src/services/practiceService.js';
import {
  clampTargetScore,
  computeCourseTuitionTotal,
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
  assert.equal(computeCourseTuitionTotal(40, 300000), 12000000);
  assert.equal(computeCourseTuitionTotal(32, 300000), 9600000);
});

test('mergeCourseWithQuote handles Khanh Vy 8 exempt sessions and July 80% blocked course', () => {
  const pkg2 = mergeCourseWithQuote(
    { id: 'c2', courseId: 'c2', name: 'Khoa 2', price: 12000000, totalSessions: 40, pricePerSession: 300000 },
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
      unitPrice: 300000,
      originalAmount: 12000000,
      discountAmount: 2400000,
      finalAmount: 9600000,
      exemptSkills: [{ skillId: 's1', skillName: 'Ham so', masteryScore: 0.92 }]
    }
  );
  assert.equal(pkg2.isEnrollmentClosed, false);
  assert.equal(pkg2.finalAmount, 9600000);
  assert.equal(pkg2.payableSessions, 32);
  assert.equal(pkg2.exemptSessions, 8);
  assert.equal(pkg2.makeupUnitPrice, 150000);
  assert.equal(pkg2.exemptSkills.length, 1);

  const pkgMid = mergeCourseWithQuote(
    { id: 'c-mid', courseId: 'c-mid', name: 'Dot 1', price: 12000000, totalSessions: 40, pricePerSession: 300000 },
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
      unitPrice: 300000,
      makeupUnitPrice: 150000,
      originalAmount: 12000000,
      discountAmount: 2250000,
      finalAmount: 9750000
    }
  );
  assert.equal(pkgMid.makeupUnitPrice, 150000);
  assert.equal(pkgMid.finalAmount, 9750000);
  assert.equal(pkgMid.discountAmount, 2250000);

  const pkg1 = mergeCourseWithQuote(
    { id: 'c1', courseId: 'c1', name: 'Khoa 1 T7', price: 12000000 },
    {
      courseId: 'c1',
      isEnrollmentClosed: true,
      blockReason: 'Da chay 80%, vuot nguong 30%',
      courseProgressPct: 80,
      maxEnrollmentProgressPct: 30,
      suggestedCourse: { courseId: 'c2', name: 'Khoa 2' },
      originalAmount: 12000000,
      finalAmount: 0
    }
  );
  assert.equal(pkg1.isEnrollmentClosed, true);
  assert.equal(pkg1.suggestedCourse.courseId, 'c2');
  assert.equal(pkg1.price, 12000000);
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

