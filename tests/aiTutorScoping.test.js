import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scopeInteractions,
  resolveWorkflowStage,
  canTeacherEditInteraction,
  getReportedAiMessageText
} from '../src/utils/aiTutorScoping.js';

const mockInteractions = [
  {
    id: 'int-1',
    student_id: 'std-class-1-a',
    student_name: 'Nguyễn Văn A',
    class_id: 'cls-1',
    class_name: 'Lớp 12A1',
    student_reported: true
  },
  {
    id: 'int-2',
    student_id: 'std-class-1-b',
    student_name: 'Trần Thị B',
    class_id: 'cls-1',
    class_name: 'Lớp 12A1',
    student_reported: false
  },
  {
    id: 'int-3',
    student_id: 'std-class-2-c',
    student_name: 'Lê Văn C',
    class_id: 'cls-2',
    class_name: 'Lớp 12A2',
    student_reported: true
  },
  {
    id: 'int-4',
    student_id: 'std-class-3-d',
    student_name: 'Phạm Thị D',
    class_id: 'cls-3',
    class_name: 'Lớp 12A3',
    student_reported: true
  }
];

test('director role sees all interactions when selectedClassId is all', () => {
  const result = scopeInteractions({
    interactions: mockInteractions,
    isTeacher: false,
    selectedClassId: 'all'
  });
  assert.equal(result.length, 4);
});

test('director role filters strictly by selectedClassId when specified', () => {
  const result = scopeInteractions({
    interactions: mockInteractions,
    isTeacher: false,
    selectedClassId: 'cls-2'
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'int-3');
});

test('teacher role scopes strictly to their assigned class and does not leak others', () => {
  const result = scopeInteractions({
    interactions: mockInteractions,
    isTeacher: true,
    selectedClassId: 'cls-1',
    selectedClassName: 'Lớp 12A1',
    teacherClasses: [{ id: 'cls-1', name: 'Lớp 12A1' }]
  });

  // Only reported interaction int-1 is returned; int-2 is unreported so it is hidden
  assert.equal(result.length, 1);
  assert.deepEqual(result.map(i => i.id), ['int-1']);
});

test('teacher role never sees unreported normal student chats while director sees all', () => {
  const classInteractions = [
    { id: 'rep-1', class_id: 'cls-1', student_reported: true },
    { id: 'norm-1', class_id: 'cls-1', student_reported: false },
    { id: 'norm-2', class_id: 'cls-1', student_reported: false }
  ];
  const teacherResult = scopeInteractions({
    interactions: classInteractions,
    isTeacher: true,
    selectedClassId: 'cls-1',
    teacherClasses: [{ id: 'cls-1', name: 'Lớp 12A1' }]
  });
  assert.equal(teacherResult.length, 1);
  assert.equal(teacherResult[0].id, 'rep-1');

  // Academic Director retains full audit visibility across all chats
  const directorResult = scopeInteractions({
    interactions: classInteractions,
    isTeacher: false,
    selectedClassId: 'cls-1'
  });
  assert.equal(directorResult.length, 3);
});

test('teacher role matches interactions by class student roster', () => {
  const interactionsWithGenericClass = [
    {
      id: 'int-gen-1',
      student_id: 'std-class-1-a',
      class_id: 'unknown_class',
      class_name: 'Lớp phụ trách',
      student_reported: true
    },
    {
      id: 'int-gen-2',
      student_id: 'std-other-student',
      class_id: 'unknown_class',
      class_name: 'Lớp phụ trách',
      student_reported: true
    }
  ];

  const result = scopeInteractions({
    interactions: interactionsWithGenericClass,
    isTeacher: true,
    selectedClassId: 'cls-1',
    selectedClassName: 'Lớp 12A1',
    classStudentIds: new Set(['std-class-1-a', 'std-class-1-b']),
    teacherClasses: [{ id: 'cls-1', name: 'Lớp 12A1' }]
  });

  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'int-gen-1');
});

test('teacher with no assigned classes gets an empty list', () => {
  const result = scopeInteractions({
    interactions: mockInteractions,
    isTeacher: true,
    selectedClassId: '',
    teacherClasses: []
  });
  assert.equal(result.length, 0);
});

test('manager role sees reported or escalated interactions scoped by campus while hiding normal chats', () => {
  const campusInteractions = [
    { id: 'mgr-1', campus_id: 'campus-td', class_id: 'cls-1', student_reported: true, workflow_status: 'PENDING_MANAGER_REVIEW' },
    { id: 'mgr-norm', campus_id: 'campus-td', class_id: 'cls-1', student_reported: false },
    { id: 'mgr-other', campus_id: 'campus-q10', class_id: 'cls-9', student_reported: true, workflow_status: 'PENDING_MANAGER_REVIEW' }
  ];

  const result = scopeInteractions({
    interactions: campusInteractions,
    isManager: true,
    managerCampusId: 'campus-td',
    selectedClassId: 'all'
  });

  assert.deepEqual(result.map((item) => item.id), ['mgr-1']);
});

test('manager role excludes raw PENDING_TEACHER_REVIEW reports not yet submitted by teacher', () => {
  const managerItems = [
    { id: 'raw-unhandled', campus_id: 'campus-td', student_reported: true, workflow_status: 'PENDING_TEACHER_REVIEW' },
    { id: 'pending-mgr', campus_id: 'campus-td', student_reported: true, workflow_status: 'PENDING_MANAGER_REVIEW' },
    { id: 'returned-gv', campus_id: 'campus-td', student_reported: true, workflow_status: 'REJECTED_RETURN_TO_TEACHER' },
    { id: 'approved-mgr', campus_id: 'campus-td', student_reported: true, workflow_status: 'APPROVED_BY_MANAGER' }
  ];

  const result = scopeInteractions({
    interactions: managerItems,
    isManager: true,
    managerCampusId: 'campus-td',
    selectedClassId: 'all'
  });

  assert.deepEqual(result.map((item) => item.id), ['pending-mgr', 'returned-gv', 'approved-mgr']);
});

test('teacher role with selectedClassId=all sees reported items across all assigned classes', () => {
  const result = scopeInteractions({
    interactions: mockInteractions,
    isTeacher: true,
    selectedClassId: 'all',
    teacherClasses: [
      { id: 'cls-1', name: 'Lớp 12A1' },
      { id: 'cls-3', name: 'Lớp 12A3' }
    ]
  });

  assert.deepEqual(result.map((i) => i.id), ['int-1', 'int-4']);
});

test('canTeacherEditInteraction locks during PENDING_MANAGER_REVIEW and APPROVED_BY_MANAGER, unlocks on REJECTED', () => {
  assert.equal(canTeacherEditInteraction({ student_reported: true, workflow_status: 'PENDING_TEACHER_REVIEW' }), true);
  assert.equal(canTeacherEditInteraction({ student_reported: true, workflow_status: 'REJECTED_RETURN_TO_TEACHER' }), true);
  assert.equal(canTeacherEditInteraction({ student_reported: true, workflow_status: 'PENDING_MANAGER_REVIEW' }), false);
  assert.equal(canTeacherEditInteraction({ student_reported: true, workflow_status: 'APPROVED_BY_MANAGER' }), false);
  assert.equal(resolveWorkflowStage({ student_reported: false }), 'NORMAL');
  assert.equal(
    getReportedAiMessageText({
      ai_guidance_transcript: [
        { role: 'student', text: 'Câu hỏi' },
        { role: 'tutor', text: 'Gợi ý bước 1' },
        { role: 'tutor', text: 'Gợi ý bước 2 bị sai' }
      ]
    }),
    'Gợi ý bước 2 bị sai'
  );
});

