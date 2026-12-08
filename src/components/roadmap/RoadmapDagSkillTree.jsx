import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  FlaskConical,
  GitBranch,
  Globe2,
  Hand,
  Layers,
  Lock,
  Maximize2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
  Languages
} from 'lucide-react';

const DOMAIN_GROUPS = [
  {
    key: 'MATH',
    label: 'Toán & Tư duy Logic',
    shortLabel: 'Toán học',
    icon: Calculator,
    accent: '#2563EB',
    accentLight: '#EFF6FF',
    activeCls: 'bg-blue-600 text-white shadow-xs',
    idleCls: 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300 hover:text-blue-700',
    badgeActiveCls: 'bg-white/20 text-white',
    badgeIdleCls: 'bg-blue-50 text-blue-700'
  },
  {
    key: 'LANG',
    label: 'Sử dụng Ngôn ngữ',
    shortLabel: 'Ngôn ngữ',
    icon: Languages,
    accent: '#D97706',
    accentLight: '#FFFBEB',
    activeCls: 'bg-amber-600 text-white shadow-xs',
    idleCls: 'bg-white text-slate-700 border border-slate-200 hover:border-amber-300 hover:text-amber-700',
    badgeActiveCls: 'bg-white/20 text-white',
    badgeIdleCls: 'bg-amber-50 text-amber-700'
  },
  {
    key: 'NAT_SCI',
    label: 'Khoa học Tự nhiên',
    shortLabel: 'KHTN',
    icon: FlaskConical,
    accent: '#0D9488',
    accentLight: '#F0FDFA',
    activeCls: 'bg-teal-600 text-white shadow-xs',
    idleCls: 'bg-white text-slate-700 border border-slate-200 hover:border-teal-300 hover:text-teal-700',
    badgeActiveCls: 'bg-white/20 text-white',
    badgeIdleCls: 'bg-teal-50 text-teal-700'
  },
  {
    key: 'SOC_SCI',
    label: 'Khoa học Xã hội',
    shortLabel: 'KHXH',
    icon: Globe2,
    accent: '#7C3AED',
    accentLight: '#F5F3FF',
    activeCls: 'bg-violet-600 text-white shadow-xs',
    idleCls: 'bg-white text-slate-700 border border-slate-200 hover:border-violet-300 hover:text-violet-700',
    badgeActiveCls: 'bg-white/20 text-white',
    badgeIdleCls: 'bg-violet-50 text-violet-700'
  }
];

const PLAR_STEPS_META = [
  { key: 'PREVIEW', code: 'P', label: 'Preview', desc: 'Khởi động & chẩn đoán nhanh' },
  { key: 'LEARN', code: 'L', label: 'Learn', desc: 'Video & kiến thức nền tảng' },
  { key: 'APPLY', code: 'A', label: 'Apply', desc: 'Luyện tập thích ứng ZPD' },
  { key: 'REFLECT', code: 'R', label: 'Reflect', desc: 'Chốt chặng & đánh giá BKT' }
];

const classifyDomainGroup = (node) => {
  const raw = `${node?.domainCode || ''} ${node?.domainName || ''} ${node?.subjectName || ''} ${node?.chapterName || ''} ${node?.skillName || ''}`.toLowerCase();
  if (
    raw.includes('dom_soc') || raw.includes('xã hội') || raw.includes('lịch sử') ||
    raw.includes('địa lý') || raw.includes('địa lí') || raw.includes('kinh tế') ||
    raw.includes('pháp luật') || raw.includes('gdcd') || raw.includes('khxh')
  ) return 'SOC_SCI';
  if (
    raw.includes('dom_nat') || raw.includes('tự nhiên') || raw.includes('vật lý') ||
    raw.includes('vật lí') || raw.includes('hóa học') || raw.includes('hoá học') ||
    raw.includes('sinh học') || raw.includes('khtn')
  ) return 'NAT_SCI';
  if (
    raw.includes('dom_lang') || raw.includes('ngôn ngữ') || raw.includes('tiếng việt') ||
    raw.includes('ngữ văn') || raw.includes('tiếng anh') || raw.includes('english') ||
    raw.includes('đọc hiểu') || raw.includes('từ vựng')
  ) return 'LANG';
  return 'MATH';
};

const cleanSkillTitle = (name = '') =>
  String(name).replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-•]\s*/i, '').trim() || name;

const resolvePlarStepIndex = (node) => {
  if (node?._fsmStatus === 'COMPLETED') return 4;
  const s = String(node?.currentPlarStep || '').toUpperCase();
  if (s === 'COMPLETED') return 4;
  if (s === 'REFLECT') return 3;
  if (s === 'APPLY' || s === 'REMEDIAL') return 2;
  if (s === 'LEARN') return 1;
  if (s === 'PREVIEW') return 0;
  return node?._fsmStatus === 'IN_PROGRESS' ? 0 : -1;
};

