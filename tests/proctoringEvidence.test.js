import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockExamService } from '../src/services/mockExamService.js';
import {
  buildZipArchive,
  dataUrlToUint8Array,
  formatSnapshotFilename,
  isProctoringFlagged,
  normalizeTeacherMockSubmission
} from '../src/utils/proctoringEvidence.js';

test('mockExamService exposes teacherSubmissions and snapshots endpoints', async () => {
  const calls = [];
  const service = createMockExamService({
    get: async (url) => {
      calls.push(url);
      return { data: { ok: true } };
    }
  });

  await service.getSnapshots('sub-123');
  await service.getTeacherSubmissions('class-456', { flaggedOnly: true });
  await service.getTeacherSubmissions('ALL');

  assert.deepEqual(calls, [
    '/api/practice/mock-exams/sub-123/snapshots',
    '/api/practice/mock-exams/teacher-submissions?classId=class-456&flaggedOnly=true',
    '/api/practice/mock-exams/teacher-submissions'
  ]);
});

test('isProctoringFlagged flags >= 3 departures, flagged statuses, or face-absent snapshots', () => {
  assert.equal(isProctoringFlagged({ tabDepartureCount: 2, status: 'COMPLETED', integrityStatus: 'NORMAL' }), false);
  assert.equal(isProctoringFlagged({ tabDepartureCount: 3, status: 'COMPLETED', integrityStatus: 'NORMAL' }), true);
  assert.equal(isProctoringFlagged({ tabDepartureCount: 0, status: 'UNDER_REVIEW' }), true);
  assert.equal(isProctoringFlagged({ tabDepartureCount: 0, integrityStatus: 'FLAGGED_FOR_REVIEW' }), true);
  assert.equal(
    isProctoringFlagged({
      tabDepartureCount: 0,
      status: 'COMPLETED',
      snapshots: [{ faceDetected: true }, { faceDetected: false }]
    }),
    true
  );
});

test('normalizeTeacherMockSubmission preserves submissionId, snapshotsCount, and zero score without fake 850', () => {
  const normalized = normalizeTeacherMockSubmission({
    submissionId: 'sub-999',
    studentId: 'stu-1',
    examId: 'ex-1',
    totalScore: 0,
    snapshotsCount: 4,
    tabDepartureCount: 3,
    status: 'UNDER_REVIEW',
    integrityStatus: 'FLAGGED_FOR_REVIEW'
  });

  assert.equal(normalized.id, 'sub-999');
  assert.equal(normalized.submissionId, 'sub-999');
  assert.equal(normalized.score, 0);
  assert.equal(normalized.snapshotsCount, 4);
  assert.equal(normalized.proctoringStatus, 'FLAGGED');
});

test('dataUrlToUint8Array decodes base64 JPEG data URLs and rejects invalid URLs', () => {
  const payload = Buffer.from('hello-jpeg').toString('base64');
  const bytes = dataUrlToUint8Array(`data:image/jpeg;base64,${payload}`);
  assert.ok(bytes instanceof Uint8Array);
  assert.equal(Buffer.from(bytes).toString('utf8'), 'hello-jpeg');
  assert.equal(dataUrlToUint8Array('https://example.com/a.jpg'), null);
});

test('formatSnapshotFilename formats clean ASCII names with face status', () => {
  const name = formatSnapshotFilename(
    { capturedAt: '2026-12-03T12:15:30Z', faceDetected: false },
    0,
    'Nguyễn Minh Khôi'
  );
  assert.equal(name, '01_nguyen-minh-khoi_2026-12-03T12-15-30_vang-mat.jpg');
});

test('buildZipArchive generates valid ZIP headers, entry counts, and filenames', () => {
  const imgBytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
  const jsonBytes = new TextEncoder().encode('{"ok":true}');
  const archive = buildZipArchive([
    { name: 'snapshots/01.jpg', data: imgBytes },
    { name: 'bien-ban-giam-sat.json', data: jsonBytes }
  ]);

  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  // Local file header signature PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // End of central directory signature PK\x05\x06 at archive.length - 22
  const eocdOffset = archive.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);

  const text = Buffer.from(archive).toString('utf8');
  assert.ok(text.includes('snapshots/01.jpg'));
  assert.ok(text.includes('bien-ban-giam-sat.json'));
});

