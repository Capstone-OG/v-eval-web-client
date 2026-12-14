import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../src/services/apiClient.js';
import paymentService from '../src/services/paymentService.js';
import {
  clampTargetScore,
  computeCoursePriceBreakdown,
  computeCoursePricePerSession,
  computeCourseTuitionTotal,
  formatPayableSessionsSummary,
  mergeCourseWithQuote,
  resolveConsistentPricePerSession,
  resolveCoursePaymentLink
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
  assert.equal(computeCoursePricePerSession(800000, 40), 20000);
  assert.equal(computeCoursePricePerSession(500000, 30), 16667);
});

test('resolveConsistentPricePerSession and mergeCourseWithQuote auto-heal drifted tuitionFee vs pricePerSession', () => {
  assert.equal(resolveConsistentPricePerSession(800000, 10000, 40), 20000);
  assert.equal(resolveConsistentPricePerSession(400000, 10000, 40), 10000);
  assert.equal(resolveConsistentPricePerSession(500000, 10000, 30), 16667);

  const fallbackMerged = mergeCourseWithQuote(
    { id: 'c-drift', courseId: 'c-drift', name: 'Dot 1', price: 800000, tuitionFee: 800000, totalSessions: 40, pricePerSession: 10000 },
    null
  );
  assert.equal(fallbackMerged.unitPrice, 20000);
  assert.equal(fallbackMerged.originalAmount, 800000);
  assert.equal(fallbackMerged.finalAmount, 800000);
});

test('mergeCourseWithQuote charges full price for fresh courses and discounts only elapsed sessions', () => {
  const pkg2 = mergeCourseWithQuote(
    { id: 'c2', courseId: 'c2', name: 'Khoa 2', price: 400000, totalSessions: 40, pricePerSession: 10000 },
    {
      courseId: 'c2',
      isEnrollmentClosed: false,
      courseProgressPct: 0,
      maxEnrollmentProgressPct: 30,
      totalSessions: 40,
      passedSessions: 0,
      remainingSessions: 40,
      exemptSessions: 0,
      makeupSessions: 0,
      payableSessions: 40,
      unitPrice: 10000,
      originalAmount: 400000,
      discountAmount: 0,
      finalAmount: 400000
    }
  );
  assert.equal(pkg2.isEnrollmentClosed, false);
  assert.equal(pkg2.finalAmount, 400000);
  assert.equal(pkg2.discountAmount, 0);
  assert.equal(pkg2.payableSessions, 40);
  assert.equal(pkg2.exemptSessions, 0);
  assert.equal(pkg2.makeupUnitPrice, 0);
  assert.deepEqual(pkg2.exemptSkills, []);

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
      exemptSessions: 0,
      makeupSessions: 0,
      payableSessions: 28,
      unitPrice: 10000,
      makeupUnitPrice: 0,
      originalAmount: 400000,
      discountAmount: 120000,
      finalAmount: 280000
    }
  );
  assert.equal(pkgMid.makeupUnitPrice, 0);
  assert.equal(pkgMid.finalAmount, 280000);
  assert.equal(pkgMid.discountAmount, 120000);
  assert.equal(pkgMid.payableSessions, 28);

  const pkg1 = mergeCourseWithQuote(
    { id: 'c1', courseId: 'c1', name: 'Khoa 1 T7', price: 400000, totalSessions: 40, pricePerSession: 10000 },
    {
      courseId: 'c1',
      isEnrollmentClosed: true,
      blockReason: 'Da chay 80%, vuot nguong 30%',
      courseProgressPct: 80,
      maxEnrollmentProgressPct: 30,
      totalSessions: 40,
      passedSessions: 32,
      remainingSessions: 8,
      unitPrice: 10000,
      suggestedCourse: { courseId: 'c2', name: 'Khoa 2' },
      originalAmount: 400000,
      discountAmount: 320000,
      finalAmount: 80000
    }
  );
  assert.equal(pkg1.isEnrollmentClosed, true);
  assert.equal(pkg1.suggestedCourse.courseId, 'c2');
  assert.equal(pkg1.discountAmount, 320000);
  assert.equal(pkg1.finalAmount, 80000);
  assert.equal(pkg1.price, 80000);
});

