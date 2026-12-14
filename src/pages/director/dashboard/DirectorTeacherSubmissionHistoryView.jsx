import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Users,
  Search,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  ArrowLeft,
  RefreshCw,
  Send,
  StickyNote,
  X,
  AlertCircle,
  Camera
} from 'lucide-react';
import apiClient from '../../../services/apiClient.js';
import { practiceService } from '../../../services/practiceService.js';
import AttemptAnswerReviewList from '../../../components/common/AttemptAnswerReviewList.jsx';
import ProctoringSnapshotsGallery from '../../../components/common/ProctoringSnapshotsGallery.jsx';
import { toast } from '../../../context/ToastContext.jsx';
import { normalizeTeacherMockSubmission } from '../../../utils/proctoringEvidence.js';
import {
  dedupeReviewQuestions,
  extractAnswerTimeSeconds,
  mapMockDetailAnswersToReview,
} from '../../../utils/mockExam.js';

const STUDENTS_PER_PAGE = 8;
const SUBMISSIONS_PER_PAGE = 6;
const NOTES_PER_PAGE = 3;

const SUBMISSION_TABS = [
  { id: 'diagnostic', label: 'Thi đầu vào (30 câu)', icon: ClipboardCheck },
  { id: 'practice', label: 'Luyện tập thích ứng', icon: BookOpen },
  { id: 'mock', label: 'Thi thử V-ACT (120 câu)', icon: FileCheck2 }
];

const getPaginationTokens = (current, total) => {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const tokens = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) tokens.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) tokens.push(p);
  if (end < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
};

