import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  FlaskConical,
  GitBranch,
  Globe2,
  HelpCircle,
  Languages,
  Loader2,
  Lock,
  Maximize2,
  MousePointerClick,
  Play,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import { renderKatexHtml } from '../../../components/common/MathText';

// Featherweight inline KaTeX renderer (zero overhead when text has no LaTeX delimiters!)
function InlineMathLabel({ text = '' }) {
  const str = String(text || '');
  if (!str.includes('$') && !str.includes('\\(')) {
    return str;
  }
  const parts = str.split(/(\$[^$]+\$|\\\([^)]+\\\))/g);
  return parts.map((part, i) => {
    if ((part.startsWith('$') && part.endsWith('$') && part.length > 2) || (part.startsWith('\\(') && part.endsWith('\\)'))) {
      const expr = part.startsWith('$') ? part.slice(1, -1) : part.slice(2, -2);
      const html = renderKatexHtml(expr, false);
      if (html) {
        return <span key={i} className="inline-block align-baseline" dangerouslySetInnerHTML={{ __html: html }} />;
      }
    }
    return <span key={i}>{part}</span>;
  });
}

const DOMAIN_GROUPS = [
  {
    key: 'MATH',
    label: 'Toán & Tư duy Logic',
    shortLabel: 'Toán học',
    icon: Calculator,
    accent: '#2F6FA8',
    softBg: 'bg-[#EEF6FD]',
    softText: 'text-[#265C8C]',
    softBorder: 'border-[#B9D8F4]',
    activePill: 'bg-[#2F6FA8] text-[#FFFDF8] shadow-xs',
    dot: 'bg-[#2F6FA8]'
  },
  {
    key: 'LANG',
    label: 'Sử dụng Ngôn ngữ',
    shortLabel: 'Ngôn ngữ',
    icon: Languages,
    accent: '#BD8626',
    softBg: 'bg-[#FFF8DD]',
    softText: 'text-[#8C5F13]',
    softBorder: 'border-[#F2DA89]',
    activePill: 'bg-[#B37E20] text-[#FFFDF8] shadow-xs',
    dot: 'bg-[#BD8626]'
  },
  {
    key: 'NAT_SCI',
    label: 'Khoa học Tự nhiên',
    shortLabel: 'KHTN',
    icon: FlaskConical,
    accent: '#357A5A',
    softBg: 'bg-[#ECF6F0]',
    softText: 'text-[#296348]',
    softBorder: 'border-[#B2DEC3]',
    activePill: 'bg-[#357A5A] text-[#FFFDF8] shadow-xs',
    dot: 'bg-[#357A5A]'
  },
  {
    key: 'SOC_SCI',
    label: 'Khoa học Xã hội',
    shortLabel: 'KHXH',
    icon: Globe2,
    accent: '#C45A4C',
    softBg: 'bg-[#FDF1ED]',
    softText: 'text-[#A5493D]',
    softBorder: 'border-[#F2C0B3]',
    activePill: 'bg-[#C45A4C] text-[#FFFDF8] shadow-xs',
    dot: 'bg-[#C45A4C]'
  }
];

const PLAR_STEPS_META = [
  { key: 'PREVIEW', label: 'Preview', desc: 'Khởi động & kiểm tra nhanh đầu chặng' },
  { key: 'LEARN', label: 'Learn', desc: 'Nắm lý thuyết trọng tâm & ví dụ mẫu' },
  { key: 'APPLY', label: 'Apply', desc: 'Luyện tập thích ứng theo năng lực' },
  { key: 'REFLECT', label: 'Reflect', desc: 'Chốt chặng & xác thực độ thành thạo' }
];

const cleanSkillTitle = (name = '', lessonName = '') => {
  let s = String(name || '').replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-•]\s*/i, '').trim();
  if (lessonName) {
    const coreLesson = String(lessonName)
      .replace(/^(Bài|Chủ đề|Tiết)\s*\d+\s*[:.\-•]\s*/i, '')
      .trim();
    if (coreLesson.length >= 8) {
      const escaped = coreLesson.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Chỉ lược tên bài học khi nó nằm trong ngoặc đơn (...) hoặc sau dấu : / – / — (không cắt mất tân ngữ sau chữ "của ...")
      s = s
        .replace(new RegExp(`\\s*\\(${escaped}[^)]*\\)\\s*$`, 'i'), '')
        .replace(new RegExp(`\\s*[:\\-–—]\\s*${escaped}.*$`, 'i'), '')
        .trim();
      const prefix = coreLesson.slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (prefix.length >= 12) {
        s = s
          .replace(new RegExp(`\\s*\\(${prefix}[^)]*\\)?\\s*$`, 'i'), '')
          .replace(new RegExp(`\\s*[:\\-–—]\\s*${prefix}.*$`, 'i'), '')
          .trim();
      }
    }
  }
  return s || String(name || '').trim();
};

const formatShortLessonContext = (lessonName = '', cleanedTitle = '') => {
  const core = String(lessonName || '')
    .replace(/^(Bài|Chủ đề|Tiết)\s*\d+\s*[:.\-•]\s*/i, '')
    .trim();
  if (!core) return '';
  const normTitle = String(cleanedTitle || '').toLowerCase();
  const normCore = core.toLowerCase();
  if (normTitle.includes(normCore) || (normCore.length >= 16 && normTitle.includes(normCore.slice(0, 16)))) {
    return '';
  }
  return core;
};

const formatChapterUnlockReason = (ch, parents = []) => {
  if (!ch || ch.status !== 'IN_PROGRESS') return null;
  if (parents.length === 0) {
    return 'Chương mở đầu nhánh — tự động mở khóa';
  }
  const allParentsDone = parents.every((p) => p.data?.status === 'COMPLETED');
  if (allParentsDone) {
    const names = parents.map((p) => p.data?.chapterName).filter(Boolean).slice(0, 2);
    return `Đã mở · Hoàn thành tiên quyết: ${names.join(', ')}`;
  }
  // Adaptive Bypass (mở trước khi chương tiên quyết hoàn thành)
  if (ch.completedSkills > 0 && ch.prioritySkills > 0) {
    return `Mở đặc cách · Đã đạt ${ch.completedSkills}/${ch.totalSkills} từ đánh giá & thuộc nhánh ưu tiên`;
  }
  if (ch.completedSkills > 0) {
    return `Mở đặc cách · Đã đạt ${ch.completedSkills}/${ch.totalSkills} từ bài đánh giá năng lực`;
  }
  if (ch.prioritySkills > 0 || ch.inRoadmapSkills > 0) {
    return 'Mở đặc cách · Thuộc nhánh ưu tiên từ bài đánh giá đầu vào';
  }
  return 'Mở đặc cách · Đã có tiến độ học trong chương';
};

const formatSkillUnlockReason = (sk, lessonName = '', skillsInScope = []) => {
  if (!sk || sk.status !== 'IN_PROGRESS') return null;
  const pct = Math.round(Number(sk.masteryPlt || 0) * 100);
  const doneParentNames = (sk.prerequisiteSkillIds || [])
    .map((pid) => skillsInScope.find((x) => x.skillId === pid))
    .filter((p) => p && p.status === 'COMPLETED')
    .map((p) => cleanSkillTitle(p.name, lessonName))
    .filter(Boolean);

  if (doneParentNames.length > 0) {
    return `Đã mở · Đã đạt tiên quyết: ${doneParentNames.slice(0, 2).join(', ')}`;
  }
  if (pct > 0) {
    return `Đã mở · Đã đánh giá đạt ${pct}% (cần ≥85% để hoàn thành)`;
  }
  if (String(sk.sourceType || '').toUpperCase() === 'REMEDIAL') {
    return 'Đã mở · Chặng bổ sung củng cố nền tảng khi sai 3 câu liên tiếp';
  }
  if (sk.isPrescriptionBoost || String(sk.sourceType || '').toUpperCase() === 'PRESCRIPTION') {
    return 'Đã mở · Chặng ưu tiên được bổ sung từ Toa bù điểm';
  }
  if (sk.priorityRole === 'CORE') {
    return 'Đã mở · Kỹ năng ưu tiên cần cải thiện từ bài đánh giá';
  }
  if (sk.priorityRole === 'PREREQ') {
    return 'Đã mở · Nền tảng tiên quyết cho kỹ năng ưu tiên';
  }
  return 'Đã mở · Kỹ năng nền tảng mở đầu bài';
};

const formatConciseLockHint = (sk, lessonName = '', skillsInScope = []) => {
  // 1. Prefer structured prerequisiteSkillNames or resolve IDs from local skillsInScope
  let names = Array.isArray(sk?.prerequisiteSkillNames) && sk.prerequisiteSkillNames.length > 0
    ? sk.prerequisiteSkillNames
    : (sk?.prerequisiteSkillIds || [])
        .map((pid) => skillsInScope.find((x) => x.skillId === pid)?.name)
        .filter(Boolean);

  if (names.length > 0) {
    const cleaned = names.map((n) => cleanSkillTitle(n, lessonName)).filter(Boolean);
    if (cleaned.length > 0) {
      return `Cần đạt ≥85%: ${cleaned.join(', ')}`;
    }
  }

  // 2. Clean legacy verbose unlockReason strings if backend hasn't restarted yet
  const raw = String(sk?.unlockReason || '').trim();
  if (!raw) return 'Đang khóa theo thứ tự lộ trình';
  if (/chương/i.test(raw)) return 'Cần hoàn thành chương trước';
  const stripped = raw
    .replace(/^Cần hoàn thành kỹ năng tiên quyết:\s*/i, '')
    .replace(/^Cần đạt ≥85%:\s*/i, '')
    .replace(/\s*\(đạt BKT\s*≥\s*85%\)\s*trước khi mở khóa\.?$/i, '')
    .trim();
  return stripped ? `Cần đạt ≥85%: ${cleanSkillTitle(stripped, lessonName)}` : 'Đang khóa theo thứ tự lộ trình';
};

