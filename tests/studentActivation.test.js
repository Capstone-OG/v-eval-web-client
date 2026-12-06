import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canStudentOpenPaidModal,
  getDiagnosticGateState,
  getStudentActivation,
  getStudentTabGate,
  isStudentTabLocked,
  shouldRequireDiagnosticGate
} from '../src/utils/studentActivation.js';

const complete = {
  diagnosticComplete: true,
  user: { fullName: 'Student', phone: '0912345678' },
  profile: { schoolName: 'THPT', targetScore: 900, examDate: '2027-03-29', studyHoursDay: 2.5 },
  paid: true, today: '2026-11-20'
};

test('requires diagnostic before profile or payment, even if already paid', () => {
  assert.equal(getStudentActivation({ ...complete, diagnosticComplete: false }).step, 'diagnostic');
});
test('requires saved profile before payment, even if already paid', () => {
  assert.equal(getStudentActivation({ ...complete, profile: {} }).step, 'profile');
});
test('complete profile and unpaid proceeds to payment', () => {
  assert.equal(getStudentActivation({ ...complete, paid: false }).step, 'payment');
});
test('only confirmed payment opens roadmap', () => {
  assert.equal(getStudentActivation(complete).step, 'ready');
  assert.equal(getStudentActivation({ ...complete, paid: 'true' }).step, 'payment');
});
test('profile can proceed without any device-local aspiration', () => {
  assert.equal(getStudentActivation({ ...complete, paid: false }).step, 'payment');
});
test('invalid and missing exam dates need correction', () => {
  for (const examDate of ['2027-02-30', '']) {
    assert.equal(getStudentActivation({ ...complete, profile: { ...complete.profile, examDate } }).step, 'profile');
  }
});
test('completed profile from the reported case allows payment with a past date and no parent', () => {
  const result = getStudentActivation({
    diagnosticComplete: true, paid: false,
    user: { fullName: 'a123', phone: '0909880099' },
    profile: { schoolName: 'THPT Chuyên Lê Hồng Phong', targetScore: 850, examDate: '2026-03-29', studyHoursDay: 2.5 }
  });
  assert.equal(result.step, 'payment');
  assert.deepEqual(result.missing, []);
});
test('today is a valid planned date', () => {
  assert.equal(getStudentActivation({ ...complete, profile: { ...complete.profile, examDate: complete.today } }).step, 'ready');
});
test('missing account contact details cannot be replaced by profile defaults', () => {
  assert.equal(getStudentActivation({ ...complete, user: {} }).step, 'profile');
});
test('invalid target or daily hours needs profile correction', () => {
  for (const profile of [{ ...complete.profile, targetScore: 1300 }, { ...complete.profile, studyHoursDay: 0 }]) {
    assert.equal(getStudentActivation({ ...complete, profile }).step, 'profile');
  }
});

test('shouldRequireDiagnosticGate blocks new student without completed diagnostic on dashboard', () => {
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'student', appView: 'dashboard', activationStep: 'diagnostic' }),
    true
  );
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'student', appView: 'dashboard', activationStep: 'loading' }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'student', appView: 'dashboard', activationStep: 'error' }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'student', appView: 'dashboard', activationStep: 'profile' }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'student', appView: 'dashboard', activationStep: 'payment' }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({
      role: 'student',
      appView: 'dashboard',
      activationStep: 'diagnostic',
      latestDiagnosticResult: { submissionId: 'sub-1' }
    }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({
      role: 'student',
      appView: 'dashboard',
      activationStep: 'diagnostic',
      activationRoadmapActive: true
    }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({
      role: 'student',
      appView: 'dashboard',
      activationStep: 'diagnostic',
      studentDashboard: { roadmapProgress: { totalMilestones: 5 } }
    }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'teacher', appView: 'dashboard', activationStep: 'diagnostic' }),
    false
  );
  assert.equal(
    shouldRequireDiagnosticGate({ role: 'student', appView: 'landing', activationStep: 'diagnostic' }),
    false
  );
});