const formatDateTimeVi = (raw) => {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

const formatDateVi = (raw) => {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('vi-VN');
};

const getStudentInitial = (name) =>
  String(name || 'H').trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || 'H';

function ClassDropdown({ value, options, onChange, loading }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selected = options.find((opt) => opt.value === value) || options[0];

  return (
    <div
      ref={rootRef}
      className="relative inline-block max-w-full"
      title={options.length > 0 ? `Bấm để đổi lớp học (${options.length} lớp phụ trách)` : undefined}
    >
      <button
        type="button"
        aria-label="Chọn lớp học phụ trách"
        aria-expanded={open}
        disabled={loading || options.length === 0}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30 rounded-xl border-2 border-slate-300/90 hover:border-blue-300 bg-white shadow-[0_8px_18px_-6px_rgba(0,0,0,0.10)] text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight pr-0.5 max-w-[340px] sm:max-w-[440px] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-2 mr-3 bg-blue-50/85 border-r border-slate-200/80 text-[11px] font-bold text-blue-700 shrink-0 select-none rounded-l-[10px]">
          <Users className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
          <span>{options.length > 1 ? `Chọn lớp (${options.length})` : 'Lớp'}</span>
        </span>
        <span className="truncate">
          {loading ? 'Đang tải lớp...' : (selected?.label || 'Chưa có lớp phụ trách')}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-blue-500 ml-2 mr-2.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && options.length > 0 && (
        <div
          role="listbox"
          className="absolute top-full left-0 mt-1.5 z-40 min-w-[280px] sm:min-w-[320px] max-w-[380px] max-h-64 overflow-y-auto rounded-2xl bg-white border-2 border-slate-200 shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18),0_6px_14px_-2px_rgba(0,0,0,0.08)] p-1.5 space-y-0.5"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PaginationBar({
  page,
  totalPages,
  totalItems,
  startIdx,
  endIdx,
  itemLabel,
  onPageChange
}) {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t-2 border-slate-200 text-xs">
      <span className="text-slate-500 tabular-nums">
        Hiển thị <strong className="font-semibold text-slate-800">{startIdx}–{endIdx}</strong> trên{' '}
        <strong className="font-semibold text-slate-800">{totalItems}</strong> {itemLabel}
      </span>

      {totalPages > 1 && (
        <nav aria-label={`Phân trang ${itemLabel}`} className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            aria-label="Trang trước"
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {getPaginationTokens(page, totalPages).map((token) =>
            typeof token === 'string' ? (
              <span key={token} className="px-1.5 text-slate-400 select-none">
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => onPageChange(token)}
                aria-current={page === token ? 'page' : undefined}
                className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  page === token
                    ? 'bg-blue-600 border-2 border-blue-600 text-white shadow-2xs'
                    : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {token}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            aria-label="Trang sau"
            className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}

export default function DirectorTeacherSubmissionHistoryView({ currentUser, onNavigate: _onNavigate, role = 'teacher' }) {
  const teacherId = currentUser?.userId || currentUser?.id;
  const isDirectorScope = role === 'director';
  const isManagerScope = role === 'manager';

  // 1. Dynamic Class Management
  const [classesList, setClassesList] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState('');

  // 2. Screen 1 — Student List & Pagination
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [searchStudent, setSearchStudent] = useState('');
  const [studentPage, setStudentPage] = useState(1);

  // 3. Screen 2 — Selected Student Submissions & Pagination
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [activeTab, setActiveTab] = useState('diagnostic');
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [diagnosticList, setDiagnosticList] = useState([]);
  const [practiceList, setPracticeList] = useState([]);
  const [mockList, setMockList] = useState([]);
  const [submissionPage, setSubmissionPage] = useState(1);

  // 4. Screen 3 — Single Submission Detail
  const [inspectingSubmission, setInspectingSubmission] = useState(null);
  const [inspectingDetail, setInspectingDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // 5. Progressive Disclosure Pedagogical Notes & Pagination
  const [notesOpen, setNotesOpen] = useState(false);
  const [pedagogicalNote, setPedagogicalNote] = useState('');
  const [savedNotes, setSavedNotes] = useState([]);
  const [savingNote, setSavingNote] = useState(false);
  const [notesPage, setNotesPage] = useState(1);

  // Fetch Dynamic Classes
  useEffect(() => {
    let active = true;
    setLoadingClasses(true);

    const classQuery = isDirectorScope
      ? {}
      : isManagerScope
        ? (currentUser?.campusId ? { campusId: currentUser.campusId } : {})
        : { teacherId };

    practiceService.getClasses(classQuery)
      .then((res) => {
        if (!active) return;
        const raw = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        const normalized = raw.map((c) => ({
          ...c,
          id: c.classId || c.id,
          classId: c.classId || c.id
        }));
        setClassesList(normalized);
        if (normalized.length > 0) {
          setSelectedClassId((prev) => {
            const exists = normalized.some((c) => c.id === prev);
            return exists ? prev : (currentUser?.classId || normalized[0].id);
          });
        } else if (currentUser?.classId) {
          setSelectedClassId(currentUser.classId);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.warn('[TeacherSubmissionHistoryView] Error fetching classes:', err?.message);
        if (currentUser?.classId) setSelectedClassId(currentUser.classId);
      })
      .finally(() => {
        if (active) setLoadingClasses(false);
      });

    return () => { active = false; };
  }, [teacherId, currentUser?.classId, currentUser?.campusId, isDirectorScope, isManagerScope]);

  // Fetch Student Roster for selected class (lands on Screen 1 without auto-opening a student)
  const loadClassRoster = useCallback(async () => {
    if (!selectedClassId) {
      setStudents([]);
      setSelectedStudentId('');
      return;
    }

    setLoadingStudents(true);
    try {
      const data = await practiceService.getClassHeatmap(selectedClassId);
      const rows = Array.isArray(data?.rows) ? data.rows : [];
      const studentRoster = await Promise.all(rows.map(async (r) => {
        const prediction = await practiceService.getMyForecast(r.studentId, {
          autoRecalculateOnMissing: false
        }).catch(() => null);
        const hasForecast = prediction?._source === 'backend';
        return {
          studentId: r.studentId,
          studentName: r.studentName,
          targetScore: hasForecast ? prediction.balanceSheet?.targetScore : r.targetScore,
          predictedScore: hasForecast ? prediction.forecast?.predictedScore : null,
          placementClass: data?.className || 'Lớp phụ trách'
        };
      }));
      setStudents(studentRoster);
    } catch (err) {
      console.warn('[TeacherSubmissionHistoryView] Error fetching student roster:', err?.message);
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [selectedClassId]);

  useEffect(() => {
    setSelectedStudentId('');
    setInspectingSubmission(null);
    setInspectingDetail(null);
    setNotesOpen(false);
    setStudentPage(1);
    loadClassRoster();
  }, [loadClassRoster]);

  // Load Saved Pedagogical Notes when entering a student's detail
  useEffect(() => {
    if (!selectedStudentId) {
      setSavedNotes([]);
      setNotesPage(1);
      return;
    }
    try {
      const raw = localStorage.getItem(`veval_student_notes_${selectedStudentId}`);
      setSavedNotes(raw ? JSON.parse(raw) : []);
      setNotesPage(1);
    } catch {
      setSavedNotes([]);
    }
  }, [selectedStudentId]);

  // Fetch Submissions only when a student is opened
  const loadStudentSubmissions = useCallback(async () => {
    if (!selectedStudentId) {
      setDiagnosticList([]);
      setPracticeList([]);
      setMockList([]);
      return;
    }

    setLoadingSubmissions(true);
    setInspectingSubmission(null);
    setInspectingDetail(null);
    setSubmissionPage(1);

    try {
      const diagPromise = apiClient.get(`/api/practice/diagnostic-submissions/student/${encodeURIComponent(selectedStudentId)}`)
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.value) ? res.data.value : [];
          return list.filter((item) => String(item?.examType || '').toUpperCase() !== 'MOCK_EXAM');
        })
        .catch(() => []);

      const localPractice = practiceService.getSubmissionHistory(selectedStudentId).filter((item) =>
        ['ZPD_QUIZ', 'TOPIC_QUIZ'].includes(item.examType)
      );

      const serverMockPromise = practiceService
        .getTeacherMockSubmissions(selectedClassId, { flaggedOnly: false })
        .catch(() => practiceService.getFlaggedMockExams(selectedClassId))
        .then((items) => items.filter((m) => String(m.studentId) === String(selectedStudentId)))
        .catch(() => []);

      const localMock = practiceService.getSubmissionHistory(selectedStudentId).filter((item) =>
        ['MOCK_EXAM', 'EXAM'].includes(item.examType)
      );

      const [diagData, serverMockData] = await Promise.all([diagPromise, serverMockPromise]);

      setDiagnosticList(diagData);
      setPracticeList(localPractice);

      const byId = new Map();
      serverMockData.forEach((f) => {
        const normalized = normalizeTeacherMockSubmission(f);
        if (normalized.submissionId) {
          byId.set(String(normalized.submissionId), normalized);
        }
      });
      localMock.forEach((m) => {
        const id = String(m.submissionId || m.id || '');
        if (!id || byId.has(id)) return;
        byId.set(id, normalizeTeacherMockSubmission(m));
      });
      setMockList(Array.from(byId.values()));
    } catch (err) {
      console.warn('[TeacherSubmissionHistoryView] Error fetching submissions:', err);
    } finally {
      setLoadingSubmissions(false);
    }
  }, [selectedStudentId, selectedClassId]);

  useEffect(() => {
    if (selectedStudentId) {
      loadStudentSubmissions();
    }
  }, [selectedStudentId, loadStudentSubmissions]);

  const handleOpenStudent = (studentId) => {
    setSelectedStudentId(studentId);
    setActiveTab('diagnostic');
    setSubmissionPage(1);
    setInspectingSubmission(null);
    setInspectingDetail(null);
    setNotesOpen(false);
  };

  const handleBackToStudents = () => {
    setSelectedStudentId('');
    setInspectingSubmission(null);
    setInspectingDetail(null);
    setNotesOpen(false);
  };

  const handleInspectSubmission = async (sub, category) => {
    setInspectingSubmission({ ...sub, category });
    setLoadingDetail(true);
    setInspectingDetail(null);

    try {
      const resolvedMockId = sub.submissionId || sub.id;
      if (category === 'diagnostic' && resolvedMockId) {
        const res = await apiClient.get(`/api/practice/diagnostic-submissions/${encodeURIComponent(resolvedMockId)}`);
        setInspectingDetail(res.data?.value || res.data);
      } else if (category === 'mock' && resolvedMockId) {
        const res = await practiceService.getMockExamSubmissionDetail(resolvedMockId);
        setInspectingDetail(res);
      } else {
        setInspectingDetail(sub);
      }
    } catch (err) {
      console.warn('[TeacherSubmissionHistoryView] Error fetching submission detail:', err);
      setInspectingDetail(sub);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!pedagogicalNote.trim() || !selectedStudentId) return;

    setSavingNote(true);
    const newNote = {
      id: Date.now(),
      text: pedagogicalNote.trim(),
      createdAt: new Date().toISOString(),
      studentId: selectedStudentId,
      teacherName: currentUser?.fullName || 'Giảng viên'
    };

    const updated = [newNote, ...savedNotes];
    setSavedNotes(updated);
    setNotesPage(1);
    try {
      localStorage.setItem(`veval_student_notes_${selectedStudentId}`, JSON.stringify(updated));
      toast.success('Đã lưu ghi chú sư phạm.');
      setPedagogicalNote('');
    } catch {
      toast.error('Không thể lưu ghi chú.');
    } finally {
      setSavingNote(false);
    }
  };

  // Class options without fake "(Mã lớp)" fallback
  const classOptions = useMemo(() => {
    return classesList.map((cls) => {
      const name = cls.name || cls.className || 'Lớp học';
      const code = cls.code ? String(cls.code).trim() : '';
      return {
        value: cls.id || cls.classId,
        label: code ? `${name} (${code})` : name
      };
    });
  }, [classesList]);

  const currentClass = useMemo(
    () => classesList.find((c) => (c.classId || c.id) === selectedClassId) || null,
    [classesList, selectedClassId]
  );

  const activeStudent = useMemo(
    () => students.find((s) => s.studentId === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  // Screen 1: Filtered & Paginated Students
  const filteredStudents = useMemo(() => {
    if (!searchStudent.trim()) return students;
    const q = searchStudent.trim().toLowerCase();
    return students.filter(
      (s) =>
        String(s.studentName || '').toLowerCase().includes(q) ||
        String(s.studentId || '').toLowerCase().includes(q)
    );
  }, [students, searchStudent]);

  const totalStudentPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE));
  const safeStudentPage = Math.min(studentPage, totalStudentPages);
  const studentStartOffset = (safeStudentPage - 1) * STUDENTS_PER_PAGE;
  const paginatedStudents = useMemo(
    () => filteredStudents.slice(studentStartOffset, studentStartOffset + STUDENTS_PER_PAGE),
    [filteredStudents, studentStartOffset]
  );
  const studentStartIdx = filteredStudents.length === 0 ? 0 : studentStartOffset + 1;
  const studentEndIdx = Math.min(studentStartOffset + STUDENTS_PER_PAGE, filteredStudents.length);

  // Screen 2: Active Tab Submissions & Pagination
  const activeSubmissionList = useMemo(() => {
    if (activeTab === 'diagnostic') return diagnosticList;
    if (activeTab === 'practice') return practiceList;
    return mockList;
  }, [activeTab, diagnosticList, practiceList, mockList]);

  const totalSubmissionPages = Math.max(1, Math.ceil(activeSubmissionList.length / SUBMISSIONS_PER_PAGE));
  const safeSubmissionPage = Math.min(submissionPage, totalSubmissionPages);
  const submissionStartOffset = (safeSubmissionPage - 1) * SUBMISSIONS_PER_PAGE;
  const paginatedSubmissions = useMemo(
    () => activeSubmissionList.slice(submissionStartOffset, submissionStartOffset + SUBMISSIONS_PER_PAGE),
    [activeSubmissionList, submissionStartOffset]
  );
  const submissionStartIdx = activeSubmissionList.length === 0 ? 0 : submissionStartOffset + 1;
  const submissionEndIdx = Math.min(submissionStartOffset + SUBMISSIONS_PER_PAGE, activeSubmissionList.length);
  const totalSubmissionsCount = diagnosticList.length + practiceList.length + mockList.length;

  // Screen 3: Normalize Questions for Shared 4-Part Student-Parity Review
  const inspectedQuestions = useMemo(() => {
    if (!inspectingSubmission) return [];

    if (inspectingSubmission.category === 'mock' && Array.isArray(inspectingDetail?.answers)) {
      return mapMockDetailAnswersToReview(
        inspectingDetail,
        inspectingSubmission?.reviewedQuestions || []
      );
    }

    const rawQuestions =
      inspectingDetail?.answers ||
      inspectingDetail?.questions ||
      inspectingDetail?.reviewedQuestions ||
      inspectingSubmission?.reviewedQuestions ||
      inspectingSubmission?.questions ||
      [];

    const normalized = rawQuestions.map((q, idx) => {
      const studentChoice = q.studentChoice ?? q.selectedOption ?? q.studentAnswer ?? q.chosen ?? '';
      const correctChoice = q.correctChoice ?? q.correctOption ?? q.correct ?? '';
      const timeSpentSeconds = extractAnswerTimeSeconds(q);
      const isCorrect =
        q.isCorrect === true ||
        q.is_correct === true ||
        (Boolean(studentChoice) && Boolean(correctChoice) && studentChoice === correctChoice);
      return {
        ...q,
        id: q.questionId || q.id || `${idx + 1}`,
        question_number: q.questionNumber || q.question_number || q.questionOrder || idx + 1,
        content: q.content || q.stem || q.question || '',
        skillName: q.skillName || q.skill_name || '',
        skillId: q.skillId || q.skill_id || '',
        domainCode: q.domainCode || q.domain_code || '',
        domainId: q.domainId || q.domain_id || '',
        domainName: q.domainName || q.domain_name || '',
        subjectName: q.subjectName || q.subject_name || '',
        passageTitle: q.passageTitle || q.passage_title || '',
        passageContent: q.passageContent || q.passage_content || '',
        options: Array.isArray(q.options) ? q.options : [],
        studentChoice,
        correctChoice,
        isCorrect,
        explanation: q.explanation || '',
        hasRecordedAnswer: q.hasRecordedAnswer !== false,
        ...(timeSpentSeconds !== null ? { timeSpentSeconds } : {})
      };
    });

    return dedupeReviewQuestions(normalized);
  }, [inspectingSubmission, inspectingDetail]);

  // Pedagogical Notes Pagination
  const totalNotesPages = Math.max(1, Math.ceil(savedNotes.length / NOTES_PER_PAGE));
  const safeNotesPage = Math.min(notesPage, totalNotesPages);
  const notesStartOffset = (safeNotesPage - 1) * NOTES_PER_PAGE;
  const paginatedNotes = useMemo(
    () => savedNotes.slice(notesStartOffset, notesStartOffset + NOTES_PER_PAGE),
    [savedNotes, notesStartOffset]
  );
  const notesStartIdx = savedNotes.length === 0 ? 0 : notesStartOffset + 1;
  const notesEndIdx = Math.min(notesStartOffset + NOTES_PER_PAGE, savedNotes.length);

  // =========================================================================
  // SCREEN 3: SINGLE EXAM QUESTION INSPECTION (4-PART STUDENT-PARITY REVIEW)
  // =========================================================================
  if (activeStudent && inspectingSubmission) {
    const useFourPartTree =
      inspectingSubmission.category === 'mock' || inspectingSubmission.category === 'diagnostic';
    const missingAnswerCount = inspectedQuestions.filter((q) => q.hasRecordedAnswer === false).length;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setInspectingSubmission(null);
                setInspectingDetail(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 shadow-[0_3px_10px_-3px_rgba(71,85,105,0.2)] text-slate-700 text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Quay lại</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
                {inspectingSubmission.title || inspectingSubmission.examTitle || 'Chi tiết bài làm'}
              </h1>
              <p className="text-xs text-slate-500 truncate tabular-nums">
                {activeStudent.studentName} · Hoàn thành {formatDateTimeVi(inspectingSubmission.completedAt || inspectingSubmission.submittedAt)}
                {!loadingDetail && inspectedQuestions.length > 0 ? ` · ${inspectedQuestions.length} câu` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {inspectingSubmission.score !== undefined && (
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 border-2 border-blue-200 text-blue-700 font-semibold tabular-nums">
                Điểm: {inspectingSubmission.score}
                {inspectingSubmission.maxScore ? ` / ${inspectingSubmission.maxScore}` : ''}
              </span>
            )}
            {inspectingSubmission.proctoringStatus && (
              <span
                className={`px-2.5 py-1 rounded-lg border-2 font-semibold ${
                  inspectingSubmission.proctoringStatus === 'FLAGGED'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                {inspectingSubmission.proctoringStatus === 'FLAGGED' ? 'Cắm cờ giám sát' : 'Giám sát ổn định'}
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-[0_10px_28px_-6px_rgba(71,85,105,0.20),0_4px_10px_-3px_rgba(71,85,105,0.12)]">
          {loadingDetail ? (
            <div className="p-5 space-y-3" aria-label="Đang nạp chi tiết câu hỏi">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {inspectingSubmission.category === 'mock' && (
                <div className="p-5 rounded-t-[14px] border-b-2 border-slate-200 bg-slate-50/40">
                  <ProctoringSnapshotsGallery
                    snapshots={inspectingDetail?.visualAuditTrail || inspectingDetail?.snapshots || []}
                    detail={inspectingDetail || inspectingSubmission}
                    studentName={inspectingDetail?.studentName || inspectingSubmission?.studentName || activeStudent.studentName}
                    examTitle={inspectingSubmission?.title || inspectingSubmission?.examTitle || ''}
                    compact
                  />
                </div>
              )}

              <div className="p-5 space-y-4">
                {missingAnswerCount > 0 && (
                  <p className="rounded-xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Đang hiển thị đầy đủ câu hỏi từ đề gốc. Có {missingAnswerCount} câu không có dữ liệu trả lời trong lượt làm cũ; điểm và số câu đúng vẫn giữ theo kết quả đã lưu.
                  </p>
                )}

                <AttemptAnswerReviewList
                  key={`${inspectingSubmission.submissionId || inspectingSubmission.id || 'detail'}-${inspectingSubmission.category}`}
                  questions={inspectedQuestions}
                  groupByDomain={useFourPartTree}
                  allowAiTutor={false}
                  actorLabel="Học sinh"
                />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2: SELECTED STUDENT SUBMISSION HISTORY
  // =========================================================================
  if (activeStudent) {
    return (
      <div className="space-y-4">
        {/* Back + Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToStudents}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 shadow-xs text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Danh sách học sinh</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setNotesOpen((prev) => !prev)}
              aria-expanded={notesOpen}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl text-xs font-semibold border-2 shadow-xs transition-colors cursor-pointer ${
                notesOpen
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ghi chú sư phạm</span>
              {savedNotes.length > 0 && (
                <span
                  className={`px-1.5 rounded-full text-[11px] font-semibold tabular-nums ${
                    notesOpen ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {savedNotes.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={loadStudentSubmissions}
              disabled={loadingSubmissions}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 shadow-xs text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loadingSubmissions ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Main Student History Container */}
        <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12),0_3px_8px_-2px_rgba(15,23,42,0.06)] overflow-hidden">
          {/* Student Profile Summary Strip */}
          <div className="px-5 py-4 border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                {getStudentInitial(activeStudent.studentName)}
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-slate-900 truncate">
                  {activeStudent.studentName}
                </h1>
                <p className="text-xs text-slate-500 truncate tabular-nums">
                  {currentClass?.name || currentClass?.className || activeStudent.placementClass} · {totalSubmissionsCount} bài đã nộp
                </p>
              </div>
            </div>

            <div className="inline-flex items-center divide-x-2 divide-slate-200 rounded-xl border-2 border-slate-200 bg-slate-50/70 shadow-2xs text-xs">
              <div className="px-3.5 py-2 flex items-baseline gap-1.5">
                <span className="text-slate-500">Dự kiến</span>
                <span className="font-bold text-blue-700 tabular-nums">
                  {activeStudent.predictedScore != null ? `${activeStudent.predictedScore}đ` : 'Chưa có dự báo'}
                </span>
              </div>
              <div className="px-3.5 py-2 flex items-baseline gap-1.5">
                <span className="text-slate-500">Mục tiêu</span>
                <span className="font-bold text-slate-800 tabular-nums">
                  {activeStudent.targetScore != null ? `${activeStudent.targetScore}đ` : 'Chưa đặt'}
                </span>
              </div>
            </div>
          </div>

          {/* Collapsible Pedagogical Notes */}
          {notesOpen && (
            <div className="px-5 py-4 bg-slate-50/70 border-b-2 border-slate-200 space-y-3">
              <form onSubmit={handleSaveNote} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={pedagogicalNote}
                  onChange={(e) => setPedagogicalNote(e.target.value)}
                  placeholder={`Ghi nhận điểm yếu hoặc lưu ý chữa bài cho ${activeStudent.studentName}...`}
                  className="flex-1 text-xs px-3.5 py-2 rounded-xl border-2 border-slate-200 bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
                <button
                  type="submit"
                  disabled={savingNote || !pedagogicalNote.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingNote ? 'Đang lưu...' : 'Lưu ghi chú'}</span>
                </button>
              </form>

              {savedNotes.length > 0 ? (
                <div className="space-y-2">
                  {paginatedNotes.map((n) => (
                    <div
                      key={n.id}
                      className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-200 shadow-2xs flex items-start justify-between gap-3 text-xs"
                    >
                      <p className="text-slate-700 leading-relaxed">{n.text}</p>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {formatDateVi(n.createdAt)}
                      </span>
                    </div>
                  ))}
                  {totalNotesPages > 1 && (
                    <div className="-mx-5 pt-1">
                      <PaginationBar
                        page={safeNotesPage}
                        totalPages={totalNotesPages}
                        totalItems={savedNotes.length}
                        startIdx={notesStartIdx}
                        endIdx={notesEndIdx}
                        itemLabel="ghi chú"
                        onPageChange={setNotesPage}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Chưa có ghi chú nào cho học sinh này.</p>
              )}
            </div>
          )}

          {/* Blue Pill Tab Switcher */}
          <div className="px-5 py-3.5 border-b-2 border-slate-200 bg-slate-50/60 flex flex-wrap items-center gap-2" role="tablist">
            {SUBMISSION_TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              const count =
                tab.id === 'diagnostic'
                  ? diagnosticList.length
                  : tab.id === 'practice'
                    ? practiceList.length
                    : mockList.length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSubmissionPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap border-2 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 border-blue-600 text-white shadow-[0_4px_12px_-3px_rgba(37,99,235,0.45)]'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 shadow-2xs'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Submissions List */}
          {loadingSubmissions ? (
            <div className="min-h-[536px] p-5 space-y-3 bg-slate-50/35" aria-label="Đang tải danh sách bài làm">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[72px] rounded-xl bg-white border-2 border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : paginatedSubmissions.length === 0 ? (
            <div className="min-h-[536px] p-5 bg-slate-50/35">
              <div className="py-12 px-5 rounded-xl border-2 border-dashed border-slate-200 bg-white text-center">
                <p className="text-xs font-semibold text-slate-700">
                  {activeTab === 'diagnostic'
                    ? 'Chưa có bài thi đầu vào nào'
                    : activeTab === 'practice'
                      ? 'Chưa có phiên luyện tập thích ứng nào'
                      : 'Chưa có bài thi thử V-ACT nào'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Kết quả bài làm của {activeStudent.studentName} ở mục này sẽ hiển thị tại đây.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="min-h-[536px] p-5 space-y-3 bg-slate-50/35">
                {paginatedSubmissions.map((item, idx) => {
                  const orderNumber = submissionStartOffset + idx + 1;
                  const ActiveTabIcon =
                    SUBMISSION_TABS.find((t) => t.id === activeTab)?.icon || ClipboardCheck;
                  const title =
                    activeTab === 'diagnostic'
                      ? (item.examTitle || item.title || `Bài khảo sát đầu vào #${orderNumber}`)
                      : activeTab === 'practice'
                        ? (item.title || `Phiên luyện tập #${orderNumber}`)
                        : (item.title || `Thi thử V-ACT #${orderNumber}`);

                  const metricLabel =
                    activeTab === 'diagnostic'
                      ? (item.score !== undefined ? `${item.score}/${item.totalQuestions || 30} câu` : null)
                      : activeTab === 'practice'
                        ? `${item.reviewedQuestions?.length || 5} câu`
                        : (item.score != null ? `${item.score}/1200đ` : 'Chờ chấm');

                  const actionLabel =
                    activeTab === 'mock' ? 'Chi tiết & giám sát' : 'Xem chi tiết';

                  return (
                    <div
                      key={item.submissionId || item.id || `${activeTab}-${orderNumber}`}
                      onClick={() => handleInspectSubmission(item, activeTab)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleInspectSubmission(item, activeTab);
                        }
                      }}
                      className="group px-4 py-3.5 rounded-xl bg-white border-2 border-slate-200 hover:border-blue-300 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.08)] hover:shadow-[0_6px_16px_-4px_rgba(37,99,235,0.14)] transition-all flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-blue-600 text-slate-600 group-hover:text-white border-2 border-slate-200 group-hover:border-blue-600 flex items-center justify-center shrink-0 transition-colors">
                          <ActiveTabIcon className="w-4 h-4" aria-hidden="true" />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                              {title}
                            </h2>
                            {activeTab === 'mock' && item.proctoringStatus === 'FLAGGED' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold">
                                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                                <span>Cắm cờ vi phạm</span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                              <span>Hoàn thành: {formatDateTimeVi(item.completedAt || item.submittedAt)}</span>
                            </span>
                            {activeTab === 'mock' && item.snapshotsCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                                <Camera className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                <span>{item.snapshotsCount} ảnh webcam</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {metricLabel && (
                          <span className="px-3 py-1.5 rounded-xl bg-slate-50 border-2 border-slate-200 text-slate-800 font-bold text-xs tabular-nums">
                            {metricLabel}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-blue-600 group-hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors">
                          <span>{actionLabel}</span>
                          <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <PaginationBar
                page={safeSubmissionPage}
                totalPages={totalSubmissionPages}
                totalItems={activeSubmissionList.length}
                startIdx={submissionStartIdx}
                endIdx={submissionEndIdx}
                itemLabel="bài làm"
                onPageChange={setSubmissionPage}
              />
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 1: CLEAN FULL-WIDTH STUDENT LIST
  // =========================================================================
  return (
    <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-[0_10px_28px_-6px_rgba(71,85,105,0.20),0_4px_10px_-3px_rgba(71,85,105,0.12)]">
      {/* Unified Toolbar: Class Selector & Count on Left, Search & Refresh on Right */}
      <div className="sticky top-14 sm:top-16 z-30 px-5 py-4 border-b-2 border-slate-200 rounded-t-[14px] bg-white shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <ClassDropdown
            value={selectedClassId}
            options={classOptions}
            onChange={(nextId) => {
              setSelectedClassId(nextId);
              setSearchStudent('');
              setStudentPage(1);
            }}
            loading={loadingClasses}
          />

          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium tabular-nums">
            {filteredStudents.length} học sinh
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => {
                setSearchStudent(e.target.value);
                setStudentPage(1);
              }}
              placeholder="Tìm theo tên học sinh..."
              aria-label="Tìm theo tên học sinh"
              className="w-full pl-8 pr-8 min-h-[38px] text-xs text-slate-800 placeholder:text-slate-400 rounded-xl border-2 border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 shadow-[0_2px_8px_-3px_rgba(71,85,105,0.12)] transition-all"
            />
            {searchStudent && (
              <button
                type="button"
                onClick={() => {
                  setSearchStudent('');
                  setStudentPage(1);
                }}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={loadClassRoster}
            disabled={loadingStudents || !selectedClassId}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 shadow-[0_3px_10px_-3px_rgba(71,85,105,0.18)] text-slate-700 font-semibold text-xs transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loadingStudents ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Student List Table */}
      {loadingStudents ? (
        <div className="min-h-[604px] p-5 space-y-2.5" aria-label="Đang tải danh sách học sinh">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-[60px] rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : paginatedStudents.length === 0 ? (
        <div className="min-h-[604px] py-16 px-5 text-center">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2.5" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">
            {searchStudent.trim()
              ? 'Không tìm thấy học sinh phù hợp'
              : 'Lớp này chưa có học sinh'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {searchStudent.trim()
              ? 'Thử nhập từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
              : 'Chọn một lớp khác ở thanh công cụ phía trên để xem danh sách học sinh.'}
          </p>
        </div>
      ) : (
        <>
          <div className="min-h-[604px] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200 bg-slate-100/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 pl-4 pr-2 w-14 text-center">#</th>
                  <th className="py-3.5 px-3 text-left">Học sinh</th>
                  <th className="py-3.5 px-4 w-52 text-center">Điểm dự kiến</th>
                  <th className="py-3.5 px-4 w-40 text-center">Mục tiêu</th>
                  <th className="py-3.5 pl-3 pr-5 w-44 text-center">Lịch sử</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-200">
                {paginatedStudents.map((st, idx) => {
                  const rowNumber = studentStartOffset + idx + 1;
                  const hasTarget = st.targetScore != null && Number.isFinite(Number(st.targetScore)) && Number(st.targetScore) > 0;
                  const target = hasTarget ? Number(st.targetScore) : null;
                  const hasPredicted = st.predictedScore != null && Number.isFinite(Number(st.predictedScore));
                  const predicted = hasPredicted ? Number(st.predictedScore) : null;
                  const canCompare = hasPredicted && hasTarget;
                  const delta = canCompare ? Math.round(predicted - target) : null;
                  const isOnTarget = canCompare && delta >= 0;

                  return (
                    <tr
                      key={st.studentId}
                      onClick={() => handleOpenStudent(st.studentId)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenStudent(st.studentId);
                        }
                      }}
                      className="group odd:bg-white even:bg-slate-50/35 hover:bg-blue-50/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-blue-50/60"
                    >
                      <td className="py-4 pl-4 pr-2 text-center text-xs font-semibold text-slate-400 tabular-nums">
                        {rowNumber}
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-blue-600 group-hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0 ring-2 ring-blue-100 group-hover:ring-blue-200 shadow-[0_3px_8px_-2px_rgba(37,99,235,0.35)] transition-all">
                            {getStudentInitial(st.studentName)}
                          </div>
                          <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                            {st.studentName}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center tabular-nums">
                        {hasPredicted ? (
                          <div className="inline-flex items-center justify-center gap-2 whitespace-nowrap">
                            <span className="text-[15px] font-bold tracking-tight text-slate-900">
                              {predicted}
                              <span className="text-xs font-medium text-slate-400 ml-0.5">đ</span>
                            </span>
                            {canCompare && (
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${
                                  isOnTarget
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    : 'bg-rose-50 border-rose-200 text-rose-700'
                                }`}
                              >
                                {delta > 0
                                  ? `Dư ${delta}đ`
                                  : delta === 0
                                    ? 'Đạt mục tiêu'
                                    : `Thiếu ${Math.abs(delta)}đ`}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Chưa có dự báo</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center tabular-nums">
                        {hasTarget ? (
                          <span className="text-sm font-bold text-slate-700">
                            {target}
                            <span className="text-xs font-medium text-slate-400 ml-0.5">đ</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Chưa đặt</span>
                        )}
                      </td>
                      <td className="py-4 pl-3 pr-5 text-center">
                        <span className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-xl bg-blue-50 group-hover:bg-blue-600 text-blue-700 group-hover:text-white border-2 border-blue-200/90 group-hover:border-blue-600 text-xs font-semibold transition-all whitespace-nowrap shadow-[0_2px_6px_-2px_rgba(71,85,105,0.16)] group-hover:shadow-[0_4px_12px_-3px_rgba(37,99,235,0.4)]">
                          <span>Xem bài làm</span>
                          <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={safeStudentPage}
            totalPages={totalStudentPages}
            totalItems={filteredStudents.length}
            startIdx={studentStartIdx}
            endIdx={studentEndIdx}
            itemLabel="học sinh"
            onPageChange={setStudentPage}
          />
        </>
      )}
    </div>
  );
}