test('computeCoursePriceBreakdown deducts elapsed sessions without 85% or video fees', () => {
  const dot1 = computeCoursePriceBreakdown({
    isEnrollmentClosed: false,
    totalSessions: 40,
    passedSessions: 12,
    remainingSessions: 28,
    unitPrice: 10000
  });
  assert.equal(dot1.originalAmount, 400000);
  assert.equal(dot1.passedDiscountAmount, 120000);
  assert.equal(dot1.payableSessions, 28);
  assert.equal(dot1.payableAmount, 280000);
  assert.equal(dot1.summaryLabel, '/ 28 buổi');

  const dot2 = computeCoursePriceBreakdown({
    isEnrollmentClosed: false,
    totalSessions: 40,
    passedSessions: 0,
    remainingSessions: 40,
    unitPrice: 10000
  });
  assert.equal(dot2.passedDiscountAmount, 0);
  assert.equal(dot2.payableSessions, 40);
  assert.equal(dot2.payableAmount, 400000);
  assert.equal(dot2.summaryLabel, '/ 40 buổi');

  assert.equal(
    formatPayableSessionsSummary({ payableSessions: 28, passedSessions: 12, totalSessions: 40 }),
    '28 / 40 buổi (đã trừ 12 buổi qua)'
  );
  assert.equal(
    formatPayableSessionsSummary({ payableSessions: 40, passedSessions: 0, totalSessions: 40 }),
    '40 buổi'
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

    assert.equal(calls.length, 2);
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
  } finally {
    apiClient.get = origGet;
    apiClient.post = origPost;
  }
});

test('resolveCoursePaymentLink links paid, pending, closed, and open courses to transactions accurately', () => {
  const term1 = { id: 'c1', courseId: 'c1', name: 'Học phí Luyện thi ĐGNL Đợt 1 (Thủ Đức)', isEnrollmentClosed: false };
  const term2 = { id: 'c2', courseId: 'c2', name: 'Học phí Luyện thi ĐGNL Đợt 2 (Thủ Đức)', isEnrollmentClosed: false };
  const closedCourse = { id: 'c3', courseId: 'c3', name: 'Khóa Tháng 7', isEnrollmentClosed: true };

  const paidByCourseName = [
    { paymentId: 'p1', orderCode: '4760', courseName: 'Học phí Luyện thi ĐGNL Đợt 1 (Thủ Đức)', status: 'PAID', paidAt: '2026-12-14T03:56:13Z' },
    { paymentId: 'p2', orderCode: '4761', courseId: 'c2', courseName: 'Học phí Luyện thi ĐGNL Đợt 2 (Thủ Đức)', status: 'PENDING', createdAt: '2026-12-14T04:00:00Z' }
  ];

  const link1 = resolveCoursePaymentLink({
    pkg: term1,
    transactionHistory: paidByCourseName,
    tuitionStatus: { isPaid: true, courseName: term1.name },
    isPaid: true
  });
  assert.equal(link1.state, 'paid');
  assert.equal(link1.transaction?.orderCode, '4760');

  const link2Locked = resolveCoursePaymentLink({
    pkg: term2,
    transactionHistory: paidByCourseName,
    tuitionStatus: { isPaid: true, courseName: term1.name },
    isPaid: true
  });
  assert.equal(link2Locked.state, 'locked_active');
  assert.equal(link2Locked.transaction, null);

  const link2PendingWhenUnpaid = resolveCoursePaymentLink({
    pkg: term2,
    transactionHistory: [paidByCourseName[1]],
    tuitionStatus: null,
    isPaid: false
  });
  assert.equal(link2PendingWhenUnpaid.state, 'pending');
  assert.equal(link2PendingWhenUnpaid.transaction?.orderCode, '4761');

  const link3 = resolveCoursePaymentLink({
    pkg: closedCourse,
    transactionHistory: paidByCourseName,
    tuitionStatus: { isPaid: true, courseName: term1.name },
    isPaid: true
  });
  assert.equal(link3.state, 'closed');
  assert.equal(link3.transaction, null);

  const link2Open = resolveCoursePaymentLink({
    pkg: term2,
    transactionHistory: [],
    tuitionStatus: null,
    isPaid: false
  });
  assert.equal(link2Open.state, 'open');
  assert.equal(link2Open.transaction, null);

  const stalePendingLink = resolveCoursePaymentLink({
    pkg: { ...term1, finalAmount: 140000 },
    transactionHistory: [
      { paymentId: 'p-old', orderCode: '4837', courseId: 'c1', courseName: term1.name, amount: 280000, status: 'PENDING' }
    ],
    tuitionStatus: null,
    isPaid: false
  });
  assert.equal(stalePendingLink.state, 'open');
  assert.equal(stalePendingLink.transaction, null);
});
