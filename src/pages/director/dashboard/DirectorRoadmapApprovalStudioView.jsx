import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService.js';
import { contentService } from '../../../services/contentService.js';
import MathText from '../../../components/common/MathText.jsx';

const STATUS_META = {
  DRAFT_PENDING_TEACHER: {
    label: 'Bản nháp · Chờ GV rà soát',
    shortLabel: 'Chờ GV rà soát',
    cls: 'bg-[#FBF3DA] text-[#73420A] border-[#EAD494]',
    dot: 'bg-[#D49A2A]',
  },
  PENDING_MANAGER_APPROVAL: {
    label: 'Chờ Quản lý cơ sở duyệt',
    shortLabel: 'Chờ QL duyệt',
    cls: 'bg-blue-50 text-blue-800 border-blue-200',
    dot: 'bg-[#1D4ED8]',
  },
  PENDING_DIRECTOR_APPROVAL: {
    label: 'Ngoại lệ · Chờ Giám đốc duyệt',
    shortLabel: 'Chờ GĐ duyệt',
    cls: 'bg-blue-50/80 text-blue-800 border-blue-200',
    dot: 'bg-blue-500',
  },
  ACTIVE: {
    label: 'Đã kích hoạt',
    shortLabel: 'Đã kích hoạt',
    cls: 'bg-[#E2F3EC] text-[#0E5138] border-[#B4DFCE]',
    dot: 'bg-[#137A55]',
  },
};

const QUEUE_PAGE_SIZE = 5;
const NODES_PAGE_SIZE = 5;
const ROADMAP_CACHE_TTL_MS = 60_000;

const getRoadmapCacheKey = (mode, campusId) =>
  `veval_roadmap_queue_v1_${mode}_${campusId || 'all'}`;

