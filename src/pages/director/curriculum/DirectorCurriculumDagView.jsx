import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GitBranch,
  Loader2,
  Maximize2,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import contentService from '../../../services/contentService.js';
import { renderKatexHtml } from '../../../components/common/MathText.jsx';

function InlineMathLabel({ text = '' }) {
  const str = String(text || '');
  if (!str.includes('$') && !str.includes('\\(')) return str;
  const parts = str.split(/(\$[^$]+\$|\\\([^)]+\\\))/g);
  return parts.map((part, i) => {
    if (
      (part.startsWith('$') && part.endsWith('$') && part.length > 2) ||
      (part.startsWith('\\(') && part.endsWith('\\)'))
    ) {
      const expr = part.startsWith('$') ? part.slice(1, -1) : part.slice(2, -2);
      const html = renderKatexHtml(expr, false);
      if (html) {
        return <span key={i} className="inline-block align-baseline" dangerouslySetInnerHTML={{ __html: html }} />;
      }
    }
    return <span key={i}>{part}</span>;
  });
}

const DOMAIN_TABS = [
  { key: 'MATH', label: 'Toán & Tư duy Logic', accent: '#2563EB', dot: 'bg-blue-600' },
  { key: 'LANG', label: 'Sử dụng Ngôn ngữ', accent: '#D97706', dot: 'bg-amber-500' },
  { key: 'NAT_SCI', label: 'Khoa học Tự nhiên', accent: '#0D9488', dot: 'bg-teal-600' },
  { key: 'SOC_SCI', label: 'Khoa học Xã hội', accent: '#059669', dot: 'bg-emerald-600' }
];

function classifyDomainKey(domain) {
  const code = String(domain?.domainCode || '').toUpperCase();
  const title = String(domain?.title || '').toLowerCase();
  if (code.includes('MATH') || title.includes('toán') || title.includes('logic')) return 'MATH';
  if (code.includes('LANG') || title.includes('ngôn ngữ') || title.includes('tiếng') || title.includes('văn')) return 'LANG';
  if (code.includes('NAT') || title.includes('tự nhiên') || title.includes('vật lí') || title.includes('hóa') || title.includes('sinh')) return 'NAT_SCI';
  if (code.includes('SOC') || title.includes('xã hội') || title.includes('lịch sử') || title.includes('địa lí')) return 'SOC_SCI';
  return 'MATH';
}

function parseChapterMeta(chapterName = '', domainKey = 'MATH') {
  const mSg = chapterName.match(/\(([^–\-()]+?)\s*[–\-]\s*Lớp\s*(\d+)\)/i);
  const subject = mSg ? mSg[1].trim() : domainKey === 'MATH' ? 'Tư duy Logic & Số liệu' : 'Chuyên đề chung';
  const grade = mSg ? Number(mSg[2]) : 0;
  const mNum = chapterName.match(/(?:Chương|Chuyên đề|Chủ đề|Phần)\s*(\d+)/i);
  const chapterNum = mNum ? Number(mNum[1]) : 999;
  return { subject, grade, chapterNum };
}

function computeTopologicalColumns(nodes, edges) {
  const idSet = new Set(nodes.map((n) => n.id));
  const indeg = new Map(nodes.map((n) => [n.id, 0]));
  const out = new Map(nodes.map((n) => [n.id, []]));
  edges.forEach((e) => {
    if (!idSet.has(e.source) || !idSet.has(e.target) || e.source === e.target) return;
    out.get(e.source).push(e.target);
    indeg.set(e.target, (indeg.get(e.target) || 0) + 1);
  });

  const col = new Map();
  const queue = [];
  nodes.forEach((n) => {
    if ((indeg.get(n.id) || 0) === 0) {
      col.set(n.id, 0);
      queue.push(n.id);
    }
  });

  while (queue.length > 0) {
    const u = queue.shift();
    const uCol = col.get(u) || 0;
    for (const v of out.get(u) || []) {
      const nextCol = Math.max(col.get(v) || 0, uCol + 1);
      col.set(v, nextCol);
      indeg.set(v, (indeg.get(v) || 0) - 1);
      if (indeg.get(v) === 0) queue.push(v);
    }
  }

  nodes.forEach((n, idx) => {
    if (!col.has(n.id)) col.set(n.id, idx % 4);
  });

  return col;
}

