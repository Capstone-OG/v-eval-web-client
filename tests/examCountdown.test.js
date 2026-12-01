import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveUpcomingExam, computeDaysLeft } from '../src/utils/examCountdown.js';

test('resolveUpcomingExam uses real academicTerms endDate matching navbar countdown', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  const terms = [
    {
      name: 'Đợt 1 — Luyện thi ĐGNL 2026–2027 (Cơ sở 1 - Thủ Đức)',
      code: 'DOT1_2026',
      endDate: '2026-12-15T10:00:00Z',
    },
  ];
  const result = resolveUpcomingExam(terms, null, null, now);
  assert.ok(result);
  assert.equal(result.type, 'academic_term');
  assert.equal(result.daysLeft, 14);
});

test('resolveUpcomingExam falls back to activeCourseEndDate when academicTerms are empty', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const result = resolveUpcomingExam([], { activeCourseEndDate: '2026-12-21T00:00:00Z' }, null, now);
  assert.ok(result);
  assert.equal(result.type, 'course_end');
  assert.equal(result.daysLeft, 20);
});

test('resolveUpcomingExam returns null instead of fabricating hardcoded exam dates when DB has none', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  assert.equal(resolveUpcomingExam([], null, null, now), null);
  assert.equal(computeDaysLeft(null, now), null);
});

