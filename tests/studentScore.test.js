import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveSubmissionEstimatedScore,
  reconcileStudentDashboardScore,
} from '../src/utils/studentScore.js';

test('resolveSubmissionEstimatedScore computes V-ACT 1200 scale from 30-question diagnostic counts', () => {
  const score = resolveSubmissionEstimatedScore({
    examType: 'DIAGNOSTIC',
    status: 'COMPLETED',
    totalQuestions: 30,
    totalCorrect: 18,
    totalScore: 18,
    theta0: 0.41,
  });
  assert.equal(score, 720);
});

test('reconcileStudentDashboardScore repairs 0 score and "0 - 25" without fabricating a client SEM interval', () => {
  const reconciled = reconcileStudentDashboardScore(
    {
      currentEstimatedScore: 0,
      confidenceInterval: '0 - 25',
      roadmapProgress: { completedMilestones: 14, totalMilestones: 20, progressPercentage: 70 },
    },
    [
      {
        studentId: 'stu-1',
        examType: 'MOCK_EXAM',
        status: 'COMPLETED',
        totalQuestions: 120,
        totalCorrect: 0,
        totalScore: 0,
        completedAt: '2026-12-01T12:00:00Z',
      },
      {
        studentId: 'stu-1',
        examType: 'DIAGNOSTIC',
        status: 'COMPLETED',
        totalQuestions: 30,
        totalCorrect: 21,
        totalScore: 21,
        theta0: 0.85,
        completedAt: '2026-11-30T12:00:00Z',
      },
    ]
  );

  assert.equal(reconciled.currentEstimatedScore, 840);
  assert.equal(reconciled.confidenceInterval, 'Chưa có dữ liệu');
  assert.equal(reconciled.needsOnboarding, false);
});

test('reconcileStudentDashboardScore aligns Overview score, interval, and target with active Forecast and Outcome records', () => {
  const reconciled = reconcileStudentDashboardScore(
    {
      currentEstimatedScore: 1120,
      confidenceInterval: '1075 - 1165',
      targetScore: 950,
    },
    [
      {
        studentId: 'stu-1',
        examType: 'DIAGNOSTIC',
        status: 'COMPLETED',
        totalQuestions: 30,
        totalCorrect: 28,
        totalScore: 28,
        completedAt: '2026-12-01T10:00:00Z',
      },
    ],
    null,
    {
      forecast: {
        predictedScore: 1135,
        scoreRange: { min: 1100, max: 1170 },
        lastUpdated: '2026-12-01T11:00:00Z',
      },
    },
    {
      currentTargetScore: 940,
      immutableCourseEndScore: 1135,
      immutableCourseEndMin: 1100,
      immutableCourseEndMax: 1170,
    }
  );

  assert.equal(reconciled.currentEstimatedScore, 1135);
  assert.equal(reconciled.confidenceInterval, '1100 - 1170');
  assert.equal(reconciled.targetScore, 940);
});
