import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCleanRealExamPayload,
  normalizeCohortSummary,
  normalizeOutcomeItem,
  validateRealExamForm
} from '../src/utils/outcomeValidation.js';

const FIXED_TODAY = '2026-11-29';

test('validateRealExamForm rejects negative, >1200, non-integer scores and future dates', () => {
  assert.equal(
    validateRealExamForm({ examPhase: 'PHASE_1', examDate: '2026-04-05', officialScore: -1 }, FIXED_TODAY).isValid,
    false
  );
  assert.equal(
    validateRealExamForm({ examPhase: 'PHASE_1', examDate: '2026-04-05', officialScore: 1201 }, FIXED_TODAY).isValid,
    false
  );
  assert.equal(
    validateRealExamForm({ examPhase: 'PHASE_1', examDate: '2026-04-05', officialScore: 812.5 }, FIXED_TODAY).isValid,
    false
  );
  assert.equal(
    validateRealExamForm({ examPhase: 'PHASE_1', examDate: '2026-12-01', officialScore: 850 }, FIXED_TODAY).isValid,
    false
  );
});

test('validateRealExamForm blocks OS-01 admission fields and BR-B immutable snapshot spoofing', () => {
  const withAdmission = validateRealExamForm(
    {
      examPhase: 'PHASE_1',
      examDate: '2026-04-05',
      officialScore: 900,
      isAdmitted: true
    },
    FIXED_TODAY
  );
  assert.equal(withAdmission.isValid, false);
  assert.ok(withAdmission.errors.scope);

  const withBaselineSpoof = validateRealExamForm(
    {
      examPhase: 'PHASE_2',
      examDate: '2026-06-01',
      officialScore: 900,
      baselineScore: 500
    },
    FIXED_TODAY
  );
  assert.equal(withBaselineSpoof.isValid, false);
  assert.ok(withBaselineSpoof.errors.scope);
});

test('buildCleanRealExamPayload strips unauthorized fields and builds valid OS-01 payload', () => {
  const valid = validateRealExamForm(
    {
      examPhase: 'PHASE_2',
      examDate: '2026-06-07',
      officialScore: 865,
      courseRating: 5,
      courseFeedback: '  Lộ trình học rất sát năng lực  '
    },
    FIXED_TODAY
  );
  assert.equal(valid.isValid, true);

  const payload = buildCleanRealExamPayload({
    examPhase: 'PHASE_2',
    examDate: '2026-06-07',
    officialScore: '865',
    courseRating: 5,
    courseFeedback: '  Lộ trình học rất sát năng lực  ',
    admittedUniversity: 'IGNORED',
    baselineScore: 400
  });

  assert.deepEqual(payload, {
    examYear: 2026,
    examPhase: 'PHASE_2',
    examDate: '2026-06-07',
    officialScore: 865,
    allowUpdateExisting: false,
    courseRating: 5,
    courseFeedback: 'Lộ trình học rất sát năng lực'
  });
  assert.equal('admittedUniversity' in payload, false);
  assert.equal('baselineScore' in payload, false);
});

test('normalizeCohortSummary strictly suppresses all KPIs when sample size N < 5 (BR-E)', () => {
  const suppressed = normalizeCohortSummary({
    sample_size: 4,
    avg_score_gain: 140,
    goal_achievement_rate: 75,
    sem_accuracy_rate: 80
  });

  assert.equal(suppressed.sampleSize, 4);
  assert.equal(suppressed.isSuppressedByPrivacy, true);
  assert.equal(suppressed.avgScoreGain, null);
  assert.equal(suppressed.goalAchievementRate, null);
  assert.equal(suppressed.semAccuracyRate, null);

  const allowed = normalizeCohortSummary({
    sample_size: 5,
    avg_score_gain: 132.5,
    score_gain_sample_size: 4,
    score_gain_excluded_count: 1,
    goal_achievement_rate: 80,
    goal_met_count: 4,
    goal_sample_size: 5,
    sem_accuracy_rate: 75,
    forecast_sample_size: 4,
    forecast_excluded_count: 1
  });

  assert.equal(allowed.sampleSize, 5);
  assert.equal(allowed.isSuppressedByPrivacy, false);
  assert.equal(allowed.avgScoreGain, 132.5);
  assert.equal(allowed.scoreGainExcludedCount, 1);
  assert.equal(allowed.goalAchievementRate, 80);
  assert.equal(allowed.semAccuracyRate, 75);
  assert.equal(allowed.forecastExcludedCount, 1);
});

test('normalizeOutcomeItem preserves self-reported and missing-baseline states accurately (BR-C)', () => {
  const item = normalizeOutcomeItem({
    exam_result_id: '11111111-1111-4111-8111-111111111111',
    exam_year: 2026,
    exam_phase: 'PHASE_1',
    exam_date: '2026-04-05',
    official_score: 790,
    baseline_score: null,
    score_gain: null,
    target_score: 780,
    is_goal_met: true,
    is_self_reported: true,
    proof_image_url: 'https://example.com/score.png'
  });

  assert.equal(item.officialScore, 790);
  assert.equal(item.baselineScore, null);
  assert.equal(item.scoreGain, null);
  assert.equal(item.isGoalMet, true);
  assert.equal(item.isSelfReported, true);
  assert.equal(item.hasProofAttachment, true);
  assert.match(item.dataSourceLabel, /tự khai/i);
});

test('normalizeOutcomeItem enriches student metadata and strips Hoc phi prefix from courseName', () => {
  const item = normalizeOutcomeItem({
    exam_result_id: '22222222-2222-4222-8222-222222222222',
    student_name: 'Huỳnh Tấn Đạt',
    student_email: 'datht.hs@veval.edu.vn',
    school_name: 'THPT Nguyễn Hữu Huân',
    course_code: 'DGNL-DOT1-TD',
    course_name: 'Học phí Luyện thi ĐGNL Đợt 1 (Thủ Đức)',
    exam_year: 2026,
    exam_phase: 'PHASE_1',
    exam_date: '2026-03-29',
    official_score: 865,
    baseline_score: 640,
    score_gain: 225,
    is_verified: true
  });

  assert.equal(item.studentName, 'Huỳnh Tấn Đạt');
  assert.equal(item.studentEmail, 'datht.hs@veval.edu.vn');
  assert.equal(item.schoolName, 'THPT Nguyễn Hữu Huân');
  assert.equal(item.courseCode, 'DGNL-DOT1-TD');
  assert.equal(item.courseName, 'Khóa Luyện thi ĐGNL Đợt 1 (Thủ Đức)');
  assert.equal(item.isVerified, true);
});