const getMasteryTier = (pct, status) => {
  if (status === 'COMPLETED' || pct >= 85) return { label: 'Thành thạo cao', color: '#059669', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (pct >= 70) return { label: 'Đạt ngưỡng nắm vững', color: '#0D9488', bg: 'bg-teal-50 text-teal-700 border-teal-200' };
  if (pct > 0) return { label: 'Đang phát triển (Ưu tiên)', color: '#E11D48', bg: 'bg-rose-50 text-rose-700 border-rose-200' };
  return { label: 'Chưa đánh giá BKT', color: '#64748B', bg: 'bg-slate-100 text-slate-600 border-slate-200' };
};

const NODE_W = 236;
const NODE_H = 104;
const ROOT_W = 196;
const ROOT_H = 74;
const LAYER_GAP = 108;
const ROW_GAP = 42;
const CANVAS_PAD = 56;

export default function RoadmapDagSkillTree({
  nodes = [],
  selectedNodeId = null,
  onSelectNode,
  searchQuery = '',
  selectedGradeFilter = 0
}) {
  const [activeDomain, setActiveDomain] = useState(null);
  const [inspectedNodeId, setInspectedNodeId] = useState(null);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);

  // Interactive Pan & Zoom state
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const viewportRef = useRef(null);

  // Filter nodes by search & grade
  const scopedNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nodes.filter((n) => {
      if (selectedGradeFilter > 0 && n._gradeLevel !== selectedGradeFilter) return false;
      if (q) {
        const hay = `${n.skillName || ''} ${n.lessonName || ''} ${n.chapterName || ''} ${n.subjectName || ''} ${n.domainName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [nodes, searchQuery, selectedGradeFilter]);

  const nodesByDomain = useMemo(() => {
    const buckets = { MATH: [], LANG: [], NAT_SCI: [], SOC_SCI: [] };
    scopedNodes.forEach((n) => {
      buckets[classifyDomainGroup(n)].push(n);
    });
    Object.keys(buckets).forEach((k) => {
      buckets[k].sort((a, b) => (a.stepOrder || 0) - (b.stepOrder || 0));
    });
    return buckets;
  }, [scopedNodes]);

  useEffect(() => {
    if (activeDomain && nodesByDomain[activeDomain]?.length > 0) return;
    const activeNode = scopedNodes.find((n) => n._fsmStatus === 'IN_PROGRESS');
    if (activeNode) {
      setActiveDomain(classifyDomainGroup(activeNode));
      return;
    }
    const firstNonEmpty = DOMAIN_GROUPS.find((g) => nodesByDomain[g.key]?.length > 0);
    setActiveDomain(firstNonEmpty ? firstNonEmpty.key : 'MATH');
  }, [activeDomain, nodesByDomain, scopedNodes]);

  const currentDomainMeta = DOMAIN_GROUPS.find((g) => g.key === activeDomain) || DOMAIN_GROUPS[0];
  const domainNodes = useMemo(
    () => (activeDomain ? nodesByDomain[activeDomain] || [] : []),
    [activeDomain, nodesByDomain]
  );

  // Build TRUE Multi-Branch Layered DAG (parallel subject/grade branches + real prerequisite links + fan-out/fan-in)
  const graph = useMemo(() => {
    if (domainNodes.length === 0) {
      return { rootNode: null, nodes: [], edges: [], nodeMap: new Map(), parentsOf: new Map(), childrenOf: new Map(), width: 900, height: 420 };
    }

    const bySkillId = new Map();
    domainNodes.forEach((n) => {
      if (n.skillId) bySkillId.set(String(n.skillId).toLowerCase(), n);
    });

    // Group into parallel subject/chapter branches so the DAG visibly branches horizontally instead of 1 flat vertical column!
    const branchMap = new Map();
    domainNodes.forEach((n) => {
      const subj = n.subjectName || currentDomainMeta.shortLabel;
      const grade = n._gradeLevel > 0 ? `Lớp ${n._gradeLevel}` : '';
      const branchKey = grade ? `${subj} · ${grade}` : subj;
      if (!branchMap.has(branchKey)) {
        branchMap.set(branchKey, { key: branchKey, subject: subj, grade: n._gradeLevel || 0, nodes: [] });
      }
      branchMap.get(branchKey).nodes.push(n);
    });

    // If everything landed in 1 single branch (e.g. Toán học without grade tags), split by chapter into parallel tracks!
    let branches = Array.from(branchMap.values());
    if (branches.length === 1 && domainNodes.length > 3) {
      const chMap = new Map();
      domainNodes.forEach((n) => {
        const ch = n.chapterName || 'Chuyên đề chung';
        if (!chMap.has(ch)) chMap.set(ch, { key: ch, subject: n.subjectName || currentDomainMeta.shortLabel, grade: n._gradeLevel || 0, nodes: [] });
        chMap.get(ch).nodes.push(n);
      });
      branches = Array.from(chMap.values());
    }

    const parentsOf = new Map(); // nodeId -> array of parent nodeIds
    const childrenOf = new Map(); // nodeId -> array of child nodeIds
    domainNodes.forEach((n) => {
      parentsOf.set(n.nodeId, []);
      childrenOf.set(n.nodeId, []);
    });

    const edgeSet = new Set();
    const rawEdges = [];
    const addEdge = (srcId, tgtId, kind = 'PREREQ') => {
      if (!srcId || !tgtId || srcId === tgtId) return;
      const k = `${srcId}->${tgtId}`;
      if (edgeSet.has(k)) return;
      edgeSet.add(k);
      rawEdges.push({ id: k, srcId, tgtId, kind });
      if (parentsOf.has(tgtId)) parentsOf.get(tgtId).push(srcId);
      if (childrenOf.has(srcId)) childrenOf.get(srcId).push(tgtId);
    };

    // 1. Add real backend prerequisiteSkillIds edges if present
    domainNodes.forEach((n) => {
      const prereqs = n.prerequisiteSkillIds || n.prerequisites || [];
      if (Array.isArray(prereqs)) {
        prereqs.forEach((pid) => {
          const parentNode = bySkillId.get(String(pid).toLowerCase());
          if (parentNode && parentNode.nodeId !== n.nodeId) {
            addEdge(parentNode.nodeId, n.nodeId, 'EXPLICIT');
          }
        });
      }
    });

    // 2. Add branch topological progression edges (within each branch, ordered by stepOrder)
    // AND cross-grade progression edges (e.g., last node of Tiếng Anh 10 -> first node of Tiếng Anh 11)
    const branchesBySubject = new Map();
    branches.forEach((b) => {
      b.nodes.sort((a, b2) => (a.stepOrder || 0) - (b2.stepOrder || 0));
      for (let i = 1; i < b.nodes.length; i++) {
        addEdge(b.nodes[i - 1].nodeId, b.nodes[i].nodeId, 'TOPO');
      }
      if (!branchesBySubject.has(b.subject)) branchesBySubject.set(b.subject, []);
      branchesBySubject.get(b.subject).push(b);
    });

    // Connect grade 10 -> grade 11 -> grade 12 of the SAME subject to show true multi-grade prerequisite flow!
    branchesBySubject.forEach((list) => {
      list.sort((a, b) => a.grade - b.grade);
      for (let i = 0; i < list.length - 1; i++) {
        const prev = list[i].nodes;
        const next = list[i + 1].nodes;
        if (prev.length > 0 && next.length > 0) {
          addEdge(prev[prev.length - 1].nodeId, next[0].nodeId, 'CROSS_GRADE');
        }
      }
    });

    // Compute Longest-Path Topological Layer (column index >= 1; column 0 is Domain Root)
    const layerOf = new Map();
    const visiting = new Set();
    const computeLayer = (nid) => {
      if (layerOf.has(nid)) return layerOf.get(nid);
      if (visiting.has(nid)) return 1;
      visiting.add(nid);
      const ps = parentsOf.get(nid) || [];
      let l = 1;
      ps.forEach((pid) => {
        if (parentsOf.has(pid)) {
          l = Math.max(l, computeLayer(pid) + 1);
        }
      });
      visiting.delete(nid);
      layerOf.set(nid, l);
      return l;
    };
    domainNodes.forEach((n) => computeLayer(n.nodeId));

    // Group nodes by layer column, sort within each layer by subject & stepOrder to minimize edge crossings
    const layers = new Map();
    let maxLayer = 1;
    domainNodes.forEach((n) => {
      const l = layerOf.get(n.nodeId) || 1;
      maxLayer = Math.max(maxLayer, l);
      if (!layers.has(l)) layers.set(l, []);
      layers.get(l).push(n);
    });

    let maxNodesInLayer = 1;
    layers.forEach((arr) => {
      arr.sort((a, b) => {
        const sa = String(a.subjectName || '');
        const sb = String(b.subjectName || '');
        if (sa !== sb) return sa.localeCompare(sb, 'vi');
        return (a.stepOrder || 0) - (b.stepOrder || 0);
      });
      maxNodesInLayer = Math.max(maxNodesInLayer, arr.length);
    });

    const contentH = maxNodesInLayer * NODE_H + Math.max(0, maxNodesInLayer - 1) * ROW_GAP;
    const totalH = Math.max(420, CANVAS_PAD * 2 + contentH);
    const totalW = CANVAS_PAD * 2 + ROOT_W + LAYER_GAP + maxLayer * NODE_W + Math.max(0, maxLayer - 1) * LAYER_GAP;

    // Position Root Node centered vertically on the far left (Column 0)
    const rootNode = {
      id: `__ROOT_${activeDomain}`,
      label: currentDomainMeta.label,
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
      arr.forEach((n, idx) => {
        const y = startY + idx * (NODE_H + ROW_GAP);
        const item = {
          id: n.nodeId,
          node: n,
          layer: l,
          x,
          y,
          w: NODE_W,
          h: NODE_H
        };
        positioned.push(item);
        nodeMap.set(n.nodeId, item);
      });
    }

    // Connect Root -> all layer-1 entry nodes (nodes with 0 parents inside this domain)
    const edges = [];
    positioned.forEach((item) => {
      if ((parentsOf.get(item.id) || []).length === 0) {
        edges.push({
          id: `root->${item.id}`,
          src: rootNode,
          tgt: item,
          isRootEdge: true
        });
      }
    });

    rawEdges.forEach((re) => {
      const src = nodeMap.get(re.srcId);
      const tgt = nodeMap.get(re.tgtId);
      if (src && tgt) {
        edges.push({
          id: re.id,
          src,
          tgt,
          kind: re.kind,
          isRootEdge: false
        });
      }
    });

    return {
      rootNode,
      nodes: positioned,
      edges,
      nodeMap,
      parentsOf,
      childrenOf,
      width: totalW,
      height: totalH
    };
  }, [domainNodes, activeDomain, currentDomainMeta.label, currentDomainMeta.shortLabel]);

  // Auto-select a meaningful node to inspect when switching domains
  useEffect(() => {
    if (inspectedNodeId && graph.nodeMap.has(inspectedNodeId)) return;
    if (selectedNodeId && graph.nodeMap.has(selectedNodeId)) {
      setInspectedNodeId(selectedNodeId);
      return;
    }
    const active = domainNodes.find((n) => n._fsmStatus === 'IN_PROGRESS') || domainNodes[0] || null;
    setInspectedNodeId(active?.nodeId || null);
  }, [activeDomain, domainNodes, graph.nodeMap, inspectedNodeId, selectedNodeId]);

  // Reset pan/zoom nicely on domain change
  const handleFitView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp || !graph.width) {
      setZoom(0.9);
      setPan({ x: 20, y: 20 });
      return;
    }
    const rect = vp.getBoundingClientRect();
    const scaleX = (rect.width - 32) / graph.width;
    const scaleY = (rect.height - 32) / graph.height;
    const fitZoom = Math.max(0.58, Math.min(1.0, Number(Math.min(scaleX, scaleY).toFixed(2))));
    const offsetX = Math.max(16, Math.round((rect.width - graph.width * fitZoom) / 2));
    const offsetY = Math.max(16, Math.round((rect.height - graph.height * fitZoom) / 2));
    setZoom(fitZoom);
    setPan({ x: offsetX, y: offsetY });
  }, [graph.width, graph.height]);

  useEffect(() => {
    const timer = setTimeout(handleFitView, 40);
    return () => clearTimeout(timer);
  }, [activeDomain, handleFitView]);

  // Highlight full upstream (ancestors) & downstream (descendants) of focused node
  const focusId = hoveredNodeId || inspectedNodeId;
  const { ancestorSet, descendantSet } = useMemo(() => {
    const anc = new Set();
    const desc = new Set();
    if (!focusId || !graph.nodeMap.has(focusId)) return { ancestorSet: anc, descendantSet: desc };
    const walkUp = (id) => {
      (graph.parentsOf.get(id) || []).forEach((p) => {
        if (!anc.has(p)) {
          anc.add(p);
          walkUp(p);
        }
      });
    };
    const walkDown = (id) => {
      (graph.childrenOf.get(id) || []).forEach((c) => {
        if (!desc.has(c)) {
          desc.add(c);
          walkDown(c);
        }
      });
    };
    walkUp(focusId);
    walkDown(focusId);
    return { ancestorSet: anc, descendantSet: desc };
  }, [focusId, graph]);

  // Drag-to-pan handlers
  const handleMouseDown = (e) => {
    if (e.target.closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y)
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((z) => Math.max(0.5, Math.min(1.4, Number((z + delta).toFixed(2)))));
  };

  const buildBezierPath = (edge) => {
    const x1 = edge.src.x + edge.src.w;
    const y1 = edge.src.y + edge.src.h / 2;
    const x2 = edge.tgt.x;
    const y2 = edge.tgt.y + edge.tgt.h / 2;
    const dx = Math.max(48, Math.abs(x2 - x1) * 0.48);
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  };

  const inspectedItem = inspectedNodeId ? graph.nodeMap.get(inspectedNodeId) || null : null;
  const inspectedParents = useMemo(() => {
    if (!inspectedItem) return [];
    return (graph.parentsOf.get(inspectedItem.id) || [])
      .map((pid) => graph.nodeMap.get(pid)?.node)
      .filter(Boolean);
  }, [inspectedItem, graph]);

  const inspectedChildren = useMemo(() => {
    if (!inspectedItem) return [];
    return (graph.childrenOf.get(inspectedItem.id) || [])
      .map((cid) => graph.nodeMap.get(cid)?.node)
      .filter(Boolean);
  }, [inspectedItem, graph]);

  const stats = useMemo(() => {
    let completed = 0;
    let active = 0;
    let locked = 0;
    domainNodes.forEach((n) => {
      if (n._fsmStatus === 'COMPLETED') completed++;
      else if (n._fsmStatus === 'IN_PROGRESS') active++;
      else locked++;
    });
    return {
      total: domainNodes.length,
      completed,
      active,
      locked,
      edges: graph.edges.filter((e) => !e.isRootEdge).length,
      pct: domainNodes.length > 0 ? Math.round((completed / domainNodes.length) * 100) : 0
    };
  }, [domainNodes, graph.edges]);

  const activeNodeInAll = useMemo(
    () => nodes.find((n) => n._fsmStatus === 'IN_PROGRESS') || null,
    [nodes]
  );

  return (
    <div className="space-y-3.5">
      {/* 1. Domain Selector Tabs (Toán, Ngôn ngữ, KHTN, KHXH) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {DOMAIN_GROUPS.map((dom) => {
            const Icon = dom.icon;
            const list = nodesByDomain[dom.key] || [];
            const doneCnt = list.filter((n) => n._fsmStatus === 'COMPLETED').length;
            const isSelected = activeDomain === dom.key;
            return (
              <button
                key={dom.key}
                type="button"
                onClick={() => {
                  setActiveDomain(dom.key);
                  setInspectedNodeId(null);
                  setHoveredNodeId(null);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                  isSelected ? dom.activeCls : dom.idleCls
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{dom.label}</span>
                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${isSelected ? dom.badgeActiveCls : dom.badgeIdleCls}`}>
                  {doneCnt}/{list.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Graph Controls */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 self-start lg:self-auto">
          <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-slate-500">
            <Hand className="w-3.5 h-3.5" /> Kéo để di chuyển
          </span>
          <div className="hidden sm:block w-px h-4 bg-slate-200 mx-0.5" />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
            title="Thu nhỏ"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-extrabold text-slate-700 tabular-nums min-w-[42px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            title="Phóng to"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            title="Căn vừa toàn đồ thị"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { setZoom(0.95); setPan({ x: 24, y: 24 }); }}
            title="Đặt lại vị trí"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Legend + Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-800">
            <GitBranch className="w-4 h-4" style={{ color: currentDomainMeta.accent }} />
            <span>Đồ thị tiên quyết DAG · {stats.total} node · {stats.edges} cạnh định hướng</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Đã đạt ({stats.completed})
          </span>
          <span className="inline-flex items-center gap-1.5 text-blue-700 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            Đang học ({stats.active})
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500 font-bold">
            <span className="w-4 border-t-2 border-dashed border-slate-400" />
            Đang khóa ({stats.locked})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500">Tiến độ khối:</span>
          <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${stats.pct}%`, backgroundColor: currentDomainMeta.accent }}
            />
          </div>
          <span className="font-black text-slate-800 tabular-nums">{stats.pct}%</span>
        </div>
      </div>

      {/* 3. Main Split Workspace: Interactive Graph Canvas (Left) + Rich Node Detail Inspector (Right) */}
      {domainNodes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-14 px-4 text-center text-sm text-slate-500">
          Không có node kỹ năng nào thuộc khối <strong>{currentDomainMeta.label}</strong> khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Interactive Pannable / Zoomable DAG Graph Canvas */}
          <div
            ref={viewportRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`xl:col-span-8 relative overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] select-none min-h-[540px] max-h-[680px] ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              backgroundImage: 'radial-gradient(#cbd5e1 1.1px, transparent 1.1px)',
              backgroundSize: `${Math.round(22 * zoom)}px ${Math.round(22 * zoom)}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`
            }}
          >
            {/* Subtle hint pill */}
            <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-600 shadow-2xs pointer-events-none">
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>Bấm vào bất kỳ node nào để xem chi tiết năng lực & chuỗi tiên quyết</span>
            </div>

            {/* Transformed Graph Layer */}
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                width: graph.width,
                height: graph.height,
                position: 'relative'
              }}
            >
              {/* SVG Directed Edges Layer */}
              <svg
                width={graph.width}
                height={graph.height}
                className="absolute inset-0 pointer-events-none"
                style={{ overflow: 'visible' }}
              >
                <defs>
                  <marker id="dag-arr-done" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981" />
                  </marker>
                  <marker id="dag-arr-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={currentDomainMeta.accent} />
                  </marker>
                  <marker id="dag-arr-locked" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#94A3B8" />
                  </marker>
                  <marker id="dag-arr-highlight" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
                  </marker>
                </defs>

                {graph.edges.map((edge) => {
                  const isOnUpstream = focusId && (edge.tgt.id === focusId || ancestorSet.has(edge.tgt.id)) && (edge.isRootEdge || ancestorSet.has(edge.src.id));
                  const isOnDownstream = focusId && (edge.src.id === focusId || descendantSet.has(edge.src.id)) && descendantSet.has(edge.tgt.id);
                  const isHighlighted = isOnUpstream || isOnDownstream;

                  const tgtFsm = edge.tgt.node?._fsmStatus || 'LOCKED';
                  const srcFsm = edge.isRootEdge ? 'COMPLETED' : (edge.src.node?._fsmStatus || 'LOCKED');

                  let stroke = '#94A3B8';
                  let width = 1.75;
                  let dash = '6 4';
                  let marker = 'url(#dag-arr-locked)';
                  let opacity = focusId ? 0.22 : 0.55;

                  if (isOnUpstream) {
                    stroke = '#10B981';
                    width = 3;
                    dash = undefined;
                    marker = 'url(#dag-arr-done)';
                    opacity = 1;
                  } else if (isOnDownstream) {
                    stroke = '#F59E0B';
                    width = 2.8;
                    dash = tgtFsm === 'LOCKED' ? '7 4' : undefined;
                    marker = 'url(#dag-arr-highlight)';
                    opacity = 1;
                  } else if (srcFsm === 'COMPLETED' && tgtFsm === 'COMPLETED') {
                    stroke = '#10B981';
                    width = 2.2;
                    dash = undefined;
                    marker = 'url(#dag-arr-done)';
                    opacity = focusId ? 0.3 : 0.85;
                  } else if (srcFsm === 'COMPLETED' || tgtFsm === 'IN_PROGRESS') {
                    stroke = currentDomainMeta.accent;
                    width = 2.2;
                    dash = undefined;
                    marker = 'url(#dag-arr-active)';
                    opacity = focusId ? 0.32 : 0.9;
                  }

                  return (
                    <path
                      key={edge.id}
                      d={buildBezierPath(edge)}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={isHighlighted ? width : width}
                      strokeDasharray={dash}
                      strokeOpacity={opacity}
                      markerEnd={marker}
                      style={{ transition: 'stroke-opacity 180ms ease, stroke-width 180ms ease' }}
                    />
                  );
                })}
              </svg>

              {/* Domain Root Hub Node (Column 0) */}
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
                  className="rounded-2xl px-4 py-3 text-white shadow-md flex flex-col justify-center"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                    Khối năng lực ĐGNL
                  </div>
                  <div className="text-sm font-black leading-tight mt-0.5">
                    {graph.rootNode.label}
                  </div>
                </div>
              )}

              {/* Interactive Skill DAG Nodes */}
              {graph.nodes.map((item) => {
                const { node, x, y, w, h } = item;
                const fsm = node._fsmStatus || 'LOCKED';
                const isDone = fsm === 'COMPLETED';
                const isActive = fsm === 'IN_PROGRESS';
                const isLocked = fsm === 'LOCKED';
                const isInspected = inspectedNodeId === item.id;
                const isAnc = ancestorSet.has(item.id);
                const isDesc = descendantSet.has(item.id);
                const isDimmed = Boolean(focusId && !isInspected && !isAnc && !isDesc && hoveredNodeId !== item.id);
                const mastery = Math.round(Number(node.masteryPlt || 0) * 100);
                const pCount = (graph.parentsOf.get(item.id) || []).length;
                const cCount = (graph.childrenOf.get(item.id) || []).length;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectedNodeId(item.id)}
                    onMouseEnter={() => setHoveredNodeId(item.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    style={{ position: 'absolute', left: x, top: y, width: w, height: h }}
                    className={`rounded-2xl p-3 text-left transition-all flex flex-col justify-between cursor-pointer ${
                      isDone
                        ? 'bg-white border-2 border-emerald-400 shadow-xs hover:shadow-md'
                        : isActive
                          ? 'bg-white border-2 border-blue-600 shadow-md ring-4 ring-blue-100'
                          : 'bg-slate-50/95 border-2 border-dashed border-slate-300 hover:border-amber-400'
                    } ${isInspected ? 'ring-4 ring-offset-1 ring-amber-300 scale-[1.02] z-10' : ''} ${
                      isDimmed ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    {/* Header Row: Status Icon + Step + Mastery Badge */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                            isDone ? 'bg-emerald-600 text-white' : isActive ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : isActive ? <Play className="w-3 h-3 fill-white" /> : <Lock className="w-3 h-3" />}
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-tight text-slate-500 truncate">
                          Chặng #{node.stepOrder} · {node.subjectName || currentDomainMeta.shortLabel}{node._gradeLevel ? ` ${node._gradeLevel}` : ''}
                        </span>
                      </div>

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black shrink-0 ${
                          isDone ? 'bg-emerald-100 text-emerald-800' : isActive ? 'bg-blue-600 text-white' : 'bg-slate-200/80 text-slate-600'
                        }`}
                      >
                        {isDone ? `${mastery || 100}%` : isActive ? 'Đang học' : 'Khóa'}
                      </span>
                    </div>

                    {/* Skill Title */}
                    <div className={`text-xs font-extrabold leading-snug line-clamp-2 ${isLocked ? 'text-slate-600' : 'text-slate-900'}`}>
                      {cleanSkillTitle(node.skillName)}
                    </div>

                    {/* Footer: Mini Mastery Bar + In/Out degree indicators */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${isDone ? Math.max(mastery, 75) : mastery}%`,
                            backgroundColor: isDone ? '#10B981' : isActive ? '#2563EB' : '#94A3B8'
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">
                        {pCount > 0 ? `←${pCount}` : 'Gốc'}{cCount > 0 ? ` · ${cCount}→` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Rich Right-Hand Node Detail Inspector */}
          <div className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4 min-h-[540px] max-h-[680px] overflow-y-auto">
            {!inspectedItem ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 gap-2 py-12">
                <GitBranch className="w-8 h-8 text-slate-300" />
                <p className="text-xs font-semibold">Chọn một node trên đồ thị để xem chi tiết năng lực và chuỗi tiên quyết.</p>
              </div>
            ) : (() => {
              const node = inspectedItem.node;
              const fsm = node._fsmStatus || 'LOCKED';
              const isDone = fsm === 'COMPLETED';
              const isActive = fsm === 'IN_PROGRESS';
              const isLocked = fsm === 'LOCKED';
              const mastery = Math.round(Number(node.masteryPlt || 0) * 100);
              const tier = getMasteryTier(mastery, fsm);
              const plarIdx = resolvePlarStepIndex(node);
              const unfinishedParents = inspectedParents.filter((p) => p._fsmStatus !== 'COMPLETED');

              return (
                <>
                  <div className="space-y-4">
                    {/* Inspector Header */}
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700">
                            Chặng #{node.stepOrder} · Tầng Topo {inspectedItem.layer}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            isDone ? 'bg-emerald-100 text-emerald-800' : isActive ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {isDone ? 'Đã đạt năng lực' : isActive ? 'Đang mở khóa học' : 'Đang bị khóa'}
                          </span>
                        </div>
                        <h3 className="text-sm font-black text-slate-900 leading-snug">
                          {cleanSkillTitle(node.skillName)}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectedNodeId(null)}
                        title="Bỏ chọn node"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Section A: Skill Mastery Meter (BKT) */}
                    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                          <Target className="w-3.5 h-3.5 text-blue-600" />
                          Độ thành thạo kỹ năng (BKT)
                        </span>
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${tier.bg}`}>
                          {tier.label}
                        </span>
                      </div>

                      <div className="flex items-end justify-between">
                        <span className="text-2xl font-black tabular-nums" style={{ color: tier.color }}>
                          {mastery}%
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          Ngưỡng mở khóa chuẩn: <strong className="text-slate-700">85%</strong>
                        </span>
                      </div>

                      <div className="relative h-2.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.min(100, mastery)}%`, backgroundColor: tier.color }}
                        />
                        {/* 85% threshold marker */}
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-slate-800/70"
                          style={{ left: '85%' }}
                          title="Ngưỡng thành thạo 85%"
                        />
                      </div>
                    </div>

                    {/* Section B: Why Achieved / Why Locked (Prerequisite Reasoning) */}
                    {isDone ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1.5 text-xs">
                        <div className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                          <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Vì sao bạn đã đạt được node này?</span>
                        </div>
                        <p className="text-emerald-900/90 leading-relaxed">
                          {mastery >= 70
                            ? `Hệ thống ghi nhận độ thành thạo BKT đạt ${mastery}% qua bài đánh giá năng lực / lộ trình PLAR, đáp ứng chuẩn nắm vững kỹ năng "${cleanSkillTitle(node.skillName)}".`
                            : `Bạn đã hoàn thành đầy đủ 4 bước P-L-A-R cho chặng này và mở khóa các chặng phụ thuộc tiếp theo.`}
                        </p>
                      </div>
                    ) : isLocked ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 space-y-2 text-xs">
                        <div className="flex items-center gap-1.5 font-extrabold text-amber-950">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Vì sao node này đang bị khóa?</span>
                        </div>
                        <p className="text-amber-900/90 leading-relaxed">
                          {node.prerequisiteNote ||
                            (unfinishedParents.length > 0
                              ? `Theo quan hệ tiên quyết DAG, bạn cần hoàn thành ${unfinishedParents.length} chặng nền tảng bên dưới (đạt BKT ≥ 85% hoặc xong 4 bước P-L-A-R) trước khi mở khóa kỹ năng này.`
                              : 'Chặng này nằm sau chặng đang học theo thứ tự Topological Sort để đảm bảo mạch kiến thức một chiều.')}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-1.5 text-xs">
                        <div className="flex items-center gap-1.5 font-extrabold text-blue-900">
                          <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                          <span>Chặng trọng tâm đang mở khóa</span>
                        </div>
                        <p className="text-blue-900/90 leading-relaxed">
                          Tất cả điều kiện tiên quyết đã hợp lệ. Hoàn thành đủ 4 pha P-L-A-R để nâng BKT lên ≥ 85% và tự động mở khóa chặng kế tiếp.
                        </p>
                      </div>
                    )}

                    {/* Section C: Study Content & PLAR 4-Step Progress */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                        <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                        <span>Chi tiết nội dung học tập</span>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 p-3 space-y-1.5 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Môn / Khối:</span>
                          <span className="font-bold text-slate-800 text-right">
                            {node.subjectName || currentDomainMeta.shortLabel}{node._gradeLevel ? ` · Lớp ${node._gradeLevel}` : ''}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500 shrink-0">Chương:</span>
                          <span className="font-bold text-slate-800 text-right line-clamp-2">{node.chapterName || 'Chuyên đề tổng hợp'}</span>
                        </div>
                        {node.lessonName && (
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-500 shrink-0">Bài học:</span>
                            <span className="font-bold text-slate-800 text-right line-clamp-2">{node.lessonName}</span>
                          </div>
                        )}

                        {/* 4-Step PLAR Progress Strip */}
                        <div className="pt-2 mt-1 border-t border-slate-100">
                          <div className="text-[11px] font-bold text-slate-500 mb-1.5">Tiến trình 4 bước P-L-A-R:</div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {PLAR_STEPS_META.map((step, idx) => {
                              const stepDone = plarIdx > idx || isDone;
                              const stepCurrent = !isDone && plarIdx === idx;
                              return (
                                <div
                                  key={step.key}
                                  title={`${step.label}: ${step.desc}`}
                                  className={`rounded-lg px-2 py-1.5 text-center border text-[10px] font-extrabold ${
                                    stepDone
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                      : stepCurrent
                                        ? 'bg-blue-600 border-blue-600 text-white'
                                        : 'bg-slate-50 border-slate-200 text-slate-400'
                                  }`}
                                >
                                  <div>{step.code}</div>
                                  <div className="text-[9px] font-semibold opacity-90 truncate">{step.label}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section D: Upstream Prerequisites (Parents) & Downstream Unlocks (Children) */}
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mb-1.5">
                          <Layers className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Điều kiện tiên quyết ({inspectedParents.length})</span>
                        </div>
                        {inspectedParents.length === 0 ? (
                          <div className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                            Đây là <strong>node gốc nền tảng</strong> — không yêu cầu hoàn thành node nào trước đó.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {inspectedParents.map((p) => {
                              const pDone = p._fsmStatus === 'COMPLETED';
                              const pPct = Math.round(Number(p.masteryPlt || 0) * 100);
                              return (
                                <button
                                  key={p.nodeId}
                                  type="button"
                                  onClick={() => setInspectedNodeId(p.nodeId)}
                                  className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/40 px-3 py-2 text-left transition-colors cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    {pDone ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    ) : (
                                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    )}
                                    <span className="text-xs font-bold text-slate-800 truncate">
                                      #{p.stepOrder}: {cleanSkillTitle(p.skillName)}
                                    </span>
                                  </div>
                                  <span className={`text-[10px] font-black shrink-0 ${pDone ? 'text-emerald-700' : 'text-amber-700'}`}>
                                    {pDone ? `Đạt ${pPct || 100}%` : `${pPct}%`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mb-1.5">
                          <Unlock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Mở khóa chặng tiếp theo ({inspectedChildren.length})</span>
                        </div>
                        {inspectedChildren.length === 0 ? (
                          <div className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                            Đây là <strong>node đích cuối nhánh</strong> trong khối {currentDomainMeta.shortLabel}.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {inspectedChildren.map((c) => {
                              const cLocked = c._fsmStatus === 'LOCKED';
                              return (
                                <button
                                  key={c.nodeId}
                                  type="button"
                                  onClick={() => setInspectedNodeId(c.nodeId)}
                                  className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 hover:border-amber-300 bg-slate-50/70 hover:bg-amber-50/40 px-3 py-2 text-left transition-colors cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span className="text-xs font-bold text-slate-800 truncate">
                                      #{c.stepOrder}: {cleanSkillTitle(c.skillName)}
                                    </span>
                                  </div>
                                  <span className={`text-[10px] font-bold shrink-0 ${cLocked ? 'text-slate-500' : 'text-emerald-700'}`}>
                                    {cLocked ? 'Đang khóa' : 'Đã mở'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Primary Action CTA at bottom of Inspector */}
                  <div className="pt-3 border-t border-slate-100">
                    {!isLocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectNode?.(node.nodeId)}
                        className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer ${
                          isDone ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>{isDone ? 'Xem lại bài học & Luyện tập P-L-A-R' : 'Vào học 4 bước P-L-A-R ngay'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : activeNodeInAll ? (
                      <button
                        type="button"
                        onClick={() => onSelectNode?.(activeNodeInAll.nodeId)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer"
                      >
                        <span>Học chặng đang mở (#{activeNodeInAll.stepOrder}) để mở khóa</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