test('getDiagnosticGateState handles checking, blocked, and active diagnostic tab transitions cleanly', () => {
  assert.equal(
    getDiagnosticGateState({ role: 'student', appView: 'dashboard', activeTab: 'dashboard', activationStep: 'loading' }),
    'checking'
  );
  assert.equal(
    getDiagnosticGateState({ role: 'student', appView: 'dashboard', activeTab: 'tuition', activationStep: 'diagnostic' }),
    'blocked'
  );
  assert.equal(
    getDiagnosticGateState({ role: 'student', appView: 'dashboard', activeTab: 'diagnostic', activationStep: 'diagnostic' }),
    'allow'
  );
  assert.equal(
    getDiagnosticGateState({
      role: 'student',
      appView: 'dashboard',
      activeTab: 'dashboard',
      activationStep: 'loading',
      latestDiagnosticResult: { submissionId: 'sub-done' }
    }),
    'allow'
  );
  assert.equal(
    getDiagnosticGateState({ role: 'student', appView: 'dashboard', activeTab: 'dashboard', activationStep: 'error' }),
    'allow'
  );
});

test('getStudentTabGate blocks tuition during profile step and locks paid tabs until payment is ready', () => {
  for (const tab of [
    'tuition',
    'roadmap',
    'adaptive-practice',
    'foundation-knowledge',
    'mistake-notebook',
    'worksheets',
    'quiz-practice',
    'mock-exam',
    'mock',
    'schedule',
    'analytics',
    'outcomes'
  ]) {
    assert.equal(
      getStudentTabGate({ role: 'student', activeTab: tab, activationStep: 'profile' }),
      'blocked',
      `profile step should block ${tab}`
    );
  }
  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'settings', activationStep: 'profile' }), 'allow');
  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'dashboard', activationStep: 'profile' }), 'allow');

  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'tuition', activationStep: 'payment' }), 'allow');
  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'foundation-knowledge', activationStep: 'payment' }), 'blocked');
  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'schedule', activationStep: 'payment' }), 'blocked');
  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'mock-exam', activationStep: 'payment' }), 'blocked');
  assert.equal(canStudentOpenPaidModal({ role: 'student', activationStep: 'payment' }), false);

  assert.equal(getStudentTabGate({ role: 'student', activeTab: 'foundation-knowledge', activationStep: 'ready' }), 'allow');
  assert.equal(canStudentOpenPaidModal({ role: 'student', activationStep: 'ready' }), true);
  assert.equal(isStudentTabLocked({ role: 'student', tabId: 'tuition', activationStep: 'profile' }), true);
  assert.equal(isStudentTabLocked({ role: 'student', tabId: 'tuition', activationStep: 'payment' }), false);
  assert.equal(isStudentTabLocked({ role: 'student', tabId: 'mistake-notebook', activationStep: 'payment' }), true);
  assert.equal(isStudentTabLocked({ role: 'student', tabId: 'mistake-notebook', activationStep: 'ready' }), false);
  assert.equal(getStudentTabGate({ role: 'teacher', activeTab: 'foundation-knowledge', activationStep: 'profile' }), 'allow');
});

test('dedicated worksheets follow the same activation access as the timetable', () => {
  for (const activationStep of ['diagnostic', 'profile', 'payment', 'loading', 'error', 'ready']) {
    const ready = activationStep === 'ready';
    assert.equal(getStudentTabGate({ role: 'student', activeTab: 'worksheets', activationStep }), ready ? 'allow' : 'blocked');
    assert.equal(isStudentTabLocked({ role: 'student', tabId: 'worksheets', activationStep }), !ready);
    assert.equal(
      getStudentTabGate({ role: 'student', activeTab: 'worksheets', activationStep }),
      getStudentTabGate({ role: 'student', activeTab: 'schedule', activationStep })
    );
  }
});
