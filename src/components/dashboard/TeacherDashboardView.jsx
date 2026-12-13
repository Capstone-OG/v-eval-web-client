import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Users,
  AlertTriangle,
  Search,
  RefreshCw,
  Layers,
  Zap,
  ShieldAlert,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  CheckCircle2,
  X,
  LayoutGrid,
  Table,
  BarChart3,
  Camera,
  TrendingUp,
  Clock
} from 'lucide-react';
import { practiceService } from '../../services/practiceService';
import contentService from '../../services/contentService';
import ClassMicroGroupsModal from '../modals/ClassMicroGroupsModal';
import EarlyWarningsMentorPanel from './EarlyWarningsMentorPanel';
import TeacherProctoringReviewModal from '../modals/TeacherProctoringReviewModal';
import TeacherStudentDetailPage from './TeacherStudentDetailPage';
import TeacherHeatmapProView from './TeacherHeatmapProView';
import { toast } from '../../context/ToastContext';
import { isProctoringFlagged } from '../../utils/proctoringEvidence';
import MathText from '../common/MathText';

const STUDENTS_PER_PAGE = 6;
const PROCTORING_PER_PAGE = 6;

const formatProctoringTimestamp = (rawTime) => {
  if (!rawTime) return { timeStr: 'Đang làm bài', dateStr: '' };
  const dt = new Date(rawTime);
  if (Number.isNaN(dt.getTime())) return { timeStr: '—', dateStr: '' };
  return {
    timeStr: dt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    dateStr: dt.toLocaleDateString('vi-VN')
  };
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

const RISK_BADGE_MAP = {
  HIGH_RISK: {
    label: 'Cần kèm cặp',
    cls: 'bg-[#FCE3E1] text-[#8C1922] border border-[#EEACA8]',
    dotCls: 'bg-[#C83E3B]',
    textCls: 'text-[#8C1922]'
  },
  MEDIUM_RISK: {
    label: 'Cần theo dõi',
    cls: 'bg-[#FBF3DA] text-[#73420A] border border-[#EAD494]',
    dotCls: 'bg-[#D49A2A]',
    textCls: 'text-[#73420A]'
  },
  SAFE: {
    label: 'Tiến độ tốt',
    cls: 'bg-[#E2F3EC] text-[#0E5138] border border-[#B4DFCE]',
    dotCls: 'bg-[#137A55]',
    textCls: 'text-[#0E5138]'
  }
};

const formatStudentProficiency = (theta) => {
  const t = Number(theta ?? 0);
  if (t >= 1.0) return 'Xuất sắc';
  if (t >= 0.5) return 'Giỏi';
  if (t >= 0.0) return 'Khá';
  if (t >= -0.5) return 'Trung bình';
  return 'Cần bồi dưỡng';
};

const inferDomainCodeFromText = (rawText) => {
  if (!rawText) return null;
  const text = String(rawText).toLowerCase();
  if (text.includes('dom_lang') || text.includes('ngôn ngữ') || text.includes('ngữ văn') || text.includes('tiếng anh') || text.includes('tiếng việt')) return 'DOM_LANG';
  if (text.includes('dom_math') || text.includes('toán') || text.includes('logic') || text.includes('phân tích số liệu') || text.includes('định lượng')) return 'DOM_MATH';
  if (text.includes('dom_nat_sci') || text.includes('khtn') || text.includes('tự nhiên') || text.includes('vật l') || text.includes('hóa học') || text.includes('hoá học') || text.includes('sinh học')) return 'DOM_NAT_SCI';
  if (text.includes('dom_soc_sci') || text.includes('khxh') || text.includes('xã hội') || text.includes('lịch sử') || text.includes('địa l')) return 'DOM_SOC_SCI';
  return null;
};

function DownwardSelect({
  value,
  options,
  onChange,
  ariaLabel,
  prefixBadge = null,
  align = 'left',
  buttonClassName = '',
  wrapperClassName = 'inline-block',
  menuMinWidth = 'min-w-[200px]',
  title = ''
}) {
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

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={rootRef} className={`relative max-w-full ${wrapperClassName}`} title={title}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center transition-all cursor-pointer focus:outline-none max-w-full ${buttonClassName}`}
      >
        {prefixBadge}
        <span className="truncate">{selectedOption?.label || ''}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${prefixBadge ? 'text-blue-700 ml-2 mr-2.5' : 'text-slate-500 ml-1.5'
            } ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute top-full mt-1.5 z-50 ${align === 'right' ? 'right-0' : 'left-0'
            } ${menuMinWidth} max-w-[360px] max-h-64 overflow-y-auto rounded-2xl bg-white border-2 border-slate-300 shadow-[0_18px_38px_-8px_rgba(15,23,42,0.22),0_6px_14px_-2px_rgba(15,23,42,0.10)] p-1.5 space-y-0.5`}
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
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer ${isSelected
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-700 hover:bg-slate-100/90 hover:text-slate-950'
                  }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-blue-700 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function TeacherDashboardView({
  currentUser,
  onOpenAdaptiveQuiz,
  initialView = 'heatmap'
}) {
  // Navigation tabs inside Teacher Dashboard
  const [activeView, setActiveView] = useState(initialView || 'heatmap'); // 'heatmap' | 'warnings' | 'proctoring'

  // View Format: 'table' (Ma trận nhiệt) | 'cards' (Thẻ học sinh trực quan)
  const [viewFormat, setViewFormat] = useState('table');

  // Full-page student detail view state + scroll restoration ref
  const dashboardContainerRef = useRef(null);
  const savedScrollRef = useRef({ container: null, top: 0, windowY: 0 });
  const [studentDetailState, setStudentDetailState] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialView) {
      setActiveView(initialView);
    }
  }, [initialView]);

  // Dynamic Class Roster
  const [classesList, setClassesList] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState('');

  // Filters for Heatmap
  const [domainFilter, setDomainFilter] = useState('ALL');
  const [minMasteryFilter, setMinMasteryFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentPage, setStudentPage] = useState(1);

  // Heatmap State
  const [heatmap, setHeatmap] = useState(null);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);
  const [aggregating, setAggregating] = useState(false);

  // Micro-Groups Modal
  const [isMicroGroupsOpen, setIsMicroGroupsOpen] = useState(false);
  const [microGroupClassContext, setMicroGroupClassContext] = useState(null);

  // Pedagogical Alerts Modal
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);
  const [expandedAlertSkillId, setExpandedAlertSkillId] = useState(null);

  const openStudentDetail = (studentRow, initialFilter = 'all') => {
    let scrollParent = dashboardContainerRef.current?.parentElement || null;
    while (scrollParent) {
      if (
        scrollParent.scrollHeight > scrollParent.clientHeight &&
        /(auto|scroll)/.test(getComputedStyle(scrollParent).overflowY)
      ) {
        break;
      }
      scrollParent = scrollParent.parentElement;
    }
    savedScrollRef.current = {
      container: scrollParent,
      top: scrollParent ? scrollParent.scrollTop : 0,
      windowY: window.scrollY
    };
    setStudentDetailState({ student: studentRow, initialFilter });
  };

  const closeStudentDetail = () => {
    setStudentDetailState(null);
    requestAnimationFrame(() => {
      const { container, top, windowY } = savedScrollRef.current || {};
      if (container && typeof container.scrollTo === 'function') {
        container.scrollTo({ top, behavior: 'instant' });
      }
      window.scrollTo({ top: windowY || 0, behavior: 'instant' });
    });
  };

  // Proctoring / Thẩm định & ảnh webcam bài thi thử (Core Flow 3)
  const [flaggedExams, setFlaggedExams] = useState([]);
  const [proctoringFilter, setProctoringFilter] = useState('all'); // 'all' | 'flagged'
  const [proctoringSearch, setProctoringSearch] = useState('');
  const [proctoringPage, setProctoringPage] = useState(1);
  const [loadingFlagged, setLoadingFlagged] = useState(false);
  const [refreshingFlagged, setRefreshingFlagged] = useState(false);
  const [hasLoadedFlagged, setHasLoadedFlagged] = useState(false);
  const hasLoadedFlaggedRef = useRef(false);
  const [selectedReviewId, setSelectedReviewId] = useState(null);
  const [selectedReviewMeta, setSelectedReviewMeta] = useState({ studentName: '', examTitle: '' });
  const [examTitleMap, setExamTitleMap] = useState(() => new Map());

  const findScrollableParent = useCallback(() => {
    let scrollParent = dashboardContainerRef.current?.parentElement || null;
    while (scrollParent) {
      if (
        scrollParent.scrollHeight > scrollParent.clientHeight &&
        /(auto|scroll)/.test(getComputedStyle(scrollParent).overflowY)
      ) {
        return scrollParent;
      }
      scrollParent = scrollParent.parentElement;
    }
    return null;
  }, []);

  const handleSwitchView = useCallback(
    (nextView) => {
      if (nextView === activeView) return;
      const scrollParent = findScrollableParent();
      const prevTop = scrollParent ? scrollParent.scrollTop : window.scrollY;
      setActiveView(nextView);
      requestAnimationFrame(() => {
        if (scrollParent) {
          const maxTop = Math.max(0, scrollParent.scrollHeight - scrollParent.clientHeight);
          scrollParent.scrollTop = Math.min(prevTop, maxTop);
        }
      });
    },
    [activeView, findScrollableParent]
  );

  const studentNameMap = useMemo(() => {
    const map = new Map();
    (heatmap?.rows || []).forEach((r) => {
      if (r.studentId && r.studentName) {
        map.set(String(r.studentId).toLowerCase(), r.studentName);
      }
    });
    return map;
  }, [heatmap]);

  const flaggedOnlyCount = useMemo(
    () => flaggedExams.filter((item) => isProctoringFlagged(item)).length,
    [flaggedExams]
  );

  const displayedProctoringExams = useMemo(() => {
    const query = proctoringSearch.trim().toLowerCase();
    return flaggedExams.filter((item) => {
      if (proctoringFilter === 'flagged' && !isProctoringFlagged(item)) return false;
      if (query) {
        const resolvedName = String(
          item.studentName ||
          studentNameMap.get(String(item.studentId || '').toLowerCase()) ||
          ''
        ).toLowerCase();
        const shortCode = item.studentId
          ? `#${String(item.studentId).slice(-6).toLowerCase()}`
          : '';
        const resolvedTitle = String(
          item.examTitle ||
          examTitleMap.get(String(item.examId || '').toLowerCase()) ||
          'đề thi thử đgnl'
        ).toLowerCase();
        if (
          !resolvedName.includes(query) &&
          !shortCode.includes(query) &&
          !resolvedTitle.includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    flaggedExams,
    proctoringFilter,
    proctoringSearch,
    studentNameMap,
    examTitleMap
  ]);

  const totalProctoringPages = Math.max(
    1,
    Math.ceil(displayedProctoringExams.length / PROCTORING_PER_PAGE)
  );
  const safeProctoringPage = Math.min(proctoringPage, totalProctoringPages);
  const proctoringStartOffset = (safeProctoringPage - 1) * PROCTORING_PER_PAGE;
  const paginatedProctoringExams = useMemo(
    () =>
      displayedProctoringExams.slice(
        proctoringStartOffset,
        proctoringStartOffset + PROCTORING_PER_PAGE
      ),
    [displayedProctoringExams, proctoringStartOffset]
  );
  const proctoringStartIdx = displayedProctoringExams.length === 0 ? 0 : proctoringStartOffset + 1;
  const proctoringEndIdx = Math.min(
    proctoringStartOffset + PROCTORING_PER_PAGE,
    displayedProctoringExams.length
  );
  const hasProctoringFilters = Boolean(
    proctoringFilter !== 'all' || proctoringSearch.trim()
  );

  // 1. Fetch Dynamic Classes assigned to this Teacher
  useEffect(() => {
    let active = true;
    setLoadingClasses(true);

    const teacherId = currentUser?.userId || currentUser?.id;
    practiceService.getClasses({ teacherId })
      .then((res) => {
        if (!active) return;
        const raw = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        const classes = raw.map((c) => ({
          ...c,
          id: c.classId || c.id,
          classId: c.classId || c.id
        }));
        setClassesList(classes);
        if (classes.length > 0) {
          setSelectedClassId((prev) => {
            const exists = classes.some((c) => c.id === prev);
            const chosenId = exists ? prev : (currentUser?.classId || classes[0].id);
            const chosenClass = classes.find((c) => c.id === chosenId);
            const resolvedDom =
              chosenClass?.focusDomain ||
              chosenClass?.domainCode ||
              inferDomainCodeFromText(chosenClass?.name) ||
              inferDomainCodeFromText(currentUser?.specialty);
            if (resolvedDom) {
              setDomainFilter(resolvedDom);
            }
            return chosenId;
          });
        } else if (currentUser?.classId) {
          setSelectedClassId(currentUser.classId);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.warn('[TeacherDashboardView] Error fetching teacher classes:', err?.message);
        if (currentUser?.classId) {
          setSelectedClassId(currentUser.classId);
        }
      })
      .finally(() => {
        if (active) setLoadingClasses(false);
      });

    return () => { active = false; };
  }, [currentUser]);

  // 2. Load Real Class Heatmap Matrix
  const loadHeatmap = useCallback(async () => {
    if (!selectedClassId) {
      setHeatmap(null);
      return;
    }

    setLoadingHeatmap(true);
    try {
      const data = await practiceService.getClassHeatmap(selectedClassId, {
        domainCode: domainFilter,
        minMastery: minMasteryFilter === '' ? null : Number(minMasteryFilter)
      });
      setHeatmap(data);
    } catch (err) {
      console.warn('[TeacherDashboardView] Error loading heatmap:', err?.message);
      setHeatmap(null);
    } finally {
      setLoadingHeatmap(false);
    }
  }, [selectedClassId, domainFilter, minMasteryFilter]);

  useEffect(() => {
    if (!selectedClassId || classesList.length === 0) return;
    const currentClass = classesList.find((c) => (c.classId || c.id) === selectedClassId);
    const resolvedDom =
      currentClass?.focusDomain ||
      currentClass?.domainCode ||
      inferDomainCodeFromText(currentClass?.name) ||
      inferDomainCodeFromText(currentUser?.specialty) ||
      'ALL';
    setDomainFilter(resolvedDom);
  }, [selectedClassId, classesList, currentUser?.specialty]);

  useEffect(() => {
    loadHeatmap();
  }, [loadHeatmap]);

  // 3. Load Mock Exams (flagged + all class submissions with webcam snapshots) for Teacher Review
  const loadFlaggedExams = useCallback(async ({ silent = false } = {}) => {
    const isInitialLoad = !hasLoadedFlaggedRef.current && !silent;
    if (isInitialLoad) {
      setLoadingFlagged(true);
    } else {
      setRefreshingFlagged(true);
    }
    try {
      const [submissionsRes, examsRes] = await Promise.all([
        practiceService
          .getTeacherMockSubmissions(selectedClassId || null, { flaggedOnly: false })
          .catch(() => practiceService.getFlaggedMockExams(selectedClassId || null)),
        contentService.getMockExams().catch(() => [])
      ]);
      const data = Array.isArray(submissionsRes) ? submissionsRes : [];
      const examsList = Array.isArray(examsRes)
        ? examsRes
        : Array.isArray(examsRes?.value)
          ? examsRes.value
          : Array.isArray(examsRes?.data)
            ? examsRes.data
            : [];
      const nextExamMap = new Map();
      examsList.forEach((ex) => {
        const eid = ex.examId || ex.id;
        const title = ex.title || ex.examTitle || ex.name;
        if (eid && title) {
          nextExamMap.set(String(eid).toLowerCase(), title);
        }
      });
      setExamTitleMap(nextExamMap);
      setFlaggedExams(data);
      hasLoadedFlaggedRef.current = true;
      setHasLoadedFlagged(true);
    } catch (err) {
      console.warn('[TeacherDashboardView] Error loading flagged exams:', err?.message);
      if (!hasLoadedFlaggedRef.current) {
        setFlaggedExams([]);
      }
    } finally {
      setLoadingFlagged(false);
      setRefreshingFlagged(false);
    }
  }, [selectedClassId]);

  useEffect(() => {
    loadFlaggedExams({ silent: hasLoadedFlaggedRef.current });
  }, [loadFlaggedExams]);

  useEffect(() => {
    if (activeView === 'proctoring' && hasLoadedFlaggedRef.current) {
      loadFlaggedExams({ silent: true });
    }
  }, [activeView, loadFlaggedExams]);

  // Force Aggregate
  const handleForceAggregate = async () => {
    if (!selectedClassId) return;
    setAggregating(true);
    try {
      const res = await practiceService.forceAggregateClassHeatmap(selectedClassId);
      toast.success(
        res?.message || 'Đã làm mới dữ liệu và cập nhật kết quả học tập mới nhất của học sinh!'
      );
      await loadHeatmap();
    } catch (err) {
      toast.error(err?.message || 'Chưa thể làm mới dữ liệu lúc này, vui lòng thử lại sau.');
    } finally {
      setAggregating(false);
    }
  };

  const handleOpenMicroGroups = (focusSkillName = null, focusSkillId = null, targetStudentIds = []) => {
    setIsAlertsModalOpen(false);
    const currentClass = classesList.find((c) => (c.classId || c.id) === selectedClassId);
    const resolvedDomainCode =
      currentClass?.focusDomain ||
      currentClass?.domainCode ||
      (domainFilter && domainFilter !== 'ALL' ? domainFilter : null);
    setMicroGroupClassContext({
      id: selectedClassId,
      classId: selectedClassId,
      name: currentClass?.name || heatmap?.className || 'Lớp phụ trách',
      code: currentClass?.code || `CLS-${selectedClassId?.slice(0, 8)}`,
      domainCode: resolvedDomainCode,
      focusDomain: resolvedDomainCode,
      totalStudents: heatmap?.totalStudents || (heatmap?.rows || []).length || 0,
      assignedTeacher: currentClass?.assignedTeacher || currentUser?.fullName || currentUser?.name || 'Thầy/Cô phụ trách',
      focusSkill: focusSkillName,
      focusSkillId: focusSkillId,
      targetStudentIds: targetStudentIds || []
    });
    setIsMicroGroupsOpen(true);
  };

  const columns = useMemo(() => heatmap?.columns || [], [heatmap?.columns]);
  const filteredRows = useMemo(() => {
    const rawRows = heatmap?.rows || [];
    return rawRows.filter((row) => {
      if (riskFilter !== 'ALL' && row.riskStatus !== riskFilter) return false;
      if (
        searchQuery.trim() &&
        !String(row.studentName || '')
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [heatmap?.rows, riskFilter, searchQuery]);

  // Giữ nguyên thứ tự ưu tiên từ Backend (tối đa 6 chuyên đề ưu tiên nhất của lớp)
  const visibleColumns = useMemo(() => columns.slice(0, 6), [columns]);

  // Đếm số học sinh cần hỗ trợ (< 50%) trên từng cột chuyên đề
  const strugglingCountBySkill = useMemo(() => {
    const map = new Map();
    (heatmap?.rows || []).forEach((row) => {
      (row.skillCells || []).forEach((cell) => {
        if (cell && cell.plt !== undefined && cell.plt !== null && Number(cell.plt) < 0.5) {
          map.set(cell.skillId, (map.get(cell.skillId) || 0) + 1);
        }
      });
    });
    return map;
  }, [heatmap?.rows]);

  // Dữ liệu học sinh phong phú cho Cards View
  const studentCardsData = useMemo(() => {
    return filteredRows.map((row) => {
      const cellMap = new Map((row.skillCells || []).map((c) => [c.skillId, c]));
      const allPlts = (row.skillCells || []).map((c) => Number(c.plt || 0));
      const avgPlt = allPlts.length > 0 ? Math.round((allPlts.reduce((a, b) => a + b, 0) / allPlts.length) * 100) : 0;

      const allWeakSkills = (row.skillCells || [])
        .map((cell) => {
          const colInfo = columns.find((c) => c.skillId === cell.skillId);
          return {
            skillId: cell.skillId,
            skillName: colInfo?.skillName || cell.skillId,
            plt: Number(cell.plt || 0),
            pct: Math.round(Number(cell.plt || 0) * 100)
          };
        })
        .filter((s) => s.pct < 50)
        .sort((a, b) => a.pct - b.pct);

      return {
        ...row,
        avgPlt,
        weakSkillsTotal: allWeakSkills.length,
        weakSkills: allWeakSkills.slice(0, 3),
        cellMap
      };
    });
  }, [filteredRows, columns]);

  const highRiskCount = (heatmap?.rows || []).filter(
    (r) => r.riskStatus === 'HIGH_RISK' || r.riskStatus === 'MEDIUM_RISK'
  ).length;
  const bimodalCount = columns.filter(
    (c) => c.isBimodal || c.alertStatus === 'CRITICAL_RED'
  ).length;

  const classAvgMastery = useMemo(() => {
    const allCells = (heatmap?.rows || []).flatMap((r) =>
      (r.skillCells || []).filter((c) => c && c.plt !== undefined && c.plt !== null)
    );
    if (allCells.length > 0) {
      const sum = allCells.reduce((acc, c) => acc + Number(c.plt || 0), 0);
      return Math.round((sum / allCells.length) * 100);
    }
    const validCols = columns.filter(
      (c) => c.classAveragePlt !== undefined && c.classAveragePlt !== null
    );
    if (validCols.length > 0) {
      const sum = validCols.reduce((acc, c) => acc + Number(c.classAveragePlt || 0), 0);
      return Math.round((sum / validCols.length) * 100);
    }
    return null;
  }, [heatmap?.rows, columns]);

  const classMasteryBreakdown = useMemo(() => {
    const allCells = (heatmap?.rows || []).flatMap((r) =>
      (r.skillCells || []).filter((c) => c && c.plt !== undefined && c.plt !== null)
    );
    const total = allCells.length;
    if (total === 0) {
      return { total: 0, lowShare: 0, midShare: 0, highShare: 0 };
    }
    let low = 0;
    let mid = 0;
    let high = 0;
    for (const c of allCells) {
      const val = Number(c.plt || 0);
      if (val < 0.5) low += 1;
      else if (val < 0.75) mid += 1;
      else high += 1;
    }
    const lowShare = Math.round((low / total) * 100);
    const midShare = Math.round((mid / total) * 100);
    const highShare = Math.max(0, 100 - lowShare - midShare);
    return { total, lowShare, midShare, highShare };
  }, [heatmap?.rows]);

  const safeStudentsCount = useMemo(() => {
    return (heatmap?.rows || []).filter((row) => {
      if (row.riskStatus === 'HIGH_RISK' || row.riskStatus === 'MEDIUM_RISK') return false;
      const validCells = (row.skillCells || []).filter(
        (c) => c && c.plt !== undefined && c.plt !== null
      );
      if (validCells.length === 0) return true;
      const avgPct = Math.round(
        (validCells.reduce((acc, c) => acc + Number(c.plt || 0), 0) / validCells.length) * 100
      );
      return avgPct >= 75;
    }).length;
  }, [heatmap?.rows]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || minMasteryFilter !== '' || riskFilter !== 'ALL'
  );

  const totalStudentPages = Math.max(1, Math.ceil(filteredRows.length / STUDENTS_PER_PAGE));
  const safeStudentPage = Math.min(studentPage, totalStudentPages);
  const studentStartOffset = (safeStudentPage - 1) * STUDENTS_PER_PAGE;
  const paginatedRows = useMemo(
    () => filteredRows.slice(studentStartOffset, studentStartOffset + STUDENTS_PER_PAGE),
    [filteredRows, studentStartOffset]
  );
  const paginatedStudentCards = useMemo(
    () => studentCardsData.slice(studentStartOffset, studentStartOffset + STUDENTS_PER_PAGE),
    [studentCardsData, studentStartOffset]
  );
  const studentStartIdx = filteredRows.length === 0 ? 0 : studentStartOffset + 1;
  const studentEndIdx = Math.min(studentStartOffset + STUDENTS_PER_PAGE, filteredRows.length);

  const renderStudentPagination = () => (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-slate-200/80 text-xs min-h-[44px]">
      <span className="text-slate-600 font-semibold tabular-nums">
        {filteredRows.length === 0 ? (
          <>Hiển thị <strong className="text-slate-900">0</strong> học sinh</>
        ) : (
          <>
            Hiển thị <strong className="text-slate-900">{studentStartIdx}–{studentEndIdx}</strong> /{' '}
            <strong className="text-slate-900">{filteredRows.length}</strong> học sinh
          </>
        )}
      </span>

      {totalStudentPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeStudentPage <= 1}
            onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-400 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
            aria-label="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {getPaginationTokens(safeStudentPage, totalStudentPages).map((token) =>
            typeof token === 'string' ? (
              <span key={token} className="px-1.5 text-slate-500">
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => setStudentPage(token)}
                className={`min-w-[32px] h-[32px] px-2 rounded-xl text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${safeStudentPage === token
                  ? 'bg-blue-700 text-white border-2 border-blue-700 shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                  : 'bg-white border-2 border-slate-300/90 text-slate-700 hover:bg-blue-50 hover:border-blue-400 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)]'
                  }`}
              >
                {token}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safeStudentPage >= totalStudentPages}
            onClick={() => setStudentPage((p) => Math.min(totalStudentPages, p + 1))}
            className="p-1.5 rounded-xl border-2 border-slate-300/90 bg-white hover:bg-blue-50 hover:border-blue-400 text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
            aria-label="Trang sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );

  const currentClassName = useMemo(() => {
    const found = classesList.find((c) => (c.classId || c.id) === selectedClassId);
    return found?.name || heatmap?.className || 'Lớp phụ trách';
  }, [classesList, selectedClassId, heatmap?.className]);

  const totalClassStudents = heatmap?.totalStudents || (heatmap?.rows || []).length || 0;

  const isShowingStudentDetail = activeView === 'heatmap' && Boolean(studentDetailState);

  return (
    <div ref={dashboardContainerRef} className="space-y-6 animate-fade">
      {/* Sculptural Architectural Masthead (Blue Time Monolith + Crisp Editorial Body + Color-Coded SVG Cockpit + Integrated Tab Dock) */}
      {!isShowingStudentDetail && (() => {
        const ringRadius = 39;
        const ringCircumference = 2 * Math.PI * ringRadius;
        const hasBreakdown = classMasteryBreakdown.total > 0;
        const segHighLen = hasBreakdown ? (classMasteryBreakdown.highShare / 100) * ringCircumference : 0;
        const segMidLen = hasBreakdown ? (classMasteryBreakdown.midShare / 100) * ringCircumference : 0;
        const segLowLen = hasBreakdown ? (classMasteryBreakdown.lowShare / 100) * ringCircumference : 0;
        const masteryTierBadge =
          classAvgMastery === null
            ? { label: 'Chưa có dữ liệu', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
            : classAvgMastery < 50
              ? { label: 'Cần ôn nền', cls: 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]' }
              : classAvgMastery < 75
                ? { label: 'Đang tiến bộ', cls: 'bg-[#FBF3DA] text-[#73420A] border-[#EAD494]' }
                : { label: 'Đạt chuẩn', cls: 'bg-blue-50 text-blue-800 border-blue-200' };

        return (
          <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_22px_48px_-14px_rgba(15,23,42,0.18),0_8px_20px_-6px_rgba(15,23,42,0.09)]">
            {/* Upper 3-Zone Architectural Deck */}
            <div className="flex flex-col xl:flex-row">
              {/* Zone 1 + Zone 2: Left Royal Blue Monolith + Crisp White Editorial Title & Actions */}
              <div className="flex-1 flex flex-col sm:flex-row min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
                {/* Zone 1: Sculpted Royal Blue Vertical Time Monolith */}
                <div className="relative sm:w-[132px] bg-gradient-to-b from-[#1D4ED8] to-[#1E3A8A] text-white px-4 py-4 sm:py-5 flex flex-row sm:flex-col items-center sm:items-start justify-between gap-3 shrink-0 overflow-hidden border-b-2 sm:border-b-0 sm:border-r-2 border-blue-900/40">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 -bottom-8 w-28 h-28 rounded-full border-[14px] border-white/[0.08]"
                  />
                  <div className="relative space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-blue-200/90">
                      V-Eval
                    </div>
                    <div className="text-2xl sm:text-[26px] font-black font-mono tabular-nums tracking-tight leading-none">
                      {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="text-[11px] text-blue-100/95 font-semibold">
                      {now.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                    </div>
                  </div>

                  <div className="relative sm:w-full sm:pt-3 sm:border-t sm:border-white/20 flex items-center gap-1.5 text-[11px] font-bold text-blue-100 font-mono tabular-nums">
                    <Users className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                    <span>{classesList.length} lớp</span>
                  </div>
                </div>

                {/* Zone 2: Crisp Architectural White Editorial Canvas */}
                <div className="flex-1 bg-gradient-to-br from-white via-white to-blue-50/40 px-5 py-5 lg:px-6 flex flex-col justify-between gap-4 min-w-0">
                  <div className="space-y-2">
                    <h1 className="text-xl sm:text-[24px] font-black tracking-tight text-slate-900 leading-[1.2]">
                      Theo Dõi Tiến Độ &amp;{' '}
                      <span className="text-blue-700">Mức Độ Hiểu Bài</span> Của Lớp
                    </h1>
                    <p className="text-xs sm:text-[13px] text-slate-600 max-w-xl leading-relaxed">
                      Nắm bắt tình hình học tập của từng học sinh, phát hiện nhanh các em gặp khó khăn để xếp nhóm bồi dưỡng kịp thời.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenMicroGroups(null)}
                      disabled={!selectedClassId}
                      className="inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 border-2 border-blue-700 hover:border-blue-800 text-white font-extrabold text-xs shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)] transition-all hover:-translate-y-[1px] cursor-pointer disabled:opacity-50"
                    >
                      <Layers className="w-4 h-4" />
                      <span>Xếp Nhóm Học Tập (3–5 Em)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleForceAggregate}
                      disabled={aggregating || !selectedClassId}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-blue-50/80 border-2 border-slate-300/95 hover:border-blue-500 text-slate-800 hover:text-blue-800 font-bold text-xs shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50"
                      title="Cập nhật kết quả bài làm mới nhất của học sinh"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-blue-700 ${aggregating ? 'animate-spin' : ''}`} />
                      <span>{aggregating ? 'Đang cập nhật...' : 'Cập Nhật Dữ Liệu'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Zone 3: Unified Color-Coded SVG Ring Cockpit (không còn khúc Nhịp học sinh) */}
              <div className="xl:w-[445px] shrink-0 bg-white px-5 py-5 lg:px-6 flex flex-col sm:flex-row items-center gap-5">
                {/* Large Multi-Segment Precision SVG Ring (TB lớp + Sĩ số + Phân bổ 3 màu) */}
                <div className="relative w-[112px] h-[112px] shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                    <circle
                      cx="50"
                      cy="50"
                      r="46.5"
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth="1.2"
                      strokeDasharray="2 4.5"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="8.5"
                    />
                    {segHighLen > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="8.5"
                        strokeDasharray={`${segHighLen} ${ringCircumference}`}
                        strokeDashoffset={0}
                        className="transition-all duration-700 ease-out"
                      />
                    )}
                    {segMidLen > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="#D49A2A"
                        strokeWidth="8.5"
                        strokeDasharray={`${segMidLen} ${ringCircumference}`}
                        strokeDashoffset={-segHighLen}
                        className="transition-all duration-700 ease-out"
                      />
                    )}
                    {segLowLen > 0 && (
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="#C83E3B"
                        strokeWidth="8.5"
                        strokeDasharray={`${segLowLen} ${ringCircumference}`}
                        strokeDashoffset={-(segHighLen + segMidLen)}
                        className="transition-all duration-700 ease-out"
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-2xl font-black tracking-tight text-slate-900 tabular-nums leading-none">
                      {classAvgMastery !== null ? `${classAvgMastery}%` : '—'}
                    </span>
                    <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-extrabold font-mono text-slate-700 tabular-nums leading-none">
                      {heatmap?.totalStudents ?? 0} HS
                    </span>
                  </div>
                </div>

                {/* Right: Class Header + 3 Color-Coded Signal Rows */}
                <div className="flex-1 w-full min-w-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate" title={currentClassName}>
                        {currentClassName}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {columns.length} chuyên đề đang theo dõi
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${masteryTierBadge.cls}`}>
                      {masteryTierBadge.label}
                    </span>
                  </div>

                  {/* Integrated Color-Keyed Status Rows */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-blue-50/75 border border-blue-200/80 text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8] shrink-0" />
                        <span className="truncate">Đạt chuẩn</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-blue-900 tabular-nums shrink-0">
                        {safeStudentsCount}/{totalClassStudents} HS · {classMasteryBreakdown.highShare}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#FBF3DA]/65 border border-[#EAD494]/90 text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D49A2A] shrink-0" />
                        <span className="truncate">Cần củng cố</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#73420A] tabular-nums shrink-0">
                        {bimodalCount} CĐ · Ôn {classMasteryBreakdown.midShare}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleSwitchView('heatmap');
                        setRiskFilter((prev) => (prev === 'HIGH_RISK' ? 'ALL' : 'HIGH_RISK'));
                        setStudentPage(1);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${riskFilter === 'HIGH_RISK'
                        ? 'bg-[#FCE3E1] border-[#C83E3B] ring-2 ring-[#C83E3B]/20'
                        : 'bg-[#FCE3E1]/60 hover:bg-[#FCE3E1] border-[#EEACA8]'
                        }`}
                      title="Bấm để lọc nhanh danh sách học sinh cần hỗ trợ"
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#C83E3B] shrink-0" />
                        <span className="truncate">Cần hỗ trợ</span>
                      </span>
                      <span className="font-mono text-[11px] font-black text-[#8C1922] tabular-nums shrink-0">
                        {highRiskCount} em · Yếu {classMasteryBreakdown.lowShare}%
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Integrated Tactile Tab Dock */}
            <div className="border-t-2 border-slate-200/90 bg-slate-100/80 px-4 sm:px-5 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSwitchView('heatmap')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer ${activeView === 'heatmap'
                    ? 'bg-blue-700 text-white border-blue-700 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                    : 'bg-white text-slate-700 border-slate-200/90 hover:border-blue-300 hover:text-blue-800 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.06)]'
                    }`}
                >
                  <LayoutGrid className={`w-4 h-4 ${activeView === 'heatmap' ? 'text-blue-100' : 'text-slate-500'}`} />
                  <span>Tiến Độ Học Tập Theo Chuyên Đề</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchView('warnings')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer ${activeView === 'warnings'
                    ? 'bg-blue-700 text-white border-blue-700 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                    : 'bg-white text-slate-700 border-slate-200/90 hover:border-blue-300 hover:text-blue-800 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.06)]'
                    }`}
                >
                  <AlertTriangle className={`w-4 h-4 ${activeView === 'warnings' ? 'text-blue-100' : 'text-slate-500'}`} />
                  <span>Học Sinh Cần Hỗ Trợ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchView('proctoring')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer ${activeView === 'proctoring'
                    ? 'bg-blue-700 text-white border-blue-700 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                    : 'bg-white text-slate-700 border-slate-200/90 hover:border-blue-300 hover:text-blue-800 shadow-[0_2px_6px_-2px_rgba(15,23,42,0.06)]'
                    }`}
                >
                  <ShieldAlert className={`w-4 h-4 ${activeView === 'proctoring' ? 'text-blue-100' : 'text-slate-500'}`} />
                  <span>Giám Sát &amp; Ảnh Thi Thử</span>
                  {flaggedOnlyCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black font-mono tabular-nums leading-none ${activeView === 'proctoring'
                        ? 'bg-white text-blue-800'
                        : 'bg-[#8C1922] text-white'
                        }`}
                    >
                      {flaggedOnlyCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Stabilized Tab Content Stage: giữ min-height đồng bộ tránh giật scroll khi chuyển tab */}
      <div className="space-y-6 min-h-[780px] [overflow-anchor:none]">
        {/* VIEW 1: HEATMAP & MICRO-GROUPS (hoặc Trang chi tiết học sinh) */}
        {activeView === 'heatmap' && studentDetailState ? (
          <TeacherStudentDetailPage
            key={`${studentDetailState.student?.studentId}-${studentDetailState.initialFilter}`}
            student={studentDetailState.student}
            className={currentClassName}
            classDomainCode={domainFilter}
            columns={columns}
            initialStatusFilter={studentDetailState.initialFilter}
            onBack={closeStudentDetail}
            onOpenMicroGroups={handleOpenMicroGroups}
          />
        ) : activeView === 'heatmap' && (
          <>
            {/* Compact Pedagogical Alerts Strip */}
            {(heatmap?.pedagogicalAlerts || []).length > 0 && (
              <div className="px-4 py-3 rounded-2xl bg-[#FCE3E1]/65 border-2 border-[#EEACA8] shadow-[0_10px_24px_-8px_rgba(140,25,34,0.16)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <AlertTriangle className="w-4 h-4 text-[#8C1922] shrink-0" />
                  <span className="font-bold text-slate-900">
                    Phát hiện {heatmap.pedagogicalAlerts.length} chuyên đề cần bồi dưỡng
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-[#EEACA8] text-[#8C1922] text-[11px] font-bold">
                    {heatmap.pedagogicalAlerts.filter((a) => a.alertLevel === 'CRITICAL_RED').length} khẩn cấp (&lt; 50%)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAlertsModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#8C1922] hover:bg-[#701219] text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ml-auto shadow-xs"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Xem danh sách ({heatmap.pedagogicalAlerts.length})</span>
                </button>
              </div>
            )}

            {/* Main Progress Section */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-5 sm:p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.15),0_6px_16px_-4px_rgba(15,23,42,0.08)] space-y-4">
                {/* Row 1: Class Selector Title + Quiet Count + Unified Segmented View Switcher */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b-2 border-slate-200/80">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    {loadingClasses ? (
                      <div className="text-sm text-slate-500 font-medium animate-pulse py-1">
                        Đang tải danh sách lớp...
                      </div>
                    ) : classesList.length === 0 ? (
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                        {heatmap?.className || 'Chưa được phân công lớp học'}
                      </h2>
                    ) : (
                      <DownwardSelect
                        ariaLabel="Chọn lớp học phụ trách"
                        title={`Bấm để đổi lớp học (${classesList.length} lớp phụ trách)`}
                        value={selectedClassId}
                        onChange={(val) => {
                          setSelectedClassId(val);
                          setStudentPage(1);
                          setProctoringPage(1);
                        }}
                        options={classesList.map((cls) => {
                          const cid = cls.classId || cls.id;
                          return {
                            value: cid,
                            label: `${cls.name}${cls.code ? ` (${cls.code})` : ''}`
                          };
                        })}
                        prefixBadge={
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 mr-3 bg-blue-50/90 border-r-2 border-slate-200 text-[11px] font-extrabold text-blue-800 shrink-0 select-none rounded-l-[10px]">
                            <Users className="w-3.5 h-3.5 text-blue-700" />
                            <span>{classesList.length > 1 ? `Chọn lớp (${classesList.length})` : 'Lớp'}</span>
                          </span>
                        }
                        buttonClassName="rounded-xl border-2 border-slate-300/95 hover:border-blue-500 bg-white shadow-[0_8px_18px_-6px_rgba(15,23,42,0.12)] text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight pr-0.5 max-w-[340px] sm:max-w-[440px]"
                        menuMinWidth="min-w-[280px] sm:min-w-[320px]"
                      />
                    )}

                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-300/80 text-slate-800 text-xs font-bold font-mono tabular-nums">
                      {filteredRows.length} học sinh
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Unified Segmented View Format Dock (Ma trận | Thẻ học sinh | Heatmap mới) */}
                    <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border-2 border-slate-300/90 shadow-[0_6px_14px_-5px_rgba(15,23,42,0.10)]">
                      <button
                        type="button"
                        onClick={() => setViewFormat('table')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold text-xs transition-all cursor-pointer ${viewFormat === 'table'
                          ? 'bg-blue-700 text-white shadow-sm'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-white/70'
                          }`}
                        title="Xem dạng bảng ma trận"
                      >
                        <Table className={`w-3.5 h-3.5 ${viewFormat === 'table' ? 'text-blue-100' : 'text-slate-500'}`} />
                        <span>Ma trận</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setViewFormat('cards')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold text-xs transition-all cursor-pointer ${viewFormat === 'cards'
                          ? 'bg-blue-700 text-white shadow-sm'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-white/70'
                          }`}
                        title="Xem dạng thẻ học sinh trực quan"
                      >
                        <LayoutGrid className={`w-3.5 h-3.5 ${viewFormat === 'cards' ? 'text-blue-100' : 'text-slate-500'}`} />
                        <span>Thẻ học sinh</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setViewFormat((prev) => (prev === 'heatmap_v2' ? 'table' : 'heatmap_v2'))}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold text-xs transition-all cursor-pointer ${viewFormat === 'heatmap_v2'
                          ? 'bg-blue-700 text-white shadow-sm'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-white/70'
                          }`}
                        title="Mở bản Heatmap trực quan mới (Preview) để đánh giá trước khi áp dụng chính thức"
                      >
                        <BarChart3 className={`w-3.5 h-3.5 ${viewFormat === 'heatmap_v2' ? 'text-blue-100' : 'text-slate-500'}`} />
                        <span>Heatmap mới</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Row 2: 3 Horizontal Filter Controls (căn ngang đều nhau 1 hàng) */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Search Student */}
                    <div className="relative w-full">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setStudentPage(1);
                        }}
                        placeholder="Tìm học sinh..."
                        className="w-full h-9.5 pl-8.5 pr-7 rounded-xl bg-white border-2 border-slate-300/90 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/15 focus:border-blue-600 transition-colors"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setStudentPage(1);
                          }}
                          aria-label="Xóa tìm kiếm"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Mastery Filter */}
                    <DownwardSelect
                      ariaLabel="Lọc mức độ hiểu bài"
                      align="left"
                      value={minMasteryFilter}
                      onChange={(val) => {
                        setMinMasteryFilter(val);
                        setStudentPage(1);
                      }}
                      options={[
                        { value: '', label: 'Mức độ: Tất cả' },
                        { value: '0.55', label: 'Chưa hiểu (≤ 55%)' },
                        { value: '0.70', label: 'Cần ôn thêm (≤ 70%)' }
                      ]}
                      wrapperClassName="block w-full"
                      buttonClassName="w-full justify-between h-9.5 px-3 rounded-xl bg-white hover:bg-blue-50/60 border-2 border-slate-300/90 hover:border-blue-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] text-xs font-bold text-slate-800"
                      menuMinWidth="min-w-full"
                    />

                    {/* Risk Filter */}
                    <DownwardSelect
                      ariaLabel="Lọc theo tình trạng học sinh"
                      align="right"
                      value={riskFilter}
                      onChange={(val) => {
                        setRiskFilter(val);
                        setStudentPage(1);
                      }}
                      options={[
                        { value: 'ALL', label: 'Trạng thái: Tất cả' },
                        { value: 'HIGH_RISK', label: 'Cần kèm cặp' },
                        { value: 'MEDIUM_RISK', label: 'Cần theo dõi' },
                        { value: 'SAFE', label: 'Tiến độ tốt' }
                      ]}
                      wrapperClassName="block w-full"
                      buttonClassName="w-full justify-between h-9.5 px-3 rounded-xl bg-white hover:bg-blue-50/60 border-2 border-slate-300/90 hover:border-blue-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] text-xs font-bold text-slate-800"
                      menuMinWidth="min-w-full"
                    />
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setMinMasteryFilter('');
                        setRiskFilter('ALL');
                        setStudentPage(1);
                      }}
                      className="h-9.5 px-3.5 rounded-xl border-2 border-slate-300/90 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                      Đặt lại
                    </button>
                  )}
                </div>
              </div>

              {/* DỮ LIỆU CHÍNH: BẢNG MA TRẬN HOẶC THẺ HỌC SINH */}
              {loadingHeatmap ? (
                <div className="bg-white rounded-2xl border-2 border-slate-300/90 shadow-[0_16px_34px_-10px_rgba(15,23,42,0.14)] py-16 text-center space-y-3 animate-pulse">
                  <RefreshCw className="w-6 h-6 text-blue-700 animate-spin mx-auto" />
                  <div className="text-xs font-semibold text-slate-600">Đang tải bảng theo dõi lớp học...</div>
                </div>
              ) : !selectedClassId ? (
                <div className="py-12 text-center bg-white rounded-2xl border-2 border-dashed border-slate-300 shadow-[0_12px_26px_-8px_rgba(15,23,42,0.10)] space-y-1.5">
                  <div className="text-sm font-bold text-slate-800">
                    Chưa có thông tin phân công lớp giảng dạy cho tài khoản của bạn.
                  </div>
                  <p className="text-xs text-slate-600">
                    Vui lòng liên hệ Quản trị viên cơ sở để được phân công lớp học phụ trách.
                  </p>
                </div>
              ) : columns.length === 0 ? (
                <div className="py-12 text-center bg-white rounded-2xl border-2 border-slate-300/90 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.12)] space-y-2">
                  <div className="text-sm font-bold text-slate-800">
                    {heatmap?.totalStudents === 0
                      ? 'Lớp học hiện chưa có dữ liệu học sinh hoặc bài làm nào.'
                      : 'Không có chuyên đề nào khớp với bộ lọc hiện tại.'}
                  </div>
                  {heatmap?.totalStudents === 0 ? (
                    <p className="text-xs text-slate-600">
                      Khi học sinh làm bài khảo sát hoặc luyện tập, kết quả học tập sẽ tự động hiển thị tại đây.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDomainFilter('ALL');
                        setMinMasteryFilter('');
                      }}
                      className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer transition-colors shadow-sm"
                    >
                      Hiển thị tất cả
                    </button>
                  )}
                </div>
              ) : viewFormat === 'heatmap_v2' ? (
                /* BẢN XEM TRƯỚC: HEATMAP TRỰC QUAN MỚI */
                <TeacherHeatmapProView
                  heatmap={heatmap}
                  columns={columns}
                  rows={filteredRows}
                  totalClassStudents={totalClassStudents}
                  onOpenStudentDetail={openStudentDetail}
                  onOpenMicroGroups={handleOpenMicroGroups}
                />
              ) : viewFormat === 'cards' ? (
                /* ĐỊNH DẠNG 1: THẺ HỌC SINH TRỰC QUAN (EDITORIAL 2PX BORDER + SHADOW) */
                <div className="space-y-4">
                  {paginatedStudentCards.length === 0 ? (
                    <div className="min-h-[320px] flex items-center justify-center rounded-2xl bg-white border-2 border-slate-300/90 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.12)] text-xs font-bold text-slate-600">
                      Không tìm thấy học sinh phù hợp với bộ lọc hiện tại.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 min-h-[536px] content-start">
                      {paginatedStudentCards.map((st) => {
                        const riskInfo = RISK_BADGE_MAP[st.riskStatus] || RISK_BADGE_MAP.SAFE;
                        const isCriticalRisk = st.riskStatus === 'HIGH_RISK';
                        const profLabel = formatStudentProficiency(st.thetaScore);

                        return (
                          <div
                            key={st.studentId}
                            className={`overflow-hidden bg-white rounded-2xl border-2 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.13),0_4px_10px_-3px_rgba(15,23,42,0.06)] hover:shadow-[0_18px_36px_-10px_rgba(29,78,216,0.18),0_6px_14px_-4px_rgba(15,23,42,0.08)] transition-all duration-200 flex flex-col justify-between group ${isCriticalRisk
                              ? 'border-[#EEACA8] hover:border-[#C83E3B]'
                              : 'border-slate-300/90 hover:border-blue-400'
                              }`}
                          >
                            {/* Editorial Top Band */}
                            <div className="bg-blue-50/70 border-b-2 border-slate-200/80 px-4 py-3 flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-blue-700 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                                  {String(st.studentName || 'H').charAt(0)}
                                </div>
                                <div className="min-w-0">
                                  <h3
                                    onClick={() => openStudentDetail(st, 'all')}
                                    className="font-extrabold text-slate-900 text-sm truncate hover:text-blue-700 transition-colors cursor-pointer"
                                  >
                                    {st.studentName}
                                  </h3>
                                  <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                                    <span>Đánh giá:</span>
                                    <span className="font-extrabold text-blue-800">{profLabel}</span>
                                  </div>
                                </div>
                              </div>

                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${riskInfo.cls}`}>
                                {riskInfo.label}
                              </span>
                            </div>

                            <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                              <div className="space-y-3.5">
                                {/* Overall Mastery Progress Bar */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-slate-700">Độ hiểu bài toàn diện</span>
                                    <strong
                                      className={`font-black font-mono text-xs tabular-nums ${st.avgPlt < 50
                                        ? 'text-[#8C1922]'
                                        : st.avgPlt < 75
                                          ? 'text-[#73420A]'
                                          : 'text-[#0E5138]'
                                        }`}
                                    >
                                      {st.avgPlt}%
                                    </strong>
                                  </div>
                                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all duration-500 ${st.avgPlt < 50
                                        ? 'bg-[#C83E3B]'
                                        : st.avgPlt < 75
                                          ? 'bg-[#D49A2A]'
                                          : 'bg-[#137A55]'
                                        }`}
                                      style={{ width: `${Math.max(5, st.avgPlt)}%` }}
                                    />
                                  </div>
                                </div>

                                {/* Weak Spots / Gaps */}
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                                    <span className="flex items-center gap-1.5">
                                      <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
                                      <span>Chuyên đề cần hỗ trợ ({st.weakSkillsTotal})</span>
                                    </span>
                                    {st.weakSkillsTotal > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => openStudentDetail(st, 'weak')}
                                        className="text-blue-700 hover:text-blue-900 font-extrabold cursor-pointer"
                                      >
                                        Xem tất cả →
                                      </button>
                                    )}
                                  </div>

                                  {st.weakSkills.length === 0 ? (
                                    <p className="text-xs text-[#0E5138] font-semibold bg-[#E2F3EC]/70 border border-[#B4DFCE] px-3 py-2 rounded-xl">
                                      ✓ Em đang nắm vững tốt các chuyên đề đã học.
                                    </p>
                                  ) : (
                                    <div className="flex flex-wrap gap-1.5">
                                      {st.weakSkills.map((sk) => (
                                        <span
                                          key={sk.skillId}
                                          title={sk.skillName}
                                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FCE3E1]/80 border border-[#EEACA8] text-[#8C1922] flex items-center gap-1.5 truncate max-w-[210px]"
                                        >
                                          <span className="truncate">{sk.skillName}</span>
                                          <span className="font-mono font-black bg-white/80 px-1 rounded text-[11px] tabular-nums">
                                            {sk.pct}%
                                          </span>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-2 pt-3 border-t-2 border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => openStudentDetail(st, 'all')}
                                  className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-blue-50 border-2 border-slate-300/90 hover:border-blue-500 text-slate-800 hover:text-blue-800 font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Chi tiết bài làm</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenMicroGroups(
                                      st.weakSkills[0]?.skillName || null,
                                      st.weakSkills[0]?.skillId || null,
                                      [st.studentId]
                                    )
                                  }
                                  className="py-2 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 border-2 border-blue-700 text-white font-extrabold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                                  title="Xếp nhóm bồi dưỡng riêng cho em này"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  <span>Kèm cặp</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {renderStudentPagination()}
                </div>
              ) : (
                /* ĐỊNH DẠNG 2: BẢNG MA TRẬN NHIỆT */
                <div className="space-y-3">
                  <div className="rounded-2xl border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.15),0_6px_16px_-4px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col justify-between min-h-[516px] bg-white">
                    <div className="overflow-x-auto flex-1">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b-2 border-slate-300/90 bg-blue-50/75 text-slate-800">
                            <th className="p-3.5 font-extrabold min-w-[210px] sticky left-0 bg-blue-50 z-10 border-r-2 border-slate-200/90 text-slate-900">
                              Học sinh
                            </th>
                            {visibleColumns.map((col) => {
                              const avgPct = Math.round(Number(col.classAveragePlt || 0) * 100);
                              const strugglingInCol = strugglingCountBySkill.get(col.skillId) || 0;
                              const colPill =
                                col.alertStatus === 'CRITICAL_RED'
                                  ? 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]'
                                  : col.alertStatus === 'WARNING_AMBER'
                                    ? 'bg-[#FBF3DA] text-[#73420A] border-[#EAD494]'
                                    : 'bg-white text-blue-900 border-blue-200';
                              return (
                                <th key={col.skillId} className="p-3 text-center min-w-[165px] align-top">
                                  <div className="space-y-1.5">
                                    <div className="font-extrabold text-slate-900 leading-snug line-clamp-2" title={col.skillName}>
                                      <MathText text={col.skillName} />
                                    </div>
                                    <div className="flex flex-wrap items-center justify-center gap-1">
                                      <span className={`px-2 py-0.5 rounded-md border font-mono tabular-nums text-[11px] font-black ${colPill}`}>
                                        TB: {avgPct}%
                                      </span>
                                      {strugglingInCol > 0 && (
                                        <span className="text-[11px] font-bold text-[#8C1922] whitespace-nowrap">
                                          · {strugglingInCol}/{totalClassStudents} cần hỗ trợ
                                        </span>
                                      )}
                                      {col.isBimodal && (
                                        <span
                                          className="px-1.5 py-0.5 rounded-md bg-white text-blue-800 border border-blue-300 text-[11px] font-extrabold flex items-center gap-0.5"
                                          title="Nhiều em trong lớp chưa nắm vững chuyên đề này, nên phân nhóm ôn tập"
                                        >
                                          <AlertTriangle className="w-3 h-3" />
                                          Cần củng cố
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </th>
                              );
                            })}
                            <th className="p-3.5 font-extrabold text-center min-w-[140px] whitespace-nowrap text-slate-900">Đánh giá</th>
                            <th className="p-3.5 font-extrabold text-center min-w-[136px] whitespace-nowrap text-slate-900">Thao tác</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-200/90">
                          {filteredRows.length === 0 ? (
                            <tr>
                              <td
                                colSpan={visibleColumns.length + 3}
                                className="py-10 text-center text-xs font-semibold text-slate-600"
                              >
                                Không tìm thấy học sinh phù hợp với bộ lọc hiện tại.
                              </td>
                            </tr>
                          ) : (
                            paginatedRows.map((row) => {
                              const cellMap = new Map((row.skillCells || []).map((c) => [c.skillId, c]));
                              const riskInfo = RISK_BADGE_MAP[row.riskStatus] || RISK_BADGE_MAP.SAFE;
                              const studentWeakCount = (row.skillCells || []).filter(
                                (c) => c && c.plt !== undefined && c.plt !== null && Number(c.plt) < 0.5
                              ).length;

                              return (
                                <tr key={row.studentId} className="hover:bg-blue-50/40 transition-colors">
                                  <td
                                    className="p-3.5 font-bold text-slate-900 sticky left-0 bg-white z-10 border-r-2 border-slate-200/80 cursor-pointer"
                                    onClick={() => openStudentDetail(row, 'all')}
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-xl bg-blue-700 text-white font-extrabold flex items-center justify-center text-xs shrink-0 shadow-2xs">
                                        {String(row.studentName || 'H').charAt(0)}
                                      </div>
                                      <div>
                                        <div className="font-extrabold text-slate-900 hover:text-blue-700 transition-colors">
                                          {row.studentName}
                                        </div>
                                        <div className="text-[11px] font-semibold text-slate-600">
                                          Đánh giá: <span className="font-extrabold text-blue-800">{formatStudentProficiency(row.thetaScore)}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {visibleColumns.map((col) => {
                                    const cell = cellMap.get(col.skillId);
                                    const hasData =
                                      cell !== undefined &&
                                      cell !== null &&
                                      cell.plt !== undefined &&
                                      cell.plt !== null;
                                    const plt = hasData ? Number(cell.plt) : null;
                                    const pct = plt !== null ? Math.round(plt * 100) : null;
                                    const cellStyle = !hasData
                                      ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                      : plt < 0.5
                                        ? 'bg-[#FCE3E1] text-[#8C1922] border border-[#EEACA8]'
                                        : plt < 0.75
                                          ? 'bg-[#FBF3DA] text-[#73420A] border border-[#EAD494]'
                                          : 'bg-[#E2F3EC] text-[#0E5138] border border-[#B4DFCE]';

                                    return (
                                      <td key={col.skillId} className="p-3 text-center">
                                        <span
                                          title={
                                            !hasData
                                              ? `${col.skillName} • Chưa có dữ liệu làm bài ở chuyên đề này`
                                              : cell?.lastUpdated
                                                ? `Cập nhật: ${new Date(cell.lastUpdated).toLocaleString('vi-VN')} • Mức độ hiểu: ${pct}%`
                                                : col.skillName
                                          }
                                          className={`inline-flex items-center justify-center min-w-[58px] px-2.5 py-1.5 rounded-xl font-mono font-black text-xs tabular-nums transition-transform hover:scale-105 cursor-default ${cellStyle}`}
                                        >
                                          {hasData ? `${pct}%` : '—'}
                                        </span>
                                      </td>
                                    );
                                  })}

                                  <td className="p-3 text-center">
                                    {studentWeakCount > 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => openStudentDetail(row, 'weak')}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FCE3E1] hover:bg-[#F1B4B0]/60 text-[#8C1922] border border-[#EEACA8] text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                                        title={`Xem ${studentWeakCount} chuyên đề dưới 50% của ${row.studentName}`}
                                      >
                                        <span>{studentWeakCount} chuyên đề cần cải thiện</span>
                                        <span>→</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => openStudentDetail(row, 'all')}
                                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer hover:opacity-90 transition-opacity ${riskInfo.cls}`}
                                        title="Chưa ghi nhận chuyên đề yếu • Bấm xem hồ sơ chi tiết"
                                      >
                                        Tiến độ tốt
                                      </button>
                                    )}
                                  </td>

                                  <td className="p-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() => openStudentDetail(row, 'all')}
                                      className="px-3 py-1.5 bg-white hover:bg-blue-50 border-2 border-slate-300/90 hover:border-blue-500 text-slate-800 hover:text-blue-800 font-extrabold rounded-xl text-[11px] shadow-2xs transition-all inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                                    >
                                      <Eye className="w-3.5 h-3.5 shrink-0" />
                                      <span>Xem chi tiết</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Subtle Legend & Interaction Hint Footer */}
                    <div className="px-4 py-3 bg-slate-50/85 border-t-2 border-slate-200/90 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-medium">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C83E3B]" />
                          <span>&lt; 50% Chưa nắm vững</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#D49A2A]" />
                          <span>50–74% Đang tiến bộ</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#137A55]" />
                          <span>≥ 75% Đã nắm chắc</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <span>— Chưa có dữ liệu</span>
                        </span>
                      </div>

                      <span className="text-slate-600">
                        Bấm vào học sinh để xem chi tiết &amp; gửi nhận xét
                      </span>
                    </div>
                  </div>
                  {renderStudentPagination()}
                </div>
              )}
            </div>
          </>
        )}

        {/* VIEW 2: EARLY WARNINGS & 3-WAY COUNSELING */}
        {activeView === 'warnings' && (
          <EarlyWarningsMentorPanel
            currentUser={currentUser}
            defaultClassId={selectedClassId || 'ALL'}
            classesList={classesList}
            roleLabel="Giáo Viên Phụ Trách Lớp"
          />
        )}

        {/* VIEW 3: PROCTORING & ACADEMIC INTEGRITY QUEUE */}
        {activeView === 'proctoring' && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border-2 border-slate-300/90 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.15),0_6px_16px_-4px_rgba(15,23,42,0.08)] space-y-4">
            {/* Header Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b-2 border-slate-200/90">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border-2 border-blue-200 text-blue-700 flex items-center justify-center shrink-0 shadow-2xs">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                    Giám Sát Thi Thử &amp; Ảnh Webcam Học Sinh Phụ Trách
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Xem và trích xuất ảnh chụp webcam giám sát của học sinh thuộc lớp bạn phụ trách (bao gồm cả bài có cảnh báo rời màn hình lẫn bài thi bình thường).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="relative flex-1 sm:flex-initial sm:w-52">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={proctoringSearch}
                    onChange={(e) => {
                      setProctoringSearch(e.target.value);
                      setProctoringPage(1);
                    }}
                    placeholder="Tìm học sinh, đề thi..."
                    className="w-full h-[38px] pl-8 pr-7 rounded-xl bg-white border-2 border-slate-300/90 shadow-[0_6px_14px_-4px_rgba(15,23,42,0.08)] text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/15 focus:border-blue-600 transition-colors"
                  />
                  {proctoringSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setProctoringSearch('');
                        setProctoringPage(1);
                      }}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="inline-flex rounded-xl bg-slate-100 p-1 border-2 border-slate-300/90 shadow-[0_6px_14px_-4px_rgba(15,23,42,0.10)]">
                  <button
                    type="button"
                    onClick={() => {
                      setProctoringFilter('all');
                      setProctoringPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer tabular-nums ${proctoringFilter === 'all'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-950'
                      }`}
                  >
                    Tất cả bài thi ({flaggedExams.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProctoringFilter('flagged');
                      setProctoringPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer tabular-nums ${proctoringFilter === 'flagged'
                      ? 'bg-[#8C1922] text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-950'
                      }`}
                  >
                    Bài có cảnh báo ({flaggedOnlyCount})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => loadFlaggedExams({ silent: hasLoadedFlagged })}
                  disabled={loadingFlagged || refreshingFlagged}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-blue-50 text-slate-800 hover:text-blue-800 font-extrabold text-xs rounded-xl border-2 border-slate-300/90 hover:border-blue-500 shadow-[0_6px_14px_-4px_rgba(15,23,42,0.08)] transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-blue-700 ${loadingFlagged || refreshingFlagged ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
              </div>
            </div>

            {/* Table Stage + Pagination */}
            <div className="space-y-3">
              {loadingFlagged && !hasLoadedFlagged ? (
                /* Full-height Skeleton Table (giữ nguyên chiều cao bảng, tránh giật màn hình khi tải) */
                <div className="rounded-2xl border-2 border-slate-300/90 shadow-[0_12px_28px_-5px_rgba(0,0,0,0.13),0_4px_12px_-2px_rgba(0,0,0,0.07)] bg-white overflow-hidden min-h-[486px] flex flex-col justify-between">
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b-2 border-slate-300 bg-slate-100/90 text-slate-700">
                          <th className="p-3.5 font-extrabold">Thí sinh</th>
                          <th className="p-3.5 font-extrabold">Đề thi</th>
                          <th className="p-3.5 font-extrabold text-center">Thời gian nộp</th>
                          <th className="p-3.5 font-extrabold text-center">Ảnh webcam</th>
                          <th className="p-3.5 font-extrabold text-center">Chuyển tab khi thi</th>
                          <th className="p-3.5 font-extrabold text-center">Trạng thái xét duyệt</th>
                          <th className="p-3.5 font-extrabold text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300 border-b border-slate-300/90">
                        {Array.from({ length: PROCTORING_PER_PAGE }).map((_, idx) => (
                          <tr key={idx} className="animate-pulse">
                            <td className="p-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
                                <div className="space-y-1.5 flex-1">
                                  <div className="h-3.5 w-28 rounded bg-slate-200" />
                                  <div className="h-2.5 w-20 rounded bg-slate-100" />
                                </div>
                              </div>
                            </td>
                            <td className="p-3.5"><div className="h-3.5 w-48 rounded bg-slate-200" /></td>
                            <td className="p-3.5"><div className="h-3.5 w-24 rounded bg-slate-200 mx-auto" /></td>
                            <td className="p-3.5"><div className="h-6 w-16 rounded-full bg-slate-200 mx-auto" /></td>
                            <td className="p-3.5"><div className="h-6 w-16 rounded-full bg-slate-200 mx-auto" /></td>
                            <td className="p-3.5"><div className="h-6 w-20 rounded-full bg-slate-200 mx-auto" /></td>
                            <td className="p-3.5"><div className="h-8 w-32 rounded-xl bg-slate-200 mx-auto" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-2.5 bg-slate-50/80 border-t-2 border-slate-200 text-[11px] text-slate-400 font-medium">
                    Đang tải danh sách bài thi thử của lớp...
                  </div>
                </div>
              ) : displayedProctoringExams.length === 0 ? (
                <div className="min-h-[486px] flex flex-col items-center justify-center p-8 text-center bg-emerald-50/50 rounded-2xl border-2 border-slate-300/90 shadow-[0_12px_28px_-5px_rgba(0,0,0,0.11),0_4px_12px_-2px_rgba(0,0,0,0.06)] space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {hasProctoringFilters
                      ? 'Không tìm thấy bài thi thử phù hợp với bộ lọc hiện tại'
                      : 'Chưa có học sinh nào trong lớp này làm bài thi thử'}
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    {proctoringFilter === 'flagged' && !proctoringSearch.trim()
                      ? 'Tất cả bài thi thử trong lớp đang ở trạng thái hợp lệ. Bạn có thể chuyển sang tab "Tất cả bài thi" để xem ảnh webcam từng học sinh.'
                      : hasProctoringFilters
                        ? 'Thử xóa từ khóa tìm kiếm hoặc chuyển về chế độ hiển thị tất cả bài thi.'
                        : 'Khi học sinh thuộc lớp bạn phụ trách bắt đầu thi thử 120 câu, ảnh webcam giám sát sẽ hiển thị tại đây.'}
                  </p>
                  {hasProctoringFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setProctoringFilter('all');
                        setProctoringSearch('');
                        setProctoringPage(1);
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                    >
                      Hiển thị tất cả bài thi
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-slate-300/90 shadow-[0_12px_28px_-5px_rgba(0,0,0,0.13),0_4px_12px_-2px_rgba(0,0,0,0.07)] bg-white overflow-hidden flex flex-col justify-between min-h-[486px]">
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b-2 border-slate-300/90 bg-blue-50/75 text-slate-800">
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 min-w-[185px]">
                            Thí sinh
                          </th>
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 min-w-[230px]">
                            Đề thi
                          </th>
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 text-center whitespace-nowrap">
                            Thời gian nộp
                          </th>
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 text-center whitespace-nowrap">
                            Ảnh webcam
                          </th>
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 text-center whitespace-nowrap">
                            Chuyển tab khi thi
                          </th>
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 text-center whitespace-nowrap">
                            Trạng thái xét duyệt
                          </th>
                          <th className="p-3.5 font-extrabold text-[11px] uppercase tracking-wider text-slate-700 text-center whitespace-nowrap">
                            Thao tác
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300 border-b border-slate-300/90">
                        {paginatedProctoringExams.map((exam) => {
                          const tabDepartures = exam.tabDepartureCount ?? 0;
                          const snapshotsCount = exam.snapshotsCount ?? 0;
                          const rowFlagged = isProctoringFlagged(exam);
                          const resolvedStudentName =
                            exam.studentName ||
                            studentNameMap.get(String(exam.studentId || '').toLowerCase()) ||
                            '';
                          const resolvedExamTitle =
                            exam.examTitle ||
                            examTitleMap.get(String(exam.examId || '').toLowerCase()) ||
                            'Đề thi thử ĐGNL';
                          const submittedTime =
                            exam.submittedAt ||
                            (exam.status !== 'IN_PROGRESS' ? exam.completedAt : null) ||
                            exam.startedAt;
                          const { timeStr, dateStr } = formatProctoringTimestamp(submittedTime);
                          const shortStudentCode = exam.studentId
                            ? `#${String(exam.studentId).slice(-6).toUpperCase()}`
                            : '';

                          const statusDotCls = rowFlagged
                            ? 'bg-rose-500'
                            : exam.status === 'IN_PROGRESS'
                              ? 'bg-amber-500'
                              : exam.status === 'DISQUALIFIED'
                                ? 'bg-slate-500'
                                : 'bg-emerald-500';

                          return (
                            <tr
                              key={exam.submissionId}
                              className={`transition-colors ${rowFlagged
                                ? 'bg-[#FCE3E1]/30 hover:bg-[#FCE3E1]/55'
                                : 'bg-white hover:bg-blue-50/40'
                                }`}
                            >
                              <td className="p-3.5 font-bold text-slate-900">
                                <div className="flex items-center gap-2.5">
                                  <div
                                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 border shadow-2xs ${rowFlagged
                                      ? 'bg-[#FCE3E1] border-[#EEACA8] text-[#8C1922]'
                                      : 'bg-blue-50 border-blue-200 text-blue-800'
                                      }`}
                                  >
                                    {String(resolvedStudentName || 'H').charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-extrabold text-slate-900 truncate">
                                      {resolvedStudentName ||
                                        (shortStudentCode ? `Học sinh ${shortStudentCode}` : 'Thí sinh')}
                                    </div>
                                    {shortStudentCode && (
                                      <div className="text-[10px] text-slate-500 font-mono">
                                        Mã HS: {shortStudentCode}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>

                              <td className="p-3.5 font-bold text-slate-800 leading-snug">
                                <div className="line-clamp-2" title={resolvedExamTitle}>
                                  {resolvedExamTitle}
                                </div>
                              </td>

                              <td className="p-3.5 text-center whitespace-nowrap tabular-nums">
                                <div className="inline-flex flex-col items-center">
                                  <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-slate-400" />
                                    <span>{timeStr}</span>
                                  </span>
                                  {dateStr && (
                                    <span className="text-[11px] font-medium text-slate-500">
                                      {dateStr}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="p-3.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black tabular-nums border ${snapshotsCount > 0
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-300/80'
                                    }`}
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>{snapshotsCount} ảnh</span>
                                </span>
                              </td>

                              <td className="p-3.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black tabular-nums border ${tabDepartures >= 3
                                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                                    : tabDepartures > 0
                                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-300/80'
                                    }`}
                                >
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span>{tabDepartures} lần</span>
                                </span>
                              </td>

                              <td className="p-3.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-black ${rowFlagged
                                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                                    : exam.status === 'DISQUALIFIED'
                                      ? 'bg-slate-200 border-slate-300 text-slate-700'
                                      : exam.status === 'IN_PROGRESS'
                                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                                        : 'bg-emerald-50 border-emerald-300/90 text-emerald-700'
                                    }`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${statusDotCls}`} />
                                  <span>
                                    {rowFlagged
                                      ? 'Chờ duyệt'
                                      : exam.status === 'IN_PROGRESS'
                                        ? 'Đang thi'
                                        : exam.status === 'DISQUALIFIED'
                                          ? 'Đã hủy bài'
                                          : 'Hợp lệ'}
                                  </span>
                                </span>
                              </td>

                              <td className="p-3.5 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedReviewMeta({
                                      studentName:
                                        resolvedStudentName ||
                                        (shortStudentCode ? `Học sinh ${shortStudentCode}` : ''),
                                      examTitle: resolvedExamTitle
                                    });
                                    setSelectedReviewId(exam.submissionId);
                                  }}
                                  className={`min-w-[144px] justify-center px-3.5 py-2 text-white font-extrabold rounded-xl text-xs transition-all shadow-sm inline-flex items-center gap-1.5 cursor-pointer ${rowFlagged
                                    ? 'bg-[#8C1922] hover:bg-[#701219]'
                                    : 'bg-blue-700 hover:bg-blue-800'
                                    }`}
                                >
                                  {rowFlagged ? (
                                    <ShieldAlert className="w-3.5 h-3.5" />
                                  ) : (
                                    <Camera className="w-3.5 h-3.5" />
                                  )}
                                  <span>{rowFlagged ? 'Xem ảnh & duyệt' : 'Xem & trích xuất'}</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Subtle Legend & Interaction Hint Footer */}
                  <div className="px-4 py-2.5 bg-slate-50/85 border-t-2 border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span>Cần duyệt (cảnh báo rời màn hình)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Hợp lệ</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-700" />
                        <span>Đã lưu ảnh webcam</span>
                      </span>
                    </div>

                    <span className="text-slate-400">
                      Trang {safeProctoringPage}/{totalProctoringPages} · {PROCTORING_PER_PAGE} bài mỗi trang
                    </span>
                  </div>
                </div>
              )}

              {/* Pagination Bar (đồng bộ phong cách phân trang của bảng Ma trận học sinh) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-slate-200/80 text-xs min-h-[44px]">
                <span className="text-slate-500 font-medium tabular-nums">
                  {displayedProctoringExams.length === 0 ? (
                    <>
                      Hiển thị <strong className="text-slate-800">0</strong> bài thi
                    </>
                  ) : (
                    <>
                      Hiển thị{' '}
                      <strong className="text-slate-800">
                        {proctoringStartIdx}–{proctoringEndIdx}
                      </strong>{' '}
                      / <strong className="text-slate-800">{displayedProctoringExams.length}</strong>{' '}
                      bài thi
                    </>
                  )}
                </span>

                {totalProctoringPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeProctoringPage <= 1}
                      onClick={() => setProctoringPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      aria-label="Trang trước"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {getPaginationTokens(safeProctoringPage, totalProctoringPages).map((token) =>
                      typeof token === 'string' ? (
                        <span key={token} className="px-1.5 text-slate-400">
                          …
                        </span>
                      ) : (
                        <button
                          key={token}
                          type="button"
                          onClick={() => setProctoringPage(token)}
                          className={`min-w-[32px] h-[32px] px-2 rounded-xl text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${safeProctoringPage === token
                            ? 'bg-blue-700 text-white shadow-xs border-2 border-blue-700'
                            : 'bg-white border-2 border-slate-300/90 text-slate-700 hover:bg-blue-50 hover:border-blue-400'
                            }`}
                        >
                          {token}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safeProctoringPage >= totalProctoringPages}
                      onClick={() =>
                        setProctoringPage((p) => Math.min(totalProctoringPages, p + 1))
                      }
                      className="p-1.5 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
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
      </div>

      {/* Offline Micro-Groups Station Modal */}
      <ClassMicroGroupsModal
        isOpen={isMicroGroupsOpen}
        onClose={() => setIsMicroGroupsOpen(false)}
        classData={microGroupClassContext}
      />

      {/* Flagged Mock Exam Proctoring Review Modal (TCH_19 - TCH_27) */}
      <TeacherProctoringReviewModal
        isOpen={Boolean(selectedReviewId)}
        onClose={() => {
          setSelectedReviewId(null);
          setSelectedReviewMeta({ studentName: '', examTitle: '' });
        }}
        submissionId={selectedReviewId}
        fallbackStudentName={selectedReviewMeta.studentName}
        fallbackExamTitle={selectedReviewMeta.examTitle}
        onReviewSubmitted={() => {
          loadFlaggedExams({ silent: true });
        }}
      />

      {/* Pedagogical Alerts Modal Popup (Danh sách chuyên đề cần bồi dưỡng) */}
      {
        isAlertsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade">
            <div className="bg-white rounded-2xl max-w-3xl w-full border-2 border-slate-300 shadow-[0_24px_56px_-12px_rgba(15,23,42,0.28)] flex flex-col max-h-[85vh] overflow-hidden animate-scale-up">
              {/* Modal Header */}
              <div className="p-5 lg:p-6 border-b-2 border-slate-200 flex items-center justify-between bg-blue-50/75">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                      <span>Chuyên Đề Cần Bồi Dưỡng Gấp</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-black border border-rose-200">
                        {heatmap?.pedagogicalAlerts?.length || 0} chuyên đề
                      </span>
                    </h3>
                    {/* Ngữ Cảnh Lớp Học Rõ Ràng */}
                    {(() => {
                      const currentClass = classesList.find((c) => (c.classId || c.id) === selectedClassId);
                      return (
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 font-medium">
                          <span>Lớp: <strong className="text-slate-900">{currentClass?.name || heatmap?.className || 'Lớp phụ trách'}</strong></span>
                          <span className="text-slate-300">•</span>
                          <span>Mã: <strong className="text-blue-700 font-bold">{currentClass?.code || selectedClassId?.slice(0, 8)}</strong></span>
                          <span className="text-slate-300">•</span>
                          <span>Sĩ số: <strong className="text-slate-900">{heatmap?.totalStudents || (heatmap?.rows || []).length || 0} học sinh</strong></span>
                        </div>
                      );
                    })()}
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      Danh sách các chuyên đề có tỷ lệ học sinh chưa đạt ≥ 40%. Thầy/cô có thể bấm xem cụ thể học sinh nào chưa đạt và tạo ngay nhóm vi mô 3–5 em kèm riêng.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAlertsModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body: Scrollable list */}
              <div className="p-5 lg:p-6 overflow-y-auto space-y-3.5 divide-y divide-slate-100">
                {(heatmap?.pedagogicalAlerts || []).map((alert) => {
                  const isCritical = alert.alertLevel === 'CRITICAL_RED';
                  const isExpanded = expandedAlertSkillId === alert.skillId;
                  const strugglingStudents = (heatmap?.rows || []).filter((r) => {
                    const cell = (r.skillCells || []).find((c) => c.skillId === alert.skillId);
                    return cell ? Number(cell.plt || 0) < 0.5 : false;
                  });

                  return (
                    <div
                      key={alert.skillId}
                      className="pt-3.5 first:pt-0 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                        <div className="space-y-1 text-xs flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-black uppercase ${isCritical
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                                }`}
                            >
                              {isCritical ? 'Cần bồi dưỡng gấp' : 'Cần lưu ý ôn tập'}
                            </span>
                            <strong className="text-sm font-extrabold text-slate-900">
                              <MathText text={alert.skillName} />
                            </strong>
                          </div>
                          <div className="text-[11px] font-bold text-slate-600 flex items-center gap-2">
                            <span>
                              Hiểu bài: <strong className="text-slate-900">{(Number(alert.averagePlt || 0) * 100).toFixed(0)}%</strong>
                            </span>
                            <span className="text-slate-300">•</span>
                            <span>
                              Chưa đạt:{' '}
                              <strong className="text-rose-600">
                                {strugglingStudents.length > 0
                                  ? `${((strugglingStudents.length / (heatmap?.totalStudents || (heatmap?.rows || []).length || 1)) * 100).toFixed(0)}% (${strugglingStudents.length} học sinh)`
                                  : `${(Number(alert.strugglingRate || 0) * 100).toFixed(0)}% (${alert.strugglingCount || 0} học sinh)`}
                              </strong>
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">{alert.suggestedAction}</p>

                          {/* Nút Xem Danh Sách Học Sinh Cụ Thể */}
                          <button
                            type="button"
                            onClick={() => setExpandedAlertSkillId(isExpanded ? null : alert.skillId)}
                            className="mt-1 text-[11px] font-extrabold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Users className="w-3.5 h-3.5 text-blue-600" />
                            <span>
                              {isExpanded
                                ? 'Thu gọn danh sách học sinh ▲'
                                : `Xem ${strugglingStudents.length} học sinh chưa đạt chuyên đề này ▼`}
                            </span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenMicroGroups(alert.skillName, alert.skillId, strugglingStudents.map(s => s.studentId))}
                          className={`px-3.5 py-2 rounded-xl font-extrabold text-xs shrink-0 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer self-start sm:self-center ${isCritical
                            ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
                            : 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
                            }`}
                          title="Tạo nhóm học tập vi mô 3 - 5 bạn trọng tâm chuyên đề này"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Tạo Nhóm Bồi Dưỡng</span>
                        </button>
                      </div>

                      {/* Danh Sách Học Sinh Drill-down */}
                      {isExpanded && (
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 animate-fade-in">
                          <div className="flex items-center justify-between text-[11px] font-black text-slate-500 uppercase tracking-wider">
                            <span>Học sinh chưa đạt ({strugglingStudents.length} em):</span>
                            <span className="text-slate-400 font-normal">Độ hiểu bài &lt; 50%</span>
                          </div>

                          {strugglingStudents.length === 0 ? (
                            <div className="text-xs text-slate-400 italic py-1">Không có học sinh nào dưới 50% ở thời điểm này.</div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {strugglingStudents.map((st) => {
                                const cell = (st.skillCells || []).find((c) => c.skillId === alert.skillId);
                                const pltPct = cell ? Math.round(Number(cell.plt || 0) * 100) : 0;
                                return (
                                  <div
                                    key={st.studentId}
                                    className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <div className="w-6 h-6 rounded-full bg-blue-700 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                                        {(st.studentName || 'H').charAt(0)}
                                      </div>
                                      <span className="font-bold text-slate-800 truncate" title={st.studentName}>
                                        {st.studentName}
                                      </span>
                                    </div>
                                    <span className="text-[11px] font-black text-rose-600 shrink-0 ml-2">
                                      Hiểu: {pltPct}%
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Modal Footer */}
              <div className="p-4 px-6 border-t border-slate-100 bg-slate-50/80 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsAlertsModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs transition-colors cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}
