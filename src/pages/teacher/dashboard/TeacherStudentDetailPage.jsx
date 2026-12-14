import { avatarInitials } from '../../../utils/accountPresentation.js';
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  RotateCw,
  Search,
  Send,
  Sparkles,
  BookOpen,
  Calculator,
  FlaskConical,
  Globe2,
  Layers,
  X
} from 'lucide-react';
import apiClient from '../../../services/apiClient.js';
import { practiceService } from '../../../services/practiceService.js';
import { toast } from '../../../context/ToastContext.jsx';
import { DIAGNOSTIC_DOMAINS, resolveDiagnosticDomain } from '../../../utils/diagnosticDomains.js';
import {
  TEACHER_DOMAIN_LABELS,
  computeScopedRoadmapProgress,
  resolveTeacherClassDomain,
  scopeStudentSkillsByClassDomain
} from '../../../utils/teacherStudentScope.js';
import MathText from '../../../components/common/MathText.jsx';

const SKILLS_PER_PAGE = 9;
const HISTORY_PER_PAGE = 4;

const formatSubmissionStatus = (status) => {
  const code = String(status || '').toUpperCase();
  if (code === 'COMPLETED') return 'Đã hoàn thành';
  if (code === 'UNDER_REVIEW') return 'Đang xét duyệt';
  if (code === 'IN_PROGRESS') return 'Đang làm bài';
  if (code === 'DISQUALIFIED') return 'Đã hủy bài';
  return status || 'Đã nộp';
};

const DOMAIN_TAB_META = [
  { code: 'ALL', label: 'Tất cả', icon: Layers },
  { code: 'DOM_LANG', label: 'Ngôn ngữ', icon: BookOpen },
  { code: 'DOM_MATH', label: 'Toán & Logic', icon: Calculator },
  { code: 'DOM_NAT_SCI', label: 'KHTN', icon: FlaskConical },
  { code: 'DOM_SOC_SCI', label: 'KHXH', icon: Globe2 }
];

const DOMAIN_BADGE_META = {
  DOM_LANG: { label: 'Ngôn ngữ', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200/80' },
  DOM_MATH: { label: 'Toán & Logic', cls: 'bg-blue-50 text-blue-700 border-blue-200/80' },
  DOM_NAT_SCI: { label: 'KHTN', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80' },
  DOM_SOC_SCI: { label: 'KHXH', cls: 'bg-amber-50 text-amber-800 border-amber-200/80' },
  UNKNOWN: { label: 'Khác', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
};

const STATUS_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'weak', label: 'Cần cải thiện (< 50%)' },
  { id: 'progressing', label: 'Đang tiến bộ (50–74%)' },
  { id: 'mastered', label: 'Đã vững (≥ 75%)' },
  { id: 'no_data', label: 'Chưa có dữ liệu' }
];

const normalizeSearch = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();

const getProficiencyLabel = (theta) => {
  const val = Number(theta ?? 0);
  if (val >= 1.0) return 'Xuất sắc';
  if (val >= 0.5) return 'Giỏi';
  if (val >= 0.0) return 'Khá';
  if (val >= -0.5) return 'Trung bình';
  return 'Cần bồi dưỡng';
};

const classifySkillStatus = (hasData, pct) => {
  if (!hasData || pct === null || !Number.isFinite(pct)) return 'no_data';
  if (pct < 50) return 'weak';
  if (pct < 75) return 'progressing';
  return 'mastered';
};

const getPaginationTokens = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const tokens = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) tokens.push(`ellipsis-${i}`);
    tokens.push(sorted[i]);
  }
  return tokens;
};

