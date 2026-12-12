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
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { practiceService } from '../../services/practiceService';
import { contentService } from '../../services/contentService';
import MathText from '../common/MathText';

const STATUS_META = {
  DRAFT_PENDING_TEACHER: {
    label: 'Bản nháp · Chờ GV rà soát',
    cls: 'bg-amber-50 text-amber-800 border-amber-200/90',
    accentBorder: 'border-l-amber-400',
  },
  PENDING_MANAGER_APPROVAL: {
    label: 'Chờ Quản lý cơ sở duyệt',
    cls: 'bg-sky-50 text-sky-800 border-sky-200/90',
    accentBorder: 'border-l-blue-500',
  },
  PENDING_DIRECTOR_APPROVAL: {
    label: 'Ngoại lệ · Chờ Giám đốc duyệt',
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-200/90',
    accentBorder: 'border-l-indigo-500',
  },
  ACTIVE: {
    label: 'Đã kích hoạt',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/90',
    accentBorder: 'border-l-emerald-500',
  },
};

const QUEUE_PAGE_SIZE = 8;
const NODES_PAGE_SIZE = 8;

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

const formatDate = (val) => {
  const { date, time } = formatDateParts(val);
  return time ? `${time} · ${date}` : date;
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
      className="px-5 py-3 border-t border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3"
    >
      <span className="text-xs text-zinc-600 tabular-nums">
        Hiển thị <strong className="font-semibold text-zinc-900">{startIdx + 1}–{endIdx}</strong> / {totalItems} {unitLabel}
      </span>

      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onChange(currentPage - 1)}
          aria-label="Trang trước"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {getPaginationTokens(currentPage, totalPages).map((token) =>
          typeof token === 'string' ? (
            <span key={token} className="w-7 text-center text-xs text-zinc-500 select-none">
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              aria-current={token === currentPage ? 'page' : undefined}
              onClick={() => onChange(token)}
              className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                token === currentPage
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950'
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
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

export default function RoadmapApprovalStudioView({ mode = 'teacher', campusId = null }) {
  const rootRef = useRef(null);
  const savedQueueScrollRef = useRef(0);
  const shouldRestoreScrollRef = useRef(false);

  const isDirector = mode === 'director';
  const isManager = mode === 'manager';
  const isApprover = isDirector || isManager;

  const [statusTab, setStatusTab] = useState(
    isDirector ? 'PENDING_DIRECTOR_APPROVAL' : isManager ? 'PENDING_MANAGER_APPROVAL' : 'DRAFT_PENDING_TEACHER'
  );
  const [queue, setQueue] = useState([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState('');
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePage, setQueuePage] = useState(1);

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

  const loadQueue = useCallback(async () => {
    setQueueLoading(true);
    setQueueError('');
    try {
      const data = await practiceService.getRoadmapReviewQueue('ALL', {
        campusId: isManager ? campusId : null,
      });
      const list = Array.isArray(data) ? data : [];
      setQueue(list);
    } catch (err) {
      setQueueError(err?.data?.detail || err?.message || 'Không tải được hàng đợi phê duyệt lộ trình.');
    } finally {
      setQueueLoading(false);
    }
  }, [isManager, campusId]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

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
    return queue.filter((item) => {
      if (!roleAllowedStatuses.has(item.status)) return false;
      if (statusTab !== 'ALL' && item.status !== statusTab) return false;
      if (q) {
        const hay = `${item.studentName || ''} ${item.placementClass || ''} ${item.reviewNote || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [queue, statusTab, queueSearch, roleAllowedStatuses]);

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
      await loadQueue();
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
      await loadQueue();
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
      <div ref={rootRef} className="space-y-5 w-full pb-12">
        {/* Flat coss-style Detail Page Header */}
        <header className="pb-5 border-b border-zinc-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <button
              type="button"
              onClick={handleBackToQueue}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Quay lại danh sách lộ trình</span>
            </button>

            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 truncate">
                {selectedQueueItem?.studentName || 'Lộ trình học sinh'}
              </h1>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-600 tabular-nums">
              {selectedQueueItem?.diagnosticCorrect != null && (
                <span>
                  Đầu vào{' '}
                  <strong className="font-semibold text-zinc-900">
                    {selectedQueueItem.diagnosticCorrect}/{selectedQueueItem.diagnosticTotal || 30} câu
                  </strong>
                </span>
              )}
              <span className="text-zinc-300">·</span>
              <span>
                Đang bật <strong className="font-semibold text-emerald-700">{activeNodeCount}</strong>
              </span>
              <span className="text-zinc-300">·</span>
              <span>
                Đã ẩn <strong className="font-semibold text-zinc-800">{prunedNodeCount}</strong>
              </span>
              {detail?.completedMilestones != null && (
                <>
                  <span className="text-zinc-300">·</span>
                  <span>
                    Hoàn thành <strong className="font-semibold text-blue-700">{detail.completedMilestones}</strong>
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
                  <label className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700">
                    <span>Mục tiêu</span>
                    <input
                      type="number"
                      min={400}
                      max={1200}
                      step={10}
                      value={editTargetScore}
                      onChange={(e) => setEditTargetScore(e.target.value)}
                      className="w-16 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-semibold text-blue-700 tabular-nums focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleTeacherSave(false)}
                    className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5 text-zinc-600" />
                    <span>Lưu nháp</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleTeacherSave(true)}
                    className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{actionBusy ? 'Đang gửi...' : 'Gửi Quản lý cơ sở duyệt'}</span>
                  </button>
                </>
              ) : (
                <>
                  <span className="h-9 px-3 rounded-lg border border-zinc-200 bg-zinc-50 inline-flex items-center gap-1 text-xs font-medium text-zinc-700 tabular-nums">
                    Mục tiêu <strong className="font-semibold text-blue-700">{detail.targetScore ?? selectedQueueItem?.targetScore ?? '—'}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleApproverDecision({ approve: false })}
                    className="h-9 px-3.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Trả lại GV sửa</span>
                  </button>
                  {isManager && detail.status !== 'PENDING_DIRECTOR_APPROVAL' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleApproverDecision({ escalateToDirector: true })}
                      className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5 text-zinc-600" />
                      <span>Chuyển Giám đốc</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleApproverDecision({ approve: true })}
                    className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{actionBusy ? 'Đang xử lý...' : 'Phê duyệt & Kích hoạt'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </header>

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center gap-2 ${
              actionBanner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-700'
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
          <div className="rounded-xl border border-zinc-200 bg-white py-20 text-center text-xs text-zinc-600">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
            Đang tải chi tiết lộ trình...
          </div>
        ) : !detail ? (
          <div className="rounded-xl border border-zinc-200 bg-white py-16 text-center text-xs text-zinc-600">
            Không tìm thấy dữ liệu lộ trình.
          </div>
        ) : (
          <>
            {/* Separated Revision Request Banner */}
            {revisionFeedback && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Phản hồi yêu cầu chỉnh sửa: </span>
                  <span>{revisionFeedback}</span>
                </div>
              </div>
            )}

            {/* Teacher Note visible to Manager/Director */}
            {isApprover && detail.prunedReason && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 px-4 py-3 text-xs text-zinc-800">
                <span className="font-semibold text-blue-800">Ghi chú từ Giảng viên: </span>
                <span>{detail.prunedReason}</span>
              </div>
            )}

            {/* Full-Width Paginated Milestone List Card */}
            <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
              {/* List Header Toolbar */}
              <div className="px-5 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold text-zinc-950">
                    Danh sách chặng học{' '}
                    <span className="text-sm font-medium text-zinc-600 tabular-nums">
                      ({editNodes.length})
                    </span>
                  </h2>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 p-1 text-xs">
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
                        className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                          nodeFilter === f.id
                            ? 'bg-white text-zinc-950 shadow-2xs'
                            : 'text-zinc-700 hover:text-zinc-950'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative w-60">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={nodeSearch}
                      onChange={(e) => {
                        setNodeSearch(e.target.value);
                        setNodesPage(1);
                      }}
                      placeholder="Lọc nhanh chặng hoặc môn..."
                      className="w-full h-9 rounded-lg border border-zinc-200 bg-white pl-8 pr-7 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-blue-600 focus:outline-none transition-colors"
                    />
                    {nodeSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setNodeSearch('');
                          setNodesPage(1);
                        }}
                        aria-label="Xóa từ khóa"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-zinc-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {canTeacherEdit && (
                    <button
                      type="button"
                      onClick={() => setSkillPickerOpen((v) => !v)}
                      className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        skillPickerOpen
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100'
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
                <div className="px-5 py-2.5 bg-emerald-50/60 border-b border-emerald-200 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-emerald-800">Sẽ thêm khi lưu:</span>
                  {pendingAddSkillIds.map((sid) => {
                    const sk = curriculumById.get(sid);
                    return (
                      <span
                        key={sid}
                        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-white px-2.5 py-0.5 text-xs font-medium text-emerald-800"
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
                          className="text-emerald-700 hover:text-rose-700 cursor-pointer"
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
                <div className="px-5 py-3.5 bg-zinc-50 border-b border-zinc-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={skillSearch}
                        onChange={(e) => setSkillSearch(e.target.value)}
                        placeholder="Tìm kỹ năng hoặc dạng bài trong khung SGK..."
                        className="w-full h-9 rounded-lg border border-zinc-200 bg-white pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSkillPickerOpen(false)}
                      className="text-xs font-medium text-zinc-600 hover:text-zinc-950 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-200">
                    {availableSkillsToAdd.map((sk) => (
                      <div key={sk.skillId} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-900 truncate">
                            <MathText text={sk.skillName} />
                          </div>
                          <div className="text-xs text-zinc-600 truncate mt-0.5">
                            {[sk.domainName, sk.chapterName].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingAddSkillIds((prev) => [...prev, sk.skillId])}
                          className="shrink-0 h-8 px-2.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-600 hover:text-white hover:border-blue-600 text-blue-700 text-xs font-medium transition-colors cursor-pointer"
                        >
                          + Thêm
                        </button>
                      </div>
                    ))}
                    {availableSkillsToAdd.length === 0 && (
                      <div className="py-5 text-center text-xs text-zinc-600">
                        Không tìm thấy kỹ năng phù hợp.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Milestone Rows — flat divide-y, >= 12px text, WCAG AA contrast */}
              <div className="min-h-[528px] flex flex-col bg-white">
                {pagedEditNodes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-12 text-center text-sm text-zinc-600">
                    Không có chặng học nào phù hợp bộ lọc hiện tại.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-200 border-b border-zinc-200">
                    {pagedEditNodes.map((n) => {
                      const realIdx = editNodes.findIndex((item) => item.nodeId === n.nodeId);
                      return (
                        <div
                          key={n.nodeId}
                          className={`min-h-[66px] px-5 py-3.5 flex items-center justify-between gap-4 text-xs transition-colors ${
                            n._pruned
                              ? 'bg-zinc-50/80 opacity-65'
                              : 'bg-white hover:bg-zinc-50/70'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span
                              className={`mt-0.5 inline-flex items-center justify-center min-w-7 h-6 px-1.5 rounded-md text-xs font-semibold tabular-nums shrink-0 ${
                                n._pruned
                                  ? 'bg-zinc-200 text-zinc-700'
                                  : 'bg-blue-50 text-blue-700'
                              }`}
                            >
                              #{n.stepOrder}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-sm font-medium leading-snug line-clamp-1 ${
                                    n._pruned ? 'line-through text-zinc-600' : 'text-zinc-950'
                                  }`}
                                  title={n.skillName}
                                >
                                  <MathText text={n.skillName} />
                                </span>
                                {n.assessmentStatus === 'WEAK' && !n._pruned && (
                                  <span className="rounded-md bg-rose-50 text-rose-700 px-2 py-0.5 text-xs font-medium shrink-0">
                                    Ưu tiên
                                  </span>
                                )}
                                {n._pruned && (
                                  <span className="rounded-md bg-zinc-200 text-zinc-700 px-2 py-0.5 text-xs font-medium shrink-0">
                                    Đã ẩn
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-zinc-600 truncate mt-0.5">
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
                                className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={realIdx < 0 || realIdx >= editNodes.length - 1}
                                onClick={() => moveNode(n.nodeId, 1)}
                                title="Đẩy xuống sau"
                                className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePruneNode(n.nodeId)}
                                title={n._pruned ? 'Khôi phục chặng này' : 'Ẩn / cắt tỉa chặng này'}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                                  n._pruned
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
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
                onChange={setNodesPage}
              />
            </section>

            {/* Clean Decision Note Card */}
            <section className="rounded-xl border border-zinc-200 bg-white px-5 py-4 space-y-2">
              <label className="block space-y-2">
                <span className="text-xs font-semibold text-zinc-900">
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
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-blue-600 focus:outline-none transition-colors"
                />
              </label>
            </section>
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // SCREEN 1: FULL-WIDTH CLEAN STUDENT ROADMAP QUEUE
  // =========================================================================
  const totalQueuePages = Math.max(1, Math.ceil(filteredQueue.length / QUEUE_PAGE_SIZE));
  const currentQueuePage = Math.min(Math.max(1, queuePage), totalQueuePages);
  const queueStartIdx = (currentQueuePage - 1) * QUEUE_PAGE_SIZE;
  const queueEndIdx = Math.min(queueStartIdx + QUEUE_PAGE_SIZE, filteredQueue.length);
  const pagedQueue = filteredQueue.slice(queueStartIdx, queueEndIdx);

  return (
    <div ref={rootRef} className="space-y-5 w-full pb-12">
      {/* Flat coss-style Page Header (Matches Tab 1 & Tab 2) */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div className="space-y-1 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            {isDirector
              ? 'Phê duyệt lộ trình (Liên cơ sở)'
              : isManager
                ? 'Phê duyệt lộ trình học sinh'
                : 'Duyệt lộ trình học sinh'}
          </h1>
          <p className="text-sm text-zinc-600">
            {isDirector
              ? 'Duyệt các ca ngoại lệ được Quản lý cơ sở chuyển lên và hậu kiểm lộ trình đã kích hoạt.'
              : isManager
                ? 'Phê duyệt lộ trình của học sinh tại cơ sở để kích hoạt hoặc chuyển ngoại lệ lên Giám đốc.'
                : 'Rà soát bản nháp lộ trình sau bài đầu vào 30 câu, tinh chỉnh thứ tự chặng rồi gửi Quản lý cơ sở duyệt.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadQueue}
          disabled={queueLoading}
          className="h-9 px-3.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-zinc-600 ${queueLoading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </header>

      {/* Clean Underline Sub-Tabs + Search Bar (Matches Tab 2) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-200">
        <nav
          role="tablist"
          aria-label="Trạng thái lộ trình"
          className="flex items-center gap-1 -mb-px overflow-x-auto"
        >
          {statusTabs.map((tab) => {
            const active = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusTab(tab.key);
                  setQueuePage(1);
                }}
                className={`px-3.5 py-2.5 text-sm font-medium border-b-2 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-zinc-600 hover:text-zinc-950 hover:border-zinc-300'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-zinc-100 text-zinc-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="relative w-full lg:w-64 pb-2.5 lg:pb-1.5">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-[18px] lg:top-[18px] -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queueSearch}
            onChange={(e) => {
              setQueueSearch(e.target.value);
              setQueuePage(1);
            }}
            placeholder="Tìm theo tên học sinh..."
            className="w-full h-9 rounded-lg border border-zinc-200 bg-white pl-8 pr-7 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-blue-600 focus:outline-none transition-colors"
          />
          {queueSearch && (
            <button
              type="button"
              onClick={() => {
                setQueueSearch('');
                setQueuePage(1);
              }}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-[18px] -translate-y-1/2 p-0.5 text-zinc-500 hover:text-zinc-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {queueError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {queueError}
        </div>
      )}

      {/* Full-Width Paginated Queue List — Flat coss.com/ui Surface */}
      <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-zinc-950">
            Danh sách lộ trình{' '}
            <span className="text-sm font-medium text-zinc-600 tabular-nums">({filteredQueue.length})</span>
          </h2>
          <span className="text-xs text-zinc-600">
            Chọn một học sinh để mở trang rà soát chi tiết
          </span>
        </div>

        {queueLoading ? (
          <div className="py-16 text-center text-xs text-zinc-600">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
            Đang tải danh sách lộ trình...
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-1.5">
            <div className="text-sm font-semibold text-zinc-800">
              Chưa có lộ trình nào ở trạng thái này
            </div>
            <p className="text-xs text-zinc-600">
              Khi học sinh hoàn thành bài thi đầu vào 30 câu, bản nháp sẽ tự xuất hiện tại đây.
            </p>
          </div>
        ) : (
          <>
            <div className={`bg-white overflow-x-auto ${totalQueuePages > 1 ? 'min-h-[590px]' : ''}`}>
              <table className="w-full text-left border-collapse">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700">
                  <tr>
                    <th className="py-3 px-5 min-w-[300px]">Học sinh & Ghi chú</th>
                    <th className="py-3 px-4 text-center w-[104px]">Đầu vào</th>
                    <th className="py-3 px-4 text-center w-[104px]">Mục tiêu</th>
                    <th className="py-3 px-4 text-center w-[112px]">Chặng học</th>
                    <th className="py-3 px-4 text-right w-[124px] whitespace-nowrap">Cập nhật</th>
                    <th className="py-3 px-5 text-right w-[168px] whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {pagedQueue.map((item) => {
                    const badge = STATUS_META[item.status] || {
                      label: item.status,
                      cls: 'bg-zinc-100 text-zinc-700 border-zinc-200',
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
                        className="group bg-white hover:bg-zinc-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5 align-middle">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                              {getInitials(item.studentName)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-zinc-950 group-hover:text-blue-700 transition-colors truncate">
                                  {item.studentName}
                                </span>
                                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
                                  {badge.label}
                                </span>
                              </div>
                              {item.reviewNote && (
                                <p
                                  title={item.reviewNote}
                                  className={`text-xs flex items-center gap-1.5 max-w-xl ${
                                    needsRevision ? 'text-amber-700 font-medium' : 'text-zinc-600'
                                  }`}
                                >
                                  {needsRevision && <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                                  <span className="truncate">{item.reviewNote}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center align-middle tabular-nums">
                          {item.diagnosticCorrect != null ? (
                            <span className="text-sm font-semibold text-zinc-900">
                              {item.diagnosticCorrect}/{item.diagnosticTotal || 30}
                            </span>
                          ) : (
                            <span className="text-xs text-zinc-500">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center align-middle tabular-nums">
                          <span className="text-sm font-semibold text-blue-700">
                            {item.targetScore ?? '—'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center align-middle tabular-nums">
                          <span className="text-sm font-semibold text-zinc-900">
                            {item.activeMilestones}
                          </span>
                          <span className="text-xs text-zinc-600 ml-1">chặng</span>
                        </td>

                        <td className="py-3.5 px-4 text-right align-middle tabular-nums">
                          <div className="text-xs font-medium text-zinc-800">{updated.date}</div>
                          {updated.time && <div className="text-xs text-zinc-600 mt-0.5">{updated.time}</div>}
                        </td>

                        <td className="py-3.5 px-5 text-right align-middle whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDetail(item.roadmapId);
                            }}
                            className="h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white text-xs font-medium text-zinc-800 whitespace-nowrap transition-colors cursor-pointer"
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
              onChange={setQueuePage}
            />
          </>
        )}
      </section>
    </div>
  );
}
