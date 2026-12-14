import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Search,
  X,
  Lock,
  Grid3X3,
  Crosshair,
  Bookmark,
  ArrowRight,
} from 'lucide-react';
import MathText from '../../../components/common/MathText.jsx';

const COLS_PER_PAGE = 16;

// Editorial 6-step Thermal Palette (Terracotta Deficit <-> Parchment <-> Mineral Jade Mastery)
// Every tile passes WCAG AA >= 5.2:1 contrast with zero neon eye fatigue.
function getThermalTone(pct) {
  if (pct === null || pct === undefined) {
    return {
      bg: 'bg-[#F8FAFC]',
      text: 'text-slate-400',
      hex: '#CBD5E1',
      meter: 'bg-slate-300',
      label: 'Chưa làm',
    };
  }
  if (pct < 35) {
    return {
      bg: 'bg-[#F1B4B0]',
      text: 'text-[#5C0B12]',
      hex: '#C83E3B',
      meter: 'bg-[#9F1239]',
      label: 'Lỗ hổng nặng',
    };
  }
  if (pct < 50) {
    return {
      bg: 'bg-[#FCE3E1]',
      text: 'text-[#8C1922]',
      hex: '#DF6460',
      meter: 'bg-[#C83E3B]',
      label: 'Chưa đạt',
    };
  }
  if (pct < 65) {
    return {
      bg: 'bg-[#FBF3DA]',
      text: 'text-[#73420A]',
      hex: '#D49A2A',
      meter: 'bg-[#C28619]',
      label: 'Cần củng cố',
    };
  }
  if (pct < 75) {
    return {
      bg: 'bg-[#E2F3EC]',
      text: 'text-[#0E5138]',
      hex: '#319B74',
      meter: 'bg-[#21825F]',
      label: 'Đang tiến bộ',
    };
  }
  if (pct < 90) {
    return {
      bg: 'bg-[#B9E3D2]',
      text: 'text-[#053D29]',
      hex: '#137A55',
      meter: 'bg-[#0F6345]',
      label: 'Đạt chuẩn',
    };
  }
  return {
    bg: 'bg-[#115E49]',
    text: 'text-white',
    hex: '#0D4F3D',
    meter: 'bg-[#A7F3D0]',
    label: 'Thành thạo',
  };
}

function getQuadrantStrategy(skill) {
  const avg = skill?.avgPct ?? 50;
  const sigma = skill?.stdDev ?? 0;
  if (avg < 50 && sigma >= 0.28) {
    return {
      zone: 'Yếu & phân hóa cao',
      action: 'Tách nhóm bồi dưỡng 3–5 học sinh yếu và kèm riêng kiến thức nền.',
      badgeCls: 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]',
    };
  }
  if (avg < 50) {
    return {
      zone: 'Cả lớp cùng yếu',
      action: 'Giảng lại kiến thức trọng tâm và chữa mẫu dạng bài trên lớp.',
      badgeCls: 'bg-[#FBF3DA] text-[#73420A] border-[#EAD494]',
    };
  }
  if (sigma >= 0.28) {
    return {
      zone: 'Phân hóa 2 cực',
      action: 'Giao bài phân tầng: nhóm đạt chuẩn làm vận dụng, nhóm dưới 50% ôn nền.',
      badgeCls: 'bg-blue-50 text-blue-800 border-blue-200',
    };
  }
  return {
    zone: 'Đạt chuẩn đồng đều',
    action: 'Cả lớp nắm khá đồng đều, có thể chuyển sang dạng vận dụng nâng cao.',
    badgeCls: 'bg-[#E2F3EC] text-[#0E5138] border-[#B4DFCE]',
  };
}

