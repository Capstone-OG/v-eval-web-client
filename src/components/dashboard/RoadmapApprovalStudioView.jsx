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

const formatDate = (val) => (val ? new Date(val).toLocaleString('vi-VN') : '—');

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
      className="px-5 py-3 border-t border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3"
    >
      <span className="text-xs text-slate-500 tabular-nums">
        Hiển thị <strong className="font-semibold text-slate-800">{startIdx + 1}–{endIdx}</strong> / {totalItems} {unitLabel}
      </span>

      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onChange(currentPage - 1)}
          aria-label="Trang trước"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {getPaginationTokens(currentPage, totalPages).map((token) =>
          typeof token === 'string' ? (
            <span key={token} className="w-7 text-center text-xs text-slate-400 select-none">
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
                  ? 'border-slate-900 bg-slate-900 text-white shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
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
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
      <div ref={rootRef} className="space-y-4 animate-fade-in">
        {/* Top Action & Context Header */}
        <section className="rounded-2xl border border-slate-200/90 bg-white px-4 sm:px-5 py-4 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleBackToQueue}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">
                    {selectedQueueItem?.studentName || 'Lộ trình học sinh'}
                  </h1>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge.cls}`}>
                    {statusBadge.label}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                  {selectedQueueItem?.diagnosticCorrect != null && (
                    <span>
                      Đầu vào{' '}
                      <strong className="font-semibold text-slate-800">
                        {selectedQueueItem.diagnosticCorrect}/{selectedQueueItem.diagnosticTotal || 30} câu
                      </strong>
                    </span>
                  )}
                  <span>
                    Đang bật <strong className="font-semibold text-emerald-700">{activeNodeCount}</strong>
                  </span>
                  <span>
                    Đã ẩn <strong className="font-semibold text-slate-700">{prunedNodeCount}</strong>
                  </span>
                  {detail?.completedMilestones != null && (
                    <span>
                      Hoàn thành <strong className="font-semibold text-blue-700">{detail.completedMilestones}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Target Score + Primary Actions always within reach */}
            {!detailLoading && detail && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canTeacherEdit ? (
                  <>
                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-600">
                      <span>Mục tiêu</span>
                      <input
                        type="number"
                        min={400}
                        max={1200}
                        step={10}
                        value={editTargetScore}
                        onChange={(e) => setEditTargetScore(e.target.value)}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs font-black text-blue-700 tabular-nums focus:border-blue-500 focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleTeacherSave(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu nháp</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleTeacherSave(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{actionBusy ? 'Đang gửi...' : 'Gửi Quản lý cơ sở duyệt'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 tabular-nums">
                      Mục tiêu <strong className="font-black text-blue-700">{detail.targetScore ?? selectedQueueItem?.targetScore ?? '—'}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleApproverDecision({ approve: false })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Trả lại GV sửa</span>
                    </button>
                    {isManager && detail.status !== 'PENDING_DIRECTOR_APPROVAL' && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => handleApproverDecision({ escalateToDirector: true })}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 px-3.5 py-2 text-xs font-bold text-indigo-700 cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Chuyển Giám đốc</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleApproverDecision({ approve: true })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{actionBusy ? 'Đang xử lý...' : 'Phê duyệt & Kích hoạt'}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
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
          <div className="rounded-2xl border border-slate-200/90 bg-white py-20 text-center text-xs text-slate-500">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
            Đang tải chi tiết lộ trình...
          </div>
        ) : !detail ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white py-16 text-center text-xs text-slate-500">
            Không tìm thấy dữ liệu lộ trình.
          </div>
        ) : (
          <>
            {/* Separated Revision Request Banner (when Manager/Director returned roadmap to Teacher) */}
            {revisionFeedback && (
              <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Phản hồi yêu cầu chỉnh sửa: </span>
                  <span>{revisionFeedback}</span>
                </div>
              </div>
            )}

            {/* Teacher Note visible to Manager/Director */}
            {isApprover && detail.prunedReason && (
              <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 px-4 py-3 text-xs text-slate-800">
                <span className="font-bold text-blue-800">Ghi chú từ Giảng viên: </span>
                <span>{detail.prunedReason}</span>
              </div>
            )}

            {/* Full-Width Paginated Milestone List Card */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              {/* List Header Toolbar */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Danh sách chặng học
                    <span className="ml-1.5 text-sm font-bold text-slate-500 tabular-nums">
                      ({editNodes.length})
                    </span>
                  </h2>

                  <div className="inline-flex items-center rounded-xl bg-slate-100/90 p-0.5 text-xs">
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
                        className={`rounded-lg px-2.5 py-1 font-medium transition-all cursor-pointer ${
                          nodeFilter === f.id
                            ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={nodeSearch}
                      onChange={(e) => {
                        setNodeSearch(e.target.value);
                        setNodesPage(1);
                      }}
                      placeholder="Lọc nhanh chặng / môn..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-400 focus:outline-none transition-colors"
                    />
                    {nodeSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setNodeSearch('');
                          setNodesPage(1);
                        }}
                        aria-label="Xóa từ khóa"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {canTeacherEdit && (
                    <button
                      type="button"
                      onClick={() => setSkillPickerOpen((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        skillPickerOpen
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-blue-200 bg-blue-50/60 text-blue-700 hover:bg-blue-100'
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
                <div className="px-4 sm:px-5 py-2.5 bg-emerald-50/50 border-b border-emerald-100 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-emerald-800">Sẽ thêm khi lưu:</span>
                  {pendingAddSkillIds.map((sid) => {
                    const sk = curriculumById.get(sid);
                    return (
                      <span
                        key={sid}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                      >
                        <span className="max-w-[220px] truncate">{sk?.skillName || sid}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAddSkillIds((prev) => prev.filter((id) => id !== sid))
                          }
                          aria-label="Bỏ kỹ năng này"
                          className="text-emerald-500 hover:text-rose-600 cursor-pointer"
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
                <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={skillSearch}
                        onChange={(e) => setSkillSearch(e.target.value)}
                        placeholder="Tìm kỹ năng / dạng bài trong khung SGK để thêm..."
                        className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSkillPickerOpen(false)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {availableSkillsToAdd.map((sk) => (
                      <div key={sk.skillId} className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">{sk.skillName}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {[sk.domainName, sk.chapterName].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPendingAddSkillIds((prev) => [...prev, sk.skillId])}
                          className="shrink-0 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-600 hover:text-white hover:border-blue-600 text-blue-700 px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          + Thêm
                        </button>
                      </div>
                    ))}
                    {availableSkillsToAdd.length === 0 && (
                      <div className="py-4 text-center text-xs text-slate-400">
                        Không tìm thấy kỹ năng phù hợp.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Milestone Rows — airy open rows with crisp visible dividers and fixed min-height */}
              <div className="min-h-[528px] flex flex-col bg-white">
                {pagedEditNodes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-12 text-center text-xs text-slate-500">
                    Không có chặng học nào phù hợp bộ lọc hiện tại.
                  </div>
                ) : (
                  <div className="divide-y-[1.5px] divide-slate-300 border-b-[1.5px] border-slate-300">
                    {pagedEditNodes.map((n) => {
                      const realIdx = editNodes.findIndex((item) => item.nodeId === n.nodeId);
                      return (
                        <div
                          key={n.nodeId}
                          className={`min-h-[66px] px-5 py-3.5 flex items-center justify-between gap-4 text-xs transition-colors ${
                            n._pruned
                              ? 'bg-slate-50/90 opacity-60'
                              : 'bg-white even:bg-slate-50/35 hover:bg-blue-50/35'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span
                              className={`mt-0.5 inline-flex items-center justify-center min-w-7 h-6 px-1.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                                n._pruned
                                  ? 'bg-slate-200/80 text-slate-500'
                                  : 'bg-blue-50 text-blue-700'
                              }`}
                            >
                              #{n.stepOrder}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-[13.5px] font-semibold leading-snug line-clamp-1 ${
                                    n._pruned ? 'line-through text-slate-500' : 'text-slate-900'
                                  }`}
                                  title={n.skillName}
                                >
                                  {n.skillName}
                                </span>
                                {n.assessmentStatus === 'WEAK' && !n._pruned && (
                                  <span className="rounded-md bg-rose-50 text-rose-600 px-1.5 py-0.5 text-[10px] font-bold shrink-0">
                                    Ưu tiên
                                  </span>
                                )}
                                {n._pruned && (
                                  <span className="rounded-md bg-slate-200 text-slate-600 px-1.5 py-0.5 text-[10px] font-semibold shrink-0">
                                    Đã ẩn
                                  </span>
                                )}
                              </div>
                              <div className="text-[11.5px] text-slate-400 truncate mt-0.5">
                                {[n.subjectName, n.chapterName].filter(Boolean).join(' · ') || n.domainName}
                              </div>
                            </div>
                          </div>

                          {canTeacherEdit && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={realIdx <= 0}
                                onClick={() => moveNode(n.nodeId, -1)}
                                title="Đưa lên ưu tiên trước"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={realIdx < 0 || realIdx >= editNodes.length - 1}
                                onClick={() => moveNode(n.nodeId, 1)}
                                title="Đẩy xuống sau"
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePruneNode(n.nodeId)}
                                title={n._pruned ? 'Khôi phục chặng này' : 'Ẩn / cắt tỉa chặng này'}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                                  n._pruned
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
                                }`}
                              >
                                {n._pruned ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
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

            {/* Clean Minimal Pedagogical / Decision Note Card */}
            <section className="rounded-2xl border border-slate-200/90 bg-white px-4 sm:px-5 py-4 shadow-xs space-y-2">
              <label className="block space-y-2">
                <span className="text-xs font-bold text-slate-800">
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
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-400 focus:outline-none transition-colors"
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
    <div ref={rootRef} className="space-y-4 animate-fade-in">
      {/* Compact Header & Toolbar Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white px-4 sm:px-5 py-4 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${
                isDirector
                  ? 'bg-indigo-600'
                  : isManager
                    ? 'bg-blue-600'
                    : 'bg-blue-600'
              }`}
            >
              {isApprover ? <ShieldCheck className="w-5 h-5" /> : <ClipboardCheck className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate">
                {isDirector
                  ? 'Phê duyệt lộ trình (Liên cơ sở)'
                  : isManager
                    ? 'Phê duyệt lộ trình học sinh'
                    : 'Duyệt lộ trình học sinh'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {isDirector
                  ? 'Duyệt các ca ngoại lệ được Quản lý cơ sở chuyển lên và hậu kiểm lộ trình đã kích hoạt.'
                  : isManager
                    ? 'Phê duyệt lộ trình của học sinh tại cơ sở để kích hoạt hoặc chuyển ngoại lệ lên Giám đốc.'
                    : 'Rà soát bản nháp lộ trình sau bài đầu vào 30 câu, tinh chỉnh thứ tự chặng rồi gửi Quản lý cơ sở duyệt.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadQueue}
            disabled={queueLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {/* Status Tabs (Blue Theme) + Search */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Trạng thái lộ trình"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-blue-200/80 bg-blue-50/70 p-1"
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
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white font-bold shadow-sm shadow-blue-600/20'
                      : 'text-blue-900/70 font-semibold hover:bg-white/70 hover:text-blue-700'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-blue-700 border border-blue-200/70'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queueSearch}
              onChange={(e) => {
                setQueueSearch(e.target.value);
                setQueuePage(1);
              }}
              placeholder="Tìm theo tên học sinh..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-7 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-400 focus:outline-none transition-colors"
            />
            {queueSearch && (
              <button
                type="button"
                onClick={() => {
                  setQueueSearch('');
                  setQueuePage(1);
                }}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {queueError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {queueError}
        </div>
      )}

      {/* Full-Width Paginated Queue List — airy open rows with crisp dividers (no box-in-box) */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b-[1.5px] border-slate-300 bg-slate-50/60 flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
            Danh sách lộ trình{' '}
            <span className="text-sm font-bold text-slate-500 tabular-nums">({filteredQueue.length})</span>
          </h2>
          <span className="text-xs text-slate-500">
            Chọn một học sinh để mở trang rà soát chi tiết
          </span>
        </div>

        {queueLoading ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
            Đang tải danh sách lộ trình...
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-1.5">
            <div className="text-sm font-bold text-slate-700">
              Chưa có lộ trình nào ở trạng thái này
            </div>
            <p className="text-xs text-slate-500">
              Khi học sinh hoàn thành bài thi đầu vào 30 câu, bản nháp sẽ tự xuất hiện tại đây.
            </p>
          </div>
        ) : (
          <>
            <div className={`bg-white flex flex-col ${totalQueuePages > 1 ? 'min-h-[640px]' : ''}`}>
              <div className="divide-y-[1.5px] divide-slate-300 border-b-[1.5px] border-slate-300">
              {pagedQueue.map((item) => {
                const badge = STATUS_META[item.status] || {
                  label: item.status,
                  cls: 'bg-slate-100 text-slate-700 border-slate-200',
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

                return (
                  <div
                    key={item.roadmapId}
                    onClick={() => handleOpenDetail(item.roadmapId)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenDetail(item.roadmapId);
                      }
                    }}
                    className="group px-5 py-4 bg-white even:bg-slate-50/40 hover:bg-blue-50/40 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(item.studentName)}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-[15px] font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                            {item.studentName}
                          </h3>
                          <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                          {item.diagnosticCorrect != null && (
                            <span>
                              Đầu vào{' '}
                              <strong className="font-semibold text-slate-700">
                                {item.diagnosticCorrect}/{item.diagnosticTotal || 30} câu
                              </strong>
                            </span>
                          )}
                          <span className="text-slate-300">·</span>
                          <span>
                            Mục tiêu <strong className="font-semibold text-blue-700">{item.targetScore}</strong>
                          </span>
                          <span className="text-slate-300">·</span>
                          <span>
                            <strong className="font-semibold text-emerald-700">{item.activeMilestones}</strong> chặng
                          </span>
                          <span className="text-slate-300 hidden sm:inline">·</span>
                          <span className="text-slate-400">
                            {formatDate(item.updatedAt)}
                          </span>
                        </div>

                        {item.reviewNote && (
                          <p
                            className={`text-xs truncate max-w-2xl pt-0.5 flex items-center gap-1.5 ${
                              needsRevision ? 'text-amber-700 font-medium' : 'text-slate-400'
                            }`}
                          >
                            {needsRevision && <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                            <span className="truncate">{item.reviewNote}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetail(item.roadmapId);
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer self-start sm:self-center"
                    >
                      <span>{actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
              </div>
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
