import { avatarInitials } from '../../../utils/accountPresentation.js';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import DirectorPageOverviewHeader from './DirectorPageOverviewHeader.jsx';
import {
  Bot,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  Sparkles,
  Layers,
  Search,
  ArrowRight,
  RefreshCw,
  FileText,
  Check,
  X,
  MessageSquare,
  Award,
  Zap,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import MathText from '../../../components/common/MathText.jsx';
import FlaggedQuestionsReviewPanel from './DirectorFlaggedQuestionsReviewPanel.jsx';
import { getPendingFlagCount } from '../../../utils/questionFlagStore.js';
import { practiceService } from '../../../services/practiceService.js';
import {
  scopeInteractions,
  resolveWorkflowStage,
  canTeacherEditInteraction,
  getReportedAiMessageText
} from '../../../utils/aiTutorScoping.js';
import { formatAiTranscriptMessage, formatReportReason, normalizeTutorOptionLetter } from '../../../utils/aiSessionManager.js';
import { toast } from '../../../context/ToastContext.jsx';

const buildProposalFromServer = (item) => {
  const workflowStatus = item.workflow_status || item.workflowStatus || null;
  const rawProp = item.teacher_proposal || item.teacherProposal || null;
  const actionType = String(
    item.teacher_action_type || item.teacherActionType || rawProp?.action_type || ''
  ).toUpperCase();

  if (!workflowStatus && !rawProp && !actionType) {
    return null;
  }

  return {
    type: actionType === 'EXEMPLAR' ? 'exemplar' : actionType === 'TRAP' ? 'trap' : actionType === 'VERIFIED_ACCURATE' ? 'verified' : 'fix',
    actionType: actionType || 'PEDAGOGICAL_FIX',
    interactionId: item.id || item.interaction_id || item.interactionId,
    teacherName: item.teacher_name || item.teacherName || rawProp?.teacher_name || 'Giảng viên phụ trách',
    teacherId: item.teacher_id || item.teacherId || rawProp?.teacher_id || null,
    teacherNotes: item.teacher_notes || item.teacherNotes || rawProp?.teacher_notes || '',
    goldenSolution: rawProp?.golden_solution || '',
    socraticSteps: Array.isArray(rawProp?.socratic_steps) ? rawProp.socratic_steps.join('\n') : (rawProp?.socratic_steps || ''),
    trapCode: rawProp?.trap_code || '',
    trapName: rawProp?.trap_name || '',
    trapOption: normalizeTutorOptionLetter(rawProp?.trap_option || item.student_selected_option, 'B'),
    trapExplanation: rawProp?.trap_explanation || '',
    trapSocraticHint: rawProp?.trap_socratic_hint || '',
    proposedAt: item.teacher_handled_at || item.teacherHandledAt || item.created_at || new Date().toISOString(),
    status: workflowStatus || 'PENDING_MANAGER_REVIEW'
  };
};

export default function DirectorAiTutorModerationView({ currentUser, onBackToDashboard, role = 'director' }) {
  const isTeacher = role === 'teacher';
  const isManager = role === 'manager';
  const isDirector = !isTeacher && !isManager;
  const isApprover = isManager || isDirector;

  // Clean class name helper to prevent duplicate prefixes (e.g. "Lớp Lớp...")
  const formatClassName = (name) => {
    if (!name) return 'Lớp phụ trách';
    const trimmed = String(name).trim();
    return trimmed.toLowerCase().startsWith('lớp') ? trimmed : `Lớp ${trimmed}`;
  };

  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [pendingQuestionFlags, setPendingQuestionFlags] = useState(() => getPendingFlagCount());
  // Teachers and Campus Managers open directly on AI Tutor workflow; Directors can toggle Flagged Questions
  const [workspaceSection, setWorkspaceSection] = useState(() =>
    (isDirector && getPendingFlagCount() > 0 ? 'flagged_questions' : 'ai_tutor')
  );
  const [filterMode, setFilterMode] = useState(() => (isManager ? 'proposals' : 'pending')); // 'pending' | 'proposals' | 'all' | 'resolved' | 'reported'
  const [searchQuery, setSearchQuery] = useState('');

  // Listen for question flag count changes
  useEffect(() => {
    const handleFlagChange = () => {
      setPendingQuestionFlags(getPendingFlagCount());
    };
    window.addEventListener('storage', handleFlagChange);
    return () => window.removeEventListener('storage', handleFlagChange);
  }, []);

  // Teacher dynamic classes and student roster mapping
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [loadingTeacherClasses, setLoadingTeacherClasses] = useState(false);
  const [classStudentsMap, setClassStudentsMap] = useState({}); // { [classId]: Set<studentId> }
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');

  // Form: Teacher unified edit & submission / Manager review notes
  const [actionTab, setActionTab] = useState(() => (isTeacher ? 'teacher_handle' : 'override')); // Director: 'override' | 'add_trap' | 'verify'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [teacherHandleMode, setTeacherHandleMode] = useState('PEDAGOGICAL_FIX'); // 'PEDAGOGICAL_FIX' | 'VERIFIED_ACCURATE'
  const [teacherIncludeTrap, setTeacherIncludeTrap] = useState(false);
  const [teacherHandleNotes, setTeacherHandleNotes] = useState('');
  const [managerReviewNotes, setManagerReviewNotes] = useState('');

  // Form: Override / Propose Golden Exemplar
  const [goldenSolution, setGoldenSolution] = useState('');
  const [socraticSteps, setSocraticSteps] = useState('');

  // Form: Add / Propose Novel Cognitive Trap
  const [trapCode, setTrapCode] = useState('');
  const [trapName, setTrapName] = useState('');
  const [trapOption, setTrapOption] = useState('B');
  const [trapExplanation, setTrapExplanation] = useState('');
  const [trapSocraticHint, setTrapSocraticHint] = useState('');

  // Form: Verify & Dismiss (Director only)
  const [verifyNotes, setVerifyNotes] = useState('');

  // Load interactions from real PostgreSQL-backed API
  const loadInteractions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await practiceService.getAiTutorInteractions({
        reportedOnly: isTeacher || isManager,
        limit: isDirector ? 100 : 250
      });
      const rawList = Array.isArray(data) ? data : data?.items || [];

      const list = rawList.map((item) => {
        const sid = item.student_id ? String(item.student_id).slice(0, 6).toUpperCase() : 'HS';
        const qid = item.question_id ? String(item.question_id).slice(0, 8).toUpperCase() : '';
        const itemId = item.id || item.interaction_id || item.interactionId;
        const workflowStatus = item.workflow_status || item.workflowStatus || (item.mentor_resolution ? 'APPROVED_BY_MANAGER' : item.student_reported ? 'PENDING_TEACHER_REVIEW' : null);
        const proposalObj = buildProposalFromServer(item);

        return {
          id: itemId,
          student_id: item.student_id || 'unknown',
          student_name: item.student_name || item.studentName || (item.student_id ? `Học sinh ${sid}` : 'Học sinh'),
          class_name: item.class_name || item.className || 'Lớp phụ trách',
          class_id: item.class_id || item.classId || null,
          campus_id: item.campus_id || item.campusId || null,
          question_id: item.question_id,
          question_latex:
            item.question_latex ||
            item.core_theory_latex ||
            item.questionLatex ||
            (qid ? `Câu hỏi khảo thí #${qid}` : 'Nội dung câu hỏi khảo thí'),
          core_theory_latex: item.core_theory_latex || item.coreTheoryLatex || '',
          options: item.options || null,
          student_selected_option: normalizeTutorOptionLetter(item.student_selected_option || item.studentSelectedOption) || 'Chưa chọn',
          correct_option: normalizeTutorOptionLetter(item.correct_option || item.correctOption) || 'Chưa xác định',
          archetype_pattern_id: item.archetype_pattern_id || item.archetypePatternId || null,
          pattern_code: item.pattern_code || item.patternCode || 'AI_TUTOR',
          pattern_name: item.pattern_name || item.patternName || 'Chuyên đề ôn tập',
          matched_trap_id: item.matched_trap_id || item.matchedTrapId || null,
          trap_code: item.trap_code || item.trapCode || null,
          trap_name: item.trap_name || item.trapName || (item.trap_code ? 'Bẫy tư duy' : null),
          misconception_explanation: item.misconception_explanation || item.misconceptionExplanation || '',
          ai_guidance_transcript: Array.isArray(item.ai_guidance_transcript) ? item.ai_guidance_transcript : [],
          student_reported: Boolean(item.student_reported ?? item.studentReported),
          report_reason: formatReportReason(
            item.report_reason || item.reportReason || item.reason,
            item.student_reported ? 'Học sinh báo cáo câu trả lời của trợ lý AI cần thẩm duyệt sư phạm' : ''
          ),
          reported_at: item.reported_at || item.reportedAt || null,
          validation_status: item.validation_status || item.validationStatus || 'PASSED',
          mentor_resolution: item.mentor_resolution || item.mentorResolution || null,
          workflow_status: workflowStatus,
          teacher_id: item.teacher_id || item.teacherId || null,
          teacher_name: item.teacher_name || item.teacherName || null,
          teacher_action_type: item.teacher_action_type || item.teacherActionType || null,
          teacher_notes: item.teacher_notes || item.teacherNotes || '',
          teacher_handled_at: item.teacher_handled_at || item.teacherHandledAt || null,
          manager_id: item.manager_id || item.managerId || null,
          manager_name: item.manager_name || item.managerName || null,
          manager_decision: item.manager_decision || item.managerDecision || null,
          manager_notes: item.manager_notes || item.managerNotes || '',
          manager_reviewed_at: item.manager_reviewed_at || item.managerReviewedAt || null,
          mentor_notes: item.manager_notes || item.mentor_notes || '',
          created_at: item.created_at || item.createdAt || new Date().toISOString(),
          proposal: workflowStatus === 'PENDING_MANAGER_REVIEW' ? proposalObj : null,
          proposalHistory: proposalObj
        };
      });

      setInteractions(list);
    } catch (err) {
      console.warn('[AiTutorModerationView] Error loading interactions:', err?.message);
      setInteractions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInteractions();
  }, [loadInteractions]);

  // 1. Fetch Dynamic Classes assigned to this Teacher
  useEffect(() => {
    if (!isTeacher) return;
    let isMounted = true;
    const fetchTeacherClasses = async () => {
      setLoadingTeacherClasses(true);
      try {
        const teacherId = currentUser?.id || currentUser?.teacherId || currentUser?.userId;
        const classes = await practiceService.getClasses({ teacherId });
        if (isMounted) {
          let formatted = (classes || []).map((c) => ({
            id: c.classId || c.id || c.class_id,
            name: c.className || c.name || c.class_name || `Lớp ${c.classId || c.id}`
          })).filter((c) => Boolean(c.id));

          // Fallback if getClasses returns empty: derive directly from backend-scoped interactions
          if (formatted.length === 0) {
            if (currentUser?.classId) {
              formatted = [{
                id: currentUser.classId,
                name: currentUser.className || 'Lớp phụ trách'
              }];
            } else if (interactions.length > 0) {
              const classMap = new Map();
              interactions.forEach((item) => {
                const cId = item.class_id || item.classId;
                const cName = item.class_name || item.className || 'Lớp phụ trách';
                if (cId && !classMap.has(cId)) {
                  classMap.set(cId, { id: cId, name: cName });
                }
              });
              formatted = Array.from(classMap.values());
            }
          }

          setTeacherClasses(formatted);
          setSelectedClassFilter((prev) => {
            if (!prev || prev === 'all') return 'all';
            const exists = formatted.some((c) => String(c.id).toLowerCase() === String(prev).toLowerCase());
            return exists ? prev : 'all';
          });
        }
      } catch (err) {
        console.warn('[AiTutorModerationView] Failed to fetch teacher classes:', err?.message);
        if (isMounted) {
          if (currentUser?.classId) {
            setTeacherClasses([{ id: currentUser.classId, name: currentUser.className || 'Lớp phụ trách' }]);
          } else {
            setTeacherClasses([]);
          }
          setSelectedClassFilter('all');
        }
      } finally {
        if (isMounted) setLoadingTeacherClasses(false);
      }
    };
    fetchTeacherClasses();
    return () => {
      isMounted = false;
    };
  }, [isTeacher, currentUser, interactions]);

  // 2. Fetch Class Roster (Student IDs) for all Teacher classes so both 'all' and single-class filter stay exact
  useEffect(() => {
    if (!isTeacher || teacherClasses.length === 0) return;
    const classesToFetch =
      selectedClassFilter && selectedClassFilter !== 'all'
        ? teacherClasses.filter((c) => String(c.id).toLowerCase() === String(selectedClassFilter).toLowerCase())
        : teacherClasses;

    const missing = classesToFetch.filter((c) => c.id && !classStudentsMap[c.id]);
    if (missing.length === 0) return;

    let isMounted = true;
    const fetchClassRosters = async () => {
      const results = await Promise.allSettled(
        missing.map(async (cls) => {
          const data = await practiceService.getClassHeatmap(cls.id);
          const rows = Array.isArray(data?.rows) ? data.rows : [];
          return {
            classId: cls.id,
            studentIds: new Set(
              rows.map((r) => String(r.student_id || r.studentId || '').toLowerCase()).filter(Boolean)
            )
          };
        })
      );
      if (!isMounted) return;
      const updates = {};
      results.forEach((res) => {
        if (res.status === 'fulfilled' && res.value?.classId) {
          updates[res.value.classId] = res.value.studentIds;
        }
      });
      if (Object.keys(updates).length > 0) {
        setClassStudentsMap((prev) => ({ ...prev, ...updates }));
      }
    };
    fetchClassRosters();
    return () => {
      isMounted = false;
    };
  }, [isTeacher, selectedClassFilter, teacherClasses, classStudentsMap]);

  // Active class object and student roster
  const selectedClassObj = useMemo(() => {
    if (!isTeacher || selectedClassFilter === 'all') return null;
    return (
      teacherClasses.find((c) => String(c.id).toLowerCase() === String(selectedClassFilter).toLowerCase()) ||
      null
    );
  }, [isTeacher, teacherClasses, selectedClassFilter]);

  const activeRosterSet = useMemo(() => {
    if (!isTeacher) return null;
    if (!selectedClassFilter || selectedClassFilter === 'all') {
      const merged = new Set();
      teacherClasses.forEach((cls) => {
        const roster = classStudentsMap[cls.id];
        if (roster) {
          roster.forEach((id) => merged.add(id));
        }
      });
      return merged.size > 0 ? merged : null;
    }
    return classStudentsMap[selectedClassFilter] || null;
  }, [isTeacher, selectedClassFilter, teacherClasses, classStudentsMap]);

  // Extract distinct classes for Director class filter dropdown
  const availableClasses = useMemo(() => {
    if (isTeacher) return [];
    const classSet = new Set();
    interactions.forEach((item) => {
      if (item.class_name) classSet.add(item.class_name);
    });
    return Array.from(classSet);
  }, [isTeacher, interactions]);

  // Scoped interactions based on Role, Selected Class, Campus and Student Roster
  const scopedInteractions = useMemo(() => {
    return scopeInteractions({
      interactions,
      isTeacher,
      isManager,
      managerCampusId: currentUser?.campusId || '',
      selectedClassId: selectedClassFilter,
      selectedClassName: selectedClassObj?.name || (selectedClassFilter && selectedClassFilter !== 'all' ? selectedClassFilter : ''),
      classStudentIds: activeRosterSet,
      teacherClasses
    });
  }, [interactions, isTeacher, isManager, currentUser?.campusId, selectedClassFilter, selectedClassObj, activeRosterSet, teacherClasses]);

  // Filtered interaction list based on Role, Class, Status Tab, Search
  const filteredList = useMemo(() => {
    const matched = scopedInteractions.filter((item) => {
      const stage = resolveWorkflowStage(item);
      const isPendingManager = stage === 'PENDING_MANAGER_REVIEW';
      const isResolved = stage === 'APPROVED_BY_MANAGER';
      const isReturned = stage === 'REJECTED_RETURN_TO_TEACHER';
      const isTeacherPending = stage === 'PENDING_TEACHER_REVIEW' || isReturned;

      // 1. Tab filter per role
      const effectiveMode =
        isTeacher && (filterMode === 'all' || filterMode === 'reported')
          ? 'pending'
          : isManager && (filterMode === 'all' || filterMode === 'reported' || filterMode === 'pending')
            ? 'proposals'
            : filterMode;

      if (effectiveMode === 'pending') {
        if (isTeacher) {
          if (!isTeacherPending) return false;
        } else if (stage !== 'PENDING_TEACHER_REVIEW') {
          return false;
        }
      } else if (effectiveMode === 'returned') {
        if (!isReturned) return false;
      } else if (effectiveMode === 'proposals') {
        if (!isPendingManager) return false;
      } else if (effectiveMode === 'resolved') {
        if (!isResolved) return false;
      } else if (effectiveMode === 'reported') {
        if (!item.student_reported) return false;
      }

      // 2. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (item.student_name || '').toLowerCase().includes(q);
        const matchesQuestion = (item.question_latex || '').toLowerCase().includes(q);
        const matchesPattern = (item.pattern_name || '').toLowerCase().includes(q) || (item.pattern_code || '').toLowerCase().includes(q);
        const matchesTrap = (item.trap_name || '').toLowerCase().includes(q);
        if (!matchesName && !matchesQuestion && !matchesPattern && !matchesTrap) return false;
      }
      return true;
    });

    if (isTeacher && filterMode === 'pending') {
      return [...matched].sort((a, b) => {
        const aRet = resolveWorkflowStage(a) === 'REJECTED_RETURN_TO_TEACHER' ? 0 : 1;
        const bRet = resolveWorkflowStage(b) === 'REJECTED_RETURN_TO_TEACHER' ? 0 : 1;
        return aRet - bRet;
      });
    }
    return matched;
  }, [scopedInteractions, filterMode, searchQuery, isTeacher, isManager]);

  // Status counts & dynamic telemetry strictly derived from scopedInteractions
  const counts = useMemo(() => {
    const resolved = scopedInteractions.filter((i) => resolveWorkflowStage(i) === 'APPROVED_BY_MANAGER').length;
    const proposalsCount = scopedInteractions.filter((i) => resolveWorkflowStage(i) === 'PENDING_MANAGER_REVIEW').length;
    const returned = scopedInteractions.filter((i) => resolveWorkflowStage(i) === 'REJECTED_RETURN_TO_TEACHER').length;
    const pending = scopedInteractions.filter((i) => {
      const stage = resolveWorkflowStage(i);
      return isTeacher
        ? stage === 'PENDING_TEACHER_REVIEW' || stage === 'REJECTED_RETURN_TO_TEACHER'
        : stage === 'PENDING_TEACHER_REVIEW';
    }).length;
    const reported = scopedInteractions.filter((i) => Boolean(i.student_reported)).length;

    return {
      total: scopedInteractions.length,
      pending,
      returned,
      resolved,
      reported,
      proposalsCount
    };
  }, [scopedInteractions, isTeacher]);

  // Selected item reference
  const selectedItem = useMemo(() => {
    return filteredList.find((item) => item.id === selectedId) || filteredList[0] || null;
  }, [filteredList, selectedId]);

  // Synchronize selectedId with filteredList
  useEffect(() => {
    if (filteredList.length > 0) {
      const exists = filteredList.some((item) => item.id === selectedId);
      if (!exists) {
        const firstPending = filteredList.find((i) => {
          const st = resolveWorkflowStage(i);
          return isManager ? st === 'PENDING_MANAGER_REVIEW' : st === 'REJECTED_RETURN_TO_TEACHER' || st === 'PENDING_TEACHER_REVIEW';
        });
        setSelectedId(firstPending ? firstPending.id : filteredList[0].id);
      }
    } else {
      setSelectedId(null);
    }
  }, [filteredList, selectedId, isManager]);

  // Pre-fill action forms when selected item changes
  useEffect(() => {
    if (selectedItem) {
      const prop = selectedItem.proposal || selectedItem.proposalHistory;
      const reportedAiReply = getReportedAiMessageText(selectedItem);
      if (prop && prop.goldenSolution) {
        setGoldenSolution(prop.goldenSolution);
        setSocraticSteps(prop.socraticSteps || '');
      } else if (isTeacher) {
        setGoldenSolution(reportedAiReply || selectedItem.core_theory_latex || '');
        setSocraticSteps('');
      } else {
        setGoldenSolution(
          selectedItem.core_theory_latex ||
          (selectedItem.pattern_name ? `Lời giải chuẩn hóa chuyên môn: ${selectedItem.pattern_name}` : '')
        );
        setSocraticSteps('');
      }

      if (prop && (prop.trapName || prop.trapCode || prop.trapExplanation)) {
        setTeacherIncludeTrap(true);
        setTrapCode(prop.trapCode || '');
        setTrapName(prop.trapName || '');
        setTrapOption(prop.trapOption || 'B');
        setTrapExplanation(prop.trapExplanation || '');
        setTrapSocraticHint(prop.trapSocraticHint || '');
      } else {
        setTeacherIncludeTrap(false);
        setTrapCode(selectedItem.trap_code ? `${selectedItem.trap_code}_REVISED` : (selectedItem.pattern_code ? `TRAP_${selectedItem.pattern_code}` : ''));
        setTrapName(selectedItem.trap_name || '');
        setTrapOption(normalizeTutorOptionLetter(selectedItem.student_selected_option, 'B'));
        setTrapExplanation(selectedItem.misconception_explanation || '');
        setTrapSocraticHint('');
      }
      setTeacherHandleMode(
        prop?.actionType === 'VERIFIED_ACCURATE' ? 'VERIFIED_ACCURATE' : 'PEDAGOGICAL_FIX'
      );
      setTeacherHandleNotes(selectedItem.teacher_notes || prop?.teacherNotes || '');
      setManagerReviewNotes('');
      setVerifyNotes('');
    }
  }, [selectedItem, isTeacher]);

  const socraticReliability = useMemo(() => {
    if (counts.total === 0) return '100.0';
    const accurateCount = counts.total - counts.pending;
    return Math.max(70, Math.min(100, (accurateCount / counts.total) * 100)).toFixed(1);
  }, [counts]);

  const exemplarsCount = useMemo(() => {
    return scopedInteractions.filter((i) => i.mentor_resolution === 'OVERRIDDEN_EXEMPLAR_SAVED').length;
  }, [scopedInteractions]);

  const trapsCount = useMemo(() => {
    return scopedInteractions.filter((i) => i.mentor_resolution === 'NEW_TRAP_ADDED' || Boolean(i.matched_trap_id)).length;
  }, [scopedInteractions]);

  // --- TEACHER ACTIONS: Xử lý báo cáo & gửi sang Manager duyệt (PostgreSQL thật) ---
  const submitTeacherHandling = async ({
    actionType,
    teacherNotes = '',
    goldenSolutionVal = null,
    socraticStepsArr = [],
    trapCodeVal = null,
    trapNameVal = null,
    trapOptionVal = null,
    trapExplanationVal = null,
    trapSocraticHintVal = null,
    successMessage
  }) => {
    if (!selectedItem) return;
    try {
      setIsSubmitting(true);
      await practiceService.teacherHandleAiTutorReport({
        interactionId: selectedItem.id,
        actionType,
        teacherNotes: teacherNotes.trim(),
        teacherId: currentUser?.userId || currentUser?.id || currentUser?.teacherId || null,
        teacherName: currentUser?.fullName || currentUser?.name || 'Giảng viên phụ trách',
        goldenSolution: goldenSolutionVal,
        socraticSteps: socraticStepsArr,
        correctOption: normalizeTutorOptionLetter(selectedItem.correct_option) || null,
        trapCode: trapCodeVal,
        trapName: trapNameVal,
        trapOption: trapOptionVal,
        trapExplanation: trapExplanationVal,
        trapSocraticHint: trapSocraticHintVal,
        submitToManager: true
      });
      await loadInteractions();
      toast.success(successMessage);
    } catch (err) {
      toast.error('Không thể gửi báo cáo xử lý lên máy chủ: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTeacherUnifiedSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem || !canTeacherEditInteraction(selectedItem)) return;

    const cleanNotes = teacherHandleNotes.trim();
    const cleanSolution = goldenSolution.trim();
    const stepsList = (socraticSteps || '').split('\n').map((s) => s.trim()).filter(Boolean);

    if (teacherHandleMode === 'VERIFIED_ACCURATE') {
      if (!cleanNotes) {
        toast.error('Vui lòng nhập nhận xét xác nhận gửi Academic Manager.');
        return;
      }
      await submitTeacherHandling({
        actionType: 'VERIFIED_ACCURATE',
        teacherNotes: cleanNotes,
        successMessage: 'Đã gửi xác nhận lên Academic Manager xét duyệt!'
      });
      return;
    }

    if (!cleanSolution && !cleanNotes) {
      toast.error('Vui lòng nhập nội dung chỉnh sửa lời giải hoặc giải thích sư phạm cho học sinh.');
      return;
    }

    if (teacherIncludeTrap && (!trapName.trim() || !trapExplanation.trim())) {
      toast.error('Vui lòng nhập Tên bẫy và Giải thích sai lầm tư duy nếu chọn gắn kèm Bẫy tư duy.');
      return;
    }

    const resolvedActionType = cleanSolution
      ? 'EXEMPLAR'
      : teacherIncludeTrap && trapName.trim()
        ? 'TRAP'
        : 'PEDAGOGICAL_FIX';

    await submitTeacherHandling({
      actionType: resolvedActionType,
      teacherNotes: cleanNotes || 'Giảng viên đã chỉnh sửa nội dung hướng dẫn sư phạm theo phản ánh của học sinh.',
      goldenSolutionVal: cleanSolution || null,
      socraticStepsArr: stepsList,
      trapCodeVal: teacherIncludeTrap ? trapCode.trim() : null,
      trapNameVal: teacherIncludeTrap ? trapName.trim() : null,
      trapOptionVal: teacherIncludeTrap ? trapOption : null,
      trapExplanationVal: teacherIncludeTrap ? trapExplanation.trim() : null,
      trapSocraticHintVal: teacherIncludeTrap ? trapSocraticHint.trim() : null,
      successMessage: 'Đã gửi bản chỉnh sửa lên Academic Manager xét duyệt!'
    });
  };

  // --- MANAGER / DIRECTOR ACTIONS: Phê duyệt hoặc Trả lại báo cáo Giáo viên đã xử lý ---
  const handleApproveProposal = async () => {
    if (!selectedItem) return;
    try {
      setIsSubmitting(true);
      await practiceService.managerReviewAiTutorReport({
        interactionId: selectedItem.id,
        decision: 'APPROVED',
        managerNotes: managerReviewNotes.trim() || 'Academic Manager đã kiểm tra và phê duyệt bản chỉnh sửa của Giảng viên.',
        managerId: currentUser?.userId || currentUser?.id || null,
        managerName: currentUser?.fullName || currentUser?.name || (isManager ? 'Academic Manager' : 'Giám đốc học thuật')
      });
      setManagerReviewNotes('');
      await loadInteractions();
      toast.success('Đã phê duyệt bản chỉnh sửa của Giảng viên, lưu hệ thống và hiển thị cho học sinh!');
    } catch (err) {
      toast.error('Lỗi khi phê duyệt đề xuất: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectProposal = async () => {
    if (!selectedItem) return;
    const reason = managerReviewNotes.trim();
    if (reason.length < 3) {
      toast.error('Vui lòng nhập lý do từ chối cụ thể (tối thiểu 3 ký tự) để Giảng viên tiếp tục chỉnh sửa!');
      return;
    }
    try {
      setIsSubmitting(true);
      await practiceService.managerReviewAiTutorReport({
        interactionId: selectedItem.id,
        decision: 'REJECTED',
        managerNotes: reason,
        managerId: currentUser?.userId || currentUser?.id || null,
        managerName: currentUser?.fullName || currentUser?.name || (isManager ? 'Academic Manager' : 'Giám đốc học thuật')
      });
      setManagerReviewNotes('');
      await loadInteractions();
      toast.info('Đã từ chối và trả lại bản đề xuất để Giảng viên phụ trách tiếp tục chỉnh sửa.');
    } catch (err) {
      toast.error('Lỗi khi từ chối đề xuất: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Director / Manager Direct Action 1: Submit Override Golden Exemplar
  const handleOverrideExemplar = async (e) => {
    e.preventDefault();
    if (!selectedItem || !goldenSolution.trim()) return;

    try {
      setIsSubmitting(true);
      const stepsList = socraticSteps.split('\n').filter((s) => s.trim().length > 0);
      await practiceService.overrideTutorExemplar({
        interactionId: selectedItem.id,
        archetypePatternId: selectedItem.archetype_pattern_id || selectedItem.archetypePatternId || null,
        questionLatex: selectedItem.question_latex,
        goldenSolution: goldenSolution.trim(),
        correctOption: normalizeTutorOptionLetter(selectedItem.correct_option) || null,
        explanationSteps: stepsList
      });

      await loadInteractions();
      toast.success('Đã lưu Lời Giải Mẫu Chuẩn vào Knowledge Graph thành công!');
    } catch (err) {
      toast.error('Lỗi khi lưu lời giải mẫu: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Director / Manager Direct Action 2: Submit Add Novel Cognitive Trap
  const handleAddTrap = async (e) => {
    e.preventDefault();
    if (!selectedItem || !trapCode.trim() || !trapName.trim()) return;

    try {
      setIsSubmitting(true);
      await practiceService.addTutorNovelTrap({
        interactionId: selectedItem.id,
        archetypePatternId: selectedItem.archetype_pattern_id || selectedItem.archetypePatternId || null,
        trapCode: trapCode.trim(),
        trapName: trapName.trim(),
        wrongOption: normalizeTutorOptionLetter(trapOption, 'B'),
        misconceptionExplanation: trapExplanation.trim(),
        socraticHint: trapSocraticHint.trim()
      });

      await loadInteractions();
      toast.success(`Đã bổ sung Bẫy tư duy mới (${trapCode.trim()}) vào Knowledge Graph thành công!`);
    } catch (err) {
      toast.error('Lỗi khi thêm bẫy tư duy: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Director / Manager Direct Action 3: Verify / Mark as Accurate
  const handleVerifyAccurate = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      setIsSubmitting(true);
      await practiceService.resolveTutorReport({
        interactionId: selectedItem.id,
        resolution: 'VERIFIED_ACCURATE',
        notes: verifyNotes.trim() || 'Học sinh hiểu nhầm. Câu trả lời của Gia sư AI hoàn toàn đúng chuẩn sư phạm gợi mở.',
        reviewerId: currentUser?.userId || currentUser?.id || null,
        reviewerName: currentUser?.fullName || currentUser?.name || (isManager ? 'Quản lý học vụ' : 'Giám đốc học thuật')
      });

      await loadInteractions();
      toast.success('Đã xác nhận phản hồi của AI đạt chuẩn & đóng báo cáo!');
    } catch (err) {
      toast.error('Lỗi khi xác nhận phản hồi: ' + (err?.message || 'Lỗi hệ thống'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 w-full pb-12 font-sans">
      {/* 1. Header: Unified 2-Zone Architectural Masthead + 180° Socratic Reliability Gauge for Manager & Director */}
      {isManager || isDirector ? (() => {
        const reliabilityClamped = Math.min(100, Math.max(0, Number(socraticReliability || 0)));
        const arcRadius = 52;
        const arcLength = Math.PI * arcRadius;
        const filledLen = (reliabilityClamped / 100) * arcLength;
        const gaugeStroke =
          reliabilityClamped >= 85
            ? '#137A55'
            : reliabilityClamped >= 65
              ? '#D49A2A'
              : '#C83E3B';
        const gaugeBadge =
          reliabilityClamped >= 85
            ? { label: 'Ổn định cao', cls: 'bg-[#E2F3EC] border-[#B4DFCE] text-[#0E5138]' }
            : reliabilityClamped >= 65
              ? { label: 'Cần rà soát', cls: 'bg-[#FBF3DA] border-[#EAD494] text-[#73420A]' }
              : { label: 'Cảnh báo thấp', cls: 'bg-[#FCE3E1] border-[#EEACA8] text-[#8C1922]' };

        return (
          <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
            <div className="flex flex-col xl:flex-row">
              {/* Left Zone: Open 3-KPI Editorial Strip, Filters & Actions (Zero duplicate page header) */}
              <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-5 lg:px-7 flex flex-col justify-between gap-4 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                <div className="space-y-3.5">
                  <div className="grid grid-cols-3 divide-x-2 divide-slate-200/85">
                    <div className="pr-4 sm:pr-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-blue-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span>{isDirector ? 'Chờ thẩm định' : 'Chờ xét duyệt'}</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-blue-700 tabular-nums leading-none">
                        {isDirector ? counts.pending : counts.proposalsCount}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500">
                        {isDirector ? 'Phiên cần rà soát' : 'Đề xuất từ GV'}
                      </div>
                    </div>

                    <div className="px-4 sm:px-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#73420A]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D49A2A] shrink-0" />
                        <span>{isDirector ? 'Đề xuất từ GV' : 'Đã trả lại GV'}</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-[#73420A] tabular-nums leading-none">
                        {isDirector ? counts.proposalsCount : counts.returned}
                      </div>
                      <div className="mt-2 text-[11px] font-bold text-slate-500">
                        {isDirector ? 'Bản sửa sư phạm' : 'Chờ GV sửa lại'}
                      </div>
                    </div>

                    <div className="pl-4 sm:pl-5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#0E5138]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                        <span>Đã phê duyệt</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[32px] sm:text-[34px] font-black tracking-tight text-[#0E5138] tabular-nums leading-none">
                        {counts.resolved}
                      </div>
                      <div className="mt-2 font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                        {isDirector ? `${counts.total} phiên tổng` : 'Đã áp dụng'}
                      </div>
                    </div>
                  </div>

                  <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    {isDirector
                      ? 'Tiếp nhận báo cáo sai lệch kiến thức, thẩm định đề xuất từ giảng viên và cập nhật kho tri thức Socratic.'
                      : 'Xét duyệt các bản chỉnh sửa sư phạm do Giảng viên đề xuất: phê duyệt để áp dụng vào hệ thống hoặc trả lại kèm ghi chú.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {availableClasses.length > 0 && (
                    <select
                      aria-label="Lọc theo lớp"
                      value={selectedClassFilter}
                      onChange={(e) => setSelectedClassFilter(e.target.value)}
                      className="h-10 px-3.5 rounded-xl border-2 border-slate-300/95 hover:border-blue-600 bg-white text-xs font-extrabold text-slate-900 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] focus:outline-none focus:border-blue-600 cursor-pointer max-w-[260px]"
                    >
                      <option value="all">Tất cả lớp ({availableClasses.length})</option>
                      {availableClasses.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={loadInteractions}
                    disabled={loading}
                    className="h-10 px-4 rounded-xl border-2 border-slate-300/95 hover:border-blue-600 bg-white hover:bg-blue-50/80 text-slate-800 hover:text-blue-800 text-xs font-bold inline-flex items-center gap-2 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-slate-700 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{loading ? 'Đang tải...' : 'Làm Mới'}</span>
                  </button>
                </div>
              </div>

              {/* Right Zone: 180° Precision Semicircular Socratic Reliability Gauge + 3 Clickable Queue Chips */}
              <div className="xl:w-[510px] shrink-0 bg-white px-6 py-5 lg:px-7 flex flex-col sm:flex-row items-center gap-6">
                {/* 180° Semicircular Arc Gauge */}
                <div className="flex flex-col items-center justify-center shrink-0 w-[164px]">
                  <div className="relative w-[164px] h-[94px] flex items-end justify-center">
                    <svg viewBox="0 0 140 84" className="w-full h-full overflow-visible" aria-hidden="true">
                      <path
                        d="M 18 76 A 52 52 0 0 1 122 76"
                        fill="none"
                        stroke="#CBD5E1"
                        strokeWidth="1.2"
                        strokeDasharray="2 4.5"
                        transform="translate(0,-6) scale(1.06 1.06)"
                        style={{ transformOrigin: '70px 76px' }}
                      />
                      <path
                        d="M 18 76 A 52 52 0 0 1 122 76"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="11"
                        strokeLinecap="round"
                      />
                      {filledLen > 0 && (
                        <path
                          d="M 18 76 A 52 52 0 0 1 122 76"
                          fill="none"
                          stroke={gaugeStroke}
                          strokeWidth="11"
                          strokeLinecap="round"
                          strokeDasharray={`${filledLen} ${arcLength}`}
                          className="transition-all duration-700 ease-out"
                        />
                      )}
                    </svg>
                    <div className="absolute bottom-1 inset-x-0 text-center">
                      <div className="font-mono text-[26px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                        {reliabilityClamped}%
                      </div>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[11px] font-extrabold text-slate-700 text-center">
                    Độ tin cậy Socratic
                  </div>
                  <div className="font-mono text-[10.5px] font-bold text-slate-500 tabular-nums mt-0.5">
                    {exemplarsCount} mẫu · {trapsCount} bẫy tư duy
                  </div>
                </div>

                {/* Right: Queue Status Header + 3 Interactive Stage Cards */}
                <div className="flex-1 w-full min-w-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-black text-slate-900 truncate">Hàng đợi thẩm định</div>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${gaugeBadge.cls}`}>
                      {gaugeBadge.label}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (isDirector) setWorkspaceSection('ai_tutor');
                        setFilterMode(isDirector ? 'pending' : 'proposals');
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        filterMode === (isDirector ? 'pending' : 'proposals')
                          ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-600/20'
                          : 'bg-blue-50/60 hover:bg-blue-50 border-blue-200'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span>{isDirector ? 'Cần thẩm định' : 'Chờ xét duyệt'}</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-blue-800 tabular-nums">
                        {isDirector ? `${counts.pending} phiên` : `${counts.proposalsCount} đề xuất`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isDirector) setWorkspaceSection('ai_tutor');
                        setFilterMode(isDirector ? 'proposals' : 'returned');
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        filterMode === (isDirector ? 'proposals' : 'returned')
                          ? 'bg-[#FBF3DA] border-[#D49A2A] ring-2 ring-[#D49A2A]/25'
                          : 'bg-[#FBF3DA]/65 hover:bg-[#FBF3DA] border-[#EAD494]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D49A2A] shrink-0" />
                        <span>{isDirector ? 'Đề xuất từ GV' : 'Đã trả lại GV'}</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#73420A] tabular-nums">
                        {isDirector ? `${counts.proposalsCount} đề xuất` : `${counts.returned} mục`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isDirector) setWorkspaceSection('ai_tutor');
                        setFilterMode('resolved');
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        filterMode === 'resolved'
                          ? 'bg-[#E2F3EC] border-[#137A55] ring-2 ring-[#137A55]/20'
                          : 'bg-[#E2F3EC]/65 hover:bg-[#E2F3EC] border-[#B4DFCE]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#137A55] shrink-0" />
                        <span>Đã phê duyệt</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#0E5138] tabular-nums">
                        {counts.resolved} phiên
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Integrated Director Mode Switcher Dock */}
            {isDirector && (
              <div className="border-t-2 border-slate-200/90 bg-slate-100/80 px-4 sm:px-5 lg:px-6 py-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWorkspaceSection('ai_tutor')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 whitespace-nowrap cursor-pointer transition-all ${
                    workspaceSection === 'ai_tutor'
                      ? 'bg-blue-700 text-white border-blue-700 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                      : 'bg-white text-slate-700 border-slate-300/90 hover:border-blue-500 hover:text-blue-800 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.06)]'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Kiểm duyệt Gia sư AI</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-black tabular-nums leading-none ${
                      workspaceSection === 'ai_tutor'
                        ? 'bg-white text-blue-800'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {counts.pending}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkspaceSection('flagged_questions')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 whitespace-nowrap cursor-pointer transition-all ${
                    workspaceSection === 'flagged_questions'
                      ? 'bg-blue-700 text-white border-blue-700 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                      : 'bg-white text-slate-700 border-slate-300/90 hover:border-blue-500 hover:text-blue-800 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.06)]'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Câu hỏi bị gắn cờ</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-black tabular-nums leading-none ${
                      workspaceSection === 'flagged_questions'
                        ? 'bg-white text-blue-800'
                        : 'bg-[#FCE3E1] text-[#8C1922] border border-[#EEACA8]'
                    }`}
                  >
                    {pendingQuestionFlags}
                  </span>
                </button>
              </div>
            )}
          </section>
        );
      })() : (
        <DirectorPageOverviewHeader
          icon={Bot}
          accent="teal"
          title={
            isTeacher
              ? 'Xử lý & Chỉnh sửa Phản hồi Gia sư AI'
              : 'Kiểm duyệt phản hồi Gia sư AI & Báo cáo học sinh'
          }
          subtitle={
            isTeacher
              ? 'Xem đoạn chat bị học sinh báo lỗi thuộc lớp phụ trách, chỉnh sửa nội dung chuẩn và gửi Academic Manager duyệt.'
              : 'Tiếp nhận báo cáo sai lệch kiến thức, thẩm định đề xuất từ giảng viên và cập nhật tri thức Socratic.'
          }
          statusTag={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              {isTeacher ? 'Giảng viên phụ trách' : 'Human-in-the-Loop'}
            </span>
          }
          metrics={
            isTeacher
              ? [
                  { label: 'Cần xử lý / sửa', value: `${counts.pending} câu`, tone: counts.pending > 0 ? 'amber' : 'neutral' },
                  { label: 'Chờ Manager duyệt', value: `${counts.proposalsCount}`, tone: 'blue' },
                  { label: 'Đã duyệt', value: `${counts.resolved} câu`, tone: 'emerald' }
                ]
              : [
                  { label: 'Chờ thẩm định', value: `${counts.pending}`, tone: counts.pending > 0 ? 'amber' : 'neutral' },
                  { label: 'Đề xuất từ GV', value: `${counts.proposalsCount}`, tone: 'blue' },
                  { label: 'Đã giải quyết', value: `${counts.resolved}`, tone: 'emerald' },
                  { label: 'Tổng phiên', value: `${counts.total}`, tone: 'neutral' }
                ]
          }
          actions={
            <>
              {isTeacher ? (
                teacherClasses.length > 0 && (
                  <select
                    aria-label="Lọc theo lớp phụ trách"
                    value={selectedClassFilter}
                    onChange={(e) => setSelectedClassFilter(e.target.value)}
                    className="min-h-[40px] rounded-xl bg-white border border-slate-300 px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                  >
                    <option value="all">Tất cả lớp phụ trách ({teacherClasses.length} lớp)</option>
                    {teacherClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                )
              ) : (
                availableClasses.length > 0 && (
                  <select
                    aria-label="Lọc theo lớp"
                    value={selectedClassFilter}
                    onChange={(e) => setSelectedClassFilter(e.target.value)}
                    className="min-h-[40px] rounded-xl bg-white border border-slate-300 px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                  >
                    <option value="all">Tất cả lớp ({availableClasses.length} lớp)</option>
                    {availableClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                )
              )}

              <button
                type="button"
                onClick={loadInteractions}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Làm mới dữ liệu</span>
              </button>

              {onBackToDashboard && (
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <span>Quay lại Tổng quan</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          }
          aside={
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>{isTeacher ? 'Độ tin cậy gợi mở Socratic' : 'Độ tin cậy Socratic'}</span>
                <strong className="text-base font-bold text-slate-900 tabular-nums">{socraticReliability}%</strong>
              </div>

              <div
                className="w-full bg-white h-2 rounded-full overflow-hidden border border-slate-200"
                role="progressbar"
                aria-valuenow={socraticReliability}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Độ tin cậy Socratic"
              >
                <div
                  className="bg-teal-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${socraticReliability}%` }}
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs gap-2">
                <span className="text-slate-600 font-medium">
                  {isTeacher ? 'Đóng góp chuyên môn' : 'Kho tri thức'}
                </span>
                <strong className="text-slate-900 font-semibold text-right tabular-nums">
                  {isTeacher
                    ? `${counts.proposalsCount} đề xuất`
                    : `${exemplarsCount} mẫu · ${trapsCount} bẫy`}
                </strong>
              </div>
            </>
          }
        />
      )}

      {isDirector && workspaceSection === 'flagged_questions' ? (
        <FlaggedQuestionsReviewPanel
          currentUser={currentUser}
          onPendingCountChange={setPendingQuestionFlags}
        />
      ) : (
      <>
      {/* 2. MetricsGrid: Integrated into Masthead for Manager & Director; keep Teacher cards */}
      {isManager || isDirector ? null : isTeacher ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 my-6">
          {/* TEACHER CARD 1: Pending & Returned Reports */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-rose-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Báo cáo lớp phụ trách
                </span>
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                  {counts.returned > 0 ? `${counts.returned} bị trả lại` : 'Cần xử lý'}
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{counts.pending}</span>
                <span className="text-sm font-semibold text-slate-400">/ {counts.reported} câu phản ánh</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Tình trạng lớp học:</span>
                <strong className={counts.returned > 0 ? 'text-orange-600 font-bold' : counts.pending > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                  {counts.returned > 0
                    ? `Có ${counts.returned} đề xuất bị trả lại`
                    : counts.pending > 0
                      ? 'Có câu hỏi cần chỉnh sửa'
                      : 'Lớp học ổn định'}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode(counts.returned > 0 ? 'returned' : 'pending')}
              className="w-full flex items-center justify-between text-xs font-bold text-rose-600 group-hover:text-rose-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>{counts.returned > 0 ? 'Xem mục bị Manager trả lại' : 'Lọc danh sách cần xử lý'}</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* TEACHER CARD 2: Teacher Proposals */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-amber-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đang chờ xét duyệt
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200 flex items-center gap-1">
                  <Award className="w-3 h-3 text-amber-600" />
                  Academic Manager
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-amber-600 tracking-tight">{counts.proposalsCount}</span>
                <span className="text-sm font-semibold text-slate-400">bản sửa đã gửi</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Trạng thái:</span>
                <strong className="text-amber-700 font-bold">Chờ Academic Manager duyệt</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('proposals')}
              className="w-full flex items-center justify-between text-xs font-bold text-amber-600 group-hover:text-amber-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem đề xuất đang chờ duyệt</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* TEACHER CARD 3: Approved & Visible to Students */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-emerald-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đã phê duyệt
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Hiển thị cho HS
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{counts.resolved}</span>
                <span className="text-sm font-semibold text-slate-400">câu đã duyệt</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Học sinh xem lại:</span>
                <strong className="text-emerald-700 font-bold">Hiển thị dưới lịch sử chat</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('resolved')}
              className="w-full flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem các câu đã phê duyệt</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      ) : isManager ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 my-6">
          {/* MANAGER CARD 1: Proposals awaiting Academic Manager review */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-amber-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đề xuất từ Giảng viên
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-600" />
                  Chờ xét duyệt
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-amber-600 tracking-tight">{counts.proposalsCount}</span>
                <span className="text-sm font-semibold text-slate-400">đề xuất chờ duyệt</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Phạm vi công việc:</span>
                <strong className="text-amber-700 font-bold">Duyệt hoặc Từ chối trả lại GV</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('proposals')}
              className="w-full flex items-center justify-between text-xs font-bold text-amber-600 group-hover:text-amber-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem danh sách chờ duyệt</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* MANAGER CARD 2: Approved Proposals */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-emerald-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đã phê duyệt
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Đã áp dụng
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{counts.resolved}</span>
                <span className="text-sm font-semibold text-slate-400">bản sửa đã duyệt</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Hiệu lực:</span>
                <strong className="text-emerald-700 font-bold">Lưu Graph & hiển thị cho HS</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('resolved')}
              className="w-full flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem các đề xuất đã duyệt</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* MANAGER CARD 3: Rejected / Returned to Teacher */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-orange-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đã trả lại Giảng viên
                </span>
                <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-xs font-bold border border-orange-200 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-orange-600" />
                  Chờ GV sửa lại
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-orange-600 tracking-tight">{counts.returned}</span>
                <span className="text-sm font-semibold text-slate-400">đề xuất bị từ chối</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Quy trình:</span>
                <strong className="text-orange-700 font-bold">Giảng viên tiếp tục chỉnh sửa</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('returned')}
              className="w-full flex items-center justify-between text-xs font-bold text-orange-600 group-hover:text-orange-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem các mục đã trả lại</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 my-6">
          {/* DIRECTOR CARD 1: Pending Reports */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-rose-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Yêu cầu cần xử lý
                </span>
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-rose-600" />
                  Cần xem xét
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{counts.pending}</span>
                <span className="text-sm font-semibold text-slate-400">/ {counts.reported} báo cáo</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Trạng thái hàng đợi:</span>
                <strong className={counts.pending > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                  {counts.pending > 0 ? 'Có báo cáo chờ duyệt' : 'Đã xử lý sạch'}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              className="w-full flex items-center justify-between text-xs font-bold text-rose-600 group-hover:text-rose-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Lọc danh sách chờ duyệt</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* DIRECTOR CARD 2: Proposals from Teachers */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-amber-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đề xuất từ Giảng viên
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200 flex items-center gap-1">
                  <Award className="w-3 h-3 text-amber-600" />
                  Cần thẩm định
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-amber-600 tracking-tight">{counts.proposalsCount}</span>
                <span className="text-sm font-semibold text-slate-400">đề xuất</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Phân loại:</span>
                <strong className="text-amber-700 font-bold">Lời giải mẫu & Bẫy tư duy</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('proposals')}
              className="w-full flex items-center justify-between text-xs font-bold text-amber-600 group-hover:text-amber-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem đề xuất từ Giảng viên</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* DIRECTOR CARD 3: Resolved & Ingested into Graph */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-emerald-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Đã xử lý & Lưu Graph
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Đã lưu Graph
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{counts.resolved}</span>
                <span className="text-sm font-semibold text-slate-400">phiên hoàn tất</span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>Knowledge Graph:</span>
                <strong className="text-emerald-700 font-bold">Node Exemplar & Trap</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('resolved')}
              className="w-full flex items-center justify-between text-xs font-bold text-emerald-600 group-hover:text-emerald-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem lịch sử can thiệp</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* DIRECTOR CARD 4: Total System AI Interactions Monitored */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow flex flex-col justify-between hover:border-blue-300 transition-all group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                  Giám sát hệ thống
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 flex items-center gap-1">
                  <Bot className="w-3 h-3 text-blue-600" />
                  Supabase Pooler
                </span>
              </div>

              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{counts.total}</span>
                <span className="text-sm font-semibold text-slate-400">
                  phiên đàm thoại
                </span>
              </div>

              <div className="text-xs font-semibold text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-4 flex items-center justify-between">
                <span>CSDL đàm thoại:</span>
                <strong className="text-blue-700 font-bold">
                  ai_tutor_interaction_logs
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="w-full flex items-center justify-between text-xs font-bold text-blue-600 group-hover:text-blue-700 pt-2 border-t border-slate-100 cursor-pointer"
            >
              <span>Xem toàn bộ đàm thoại</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Workspace: Split Pane (Left: Interaction Queue, Right: Inspector & Workbench) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (5 Cols): Filter Tabs, Search & Interaction Cards */}
        <div className="lg:col-span-5">
          <section className={isManager || isDirector ? 'rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden' : 'bg-white rounded-3xl p-5 border border-slate-200/80 card-shadow space-y-4'}>
            {isManager || isDirector ? (
              <>
                <div className="px-5 py-4 border-b-2 border-slate-200 flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-slate-950">
                    {isDirector ? 'Hàng đợi kiểm duyệt & đối soát' : 'Hàng đợi xét duyệt'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                    {filteredList.length} phiên
                  </span>
                </div>

                {/* Clean 2px Segmented Tabs + Search */}
                <div className="px-5 py-3 border-b-2 border-slate-200 bg-slate-50/75 space-y-2.5">
                  <div className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border-2 border-slate-300/90 bg-white text-xs font-extrabold`}>
                    {(isDirector
                      ? [
                          { id: 'pending', label: 'Cần xử lý', count: counts.pending },
                          { id: 'proposals', label: 'Đề xuất GV', count: counts.proposalsCount },
                          { id: 'reported', label: 'Báo cáo', count: counts.reported },
                          { id: 'resolved', label: 'Đã duyệt', count: counts.resolved },
                          { id: 'all', label: 'Tất cả', count: counts.total }
                        ]
                      : [
                          { id: 'proposals', label: 'Chờ duyệt', count: counts.proposalsCount },
                          { id: 'returned', label: 'Đã trả lại', count: counts.returned },
                          { id: 'resolved', label: 'Đã duyệt', count: counts.resolved }
                        ]
                    ).map((t) => {
                      const active = filterMode === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFilterMode(t.id)}
                          className={`flex-1 min-w-[72px] py-1.5 px-2 rounded-lg text-[11.5px] font-extrabold cursor-pointer transition-all inline-flex items-center justify-center gap-1 tabular-nums whitespace-nowrap ${
                            active
                              ? 'bg-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                              : 'text-slate-700 hover:text-blue-800'
                          }`}
                        >
                          <span>{t.label}</span>
                          <span className={active ? 'text-blue-100 font-mono' : 'text-slate-500 font-mono'}>
                            {t.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên học sinh, dạng bài, câu hỏi..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-10 pl-8.5 pr-8 bg-white border-2 border-slate-300/90 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:outline-none focus:border-blue-600 transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Xóa tìm kiếm"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Hàng Đợi Kiểm Duyệt &amp; Đối Soát
                    </h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                    {filteredList.length} phiên
                  </span>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setFilterMode('pending')}
                    className={`flex-1 min-w-[75px] py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      filterMode === 'pending'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Cần xử lý</span>
                    {counts.pending > 0 && (
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${filterMode === 'pending' ? 'bg-white text-rose-700' : 'bg-rose-100 text-rose-700'}`}>
                        {counts.pending}
                      </span>
                    )}
                  </button>

                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => setFilterMode('returned')}
                      className={`flex-1 min-w-[75px] py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        filterMode === 'returned'
                          ? 'bg-orange-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>Bị trả lại</span>
                      {counts.returned > 0 && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${filterMode === 'returned' ? 'bg-white text-orange-700' : 'bg-orange-100 text-orange-700'}`}>
                          {counts.returned}
                        </span>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setFilterMode('proposals')}
                    className={`flex-1 min-w-[75px] py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      filterMode === 'proposals'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{isTeacher ? 'Chờ Manager' : 'Chờ Manager duyệt'}</span>
                    {counts.proposalsCount > 0 && (
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${filterMode === 'proposals' ? 'bg-white text-amber-700' : 'bg-amber-100 text-amber-700'}`}>
                        {counts.proposalsCount}
                      </span>
                    )}
                  </button>

                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => setFilterMode('reported')}
                      className={`flex-1 min-w-[75px] py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        filterMode === 'reported'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>Báo cáo</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${filterMode === 'reported' ? 'bg-white text-indigo-700' : 'bg-indigo-100 text-indigo-700'}`}>
                        {counts.reported}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setFilterMode('resolved')}
                    className={`flex-1 min-w-[70px] py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      filterMode === 'resolved'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Đã xử lý</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${filterMode === 'resolved' ? 'bg-white text-emerald-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {counts.resolved}
                    </span>
                  </button>

                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className={`flex-1 min-w-[60px] py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        filterMode === 'all'
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-blue-800'
                      }`}
                    >
                      <span>Toàn bộ</span>
                    </button>
                  )}
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên học sinh, dạng bài, câu hỏi..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Interaction List */}
            <div className={isManager || isDirector ? 'divide-y divide-zinc-200 max-h-[640px] overflow-y-auto' : 'space-y-3 max-h-[680px] overflow-y-auto pr-1'}>
              {filteredList.length === 0 ? (
                <div className={isManager || isDirector ? 'py-12 px-5 text-center space-y-2' : 'p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 text-xs space-y-2'}>
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-900">
                    {isTeacher
                      ? selectedClassObj
                        ? `${formatClassName(selectedClassObj.name)} không có báo cáo nào`
                        : 'Các lớp bạn phụ trách không có báo cáo nào phù hợp'
                      : isManager
                        ? 'Không có đề xuất nào trong danh mục này'
                        : 'Không có phản hồi nào trong danh sách'}
                  </p>
                  <p className="text-xs text-zinc-600">
                    {isTeacher
                      ? 'Học sinh lớp bạn đang tương tác tốt với Gia sư AI. Mọi câu trả lời của trợ lý AI đều đạt độ tin cậy sư phạm.'
                      : 'Các báo cáo đã được giải quyết hoặc không khớp với bộ lọc hiện tại.'}
                  </p>
                </div>
              ) : (
                filteredList.map((item) => {
                  const isSelected = item.id === selectedId;
                  const itemProposal = item.proposal;
                  const isReturnedToTeacher = item.workflow_status === 'REJECTED_RETURN_TO_TEACHER';
                  const isResolved = item.workflow_status === 'APPROVED_BY_MANAGER' || Boolean(item.mentor_resolution);
                  const isPending = item.student_reported && !isResolved && !itemProposal;

                  // Border accent color
                  let borderAccent = 'border-l-4 border-l-slate-300';
                  if (itemProposal) borderAccent = 'border-l-4 border-l-amber-500';
                  else if (isReturnedToTeacher) borderAccent = 'border-l-4 border-l-orange-500';
                  else if (isPending) borderAccent = 'border-l-4 border-l-rose-500';
                  else if (isResolved) borderAccent = 'border-l-4 border-l-emerald-500';

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer relative group ${borderAccent} ${
                        isSelected
                          ? 'bg-blue-50/70 border-blue-300 shadow-md ring-2 ring-blue-500/20'
                          : 'bg-white hover:bg-slate-50/80 border-slate-200/80 shadow-2xs'
                      }`}
                    >
                      {/* Top Row: Student Avatar, Name, Class & Status Badge */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 shadow-xs ${
                            itemProposal
                              ? 'bg-blue-600 text-white border border-blue-600'
                              : isPending
                              ? 'bg-blue-600 text-white border border-blue-600'
                              : isResolved
                              ? 'bg-blue-600 text-white border border-blue-600'
                              : 'bg-blue-600 text-white border border-blue-600'
                          }`}>
                            {avatarInitials(item.student_name, 'HS')}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-extrabold text-slate-900 truncate">{item.student_name}</h4>
                            <p className="text-[10px] font-medium text-slate-500 truncate">{item.class_name}</p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="shrink-0 text-right">
                          {itemProposal ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                              <Award className="w-2.5 h-2.5 text-amber-600" />
                              <span>{isTeacher ? 'Đã gửi Manager' : 'Chờ Manager duyệt'}</span>
                            </span>
                          ) : isReturnedToTeacher ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-orange-100 text-orange-800 border border-orange-300">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>Manager trả lại</span>
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200 animate-pulse">
                              <Flag className="w-2.5 h-2.5" />
                              <span>Cần xử lý</span>
                            </span>
                          ) : isResolved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-2.5 h-2.5" />
                              <span>Đã duyệt</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              <span>Bình thường</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Question Preview Snippet */}
                      <div className="text-xs text-slate-700 line-clamp-2 font-medium bg-slate-50/80 p-2.5 rounded-xl mb-2.5 border border-slate-100">
                        <MathText text={item.question_latex} />
                      </div>

                      {/* Pattern & Trap Tag */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-200 truncate max-w-[210px]">
                          {item.pattern_name}
                        </span>
                        {item.trap_code && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 font-semibold border border-amber-200 truncate max-w-[140px]">
                            {item.trap_code}
                          </span>
                        )}
                        {itemProposal && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold border border-amber-300">
                            {itemProposal.type === 'exemplar'
                              ? '💡 Lời giải chuẩn'
                              : itemProposal.type === 'trap'
                              ? '⚡ Bẫy tư duy'
                              : '🛡️ Xử lý từ GV'}
                          </span>
                        )}
                      </div>

                      {/* Student Reported Reason Banner */}
                      {item.student_reported && (
                        <div className="mt-2.5 pt-2 border-t border-rose-100 text-[11px] text-rose-700 font-medium flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600 mt-0.5" />
                          <span className="line-clamp-2">{item.report_reason}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Right Column (7 Cols): Interaction Inspector & Pedagogical Workspace */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedItem ? (
            <div
              className={
                isManager || isDirector
                  ? 'rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] py-16 px-8 text-center space-y-2'
                  : 'bg-white rounded-3xl p-12 text-center border border-slate-200/80 card-shadow text-slate-400 space-y-3'
              }
            >
              <Bot className={isManager || isDirector ? 'w-10 h-10 mx-auto text-slate-400' : 'w-12 h-12 mx-auto text-blue-400 opacity-60'} />
              <p className={isManager || isDirector ? 'text-sm font-extrabold text-slate-950' : 'font-extrabold text-slate-700 text-sm'}>
                {isTeacher
                  ? 'Không gian làm việc sư phạm sẵn sàng'
                  : 'Chọn một phiên tương tác bên trái để xem chi tiết'}
              </p>
              <p className={isManager || isDirector ? 'text-xs text-slate-600 max-w-md mx-auto' : 'text-xs text-slate-400'}>
                {isTeacher
                  ? 'Vui lòng chọn một câu hỏi bị phản ánh từ danh sách bên trái để xem chi tiết đề bài, nhật ký đàm thoại và gửi đề xuất sư phạm.'
                  : 'Hiển thị đề bài, đáp án đối soát, nhật ký hội thoại và đề xuất từ Giảng viên để thẩm định.'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Inspection Card Container */}
              <div
                className={
                  isManager || isDirector
                    ? 'bg-white rounded-2xl p-6 sm:p-7 border-2 border-slate-300/95 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] space-y-5'
                    : 'bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 card-shadow space-y-5'
                }
              >
                {/* Header: Code, Badges & Student Metadata */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-black font-mono">
                        {selectedItem.pattern_code}
                      </span>
                      {selectedItem.student_reported && (
                        <span className="px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5">
                          <Flag className="w-3.5 h-3.5 text-rose-600" />
                          <span>Học sinh báo cáo lỗi</span>
                        </span>
                      )}
                      {selectedItem.mentor_resolution && (
                        <span className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{selectedItem.mentor_resolution}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                      {selectedItem.pattern_name}
                    </h3>
                  </div>

                  <div className="text-right text-xs text-slate-500">
                    <div className="font-black text-slate-900 text-sm">{selectedItem.student_name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(selectedItem.created_at).toLocaleString('vi-VN')}
                    </div>
                  </div>
                </div>

                {/* Student Report Reason Highlight Box */}
                {selectedItem.student_reported && (
                  <div className="p-4 bg-rose-50/80 border-2 border-rose-200 rounded-2xl space-y-1.5 animate-fade">
                    <div className="flex items-center gap-2 text-rose-800 font-extrabold text-xs">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Ý kiến phản ánh từ học sinh:</span>
                    </div>
                    <p className="text-xs text-rose-900 font-semibold leading-relaxed pl-6">
                      "{selectedItem.report_reason}"
                    </p>
                  </div>
                )}

                {/* Section: Manager Rejection Note returned to Teacher */}
                {selectedItem.workflow_status === 'REJECTED_RETURN_TO_TEACHER' && (
                  <div className="p-4 bg-orange-50/90 border-2 border-orange-300 rounded-2xl space-y-1.5 animate-fade">
                    <div className="flex items-center gap-2 text-orange-900 font-extrabold text-xs">
                      <AlertTriangle className="w-4 h-4 text-orange-600" />
                      <span>Quản lý ({selectedItem.manager_name || 'Manager'}) đã trả lại báo cáo để Giáo viên bổ sung:</span>
                    </div>
                    <p className="text-xs text-orange-950 font-semibold leading-relaxed pl-6">
                      "{selectedItem.manager_notes || 'Vui lòng bổ sung chi tiết xử lý sư phạm trước khi gửi duyệt lại.'}"
                    </p>
                  </div>
                )}

                {/* Section: Proposal & Teacher Handling Callout (Manager / Director Approval vs Teacher Pending Notice) */}
                {selectedItem.proposal && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50/90 to-orange-50/80 border-2 border-amber-300 shadow-sm space-y-3.5 animate-fade">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-amber-200">
                      <div className="flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-600 shrink-0" />
                        <div>
                          <h4 className="text-xs font-black text-amber-950 uppercase tracking-wide">
                            {isApprover ? 'Báo Cáo Xử Lý & Đề Xuất Từ Giảng Viên' : 'Báo Cáo Xử Lý Đã Gửi Manager Duyệt'}
                          </h4>
                          <span className="text-[11px] text-amber-800 font-medium">
                            Giảng viên: <strong>{selectedItem.proposal.teacherName}</strong> • Gửi lúc{' '}
                            {new Date(selectedItem.proposal.proposedAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-200 text-amber-900 border border-amber-300">
                        {isApprover ? '⏳ Chờ Manager phê duyệt' : '⏳ Chờ Quản lý duyệt'}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs text-amber-950">
                      <div className="font-extrabold text-amber-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        <span>Hướng xử lý: </span>
                        <strong className="text-amber-950 underline">
                          {selectedItem.proposal.type === 'exemplar'
                            ? 'Lời Giải Mẫu Chuẩn & Tư Duy Socratic'
                            : selectedItem.proposal.type === 'trap'
                            ? `Bẫy Tư Duy Mới (${selectedItem.proposal.trapCode})`
                            : selectedItem.proposal.type === 'verified'
                            ? 'Xác Nhận AI Đạt Chuẩn & Đóng Báo Cáo'
                            : 'Báo Cáo Xử Lý & Khắc Phục Lỗi AI'}
                        </strong>
                      </div>

                      {selectedItem.proposal.teacherNotes && (
                        <div className="p-2.5 bg-white/90 rounded-xl border border-amber-200 text-xs text-slate-800">
                          <strong>Nhận xét & xử lý của Giáo viên:</strong> {selectedItem.proposal.teacherNotes}
                        </div>
                      )}

                      {selectedItem.proposal.goldenSolution && (
                        <div className="space-y-1.5 pl-3 border-l-2 border-emerald-400">
                          <div>
                            <span className="font-bold text-slate-700">Nội dung lời giải / hướng dẫn chỉnh sửa của Giảng viên:</span>
                            <div className="p-2.5 bg-white/95 rounded-xl border border-amber-200 mt-1 text-xs text-slate-900">
                              <MathText text={selectedItem.proposal.goldenSolution} />
                            </div>
                          </div>
                          {selectedItem.proposal.socraticSteps && (
                            <div>
                              <span className="font-bold text-slate-700">Các bước gợi mở Socratic đề xuất:</span>
                              <pre className="p-2.5 bg-white/95 rounded-xl border border-amber-200 mt-1 text-[11px] text-slate-800 whitespace-pre-wrap font-sans">
                                {selectedItem.proposal.socraticSteps}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}

                      {(selectedItem.proposal.trapName || selectedItem.proposal.trapExplanation) && (
                        <div className="space-y-1.5 pl-3 border-l-2 border-amber-300 text-xs">
                          <div>
                            <strong>Bẫy tư duy đính kèm ({selectedItem.proposal.trapCode || 'Tự động'}):</strong>{' '}
                            {selectedItem.proposal.trapName} (Phương án {selectedItem.proposal.trapOption})
                          </div>
                          <div><strong>Giải thích sai lầm:</strong> {selectedItem.proposal.trapExplanation}</div>
                          {selectedItem.proposal.trapSocraticHint && (
                            <div><strong>Gợi ý phản tư:</strong> {selectedItem.proposal.trapSocraticHint}</div>
                          )}
                        </div>
                      )}

                      {isManager && getReportedAiMessageText(selectedItem) && (
                        <div className="p-2.5 bg-rose-50/80 rounded-xl border border-rose-200 text-xs text-rose-950">
                          <strong className="text-rose-800">Phản hồi gốc của AI (bị học sinh báo lỗi):</strong>
                          <div className="mt-1 text-slate-800 line-clamp-4">
                            <MathText text={getReportedAiMessageText(selectedItem)} />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action buttons on Teacher Report / Proposal */}
                    <div className="space-y-2.5 pt-2 border-t border-amber-200">
                      {isApprover ? (
                        <>
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-amber-950 block">
                              Nhận xét / Lý do xét duyệt (bắt buộc nhập lý do nếu Từ chối trả lại Giảng viên):
                            </label>
                            <input
                              type="text"
                              value={managerReviewNotes}
                              onChange={(e) => setManagerReviewNotes(e.target.value)}
                              placeholder="Ví dụ: Đã đạt chuẩn sư phạm / Hoặc: Cần bổ sung điều kiện xác định trước bước 2..."
                              className="w-full p-2.5 bg-white border border-amber-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={handleApproveProposal}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{isSubmitting ? 'Đang duyệt...' : 'Phê Duyệt & Áp Dụng'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={handleRejectProposal}
                              className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Từ Chối &amp; Trả Lại Giảng Viên Sửa</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[11px] text-amber-800 italic">
                            Bản chỉnh sửa của bạn đang chờ Academic Manager xét duyệt.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Section: Manager Approved Notice */}
                {selectedItem.workflow_status === 'APPROVED_BY_MANAGER' && (
                  <div className="p-4 bg-emerald-50/90 border border-emerald-200 rounded-2xl text-xs text-emerald-900 space-y-1">
                    <div className="font-extrabold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Quản lý ({selectedItem.manager_name || 'Manager'}) đã phê duyệt & đóng báo cáo</span>
                    </div>
                    {selectedItem.teacher_notes && (
                      <p className="text-slate-700 pl-6"><strong>Xử lý của GV ({selectedItem.teacher_name || 'GV'}):</strong> {selectedItem.teacher_notes}</p>
                    )}
                    {selectedItem.manager_notes && (
                      <p className="text-emerald-800 pl-6"><strong>Ghi chú Manager:</strong> {selectedItem.manager_notes}</p>
                    )}
                  </div>
                )}

                {/* Section: Question Context & Answer Truth Comparison */}
                <div className="space-y-3.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>
                      {isTeacher
                        ? 'Nội Dung Câu Hỏi & Đáp Án Chuẩn Của Đề Thi'
                        : 'Nội dung Câu Hỏi & Đối Soát Đáp Án (Ground Truth)'}
                    </span>
                  </h4>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm font-medium text-slate-900 leading-relaxed">
                    <MathText text={selectedItem.question_latex} />
                  </div>

                  {/* Options Grid or Answer Summary */}
                  {selectedItem.options && Object.keys(selectedItem.options).length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {Object.entries(selectedItem.options).map(([optKey, optVal]) => {
                        const isCorrect = optKey === selectedItem.correct_option;
                        const isStudentSelected = optKey === selectedItem.student_selected_option;
                        const optionText = typeof optVal === 'string' ? optVal : `Phương án ${optKey}`;

                        let borderClass = 'border-slate-200 bg-white text-slate-800';
                        if (isCorrect) borderClass = 'border-emerald-300 bg-emerald-50/90 text-emerald-950 font-bold ring-2 ring-emerald-500/20';
                        if (isStudentSelected && !isCorrect) borderClass = 'border-rose-300 bg-rose-50/90 text-rose-950 font-bold ring-2 ring-rose-500/20';

                        return (
                          <div
                            key={optKey}
                            className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-all ${borderClass}`}
                          >
                            <span className={`w-6 h-6 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5 shadow-xs ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : isStudentSelected
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {optKey}
                            </span>
                            <div className="min-w-0 flex-1">
                              <MathText text={optionText} />
                              <div className="flex items-center gap-2 mt-1.5 text-[10px] font-black">
                                {isCorrect && (
                                  <span className="text-emerald-700">
                                    {isTeacher ? '✓ ĐÁP ÁN ĐÚNG CỦA ĐỀ' : '✓ ĐÁP ÁN ĐÚNG CSDL'}
                                  </span>
                                )}
                                {isStudentSelected && (
                                  <span className={isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                                    (Học sinh chọn {isCorrect ? 'đúng' : 'sai'})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-bold">Học sinh chọn:</span>
                        <span className="px-2.5 py-1 rounded-xl bg-slate-200 font-black text-slate-800">
                          {selectedItem.student_selected_option || 'Chưa chọn'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-bold">Đáp án chuẩn:</span>
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300 font-black">
                          {selectedItem.correct_option || 'Chưa xác định'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Identified Cognitive Trap Tag */}
                  {selectedItem.trap_code && (
                    <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-2xl flex items-start gap-2.5 text-xs">
                      <Zap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-amber-900">Bẫy tư duy được gắn mã ({selectedItem.trap_code}): </span>
                        <span className="font-bold text-amber-800">{selectedItem.trap_name || 'Lỗ hổng tư duy'}. </span>
                        {selectedItem.misconception_explanation && (
                          <p className="text-[11px] text-amber-700 mt-1 leading-relaxed">{selectedItem.misconception_explanation}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Section: Socratic Dialogue Chat Reconstruction */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-600" />
                    <span>Nhật Ký Đàm Thoại Giữa Học Sinh & Gia Sư AI Socratic</span>
                  </h4>

                  <div className="space-y-3 bg-slate-50/60 p-4 rounded-2xl border border-slate-200/80 max-h-80 overflow-y-auto">
                    {(selectedItem.ai_guidance_transcript || []).length === 0 ? (
                      <p className="text-xs text-slate-400 italic text-center py-4">Chưa có dữ liệu đoạn chat chi tiết.</p>
                    ) : (
                      selectedItem.ai_guidance_transcript.map((msg, mIdx, arr) => {
                        const isAI = msg.role === 'tutor' || msg.role === 'ai';
                        const isLastAiMsg = isAI && !arr.slice(mIdx + 1).some((m) => m.role === 'tutor' || m.role === 'ai');
                        const isReportedTurn = selectedItem.student_reported && isLastAiMsg;
                        return (
                          <div key={mIdx} className={`flex items-start gap-2.5 ${isAI ? 'justify-start' : 'justify-end'}`}>
                            {isAI && (
                              <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-1 shadow-2xs ${
                                isReportedTurn ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                <Bot className="w-4 h-4" />
                              </div>
                            )}
                            <div className={`p-3.5 rounded-2xl text-xs sm:text-sm font-medium max-w-[85%] leading-relaxed whitespace-pre-line ${
                              isReportedTurn
                                ? 'bg-rose-50/60 text-slate-900 border-2 border-rose-300 rounded-tl-none shadow-2xs'
                                : isAI
                                  ? 'bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-2xs'
                                  : 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white rounded-tr-none shadow-2xs'
                            }`}>
                              {isReportedTurn && (
                                <div className="text-[10px] font-extrabold text-rose-700 uppercase tracking-wider mb-1">
                                  Phản hồi AI bị học sinh báo lỗi
                                </div>
                              )}
                              <MathText text={formatAiTranscriptMessage(msg) || (isAI ? 'Gia sư AI đã phản hồi.' : 'Học sinh đã gửi yêu cầu hỗ trợ.')} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* 4. Role-Specific Pedagogical Action Section */}
              {isTeacher && (
                canTeacherEditInteraction(selectedItem) ? (
                  <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-indigo-200 card-shadow space-y-5">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-indigo-600" />
                        <h3 className="text-sm sm:text-base font-black text-slate-900">
                          {resolveWorkflowStage(selectedItem) === 'REJECTED_RETURN_TO_TEACHER'
                            ? 'Chỉnh Sửa Lại Đề Xuất Theo Góp Ý Academic Manager'
                            : 'Chỉnh Sửa Nội Dung Phản Hồi AI & Gửi Academic Manager Duyệt'}
                        </h3>
                      </div>
                      <span className="text-[11px] font-black text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                        Chỉnh sửa → Academic Manager duyệt
                      </span>
                    </div>

                    <form onSubmit={handleTeacherUnifiedSubmit} className="space-y-4 animate-fade">
                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800">Hướng xử lý của Giảng viên:</label>
                        <select
                          value={teacherHandleMode}
                          onChange={(e) => setTeacherHandleMode(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          <option value="PEDAGOGICAL_FIX">Chỉnh sửa nội dung hướng dẫn / lời giải chuẩn để gửi duyệt & hiển thị cho học sinh</option>
                          <option value="VERIFIED_ACCURATE">Câu trả lời của AI đạt chuẩn Socratic, học sinh hiểu nhầm (Gửi Manager xác nhận)</option>
                        </select>
                      </div>

                      {teacherHandleMode !== 'VERIFIED_ACCURATE' && (
                        <>
                          <div className="space-y-1.5">
                            <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-blue-600" />
                              <span>Nội dung lời giải / câu trả lời chuẩn chỉnh sửa (Hỗ trợ KaTeX $...$):</span>
                            </label>
                            <textarea
                              rows={5}
                              value={goldenSolution}
                              onChange={(e) => setGoldenSolution(e.target.value)}
                              placeholder="Chỉnh sửa trực tiếp nội dung hướng dẫn đúng chuẩn sư phạm để sau khi Academic Manager duyệt sẽ hiển thị ngay cho học sinh xem lại..."
                              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Các bước gợi mở Socratic chuẩn (Tùy chọn, mỗi dòng 1 bước):</span>
                            </label>
                            <textarea
                              rows={3}
                              value={socraticSteps}
                              onChange={(e) => setSocraticSteps(e.target.value)}
                              placeholder="Bước 1: Kiểm tra điều kiện xác định...&#10;Bước 2: Áp dụng định lý / biến đổi...&#10;Bước 3: Đối chiếu lại với câu hỏi..."
                              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed"
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800">
                          {teacherHandleMode === 'VERIFIED_ACCURATE'
                            ? 'Giải thích gửi Academic Manager (vì sao phản hồi AI đã chuẩn):'
                            : 'Ghi chú / Nhận xét sư phạm gửi Academic Manager:'}
                        </label>
                        <textarea
                          rows={3}
                          value={teacherHandleNotes}
                          onChange={(e) => setTeacherHandleNotes(e.target.value)}
                          placeholder="Ví dụ: Em học sinh bị nhầm dấu ở bước rút gọn mẫu; tôi đã viết lại lời dẫn chi tiết từng bước rõ ràng hơn..."
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          required={teacherHandleMode === 'VERIFIED_ACCURATE' || !goldenSolution.trim()}
                        />
                      </div>

                      {teacherHandleMode !== 'VERIFIED_ACCURATE' && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                          <label className="flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={teacherIncludeTrap}
                              onChange={(e) => setTeacherIncludeTrap(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>Đính kèm đề xuất Bẫy tư duy mới (nếu lỗi bắt nguồn từ lỗ hổng nhận thức phổ biến)</span>
                          </label>

                          {teacherIncludeTrap && (
                            <div className="space-y-3 pt-2 border-t border-slate-200">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[11px] font-bold text-slate-700">Mã bẫy (Trap Code):</label>
                                  <input
                                    type="text"
                                    value={trapCode}
                                    onChange={(e) => setTrapCode(e.target.value)}
                                    placeholder="TRAP_CUSTOM_01"
                                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-bold text-slate-700">Phương án sai liên quan:</label>
                                  <select
                                    value={trapOption}
                                    onChange={(e) => setTrapOption(e.target.value)}
                                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                                  >
                                    {['A', 'B', 'C', 'D'].map((opt) => (
                                      <option key={opt} value={opt}>
                                        Phương án {opt} {opt === selectedItem.student_selected_option ? '(Học sinh chọn)' : ''}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-700">Tên bẫy nhận thức:</label>
                                <input
                                  type="text"
                                  value={trapName}
                                  onChange={(e) => setTrapName(e.target.value)}
                                  placeholder="Quên kiểm tra điều kiện triệt tiêu tử số..."
                                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-700">Giải thích sai lầm:</label>
                                <textarea
                                  rows={2}
                                  value={trapExplanation}
                                  onChange={(e) => setTrapExplanation(e.target.value)}
                                  placeholder="Mô tả lỗi suy luận dễ gặp..."
                                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-slate-700">Câu hỏi gợi mở Socratic:</label>
                                <input
                                  type="text"
                                  value={trapSocraticHint}
                                  onChange={(e) => setTrapSocraticHint(e.target.value)}
                                  placeholder="Em thử thay lại nghiệm vừa tìm vào mẫu số xem sao?"
                                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-2xl shadow-lg shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>{isSubmitting ? 'Đang gửi...' : 'Gửi Bản Chỉnh Sửa Lên Academic Manager Duyệt'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl p-6 border border-slate-200 card-shadow text-xs text-slate-600 flex items-center gap-3">
                    {resolveWorkflowStage(selectedItem) === 'PENDING_MANAGER_REVIEW' ? (
                      <>
                        <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                        <span>
                          Bản chỉnh sửa của bạn đang ở trạng thái <strong>Chờ Academic Manager xét duyệt</strong>. Nếu bị trả lại, hệ thống sẽ mở lại khung chỉnh sửa kèm lý do góp ý để bạn hoàn thiện tiếp.
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>
                          Đề xuất chỉnh sửa này đã được <strong>Academic Manager phê duyệt</strong>, cập nhật vào hệ thống và hiển thị bên dưới đoạn chat để học sinh xem lại.
                        </span>
                      </>
                    )}
                  </div>
                )
              )}

              {isManager && !selectedItem.proposal && selectedItem.proposalHistory && (
                <div className="bg-white rounded-3xl p-6 border border-slate-200 card-shadow space-y-3 text-xs">
                  <div className="font-extrabold text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <span>Chi tiết bản chỉnh sửa Giảng viên đã nộp</span>
                  </div>
                  {selectedItem.proposalHistory.teacherNotes && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                      <strong>Nhận xét của GV ({selectedItem.proposalHistory.teacherName}):</strong> {selectedItem.proposalHistory.teacherNotes}
                    </div>
                  )}
                  {selectedItem.proposalHistory.goldenSolution && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800">
                      <strong className="block mb-1">Lời giải / Nội dung chỉnh sửa:</strong>
                      <MathText text={selectedItem.proposalHistory.goldenSolution} />
                    </div>
                  )}
                  {selectedItem.proposalHistory.socraticSteps && (
                    <pre className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 whitespace-pre-wrap font-sans">
                      {selectedItem.proposalHistory.socraticSteps}
                    </pre>
                  )}
                </div>
              )}

              {isDirector && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-indigo-200 card-shadow space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-sm sm:text-base font-black text-slate-900">
                      Bàn Làm Việc Thẩm Định & Can Thiệp Sư Phạm (Human-in-the-Loop)
                    </h3>
                  </div>
                  <span className="text-[11px] font-black text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                    GraphRAG Knowledge Update
                  </span>
                </div>

                {/* Sub Action Tabs */}
                <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl text-xs font-extrabold">
                  <button
                    type="button"
                    onClick={() => setActionTab('override')}
                    className={`flex-1 py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      actionTab === 'override'
                        ? 'bg-white text-indigo-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>1. Ghi đè Lời Giải Mẫu Chuẩn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionTab('add_trap')}
                    className={`flex-1 py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      actionTab === 'add_trap'
                        ? 'bg-white text-indigo-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Zap className="w-4 h-4 text-indigo-600" />
                    <span>2. Bổ sung Bẫy Tư Duy Mới</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionTab('verify')}
                    className={`flex-1 py-2.5 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      actionTab === 'verify'
                        ? 'bg-white text-emerald-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>3. Xác Nhận AI Đúng & Đóng Báo Cáo</span>
                  </button>
                </div>

                {/* TAB 1: Override Golden Exemplar (Director Only) */}
                {actionTab === 'override' && (
                  <form
                    onSubmit={handleOverrideExemplar}
                    className="space-y-4 animate-fade"
                  >
                    <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
                      <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Mục tiêu:</strong> Soạn thảo lời giải chuẩn và các bước tư duy gợi mở Socratic. Hệ thống sẽ lưu trực tiếp vào node PatternExemplar trong Knowledge Graph làm dữ liệu mẫu (few-shot) tối ưu cho các lần đàm thoại tiếp theo.
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-blue-600" />
                        <span>Lời giải mẫu chuẩn (Hỗ trợ định dạng LaTeX KaTeX $...$):</span>
                      </label>
                      <textarea
                        rows={4}
                        value={goldenSolution}
                        onChange={(e) => setGoldenSolution(e.target.value)}
                        placeholder="Nhập lời giải mẫu chuẩn của giảng viên..."
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed font-mono"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Các bước tư duy gợi mở Socratic (Mỗi dòng là một bước gợi ý):</span>
                      </label>
                      <textarea
                        rows={3}
                        value={socraticSteps}
                        onChange={(e) => setSocraticSteps(e.target.value)}
                        placeholder="Bước 1: Nhắc lại định nghĩa...&#10;Bước 2: Hướng dẫn đặt ẩn phụ...&#10;Bước 3: Đặt câu hỏi phản tư..."
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting || !goldenSolution.trim()}
                        className="flex items-center gap-2 px-6 py-3 bg-[#FACC15] hover:bg-[#eab308] text-slate-950 text-xs font-black rounded-2xl shadow-xl shadow-yellow-500/10 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Award className="w-4 h-4 text-slate-950" />
                        <span>
                          {isSubmitting ? 'Đang xử lý...' : 'Ghi Đè Lời Giải Mẫu Chuẩn Vào Graph'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                {/* TAB 2: Add Novel Cognitive Trap (Director Only) */}
                {actionTab === 'add_trap' && (
                  <form
                    onSubmit={handleAddTrap}
                    className="space-y-4 animate-fade"
                  >
                    <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-2xl text-xs text-blue-900 leading-relaxed flex items-start gap-2.5">
                      <Zap className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Mục tiêu:</strong> Gắn nhãn một bẫy tư duy mới phát hiện từ phản ánh của học sinh, lưu vào node PatternTrap trong Knowledge Graph để RAG tự động nhận diện sai lầm này ở các học sinh khác.
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800">Mã bẫy tư duy (Trap Code):</label>
                        <input
                          type="text"
                          value={trapCode}
                          onChange={(e) => setTrapCode(e.target.value)}
                          placeholder="TRAP_ASYMPTOTE_ROOT_CANCEL"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          required
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-black text-slate-800">Gắn với phương án sai:</label>
                        <select
                          value={trapOption}
                          onChange={(e) => setTrapOption(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          {['A', 'B', 'C', 'D'].map(opt => (
                            <option key={opt} value={opt}>Phương án {opt} {opt === selectedItem.student_selected_option ? '(Học sinh chọn)' : ''}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800">Tên bẫy nhận thức:</label>
                      <input
                        type="text"
                        value={trapName}
                        onChange={(e) => setTrapName(e.target.value)}
                        placeholder="Quên kiểm tra nghiệm triệt tiêu tử số..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800">Giải thích nguyên nhân sai lầm tư duy:</label>
                      <textarea
                        rows={2}
                        value={trapExplanation}
                        onChange={(e) => setTrapExplanation(e.target.value)}
                        placeholder="Học sinh ngộ nhận rằng chỉ cần mẫu số có 2 nghiệm..."
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800">Câu hỏi gợi mở Socratic phản tư (Socratic Hint):</label>
                      <input
                        type="text"
                        value={trapSocraticHint}
                        onChange={(e) => setTrapSocraticHint(e.target.value)}
                        placeholder="Em hãy thử thay nghiệm của mẫu vào tử xem có bị rút gọn không?"
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting || !trapCode.trim() || !trapName.trim()}
                        className="flex items-center gap-2 px-6 py-3 bg-[#FACC15] hover:bg-[#eab308] text-slate-950 text-xs font-black rounded-2xl shadow-xl shadow-yellow-500/10 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Zap className="w-4 h-4 text-slate-950" />
                        <span>
                          {isSubmitting ? 'Đang xử lý...' : 'Bổ Sung Bẫy Tư Duy Mới Vào Graph'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                {/* TAB 3: Verify & Dismiss (Director Only) */}
                {actionTab === 'verify' && (
                  <form onSubmit={handleVerifyAccurate} className="space-y-4 animate-fade">
                    <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl text-xs text-emerald-900 leading-relaxed flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Mục tiêu:</strong> Xác nhận câu trả lời của AI Tutor là hoàn toàn chuẩn xác và đúng phương pháp sư phạm gợi mở Socratic. Báo cáo của học sinh xuất phát từ hiểu nhầm hoặc cố tình muốn AI giải hộ trực tiếp.
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-800">Ghi chú thẩm định của Giám đốc Học thuật:</label>
                      <textarea
                        rows={3}
                        value={verifyNotes}
                        onChange={(e) => setVerifyNotes(e.target.value)}
                        placeholder="Ghi chú: Lời giải của AI chuẩn Socratic, không lộ đáp án, học sinh hiểu nhầm quy tắc tiệm cận..."
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-2xl shadow-xl shadow-emerald-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isSubmitting ? 'Đang cập nhật...' : 'Xác Nhận AI Đạt Chuẩn & Đóng Báo Cáo'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
              )}
            </div>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