export default function TeacherStudentDetailPage({
  student,
  className = '',
  classDomainCode = 'ALL',
  columns = [],
  initialStatusFilter = 'all',
  onBack,
  onOpenMicroGroups
}) {
  const pageTopRef = useRef(null);

  const lockedDomainCode = useMemo(
    () => resolveTeacherClassDomain(classDomainCode, className),
    [classDomainCode, className]
  );
  const lockedDomainLabel = lockedDomainCode ? TEACHER_DOMAIN_LABELS[lockedDomainCode] || '' : '';

  const [activeDetailTab, setActiveDetailTab] = useState('skills'); // 'skills' | 'guidance'
  const [selectedDomain, setSelectedDomain] = useState(lockedDomainCode || 'ALL');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'all');
  const [skillSearch, setSkillSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [historyData, setHistoryData] = useState([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [studentRoadmap, setStudentRoadmap] = useState(null);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [kickoffNote, setKickoffNote] = useState('');
  const [approvingRoadmap, setApprovingRoadmap] = useState(false);

  const [pedagogicalNote, setPedagogicalNote] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [savedNotes, setSavedNotes] = useState(() => {
    if (!student?.studentId) return [];
    try {
      const raw = localStorage.getItem(`veval_student_notes_${student.studentId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Scroll to top when entering the student detail page
  useLayoutEffect(() => {
    if (!pageTopRef.current) return;
    let parent = pageTopRef.current.parentElement;
    while (parent) {
      if (
        parent.scrollHeight > parent.clientHeight &&
        /(auto|scroll)/.test(getComputedStyle(parent).overflowY)
      ) {
        parent.scrollTo({ top: 0, behavior: 'instant' });
      }
      parent = parent.parentElement;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [student?.studentId]);

  // Fetch Roadmap (all 4 domains) + Diagnostic Submissions History (all 4 domains)
  useEffect(() => {
    if (!student?.studentId) return;
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      setLoadingHistory(true);
      setLoadingRoadmap(true);
    });

    practiceService
      .getMyRoadmap(student.studentId)
      .then((rm) => {
        if (!active) return;
        setStudentRoadmap(rm || null);
        setKickoffNote(rm?.teacherKickoffNote || '');
      })
      .catch(() => {
        if (!active) return;
        setStudentRoadmap(null);
        setKickoffNote('');
      })
      .finally(() => {
        if (active) setLoadingRoadmap(false);
      });

    apiClient
      .get(`/api/practice/diagnostic-submissions/student/${encodeURIComponent(student.studentId)}`)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.value)
            ? res.data.value
            : [];
        setHistoryData(list);
      })
      .catch((err) => {
        if (!active) return;
        console.warn('[TeacherStudentDetailPage] Error fetching student history:', err?.message);
        setHistoryData([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [student?.studentId]);

  // Merge skills from Class Heatmap + Roadmap (4 domains) + Latest Diagnostic Submission (4 domains)
  const unifiedSkills = useMemo(() => {
    const skillMap = new Map();
    const cellMap = new Map(
      (student?.skillCells || []).map((c) => [String(c.skillId).toLowerCase(), c])
    );

    const resolveDomainCode = (candidate) => {
      const resolved = resolveDiagnosticDomain(candidate);
      if (resolved && DIAGNOSTIC_DOMAINS.some((d) => d.code === resolved)) {
        return resolved;
      }
      if (classDomainCode && DIAGNOSTIC_DOMAINS.some((d) => d.code === classDomainCode)) {
        return classDomainCode;
      }
      return 'UNKNOWN';
    };

    const upsertSkill = (rawId, payload, { enrichOnly = false } = {}) => {
      if (!rawId) return;
      const key = String(rawId).toLowerCase();
      const existing = skillMap.get(key);
      if (!existing) {
        if (enrichOnly) return;
        const domainCode = resolveDomainCode(payload);
        skillMap.set(key, {
          skillId: payload.skillId || rawId,
          skillName: payload.skillName || 'Chuyên đề',
          domainCode,
          subjectName: payload.subjectName || '',
          chapterName: payload.chapterName || '',
          hasData: Boolean(payload.hasData),
          pct: payload.hasData && Number.isFinite(payload.pct) ? payload.pct : null,
          lastUpdated: payload.lastUpdated || null,
          source: payload.source || 'heatmap'
        });
        return;
      }

      // Enrich missing metadata; when enrichOnly (single-domain class with heatmap), keep Class Heatmap scores untouched so counts match outside 1:1
      const mergedCandidate = {
        domainCode: existing.domainCode !== 'UNKNOWN' ? existing.domainCode : payload.domainCode,
        domainName: payload.domainName,
        domainId: payload.domainId,
        subjectName: existing.subjectName || payload.subjectName,
        skillName: existing.skillName || payload.skillName
      };

      const nextHasData = enrichOnly ? existing.hasData : (existing.hasData || Boolean(payload.hasData));
      const nextPct = enrichOnly
        ? existing.pct
        : existing.hasData
          ? existing.pct
          : payload.hasData && Number.isFinite(payload.pct)
            ? payload.pct
            : null;

      skillMap.set(key, {
        ...existing,
        skillName:
          existing.skillName && existing.skillName !== 'Chuyên đề'
            ? existing.skillName
            : payload.skillName || existing.skillName,
        domainCode:
          existing.domainCode !== 'UNKNOWN'
            ? existing.domainCode
            : resolveDomainCode(mergedCandidate),
        subjectName: existing.subjectName || payload.subjectName || '',
        chapterName: existing.chapterName || payload.chapterName || '',
        hasData: nextHasData,
        pct: nextPct,
        lastUpdated: existing.lastUpdated || payload.lastUpdated || null
      });
    };

    // 1. Class heatmap columns & student cells (most up-to-date class BKT mastery)
    (columns || []).forEach((col) => {
      const cell = cellMap.get(String(col.skillId).toLowerCase());
      const hasData =
        cell !== undefined && cell !== null && cell.plt !== undefined && cell.plt !== null;
      const pct = hasData ? Math.round(Number(cell.plt) * 100) : null;
      upsertSkill(col.skillId, {
        skillId: col.skillId,
        skillName: col.skillName,
        domainCode: col.domainCode,
        hasData,
        pct,
        lastUpdated: cell?.lastUpdated || null,
        source: 'heatmap'
      });
    });

    (student?.skillCells || []).forEach((cell) => {
      const key = String(cell.skillId).toLowerCase();
      if (!skillMap.has(key) && cell.plt !== undefined && cell.plt !== null) {
        upsertSkill(cell.skillId, {
          skillId: cell.skillId,
          skillName: cell.skillName || 'Chuyên đề',
          domainCode: cell.domainCode,
          hasData: true,
          pct: Math.round(Number(cell.plt) * 100),
          lastUpdated: cell.lastUpdated || null,
          source: 'heatmap'
        });
      }
    });

    const enrichOnlyExtraSources = Boolean(lockedDomainCode && skillMap.size > 0);

    // 2. Roadmap nodes (only enrich metadata when class heatmap already supplies the authoritative class skill set)
    const roadmapNodes = [
      ...(Array.isArray(studentRoadmap?.nodes) ? studentRoadmap.nodes : []),
      ...(Array.isArray(studentRoadmap?.stages)
        ? studentRoadmap.stages.flatMap((st) =>
            (Array.isArray(st?.nodes) ? st.nodes : []).map((n) => ({
              ...n,
              domainCode: n.domainCode || st.domainCode,
              domainName: n.domainName || st.domainName,
              domainId: n.domainId || st.domainId
            }))
          )
        : [])
    ];

    roadmapNodes.forEach((node) => {
      const plt = Number(node.masteryPlt ?? node.plt ?? 0);
      const isAssessed =
        String(node.assessmentStatus || '').toUpperCase() !== 'UNASSESSED' &&
        (node.assessmentStatus ? true : plt > 0);
      upsertSkill(
        node.skillId,
        {
          skillId: node.skillId,
          skillName: node.skillName,
          domainCode: node.domainCode,
          domainName: node.domainName,
          domainId: node.domainId,
          subjectName: node.subjectName,
          chapterName: node.chapterName,
          hasData: isAssessed,
          pct: isAssessed ? Math.round(plt * 100) : null,
          source: 'roadmap'
        },
        { enrichOnly: enrichOnlyExtraSources }
      );
    });

    // 3. Latest diagnostic submission (only enrich metadata when class heatmap already supplies the authoritative class skill set)
    const latestDiag = (historyData || []).find(
      (item) =>
        (Array.isArray(item?.skillBreakdowns) && item.skillBreakdowns.length > 0) ||
        (Array.isArray(item?.skillPriors) && item.skillPriors.length > 0)
    );

    if (latestDiag) {
      (latestDiag.skillBreakdowns || []).forEach((sk) => {
        const totalQ = Number(sk.totalQuestions ?? 0);
        const pct =
          totalQ > 0
            ? Math.round(
                Number.isFinite(sk.accuracyPercentage)
                  ? Number(sk.accuracyPercentage)
                  : (Number(sk.correctCount ?? 0) / totalQ) * 100
              )
            : null;
        upsertSkill(
          sk.skillId,
          {
            skillId: sk.skillId,
            skillName: sk.skillName,
            domainCode: sk.domainCode,
            domainName: sk.domainName,
            domainId: sk.domainId,
            subjectName: sk.subjectName,
            hasData: pct !== null,
            pct,
            lastUpdated: latestDiag.completedAt || null,
            source: 'diagnostic'
          },
          { enrichOnly: enrichOnlyExtraSources }
        );
      });

      (latestDiag.skillPriors || []).forEach((pr) => {
        if (pr.source !== 'measured') return;
        const pL0 = Number(pr.pL0);
        const hasValid = Number.isFinite(pL0) && pL0 >= 0 && pL0 <= 1;
        upsertSkill(
          pr.skillId,
          {
            skillId: pr.skillId,
            skillName: pr.skillName,
            domainCode: pr.domainCode,
            domainName: pr.domainName,
            domainId: pr.domainId,
            subjectName: pr.subjectName,
            hasData: hasValid,
            pct: hasValid ? Math.round(pL0 * 100) : null,
            lastUpdated: latestDiag.completedAt || null,
            source: 'diagnostic'
          },
          { enrichOnly: enrichOnlyExtraSources }
        );
      });
    }

    const statusOrder = { weak: 0, progressing: 1, mastered: 2, no_data: 3 };
    return [...skillMap.values()]
      .map((item) => ({
        ...item,
        status: classifySkillStatus(item.hasData, item.pct)
      }))
      .sort((a, b) => {
        if (statusOrder[a.status] !== statusOrder[b.status]) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        if (a.hasData && b.hasData && a.pct !== b.pct) {
          return a.pct - b.pct;
        }
        return String(a.skillName || '').localeCompare(String(b.skillName || ''), 'vi');
      });
  }, [columns, student?.skillCells, studentRoadmap, historyData, classDomainCode, lockedDomainCode]);

  // Scope skills strictly to the Teacher's assigned class domain (unless class is multi-domain Foundation)
  const classScopedSkills = useMemo(
    () => scopeStudentSkillsByClassDomain(unifiedSkills, lockedDomainCode),
    [unifiedSkills, lockedDomainCode]
  );

  // Dynamic counts per domain & per status (zero hardcoded numbers)
  const domainCounts = useMemo(() => {
    const counts = { ALL: classScopedSkills.length, DOM_LANG: 0, DOM_MATH: 0, DOM_NAT_SCI: 0, DOM_SOC_SCI: 0 };
    classScopedSkills.forEach((sk) => {
      if (counts[sk.domainCode] !== undefined) counts[sk.domainCode] += 1;
    });
    return counts;
  }, [classScopedSkills]);

  const effectiveDomain = lockedDomainCode || selectedDomain;

  const domainScopedSkills = useMemo(() => {
    if (effectiveDomain === 'ALL') return classScopedSkills;
    return classScopedSkills.filter((sk) => sk.domainCode === effectiveDomain);
  }, [classScopedSkills, effectiveDomain]);

  const statusCounts = useMemo(() => {
    const counts = { all: domainScopedSkills.length, weak: 0, progressing: 0, mastered: 0, no_data: 0 };
    domainScopedSkills.forEach((sk) => {
      counts[sk.status] += 1;
    });
    return counts;
  }, [domainScopedSkills]);

  const overallCounts = useMemo(() => {
    const counts = { total: classScopedSkills.length, weak: 0, progressing: 0, mastered: 0, no_data: 0 };
    classScopedSkills.forEach((sk) => {
      counts[sk.status] += 1;
    });
    return counts;
  }, [classScopedSkills]);

  const filteredSkills = useMemo(() => {
    const q = normalizeSearch(skillSearch);
    return domainScopedSkills.filter((sk) => {
      if (statusFilter !== 'all' && sk.status !== statusFilter) return false;
      if (q) {
        const hay = normalizeSearch(`${sk.skillName} ${sk.subjectName} ${sk.chapterName}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [domainScopedSkills, statusFilter, skillSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredSkills.length / SKILLS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSkills = useMemo(() => {
    const start = (safePage - 1) * SKILLS_PER_PAGE;
    return filteredSkills.slice(start, start + SKILLS_PER_PAGE);
  }, [filteredSkills, safePage]);

  const weakSkillsList = useMemo(
    () => classScopedSkills.filter((sk) => sk.status === 'weak'),
    [classScopedSkills]
  );

  const handleSendNote = async (e) => {
    e.preventDefault();
    if (!pedagogicalNote.trim() || !student?.studentId) return;

    setSubmittingNote(true);
    try {
      const newNote = {
        id: Date.now(),
        text: pedagogicalNote.trim(),
        createdAt: new Date().toISOString(),
        studentId: student.studentId,
        studentName: student.studentName
      };

      const updated = [newNote, ...savedNotes];
      setSavedNotes(updated);
      try {
        localStorage.setItem(`veval_student_notes_${student.studentId}`, JSON.stringify(updated));
      } catch (storageErr) {
        console.warn('Cannot persist note to localStorage:', storageErr);
      }

      toast.success(`Đã lưu và gửi lời dặn dò đến học sinh ${student.studentName} & Phụ huynh!`);
      setPedagogicalNote('');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleApproveRoadmap = async () => {
    if (!studentRoadmap?.roadmapId || !kickoffNote.trim()) return;
    setApprovingRoadmap(true);
    try {
      const res = await practiceService.approveRoadmap(studentRoadmap.roadmapId, {
        teacherKickoffNote: kickoffNote.trim()
      });
      setStudentRoadmap((prev) => ({
        ...prev,
        isTeacherApproved: true,
        approvedAt: res?.approvedAt || new Date().toISOString(),
        teacherKickoffNote: res?.teacherKickoffNote || kickoffNote.trim(),
        status: res?.status || 'ACTIVE'
      }));
      toast.success(
        res?.message || 'Đã phê duyệt lộ trình và đồng bộ định hướng tới Học sinh & Phụ huynh!',
        'Phê duyệt Lộ trình thành công'
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể phê duyệt lộ trình lúc này.');
    } finally {
      setApprovingRoadmap(false);
    }
  };

  if (!student) return null;

  const isLoadingExtra = loadingRoadmap || loadingHistory;
  const startIdx = filteredSkills.length === 0 ? 0 : (safePage - 1) * SKILLS_PER_PAGE + 1;
  const endIdx = Math.min(safePage * SKILLS_PER_PAGE, filteredSkills.length);

  return (
    <div ref={pageTopRef} className="space-y-5 animate-fade">
      {/* Top Back Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300/90 text-slate-700 font-bold text-xs shadow-[0_8px_20px_-6px_rgba(0,0,0,0.12)] transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-indigo-600" />
            <span>Quay lại lớp</span>
          </button>

          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="truncate max-w-[220px]">{className || 'Lớp phụ trách'}</span>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-slate-800">{student.studentName}</span>
          </div>
        </div>

        {onOpenMicroGroups && (
          <button
            type="button"
            onClick={() =>
              onOpenMicroGroups(
                weakSkillsList[0]?.skillName || null,
                weakSkillsList[0]?.skillId || null,
                [student.studentId]
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-2 border-indigo-200/90 font-bold text-xs shadow-[0_8px_20px_-6px_rgba(0,0,0,0.12)] transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Xếp vào nhóm ôn tập</span>
          </button>
        )}
      </div>

      {/* Student Overview Header Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black text-lg flex items-center justify-center shrink-0 shadow-xs">
              {avatarInitials(student.studentName, 'HS')}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                  {student.studentName}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                    overallCounts.weak > 0
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {overallCounts.weak > 0
                    ? `${overallCounts.weak} chuyên đề cần cải thiện`
                    : 'Tiến độ tốt'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Học lực: <strong className="text-indigo-700">{getProficiencyLabel(student.thetaScore)}</strong>
                {' · '}
                Lớp: <strong className="text-slate-700">{className || 'Lớp phụ trách'}</strong>
                {lockedDomainLabel && (
                  <>
                    {' · '}
                    Miền phụ trách: <strong className="text-indigo-700">{lockedDomainLabel}</strong>
                  </>
                )}
                {' · '}
                Tổng cộng <strong className="text-slate-700">{overallCounts.total}</strong> chuyên đề theo dõi
              </p>
            </div>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setActiveDetailTab('skills');
              setSelectedDomain(lockedDomainCode || 'ALL');
              setStatusFilter('weak');
              setCurrentPage(1);
            }}
            className="text-left p-3.5 rounded-2xl bg-rose-50/75 hover:bg-rose-50 border-2 border-rose-200/95 hover:border-rose-300 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.11),0_3px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.15)] transition-all cursor-pointer"
          >
            <div className="text-[11px] font-bold text-rose-700">Cần cải thiện (&lt; 50%)</div>
            <div className="text-2xl font-black text-rose-700 mt-0.5 tabular-nums">
              {overallCounts.weak}
              <span className="text-xs font-semibold text-rose-500 ml-1">chuyên đề</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveDetailTab('skills');
              setSelectedDomain(lockedDomainCode || 'ALL');
              setStatusFilter('progressing');
              setCurrentPage(1);
            }}
            className="text-left p-3.5 rounded-2xl bg-amber-50/75 hover:bg-amber-50 border-2 border-amber-200/95 hover:border-amber-300 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.11),0_3px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.15)] transition-all cursor-pointer"
          >
            <div className="text-[11px] font-bold text-amber-800">Đang tiến bộ (50–74%)</div>
            <div className="text-2xl font-black text-amber-700 mt-0.5 tabular-nums">
              {overallCounts.progressing}
              <span className="text-xs font-semibold text-amber-600 ml-1">chuyên đề</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveDetailTab('skills');
              setSelectedDomain(lockedDomainCode || 'ALL');
              setStatusFilter('mastered');
              setCurrentPage(1);
            }}
            className="text-left p-3.5 rounded-2xl bg-emerald-50/75 hover:bg-emerald-50 border-2 border-emerald-200/95 hover:border-emerald-300 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.11),0_3px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.15)] transition-all cursor-pointer"
          >
            <div className="text-[11px] font-bold text-emerald-800">Đã nắm vững (≥ 75%)</div>
            <div className="text-2xl font-black text-emerald-700 mt-0.5 tabular-nums">
              {overallCounts.mastered}
              <span className="text-xs font-semibold text-emerald-600 ml-1">chuyên đề</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveDetailTab('guidance')}
            className="text-left p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100/80 border-2 border-slate-300/90 hover:border-indigo-300 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.11),0_3px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_14px_28px_-6px_rgba(0,0,0,0.15)] transition-all cursor-pointer"
          >
            <div className="text-[11px] font-bold text-slate-600">Bài khảo sát đã nộp</div>
            <div className="text-2xl font-black text-indigo-700 mt-0.5 tabular-nums">
              {historyData.length}
              <span className="text-xs font-semibold text-slate-400 ml-1">lượt</span>
            </div>
          </button>
        </div>
      </div>

      {/* Detail Page Primary Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-2xl border-2 border-slate-300/90 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.12)]">
        <button
          type="button"
          onClick={() => setActiveDetailTab('skills')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeDetailTab === 'skills'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className={`w-4 h-4 ${activeDetailTab === 'skills' ? 'text-indigo-600' : 'text-slate-400'}`} />
          <span>Chi tiết kỹ năng</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
              activeDetailTab === 'skills'
                ? 'bg-indigo-50 text-indigo-700'
                : 'bg-slate-200/70 text-slate-500'
            }`}
          >
            {overallCounts.total}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDetailTab('guidance')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeDetailTab === 'guidance'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className={`w-4 h-4 ${activeDetailTab === 'guidance' ? 'text-indigo-600' : 'text-slate-400'}`} />
          <span>Lộ trình, Lịch sử &amp; Nhận xét</span>
          {historyData.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                activeDetailTab === 'guidance'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-200/70 text-slate-500'
              }`}
            >
              {historyData.length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: Skills Matrix Across 4 Domains + Pagination */}
      {activeDetailTab === 'skills' && (
      <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900">
                {lockedDomainLabel
                  ? `Chi tiết kỹ năng — ${lockedDomainLabel}`
                  : 'Chi tiết kỹ năng theo 4 miền năng lực'}
              </h3>
              {lockedDomainLabel && className && (
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-700">
                  {className}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {lockedDomainLabel
                ? `Chỉ hiển thị các chuyên đề thuộc miền ${lockedDomainLabel} theo đúng lớp bạn phụ trách.`
                : 'Tổng hợp từ tiến độ lớp học, lộ trình cá nhân và bài đánh giá chẩn đoán của học sinh.'}
            </p>
          </div>

          {isLoadingExtra && (
            <span className="inline-flex items-center gap-1.5 text-xs text-indigo-600 font-semibold">
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
              <span>{lockedDomainLabel ? `Đang đồng bộ chuyên đề ${lockedDomainLabel}...` : 'Đang đồng bộ đủ 4 miền...'}</span>
            </span>
          )}
        </div>

        {/* 4-Domain Tabs (chỉ hiển thị với lớp nền tảng tổng hợp không khóa 1 miền đơn lẻ) */}
        {!lockedDomainCode && (
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-indigo-50/55 rounded-2xl border-2 border-indigo-200/80">
          {DOMAIN_TAB_META.map((tab) => {
            const Icon = tab.icon;
            const isActive = effectiveDomain === tab.code;
            const count = domainCounts[tab.code] ?? 0;
            return (
              <button
                key={tab.code}
                type="button"
                onClick={() => {
                  setSelectedDomain(tab.code);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-indigo-700 hover:bg-white/75'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-indigo-500/80'}`} />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white/90 text-indigo-700/80'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        )}

        {/* Status Filter Pills + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((sf) => {
              const isActive = statusFilter === sf.id;
              const count = statusCounts[sf.id] ?? 0;
              const activeCls =
                sf.id === 'weak'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : sf.id === 'progressing'
                    ? 'bg-amber-500 text-white border-amber-500'
                    : sf.id === 'mastered'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-900 text-white border-slate-900';

              return (
                <button
                  key={sf.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(sf.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isActive
                      ? activeCls
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span>{sf.label}</span>
                  <span
                    className={`text-[10px] font-extrabold tabular-nums ${
                      isActive ? 'opacity-90' : 'text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={skillSearch}
              onChange={(e) => {
                setSkillSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm tên chuyên đề..."
              className="w-full h-8.5 pl-8.5 pr-7 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
            {skillSearch && (
              <button
                type="button"
                onClick={() => {
                  setSkillSearch('');
                  setCurrentPage(1);
                }}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Paginated Skills Grid (fixed min-height = exact 3 rows so switching filters/tabs never jumps) */}
        <div className="min-h-[468px] flex flex-col justify-between gap-4">
          {filteredSkills.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center rounded-2xl bg-slate-50/80 border-2 border-slate-300/85 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.10)] space-y-2.5">
              <div className="text-sm font-bold text-slate-600">
                {statusFilter === 'weak'
                  ? 'Học sinh chưa ghi nhận chuyên đề nào dưới 50% ở miền này.'
                  : 'Không có chuyên đề nào khớp với bộ lọc hiện tại.'}
              </div>
              {(statusFilter !== 'all' || skillSearch.trim() || selectedDomain !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDomain('ALL');
                    setStatusFilter('all');
                    setSkillSearch('');
                    setCurrentPage(1);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white border-2 border-slate-300/90 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
                >
                  Xem tất cả chuyên đề
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 content-start">
              {paginatedSkills.map((sk) => {
                const domBadge = DOMAIN_BADGE_META[sk.domainCode] || DOMAIN_BADGE_META.UNKNOWN;
                const statusBadge =
                  sk.status === 'weak'
                    ? {
                        label: 'Cần cải thiện',
                        pill: 'bg-rose-100 text-rose-800 border-rose-200',
                        bar: 'bg-rose-500',
                        track: 'bg-rose-100/80',
                        card: 'border-rose-200/95 hover:border-rose-400/90 bg-rose-50/30'
                      }
                    : sk.status === 'progressing'
                      ? {
                          label: 'Đang tiến bộ',
                          pill: 'bg-amber-100 text-amber-800 border-amber-200',
                          bar: 'bg-amber-500',
                          track: 'bg-amber-100/80',
                          card: 'border-amber-200/95 hover:border-amber-400/90 bg-white'
                        }
                      : sk.status === 'mastered'
                        ? {
                            label: 'Đã vững',
                            pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
                            bar: 'bg-emerald-500',
                            track: 'bg-emerald-100/80',
                            card: 'border-emerald-200/95 hover:border-emerald-400/90 bg-white'
                          }
                        : {
                            label: 'Chưa có dữ liệu',
                            pill: 'bg-slate-100 text-slate-500 border-slate-200',
                            bar: 'bg-slate-300',
                            track: 'bg-slate-100',
                            card: 'border-slate-300/90 hover:border-slate-400/90 bg-slate-50/40'
                          };

                return (
                  <div
                    key={sk.skillId}
                    className={`min-h-[146px] rounded-2xl p-4 border-2 shadow-[0_12px_28px_-5px_rgba(0,0,0,0.13),0_4px_12px_-2px_rgba(0,0,0,0.07)] hover:shadow-[0_16px_34px_-5px_rgba(0,0,0,0.18),0_6px_14px_-2px_rgba(0,0,0,0.09)] flex flex-col justify-between gap-3 transition-all ${statusBadge.card}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold truncate max-w-[140px] ${domBadge.cls}`}
                        >
                          {sk.subjectName || domBadge.label}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-black tabular-nums shrink-0 ${statusBadge.pill}`}
                        >
                          {sk.hasData ? `${sk.pct}%` : '—'}
                        </span>
                      </div>

                      <div
                        className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2"
                        title={sk.skillName}
                      >
                        <MathText text={sk.skillName} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-500">{statusBadge.label}</span>
                        {sk.lastUpdated && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(sk.lastUpdated).toLocaleDateString('vi-VN')}
                          </span>
                        )}
                      </div>
                      <div className={`w-full h-1.5 rounded-full overflow-hidden ${statusBadge.track}`}>
                        <div
                          className={`h-full rounded-full ${statusBadge.bar}`}
                          style={{
                            width: !sk.hasData ? '0%' : sk.pct === 0 ? '0%' : `${Math.max(4, sk.pct)}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Bar (always anchored at bottom to prevent layout shift) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs min-h-[42px]">
            <span className="text-slate-500 font-medium">
              {filteredSkills.length === 0 ? (
                <>Hiển thị <strong className="text-slate-800">0</strong> chuyên đề</>
              ) : (
                <>
                  Hiển thị <strong className="text-slate-800">{startIdx}–{endIdx}</strong> /{' '}
                  <strong className="text-slate-800">{filteredSkills.length}</strong> chuyên đề
                </>
              )}
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {getPaginationTokens(safePage, totalPages).map((token) =>
                  typeof token === 'string' ? (
                    <span key={token} className="px-1.5 text-slate-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={token}
                      type="button"
                      onClick={() => setCurrentPage(token)}
                      className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        safePage === token
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {token}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Trang sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* TAB 2: Roadmap Approval + Diagnostic History & Pedagogical Notes */}
      {activeDetailTab === 'guidance' && (() => {
        const roadmapProgress = computeScopedRoadmapProgress(studentRoadmap, lockedDomainCode);
        const totalMilestones = roadmapProgress.total;
        const completedMilestones = roadmapProgress.completed;
        const roadmapProgressPct = roadmapProgress.pct;
        const bestAccuracy = historyData.reduce((best, item) => {
          const total = Number(item.totalQuestions ?? 0);
          if (total <= 0) return best;
          const pct = Math.round((Number(item.totalCorrect ?? 0) / total) * 100);
          return Math.max(best, pct);
        }, 0);
        const historyTotalPages = Math.max(1, Math.ceil(historyData.length / HISTORY_PER_PAGE));
        const safeHistoryPage = Math.min(historyPage, historyTotalPages);
        const historyStartOffset = (safeHistoryPage - 1) * HISTORY_PER_PAGE;
        const paginatedHistory = historyData.slice(
          historyStartOffset,
          historyStartOffset + HISTORY_PER_PAGE
        );
        const historyStartIdx = historyData.length === 0 ? 0 : historyStartOffset + 1;
        const historyEndIdx = Math.min(historyStartOffset + HISTORY_PER_PAGE, historyData.length);

        return (
          <div className="space-y-5">
            {/* Top Full-Width Card: Lộ trình & Định hướng của Giáo viên */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      studentRoadmap?.isTeacherApproved
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/70'
                        : 'bg-indigo-50 text-indigo-600 border border-indigo-200/70'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Lộ trình &amp; Định hướng của Giáo viên
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Theo dõi tiến độ hoàn thành lộ trình cá nhân và gửi định hướng học tập đồng bộ tới học sinh &amp; phụ huynh.
                    </p>
                  </div>
                </div>

                {studentRoadmap?.roadmapId && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                      studentRoadmap.isTeacherApproved
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}
                  >
                    {studentRoadmap.isTeacherApproved ? '✓ Đã xác nhận lộ trình' : 'Chờ giáo viên xác nhận'}
                  </span>
                )}
              </div>

              {loadingRoadmap ? (
                <div className="py-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                  <RotateCw className="w-4 h-4 animate-spin text-indigo-600" />
                  <span>Đang tải lộ trình cá nhân của học sinh...</span>
                </div>
              ) : !studentRoadmap?.roadmapId ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                  Học sinh chưa có lộ trình học tập (cần hoàn thành bài thi chẩn đoán đầu vào trước).
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left 5 cols: Roadmap Progress & Key Metrics */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-50/90 border-2 border-slate-300/85 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.10)] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Tiến độ hoàn thành
                        </span>
                        <span className="text-sm font-black text-emerald-700 tabular-nums">
                          {roadmapProgressPct}%
                        </span>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-slate-200/90 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${roadmapProgressPct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-xl bg-white border-2 border-slate-200/90 shadow-xs">
                          <div className="text-[11px] font-semibold text-slate-500">
                            {roadmapProgress.isDomainScoped && lockedDomainLabel
                              ? `Số chặng (${lockedDomainLabel})`
                              : 'Số chặng học'}
                          </div>
                          <div className="text-lg font-black text-slate-900 mt-0.5 tabular-nums">
                            {completedMilestones}
                            <span className="text-xs font-bold text-slate-400"> / {totalMilestones}</span>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-white border-2 border-slate-200/90 shadow-xs">
                          <div className="text-[11px] font-semibold text-slate-500">Điểm mục tiêu</div>
                          <div className="text-lg font-black text-indigo-700 mt-0.5 tabular-nums">
                            {studentRoadmap.targetScore ?? 800}
                            <span className="text-xs font-bold text-slate-400"> / 1200</span>
                          </div>
                        </div>
                      </div>

                      {studentRoadmap.approvedAt && (
                        <div className="text-xs text-slate-500 pt-1 border-t border-slate-200/70">
                          Đã duyệt lần gần nhất:{' '}
                          <strong className="text-slate-700">
                            {new Date(studentRoadmap.approvedAt).toLocaleString('vi-VN')}
                          </strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right 7 cols: Teacher Kickoff / Guidance Note */}
                  <div className="lg:col-span-7 space-y-3">
                    <label className="block text-sm font-bold text-slate-800">
                      Lời dặn định hướng lộ trình
                    </label>
                    <textarea
                      value={kickoffNote}
                      onChange={(e) => setKickoffNote(e.target.value)}
                      spellCheck={false}
                      rows={5}
                      placeholder="Nhập mô tả định hướng học tập (trọng tâm cần cải thiện, cách phối hợp giữa tự học online và chữa đề offline) để gửi đồng bộ tới Học sinh & Phụ huynh..."
                      className="w-full p-4 text-sm leading-relaxed bg-slate-50/70 focus:bg-white border-2 border-slate-300/85 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-slate-800 transition-colors"
                    />
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-slate-400">
                        Hiển thị trực tiếp trên cổng Học sinh &amp; Phụ huynh sau khi lưu.
                      </span>
                      <button
                        type="button"
                        disabled={approvingRoadmap || !kickoffNote.trim()}
                        onClick={handleApproveRoadmap}
                        className={`px-5 py-2.5 rounded-xl text-white font-bold text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
                          studentRoadmap.isTeacherApproved
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-indigo-600 hover:bg-indigo-700'
                        }`}
                      >
                        {approvingRoadmap
                          ? 'Đang lưu...'
                          : studentRoadmap.isTeacherApproved
                            ? 'Cập nhật lời dặn định hướng'
                            : 'Phê duyệt Lộ trình'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom 2 Balanced Columns (items-start prevents empty stretched gaps) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 7 cols: Diagnostic Submissions History */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center shrink-0">
                      <History className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Lịch sử bài kiểm tra khảo sát ({historyData.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Các lượt kiểm tra đánh giá năng lực học sinh đã hoàn thành.
                      </p>
                    </div>
                  </div>

                  {historyData.length > 0 && bestAccuracy > 0 && (
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold tabular-nums">
                      Cao nhất: {bestAccuracy}%
                    </span>
                  )}
                </div>

                {loadingHistory ? (
                  <div className="min-h-[348px] flex items-center justify-center text-sm text-slate-500 gap-2">
                    <RotateCw className="w-4 h-4 animate-spin text-indigo-600" />
                    <span>Đang tải lịch sử bài làm...</span>
                  </div>
                ) : historyData.length === 0 ? (
                  <div className="min-h-[348px] flex items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
                    Học sinh chưa có bài kiểm tra khảo sát nào trên hệ thống.
                  </div>
                ) : (
                  <div className="min-h-[348px] flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {paginatedHistory.map((item, idx) => {
                        const globalIdx = historyStartOffset + idx;
                        const totalQ = Number(item.totalQuestions ?? 0);
                        const correctQ = Number(item.totalCorrect ?? 0);
                        const pct = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;
                        const pctBadgeCls =
                          pct < 50
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : pct < 75
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-200';
                        const attemptNum = historyData.length - globalIdx;

                        return (
                          <div
                            key={item.submissionId || globalIdx}
                            className="p-4 bg-slate-50/75 hover:bg-white rounded-2xl border-2 border-slate-200/95 hover:border-indigo-300 shadow-[0_8px_18px_-6px_rgba(0,0,0,0.10)] flex items-center justify-between gap-4 transition-all"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 font-black text-xs flex items-center justify-center shrink-0 tabular-nums">
                                #{attemptNum}
                              </div>
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900">
                                    Bài khảo sát năng lực
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
                                    {formatSubmissionStatus(item.status)}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500 tabular-nums">
                                  {item.completedAt ? new Date(item.completedAt).toLocaleString('vi-VN') : '—'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right">
                                <div className="text-sm font-black text-slate-900 tabular-nums">
                                  {correctQ}/{totalQ} câu
                                </div>
                                <div className="text-[11px] text-slate-400">trả lời đúng</div>
                              </div>
                              <span
                                className={`min-w-[54px] text-center px-2.5 py-1.5 rounded-xl border text-xs font-black tabular-nums ${pctBadgeCls}`}
                              >
                                {pct}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* History Pagination Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs min-h-[42px]">
                      <span className="text-slate-500 font-medium">
                        Hiển thị <strong className="text-slate-800">{historyStartIdx}–{historyEndIdx}</strong> /{' '}
                        <strong className="text-slate-800">{historyData.length}</strong> lượt
                      </span>

                      {historyTotalPages > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={safeHistoryPage <= 1}
                            onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            aria-label="Trang trước"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          {getPaginationTokens(safeHistoryPage, historyTotalPages).map((token) =>
                            typeof token === 'string' ? (
                              <span key={token} className="px-1.5 text-slate-400">
                                …
                              </span>
                            ) : (
                              <button
                                key={token}
                                type="button"
                                onClick={() => setHistoryPage(token)}
                                className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                  safeHistoryPage === token
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {token}
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            disabled={safeHistoryPage >= historyTotalPages}
                            onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            aria-label="Trang sau"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right 5 cols: Pedagogical Note Form & Recent Notes */}
              <form
                onSubmit={handleSendNote}
                className="lg:col-span-5 bg-white rounded-3xl p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-4"
              >
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center shrink-0">
                    <Send className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Nhận xét gửi Học sinh &amp; Phụ huynh
                    </h3>
                    <p className="text-xs text-slate-500">
                      Ghi nhận lời dặn dò, khích lệ hoặc lưu ý ôn tập.
                    </p>
                  </div>
                </div>

                <textarea
                  value={pedagogicalNote}
                  onChange={(e) => setPedagogicalNote(e.target.value)}
                  spellCheck={false}
                  placeholder="Nhập lời dặn dò, hướng dẫn ôn tập hoặc động viên dành cho học sinh..."
                  rows={4}
                  required
                  className="w-full p-4 text-sm leading-relaxed bg-slate-50/70 focus:bg-white border-2 border-slate-300/85 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 text-slate-800 transition-colors"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingNote || !pedagogicalNote.trim()}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {submittingNote ? (
                      <RotateCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Gửi nhận xét</span>
                  </button>
                </div>

                {savedNotes.length > 0 && (
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <div className="text-xs font-bold text-slate-500">
                      Nhận xét đã gửi gần đây ({savedNotes.length})
                    </div>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {savedNotes.slice(0, 5).map((n) => (
                        <div
                          key={n.id}
                          className="p-3.5 bg-slate-50/80 rounded-2xl border-2 border-slate-200/95 shadow-[0_8px_18px_-6px_rgba(0,0,0,0.10)] text-sm space-y-1.5"
                        >
                          <p className="text-slate-800 leading-relaxed">{n.text}</p>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {new Date(n.createdAt).toLocaleString('vi-VN')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