const resolvePlarStepIndex = (status, currentPlarStep) => {
  if (status === 'COMPLETED') return 4;
  const s = String(currentPlarStep || '').toUpperCase();
  if (s === 'COMPLETED') return 4;
  if (s === 'REFLECT') return 3;
  if (s === 'APPLY' || s === 'REMEDIAL') return 2;
  if (s === 'LEARN') return 1;
  if (s === 'PREVIEW') return 0;
  return status === 'IN_PROGRESS' ? 0 : -1;
};

const classifyDomainFallback = (node) => {
  const code = String(node?.domainCode || '').trim().toUpperCase();
  if (code === 'DOM_SOC_SCI') return 'SOC_SCI';
  if (code === 'DOM_NAT_SCI') return 'NAT_SCI';
  if (code === 'DOM_LANG') return 'LANG';
  if (code === 'DOM_MATH') return 'MATH';
  const raw = `${node?.domainName || ''} ${node?.subjectName || ''}`.toLowerCase();
  if (raw.includes('ngôn ngữ') || raw.includes('ngữ văn') || raw.includes('tiếng anh') || raw.includes('tiếng việt')) return 'LANG';
  if (raw.includes('vật lý') || raw.includes('hóa học') || raw.includes('sinh học') || raw.includes('tự nhiên')) return 'NAT_SCI';
  if (raw.includes('lịch sử') || raw.includes('địa lý') || raw.includes('địa lí') || raw.includes('kinh tế') || raw.includes('xã hội')) return 'SOC_SCI';
  return 'MATH';
};

const buildFallbackPayload = (nodes, activeDomain, mode) => {
  const buckets = { MATH: [], LANG: [], NAT_SCI: [], SOC_SCI: [] };
  nodes.forEach((n) => buckets[classifyDomainFallback(n)].push(n));

  const domainSummaries = DOMAIN_GROUPS.map((g) => {
    const list = buckets[g.key] || [];
    const comp = list.filter((n) => n._fsmStatus === 'COMPLETED').length;
    const prog = list.filter((n) => n._fsmStatus === 'IN_PROGRESS').length;
    return {
      domainKey: g.key,
      label: g.label,
      totalSkills: list.length,
      completedSkills: comp,
      inProgressSkills: prog,
      inRoadmapSkills: list.length,
      chapterCount: new Set(list.map((n) => n.chapterName || 'Chuyên đề')).size,
      completionPct: list.length > 0 ? Math.round((comp * 100) / list.length) : 0
    };
  });

  const dom = activeDomain || DOMAIN_GROUPS.find((g) => buckets[g.key].length > 0)?.key || 'MATH';
  const list = [...(buckets[dom] || [])].sort((a, b) => (a.stepOrder || 0) - (b.stepOrder || 0));

  const skillNodes = list.map((n, idx) => ({
    skillId: n.skillId || n.nodeId,
    roadmapNodeId: n.nodeId,
    stepOrder: n.stepOrder || idx + 1,
    name: n.skillName,
    domainKey: dom,
    subjectName: n.subjectName || dom,
    gradeLevel: n._gradeLevel || 0,
    chapterKey: `${dom}::${n.chapterName || 'Chuyên đề'}`,
    chapterName: n.chapterName || 'Chuyên đề tổng hợp',
    lessonName: n.lessonName || '',
    topoLayer: idx + 1,
    masteryPlt: Number(n.masteryPlt || 0),
    status: n._fsmStatus || (idx === 0 ? 'IN_PROGRESS' : 'LOCKED'),
    inRoadmap: true,
    isPruned: Boolean(n.isPruned),
    currentPlarStep: n.currentPlarStep || null,
    questionCount: 0,
    hasMaterial: true,
    prerequisiteSkillIds: idx > 0 ? [list[idx - 1].skillId || list[idx - 1].nodeId] : [],
    dependentSkillIds: idx < list.length - 1 ? [list[idx + 1].skillId || list[idx + 1].nodeId] : [],
    unlockReason:
      n._fsmStatus === 'COMPLETED'
        ? `Đạt độ thành thạo ${Math.round(Number(n.masteryPlt || 0) * 100)}%.`
        : idx === 0
          ? 'Đã mở khóa'
          : 'Cần hoàn thành kỹ năng tiên quyết (≥ 85%).'
  }));

  const skillEdges = skillNodes.slice(1).map((sn, i) => ({
    sourceSkillId: skillNodes[i].skillId,
    targetSkillId: sn.skillId,
    edgeType: 'TOPO_SEQUENCE'
  }));

  return {
    mode: mode || 'personal',
    activeDomain: dom,
    activeChapterKey: null,
    totalCurriculumSkills: nodes.length,
    totalPrerequisiteEdges: skillEdges.length,
    isAcyclic: true,
    detectedCycleCount: 0,
    domainSummaries,
    chapters: [],
    skillNodes,
    skillEdges,
    _isFallback: true
  };
};

// Compact SVG Circular Progress Ring for Inspector
function MasteryRing({ value = 0, color = '#357A5A', size = 44, stroke = 4 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 350ms ease' }}
        />
      </svg>
      <span className="absolute text-[10px] font-black tabular-nums text-slate-900">{clamped}%</span>
    </div>
  );
}

const NODE_W = 224;
const NODE_H = 96;
const CHAPTER_W = 228;
const CHAPTER_H = 84;
const ROOT_W = 166;
const ROOT_H = 64;
const LAYER_GAP = 68;
const ROW_GAP = 20;
const CANVAS_PAD = 40;

const mapDomainCodeToDagKey = (code) => {
  const norm = String(code || '').trim().toUpperCase();
  if (norm === 'DOM_MATH' || norm === 'MATH') return 'MATH';
  if (norm === 'DOM_LANG' || norm === 'LANG') return 'LANG';
  if (norm === 'DOM_NAT_SCI' || norm === 'NAT_SCI') return 'NAT_SCI';
  if (norm === 'DOM_SOC_SCI' || norm === 'SOC_SCI') return 'SOC_SCI';
  return null;
};