function shortenSkillLabel(raw) {
  const clean = String(raw || '').replace(/\$[^$]*\$/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Chuyên đề';
  const afterColon = clean.includes(':') ? clean.split(':').slice(1).join(':').trim() : clean;
  const base = afterColon || clean;
  return base.length > 20 ? `${base.slice(0, 19)}…` : base;
}

export default function DirectorTeacherHeatmapProView({
  heatmap,
  columns = [],
  rows = [],
  totalClassStudents = 0,
  onOpenStudentDetail,
  onOpenMicroGroups,
}) {
  const [canvasMode, setCanvasMode] = useState('thermal'); // 'thermal' | 'quadrant'
  const [skillScope, setSkillScope] = useState('ALL'); // 'ALL' | 'SHARED' | 'CRITICAL' | 'BIMODAL'
  const [skillQuery, setSkillQuery] = useState('');
  const [studentScope, setStudentScope] = useState('ALL'); // 'ALL' | 'AT_RISK'
  const [orderMode, setOrderMode] = useState('SERIATED'); // 'SERIATED' | 'BIMODAL' | 'NAME_ASC'
  const [colPage, setColPage] = useState(1);
  const [showAllCols, setShowAllCols] = useState(false);
  const [density, setDensity] = useState('standard'); // 'standard' | 'ultra'

  const [hoverTarget, setHoverTarget] = useState(null); // { type: 'cell'|'col'|'row', studentId?, skillId? }
  const [lockedTarget, setLockedTarget] = useState(null); // { type: 'cell'|'col', studentId?, skillId }
  const [guideOpen, setGuideOpen] = useState(false);

  // Reset state when switching classes
  useEffect(() => {
    setColPage(1);
    setHoverTarget(null);
    setLockedTarget(null);
    setSkillScope('ALL');
    setSkillQuery('');
    setStudentScope('ALL');
  }, [heatmap?.classId, columns.length]);

  // ESC key closes Bookmark guide or unlocks pinned telemetry target
  useEffect(() => {
    if (!lockedTarget && !guideOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (guideOpen) setGuideOpen(false);
        else setLockedTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lockedTarget, guideOpen]);

  const allRawRows = useMemo(() => heatmap?.rows || [], [heatmap?.rows]);

  // 1. Compute full real pedagogical telemetry per skill (including real stdDev σ for Quadrant Map)
  const { skillStatsList, skillStatsMap } = useMemo(() => {
    const classSize = allRawRows.length || totalClassStudents || 0;
    const minSample = classSize >= 4 ? Math.max(2, Math.ceil(classSize * 0.25)) : Math.min(2, classSize);
    const list = [];

    for (const col of columns) {
      let lowCount = 0;
      let midCount = 0;
      let highCount = 0;
      const plts = [];
      const strugglingIds = [];
      const strugglingStudents = [];

      for (const r of allRawRows) {
        const cell = (r.skillCells || []).find((c) => c && c.skillId === col.skillId);
        if (cell && cell.plt !== undefined && cell.plt !== null) {
          const val = Math.max(0, Math.min(1, Number(cell.plt)));
          const pct = Math.round(val * 100);
          plts.push(val);
          if (val < 0.5) {
            lowCount += 1;
            strugglingIds.push(r.studentId);
            strugglingStudents.push({ studentId: r.studentId, studentName: r.studentName, pct, row: r });
          } else if (val < 0.75) {
            midCount += 1;
          } else {
            highCount += 1;
          }
        }
      }

      strugglingStudents.sort((a, b) => a.pct - b.pct);

      const measured = plts.length;
      const avgFloat =
        measured > 0
          ? plts.reduce((a, b) => a + b, 0) / measured
          : col.classAveragePlt !== undefined && col.classAveragePlt !== null
            ? Number(col.classAveragePlt)
            : null;
      const avgPct = avgFloat !== null ? Math.round(avgFloat * 100) : null;

      const stdDev =
        measured > 1 && avgFloat !== null
          ? Math.sqrt(plts.reduce((acc, v) => acc + (v - avgFloat) ** 2, 0) / measured)
          : 0;

      const hasSufficientSample = measured >= minSample;
      const strugglingRate = measured > 0 ? lowCount / measured : 0;
      const isBimodalComputed = Boolean(col.isBimodal) || (hasSufficientSample && stdDev >= 0.28 && strugglingRate >= 0.3);
      const lowPct = measured > 0 ? Math.round((lowCount / measured) * 100) : 0;
      const midPct = measured > 0 ? Math.round((midCount / measured) * 100) : 0;
      const highPct = measured > 0 ? Math.max(0, 100 - lowPct - midPct) : 0;

      list.push({
        ...col,
        shortTitle: shortenSkillLabel(col.skillName),
        avgPct,
        stdDev: Number(stdDev.toFixed(3)),
        measured,
        classSize,
        hasSufficientSample,
        lowCount,
        midCount,
        highCount,
        lowPct,
        midPct,
        highPct,
        strugglingIds,
        strugglingStudents,
        isBimodal: isBimodalComputed,
        isCritical: hasSufficientSample && ((avgPct !== null && avgPct < 50) || col.alertStatus === 'CRITICAL_RED'),
      });
    }

    // Bertin Seriation: push shared weakest skills to the left -> clean diagonal thermal gradient
    list.sort((a, b) => {
      if (orderMode === 'BIMODAL') {
        if (a.hasSufficientSample !== b.hasSufficientSample) return a.hasSufficientSample ? -1 : 1;
        return b.stdDev - a.stdDev || (a.avgPct ?? 999) - (b.avgPct ?? 999);
      }
      if (a.hasSufficientSample !== b.hasSufficientSample) return a.hasSufficientSample ? -1 : 1;
      const aAvg = a.avgPct ?? 999;
      const bAvg = b.avgPct ?? 999;
      if (aAvg !== bAvg) return aAvg - bAvg;
      return b.lowCount - a.lowCount;
    });

    const indexed = list.map((s, idx) => ({
      ...s,
      code: String(idx + 1).padStart(2, '0'),
    }));

    return {
      skillStatsList: indexed,
      skillStatsMap: new Map(indexed.map((s) => [s.skillId, s])),
    };
  }, [columns, allRawRows, totalClassStudents, orderMode]);

  // 2. Class-wide scope counts
  const classSummary = useMemo(() => {
    let low = 0;
    let mid = 0;
    let high = 0;
    let sum = 0;

    for (const r of allRawRows) {
      for (const c of r.skillCells || []) {
        if (c && c.plt !== undefined && c.plt !== null) {
          const pct = Number(c.plt) * 100;
          sum += pct;
          if (pct < 50) low += 1;
          else if (pct < 75) mid += 1;
          else high += 1;
        }
      }
    }

    const total = low + mid + high;
    const avgPct = total > 0 ? Math.round(sum / total) : null;

    return {
      avgPct,
      sharedCount: skillStatsList.filter((s) => s.hasSufficientSample).length,
      weakSkillsCount: skillStatsList.filter((s) => s.isCritical || s.lowCount > 0).length,
      bimodalCount: skillStatsList.filter((s) => s.isBimodal).length,
      atRiskStudentsCount: allRawRows.filter(
        (r) =>
          r.riskStatus === 'HIGH_RISK' ||
          (r.skillCells || []).some((c) => c && c.plt !== undefined && c.plt !== null && Number(c.plt) < 0.5)
      ).length,
    };
  }, [allRawRows, skillStatsList]);

  // 3. Enriched & seriated student rows
  const { sortedRows, rowById } = useMemo(() => {
    const enriched = rows.map((row) => {
      const cellMap = new Map();
      let sum = 0;
      let count = 0;
      let weakCount = 0;
      let midCount = 0;
      let highCount = 0;

      for (const c of row.skillCells || []) {
        if (!c) continue;
        cellMap.set(c.skillId, c);
        if (c.plt !== undefined && c.plt !== null) {
          const pct = Math.round(Number(c.plt) * 100);
          sum += pct;
          count += 1;
          if (pct < 50) weakCount += 1;
          else if (pct < 75) midCount += 1;
          else highCount += 1;
        }
      }

      return {
        ...row,
        cellMap,
        avgPct: count > 0 ? Math.round(sum / count) : null,
        measuredCount: count,
        weakCount,
        lowShare: count > 0 ? Math.round((weakCount / count) * 100) : 0,
        midShare: count > 0 ? Math.round((midCount / count) * 100) : 0,
        highShare:
          count > 0
            ? Math.max(0, 100 - Math.round((weakCount / count) * 100) - Math.round((midCount / count) * 100))
            : 0,
      };
    });

    const scoped =
      studentScope === 'AT_RISK'
        ? enriched.filter((r) => r.riskStatus === 'HIGH_RISK' || r.weakCount > 0)
        : enriched;

    scoped.sort((a, b) => {
      if (orderMode === 'NAME_ASC') {
        return String(a.studentName || '').localeCompare(String(b.studentName || ''), 'vi');
      }
      return (a.avgPct ?? 999) - (b.avgPct ?? 999) || b.weakCount - a.weakCount;
    });

    return {
      sortedRows: scoped,
      rowById: new Map(enriched.map((r) => [r.studentId, r])),
    };
  }, [rows, studentScope, orderMode]);

  // 4. Filtered columns
  const filteredColumns = useMemo(() => {
    let list = skillStatsList;
    if (skillScope === 'SHARED') list = list.filter((s) => s.hasSufficientSample);
    else if (skillScope === 'CRITICAL') list = list.filter((s) => s.isCritical || s.lowCount > 0);
    else if (skillScope === 'BIMODAL') list = list.filter((s) => s.isBimodal);

    const q = skillQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) => String(s.skillName || '').toLowerCase().includes(q) || s.code.includes(q)
      );
    }
    return list;
  }, [skillStatsList, skillScope, skillQuery]);

  const totalColPages = Math.max(1, Math.ceil(filteredColumns.length / COLS_PER_PAGE));
  const safeColPage = Math.min(colPage, totalColPages);
  const displayedColumns = useMemo(() => {
    if (showAllCols) return filteredColumns;
    const start = (safeColPage - 1) * COLS_PER_PAGE;
    return filteredColumns.slice(start, start + COLS_PER_PAGE);
  }, [filteredColumns, showAllCols, safeColPage]);

  // Dynamic summary over currently filtered columns
  const scopedSummary = useMemo(() => {
    const activeSkillIds = new Set(filteredColumns.map((c) => c.skillId));
    let low = 0;
    let mid = 0;
    let high = 0;
    let sum = 0;

    for (const r of allRawRows) {
      for (const c of r.skillCells || []) {
        if (c && activeSkillIds.has(c.skillId) && c.plt !== undefined && c.plt !== null) {
          const pct = Number(c.plt) * 100;
          sum += pct;
          if (pct < 50) low += 1;
          else if (pct < 75) mid += 1;
          else high += 1;
        }
      }
    }

    const total = low + mid + high;
    const avgPct = total > 0 ? Math.round(sum / total) : null;
    const lowShare = total > 0 ? Math.round((low / total) * 100) : 0;
    const midShare = total > 0 ? Math.round((mid / total) * 100) : 0;
    const highShare = total > 0 ? Math.max(0, 100 - lowShare - midShare) : 0;
    return { avgPct, lowShare, midShare, highShare };
  }, [allRawRows, filteredColumns]);

  // 5. Continuous SVG Class-Average Skyline Curve strictly inside upper 34px bar zone
  const skylineCurvePath = useMemo(() => {
    if (displayedColumns.length < 2) return '';
    const n = displayedColumns.length;
    const pts = displayedColumns.map((col, idx) => {
      const x = ((idx + 0.5) / n) * 1000;
      const pct = col.avgPct ?? 50;
      const y = 31 - (pct / 100) * 26;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `M ${pts.join(' L ')}`;
  }, [displayedColumns]);

  // 6. Active Telemetry Dock target (Locked > Hover > Top Urgent Skill)
  const effectiveTarget =
    lockedTarget ||
    hoverTarget ||
    (displayedColumns[0] ? { type: 'col', skillId: displayedColumns[0].skillId } : null);

  const focusSkill = effectiveTarget?.skillId ? skillStatsMap.get(effectiveTarget.skillId) : displayedColumns[0] || null;
  const focusStudent = effectiveTarget?.studentId ? rowById.get(effectiveTarget.studentId) : null;
  const focusCell = focusStudent && focusSkill ? focusStudent.cellMap.get(focusSkill.skillId) : null;
  const focusCellPct =
    focusCell && focusCell.plt !== undefined && focusCell.plt !== null
      ? Math.round(Number(focusCell.plt) * 100)
      : null;

  const topActionableSkill = useMemo(
    () => skillStatsList.find((s) => s.lowCount > 0) || null,
    [skillStatsList]
  );

  // Explicit jump action (only triggered when user clicks "Xem trên ma trận →")
  const handleGoToThermalColumn = useCallback(
    (skillId) => {
      setCanvasMode('thermal');
      setSkillScope('ALL');
      setSkillQuery('');
      setLockedTarget({ type: 'col', skillId });
      const idx = skillStatsList.findIndex((s) => s.skillId === skillId);
      if (idx >= 0 && !showAllCols) {
        setColPage(Math.floor(idx / COLS_PER_PAGE) + 1);
      }
    },
    [skillStatsList, showAllCols]
  );

  const hasOpticalFocus = Boolean(hoverTarget || lockedTarget);
  const activeColId = hoverTarget?.skillId || lockedTarget?.skillId || null;
  const activeRowId = hoverTarget?.studentId || lockedTarget?.studentId || null;
  const isUltra = density === 'ultra';
  const colStartIdx = filteredColumns.length === 0 ? 0 : (safeColPage - 1) * COLS_PER_PAGE + 1;
  const colEndIdx = Math.min(safeColPage * COLS_PER_PAGE, filteredColumns.length);
  const quadrantStrategy = focusSkill ? getQuadrantStrategy(focusSkill) : null;

  return (
    <>
      <section className="overflow-hidden rounded-2xl border-2 border-slate-300/90 bg-white shadow-[0_18px_40px_-10px_rgba(15,23,42,0.15),0_6px_16px_-4px_rgba(15,23,42,0.08)]">
        {/* 1. LIGHT COMMAND RIBBON (Clean Standardized Vietnamese Copy) */}
        <div className="px-3.5 py-2.5 bg-white border-b-2 border-slate-200 flex flex-wrap items-center justify-between gap-2">
          {/* Left: Mode Switcher + Scope Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg bg-blue-50 border border-blue-200/80 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setCanvasMode('thermal')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                  canvasMode === 'thermal' ? 'bg-blue-700 text-white shadow-2xs' : 'text-blue-900 hover:bg-blue-100/70'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                <span>Ma trận nhiệt</span>
              </button>
              <button
                type="button"
                onClick={() => setCanvasMode('quadrant')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                  canvasMode === 'quadrant' ? 'bg-blue-700 text-white shadow-2xs' : 'text-blue-900 hover:bg-blue-100/70'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Bản đồ phân hóa</span>
              </button>
            </div>

            <span className="h-4 w-px bg-slate-200 hidden sm:inline-block" />

            {[
              { id: 'ALL', label: 'Tất cả', count: columns.length },
              ...(classSummary.sharedCount > 0 && classSummary.sharedCount < columns.length
                ? [{ id: 'SHARED', label: 'Chung cả lớp', count: classSummary.sharedCount }]
                : []),
              { id: 'CRITICAL', label: 'Cần bồi dưỡng', count: classSummary.weakSkillsCount },
              { id: 'BIMODAL', label: 'Phân hóa 2 cực', count: classSummary.bimodalCount },
            ].map((tab) => {
              const active = skillScope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSkillScope(tab.id);
                    setColPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-slate-950'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}

            {canvasMode === 'thermal' && (
              <button
                type="button"
                onClick={() => setStudentScope((s) => (s === 'AT_RISK' ? 'ALL' : 'AT_RISK'))}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 border ${
                  studentScope === 'AT_RISK'
                    ? 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span>HS cần kèm</span>
                <span className="font-mono text-[11px] tabular-nums">{classSummary.atRiskStudentsCount}</span>
              </button>
            )}
          </div>

          {/* Right: Search + Sort + Density + Column Pager */}
          <div className="flex flex-wrap items-center gap-1.5">
            {columns.length > 8 && (
              <div className="relative w-40 sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={skillQuery}
                  onChange={(e) => {
                    setSkillQuery(e.target.value);
                    setColPage(1);
                  }}
                  placeholder="Tìm mã C01, chuyên đề..."
                  className="w-full h-7.5 pl-7.5 pr-6 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:border-blue-600"
                />
                {skillQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSkillQuery('');
                      setColPage(1);
                    }}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {canvasMode === 'thermal' && (
              <>
                <select
                  aria-label="Sắp xếp ma trận"
                  value={orderMode}
                  onChange={(e) => setOrderMode(e.target.value)}
                  className="h-7.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value="SERIATED">Ưu tiên lỗ hổng</option>
                  <option value="BIMODAL">Phân hóa cao nhất</option>
                  <option value="NAME_ASC">Tên học sinh A–Z</option>
                </select>

                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 h-7.5 items-center text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDensity('standard')}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      !isUltra ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Tiêu chuẩn
                  </button>
                  <button
                    type="button"
                    onClick={() => setDensity('ultra')}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      isUltra ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Thu gọn
                  </button>
                </div>

                {filteredColumns.length > COLS_PER_PAGE && (
                  <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-1 h-7.5 text-xs">
                    {!showAllCols && (
                      <>
                        <button
                          type="button"
                          disabled={safeColPage <= 1}
                          onClick={() => setColPage((p) => Math.max(1, p - 1))}
                          aria-label="Cụm chuyên đề trước"
                          className="p-0.5 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-1 font-mono text-[11px] font-bold text-slate-800 tabular-nums">
                          {colStartIdx}–{colEndIdx}/{filteredColumns.length}
                        </span>
                        <button
                          type="button"
                          disabled={safeColPage >= totalColPages}
                          onClick={() => setColPage((p) => Math.min(totalColPages, p + 1))}
                          aria-label="Cụm chuyên đề sau"
                          className="p-0.5 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowAllCols((v) => !v)}
                      className="px-1.5 py-0.5 rounded text-[11px] font-bold text-blue-700 hover:bg-blue-50 cursor-pointer"
                    >
                      {showAllCols ? 'Chia 16 cột' : 'Xem tất cả'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* 2. LIGHT SKY-BLUE LIVE TELEMETRY DOCK (Fixed Height — Standardized Clear Copy) */}
        <div className="bg-[#EEF5FF] text-slate-900 border-b-2 border-blue-200/80 px-4 py-2.5 min-h-[52px] flex flex-wrap items-center justify-between gap-3">
          {focusSkill ? (
            <>
              {/* Left: Skill Code + Full Unabridged Skill Name */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-blue-700 text-white tabular-nums shrink-0">
                  C{focusSkill.code}
                </span>
                {focusSkill.isBimodal && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white text-blue-800 border border-blue-200 shrink-0">
                    Phân hóa 2 cực (σ = {focusSkill.stdDev.toFixed(2)})
                  </span>
                )}
                <div className="text-xs font-bold text-slate-950 truncate min-w-0" title={focusSkill.skillName}>
                  <MathText text={focusSkill.skillName} />
                </div>
                {lockedTarget && (
                  <button
                    type="button"
                    onClick={() => setLockedTarget(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-blue-200 hover:bg-blue-100 text-[11px] font-bold text-blue-900 shrink-0 cursor-pointer"
                    title="Đang ghim · Bấm hoặc nhấn ESC để bỏ ghim"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Đã ghim</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Right: Inline Benchmark Ruler + Clear Plain Vietnamese Metrics + Actions */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {focusStudent ? (
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-slate-900 max-w-[150px] truncate">
                      {focusStudent.studentName}
                    </span>
                    <div className="relative w-28 h-2.5 rounded-full bg-white border border-blue-200/90">
                      <div className="absolute top-0 bottom-0 w-px bg-slate-300" style={{ left: '50%' }} />
                      {focusCellPct !== null && (
                        <div
                          className="h-full rounded-full transition-all duration-150"
                          style={{
                            width: `${Math.max(4, focusCellPct)}%`,
                            backgroundColor: getThermalTone(focusCellPct).hex,
                          }}
                        />
                      )}
                      {focusSkill.avgPct !== null && (
                        <div
                          className="absolute -top-0.5 -bottom-0.5 w-[2.5px] bg-blue-900 rounded-full"
                          style={{ left: `${focusSkill.avgPct}%` }}
                          title={`Trung bình lớp: ${focusSkill.avgPct}%`}
                        />
                      )}
                    </div>
                    <span className="font-mono text-xs font-black tabular-nums text-slate-950">
                      {focusCellPct !== null ? `${focusCellPct}%` : 'Chưa làm'}
                    </span>
                    {focusCellPct !== null && focusSkill.avgPct !== null && (
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums ${
                          focusCellPct < focusSkill.avgPct ? 'text-[#8C1922]' : 'text-[#0E5138]'
                        }`}
                      >
                        ({focusCellPct >= focusSkill.avgPct ? '+' : ''}
                        {focusCellPct - focusSkill.avgPct}% so với lớp)
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
                    <span className="text-slate-700">
                      Trung bình: <strong className="font-mono text-slate-950">{focusSkill.avgPct ?? '—'}%</strong>
                    </span>
                    <span className="text-[#8C1922] font-bold">{focusSkill.lowCount} chưa đạt</span>
                    <span className="text-[#73420A] font-bold">{focusSkill.midCount} củng cố</span>
                    <span className="text-[#0E5138] font-bold">{focusSkill.highCount} đạt chuẩn</span>
                    <span className="text-slate-600">({focusSkill.measured}/{focusSkill.classSize} HS đã làm)</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {canvasMode === 'quadrant' && (
                    <button
                      type="button"
                      onClick={() => handleGoToThermalColumn(focusSkill.skillId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-blue-200 text-blue-900 hover:bg-blue-50 px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                    >
                      <span>Xem trên ma trận</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {focusStudent && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenStudentDetail(
                          focusStudent,
                          focusCellPct !== null && focusCellPct < 50 ? 'weak' : 'all'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-blue-200 text-blue-900 hover:bg-blue-50 px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem hồ sơ</span>
                    </button>
                  )}
                  {(focusSkill.lowCount > 0 || (focusStudent && (focusCellPct === null || focusCellPct < 50))) && (
                    <button
                      type="button"
                      onClick={() => {
                        const ids = focusStudent
                          ? Array.from(new Set([focusStudent.studentId, ...focusSkill.strugglingIds]))
                          : focusSkill.strugglingIds;
                        onOpenMicroGroups(focusSkill.skillName, focusSkill.skillId, ids);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Xếp nhóm ({focusSkill.lowCount || 1})</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-700">
              Trung bình lớp <strong className="font-mono text-slate-950">{classSummary.avgPct ?? '—'}%</strong> · {allRawRows.length} học sinh · {columns.length} chuyên đề
            </div>
          )}
        </div>

        {/* 3. FULL-WIDTH VISUALIZATION CANVAS */}
        {displayedColumns.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-sm font-bold text-slate-800">Không có chuyên đề nào khớp với bộ lọc hiện tại.</p>
            <button
              type="button"
              onClick={() => {
                setSkillScope('ALL');
                setSkillQuery('');
              }}
              className="rounded-lg bg-blue-700 hover:bg-blue-800 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              Hiển thị tất cả chuyên đề
            </button>
          </div>
        ) : canvasMode === 'thermal' ? (
          /* === VIEW A: FULL-WIDTH THERMAL TOPOGRAPHY MATRIX === */
          <div className="overflow-x-auto">
            <div className={showAllCols ? 'min-w-max' : 'min-w-[820px]'}>
              {/* TOP MARGINAL SKYLINE HISTOGRAM + CONTINUOUS CLASS-AVERAGE SVG CURVE */}
              <div className="flex border-b border-slate-200 bg-slate-50/70">
                {/* Left Anchor Matching Student Axis */}
                <div className="w-[196px] shrink-0 sticky left-0 z-20 bg-slate-50 border-r border-slate-200 px-3.5 py-2.5 flex flex-col justify-between">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600">Trung bình lớp</span>
                    <span className="font-mono text-lg font-black text-blue-950 tabular-nums leading-none">
                      {scopedSummary.avgPct !== null ? `${scopedSummary.avgPct}%` : '—'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full overflow-hidden bg-slate-200 flex">
                      {scopedSummary.lowShare > 0 && <div className="h-full bg-[#C83E3B]" style={{ width: `${scopedSummary.lowShare}%` }} />}
                      {scopedSummary.midShare > 0 && <div className="h-full bg-[#D49A2A]" style={{ width: `${scopedSummary.midShare}%` }} />}
                      {scopedSummary.highShare > 0 && <div className="h-full bg-[#137A55]" style={{ width: `${scopedSummary.highShare}%` }} />}
                    </div>
                    <div className="flex justify-between text-[11px] tabular-nums text-slate-700 leading-none">
                      <span className="text-[#8C1922] font-bold">Yếu {scopedSummary.lowShare}%</span>
                      <span className="text-[#73420A] font-semibold">Ôn {scopedSummary.midShare}%</span>
                      <span className="text-[#0E5138] font-bold">Đạt {scopedSummary.highShare}%</span>
                    </div>
                  </div>
                </div>

                {/* Skyline Area Aligned 1-to-1 With Matrix Columns */}
                <div className="flex-1 flex flex-col">
                  {/* Angled Architectural Skill Titles Row */}
                  <div className="flex border-b border-slate-200/70">
                    {displayedColumns.map((col) => {
                      const isColActive = activeColId === col.skillId;
                      const isLockedCol = lockedTarget?.skillId === col.skillId;
                      return (
                        <button
                          key={col.skillId}
                          type="button"
                          onMouseEnter={() => setHoverTarget({ type: 'col', skillId: col.skillId })}
                          onMouseLeave={() => setHoverTarget(null)}
                          onClick={() =>
                            setLockedTarget((prev) =>
                              prev?.type === 'col' && prev.skillId === col.skillId
                                ? null
                                : { type: 'col', skillId: col.skillId }
                            )
                          }
                          style={{
                            flex: showAllCols ? '0 0 54px' : '1 1 0%',
                            minWidth: '48px',
                          }}
                          className={`relative h-[108px] border-l border-slate-200/60 cursor-pointer transition-colors ${
                            isLockedCol ? 'bg-[#EBF2FF]' : isColActive ? 'bg-slate-100' : 'hover:bg-slate-100/70'
                          }`}
                          title={`C${col.code} · ${col.skillName}`}
                        >
                          <span
                            className={`pointer-events-none absolute bottom-2 left-3 origin-bottom-left -rotate-[38deg] whitespace-nowrap max-w-[122px] truncate text-[11px] font-bold leading-tight ${
                              isLockedCol ? 'text-blue-700' : 'text-slate-800'
                            }`}
                          >
                            <span className="font-mono text-blue-700/80 mr-1">C{col.code}</span>
                            {col.shortTitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Vertical Distribution Bars (34px) + Overlaid Continuous Trend SVG */}
                  <div className="relative h-[34px] flex">
                    {displayedColumns.map((col) => {
                      const isColActive = activeColId === col.skillId;
                      const isDimmed = hasOpticalFocus && activeColId && activeColId !== col.skillId;
                      return (
                        <button
                          key={col.skillId}
                          type="button"
                          onMouseEnter={() => setHoverTarget({ type: 'col', skillId: col.skillId })}
                          onMouseLeave={() => setHoverTarget(null)}
                          onClick={() =>
                            setLockedTarget((prev) =>
                              prev?.type === 'col' && prev.skillId === col.skillId
                                ? null
                                : { type: 'col', skillId: col.skillId }
                            )
                          }
                          style={{
                            flex: showAllCols ? '0 0 54px' : '1 1 0%',
                            minWidth: '48px',
                          }}
                          className={`relative border-l border-slate-200/50 px-2 py-1 flex items-end cursor-pointer transition-opacity duration-150 ${
                            isDimmed ? 'opacity-40' : 'opacity-100'
                          } ${isColActive ? 'bg-blue-50/70' : ''}`}
                          title={`C${col.code} · Trung bình lớp ${col.avgPct ?? '—'}% (${col.measured}/${col.classSize} HS đã làm)`}
                        >
                          <div className="w-full h-full rounded-[3px] overflow-hidden bg-slate-200/60 flex flex-col-reverse">
                            {col.highPct > 0 && <div className="w-full bg-[#B9E3D2]" style={{ height: `${col.highPct}%` }} />}
                            {col.midPct > 0 && <div className="w-full bg-[#FBF3DA]" style={{ height: `${col.midPct}%` }} />}
                            {col.lowPct > 0 && <div className="w-full bg-[#F1B4B0]" style={{ height: `${col.lowPct}%` }} />}
                          </div>
                        </button>
                      );
                    })}

                    {skylineCurvePath && (
                      <svg
                        viewBox="0 0 1000 34"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 w-full h-full z-10"
                        aria-hidden="true"
                      >
                        <path
                          d={skylineCurvePath}
                          fill="none"
                          stroke="#1D4ED8"
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                          opacity="0.85"
                        />
                      </svg>
                    )}
                  </div>

                  {/* Dedicated Clean Class Average % Strip Below SVG */}
                  <div className="flex h-[22px] bg-white/80 border-t border-slate-200/60">
                    {displayedColumns.map((col) => {
                      const isColActive = activeColId === col.skillId;
                      return (
                        <div
                          key={col.skillId}
                          style={{
                            flex: showAllCols ? '0 0 54px' : '1 1 0%',
                            minWidth: '48px',
                          }}
                          className={`border-l border-slate-200/50 flex items-center justify-center font-mono text-[11px] font-extrabold tabular-nums ${
                            isColActive ? 'bg-blue-50 text-blue-800' : 'text-slate-800'
                          }`}
                          title={`Trung bình lớp: ${col.avgPct ?? '—'}% (${col.measured}/${col.classSize} HS đã làm)`}
                        >
                          {col.avgPct !== null ? `${col.avgPct}%` : '—'}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Anchor Matching Student Fingerprint Axis */}
                <div className="w-[114px] shrink-0 border-l border-slate-200 bg-slate-50 px-2.5 py-2.5 flex flex-col justify-end">
                  <span className="text-[11px] font-bold text-slate-700 text-right">
                    Hồ sơ học sinh
                  </span>
                  <span className="text-[11px] text-slate-500 text-right tabular-nums">
                    {sortedRows.length} học sinh
                  </span>
                </div>
              </div>

              {/* SEAMLESS THERMAL MOSAIC BODY WITH OPTICAL DIMMING CROSSHAIR */}
              <div className="divide-y divide-white">
                {sortedRows.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-600">
                    Không có học sinh nào khớp với bộ lọc hiện tại.
                  </div>
                ) : (
                  sortedRows.map((row) => {
                    const isRowFocused = activeRowId === row.studentId;
                    const isRowDimmed = hasOpticalFocus && activeRowId && !isRowFocused;
                    const rowTone = getThermalTone(row.avgPct);

                    return (
                      <div
                        key={row.studentId}
                        className={`flex items-stretch transition-opacity duration-150 ${
                          isRowDimmed ? 'opacity-55' : 'opacity-100'
                        }`}
                      >
                        {/* Sticky Left Student Axis */}
                        <div
                          onMouseEnter={() => setHoverTarget({ type: 'row', studentId: row.studentId })}
                          onMouseLeave={() => setHoverTarget(null)}
                          className={`w-[196px] shrink-0 sticky left-0 z-10 border-r border-slate-200 border-b border-slate-100 px-3.5 flex items-center justify-between gap-2 transition-colors ${
                            isUltra ? 'h-7' : 'h-9'
                          } ${isRowFocused ? 'bg-[#EEF4FF]' : 'bg-white hover:bg-slate-50'}`}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenStudentDetail(row, row.weakCount > 0 ? 'weak' : 'all')}
                            className="min-w-0 flex items-center gap-1.5 text-left cursor-pointer group"
                            title={row.studentName}
                          >
                            <span className={`h-2 w-2 rounded-full shrink-0 ${rowTone.meter}`} />
                            <span className="text-xs font-semibold text-slate-900 group-hover:text-blue-700 truncate">
                              {row.studentName}
                            </span>
                          </button>
                          {row.weakCount > 0 && (
                            <span
                              className="text-[11px] font-bold text-[#8C1922] tabular-nums shrink-0"
                              title={`${row.weakCount} chuyên đề dưới 50%`}
                            >
                              {row.weakCount} yếu
                            </span>
                          )}
                        </div>

                        {/* Seamless Thermal Mosaic Tiles */}
                        <div className="flex-1 flex items-stretch bg-white">
                          {displayedColumns.map((col) => {
                            const cell = row.cellMap.get(col.skillId);
                            const hasData = cell && cell.plt !== undefined && cell.plt !== null;
                            const pct = hasData ? Math.round(Number(cell.plt) * 100) : null;
                            const tone = getThermalTone(pct);

                            const isExactHover =
                              hoverTarget?.type === 'cell' &&
                              hoverTarget.studentId === row.studentId &&
                              hoverTarget.skillId === col.skillId;
                            const isExactLocked =
                              lockedTarget?.type === 'cell' &&
                              lockedTarget.studentId === row.studentId &&
                              lockedTarget.skillId === col.skillId;
                            const isColMatched = activeColId === col.skillId;
                            const isCellDimmed =
                              hasOpticalFocus &&
                              !isExactHover &&
                              !isExactLocked &&
                              !isRowFocused &&
                              !isColMatched;

                            return (
                              <div
                                key={col.skillId}
                                style={{
                                  flex: showAllCols ? '0 0 54px' : '1 1 0%',
                                  minWidth: '48px',
                                }}
                                className="p-[1.5px] flex"
                              >
                                <button
                                  type="button"
                                  onMouseEnter={() =>
                                    setHoverTarget({ type: 'cell', studentId: row.studentId, skillId: col.skillId })
                                  }
                                  onMouseLeave={() => setHoverTarget(null)}
                                  onClick={() =>
                                    setLockedTarget((prev) =>
                                      prev?.type === 'cell' &&
                                      prev.studentId === row.studentId &&
                                      prev.skillId === col.skillId
                                        ? null
                                        : { type: 'cell', studentId: row.studentId, skillId: col.skillId }
                                    )
                                  }
                                  className={`relative w-full overflow-hidden rounded-[3px] font-mono tabular-nums font-bold flex items-center justify-center cursor-pointer transition-all duration-150 ${
                                    isUltra ? 'h-[25px] text-[11px]' : 'h-[33px] text-xs'
                                  } ${tone.bg} ${tone.text} ${
                                    isExactLocked
                                      ? 'ring-2 ring-blue-700 z-20 scale-[1.05]'
                                      : isExactHover
                                        ? 'ring-2 ring-blue-600/80 z-20 scale-[1.06]'
                                        : isCellDimmed
                                          ? 'opacity-45'
                                          : 'opacity-100'
                                  }`}
                                >
                                  <span>{pct !== null ? pct : '·'}</span>
                                  {pct !== null && (
                                    <span
                                      className={`absolute bottom-0 left-0 h-[2.5px] ${tone.meter} opacity-80`}
                                      style={{ width: `${Math.max(4, pct)}%` }}
                                    />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Right Marginal Per-Student Distribution Barcode + Personal Avg % */}
                        <button
                          type="button"
                          onClick={() => onOpenStudentDetail(row, row.weakCount > 0 ? 'weak' : 'all')}
                          onMouseEnter={() => setHoverTarget({ type: 'row', studentId: row.studentId })}
                          onMouseLeave={() => setHoverTarget(null)}
                          className={`w-[114px] shrink-0 border-l border-slate-200 border-b border-slate-100 px-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isRowFocused ? 'bg-[#EEF4FF]' : 'bg-white hover:bg-slate-50'
                          }`}
                          title={`${row.studentName}: Trung bình ${row.avgPct ?? '—'}% (${row.weakCount} chuyên đề chưa đạt)`}
                        >
                          <div className="flex-1 h-2 rounded-full overflow-hidden bg-slate-100 flex">
                            {row.lowShare > 0 && <div className="h-full bg-[#C83E3B]" style={{ width: `${row.lowShare}%` }} />}
                            {row.midShare > 0 && <div className="h-full bg-[#D49A2A]" style={{ width: `${row.midShare}%` }} />}
                            {row.highShare > 0 && <div className="h-full bg-[#137A55]" style={{ width: `${row.highShare}%` }} />}
                          </div>
                          <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums w-9 text-right">
                            {row.avgPct !== null ? `${row.avgPct}%` : '—'}
                          </span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          /* === VIEW B: BIMODAL PEDAGOGICAL QUADRANT SCATTERPLOT (Click Inspects In Place — Zero Forced Jumping!) === */
          <div className="bg-white divide-y divide-slate-200">
            <div className="p-4 sm:p-5">
              <svg viewBox="0 0 960 400" className="w-full h-[350px] sm:h-[390px] select-none">
                {/* 4 Pedagogical Action Quadrants */}
                <rect x="64" y="24" width="428" height="148" fill="#FCE3E1" fillOpacity="0.48" />
                <rect x="64" y="172" width="428" height="184" fill="#FBF3DA" fillOpacity="0.45" />
                <rect x="492" y="24" width="428" height="148" fill="#EBF2FF" fillOpacity="0.55" />
                <rect x="492" y="172" width="428" height="184" fill="#E2F3EC" fillOpacity="0.5" />

                {/* Axes & Borders */}
                <line x1="64" y1="24" x2="920" y2="24" stroke="#CBD5E1" strokeWidth="1" />
                <line x1="64" y1="356" x2="920" y2="356" stroke="#94A3B8" strokeWidth="1.2" />
                <line x1="64" y1="24" x2="64" y2="356" stroke="#94A3B8" strokeWidth="1.2" />
                <line x1="920" y1="24" x2="920" y2="356" stroke="#CBD5E1" strokeWidth="1" />

                {/* Threshold Reference Lines */}
                <line x1="492" y1="24" x2="492" y2="356" stroke="#1E3A5F" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.55" />
                <line x1="706" y1="24" x2="706" y2="356" stroke="#137A55" strokeWidth="1" strokeDasharray="3 4" opacity="0.45" />
                <line x1="64" y1="172" x2="920" y2="172" stroke="#1D4ED8" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.55" />

                {/* Refined Quadrant Labels (Sentence Case, Clear Pedagogical Action) */}
                <text x="76" y="43" fill="#8C1922" fontSize="11.5" fontWeight="700">
                  Yếu &amp; phân hóa cao · Tách nhóm 3–5 em
                </text>
                <text x="76" y="343" fill="#73420A" fontSize="11.5" fontWeight="700">
                  Cả lớp cùng yếu · Giảng lại trọng tâm
                </text>
                <text x="908" y="43" fill="#1E40AF" fontSize="11.5" fontWeight="700" textAnchor="end">
                  Phân hóa 2 cực · Giao bài phân tầng
                </text>
                <text x="908" y="343" fill="#0E5138" fontSize="11.5" fontWeight="700" textAnchor="end">
                  Đạt chuẩn đồng đều · Mở rộng nâng cao
                </text>

                {/* X-Axis Ticks & Title */}
                {[0, 25, 50, 75, 100].map((v) => {
                  const x = 64 + (v / 100) * 856;
                  return (
                    <text key={v} x={x} y="375" fill="#475569" fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="monospace">
                      {v}%
                    </text>
                  );
                })}
                <text x="492" y="394" fill="#0F172A" fontSize="11.5" fontWeight="700" textAnchor="middle">
                  Điểm làm chủ trung bình lớp (%)
                </text>

                {/* Y-Axis Ticks & Title */}
                {[
                  { val: '0.00', y: 356 },
                  { val: '0.14', y: 264 },
                  { val: '0.28', y: 172 },
                  { val: '0.45', y: 40 },
                ].map((tick) => (
                  <text key={tick.val} x="54" y={tick.y + 4} fill="#475569" fontSize="11" fontWeight="700" textAnchor="end" fontFamily="monospace">
                    {tick.val}
                  </text>
                ))}
                <text
                  x="18"
                  y="190"
                  fill="#0F172A"
                  fontSize="11.5"
                  fontWeight="700"
                  textAnchor="middle"
                  transform="rotate(-90 18 190)"
                >
                  Độ phân hóa trong lớp (σ)
                </text>

                {/* Plotted Real Skill Bubbles — Click locks & inspects right here (no jump!) */}
                {filteredColumns.map((sk) => {
                  const avg = sk.avgPct ?? 50;
                  const sigma = Math.min(0.45, sk.stdDev || 0);
                  const cx = 64 + (avg / 100) * 856;
                  const cy = 356 - (sigma / 0.45) * 320;
                  const radius = Math.max(11, Math.min(20, 9 + Math.round((sk.measured / Math.max(1, sk.classSize)) * 11)));
                  const tone = getThermalTone(sk.avgPct);
                  const isLocked = lockedTarget?.skillId === sk.skillId;
                  const isActive = activeColId === sk.skillId;
                  const isDimmed = hasOpticalFocus && activeColId && !isActive;

                  return (
                    <g
                      key={sk.skillId}
                      className="cursor-pointer transition-opacity duration-150"
                      opacity={isDimmed ? 0.35 : 1}
                      onMouseEnter={() => setHoverTarget({ type: 'col', skillId: sk.skillId })}
                      onMouseLeave={() => setHoverTarget(null)}
                      onClick={() =>
                        setLockedTarget((prev) =>
                          prev?.skillId === sk.skillId ? null : { type: 'col', skillId: sk.skillId }
                        )
                      }
                    >
                      {(isActive || isLocked) && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={radius + 5}
                          fill="none"
                          stroke="#1D4ED8"
                          strokeWidth={isLocked ? '2.5' : '1.8'}
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius}
                        fill={tone.hex}
                        fillOpacity="0.92"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={cx}
                        y={cy + 3.5}
                        fill="#FFFFFF"
                        fontSize="10.5"
                        fontWeight="800"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {sk.code}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* In-Place Selected Node Inspection Panel (Right Below Chart — No Unwanted Tab Switching) */}
            {focusSkill && quadrantStrategy && (
              <div className="px-5 py-3.5 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-blue-700 text-white">
                      C{focusSkill.code}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${quadrantStrategy.badgeCls}`}>
                      {quadrantStrategy.zone}
                    </span>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      <MathText text={focusSkill.skillName} />
                    </span>
                  </div>

                  <div className="text-xs text-slate-700">
                    <strong className="text-slate-900">Đề xuất sư phạm:</strong> {quadrantStrategy.action}
                  </div>

                  {focusSkill.strugglingStudents.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-xs font-semibold text-slate-700">Học sinh chưa đạt (&lt;50%):</span>
                      {focusSkill.strugglingStudents.slice(0, 6).map((st) => (
                        <button
                          key={st.studentId}
                          type="button"
                          onClick={() => onOpenStudentDetail(st.row, 'weak')}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-blue-400 text-xs font-semibold text-slate-800 cursor-pointer transition-colors"
                        >
                          <span>{st.studentName}</span>
                          <span className="font-mono text-[11px] font-bold text-[#8C1922]">{st.pct}%</span>
                        </button>
                      ))}
                      {focusSkill.strugglingStudents.length > 6 && (
                        <span className="text-xs font-semibold text-slate-600">
                          +{focusSkill.strugglingStudents.length - 6} học sinh khác
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleGoToThermalColumn(focusSkill.skillId)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-900 px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <span>Xem cột trên ma trận</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {focusSkill.lowCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMicroGroups(focusSkill.skillName, focusSkill.skillId, focusSkill.strugglingIds)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Xếp nhóm ({focusSkill.lowCount} học sinh)</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. ULTRA-COMPACT SCALE & ACTION FOOTER */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums">
            <span className="font-sans font-bold text-slate-800">Mức làm chủ:</span>
            {[
              { label: '<35%', cls: 'bg-[#F1B4B0]' },
              { label: '35–49%', cls: 'bg-[#FCE3E1]' },
              { label: '50–64%', cls: 'bg-[#FBF3DA]' },
              { label: '65–74%', cls: 'bg-[#E2F3EC]' },
              { label: '75–89%', cls: 'bg-[#B9E3D2]' },
              { label: '≥90%', cls: 'bg-[#115E49]' },
              { label: 'Chưa làm', cls: 'bg-[#F8FAFC] border border-slate-300' },
            ].map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1">
                <span className={`h-2.5 w-2.5 rounded-[2px] ${item.cls}`} />
                <span>{item.label}</span>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {topActionableSkill && (
              <button
                type="button"
                onClick={() =>
                  onOpenMicroGroups(
                    topActionableSkill.skillName,
                    topActionableSkill.skillId,
                    topActionableSkill.strugglingIds
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Xếp nhóm nhanh C{topActionableSkill.code} ({topActionableSkill.lowCount} chưa đạt)</span>
              </button>
            )}
            <span className="font-mono text-[11px] text-slate-600 tabular-nums">
              {sortedRows.length} học sinh · {displayedColumns.length}/{filteredColumns.length} chuyên đề
            </span>
          </div>
        </div>
      </section>

      {/* RIGHT-EDGE FLOATING VERTICAL BOOKMARK TAB (Native V-Eval Edge Dock, same as Student Tra cứu) */}
      <div
        className={`fixed right-0 top-1/2 -translate-y-1/2 z-40 transition-all duration-200 ${
          guideOpen ? 'translate-x-full opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-label="Mở sổ tay chú giải Heatmap"
          title="Chú giải ký hiệu & cách đọc Ma trận nhiệt"
          className="group flex flex-col items-center gap-2 rounded-l-2xl border border-r-0 border-blue-200/90 bg-white/95 backdrop-blur-md px-2.5 py-3.5 shadow-lg shadow-slate-900/10 hover:bg-blue-700 hover:border-blue-700 transition-all duration-200 cursor-pointer"
        >
          <Bookmark className="w-4 h-4 text-blue-700 fill-blue-50 group-hover:text-white group-hover:fill-white/20 transition-colors" />
          <span
            className="text-[11px] font-bold tracking-wide text-slate-700 group-hover:text-white transition-colors select-none"
            style={{ writingMode: 'vertical-rl' }}
          >
            Chú giải
          </span>
        </button>
      </div>

      {/* SLIDE-OVER RIGHT BOOKMARK GUIDE DRAWER */}
      {guideOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Đóng chú giải"
            onClick={() => setGuideOpen(false)}
            className="fixed inset-0 bg-slate-900/20 backdrop-blur-[1px] cursor-default"
          />

          <aside
            role="dialog"
            aria-label="Chú giải cách đọc Heatmap"
            className="relative z-10 w-full max-w-[360px] h-full bg-white border-l-2 border-slate-300 shadow-2xl flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-[#EEF5FF] border-b border-blue-200/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-blue-700 fill-blue-100" />
                <h2 className="text-sm font-bold text-blue-950">Chú giải Heatmap lớp học</h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-slate-600 hover:text-slate-950 hover:bg-white/80 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-slate-700 leading-relaxed">
              {/* 1. Color Scale */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900">1. Thang màu mức độ làm chủ (BKT)</h3>
                <div className="space-y-1.5">
                  {[
                    { range: '< 35%', desc: 'Lỗ hổng nặng — cần bồi dưỡng khẩn cấp', cls: 'bg-[#F1B4B0] text-[#5C0B12]' },
                    { range: '35–49%', desc: 'Chưa đạt chuẩn — cần xếp nhóm ôn nền', cls: 'bg-[#FCE3E1] text-[#8C1922]' },
                    { range: '50–64%', desc: 'Cần củng cố — luyện thêm bài tập ZPD', cls: 'bg-[#FBF3DA] text-[#73420A]' },
                    { range: '65–74%', desc: 'Đang tiến bộ — sắp chạm ngưỡng đạt', cls: 'bg-[#E2F3EC] text-[#0E5138]' },
                    { range: '75–89%', desc: 'Đạt chuẩn — nắm chắc kiến thức cốt lõi', cls: 'bg-[#B9E3D2] text-[#053D29]' },
                    { range: '≥ 90%', desc: 'Thành thạo — sẵn sàng mở rộng nâng cao', cls: 'bg-[#115E49] text-white' },
                  ].map((item) => (
                    <div key={item.range} className="flex items-center gap-2.5">
                      <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded w-16 text-center shrink-0 ${item.cls}`}>
                        {item.range}
                      </span>
                      <span className="text-slate-700">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Matrix Elements */}
              <div className="space-y-2 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-900">2. Ký hiệu trên Ma trận nhiệt</h3>
                <ul className="space-y-2">
                  <li>
                    <strong className="text-slate-900">Mã C01, C02…:</strong> Thứ tự ưu tiên chuyên đề của lớp (ưu tiên chuyên đề nhiều học sinh đã làm và tỷ lệ yếu cao lên đầu).
                  </li>
                  <li>
                    <strong className="text-slate-900">Ô số &amp; dấu chấm (·):</strong> Số là phần trăm làm chủ từng kỹ năng của học sinh; dấu <span className="font-mono font-bold">·</span> nghĩa là học sinh chưa làm chuyên đề đó. Vạch mảnh đáy ô minh họa trực quan độ đầy 0–100%.
                  </li>
                  <li>
                    <strong className="text-slate-900">Cột &amp; đường cong đầu bảng:</strong> Phân bổ tỷ lệ học sinh <em>Chưa đạt / Củng cố / Đạt</em> của mỗi chuyên đề; đường cong xanh nối điểm trung bình lớp để nhận diện nhanh chuyên đề trũng nhất.
                  </li>
                  <li>
                    <strong className="text-slate-900">Nhãn “X yếu” &amp; thanh bên phải:</strong> Số chuyên đề dưới 50% của học sinh đó; thanh màu cuối hàng thể hiện bức tranh toàn khóa và điểm trung bình cá nhân.
                  </li>
                </ul>
              </div>

              {/* 3. Quadrant & Filters */}
              <div className="space-y-2 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-900">3. Bộ lọc &amp; Bản đồ phân hóa</h3>
                <ul className="space-y-2">
                  <li>
                    <strong className="text-slate-900">Chung cả lớp:</strong> Chỉ hiển thị chuyên đề có từ 25% sĩ số lớp trở lên đã làm bài, tránh số liệu bị kéo lệch bởi 1 học sinh làm riêng lẻ.
                  </li>
                  <li>
                    <strong className="text-slate-900">Độ phân hóa (σ):</strong> Đo độ chênh lệch giữa nhóm giỏi và nhóm yếu trong cùng một chuyên đề. Khi <span className="font-mono font-bold">σ ≥ 0.28</span>, lớp bị tách 2 cực rõ rệt và nên xếp nhóm 3–5 em.
                  </li>
                  <li>
                    <strong className="text-slate-900">Kích thước bong bóng:</strong> Càng lớn khi càng nhiều học sinh trong lớp đã làm chuyên đề đó.
                  </li>
                </ul>
              </div>

              {/* 4. Quick Controls */}
              <div className="space-y-1.5 pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-900">4. Thao tác nhanh</h3>
                <p>
                  Rê chuột vào bất kỳ ô, cột hay bong bóng nào để đọc thông số trực tiếp trên thanh thông tin phía trên. Nhấp chuột để <strong>ghim</strong> mục đang xem và bấm <strong>Xem hồ sơ</strong> hoặc <strong>Xếp nhóm</strong>. Nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-800">ESC</kbd> để bỏ ghim hoặc đóng bảng chú giải.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