/**
 * Academic Director Curriculum DAG View.
 * Shows the real 962-skill curriculum & 943 SkillPrerequisites edges with ZERO student personal progress,
 * locks, or study buttons. Supports Chapter DAG overview and Skill-level DAG drilldown.
 */
export default function DirectorCurriculumDagView({ onSwitchToTextbook }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rawDomains, setRawDomains] = useState([]);

  const [activeDomain, setActiveDomain] = useState('MATH');
  const [activeChapterId, setActiveChapterId] = useState(null); // null = Chapter DAG, string = Skill DAG inside chapter
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Pan & Zoom state (Default 100%, Left-click select, Right-drag pan, Wheel zoom)
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 32, y: 28 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const viewportRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    contentService
      .getCurriculum()
      .then((res) => {
        if (!mounted) return;
        const arr = Array.isArray(res) ? res : res?.domains || res?.data || [];
        setRawDomains(arr);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err?.message || 'Không thể tải dữ liệu khung kỹ năng DAG.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Build normalized graph index across all 4 V-ACT domains
  const graphData = useMemo(() => {
    const prereqLookup = new Map();
    rawDomains.forEach((dom) => {
      (dom.skills || []).forEach((sk) => {
        const sid = String(sk.skillId || sk.id || '');
        if (!sid) return;
        const pIds = Array.isArray(sk.prerequisiteIds)
          ? sk.prerequisiteIds.map(String)
          : Array.isArray(sk.prerequisiteSkillIds)
            ? sk.prerequisiteSkillIds.map(String)
            : [];
        if (pIds.length > 0) prereqLookup.set(sid, pIds);
      });
    });

    const skillsById = new Map();
    const chaptersById = new Map();
    const byDomain = { MATH: [], LANG: [], NAT_SCI: [], SOC_SCI: [] };
    const domainStats = {
      MATH: { chapters: 0, skills: 0, edges: 0 },
      LANG: { chapters: 0, skills: 0, edges: 0 },
      NAT_SCI: { chapters: 0, skills: 0, edges: 0 },
      SOC_SCI: { chapters: 0, skills: 0, edges: 0 }
    };

    rawDomains.forEach((dom) => {
      const domainKey = classifyDomainKey(dom);
      (dom.chapters || []).forEach((ch) => {
        const chId = String(ch.chapterId || ch.id || ch.name);
        const chName = ch.name || ch.chapterName || 'Chương';
        const { subject, grade, chapterNum } = parseChapterMeta(chName, domainKey);
        const chapterSkills = [];

        (ch.lessons || []).forEach((les, lesIdx) => {
          const lesName = les.name || les.lessonName || `Bài ${lesIdx + 1}`;
          (les.patterns || []).forEach((pat, patIdx) => {
            const sid = String(pat.patternId || pat.skillId || pat.id || `${chId}_${lesIdx}_${patIdx}`);
            const patPrereqs =
              prereqLookup.get(sid) ||
              (Array.isArray(pat.prerequisiteIds) ? pat.prerequisiteIds.map(String) : []) ||
              (Array.isArray(pat.prerequisiteSkillIds) ? pat.prerequisiteSkillIds.map(String) : []);

            const skillObj = {
              id: sid,
              name: pat.name || pat.patternName || `Kỹ năng ${patIdx + 1}`,
              chapterId: chId,
              chapterName: chName,
              lessonName: lesName,
              domainKey,
              subject,
              grade,
              weight: pat.weight ?? 0.04,
              questionCount: Number(pat.questionCount ?? (Array.isArray(pat.questions) ? pat.questions.length : 0)),
              hasTheory: Boolean(pat.theoryRecap || pat.theory || pat.solutionMethod),
              prerequisiteIds: patPrereqs,
              unlocksIds: []
            };
            skillsById.set(sid, skillObj);
            chapterSkills.push(skillObj);
          });
        });

        const chapterObj = {
          id: chId,
          name: chName,
          code: ch.code || '',
          domainKey,
          subject,
          grade,
          chapterNum,
          lessonCount: (ch.lessons || []).length,
          skills: chapterSkills,
          prereqChapterIds: []
        };
        chaptersById.set(chId, chapterObj);
        if (byDomain[domainKey]) {
          byDomain[domainKey].push(chapterObj);
          domainStats[domainKey].chapters += 1;
          domainStats[domainKey].skills += chapterSkills.length;
        }
      });
    });

    // Populate reverse unlocks & cross-chapter edges from real SkillPrerequisites
    skillsById.forEach((sk) => {
      sk.prerequisiteIds = sk.prerequisiteIds.filter((pid) => pid !== sk.id && skillsById.has(pid));
      domainStats[sk.domainKey].edges += sk.prerequisiteIds.length;
      sk.prerequisiteIds.forEach((pid) => {
        const pre = skillsById.get(pid);
        if (pre) {
          pre.unlocksIds.push(sk.id);
          if (pre.chapterId !== sk.chapterId) {
            const ch = chaptersById.get(sk.chapterId);
            if (ch && !ch.prereqChapterIds.includes(pre.chapterId)) {
              ch.prereqChapterIds.push(pre.chapterId);
            }
          }
        }
      });
    });

    return { skillsById, chaptersById, byDomain, domainStats };
  }, [rawDomains]);

  // Reset pan/zoom when switching domain or drilldown level
  const resetView = useCallback(() => {
    setScale(1);
    setPan({ x: 32, y: 28 });
  }, []);

  useEffect(() => {
    resetView();
  }, [activeDomain, activeChapterId, resetView]);

  // Compute layout for either Tier 1 (Chapter DAG) or Tier 2 (Skill DAG inside activeChapterId)
  const layout = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (!activeChapterId) {
      // TIER 1: Chapter-level DAG grouped by parallel (Subject × Grade) tracks
      const domainChapters = (graphData.byDomain[activeDomain] || []).filter((ch) => {
        if (!q) return true;
        return (
          ch.name.toLowerCase().includes(q) ||
          ch.subject.toLowerCase().includes(q) ||
          ch.skills.some((s) => s.name.toLowerCase().includes(q))
        );
      });

      const trackMap = new Map();
      domainChapters.forEach((ch) => {
        const tKey = `${ch.subject}::${ch.grade}`;
        if (!trackMap.has(tKey)) {
          trackMap.set(tKey, {
            key: tKey,
            label: ch.grade > 0 ? `${ch.subject} · Lớp ${ch.grade}` : ch.subject,
            subject: ch.subject,
            grade: ch.grade,
            items: []
          });
        }
        trackMap.get(tKey).items.push(ch);
      });

      const tracks = Array.from(trackMap.values()).sort(
        (a, b) => a.subject.localeCompare(b.subject, 'vi') || a.grade - b.grade
      );

      const CARD_W = 270;
      const CARD_H = 104;
      const COL_GAP = 64;
      const ROW_GAP = 32;
      const ROOT_W = 196;
      const START_X = ROOT_W + 76;

      const nodes = [];
      const posById = new Map();
      const totalH = Math.max(1, tracks.length) * (CARD_H + ROW_GAP);
      const rootNode = {
        id: '__DOMAIN_ROOT__',
        x: 20,
        y: Math.max(24, totalH / 2 - 44),
        w: ROOT_W,
        h: 76,
        title: DOMAIN_TABS.find((d) => d.key === activeDomain)?.label || 'Khung chương trình',
        subtitle: `${domainChapters.length} chương`
      };

      let maxX = START_X + CARD_W;
      tracks.forEach((tr, rIdx) => {
        tr.items.sort((a, b) => a.chapterNum - b.chapterNum || a.name.localeCompare(b.name, 'vi'));
        tr.items.forEach((ch, cIdx) => {
          const x = START_X + cIdx * (CARD_W + COL_GAP);
          const y = 24 + rIdx * (CARD_H + ROW_GAP);
          maxX = Math.max(maxX, x + CARD_W + 60);
          const node = {
            id: ch.id,
            x,
            y,
            w: CARD_W,
            h: CARD_H,
            data: ch,
            trackLabel: tr.label,
            isEntry: ch.prereqChapterIds.length === 0
          };
          nodes.push(node);
          posById.set(ch.id, node);
        });
      });

      const edges = [];
      nodes.forEach((n) => {
        const ch = n.data;
        const realPrereqs = ch.prereqChapterIds.filter((pid) => posById.has(pid));
        if (realPrereqs.length === 0) {
          edges.push({
            id: `root->${n.id}`,
            source: '__DOMAIN_ROOT__',
            target: n.id,
            sx: rootNode.x + rootNode.w,
            sy: rootNode.y + rootNode.h / 2,
            tx: n.x,
            ty: n.y + n.h / 2,
            isRoot: true
          });
        } else {
          realPrereqs.forEach((pid) => {
            const src = posById.get(pid);
            edges.push({
              id: `${pid}->${n.id}`,
              source: pid,
              target: n.id,
              sx: src.x + src.w,
              sy: src.y + src.h / 2,
              tx: n.x,
              ty: n.y + n.h / 2,
              isRoot: false
            });
          });
        }
      });

      return {
        mode: 'chapter',
        rootNode,
        nodes,
        edges,
        canvasW: maxX + 120,
        canvasH: totalH + 100
      };
    }

    // TIER 2: Real Skill-level DAG inside activeChapterId
    const chapter = graphData.chaptersById.get(activeChapterId);
    const skills = (chapter?.skills || []).filter((s) =>
      !q ? true : s.name.toLowerCase().includes(q) || s.lessonName.toLowerCase().includes(q)
    );
    const skillIdSet = new Set(skills.map((s) => s.id));
    const rawEdges = [];
    skills.forEach((sk) => {
      sk.prerequisiteIds.forEach((pid) => {
        if (skillIdSet.has(pid)) {
          rawEdges.push({ source: pid, target: sk.id });
        }
      });
    });

    const colMap = computeTopologicalColumns(skills, rawEdges);
    const cols = new Map();
    skills.forEach((sk) => {
      const c = colMap.get(sk.id) || 0;
      if (!cols.has(c)) cols.set(c, []);
      cols.get(c).push(sk);
    });

    const CARD_W = 280;
    const CARD_H = 112;
    const COL_GAP = 72;
    const ROW_GAP = 28;

    const nodes = [];
    const posById = new Map();
    let maxCol = 0;
    let maxRows = 1;

    Array.from(cols.entries())
      .sort((a, b) => a[0] - b[0])
      .forEach(([cIdx, list]) => {
        maxCol = Math.max(maxCol, cIdx);
        maxRows = Math.max(maxRows, list.length);
        list.forEach((sk, rIdx) => {
          const x = 32 + cIdx * (CARD_W + COL_GAP);
          const y = 32 + rIdx * (CARD_H + ROW_GAP);
          const node = {
            id: sk.id,
            x,
            y,
            w: CARD_W,
            h: CARD_H,
            data: sk,
            isEntry: sk.prerequisiteIds.filter((pid) => skillIdSet.has(pid)).length === 0
          };
          nodes.push(node);
          posById.set(sk.id, node);
        });
      });

    const edges = rawEdges
      .filter((e) => posById.has(e.source) && posById.has(e.target))
      .map((e) => {
        const src = posById.get(e.source);
        const tgt = posById.get(e.target);
        return {
          id: `${e.source}->${e.target}`,
          source: e.source,
          target: e.target,
          sx: src.x + src.w,
          sy: src.y + src.h / 2,
          tx: tgt.x,
          ty: tgt.y + tgt.h / 2,
          isRoot: false
        };
      });

    return {
      mode: 'skill',
      rootNode: null,
      nodes,
      edges,
      canvasW: (maxCol + 1) * (CARD_W + COL_GAP) + 120,
      canvasH: maxRows * (CARD_H + ROW_GAP) + 120
    };
  }, [activeChapterId, activeDomain, graphData, searchQuery]);

  // Right-click pan & Wheel zoom handlers
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setScale((prev) => Math.min(1.6, Math.max(0.45, Number((prev + delta).toFixed(2)))));
  }, []);

  const handleMouseDown = (e) => {
    if (e.button === 2 || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    }
  };

  const handleMouseMove = (e) => {
    if (!isPanning) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPan({ x: panStartRef.current.panX + dx, y: panStartRef.current.panY + dy });
  };

  const handleMouseUp = () => setIsPanning(false);

  const fitToView = () => {
    const el = viewportRef.current;
    if (!el) return;
    const s = Math.min(1, (el.clientWidth - 48) / Math.max(1, layout.canvasW));
    setScale(Math.max(0.45, Number(s.toFixed(2))));
    setPan({ x: 24, y: 24 });
  };

  const activeChapterObj = activeChapterId ? graphData.chaptersById.get(activeChapterId) : null;
  const selectedChapter = !activeChapterId && selectedId ? graphData.chaptersById.get(selectedId) : null;
  const selectedSkill = activeChapterId && selectedId ? graphData.skillsById.get(selectedId) : null;
  const highlightId = hoveredId || selectedId;

  const activeDomainMeta = DOMAIN_TABS.find((d) => d.key === activeDomain) || DOMAIN_TABS[0];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-14 flex flex-col items-center justify-center gap-3 text-sm text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span>Đang nạp đồ thị kỹ năng DAG &amp; quan hệ tiên quyết...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-2">
        <p className="text-sm font-bold text-rose-800">Không thể tải Sơ đồ DAG kỹ năng</p>
        <p className="text-xs text-slate-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 w-full">
      {/* Top Bar: 4 Domain Tabs + Search */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DOMAIN_TABS.map((d) => {
            const st = graphData.domainStats[d.key];
            const isActive = activeDomain === d.key;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => {
                  setActiveDomain(d.key);
                  setActiveChapterId(null);
                  setSelectedId(null);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/80'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : d.dot}`} />
                <span>{d.label}</span>
                <span className={`tabular-nums text-[11px] ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                  {st.skills} kỹ năng
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeChapterId ? 'Tìm kỹ năng trong chương...' : 'Tìm chương, môn, kỹ năng...'}
              className="pl-8 pr-7 py-2 w-56 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl tabular-nums">
            <GitBranch className="w-3.5 h-3.5 text-blue-600" />
            <span>
              <strong className="text-slate-900">{graphData.domainStats[activeDomain].edges}</strong> cạnh tiên quyết
            </span>
          </div>
        </div>
      </div>

      {/* Breadcrumb bar when drilled into a specific Chapter's Skill DAG */}
      {activeChapterObj && (
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveChapterId(null);
                setSelectedId(activeChapterObj.id);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại Sơ đồ Chương</span>
            </button>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">{activeChapterObj.name}</div>
              <div className="text-[11px] text-slate-600 tabular-nums">
                {activeChapterObj.lessonCount} bài học · {activeChapterObj.skills.length} kỹ năng thực tế · {layout.edges.length} liên kết tiên quyết trong chương
              </div>
            </div>
          </div>

          {onSwitchToTextbook && (
            <button
              type="button"
              onClick={onSwitchToTextbook}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer shrink-0"
            >
              Chuyển sang biên soạn SGK →
            </button>
          )}
        </div>
      )}

      {/* Main Interactive DAG Canvas */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative h-[680px] rounded-2xl border border-slate-200 bg-white overflow-hidden select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-default'
        }`}
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: '0 0',
            width: layout.canvasW,
            height: layout.canvasH
          }}
          className="relative"
        >
          {/* SVG Directed Prerequisite Edges */}
          <svg
            width={layout.canvasW}
            height={layout.canvasH}
            className="absolute inset-0 pointer-events-none"
          >
            <defs>
              <marker id="dir-arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#94A3B8" />
              </marker>
              <marker id="dir-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#2563EB" />
              </marker>
            </defs>

            {layout.edges.map((e) => {
              const isRelated = highlightId && (e.source === highlightId || e.target === highlightId);
              const dx = Math.max(40, Math.abs(e.tx - e.sx) * 0.45);
              const d = `M ${e.sx} ${e.sy} C ${e.sx + dx} ${e.sy}, ${e.tx - dx} ${e.ty}, ${e.tx} ${e.ty}`;
              return (
                <path
                  key={e.id}
                  d={d}
                  fill="none"
                  stroke={isRelated ? '#2563EB' : e.isRoot ? '#CBD5E1' : '#94A3B8'}
                  strokeWidth={isRelated ? 2.4 : 1.5}
                  strokeDasharray={e.isRoot ? '4 4' : undefined}
                  markerEnd={isRelated ? 'url(#dir-arrow-active)' : 'url(#dir-arrow-muted)'}
                />
              );
            })}
          </svg>

          {/* Domain Root Node (Tier 1 only) */}
          {layout.rootNode && (
            <div
              style={{
                left: layout.rootNode.x,
                top: layout.rootNode.y,
                width: layout.rootNode.w,
                height: layout.rootNode.h
              }}
              className="absolute rounded-2xl bg-slate-900 text-white px-4 py-3 flex flex-col justify-center shadow-sm"
            >
              <span className="text-[11px] font-semibold text-sky-300">{layout.rootNode.subtitle}</span>
              <span className="text-sm font-bold leading-snug truncate">{layout.rootNode.title}</span>
            </div>
          )}

          {/* Graph Nodes */}
          {layout.nodes.map((node) => {
            const isSelected = selectedId === node.id;
            const isHovered = hoveredId === node.id;

            if (layout.mode === 'chapter') {
              const ch = node.data;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  onDoubleClick={() => {
                    setActiveChapterId(ch.id);
                    setSelectedId(null);
                  }}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
                  className={`absolute text-left rounded-2xl bg-white p-3.5 border transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                      : isHovered
                        ? 'border-blue-400 shadow-sm'
                        : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-blue-700 truncate">{node.trackLabel}</span>
                    {node.isEntry ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold shrink-0">
                        Mở đầu
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium tabular-nums shrink-0">
                        {ch.prereqChapterIds.length} tiên quyết
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                    {ch.name}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 tabular-nums pt-1 border-t border-slate-100">
                    <span>{ch.lessonCount} bài học</span>
                    <strong className="text-slate-800">{ch.skills.length} kỹ năng</strong>
                  </div>
                </button>
              );
            }

            // Skill Node (Tier 2)
            const sk = node.data;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
                className={`absolute text-left rounded-2xl bg-white p-3.5 border transition-all flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/20 shadow-md'
                    : isHovered
                      ? 'border-blue-400 shadow-sm'
                      : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-slate-600 truncate">{sk.lessonName}</span>
                  {node.isEntry && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold shrink-0">
                      Nền tảng
                    </span>
                  )}
                </div>

                <div className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                  <InlineMathLabel text={sk.name} />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600 tabular-nums pt-1 border-t border-slate-100">
                  <span>{sk.questionCount} câu hỏi</span>
                  <span>
                    {sk.prerequisiteIds.length} trước · {sk.unlocksIds.length} sau
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom-Left Hint + Legend */}
        <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-3 px-3 py-2 rounded-xl bg-white/95 border border-slate-200 text-[11px] text-slate-600 shadow-xs">
          <span>
            <strong className="text-slate-900">Trái:</strong> Chọn {!activeChapterId ? '(Nháy đúp: mở kỹ năng)' : ''}
          </span>
          <span>
            <strong className="text-slate-900">Phải:</strong> Kéo
          </span>
          <span>
            <strong className="text-slate-900">Cuộn:</strong> Zoom
          </span>
        </div>

        {/* Bottom-Right Zoom Controls */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/95 border border-slate-200 shadow-xs text-xs">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.45, Number((s - 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            aria-label="Thu nhỏ"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="px-2 font-semibold text-slate-800 tabular-nums min-w-[46px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.6, Number((s + 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            aria-label="Phóng to"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={fitToView}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            aria-label="Vừa khung nhìn"
            title="Vừa khung nhìn"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
            aria-label="Đặt lại 100%"
            title="Đặt lại 100%"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Floating Right Inspector Drawer (Chapter or Skill Details — Director Governance View) */}
        {(selectedChapter || selectedSkill) && (
          <aside className="absolute top-3 right-3 bottom-16 w-[340px] max-w-[calc(100%-24px)] bg-white rounded-2xl border border-slate-200 shadow-lg flex flex-col overflow-hidden z-20">
            {selectedChapter ? (
              <>
                <div className="p-4 border-b border-slate-200 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-blue-700">
                      {activeDomainMeta.label} · {selectedChapter.subject}
                      {selectedChapter.grade > 0 ? ` · Lớp ${selectedChapter.grade}` : ''}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                      {selectedChapter.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                    aria-label="Đóng chi tiết"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto flex-1 space-y-4 text-xs">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-base font-bold text-slate-900 tabular-nums">{selectedChapter.lessonCount}</div>
                      <div className="text-[11px] text-slate-600">Bài học</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-base font-bold text-slate-900 tabular-nums">{selectedChapter.skills.length}</div>
                      <div className="text-[11px] text-slate-600">Kỹ năng</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-base font-bold text-blue-700 tabular-nums">{selectedChapter.prereqChapterIds.length}</div>
                      <div className="text-[11px] text-slate-600">Tiên quyết</div>
                    </div>
                  </div>

                  {selectedChapter.prereqChapterIds.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="font-bold text-slate-800">Chương tiên quyết</div>
                      {selectedChapter.prereqChapterIds.map((pid) => {
                        const pCh = graphData.chaptersById.get(pid);
                        if (!pCh) return null;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => setSelectedId(pid)}
                            className="w-full text-left px-3 py-2 rounded-xl bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200 text-blue-900 font-semibold transition-colors cursor-pointer"
                          >
                            ← {pCh.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-800">Danh sách kỹ năng ({selectedChapter.skills.length})</div>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {selectedChapter.skills.map((sk) => (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() => {
                            setActiveChapterId(selectedChapter.id);
                            setSelectedId(sk.id);
                          }}
                          className="w-full text-left px-3 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              <InlineMathLabel text={sk.name} />
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {sk.lessonName} · {sk.questionCount} câu hỏi
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveChapterId(selectedChapter.id);
                      setSelectedId(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <span>Mở Sơ đồ DAG kỹ năng</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-4 border-b border-slate-200 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-blue-700 truncate">
                      {selectedSkill.lessonName}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                      <InlineMathLabel text={selectedSkill.name} />
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                    aria-label="Đóng chi tiết"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto flex-1 space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] text-slate-600">Ngân hàng câu hỏi</div>
                      <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {selectedSkill.questionCount} câu
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[11px] text-slate-600">Học liệu lý thuyết</div>
                      <div className={`text-sm font-bold mt-0.5 ${selectedSkill.hasTheory ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {selectedSkill.hasTheory ? 'Đã có học liệu' : 'Chưa bổ sung'}
                      </div>
                    </div>
                  </div>

                  {/* Upstream Prerequisites */}
                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-800">
                      Kỹ năng tiên quyết ({selectedSkill.prerequisiteIds.length})
                    </div>
                    {selectedSkill.prerequisiteIds.length === 0 ? (
                      <p className="text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                        Kỹ năng nền tảng mở đầu (không có kỹ năng tiên quyết trước đó).
                      </p>
                    ) : (
                      selectedSkill.prerequisiteIds.map((pid) => {
                        const pre = graphData.skillsById.get(pid);
                        if (!pre) return null;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => {
                              setActiveChapterId(pre.chapterId);
                              setSelectedId(pre.id);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200 text-slate-900 transition-colors cursor-pointer"
                          >
                            <div className="font-semibold">
                              ← <InlineMathLabel text={pre.name} />
                            </div>
                            <div className="text-[11px] text-slate-600 truncate mt-0.5">
                              {pre.chapterName}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Downstream Unlocks */}
                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-800">
                      Mở khóa kỹ năng tiếp theo ({selectedSkill.unlocksIds.length})
                    </div>
                    {selectedSkill.unlocksIds.length === 0 ? (
                      <p className="text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                        Kỹ năng chốt cuối nhánh hiện tại.
                      </p>
                    ) : (
                      selectedSkill.unlocksIds.map((nid) => {
                        const nxt = graphData.skillsById.get(nid);
                        if (!nxt) return null;
                        return (
                          <button
                            key={nid}
                            type="button"
                            onClick={() => {
                              setActiveChapterId(nxt.chapterId);
                              setSelectedId(nxt.id);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200 text-slate-900 transition-colors cursor-pointer"
                          >
                            <div className="font-semibold">
                              → <InlineMathLabel text={nxt.name} />
                            </div>
                            <div className="text-[11px] text-slate-600 truncate mt-0.5">
                              {nxt.chapterName}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {onSwitchToTextbook && (
                  <div className="p-3.5 border-t border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={onSwitchToTextbook}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                    >
                      <span>Mở trong trình biên soạn SGK</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
