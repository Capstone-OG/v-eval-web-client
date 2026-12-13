/**
 * aiTutorScoping.js
 * Scopes AI Tutor interactions strictly by role:
 * - Teacher: ONLY reported interactions belonging to their assigned classes/students
 * - Academic Manager: ONLY teacher-submitted proposals & reviewed/returned items (no raw unsubmitted chats)
 * - Academic Director: Full system visibility (including normal chats)
 */

export function resolveWorkflowStage(item = {}) {
  const wf = String(item.workflow_status || item.workflowStatus || '').trim().toUpperCase();
  if (
    wf === 'PENDING_TEACHER_REVIEW' ||
    wf === 'PENDING_MANAGER_REVIEW' ||
    wf === 'APPROVED_BY_MANAGER' ||
    wf === 'REJECTED_RETURN_TO_TEACHER'
  ) {
    return wf;
  }
  if (item.mentor_resolution || item.mentorResolution) {
    return 'APPROVED_BY_MANAGER';
  }
  if (item.student_reported || item.studentReported) {
    return 'PENDING_TEACHER_REVIEW';
  }
  return 'NORMAL';
}

export function canTeacherEditInteraction(item = {}) {
  const stage = resolveWorkflowStage(item);
  return stage === 'PENDING_TEACHER_REVIEW' || stage === 'REJECTED_RETURN_TO_TEACHER';
}

export function getReportedAiMessageText(item = {}) {
  const transcript = Array.isArray(item.ai_guidance_transcript) ? item.ai_guidance_transcript : [];
  for (let idx = transcript.length - 1; idx >= 0; idx -= 1) {
    const turn = transcript[idx];
    if (turn && (turn.role === 'tutor' || turn.role === 'ai') && typeof turn.text === 'string' && turn.text.trim()) {
      return turn.text.trim();
    }
  }
  return '';
}

export function scopeInteractions({
  interactions = [],
  isTeacher = false,
  isManager = false,
  managerCampusId = '',
  selectedClassId = '',
  selectedClassName = '',
  classStudentIds = null,
  teacherClasses = []
}) {
  if (!Array.isArray(interactions)) return [];

  // Academic Manager: review-only scope (only teacher-handled/submitted/reviewed items within campus)
  if (isManager && !isTeacher) {
    const targetCampus = String(managerCampusId || '').trim().toLowerCase();
    return interactions.filter((item) => {
      const stage = resolveWorkflowStage(item);
      const hasManagerWorkflowItem =
        stage === 'PENDING_MANAGER_REVIEW' ||
        stage === 'APPROVED_BY_MANAGER' ||
        stage === 'REJECTED_RETURN_TO_TEACHER' ||
        Boolean(item.proposal);
      if (!hasManagerWorkflowItem) return false;

      if (targetCampus) {
        const itemCampus = String(item.campus_id || item.campusId || '').trim().toLowerCase();
        if (itemCampus && itemCampus !== targetCampus) return false;
      }

      if (selectedClassId && selectedClassId !== 'all') {
        const targetId = String(selectedClassId).toLowerCase();
        const targetName = String(selectedClassName || selectedClassId || '').toLowerCase();
        const itemClassId = String(item.class_id || item.classId || '').toLowerCase();
        const itemClassName = String(item.class_name || item.className || '').toLowerCase();
        return itemClassId === targetId || (targetName && itemClassName === targetName);
      }

      return true;
    });
  }

  // Academic Director: retains full visibility across all chats (optionally filtered by class)
  if (!isTeacher) {
    if (selectedClassId && selectedClassId !== 'all') {
      const targetId = String(selectedClassId).toLowerCase();
      const targetName = String(selectedClassName || selectedClassId || '').toLowerCase();
      return interactions.filter((item) => {
        const itemClassId = String(item.class_id || item.classId || '').toLowerCase();
        const itemClassName = String(item.class_name || item.className || '').toLowerCase();
        return itemClassId === targetId || (targetName && itemClassName === targetName);
      });
    }
    return interactions;
  }

  // Teacher role: strictly scope to assigned classes and reported/workflow items only
  if (!selectedClassId && teacherClasses.length === 0) {
    return [];
  }

  const targetClassId = String(selectedClassId || '').toLowerCase();
  const targetClassName = String(selectedClassName || '').toLowerCase();
  const teacherClassIds = new Set(
    (teacherClasses || []).map((c) => String(c.id || '').toLowerCase()).filter(Boolean)
  );
  const teacherClassNames = new Set(
    (teacherClasses || []).map((c) => String(c.name || '').trim().toLowerCase()).filter(Boolean)
  );

  const studentIdSet = classStudentIds
    ? new Set(
        (Array.isArray(classStudentIds) ? classStudentIds : Array.from(classStudentIds))
          .map((id) => String(id || '').toLowerCase())
          .filter(Boolean)
      )
    : null;

  return interactions.filter((item) => {
    const stage = resolveWorkflowStage(item);
    const isReportedOrWorkflow = Boolean(
      item.student_reported ||
      item.studentReported ||
      item.proposal ||
      item.mentor_resolution ||
      item.mentorResolution ||
      (stage !== 'NORMAL')
    );
    if (!isReportedOrWorkflow) {
      return false;
    }

    const itemClassId = String(item.class_id || item.classId || '').toLowerCase();
    const itemClassName = String(item.class_name || item.className || '').trim().toLowerCase();
    const itemStudentId = String(item.student_id || item.studentId || '').toLowerCase();

    if (targetClassId === 'all') {
      if (studentIdSet && studentIdSet.size > 0 && studentIdSet.has(itemStudentId)) {
        return true;
      }
      if (itemClassId && teacherClassIds.has(itemClassId)) {
        return true;
      }
      if (itemClassName && teacherClassNames.has(itemClassName)) {
        return true;
      }
      return false;
    }

    if (studentIdSet && studentIdSet.size > 0 && studentIdSet.has(itemStudentId)) {
      return true;
    }
    if (targetClassId && itemClassId === targetClassId) {
      return true;
    }
    if (targetClassName && itemClassName === targetClassName) {
      return true;
    }

    return false;
  });
}