const readRoadmapCache = (key) => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeRoadmapCache = (key, updater) => {
  if (typeof window === 'undefined') return null;
  try {
    const prev = readRoadmapCache(key) || {};
    const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    window.sessionStorage.setItem(key, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
};

const isRoadmapCacheFresh = (fetchedAt) =>
  typeof fetchedAt === 'number' && Date.now() - fetchedAt < ROADMAP_CACHE_TTL_MS;

const formatDateParts = (val) => {
  if (!val) return { date: '—', time: '' };
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isApproverFeedbackNote(note = '') {
  const text = String(note || '').trim();
  return /^\[(Manager|Quản lý|Director|Giám đốc)/i.test(text);
}

function getPaginationTokens(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const tokens = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) tokens.push(`ellipsis-${i}`);
    tokens.push(sorted[i]);
  }
  return tokens;
}

function findScrollContainer(element) {
  let current = element?.parentElement || null;
  while (current && current !== document.body) {
    const { overflowY } = window.getComputedStyle(current);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

function PaginationBar({ currentPage, totalPages, startIdx, endIdx, totalItems, unitLabel, onChange, ariaLabel }) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label={ariaLabel}
      className="px-5 py-3 border-t-2 border-slate-200 bg-slate-50/85 flex flex-wrap items-center justify-between gap-3"
    >
      <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
        Hiển thị <strong className="font-extrabold text-slate-950">{startIdx + 1}–{endIdx}</strong> / {totalItems} {unitLabel}
      </span>

      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onChange(currentPage - 1)}
          aria-label="Trang trước"
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl border-2 border-slate-300/90 bg-white text-slate-700 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {getPaginationTokens(currentPage, totalPages).map((token) =>
          typeof token === 'string' ? (
            <span key={token} className="w-7 text-center text-xs font-bold text-slate-500 select-none">
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              aria-current={token === currentPage ? 'page' : undefined}
              onClick={() => onChange(token)}
              className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums transition-all cursor-pointer ${
                token === currentPage
                  ? 'border-blue-700 bg-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                  : 'border-slate-300/90 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-700'
              }`}
            >
              {token}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onChange(currentPage + 1)}
          aria-label="Trang sau"
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl border-2 border-slate-300/90 bg-white text-slate-700 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

export default function DirectorRoadmapApprovalStudioView({ mode = 'teacher', campusId = null }) {
  const rootRef = useRef(null);
  const savedQueueScrollRef = useRef(0);
  const shouldRestoreScrollRef = useRef(false);

  const isDirector = mode === 'director';
  const isManager = mode === 'manager';
  const isApprover = isDirector || isManager;
  const primaryPendingKey = isDirector
    ? 'PENDING_DIRECTOR_APPROVAL'
    : isManager
      ? 'PENDING_MANAGER_APPROVAL'
      : 'DRAFT_PENDING_TEACHER';

  const cacheKey = getRoadmapCacheKey(mode, isManager ? campusId : null);
  const [initialCache] = useState(() => readRoadmapCache(cacheKey));
  const initQueueFresh =
    isRoadmapCacheFresh(initialCache?.fetchedAt) && Array.isArray(initialCache?.queue);

  const [statusTab, setStatusTab] = useState(() => initialCache?.statusTab || 'ALL');
  const [queue, setQueue] = useState(() => (initQueueFresh ? initialCache.queue : []));
  const [queueLoading, setQueueLoading] = useState(() => !initQueueFresh);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() =>
    initQueueFresh ? initialCache.fetchedAt : null
  );
  const [queueError, setQueueError] = useState('');
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePage, setQueuePage] = useState(1);

  const preserveScrollOnPage = useCallback((setter, nextPage) => {
    const scroller = findScrollContainer(rootRef.current);
    const prevTop = scroller ? scroller.scrollTop : null;
    const prevWinY = window.scrollY;
    setter(nextPage);
    requestAnimationFrame(() => {
      if (scroller && prevTop !== null) {
        const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        scroller.scrollTop = Math.min(prevTop, maxTop);
      }
      if (Math.abs(window.scrollY - prevWinY) > 1) {
        window.scrollTo({ top: prevWinY, behavior: 'instant' });
      }
    });
  }, []);

  // Two-screen state: null = Screen 1 (Queue List) | roadmapId = Screen 2 (Full-Width Editor/Reviewer)
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Editable state for Teacher review
  const [editTargetScore, setEditTargetScore] = useState(900);
  const [editNote, setEditNote] = useState('');
  const [editNodes, setEditNodes] = useState([]);
  const [nodeSearch, setNodeSearch] = useState('');
  const [nodeFilter, setNodeFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'PRUNED'
  const [nodesPage, setNodesPage] = useState(1);

  // Skill catalog for Teacher to add extra milestones
  const [curriculumSkills, setCurriculumSkills] = useState([]);
  const [skillPickerOpen, setSkillPickerOpen] = useState(false);
  const [skillSearch, setSkillSearch] = useState('');
  const [pendingAddSkillIds, setPendingAddSkillIds] = useState([]);

  // Approver decision note
  const [directorNote, setDirectorNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionBanner, setActionBanner] = useState(null);

  const loadQueue = useCallback(
    async ({ force = false, silent = false } = {}) => {
      const cached = readRoadmapCache(cacheKey);
      if (!force && isRoadmapCacheFresh(cached?.fetchedAt) && Array.isArray(cached?.queue)) {
        setQueue(cached.queue);
        setLastUpdatedAt(cached.fetchedAt);
        setQueueError('');
        setQueueLoading(false);
        return;
      }
      if (!silent) setQueueLoading(true);
      setQueueError('');
      try {
        const data = await practiceService.getRoadmapReviewQueue('ALL', {
          campusId: isManager ? campusId : null,
        });
        const list = Array.isArray(data) ? data : [];
        const now = Date.now();
        setQueue(list);
        setLastUpdatedAt(now);
        writeRoadmapCache(cacheKey, { queue: list, fetchedAt: now });
      } catch (err) {
        setQueueError(err?.data?.detail || err?.message || 'Không tải được hàng đợi phê duyệt lộ trình.');
      } finally {
        setQueueLoading(false);
      }
    },
    [cacheKey, isManager, campusId]
  );

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  // Auto-refresh every 1 minute (60s) when tab stays active
  useEffect(() => {
    if (!lastUpdatedAt) return undefined;
    const remaining = Math.max(1000, ROADMAP_CACHE_TTL_MS - (Date.now() - lastUpdatedAt));
    const timer = setTimeout(() => {
      void loadQueue({ force: true, silent: true });
    }, remaining);
    return () => clearTimeout(timer);
  }, [lastUpdatedAt, loadQueue]);

  const handleSelectStatusTab = useCallback(
    (nextTab) => {
      setStatusTab(nextTab);
      setQueuePage(1);
      writeRoadmapCache(cacheKey, { statusTab: nextTab });
    },
    [cacheKey]
  );

  useEffect(() => {
    if (!isApprover) {
      contentService.getCurriculum().then((res) => {
        const domains = Array.isArray(res) ? res : (res?.domains || res?.data || []);
        const flat = [];
        domains.forEach((dom) => {
          (dom.chapters || []).forEach((ch) => {
            (ch.lessons || []).forEach((les) => {
              (les.patterns || []).forEach((pat) => {
                const sid = pat.patternId || pat.skillId || pat.id;
                if (!sid) return;
                flat.push({
                  skillId: String(sid),
                  skillName: pat.name || 'Kỹ năng chuyên đề',
                  chapterName: ch.name || '',
                  lessonName: les.name || '',
                  domainName: dom.title || dom.name || '',
                });
              });
            });
          });
        });
        setCurriculumSkills(flat);
      }).catch(() => {});
    }
  }, [isApprover]);

  const loadRoadmapDetail = useCallback(async (roadmapId) => {
    if (!roadmapId) {
      setDetail(null);
      setEditNodes([]);
      return;
    }
    setDetailLoading(true);
    setActionBanner(null);
    setPendingAddSkillIds([]);
    setSkillPickerOpen(false);
    setNodeSearch('');
    setNodeFilter('ALL');
    setNodesPage(1);
    try {
      const data = await practiceService.getRoadmapById(roadmapId);
      setDetail(data);
      setEditTargetScore(data?.targetScore != null ? Number(data.targetScore) : 900);
      const rawReason = data?.prunedReason || '';
      setEditNote(isApproverFeedbackNote(rawReason) ? '' : rawReason);
      setDirectorNote('');
      setEditNodes(
        (data?.nodes || [])
          .slice()
          .sort((a, b) => a.stepOrder - b.stepOrder)
          .map((n) => ({
            ...n,
            _pruned: Boolean(n.isPruned || n.status === 'SKIPPED_PRUNED'),
          }))
      );
    } catch (err) {
      setActionBanner({ type: 'error', text: err?.data?.detail || err?.message || 'Không tải được chi tiết lộ trình.' });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleOpenDetail = (roadmapId) => {
    const scroller = findScrollContainer(rootRef.current);
    savedQueueScrollRef.current = scroller ? scroller.scrollTop : window.scrollY;
    shouldRestoreScrollRef.current = false;
    setSelectedId(roadmapId);
    loadRoadmapDetail(roadmapId);
  };

  const handleBackToQueue = () => {
    shouldRestoreScrollRef.current = true;
    setSelectedId(null);
    setDetail(null);
    setActionBanner(null);
  };

  // Start detail screen cleanly at top and restore queue scroll on Back
  useLayoutEffect(() => {
    const scroller = findScrollContainer(rootRef.current);
    if (selectedId) {
      if (scroller) scroller.scrollTop = 0;
      else window.scrollTo(0, 0);
      return;
    }
    if (shouldRestoreScrollRef.current) {
      shouldRestoreScrollRef.current = false;
      const top = savedQueueScrollRef.current || 0;
      if (scroller) scroller.scrollTop = top;
      else window.scrollTo(0, top);
    }
  }, [selectedId]);

  const counts = useMemo(() => {
    let draft = 0;
    let pendingManager = 0;
    let pendingDirector = 0;
    let active = 0;
    queue.forEach((item) => {
      if (item.status === 'DRAFT_PENDING_TEACHER') draft++;
      else if (item.status === 'PENDING_MANAGER_APPROVAL') pendingManager++;
      else if (item.status === 'PENDING_DIRECTOR_APPROVAL') pendingDirector++;
      else if (item.status === 'ACTIVE') active++;
    });
    const roleScopedTotal = isDirector
      ? pendingDirector + active
      : isManager
        ? pendingManager + pendingDirector + active
        : draft + pendingManager + active;
    return { draft, pendingManager, pendingDirector, active, all: roleScopedTotal };
  }, [queue, isDirector, isManager]);

  const roleAllowedStatuses = useMemo(() => {
    if (isDirector) return new Set(['PENDING_DIRECTOR_APPROVAL', 'ACTIVE']);
    if (isManager) return new Set(['PENDING_MANAGER_APPROVAL', 'PENDING_DIRECTOR_APPROVAL', 'ACTIVE']);
    return new Set(['DRAFT_PENDING_TEACHER', 'PENDING_MANAGER_APPROVAL', 'ACTIVE']);
  }, [isDirector, isManager]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    const list = queue.filter((item) => {
      if (!roleAllowedStatuses.has(item.status)) return false;
      if (statusTab !== 'ALL' && item.status !== statusTab) return false;
      if (q) {
        const hay = `${item.studentName || ''} ${item.placementClass || ''} ${item.reviewNote || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const priorityRank = (st) => {
      if (st === primaryPendingKey) return 0;
      if (
        st === 'PENDING_DIRECTOR_APPROVAL' ||
        st === 'PENDING_MANAGER_APPROVAL' ||
        st === 'DRAFT_PENDING_TEACHER'
      ) {
        return 1;
      }
      return 2;
    };
    return list.slice().sort((a, b) => priorityRank(a.status) - priorityRank(b.status));
  }, [queue, statusTab, queueSearch, roleAllowedStatuses, primaryPendingKey]);

  const selectedQueueItem = useMemo(
    () => queue.find((x) => x.roadmapId === selectedId) || null,
    [queue, selectedId]
  );

  const activeNodeCount = useMemo(() => editNodes.filter((n) => !n._pruned).length, [editNodes]);
  const prunedNodeCount = useMemo(() => editNodes.filter((n) => n._pruned).length, [editNodes]);

  const filteredEditNodes = useMemo(() => {
    const q = nodeSearch.trim().toLowerCase();
    return editNodes.filter((n) => {
      if (nodeFilter === 'ACTIVE' && n._pruned) return false;
      if (nodeFilter === 'PRUNED' && !n._pruned) return false;
      if (q) {
        const hay = `${n.skillName || ''} ${n.chapterName || ''} ${n.subjectName || ''} ${n.domainName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [editNodes, nodeSearch, nodeFilter]);

  const moveNode = (nodeId, direction) => {
    setEditNodes((prev) => {
      const idx = prev.findIndex((n) => n.nodeId === nodeId);
      if (idx < 0) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy.map((item, i) => ({ ...item, stepOrder: i + 1 }));
    });
  };

  const togglePruneNode = (nodeId) => {
    setEditNodes((prev) =>
      prev.map((n) => (n.nodeId === nodeId ? { ...n, _pruned: !n._pruned } : n))
    );
  };

  const handleTeacherSave = async (submitForDirectorApproval) => {
    if (!selectedId || actionBusy) return;
    setActionBusy(true);
    setActionBanner(null);
    try {
      const pruneNodeIds = editNodes.filter((n) => n._pruned).map((n) => n.nodeId);
      const restoreNodeIds = editNodes.filter((n) => !n._pruned).map((n) => n.nodeId);
      const orderedNodeIds = editNodes.slice(0, 60).map((n) => n.nodeId);

      const res = await practiceService.submitTeacherRoadmapReview(selectedId, {
        targetScore: Number(editTargetScore) || 850,
        teacherNote: editNote.trim() || null,
        pruneNodeIds,
        restoreNodeIds,
        orderedNodeIds,
        addSkillIds: pendingAddSkillIds,
        submitForDirectorApproval,
      });
      setActionBanner({ type: 'success', text: res?.message || 'Đã cập nhật lộ trình thành công.' });
      setPendingAddSkillIds([]);
      await loadQueue({ force: true });
      await loadRoadmapDetail(selectedId);
    } catch (err) {
      setActionBanner({ type: 'error', text: err?.data?.detail || err?.message || 'Không thể lưu chỉnh sửa lộ trình.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleApproverDecision = async ({ approve = false, escalateToDirector = false }) => {
    if (!selectedId || actionBusy) return;
    setActionBusy(true);
    setActionBanner(null);
    try {
      const res = await practiceService.submitDirectorRoadmapDecision(selectedId, {
        approve,
        escalateToDirector,
        reviewerRole: isManager ? 'manager' : 'director',
        directorNote: directorNote.trim() || null,
      });
      setActionBanner({
        type: 'success',
        text:
          res?.message ||
          (escalateToDirector
            ? 'Đã chuyển lộ trình lên Giám đốc Học thuật xem xét.'
            : approve
              ? 'Đã phê duyệt và kích hoạt lộ trình!'
              : 'Đã trả lại Giảng viên chỉnh sửa.'),
      });
      await loadQueue({ force: true });
      await loadRoadmapDetail(selectedId);
    } catch (err) {
      setActionBanner({ type: 'error', text: err?.data?.detail || err?.message || 'Không thể thực hiện quyết định phê duyệt.' });
    } finally {
      setActionBusy(false);
    }
  };

  const curriculumById = useMemo(
    () => new Map(curriculumSkills.map((s) => [s.skillId, s])),
    [curriculumSkills]
  );

  const availableSkillsToAdd = useMemo(() => {
    const existing = new Set([
      ...editNodes.map((n) => String(n.skillId || '').toLowerCase()),
      ...pendingAddSkillIds.map((id) => id.toLowerCase()),
    ]);
    const q = skillSearch.trim().toLowerCase();
    return curriculumSkills
      .filter((s) => !existing.has(s.skillId.toLowerCase()))
      .filter((s) => !q || `${s.skillName} ${s.chapterName} ${s.domainName}`.toLowerCase().includes(q))
      .slice(0, 20);
  }, [curriculumSkills, editNodes, pendingAddSkillIds, skillSearch]);

  const canTeacherEdit = !isApprover && detail?.status !== 'ARCHIVED';

  const statusTabs = isDirector
    ? [
        { key: 'PENDING_DIRECTOR_APPROVAL', label: 'Ngoại lệ chờ Giám đốc', count: counts.pendingDirector },
        { key: 'ACTIVE', label: 'Đã kích hoạt', count: counts.active },
        { key: 'ALL', label: 'Tất cả', count: counts.all },
      ]
    : isManager
      ? [
          { key: 'PENDING_MANAGER_APPROVAL', label: 'Chờ Quản lý cơ sở duyệt', count: counts.pendingManager },
          { key: 'PENDING_DIRECTOR_APPROVAL', label: 'Đã chuyển Giám đốc', count: counts.pendingDirector },
          { key: 'ACTIVE', label: 'Đã kích hoạt', count: counts.active },
          { key: 'ALL', label: 'Tất cả', count: counts.all },
        ]
      : [
          { key: 'DRAFT_PENDING_TEACHER', label: 'Chờ GV rà soát', count: counts.draft },
          { key: 'PENDING_MANAGER_APPROVAL', label: 'Đã trình Quản lý cơ sở', count: counts.pendingManager },
          { key: 'ACTIVE', label: 'Đã kích hoạt', count: counts.active },
          { key: 'ALL', label: 'Tất cả', count: counts.all },
        ];

  // =========================================================================
  // SCREEN 2: FULL-WIDTH ROADMAP INSPECTOR & EDITOR
  // =========================================================================
  if (selectedId) {
    const statusBadge = STATUS_META[detail?.status || selectedQueueItem?.status] || {
      label: detail?.status || selectedQueueItem?.status || 'Đang xử lý',
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
    };
    const revisionFeedback =
      !isApprover && isApproverFeedbackNote(detail?.prunedReason) ? detail.prunedReason : '';

    const totalNodePages = Math.max(1, Math.ceil(filteredEditNodes.length / NODES_PAGE_SIZE));
    const currentNodePage = Math.min(Math.max(1, nodesPage), totalNodePages);
    const nodeStartIdx = (currentNodePage - 1) * NODES_PAGE_SIZE;
    const nodeEndIdx = Math.min(nodeStartIdx + NODES_PAGE_SIZE, filteredEditNodes.length);
    const pagedEditNodes = filteredEditNodes.slice(nodeStartIdx, nodeEndIdx);

    return (
      <div ref={rootRef} className="space-y-6 w-full pb-12 [overflow-anchor:none]">
        {/* Unified 2px-Bordered Detail Summary Card */}
        <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <button
              type="button"
              onClick={handleBackToQueue}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border-2 border-slate-300/90 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-xs font-extrabold text-slate-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.08)] transition-all cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Quay lại danh sách lộ trình</span>
            </button>

            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 truncate">
                {selectedQueueItem?.studentName || 'Lộ trình học sinh'}
              </h2>
              <span className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-0.5 text-xs font-extrabold ${statusBadge.cls}`}>
                {statusBadge.dot && <span className={`w-2 h-2 rounded-full shrink-0 ${statusBadge.dot}`} />}
                <span>{statusBadge.label}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
              {selectedQueueItem?.diagnosticCorrect != null && (
                <span>
                  Đầu vào{' '}
                  <strong className="font-extrabold text-slate-950">
                    {selectedQueueItem.diagnosticCorrect}/{selectedQueueItem.diagnosticTotal || 30} câu
                  </strong>
                </span>
              )}
              <span className="text-slate-300">·</span>
              <span>
                Đang bật <strong className="font-extrabold text-[#0E5138]">{activeNodeCount}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                Đã ẩn <strong className="font-extrabold text-slate-800">{prunedNodeCount}</strong>
              </span>
              {detail?.completedMilestones != null && (
                <>
                  <span className="text-slate-300">·</span>
                  <span>
                    Hoàn thành <strong className="font-extrabold text-blue-700">{detail.completedMilestones}</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: Target Score + Primary Actions */}
          {!detailLoading && detail && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {canTeacherEdit ? (
                <>
                  <label className="inline-flex items-center gap-2 h-10 rounded-xl border-2 border-slate-300/90 bg-slate-50 px-3 text-xs font-bold text-slate-700">
                    <span>Mục tiêu</span>
                    <input
                      type="number"
                      min={400}
                      max={1200}
                      step={10}
                      value={editTargetScore}
                      onChange={(e) => setEditTargetScore(e.target.value)}
                      className="w-16 rounded-lg border-2 border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-extrabold text-blue-700 tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleTeacherSave(false)}
                    className="h-10 px-3.5 rounded-xl border-2 border-slate-300/95 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.10)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <Save className="w-3.5 h-3.5 text-slate-700" />
                    <span>Lưu nháp</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleTeacherSave(true)}
                    className="h-10 px-4 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{actionBusy ? 'Đang gửi...' : 'Gửi Quản lý cơ sở duyệt'}</span>
                  </button>
                </>
              ) : (
                <>
                  <span className="h-10 px-3.5 rounded-xl border-2 border-slate-300/90 bg-slate-50 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 tabular-nums">
                    <span>Mục tiêu</span>
                    <strong className="font-mono font-black text-blue-700">
                      {detail.targetScore ?? selectedQueueItem?.targetScore ?? '—'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleApproverDecision({ approve: false })}
                    className="h-10 px-3.5 rounded-xl border-2 border-[#EEACA8] bg-[#FCE3E1]/60 hover:bg-[#FCE3E1] hover:border-[#C83E3B] text-[#8C1922] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_10px_-4px_rgba(140,25,34,0.14)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Trả lại GV sửa</span>
                  </button>
                  {isManager && detail.status !== 'PENDING_DIRECTOR_APPROVAL' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleApproverDecision({ escalateToDirector: true })}
                      className="h-10 px-3.5 rounded-xl border-2 border-slate-300/95 bg-white hover:bg-blue-50/80 hover:border-blue-600 text-slate-800 hover:text-blue-800 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.10)] cursor-pointer disabled:opacity-50 transition-all"
                    >
                      <Send className="w-3.5 h-3.5 text-slate-700" />
                      <span>Chuyển Giám đốc</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleApproverDecision({ approve: true })}
                    className="h-10 px-4 rounded-xl border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_10px_22px_-6px_rgba(29,78,216,0.48)] cursor-pointer disabled:opacity-50 transition-all"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{actionBusy ? 'Đang xử lý...' : 'Phê duyệt & Kích hoạt'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </section>

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            className={`rounded-2xl border-2 px-4 py-3 text-xs font-bold flex items-center gap-2 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.12)] ${
              actionBanner.type === 'success'
                ? 'border-[#B4DFCE] bg-[#E2F3EC] text-[#0E5138]'
                : 'border-[#EEACA8] bg-[#FCE3E1] text-[#8C1922]'
            }`}
          >
            {actionBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{actionBanner.text}</span>
          </div>
        )}

        {detailLoading ? (
          <div className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.14)] py-20 text-center text-xs font-semibold text-slate-600">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-700" />
            Đang tải chi tiết lộ trình...
          </div>
        ) : !detail ? (
          <div className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.14)] py-16 text-center text-xs font-semibold text-slate-600">
            Không tìm thấy dữ liệu lộ trình.
          </div>
        ) : (
          <>
            {/* Separated Revision Request Banner */}
            {revisionFeedback && (
              <div className="rounded-2xl border-2 border-[#EAD494] bg-[#FBF3DA]/80 px-4 py-3 flex items-start gap-2.5 text-xs text-[#73420A] shadow-[0_8px_20px_-8px_rgba(115,66,10,0.12)]">
                <AlertCircle className="w-4 h-4 text-[#D49A2A] shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold">Phản hồi yêu cầu chỉnh sửa: </span>
                  <span>{revisionFeedback}</span>
                </div>
              </div>
            )}

            {/* Teacher Note visible to Manager/Director */}
            {isApprover && detail.prunedReason && (
              <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/60 px-4 py-3 text-xs text-slate-800 shadow-[0_8px_20px_-8px_rgba(29,78,216,0.10)]">
                <span className="font-extrabold text-blue-800">Ghi chú từ Giảng viên: </span>
                <span>{detail.prunedReason}</span>
              </div>
            )}

            {/* Full-Width Paginated Milestone List Card */}
            <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
              {/* List Header Toolbar */}
              <div className="px-5 py-4 border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-950">Danh sách chặng học</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                      {editNodes.length}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-300/90 bg-slate-100 p-1 text-xs">
                    {[
                      { id: 'ALL', label: `Tất cả (${editNodes.length})` },
                      { id: 'ACTIVE', label: `Đang bật (${activeNodeCount})` },
                      { id: 'PRUNED', label: `Đã ẩn (${prunedNodeCount})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setNodeFilter(f.id);
                          setNodesPage(1);
                        }}
                        className={`rounded-lg px-2.5 py-1 font-extrabold transition-all cursor-pointer ${
                          nodeFilter === f.id
                            ? 'bg-blue-700 text-white shadow-xs'
                            : 'text-slate-700 hover:text-blue-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative w-64">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={nodeSearch}
                      onChange={(e) => {
                        setNodeSearch(e.target.value);
                        setNodesPage(1);
                      }}
                      placeholder="Lọc nhanh chặng hoặc môn..."
                      className="w-full h-10 rounded-xl border-2 border-slate-300/90 bg-white pl-8.5 pr-8 text-xs font-semibold text-slate-900 placeholder:text-slate-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:border-blue-600 focus:outline-none transition-colors"
                    />
                    {nodeSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setNodeSearch('');
                          setNodesPage(1);
                        }}
                        aria-label="Xóa từ khóa"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-900 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {canTeacherEdit && (
                    <button
                      type="button"
                      onClick={() => setSkillPickerOpen((v) => !v)}
                      className={`h-10 px-3.5 rounded-xl border-2 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        skillPickerOpen
                          ? 'border-blue-800 bg-blue-800 text-white shadow-[0_8px_18px_-5px_rgba(29,78,216,0.48)]'
                          : 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800 hover:border-blue-800 shadow-[0_8px_18px_-5px_rgba(29,78,216,0.42)]'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        Thêm chặng{pendingAddSkillIds.length > 0 ? ` (+${pendingAddSkillIds.length})` : ''}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Pending Added Skills Chips */}
              {canTeacherEdit && pendingAddSkillIds.length > 0 && (
                <div className="px-5 py-2.5 bg-[#E2F3EC]/70 border-b-2 border-[#B4DFCE] flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-extrabold text-[#0E5138]">Sẽ thêm khi lưu:</span>
                  {pendingAddSkillIds.map((sid) => {
                    const sk = curriculumById.get(sid);
                    return (
                      <span
                        key={sid}
                        className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#B4DFCE] bg-white px-2.5 py-0.5 text-xs font-bold text-[#0E5138]"
                      >
                        <span className="max-w-[220px] truncate">
                          <MathText text={sk?.skillName || sid} />
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAddSkillIds((prev) => prev.filter((id) => id !== sid))
                          }
                          aria-label="Bỏ kỹ năng này"
                          className="text-[#0E5138] hover:text-[#8C1922] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Inline Skill Picker Drawer */}
              {canTeacherEdit && skillPickerOpen && (
                <div className="px-5 py-3.5 bg-slate-50 border-b-2 border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={skillSearch}
                        onChange={(e) => setSkillSearch(e.target.value)}
                        placeholder="Tìm kỹ năng hoặc dạng bài trong khung SGK..."
                        className="w-full h-9 rounded-xl border-2 border-slate-300/90 bg-white pl-8.5 pr-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSkillPickerOpen(false)}
                      className="text-xs font-bold text-slate-600 hover:text-slate-950 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-xl border-2 border-slate-300/90 bg-white divide-y-2 divide-slate-100">
                    {availableSkillsToAdd.map((sk) => (
                      <div key={sk.skillId} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-950 truncate">
                            <MathText text={sk.skillName} />
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {[sk.domainName, sk.chapterName].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingAddSkillIds((prev) => [...prev, sk.skillId])}
                          className="shrink-0 h-8 px-3 rounded-xl border-2 border-blue-600/80 bg-blue-50/85 hover:bg-blue-700 hover:text-white hover:border-blue-700 text-blue-800 text-xs font-extrabold transition-all cursor-pointer"
                        >
                          + Thêm
                        </button>
                      </div>
                    ))}
                    {availableSkillsToAdd.length === 0 && (
                      <div className="py-5 text-center text-xs font-medium text-slate-500">
                        Không tìm thấy kỹ năng phù hợp.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Milestone Rows — stabilized min-height + 2px dividers */}
              <div className="min-h-[332px] flex flex-col bg-white [overflow-anchor:none]">
                {pagedEditNodes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-12 text-center text-sm font-semibold text-slate-500">
                    Không có chặng học nào phù hợp bộ lọc hiện tại.
                  </div>
                ) : (
                  <div className="divide-y-2 divide-slate-100 border-b-2 border-slate-100">
                    {pagedEditNodes.map((n) => {
                      const realIdx = editNodes.findIndex((item) => item.nodeId === n.nodeId);
                      return (
                        <div
                          key={n.nodeId}
                          className={`min-h-[66px] px-5 py-3.5 flex items-center justify-between gap-4 text-xs transition-colors ${
                            n._pruned
                              ? 'bg-slate-50/80 opacity-65'
                              : 'bg-white hover:bg-blue-50/30'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span
                              className={`mt-0.5 inline-flex items-center justify-center min-w-8 h-6 px-2 rounded-lg border font-mono text-xs font-extrabold tabular-nums shrink-0 ${
                                n._pruned
                                  ? 'bg-slate-200 border-slate-300 text-slate-700'
                                  : 'bg-blue-700 border-blue-700 text-white'
                              }`}
                            >
                              #{n.stepOrder}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-sm font-bold leading-snug line-clamp-1 ${
                                    n._pruned ? 'line-through text-slate-500' : 'text-slate-950'
                                  }`}
                                  title={n.skillName}
                                >
                                  <MathText text={n.skillName} />
                                </span>
                                {n.assessmentStatus === 'WEAK' && !n._pruned && (
                                  <span className="rounded-lg border border-[#EEACA8] bg-[#FCE3E1] text-[#8C1922] px-2 py-0.5 text-[11px] font-extrabold shrink-0">
                                    Ưu tiên
                                  </span>
                                )}
                                {n._pruned && (
                                  <span className="rounded-lg border border-slate-300 bg-slate-200 text-slate-700 px-2 py-0.5 text-[11px] font-bold shrink-0">
                                    Đã ẩn
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 truncate mt-0.5 font-medium">
                                {[n.subjectName, n.chapterName].filter(Boolean).join(' · ') || n.domainName}
                              </div>
                            </div>
                          </div>

                          {canTeacherEdit && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={realIdx <= 0}
                                onClick={() => moveNode(n.nodeId, -1)}
                                title="Đưa lên ưu tiên trước"
                                className="p-1.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-600 text-slate-700 hover:text-blue-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={realIdx < 0 || realIdx >= editNodes.length - 1}
                                onClick={() => moveNode(n.nodeId, 1)}
                                title="Đẩy xuống sau"
                                className="p-1.5 rounded-xl border-2 border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-600 text-slate-700 hover:text-blue-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePruneNode(n.nodeId)}
                                title={n._pruned ? 'Khôi phục chặng này' : 'Ẩn / cắt tỉa chặng này'}
                                className={`inline-flex items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                                  n._pruned
                                    ? 'border-[#B4DFCE] bg-[#E2F3EC] text-[#0E5138] hover:border-[#137A55]'
                                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#C83E3B] hover:bg-[#FCE3E1]/70 hover:text-[#8C1922]'
                                }`}
                              >
                                {n._pruned ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                <span>{n._pruned ? 'Hiện' : 'Ẩn'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <PaginationBar
                currentPage={currentNodePage}
                totalPages={totalNodePages}
                startIdx={nodeStartIdx}
                endIdx={nodeEndIdx}
                totalItems={filteredEditNodes.length}
                unitLabel="chặng"
                ariaLabel="Phân trang danh sách chặng học"
                onChange={(nextPage) => preserveScrollOnPage(setNodesPage, nextPage)}
              />
            </section>

            {/* Clean Decision Note Card */}
            <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_18px_40px_-14px_rgba(15,23,42,0.14),0_6px_16px_-6px_rgba(15,23,42,0.07)] px-5 py-4 space-y-2">
              <label className="block space-y-2">
                <span className="text-xs font-extrabold text-slate-900">
                  {canTeacherEdit
                    ? 'Ghi chú sư phạm của Giảng viên (gửi kèm lên Quản lý cơ sở)'
                    : 'Nhận xét / Lý do phê duyệt (hoặc trả Giảng viên chỉnh sửa)'}
                </span>
                <textarea
                  rows={2}
                  value={canTeacherEdit ? editNote : directorNote}
                  onChange={(e) =>
                    canTeacherEdit ? setEditNote(e.target.value) : setDirectorNote(e.target.value)
                  }
                  placeholder={
                    canTeacherEdit
                      ? 'Ví dụ: Đã đẩy các chặng yếu từ bài đầu vào lên trước, ẩn bớt dạng học sinh đã nắm vững...'
                      : 'Ví dụ: Đồng ý lộ trình đã tinh chỉnh, kích hoạt cho học sinh bắt đầu học tuần này...'
                  }
                  className="w-full rounded-xl border-2 border-slate-300/90 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none transition-colors"
                />
              </label>
            </section>
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // SCREEN 1: FULL-WIDTH CLEAN STUDENT ROADMAP QUEUE (No duplicate header!)
  // =========================================================================
  const totalQueuePages = Math.max(1, Math.ceil(filteredQueue.length / QUEUE_PAGE_SIZE));
  const currentQueuePage = Math.min(Math.max(1, queuePage), totalQueuePages);
  const queueStartIdx = (currentQueuePage - 1) * QUEUE_PAGE_SIZE;
  const queueEndIdx = Math.min(queueStartIdx + QUEUE_PAGE_SIZE, filteredQueue.length);
  const pagedQueue = filteredQueue.slice(queueStartIdx, queueEndIdx);

  const primaryPendingCount = isDirector
    ? counts.pendingDirector
    : isManager
      ? counts.pendingManager
      : counts.draft;

  return (
    <div ref={rootRef} className="space-y-5 w-full pb-12 [overflow-anchor:none]">
      {/* 1. Compact 2-Zone Architectural Masthead (KPI Strip + Proportional Approval Pipeline) */}
      <section className="overflow-hidden rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col xl:flex-row">
          {/* Left Zone: Compact Queue KPIs + Refresh & Cache Sync Info */}
          <div className="flex-1 bg-gradient-to-br from-white via-white to-slate-50/70 px-6 py-4 lg:px-7 flex flex-col justify-between gap-3 min-w-0 border-b-2 xl:border-b-0 xl:border-r-2 border-slate-200/90">
            <div className="grid grid-cols-3 divide-x-2 divide-slate-200/85">
              <div className="pr-4 sm:pr-5">
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-slate-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                  <span>Tổng lộ trình</span>
                </div>
                <div className="mt-1 font-mono text-[28px] sm:text-[30px] font-black tracking-tight text-slate-950 tabular-nums leading-none">
                  {counts.all}
                </div>
                <div className="mt-1.5 text-[11px] font-bold text-slate-500">
                  Trong phạm vi
                </div>
              </div>

              <div className="px-4 sm:px-5">
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-blue-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0" />
                  <span>{isDirector ? 'Chờ duyệt' : isManager ? 'Chờ duyệt' : 'Chờ rà soát'}</span>
                </div>
                <div className="mt-1 font-mono text-[28px] sm:text-[30px] font-black tracking-tight text-blue-700 tabular-nums leading-none">
                  {primaryPendingCount}
                </div>
                <div className="mt-1.5 text-[11px] font-bold text-slate-500">
                  Ưu tiên đầu bảng
                </div>
              </div>

              <div className="pl-4 sm:pl-5">
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#0E5138]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#137A55] shrink-0" />
                  <span>Đã kích hoạt</span>
                </div>
                <div className="mt-1 font-mono text-[28px] sm:text-[30px] font-black tracking-tight text-[#0E5138] tabular-nums leading-none">
                  {counts.active}
                </div>
                <div className="mt-1.5 text-[11px] font-bold text-slate-500">
                  Đang áp dụng
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-xs text-slate-600 leading-snug max-w-md">
                {isDirector
                  ? 'Hồ sơ chờ duyệt ngoại lệ tự động ghim lên đầu danh sách để xử lý trước.'
                  : isManager
                    ? 'Phê duyệt lộ trình cơ sở để kích hoạt hoặc chuyển ngoại lệ lên Giám đốc.'
                    : 'Rà soát bản nháp sau bài đầu vào 30 câu và trình Quản lý cơ sở duyệt.'}
              </p>

              <button
                type="button"
                onClick={() => void loadQueue({ force: true })}
                disabled={queueLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-blue-50/80 border-2 border-slate-300/95 hover:border-blue-600 text-slate-800 hover:text-blue-800 font-bold text-xs shadow-[0_4px_10px_-4px_rgba(15,23,42,0.10)] transition-all cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-blue-700 ${queueLoading ? 'animate-spin' : ''}`} />
                <span>{queueLoading ? 'Đang tải...' : 'Làm Mới'}</span>
              </button>
            </div>
          </div>

          {/* Right Zone: Proportional Approval Pipeline */}
          {(() => {
            const totalRoadmaps = Math.max(0, counts.all);
            const activePct = totalRoadmaps > 0 ? Math.round((counts.active / totalRoadmaps) * 100) : 0;
            const pipelineStages = isDirector
              ? [
                  {
                    step: '01',
                    key: 'PENDING_DIRECTOR_APPROVAL',
                    label: 'Chờ Giám đốc duyệt',
                    count: counts.pendingDirector,
                    barCls: 'bg-[#1D4ED8]',
                    badgeCls: 'text-blue-800',
                    activeCls: 'bg-blue-50 border-blue-600 ring-2 ring-blue-600/15',
                  },
                  {
                    step: '02',
                    key: 'ACTIVE',
                    label: 'Đã duyệt & Kích hoạt',
                    count: counts.active,
                    barCls: 'bg-[#137A55]',
                    badgeCls: 'text-[#0E5138]',
                    activeCls: 'bg-[#E2F3EC] border-[#137A55] ring-2 ring-[#137A55]/15',
                  },
                ]
              : [
                  {
                    step: '01',
                    key: 'DRAFT_PENDING_TEACHER',
                    label: 'Chờ GV rà soát',
                    count: counts.draft,
                    barCls: 'bg-[#D49A2A]',
                    badgeCls: 'text-[#73420A]',
                    activeCls: 'bg-[#FBF3DA] border-[#D49A2A]',
                  },
                  {
                    step: '02',
                    key: 'PENDING_MANAGER_APPROVAL',
                    label: 'Chờ QL cơ sở',
                    count: counts.pendingManager,
                    barCls: 'bg-[#1D4ED8]',
                    badgeCls: 'text-blue-800',
                    activeCls: 'bg-blue-50 border-blue-600',
                  },
                  {
                    step: '03',
                    key: 'PENDING_DIRECTOR_APPROVAL',
                    label: 'Chuyển Giám đốc',
                    count: counts.pendingDirector,
                    barCls: 'bg-blue-500',
                    badgeCls: 'text-blue-700',
                    activeCls: 'bg-blue-50 border-blue-600',
                  },
                  {
                    step: '04',
                    key: 'ACTIVE',
                    label: 'Đã kích hoạt',
                    count: counts.active,
                    barCls: 'bg-[#137A55]',
                    badgeCls: 'text-[#0E5138]',
                    activeCls: 'bg-[#E2F3EC] border-[#137A55]',
                  },
                ];

            return (
              <div className="xl:w-[465px] shrink-0 bg-white px-6 py-4 lg:px-7 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Luồng phê duyệt lộ trình học
                    </div>
                    <div className="text-xs font-bold text-slate-600 mt-0.5 tabular-nums">
                      {counts.active}/{counts.all} lộ trình đã kích hoạt
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl border-2 border-[#B4DFCE] bg-[#E2F3EC] font-mono text-[11px] font-extrabold text-[#0E5138] tabular-nums shrink-0">
                    {activePct}% hoàn tất
                  </span>
                </div>

                {/* Single Unified Proportional Bar */}
                <div className="h-2.5 w-full rounded-full bg-slate-200/90 overflow-hidden flex">
                  {totalRoadmaps > 0 &&
                    pipelineStages.map((st) => {
                      const segPct = (st.count / totalRoadmaps) * 100;
                      if (segPct <= 0) return null;
                      return (
                        <div
                          key={st.key}
                          className={`h-full transition-all duration-500 ${st.barCls}`}
                          style={{ width: `${Math.max(segPct, st.count > 0 ? 3 : 0)}%` }}
                          title={`${st.label}: ${st.count}`}
                        />
                      );
                    })}
                </div>

                {/* Compact Clickable Stage Cards */}
                <div className={`grid gap-2 ${pipelineStages.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                  {pipelineStages.map((st) => {
                    const sharePct = totalRoadmaps > 0 ? Math.round((st.count / totalRoadmaps) * 100) : 0;
                    const isSelected = statusTab === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => handleSelectStatusTab(isSelected ? 'ALL' : st.key)}
                        className={`px-3 py-2 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? st.activeCls
                            : 'bg-slate-50/75 hover:bg-white border-slate-200/90 hover:border-blue-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10.5px] font-extrabold text-slate-600">
                          <span className="font-mono text-slate-500">{st.step}</span>
                          <span className={`font-mono tabular-nums ${st.badgeCls}`}>{sharePct}%</span>
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-black text-slate-950 tabular-nums">
                          {st.count} <span className="text-[11px] font-bold text-slate-500 font-sans truncate">{st.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {queueError && (
        <div className="rounded-2xl border-2 border-[#EEACA8] bg-[#FCE3E1] px-4 py-3 text-xs font-bold text-[#8C1922] shadow-[0_10px_24px_-10px_rgba(140,25,34,0.16)]">
          {queueError}
        </div>
      )}

      {/* 2. Full-Width Paginated Queue List — Inline Filter Pills + Search + 5-Row Table */}
      <section className="rounded-2xl border-2 border-slate-300/95 bg-white shadow-[0_20px_44px_-14px_rgba(15,23,42,0.16),0_8px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
        <div className="px-5 py-3.5 border-b-2 border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-950">Danh sách lộ trình</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 font-mono text-[11px] font-extrabold text-slate-800 tabular-nums">
                {filteredQueue.length}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Chọn một học sinh để mở trang rà soát chi tiết và phê duyệt từng chặng học.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <nav
              role="tablist"
              aria-label="Lọc theo trạng thái lộ trình"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              {statusTabs.map((tab) => {
                const active = statusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectStatusTab(tab.key)}
                    className={`flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-extrabold border-2 whitespace-nowrap cursor-pointer transition-all ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700 shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                        : 'bg-slate-50/90 text-slate-700 border-slate-300/90 hover:border-blue-500 hover:bg-blue-50/70 hover:text-blue-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-black tabular-nums leading-none ${
                        active
                          ? 'bg-white text-blue-800'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => {
                  setQueueSearch(e.target.value);
                  setQueuePage(1);
                }}
                placeholder="Tìm theo tên học sinh, ghi chú..."
                className="w-full h-9 rounded-xl border-2 border-slate-300/90 bg-white pl-8.5 pr-8 text-xs font-semibold text-slate-900 placeholder:text-slate-400 shadow-[0_4px_10px_-4px_rgba(15,23,42,0.08)] focus:border-blue-600 focus:outline-none transition-colors"
              />
            {queueSearch && (
              <button
                type="button"
                onClick={() => {
                  setQueueSearch('');
                  setQueuePage(1);
                }}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            </div>
          </div>
        </div>

        {queueLoading ? (
          <div className="py-16 text-center text-xs font-semibold text-slate-600">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-700" />
            Đang tải danh sách lộ trình...
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-400 flex items-center justify-center mx-auto">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div className="text-sm font-extrabold text-slate-800">
              Chưa có lộ trình nào ở trạng thái này
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Khi học sinh hoàn thành bài thi đầu vào 30 câu, bản nháp lộ trình sẽ tự xuất hiện tại đây.
            </p>
          </div>
        ) : (
          <>
            <div className={`bg-white overflow-x-auto [overflow-anchor:none] ${totalQueuePages > 1 ? 'min-h-[416px]' : ''}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-blue-50/75 border-b-2 border-slate-300/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    <th className="py-3.5 pl-4 pr-2 w-[250px] max-w-[260px]">Học sinh &amp; Ghi chú</th>
                    <th className="py-3.5 px-2.5 text-center w-[136px] whitespace-nowrap">Trạng thái</th>
                    <th className="py-3.5 px-2 text-center w-[74px] whitespace-nowrap">Đầu vào</th>
                    <th className="py-3.5 px-2 text-center w-[74px] whitespace-nowrap">Mục tiêu</th>
                    <th className="py-3.5 px-2 text-center w-[88px] whitespace-nowrap">Chặng học</th>
                    <th className="py-3.5 px-2 text-center w-[98px] whitespace-nowrap">Cập nhật</th>
                    <th className="py-3.5 pl-2 pr-4 text-center w-[128px] whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-200/75 border-b-2 border-slate-200/75">
                  {pagedQueue.map((item) => {
                    const badge = STATUS_META[item.status] || {
                      label: item.status,
                      cls: 'bg-slate-100 text-slate-700 border-slate-300',
                      dot: 'bg-slate-500',
                    };
                    const needsRevision = isApproverFeedbackNote(item.reviewNote);
                    const actionLabel =
                      !isApprover && item.status === 'DRAFT_PENDING_TEACHER'
                        ? 'Rà soát'
                        : isApprover &&
                            (item.status === 'PENDING_MANAGER_APPROVAL' ||
                              item.status === 'PENDING_DIRECTOR_APPROVAL')
                          ? 'Xem & Duyệt'
                          : 'Xem chi tiết';
                    const updated = formatDateParts(item.updatedAt);

                    return (
                      <tr
                        key={item.roadmapId}
                        onClick={() => handleOpenDetail(item.roadmapId)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenDetail(item.roadmapId);
                          }
                        }}
                        className="group h-[74px] bg-white hover:bg-blue-50/30 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 pl-4 pr-2 align-middle max-w-[260px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-blue-700 border-2 border-blue-700 text-white font-mono text-[11px] font-black flex items-center justify-center shrink-0">
                              {getInitials(item.studentName)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-[13.5px] font-extrabold text-slate-950 group-hover:text-blue-700 transition-colors truncate">
                                {item.studentName}
                              </div>
                              {item.reviewNote && (
                                <p
                                  title={item.reviewNote}
                                  className={`text-[11px] flex items-center gap-1 max-w-[185px] xl:max-w-[215px] ${
                                    needsRevision ? 'text-[#73420A] font-semibold' : 'text-slate-500'
                                  }`}
                                >
                                  {needsRevision && <AlertCircle className="w-3 h-3 text-[#D49A2A] shrink-0" />}
                                  <span className="truncate">{item.reviewNote}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-2.5 text-center align-middle whitespace-nowrap">
                          <span
                            title={badge.label}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border-2 px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${badge.cls}`}
                          >
                            {badge.dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${badge.dot}`} />}
                            <span>{badge.shortLabel || badge.label}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-2 text-center align-middle font-mono tabular-nums whitespace-nowrap">
                          {item.diagnosticCorrect != null ? (
                            <span className="text-[13px] font-extrabold text-slate-950">
                              {item.diagnosticCorrect}/{item.diagnosticTotal || 30}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-2 text-center align-middle font-mono tabular-nums whitespace-nowrap">
                          <span className="text-[13px] font-black text-blue-700">
                            {item.targetScore ?? '—'}
                          </span>
                        </td>

                        <td className="py-3.5 px-2 text-center align-middle tabular-nums whitespace-nowrap">
                          <span className="font-mono text-[13px] font-extrabold text-slate-950">
                            {item.activeMilestones}
                          </span>
                          <span className="text-[11px] text-slate-500 font-semibold ml-1">chặng</span>
                        </td>

                        <td className="py-3.5 px-2 text-center align-middle font-mono tabular-nums whitespace-nowrap">
                          <div className="text-xs font-bold text-slate-800">{updated.date}</div>
                          {updated.time && <div className="text-[10.5px] text-slate-500 mt-0.5">{updated.time}</div>}
                        </td>

                        <td className="py-3.5 pl-2 pr-4 text-center align-middle whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDetail(item.roadmapId);
                            }}
                            className="h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white group-hover:border-blue-700 group-hover:bg-blue-700 group-hover:text-white text-xs font-extrabold text-slate-800 whitespace-nowrap shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] transition-all cursor-pointer"
                          >
                            <span>{actionLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={currentQueuePage}
              totalPages={totalQueuePages}
              startIdx={queueStartIdx}
              endIdx={queueEndIdx}
              totalItems={filteredQueue.length}
              unitLabel="lộ trình"
              ariaLabel="Phân trang danh sách lộ trình"
              onChange={(nextPage) => preserveScrollOnPage(setQueuePage, nextPage)}
            />
          </>
        )}
      </section>
    </div>
  );
}