export default function RoadmapDagSkillTree({
  nodes = [],
  studentId = null,
  selectedNodeId = null,
  dagFocus = null,
  onSelectNode,
  onStudySkill,
  searchQuery = '',
  selectedGradeFilter = 0
}) {
  const openSkillForStudy = useCallback((sk) => {
    if (!sk) return;
    if (sk.roadmapNodeId) {
      onSelectNode?.(sk.roadmapNodeId);
    } else if (onStudySkill) {
      onStudySkill(sk);
    }
  }, [onSelectNode, onStudySkill]);
  const [dagMode, setDagMode] = useState(() => (dagFocus?.ts ? 'personal' : 'curriculum'));
  const [activeDomain, setActiveDomain] = useState(() => mapDomainCodeToDagKey(dagFocus?.domainCode) || 'MATH');
  const [activeChapterKey, setActiveChapterKey] = useState(null);
  const [dagReloadTick, setDagReloadTick] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onUpdated = () => setDagReloadTick((t) => t + 1);
    window.addEventListener('veval:flow6-updated', onUpdated);
    return () => window.removeEventListener('veval:flow6-updated', onUpdated);
  }, []);
  const [dagData, setDagData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendFallback, setBackendFallback] = useState(false);

  const [inspectedId, setInspectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const pendingFocusRef = useRef(dagFocus?.ts ? { skillId: dagFocus.skillId, nodeId: dagFocus.nodeId } : null);

  useEffect(() => {
    if (!dagFocus?.ts) return;
    setDagMode('personal');
    setActiveChapterKey(null);
    const mappedDomain = mapDomainCodeToDagKey(dagFocus.domainCode);
    if (mappedDomain) {
      setActiveDomain(mappedDomain);
    }
    pendingFocusRef.current = { skillId: dagFocus.skillId, nodeId: dagFocus.nodeId };
    setDagReloadTick((t) => t + 1);
  }, [dagFocus?.ts, dagFocus?.domainCode, dagFocus?.skillId, dagFocus?.nodeId]);

  // Lazy-fetched skills inside the currently selected Chapter (so Level 1 Inspector shows ALL real skills grouped by Lesson!)
  const [chapterSkillsPreview, setChapterSkillsPreview] = useState({ key: null, loading: false, items: [] });
  const [collapsedLessons, setCollapsedLessons] = useState({});
  const [expandedSkillId, setExpandedSkillId] = useState(null);

  // Interactive Camera: Default 100% zoom + Scroll-wheel cursor zoom + Right-click drag pan + Left-click select
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const [isRightDragging, setIsRightDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const viewportRef = useRef(null);
  const cameraRef = useRef({ zoom: 1, pan: { x: 24, y: 24 } });
  cameraRef.current = { zoom, pan };

  // Fetch lazy DAG slice from Backend
  useEffect(() => {
    let cancelled = false;
    const loadDag = async () => {
      setLoading(true);
      try {
        const res = await practiceService.getMyRoadmapDag({
          studentId,
          domain: activeDomain,
          chapterKey: dagMode === 'curriculum' ? activeChapterKey : null,
          mode: dagMode,
          forceRefresh: dagReloadTick > 0 || Boolean(pendingFocusRef.current)
        });
        if (cancelled) return;
        setDagData(res);
        setBackendFallback(false);
        if (!activeDomain && res?.activeDomain) {
          setActiveDomain(res.activeDomain);
        }
      } catch {
        if (cancelled) return;
        const fb = buildFallbackPayload(nodes, activeDomain, 'personal');
        setDagData(fb);
        setBackendFallback(true);
        if (!activeDomain) setActiveDomain(fb.activeDomain);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadDag();
    return () => { cancelled = true; };
  }, [studentId, activeDomain, activeChapterKey, dagMode, nodes, dagReloadTick]);

  const effectiveDomain = activeDomain || dagData?.activeDomain || 'MATH';
  const currentDomainMeta = DOMAIN_GROUPS.find((g) => g.key === effectiveDomain) || DOMAIN_GROUPS[0];
  const isChapterOverview = dagMode === 'curriculum' && !activeChapterKey && !backendFallback;

  // Reset lesson accordion & expanded skill when switching inspected chapter
  useEffect(() => {
    setCollapsedLessons({});
    setExpandedSkillId(null);
  }, [inspectedId]);

  // Fetch real skills inside the inspected Chapter right in the Inspector panel!
  useEffect(() => {
    if (!isChapterOverview || !inspectedId) {
      return;
    }
    let cancelled = false;
    setChapterSkillsPreview((prev) => (prev.key === inspectedId ? prev : { key: inspectedId, loading: true, items: [] }));
    practiceService
      .getMyRoadmapDag({
        studentId,
        domain: effectiveDomain,
        chapterKey: inspectedId,
        mode: 'curriculum'
      })
      .then((res) => {
        if (cancelled) return;
        setChapterSkillsPreview({
          key: inspectedId,
          loading: false,
          items: res?.skillNodes || []
        });
      })
      .catch(() => {
        if (cancelled) return;
        setChapterSkillsPreview({ key: inspectedId, loading: false, items: [] });
      });
    return () => { cancelled = true; };
  }, [isChapterOverview, inspectedId, studentId, effectiveDomain]);

  // Native non-passive wheel listener for smooth cursor-centered zoom directly over the DAG!
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-dag-inspector]')) {
        return;
      }
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      const { zoom: oldZoom, pan: oldPan } = cameraRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      const nextZoom = Math.max(0.4, Math.min(1.6, Number((oldZoom * factor).toFixed(3))));
      if (nextZoom === oldZoom) return;

      // Keep the point under the mouse cursor stationary during zoom!
      const worldX = (pointerX - oldPan.x) / oldZoom;
      const worldY = (pointerY - oldPan.y) / oldZoom;
      const nextPanX = pointerX - worldX * nextZoom;
      const nextPanY = pointerY - worldY * nextZoom;

      setZoom(nextZoom);
      setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Global mousemove/mouseup while right-click dragging so panning feels silky even outside viewport edges
  useEffect(() => {
    if (!isRightDragging) return;
    const onMove = (e) => {
      setPan({
        x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
        y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y)
      });
    };
    const onUp = () => setIsRightDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isRightDragging]);

  const handleViewportMouseDown = (e) => {
    // Right-click (button 2) or Middle-click (button 1) => Pan canvas!
    if (e.button === 2 || e.button === 1) {
      e.preventDefault();
      setIsRightDragging(true);
      dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    }
  };

  const visibleChapters = useMemo(() => {
    const raw = dagData?.chapters || [];
    const q = searchQuery.trim().toLowerCase();
    return raw.filter((ch) => {
      if (selectedGradeFilter > 0 && ch.gradeLevel !== selectedGradeFilter) return false;
      if (q) {
        const hay = `${ch.chapterName} ${ch.subjectName} Lớp ${ch.gradeLevel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dagData?.chapters, searchQuery, selectedGradeFilter]);

  const visibleSkills = useMemo(() => {
    const raw = [...(dagData?.skillNodes || [])];

    // Bảo vệ hiển thị trên chế độ Cá nhân: kể cả khi Backend chưa restart bản mới,
    // vẫn hợp nhất đầy đủ các node ĐÃ HOÀN THÀNH của đúng miền từ danh sách nodes để không bao giờ bị biến mất sau khi học xong!
    if (dagMode === 'personal') {
      const existingIds = new Set(raw.map((s) => String(s.skillId || '').toLowerCase()));
      nodes.forEach((n) => {
        if (n._fsmStatus !== 'COMPLETED') return;
        const domKey = classifyDomainFallback(n);
        if (domKey !== effectiveDomain) return;
        const sid = String(n.skillId || n.nodeId || '').toLowerCase();
        if (!sid || existingIds.has(sid)) return;
        existingIds.add(sid);
        raw.push({
          skillId: n.skillId || n.nodeId,
          roadmapNodeId: n.nodeId,
          stepOrder: n.stepOrder || 0,
          name: n.skillName || 'Kỹ năng đã hoàn thành',
          domainKey: domKey,
          subjectName: n.subjectName || domKey,
          gradeLevel: n._gradeLevel || Number(n.gradeLevel || 0),
          chapterKey: `${domKey}::${n.subjectName || domKey}::${n._gradeLevel || 0}::${n.chapterName || 'Chuyên đề'}`,
          chapterName: n.chapterName || 'Chuyên đề tổng hợp',
          lessonName: n.lessonName || '',
          topoLayer: 1,
          masteryPlt: Math.max(0.85, Number(n.masteryPlt || 0.85)),
          status: 'COMPLETED',
          inRoadmap: true,
          isPruned: Boolean(n.isPruned),
          currentPlarStep: n.currentPlarStep || 'COMPLETED',
          questionCount: 0,
          hasMaterial: true,
          prerequisiteSkillIds: [],
          prerequisiteSkillNames: [],
          dependentSkillIds: [],
          unlockReason: `Đạt ${Math.round(Math.max(0.85, Number(n.masteryPlt || 0.85)) * 100)}%`,
          isPrescriptionBoost: Boolean(n.isPrescriptionBoost),
          sourceType: n.sourceType || 'DIAGNOSTIC',
          reopenedCount: Number(n.reopenedCount || 0)
        });
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return raw.filter((sk) => {
      if (selectedGradeFilter > 0 && sk.gradeLevel !== selectedGradeFilter) return false;
      if (q) {
        const hay = `${sk.name} ${sk.lessonName} ${sk.chapterName} ${sk.subjectName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dagData?.skillNodes, dagMode, nodes, effectiveDomain, searchQuery, selectedGradeFilter]);

  // Build Layered Left->Right DAG Layout
  const graph = useMemo(() => {
    if (isChapterOverview) {
      if (visibleChapters.length === 0) {
        return { kind: 'chapter', rootNode: null, nodes: [], edges: [], nodeMap: new Map(), parentsOf: new Map(), childrenOf: new Map(), width: 900, height: 420 };
      }

      const keySet = new Set(visibleChapters.map((c) => c.chapterKey));
      const parentsOf = new Map();
      const childrenOf = new Map();
      visibleChapters.forEach((c) => { parentsOf.set(c.chapterKey, []); childrenOf.set(c.chapterKey, []); });

      const rawEdges = [];
      const edgeSeen = new Set();
      const canReachChapter = (start, target) => {
        const stack = [start];
        const seen = new Set();
        while (stack.length > 0) {
          const u = stack.pop();
          if (u === target) return true;
          if (seen.has(u)) continue;
          seen.add(u);
          (childrenOf.get(u) || []).forEach((v) => { if (!seen.has(v)) stack.push(v); });
        }
        return false;
      };
      visibleChapters.forEach((c) => {
        (c.prerequisiteChapterKeys || []).forEach((pk) => {
          if (
            keySet.has(pk) &&
            pk !== c.chapterKey &&
            !edgeSeen.has(`${pk}->${c.chapterKey}`) &&
            !canReachChapter(c.chapterKey, pk)
          ) {
            edgeSeen.add(`${pk}->${c.chapterKey}`);
            parentsOf.get(c.chapterKey).push(pk);
            childrenOf.get(pk).push(c.chapterKey);
            rawEdges.push({ id: `${pk}->${c.chapterKey}`, srcId: pk, tgtId: c.chapterKey });
          }
        });
      });

      const layerOf = new Map();
      const visiting = new Set();
      const getLayer = (k) => {
        if (layerOf.has(k)) return layerOf.get(k);
        if (visiting.has(k)) return 1;
        visiting.add(k);
        let l = 1;
        (parentsOf.get(k) || []).forEach((p) => { l = Math.max(l, getLayer(p) + 1); });
        visiting.delete(k);
        layerOf.set(k, l);
        return l;
      };
      visibleChapters.forEach((c) => getLayer(c.chapterKey));

      const layers = new Map();
      let maxLayer = 1;
      visibleChapters.forEach((c) => {
        const l = layerOf.get(c.chapterKey) || 1;
        maxLayer = Math.max(maxLayer, l);
        if (!layers.has(l)) layers.set(l, []);
        layers.get(l).push(c);
      });

      let maxPerCol = 1;
      layers.forEach((arr) => {
        arr.sort(
          (a, b) =>
            a.subjectName.localeCompare(b.subjectName, 'vi') ||
            (a.gradeLevel || 99) - (b.gradeLevel || 99) ||
            a.topoOrder - b.topoOrder
        );
        maxPerCol = Math.max(maxPerCol, arr.length);
      });

      const contentH = maxPerCol * CHAPTER_H + Math.max(0, maxPerCol - 1) * ROW_GAP;
      const totalH = Math.max(460, CANVAS_PAD * 2 + contentH);
      const totalW = CANVAS_PAD * 2 + ROOT_W + LAYER_GAP + maxLayer * CHAPTER_W + Math.max(0, maxLayer - 1) * LAYER_GAP;

      const rootNode = {
        id: `__ROOT_${effectiveDomain}`,
        label: currentDomainMeta.label,
        sub: `${visibleChapters.length} chương`,
        x: CANVAS_PAD,
        y: Math.round((totalH - ROOT_H) / 2),
        w: ROOT_W,
        h: ROOT_H
      };

      const positioned = [];
      const nodeMap = new Map();
      for (let l = 1; l <= maxLayer; l++) {
        const arr = layers.get(l) || [];
        const colH = arr.length * CHAPTER_H + Math.max(0, arr.length - 1) * ROW_GAP;
        const startY = Math.round((totalH - colH) / 2);
        const x = CANVAS_PAD + ROOT_W + LAYER_GAP + (l - 1) * (CHAPTER_W + LAYER_GAP);
        arr.forEach((ch, idx) => {
          const item = { id: ch.chapterKey, data: ch, layer: l, x, y: startY + idx * (CHAPTER_H + ROW_GAP), w: CHAPTER_W, h: CHAPTER_H };
          positioned.push(item);
          nodeMap.set(ch.chapterKey, item);
        });
      }

      const edges = [];
      positioned.forEach((item) => {
        if ((parentsOf.get(item.id) || []).length === 0) {
          edges.push({ id: `root->${item.id}`, src: rootNode, tgt: item, isRootEdge: true });
        }
      });
      rawEdges.forEach((re) => {
        const src = nodeMap.get(re.srcId);
        const tgt = nodeMap.get(re.tgtId);
        if (src && tgt) edges.push({ id: re.id, src, tgt, isRootEdge: false });
      });

      return { kind: 'chapter', rootNode, nodes: positioned, edges, nodeMap, parentsOf, childrenOf, width: totalW, height: totalH };
    }

    // Skill-Level DAG
    if (visibleSkills.length === 0) {
      return { kind: 'skill', rootNode: null, nodes: [], edges: [], nodeMap: new Map(), parentsOf: new Map(), childrenOf: new Map(), width: 900, height: 420 };
    }

    const idSet = new Set(visibleSkills.map((s) => s.skillId));
    const parentsOf = new Map();
    const childrenOf = new Map();
    visibleSkills.forEach((s) => { parentsOf.set(s.skillId, []); childrenOf.set(s.skillId, []); });

    const rawEdges = [];
    const edgeSeen = new Set();
    const canReachSkill = (start, target) => {
      const stack = [start];
      const seen = new Set();
      while (stack.length > 0) {
        const u = stack.pop();
        if (u === target) return true;
        if (seen.has(u)) continue;
        seen.add(u);
        (childrenOf.get(u) || []).forEach((v) => { if (!seen.has(v)) stack.push(v); });
      }
      return false;
    };
    (dagData?.skillEdges || []).forEach((e) => {
      if (idSet.has(e.sourceSkillId) && idSet.has(e.targetSkillId) && e.sourceSkillId !== e.targetSkillId) {
        const k = `${e.sourceSkillId}->${e.targetSkillId}`;
        if (!edgeSeen.has(k) && !canReachSkill(e.targetSkillId, e.sourceSkillId)) {
          edgeSeen.add(k);
          parentsOf.get(e.targetSkillId).push(e.sourceSkillId);
          childrenOf.get(e.sourceSkillId).push(e.targetSkillId);
          rawEdges.push({ id: k, srcId: e.sourceSkillId, tgtId: e.targetSkillId, edgeType: e.edgeType });
        }
      }
    });

    // Recompute topological layers strictly from acyclic edges so every arrow ALWAYS flows Left -> Right
    const layerOfSkill = new Map();
    const visitingSkill = new Set();
    const getSkillLayer = (id) => {
      if (layerOfSkill.has(id)) return layerOfSkill.get(id);
      if (visitingSkill.has(id)) return 1;
      visitingSkill.add(id);
      let l = 1;
      (parentsOf.get(id) || []).forEach((p) => { l = Math.max(l, getSkillLayer(p) + 1); });
      visitingSkill.delete(id);
      layerOfSkill.set(id, l);
      return l;
    };
    visibleSkills.forEach((s) => getSkillLayer(s.skillId));

    const layers = new Map();
    let maxLayer = 1;
    visibleSkills.forEach((s) => {
      const l = Math.max(1, layerOfSkill.get(s.skillId) || 1);
      maxLayer = Math.max(maxLayer, l);
      if (!layers.has(l)) layers.set(l, []);
      layers.get(l).push(s);
    });

    let maxPerCol = 1;
    layers.forEach((arr) => {
      arr.sort((a, b) => (a.lessonName || '').localeCompare(b.lessonName || '', 'vi') || (a.stepOrder || 9999) - (b.stepOrder || 9999));
      maxPerCol = Math.max(maxPerCol, arr.length);
    });

    const contentH = maxPerCol * NODE_H + Math.max(0, maxPerCol - 1) * ROW_GAP;
    const totalH = Math.max(460, CANVAS_PAD * 2 + contentH);
    const totalW = CANVAS_PAD * 2 + ROOT_W + LAYER_GAP + maxLayer * NODE_W + Math.max(0, maxLayer - 1) * LAYER_GAP;

    const activeChObj = (dagData?.chapters || []).find((c) => c.chapterKey === activeChapterKey);
    const rootNode = {
      id: `__ROOT_SKILLS`,
      label: activeChObj ? activeChObj.chapterName : currentDomainMeta.label,
      sub: `${visibleSkills.length} kỹ năng`,
      x: CANVAS_PAD,
      y: Math.round((totalH - ROOT_H) / 2),
      w: ROOT_W,
      h: ROOT_H
    };

    const positioned = [];
    const nodeMap = new Map();
    for (let l = 1; l <= maxLayer; l++) {
      const arr = layers.get(l) || [];
      const colH = arr.length * NODE_H + Math.max(0, arr.length - 1) * ROW_GAP;
      const startY = Math.round((totalH - colH) / 2);
      const x = CANVAS_PAD + ROOT_W + LAYER_GAP + (l - 1) * (NODE_W + LAYER_GAP);
      arr.forEach((sk, idx) => {
        const item = { id: sk.skillId, data: sk, layer: l, x, y: startY + idx * (NODE_H + ROW_GAP), w: NODE_W, h: NODE_H };
        positioned.push(item);
        nodeMap.set(sk.skillId, item);
      });
    }

    const edges = [];
    positioned.forEach((item) => {
      if ((parentsOf.get(item.id) || []).length === 0) {
        edges.push({ id: `root->${item.id}`, src: rootNode, tgt: item, isRootEdge: true });
      }
    });
    rawEdges.forEach((re) => {
      const src = nodeMap.get(re.srcId);
      const tgt = nodeMap.get(re.tgtId);
      if (src && tgt) edges.push({ id: re.id, src, tgt, edgeType: re.edgeType, isRootEdge: false });
    });

    return { kind: 'skill', rootNode, nodes: positioned, edges, nodeMap, parentsOf, childrenOf, width: totalW, height: totalH };
  }, [isChapterOverview, visibleChapters, visibleSkills, dagData, activeChapterKey, effectiveDomain, currentDomainMeta.label]);

  // Keep Inspector CLOSED by default on entry so user sees 100% full-width DAG first!
  useEffect(() => {
    if (inspectedId && !graph.nodeMap.has(inspectedId)) {
      setInspectedId(null);
    }
  }, [graph, inspectedId]);

  // Auto-focus & highlight node when navigating from Knapsack Prescription to Personal DAG
  useEffect(() => {
    if (loading || !pendingFocusRef.current || graph.kind !== 'skill') return;
    const { skillId, nodeId } = pendingFocusRef.current;
    const target = graph.nodes.find(
      (n) => (skillId && n.id === skillId) || (nodeId && n.data?.roadmapNodeId === nodeId)
    );
    if (!target) return;
    pendingFocusRef.current = null;
    setInspectedId(target.id);
    const vp = viewportRef.current;
    if (vp) {
      const rect = vp.getBoundingClientRect();
      const targetZoom = 1;
      const centerX = Math.round(rect.width / 2 - (target.x + target.w / 2) * targetZoom);
      const centerY = Math.round(rect.height / 2 - (target.y + target.h / 2) * targetZoom);
      setZoom(targetZoom);
      setPan({ x: Math.min(24, centerX), y: Math.min(24, centerY) });
    }
  }, [loading, graph]);

  const handleFitView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp || !graph.width) {
      setZoom(0.86);
      setPan({ x: 24, y: 24 });
      return;
    }
    const rect = vp.getBoundingClientRect();
    const scaleX = (rect.width - 48) / graph.width;
    const scaleY = (rect.height - 48) / graph.height;
    const fitZoom = Math.max(0.45, Math.min(1.0, Number(Math.min(scaleX, scaleY).toFixed(2))));
    const offsetX = Math.max(20, Math.round((rect.width - graph.width * fitZoom) / 2));
    const offsetY = Math.max(20, Math.round((rect.height - graph.height * fitZoom) / 2));
    setZoom(fitZoom);
    setPan({ x: offsetX, y: offsetY });
  }, [graph.width, graph.height]);

  const handleResetDefaultZoom = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp || !graph.height) {
      setZoom(1);
      setPan({ x: 24, y: 24 });
      return;
    }
    const rect = vp.getBoundingClientRect();
    const offsetY = graph.height < rect.height ? Math.round((rect.height - graph.height) / 2) : 20;
    setZoom(1);
    setPan({ x: 24, y: Math.max(20, offsetY) });
  }, [graph.height]);

  useEffect(() => {
    const t = setTimeout(handleResetDefaultZoom, 50);
    return () => clearTimeout(t);
  }, [effectiveDomain, activeChapterKey, dagMode, handleResetDefaultZoom]);

  const focusId = hoveredId || inspectedId;
  const { ancestorSet, descendantSet } = useMemo(() => {
    const anc = new Set();
    const desc = new Set();
    if (!focusId || !graph.nodeMap.has(focusId)) return { ancestorSet: anc, descendantSet: desc };
    const up = (id) => (graph.parentsOf.get(id) || []).forEach((p) => { if (!anc.has(p)) { anc.add(p); up(p); } });
    const dn = (id) => (graph.childrenOf.get(id) || []).forEach((c) => { if (!desc.has(c)) { desc.add(c); dn(c); } });
    up(focusId);
    dn(focusId);
    return { ancestorSet: anc, descendantSet: desc };
  }, [focusId, graph]);

  const buildBezierPath = (edge) => {
    const x1 = edge.src.x + edge.src.w;
    const y1 = edge.src.y + edge.src.h / 2;
    const x2 = edge.tgt.x;
    const y2 = edge.tgt.y + edge.tgt.h / 2;
    const dx = Math.max(44, Math.abs(x2 - x1) * 0.46);
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  };

  const inspectedItem = inspectedId ? graph.nodeMap.get(inspectedId) || null : null;
  const inspectedParents = useMemo(() => {
    if (!inspectedItem) return [];
    return (graph.parentsOf.get(inspectedItem.id) || []).map((id) => graph.nodeMap.get(id)).filter(Boolean);
  }, [inspectedItem, graph]);
  const inspectedChildren = useMemo(() => {
    if (!inspectedItem) return [];
    return (graph.childrenOf.get(inspectedItem.id) || []).map((id) => graph.nodeMap.get(id)).filter(Boolean);
  }, [inspectedItem, graph]);

  const summariesByKey = useMemo(() => {
    const m = new Map();
    (dagData?.domainSummaries || []).forEach((s) => m.set(s.domainKey, s));
    return m;
  }, [dagData?.domainSummaries]);

  const activePersonalNode = useMemo(() => nodes.find((n) => n._fsmStatus === 'IN_PROGRESS') || null, [nodes]);
  const totalExpandedPersonal = useMemo(() => {
    const sum = (dagData?.domainSummaries || []).reduce(
      (acc, s) => acc + Math.max(Number(s.completedSkills) || 0, Number(s.inRoadmapSkills) || 0),
      0
    );
    return sum > 0 ? sum : nodes.length;
  }, [dagData?.domainSummaries, nodes.length]);
  const hoveredItem = hoveredId ? graph.nodeMap.get(hoveredId) || null : null;

  return (
    <div className="space-y-3">
      {/* 1. Refined Single-Row Domain & Mode Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {DOMAIN_GROUPS.map((dom) => {
            const Icon = dom.icon;
            const sum = summariesByKey.get(dom.key);
            const done = sum?.completedSkills ?? 0;
            const total = dagMode === 'personal'
              ? Math.max(done, sum?.inRoadmapSkills ?? 0)
              : (sum?.totalSkills ?? 0);
            const isSelected = effectiveDomain === dom.key;
            return (
              <button
                key={dom.key}
                type="button"
                onClick={() => {
                  setActiveDomain(dom.key);
                  setActiveChapterKey(null);
                  setInspectedId(null);
                  setHoveredId(null);
                }}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer border ${
                  isSelected
                    ? `${dom.activePill} border-slate-900`
                    : 'bg-white text-slate-600 border-slate-200/90 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : dom.dot}`} />
                <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                <span>{dom.label}</span>
                <span className={`text-[10px] font-extrabold tabular-nums ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                  {done}/{total}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <div className="inline-flex items-center rounded-full bg-slate-100 p-0.5 border border-slate-200/80 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => { setDagMode('curriculum'); setActiveChapterKey(null); setInspectedId(null); }}
              className={`rounded-full px-3 py-1 transition-all cursor-pointer ${
                dagMode === 'curriculum' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Toàn bộ ({dagData?.totalCurriculumSkills || nodes.length})
            </button>
            <button
              type="button"
              onClick={() => { setDagMode('personal'); setActiveChapterKey(null); setInspectedId(null); }}
              className={`rounded-full px-3 py-1 transition-all cursor-pointer ${
                dagMode === 'personal' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Cá nhân ({totalExpandedPersonal})
            </button>
          </div>
        </div>
      </div>

      {/* 2. Breadcrumb Bar ONLY when drilled into a Chapter */}
      {dagMode === 'curriculum' && activeChapterKey && (
        <div className="flex flex-wrap items-center gap-2 px-1 text-[11px]">
          <button
            type="button"
            onClick={() => { setActiveChapterKey(null); setInspectedId(null); }}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 font-bold text-slate-700 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{currentDomainMeta.shortLabel}</span>
          </button>
          <span className="text-slate-300">/</span>
          <select
            value={activeChapterKey}
            onChange={(e) => { setActiveChapterKey(e.target.value); setInspectedId(null); }}
            className="max-w-[380px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-800 cursor-pointer focus:outline-none focus:border-slate-400"
          >
            {(dagData?.chapters || []).map((ch) => (
              <option key={ch.chapterKey} value={ch.chapterKey}>
                {ch.subjectName}{ch.gradeLevel ? ` ${ch.gradeLevel}` : ''} · {ch.chapterName} ({ch.completedSkills}/{ch.totalSkills})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 3. Full-Width Interactive DAG Canvas + Slide-Out Floating Inspector Drawer (Closed by Default!) */}
      <div className="relative">
        <div
          ref={viewportRef}
          onMouseDown={(e) => {
            if (e.button === 0 && !e.target.closest('button') && !e.target.closest('[data-dag-inspector]')) {
              setInspectedId(null);
            }
            handleViewportMouseDown(e);
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={`w-full relative overflow-hidden rounded-2xl border border-slate-200/90 bg-[#FAFBFC] select-none h-[calc(100vh-210px)] min-h-[560px] max-h-[780px] ${
            isRightDragging ? 'cursor-grabbing' : 'cursor-default'
          }`}
          style={{
            backgroundColor: '#FEFCF6',
            backgroundImage: 'radial-gradient(#d4cbb9 1px, transparent 1px)',
            backgroundSize: `${Math.max(12, Math.round(22 * zoom))}px ${Math.max(12, Math.round(22 * zoom))}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`
          }}
        >
          {/* Compact Legend HUD (Bottom-Left inside Canvas) */}
          <div className="absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-3 rounded-xl bg-white/90 backdrop-blur-md border border-slate-200/90 px-3 py-1.5 text-[11px] font-semibold text-slate-500 shadow-sm pointer-events-none">
            <span className="inline-flex items-center gap-1.5 text-emerald-700"><span className="w-2 h-2 rounded-full bg-emerald-500" />Đã xong</span>
            <span className="inline-flex items-center gap-1.5 text-blue-700"><span className="w-2 h-2 rounded-full bg-blue-600" />Đã mở</span>
            <span className="inline-flex items-center gap-1.5 text-slate-500"><Lock className="w-3 h-3 text-slate-400" />Khóa</span>
            <span className="inline-flex items-center gap-1.5 text-slate-800"><span className="w-2.5 h-2.5 rounded-xs border-2 border-slate-900 inline-block" />Đang chọn</span>
          </div>

          {/* Subtle Top-Right Inspector Handle inside Canvas (distinct from outer Bookmark drawer!) */}
          {!inspectedItem && graph.nodes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const open = graph.nodes.find((n) => n.data.status === 'IN_PROGRESS') || graph.nodes[0];
                if (open) setInspectedId(open.id);
              }}
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-xl bg-white/92 hover:bg-slate-900 hover:text-white backdrop-blur-md border border-slate-200/90 px-3 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Chi tiết node</span>
            </button>
          )}
          {loading && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/70 backdrop-blur-xs">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-700" />
                <span>Đang tải sơ đồ...</span>
              </div>
            </div>
          )}

          {/* Subtle Hover Preview Pill at Top-Left */}
          {hoveredItem && !isRightDragging && (
            <div className="absolute top-3 left-3 z-20 max-w-md rounded-xl bg-slate-900/92 backdrop-blur-md text-white px-3.5 py-2 shadow-lg pointer-events-none transition-all">
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                <span>{hoveredItem.data.subjectName}{hoveredItem.data.gradeLevel ? ` · Lớp ${hoveredItem.data.gradeLevel}` : ''}</span>
                <span>•</span>
                <span className={hoveredItem.data.status === 'COMPLETED' ? 'text-emerald-400' : hoveredItem.data.status === 'IN_PROGRESS' ? 'text-sky-400' : 'text-slate-400'}>
                  {hoveredItem.data.status === 'COMPLETED' ? 'Đã hoàn thành' : hoveredItem.data.status === 'IN_PROGRESS' ? 'Đã mở khóa' : 'Đang khóa'}
                </span>
              </div>
              <div className="text-xs font-bold leading-snug mt-0.5">
                <InlineMathLabel text={graph.kind === 'chapter' ? hoveredItem.data.chapterName : cleanSkillTitle(hoveredItem.data.name, hoveredItem.data.lessonName)} />
              </div>
            </div>
          )}

          {/* Floating Glassmorphic Camera HUD (Bottom-Right; shifts left cleanly when Inspector Drawer is open) */}
          <div
            className={`absolute bottom-3 z-20 flex items-center gap-1 rounded-xl bg-white/90 backdrop-blur-md border border-slate-200/90 px-2 py-1 shadow-sm transition-all ${
              inspectedItem ? 'right-[368px]' : 'right-3'
            }`}
          >
            <span className="hidden md:inline-flex items-center gap-1.5 px-2 text-[10px] font-semibold text-slate-400 border-r border-slate-200/80 pr-2.5">
              <MousePointerClick className="w-3 h-3" />
              Trái: Chọn · Phải: Kéo · Cuộn: Zoom
            </span>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.12).toFixed(2))))} title="Thu nhỏ" className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-bold text-slate-700 tabular-nums min-w-[38px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.12).toFixed(2))))} title="Phóng to" className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={handleFitView} title="Căn vừa đồ thị" className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer">
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={handleResetDefaultZoom} title="Đặt lại 100%" className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {!loading && graph.nodes.length === 0 ? (
            <div className="h-full min-h-[540px] flex flex-col items-center justify-center text-center px-6 text-sm text-slate-400 gap-2">
              <GitBranch className="w-7 h-7 text-slate-300" />
              <div>Không có node nào khớp với bộ lọc hiện tại.</div>
            </div>
          ) : (
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                width: graph.width,
                height: graph.height,
                position: 'relative',
                willChange: 'transform'
              }}
            >
              {/* Refined SVG Directed Curves */}
              <svg width={graph.width} height={graph.height} className="absolute inset-0 pointer-events-none" style={{ overflow: 'visible' }}>
                <defs>
                  <marker id="dag3-done" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 1 1.5 L 9.5 5 L 1 8.5 z" fill="#357A5A" />
                  </marker>
                  <marker id="dag3-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 1 1.5 L 9.5 5 L 1 8.5 z" fill={currentDomainMeta.accent} />
                  </marker>
                  <marker id="dag3-lock" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                    <path d="M 1 1.5 L 9.5 5 L 1 8.5 z" fill="#CFC7B6" />
                  </marker>
                  <marker id="dag3-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M 1 1.5 L 9.5 5 L 1 8.5 z" fill="#5A534A" />
                  </marker>
                </defs>

                {graph.edges.map((edge) => {
                  const isUp = focusId && (edge.tgt.id === focusId || ancestorSet.has(edge.tgt.id)) && (edge.isRootEdge || ancestorSet.has(edge.src.id));
                  const isDn = focusId && (edge.src.id === focusId || descendantSet.has(edge.src.id)) && descendantSet.has(edge.tgt.id);
                  const srcSt = edge.isRootEdge ? 'COMPLETED' : (edge.src.data?.status || 'LOCKED');
                  const tgtSt = edge.tgt.data?.status || 'LOCKED';

                  let stroke = '#CFC7B6';
                  let width = 1.5;
                  let dash = '5 4';
                  let marker = 'url(#dag3-lock)';
                  let opacity = 0.78;

                  if (isUp) {
                    stroke = '#357A5A'; width = 2.3; dash = undefined; marker = 'url(#dag3-done)'; opacity = 1;
                  } else if (isDn) {
                    stroke = '#5A534A'; width = 2; dash = tgtSt === 'LOCKED' ? '6 4' : undefined; marker = 'url(#dag3-hi)'; opacity = 0.85;
                  } else if (srcSt === 'COMPLETED' && tgtSt === 'COMPLETED') {
                    stroke = '#357A5A'; width = 1.9; dash = undefined; marker = 'url(#dag3-done)'; opacity = 0.9;
                  } else if (tgtSt === 'IN_PROGRESS') {
                    stroke = currentDomainMeta.accent; width = 1.9; dash = undefined; marker = 'url(#dag3-open)'; opacity = 0.9;
                  }

                  return (
                    <path
                      key={edge.id}
                      d={buildBezierPath(edge)}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={width}
                      strokeDasharray={dash}
                      strokeOpacity={opacity}
                      markerEnd={marker}
                    />
                  );
                })}
              </svg>

              {/* Editorial Root Hub Node */}
              {graph.rootNode && (
                <div
                  style={{
                    position: 'absolute',
                    left: graph.rootNode.x,
                    top: graph.rootNode.y,
                    width: graph.rootNode.w,
                    height: graph.rootNode.h,
                    backgroundColor: currentDomainMeta.accent
                  }}
                  className="rounded-xl px-3 py-2 text-[#FFFDF8] shadow-[2.5px_2.5px_0_rgba(138,129,116,0.26)] flex flex-col justify-center border-[1.5px] border-black/15"
                >
                  <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wider text-white/85">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FFF2B5]" />
                    <span>{graph.rootNode.sub}</span>
                  </div>
                  <div className="text-[11.5px] font-bold leading-snug line-clamp-2 mt-0.5 text-[#FFFDF8]">
                    {graph.rootNode.label}
                  </div>
                </div>
              )}

              {/* Refined Compact Tactile Graph Nodes */}
              {graph.nodes.map((item) => {
                const d = item.data;
                const st = d.status || 'LOCKED';
                const isDone = st === 'COMPLETED';
                const isOpen = st === 'IN_PROGRESS';
                const isLocked = !isDone && !isOpen;
                const isInspected = inspectedId === item.id;
                const masteryPct = graph.kind === 'chapter' ? (d.avgMasteryPct || 0) : Math.round(Number(d.masteryPlt || 0) * 100);
                const progressWidth = isLocked
                  ? 0
                  : graph.kind === 'chapter'
                    ? (d.totalSkills > 0 ? Math.round((d.completedSkills * 100) / d.totalSkills) : 0)
                    : masteryPct;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={(e) => {
                      if (e.button !== 0) return;
                      setInspectedId(item.id);
                    }}
                    onDoubleClick={() => {
                      if (graph.kind === 'chapter') {
                        setActiveChapterKey(d.chapterKey);
                        setInspectedId(null);
                      } else if (!isLocked) {
                        openSkillForStudy(d);
                      }
                    }}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{ position: 'absolute', left: item.x, top: item.y, width: item.w, height: item.h }}
                    className={`group relative overflow-hidden rounded-xl pl-3.5 pr-2.5 py-2 text-left transition-all flex flex-col justify-between cursor-pointer ${
                      isDone
                        ? 'bg-emerald-50/50 border border-emerald-300/90 shadow-[0_1px_3px_rgba(16,185,129,0.12)] hover:shadow-md'
                        : isOpen
                          ? 'bg-white border border-blue-300/90 shadow-[0_2px_6px_rgba(37,99,235,0.09)] hover:shadow-md'
                          : 'bg-[#EDF1F5] border border-dashed border-slate-300/95 text-slate-500 hover:border-slate-400'
                    } ${isInspected ? 'ring-2 ring-slate-900 ring-offset-1.5 z-10' : ''}`}
                  >
                    {/* Crisp 3px Left Status Accent Bar */}
                    <span
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        isDone ? 'bg-emerald-500' : isOpen ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    />

                    {/* Top Meta Row */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isDone ? (
                          <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        ) : isOpen ? (
                          <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                            <Play className="w-2 h-2 fill-white ml-0.5" />
                          </span>
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-slate-300/80 text-slate-500 flex items-center justify-center shrink-0">
                            <Lock className="w-2 h-2" />
                          </span>
                        )}
                        <span className={`text-[9.5px] font-bold uppercase tracking-wider truncate ${
                          graph.kind === 'skill' && isDone
                            ? 'text-emerald-700'
                            : graph.kind === 'skill' && (d.isPrescriptionBoost || ['PRESCRIPTION', 'REMEDIAL'].includes(String(d.sourceType || '').toUpperCase()))
                              ? 'text-amber-700'
                              : graph.kind === 'skill' && d.priorityRole === 'CORE'
                                ? 'text-rose-600'
                                : graph.kind === 'skill' && (d.priorityRole === 'PREREQ' || d.priorityRole === 'NEXT')
                                  ? 'text-amber-600'
                                  : isLocked
                                    ? 'text-slate-400'
                                    : 'text-slate-500'
                        }`}>
                          {graph.kind === 'chapter'
                            ? `${d.subjectName}${d.gradeLevel ? ` ${d.gradeLevel}` : ''}`
                            : isDone
                              ? `Đã đạt${d.stepOrder > 0 ? ` · #${d.stepOrder}` : ''}`
                              : String(d.sourceType || '').toUpperCase() === 'REMEDIAL'
                                ? `Chặng bổ sung${d.stepOrder > 0 ? ` · #${d.stepOrder}` : ''}`
                                : (d.isPrescriptionBoost || String(d.sourceType || '').toUpperCase() === 'PRESCRIPTION')
                                  ? `Toa bù điểm${d.stepOrder > 0 ? ` · #${d.stepOrder}` : ''}`
                                : d.priorityRole === 'CORE'
                                  ? `Ưu tiên${d.stepOrder > 0 ? ` · #${d.stepOrder}` : ''}`
                                  : d.priorityRole === 'PREREQ'
                                    ? 'Nền tảng trước · Ưu tiên'
                                    : d.priorityRole === 'NEXT'
                                      ? 'Kế tiếp sau · Ưu tiên'
                                      : d.inRoadmap
                                        ? `Chặng #${d.stepOrder}`
                                        : d.subjectName}
                        </span>
                        {graph.kind === 'chapter' && Number(d.prescriptionSkills || 0) > 0 && (
                          <span
                            title={`${d.prescriptionSkills} dạng bài từ Toa bù điểm`}
                            className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[8.5px] font-black uppercase tracking-tight shrink-0"
                          >
                            Bù điểm
                          </span>
                        )}
                        {graph.kind === 'chapter' && !Number(d.prescriptionSkills || 0) && d.prioritySkills > 0 && (
                          <span
                            title={`${d.prioritySkills} dạng bài thuộc nhánh ưu tiên cá nhân`}
                            className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"
                          />
                        )}
                      </div>

                      <span
                        className={`text-[9.5px] font-extrabold tabular-nums shrink-0 ${
                          isDone ? 'text-emerald-700' : isOpen ? 'text-blue-700' : 'text-slate-400'
                        }`}
                      >
                        {graph.kind === 'chapter'
                          ? `${d.completedSkills}/${d.totalSkills}`
                          : isDone
                            ? `${masteryPct || 100}%`
                            : isOpen
                              ? `${masteryPct > 0 ? `${masteryPct}%` : 'Mở'}`
                              : 'Khóa'}
                      </span>
                    </div>

                    {/* Title */}
                    <div className="min-w-0">
                      <div className={`text-[11.5px] font-bold leading-snug line-clamp-2 ${isLocked ? 'text-slate-500' : 'text-slate-900'}`}>
                        <InlineMathLabel text={graph.kind === 'chapter' ? d.chapterName : cleanSkillTitle(d.name, d.lessonName)} />
                      </div>
                      {graph.kind === 'skill' && (() => {
                        const lessonCtx = formatShortLessonContext(d.lessonName, cleanSkillTitle(d.name, d.lessonName));
                        if (!lessonCtx) return null;
                        return (
                          <div
                            title={d.lessonName}
                            className={`mt-0.5 text-[10px] font-medium leading-tight truncate ${isLocked ? 'text-slate-400' : 'text-slate-500'}`}
                          >
                            {lessonCtx}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Hairline Progress Track */}
                    <div className={`h-1 w-full rounded-full overflow-hidden ${isLocked ? 'bg-slate-300/70' : 'bg-slate-100'}`}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${progressWidth}%`,
                          backgroundColor: isDone ? '#357A5A' : isOpen ? currentDomainMeta.accent : '#BDB4A3'
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Minimalist Editorial Floating Inspector Drawer (Clean hierarchy, progressive disclosure, zero badge soup) */}
        {inspectedItem && (
          <div
            data-dag-inspector="true"
            onWheel={(e) => e.stopPropagation()}
            className="absolute top-3 right-3 bottom-3 w-[calc(100%-24px)] sm:w-[344px] z-30 rounded-2xl border border-slate-200/90 bg-white/98 backdrop-blur-md shadow-[0_12px_36px_rgba(15,23,42,0.12)] flex flex-col overflow-hidden"
          >
            {graph.kind === 'chapter' ? (() => {
            const ch = inspectedItem.data;
            const isChDone = ch.status === 'COMPLETED';
            const isChOpen = ch.status === 'IN_PROGRESS';
            const pct = ch.totalSkills > 0 ? Math.round((ch.completedSkills * 100) / ch.totalSkills) : 0;
            const previewSkills = chapterSkillsPreview.key === ch.chapterKey ? chapterSkillsPreview.items : [];
            const previewLoading = chapterSkillsPreview.key === ch.chapterKey && chapterSkillsPreview.loading;

            const lessonGroups = (() => {
              const map = new Map();
              previewSkills.forEach((sk) => {
                const lKey = (sk.lessonName || '').trim() || 'Nội dung trọng tâm';
                if (!map.has(lKey)) map.set(lKey, []);
                map.get(lKey).push(sk);
              });
              return Array.from(map.entries()).map(([lessonName, items]) => ({
                lessonName,
                items,
                doneCount: items.filter((s) => s.status === 'COMPLETED').length
              }));
            })();

            const firstActionableSkill =
              previewSkills.find((s) => s.status === 'IN_PROGRESS' && s.roadmapNodeId) ||
              previewSkills.find((s) => s.status === 'IN_PROGRESS') ||
              previewSkills.find((s) => s.status === 'COMPLETED' && s.roadmapNodeId) ||
              previewSkills.find((s) => s.status === 'COMPLETED') ||
              null;

            return (
              <>
                {/* Crisp Top Header + Single Flat Progress Strip */}
                <div className="shrink-0 px-4 pt-3.5 pb-3 border-b border-slate-100 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                        <span className={currentDomainMeta.softText}>
                          {ch.subjectName}{ch.gradeLevel ? ` ${ch.gradeLevel}` : ''}
                        </span>
                        <span>·</span>
                        <span className={isChDone ? 'text-emerald-600' : isChOpen ? 'text-blue-600' : 'text-slate-400'}>
                          {isChDone ? 'Hoàn thành' : isChOpen ? 'Đã mở' : 'Đang khóa'}
                        </span>
                      </div>
                      <h3 className="text-[13px] font-bold text-slate-900 leading-snug">
                        <InlineMathLabel text={ch.chapterName} />
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedId(null)}
                      className="p-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Single Clean Linear Progress Bar + Inline Stats */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-slate-500 font-medium">
                        Đạt <strong className="text-slate-900">{ch.completedSkills}/{ch.totalSkills}</strong> dạng
                        {ch.avgMasteryPct > 0 ? <> · Thành thạo <strong className="text-slate-900">{ch.avgMasteryPct}%</strong></> : null}
                      </span>
                      <span className="font-bold tabular-nums text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isChDone ? '#10B981' : isChOpen ? currentDomainMeta.accent : '#94A3B8'
                        }}
                      />
                    </div>
                  </div>

                  {isChOpen && (() => {
                    const openReason = formatChapterUnlockReason(ch, inspectedParents);
                    if (!openReason) return null;
                    return (
                      <div className="flex items-start gap-1.5 text-[10.5px] text-blue-700 bg-blue-50/75 rounded-lg px-2.5 py-1.5 leading-snug">
                        <Sparkles className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" />
                        <span>{openReason}</span>
                      </div>
                    );
                  })()}

                  {!isChDone && !isChOpen && inspectedParents.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[10.5px] text-amber-800 bg-amber-50/80 rounded-lg px-2.5 py-1.5">
                      <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                      <span className="truncate">
                        Cần xong:{' '}
                        <button
                          type="button"
                          onClick={() => setInspectedId(inspectedParents[0].id)}
                          className="font-bold underline cursor-pointer"
                        >
                          {inspectedParents[0].data.chapterName}
                        </button>
                      </span>
                    </div>
                  )}
                </div>

                {/* Clean Flat Lesson -> Skill List (Zero Nested Cards, Zero Badge Soup!) */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-2.5 space-y-3">
                  {previewLoading && previewSkills.length === 0 ? (
                    <div className="py-10 flex items-center justify-center gap-2 text-[11px] text-slate-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang tải bài học...</span>
                    </div>
                  ) : lessonGroups.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-400">Chưa có dữ liệu bài học.</div>
                  ) : (
                    lessonGroups.map((lg) => {
                      const isCollapsed = Boolean(collapsedLessons[lg.lessonName]);
                      return (
                        <div key={lg.lessonName} className="space-y-1">
                          {/* Flat Lesson Section Heading */}
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedLessons((prev) => ({
                                ...prev,
                                [lg.lessonName]: !prev[lg.lessonName]
                              }))
                            }
                            className="w-full flex items-center justify-between gap-2 py-1 text-left group cursor-pointer"
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              {isCollapsed ? (
                                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                              )}
                              <span className="text-[10.5px] font-bold text-slate-500 group-hover:text-slate-800 truncate">
                                {lg.lessonName}
                              </span>
                            </div>
                            <span className="text-[10px] font-semibold text-slate-400 tabular-nums shrink-0">
                              {lg.doneCount}/{lg.items.length}
                            </span>
                          </button>

                          {/* Clean 1-Line Skill Rows — Click any skill to unfold BKT & P-L-A-R detail */}
                          {!isCollapsed && (
                            <div className="pl-1 space-y-0.5">
                              {lg.items.map((sk) => {
                                const sDone = sk.status === 'COMPLETED';
                                const sOpen = sk.status === 'IN_PROGRESS';
                                const sLocked = !sDone && !sOpen;
                                const sPct = Math.round(Number(sk.masteryPlt || 0) * 100);
                                const sPlarIdx = resolvePlarStepIndex(sk.status, sk.currentPlarStep);
                                const isRowExpanded = expandedSkillId === sk.skillId;
                                const canLaunchStudy = !sLocked && Boolean(sk.roadmapNodeId || onStudySkill);
                                const displayName = cleanSkillTitle(sk.name, lg.lessonName);

                                return (
                                  <div
                                    key={sk.skillId}
                                    className={`rounded-lg transition-colors ${
                                      isRowExpanded ? 'bg-slate-50 ring-1 ring-slate-200/80' : 'hover:bg-slate-50/90'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedSkillId((prev) => (prev === sk.skillId ? null : sk.skillId))
                                        }
                                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                                      >
                                        {sDone ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                        ) : sOpen ? (
                                          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 ml-0.5 mr-1" />
                                        ) : (
                                          <Lock className="w-3 h-3 text-slate-300 shrink-0 ml-0.5" />
                                        )}
                                          <span
                                            className={`text-[11.5px] leading-snug line-clamp-2 ${
                                              sLocked
                                                ? 'text-slate-400 font-medium'
                                                : isRowExpanded
                                                  ? 'text-slate-900 font-bold'
                                                  : 'text-slate-700 font-semibold'
                                            }`}
                                          >
                                            <InlineMathLabel text={displayName} />
                                          </span>
                                      </button>

                                      {/* ONE Clean Right-Side Indicator (No Clutter!) */}
                                      {canLaunchStudy ? (
                                        <button
                                          type="button"
                                          onClick={() => openSkillForStudy(sk)}
                                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                                            sDone
                                              ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                              : 'text-white bg-blue-600 hover:bg-blue-700'
                                          }`}
                                        >
                                          {sDone ? 'Ôn' : 'Học'}
                                        </button>
                                      ) : sDone || sPct > 0 ? (
                                        <span className={`shrink-0 text-[10px] font-bold tabular-nums ${sDone ? 'text-emerald-600' : 'text-amber-600'}`}>
                                          {sPct}%
                                        </span>
                                      ) : sOpen ? (
                                        <span className="shrink-0 text-[10px] font-semibold text-blue-600">Mở</span>
                                      ) : null}
                                    </div>

                                    {/* Progressive Disclosure: Rich Detail ONLY on the clicked skill */}
                                    {isRowExpanded && (
                                      <div className="px-2.5 pb-2.5 pt-1.5 space-y-2 border-t border-slate-200/60 text-[10.5px]">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-slate-500">
                                            Thành thạo <strong className="text-slate-800">{sPct}%</strong> / 85%
                                          </span>
                                          <span className="text-[10px] text-slate-400">
                                            {sk.questionCount > 0 ? `${sk.questionCount} câu` : 'Câu hỏi luyện tập'}
                                            {sk.hasMaterial ? ' · Lý thuyết' : ''}
                                          </span>
                                        </div>

                                        <div className="grid grid-cols-4 gap-1">
                                          {PLAR_STEPS_META.map((st, idx) => {
                                            const stDone = sPlarIdx > idx || sDone;
                                            const stCurr = !sDone && sPlarIdx === idx;
                                            return (
                                              <span
                                                key={st.key}
                                                title={st.desc}
                                                className={`rounded-md py-1 text-[9.5px] font-bold text-center ${
                                                  stDone
                                                    ? 'bg-emerald-100 text-emerald-700'
                                                    : stCurr
                                                      ? 'bg-blue-600 text-white'
                                                      : 'bg-slate-200/60 text-slate-400'
                                                }`}
                                              >
                                                {st.label}
                                              </span>
                                            );
                                          })}
                                        </div>

                                        {sLocked && (
                                          <div className="text-amber-700 leading-snug">
                                            <InlineMathLabel text={formatConciseLockHint(sk, lg.lessonName, previewSkills)} />
                                          </div>
                                        )}

                                        {sOpen && (() => {
                                          const skOpenReason = formatSkillUnlockReason(sk, lg.lessonName, previewSkills);
                                          return skOpenReason ? (
                                            <div className="text-blue-700 leading-snug">
                                              <InlineMathLabel text={skOpenReason} />
                                            </div>
                                          ) : null;
                                        })()}

                                        <div className="flex items-center justify-end pt-0.5 text-[10px]">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveChapterKey(ch.chapterKey);
                                              setInspectedId(sk.skillId);
                                            }}
                                            className="font-bold text-slate-700 hover:text-slate-950 cursor-pointer"
                                          >
                                            Xem sơ đồ →
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Clean Compact Footer */}
                <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 bg-white flex items-center gap-1.5">
                  {firstActionableSkill ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openSkillForStudy(firstActionableSkill)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[11px] font-bold text-white transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-white shrink-0" />
                        <span>{firstActionableSkill.status === 'COMPLETED' ? 'Ôn tập lại' : 'Vào học ngay'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setActiveChapterKey(ch.chapterKey); setInspectedId(null); }}
                        title="Xem đồ thị phụ thuộc dạng bài"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 hover:bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-700 cursor-pointer shrink-0"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>Sơ đồ</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setActiveChapterKey(ch.chapterKey); setInspectedId(null); }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[11px] font-bold text-white transition-colors cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>Mở sơ đồ {ch.totalSkills} dạng bài</span>
                    </button>
                  )}
                </div>
              </>
            );
          })() : (() => {
            const sk = inspectedItem.data;
            const st = sk.status || 'LOCKED';
            const isDone = st === 'COMPLETED';
            const isOpen = st === 'IN_PROGRESS';
            const isLocked = !isDone && !isOpen;
            const mastery = Math.round(Number(sk.masteryPlt || 0) * 100);
            const plarIdx = resolvePlarStepIndex(st, sk.currentPlarStep);
            const barColor = isDone || mastery >= 85 ? '#357A5A' : isOpen ? currentDomainMeta.accent : '#BDB4A3';
            const activePlarMeta = PLAR_STEPS_META[Math.max(0, Math.min(3, plarIdx))] || PLAR_STEPS_META[0];

            return (
              <>
                {/* Crisp Top Header */}
                <div className="shrink-0 px-4 pt-3.5 pb-3 border-b border-slate-100 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                        <span className={currentDomainMeta.softText}>
                          {sk.subjectName}{sk.gradeLevel ? ` ${sk.gradeLevel}` : ''}
                        </span>
                        <span>·</span>
                        <span className={isDone ? 'text-emerald-600' : isOpen ? 'text-blue-600' : 'text-slate-400'}>
                          {isDone ? 'Đã đạt' : isOpen ? 'Đã mở' : 'Đang khóa'}
                        </span>
                      </div>
                      <h3 className="text-[13px] font-bold text-slate-900 leading-snug">
                        <InlineMathLabel text={cleanSkillTitle(sk.name, sk.lessonName)} />
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedId(null)}
                      className="p-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Single Flat Mastery Bar with 85% Marker */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-slate-500">Độ thành thạo</span>
                      <span className="font-bold tabular-nums text-slate-800">
                        {isLocked ? 'Chưa mở' : <>{mastery}% <span className="text-slate-400 font-medium">/ 85%</span></>}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden relative">
                      <div className="h-full rounded-full" style={{ width: `${isLocked ? 0 : mastery}%`, backgroundColor: barColor }} />
                      <div className="absolute top-0 bottom-0 w-px bg-slate-700/60" style={{ left: '85%' }} />
                    </div>
                  </div>
                </div>

                {/* Clean Body */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3.5">
                  {isOpen && (() => {
                    const skOpenReason = formatSkillUnlockReason(sk, sk.lessonName, visibleSkills);
                    return skOpenReason ? (
                      <div className="flex items-start gap-1.5 text-[10.5px] text-blue-700 bg-blue-50/75 rounded-lg px-2.5 py-1.5 leading-snug">
                        <Sparkles className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" />
                        <span><InlineMathLabel text={skOpenReason} /></span>
                      </div>
                    ) : null;
                  })()}

                  {isLocked && inspectedParents.length === 0 && (
                    <div className="text-[10.5px] text-amber-800 bg-amber-50/80 rounded-lg px-2.5 py-1.5 leading-snug">
                      <InlineMathLabel text={formatConciseLockHint(sk, sk.lessonName, visibleSkills)} />
                    </div>
                  )}

                  {/* Sleek 4-Column Step Strip: Preview · Learn · Apply · Reflect */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <span>Các bước học</span>
                      <span className="normal-case font-semibold text-slate-500">
                        {isDone ? 'Hoàn thành' : isLocked ? 'Chưa mở' : activePlarMeta.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {PLAR_STEPS_META.map((step, idx) => {
                        const done = plarIdx > idx || isDone;
                        const curr = !isDone && plarIdx === idx;
                        return (
                          <div
                            key={step.key}
                            title={step.desc}
                            className={`rounded-lg py-1.5 px-1 text-center border flex items-center justify-center gap-0.5 ${
                              done
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : curr
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'bg-slate-50 border-slate-100 text-slate-400'
                            }`}
                          >
                            {done && <Check className="w-2.5 h-2.5 stroke-[3] shrink-0" />}
                            <span className="text-[10px] font-bold truncate">{step.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Flat Key-Value Metadata */}
                  <div className="divide-y divide-slate-100 text-[11px]">
                    {sk.lessonName && (
                      <div className="py-1.5 flex justify-between gap-3">
                        <span className="text-slate-400 shrink-0">Bài học</span>
                        <span className="font-semibold text-slate-700 text-right line-clamp-1">{sk.lessonName}</span>
                      </div>
                    )}
                    <div className="py-1.5 flex justify-between gap-3">
                      <span className="text-slate-400 shrink-0">Học liệu</span>
                      <span className="font-semibold text-slate-700">
                        {sk.questionCount > 0 ? `${sk.questionCount} câu` : 'Câu hỏi luyện tập'}
                        {sk.hasMaterial ? ' · Bài giảng' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Minimal Prerequisite / Next Links */}
                  {(inspectedParents.length > 0 || inspectedChildren.length > 0) && (
                    <div className="space-y-2">
                      {inspectedParents.length > 0 && (
                        <div className="space-y-0.5">
                          <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Tiên quyết</div>
                          {inspectedParents.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setInspectedId(p.id)}
                              className="w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer text-left"
                            >
                              <span className="truncate">← <InlineMathLabel text={cleanSkillTitle(p.data.name, p.data.lessonName)} /></span>
                              <span className={`text-[10px] font-bold tabular-nums shrink-0 ${p.data.status === 'COMPLETED' ? 'text-emerald-600' : 'text-slate-400'}`}>
                                {Math.round(Number(p.data.masteryPlt || 0) * 100)}%
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {inspectedChildren.length > 0 && (
                        <div className="space-y-0.5">
                          <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Tiếp theo</div>
                          {inspectedChildren.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setInspectedId(c.id)}
                              className="w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer text-left"
                            >
                              <span className="truncate">→ <InlineMathLabel text={cleanSkillTitle(c.data.name, c.data.lessonName)} /></span>
                              <ArrowUpRight className="w-3 h-3 text-slate-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Clean Action Footer: Roadmap skill -> 4-step studio; Unlocked curriculum skill -> Direct Theory & Practice (zero RoadmapNodes mutation!) */}
                <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 bg-white">
                  {!isLocked && (sk.roadmapNodeId || onStudySkill) ? (
                    <button
                      type="button"
                      onClick={() => openSkillForStudy(sk)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold text-white transition-colors cursor-pointer ${
                        isDone ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-900 hover:bg-slate-800'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-white" />
                      <span>{isDone ? 'Ôn tập lại' : 'Vào học ngay'}</span>
                    </button>
                  ) : (
                    <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-400 cursor-not-allowed">
                      <Lock className="w-3 h-3" />
                      <span>Hoàn thành kỹ năng tiên quyết để mở</span>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
          </div>
        )}
      </div>

      {backendFallback && (
        <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
          Khởi động lại <strong>V-Eval-Practice_Service</strong> để kích hoạt đầy đủ đồ thị DAG 2 tầng từ Backend.
        </div>
      )}
    </div>
  );
}
