import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Globe,
  Layers,
} from 'lucide-react';
import { groupDiagnosticSkills } from '../../utils/diagnosticDomains.js';

const PART_STYLES = [
  {
    icon: BookOpen,
    activeCard:
      'border-blue-600 bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25',
    activeIconBox: 'bg-white/20 text-white',
    activeLabel: 'text-blue-100',
    activeBadge: 'bg-white text-blue-700',
    idleCard:
      'border-blue-200/90 bg-blue-50/45 text-slate-900 hover:border-blue-400 hover:bg-blue-50/85',
    idleIconBox: 'bg-blue-100 text-blue-700',
    idleLabel: 'text-blue-700',
    idleBadge: 'bg-blue-100 text-blue-800',
  },
  {
    icon: Calculator,
    activeCard:
      'border-violet-600 bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/25',
    activeIconBox: 'bg-white/20 text-white',
    activeLabel: 'text-violet-100',
    activeBadge: 'bg-white text-violet-700',
    idleCard:
      'border-violet-200/90 bg-violet-50/45 text-slate-900 hover:border-violet-400 hover:bg-violet-50/85',
    idleIconBox: 'bg-violet-100 text-violet-700',
    idleLabel: 'text-violet-700',
    idleBadge: 'bg-violet-100 text-violet-800',
  },
  {
    icon: Atom,
    activeCard:
      'border-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25',
    activeIconBox: 'bg-white/20 text-white',
    activeLabel: 'text-emerald-100',
    activeBadge: 'bg-white text-emerald-700',
    idleCard:
      'border-emerald-200/90 bg-emerald-50/45 text-slate-900 hover:border-emerald-400 hover:bg-emerald-50/85',
    idleIconBox: 'bg-emerald-100 text-emerald-700',
    idleLabel: 'text-emerald-700',
    idleBadge: 'bg-emerald-100 text-emerald-800',
  },
  {
    icon: Globe,
    activeCard:
      'border-amber-500 bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
    activeIconBox: 'bg-white/20 text-white',
    activeLabel: 'text-amber-50',
    activeBadge: 'bg-white text-amber-700',
    idleCard:
      'border-amber-200/90 bg-amber-50/50 text-slate-900 hover:border-amber-400 hover:bg-amber-50/90',
    idleIconBox: 'bg-amber-100 text-amber-700',
    idleLabel: 'text-amber-700',
    idleBadge: 'bg-amber-100 text-amber-800',
  },
  {
    icon: Layers,
    activeCard:
      'border-slate-700 bg-gradient-to-br from-slate-700 to-slate-800 text-white shadow-md shadow-slate-500/25',
    activeIconBox: 'bg-white/20 text-white',
    activeLabel: 'text-slate-200',
    activeBadge: 'bg-white text-slate-800',
    idleCard:
      'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-400 hover:bg-slate-100',
    idleIconBox: 'bg-slate-200 text-slate-700',
    idleLabel: 'text-slate-600',
    idleBadge: 'bg-slate-200 text-slate-800',
  },
];

export default function WeakSkills({ result }) {
  const sorted = useMemo(() => {
    const skills = result?.weakSkills?.length
      ? result.weakSkills
      : result?.skillBreakdowns?.filter((skill) => skill.isWeak) || [];
    return [...skills].sort(
      (a, b) => Number(a.accuracyPercentage ?? 0) - Number(b.accuracyPercentage ?? 0)
    );
  }, [result]);

  const groups = useMemo(() => groupDiagnosticSkills(sorted), [sorted]);
  const firstNonEmptyCode = useMemo(
    () => groups.find((g) => g.skills.length > 0)?.code || groups[0]?.code || 'DOM_LANG',
    [groups]
  );

  const [selectedCode, setSelectedCode] = useState(null);
  const [expanded, setExpanded] = useState({});

  const activeCode =
    selectedCode && groups.some((g) => g.code === selectedCode) ? selectedCode : firstNonEmptyCode;
  const activeGroupIndex = groups.findIndex((g) => g.code === activeCode);
  const activeGroup = activeGroupIndex >= 0 ? groups[activeGroupIndex] : null;
  const isExpanded = Boolean(activeGroup && expanded[activeGroup.code]);
  const visibleSkills = activeGroup
    ? isExpanded
      ? activeGroup.skills
      : activeGroup.skills.slice(0, 6)
    : [];

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-300/80 bg-white shadow-[0_16px_38px_-12px_rgba(15,23,42,0.16),0_4px_12px_-4px_rgba(15,23,42,0.06)] text-slate-900">
      {/* Prominent Section Header Banner */}
      <div className="px-5 sm:px-7 py-4 sm:py-5 bg-gradient-to-r from-amber-50/95 via-orange-50/45 to-slate-50/50 border-b border-amber-200/70 border-l-[5px] border-l-amber-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/30">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg sm:text-[22px] font-black tracking-tight text-slate-950 leading-tight">
                Kỹ năng cần củng cố
              </h3>
              {sorted.length > 0 && (
                <span className="px-3 py-0.5 rounded-full bg-white border border-amber-300/90 text-amber-800 text-xs font-extrabold shadow-2xs">
                  {sorted.length} kỹ năng ưu tiên
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px] sm:text-sm font-medium text-slate-600">
              Chọn từng phần bên dưới để xem nhanh các dạng bài cần ôn tập trước.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-5">

      {sorted.length > 0 ? (
        <div className="space-y-4">
          {/* 4-Part Prominent Tabs */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
              groups.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            }`}
          >
            {groups.map((group, idx) => {
              const isSelected = group.code === activeCode;
              const style = PART_STYLES[idx] || PART_STYLES[4];
              const Icon = style.icon;
              const count = group.skills.length;
              const partLabel = group.code === 'UNKNOWN' ? 'Khác' : `Phần ${idx + 1}`;

              return (
                <button
                  key={group.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCode(group.code)}
                  className={`text-left rounded-2xl border-[1.5px] px-3.5 py-3 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? style.activeCard
                      : count > 0
                        ? style.idleCard
                        : 'border-slate-200/80 bg-slate-50/80 text-slate-500 hover:border-slate-300 hover:bg-slate-100/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? style.activeIconBox
                            : count > 0
                              ? style.idleIconBox
                              : 'bg-slate-200/80 text-slate-500'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={`text-[11px] font-black uppercase tracking-wider ${
                          isSelected
                            ? style.activeLabel
                            : count > 0
                              ? style.idleLabel
                              : 'text-slate-500'
                        }`}
                      >
                        {partLabel}
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-black tabular-nums shrink-0 ${
                        isSelected
                          ? style.activeBadge
                          : count > 0
                            ? style.idleBadge
                            : 'bg-emerald-100/80 text-emerald-700'
                      }`}
                    >
                      {count > 0 ? `${count} yếu` : 'Ổn'}
                    </span>
                  </div>

                  <p
                    className={`text-[13px] font-extrabold leading-snug line-clamp-2 ${
                      isSelected ? 'text-white' : count > 0 ? 'text-slate-900' : 'text-slate-500'
                    }`}
                    title={group.name}
                  >
                    {group.name}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Part Compact Skill List */}
          {activeGroup && activeGroup.skills.length > 0 ? (
            <div className="mt-7 mb-3">
              <div className="grid gap-4 sm:grid-cols-2">
                {visibleSkills.map((skill, idx) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, Math.round(Number(skill.accuracyPercentage ?? 0)))
                  );
                  const isCritical = pct < 40;
                  const rankTone = isCritical
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-800';
                  const pctTone = isCritical
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200';
                  const subjectText = (skill.subjectName || skill.subject_name || '').trim();

                  return (
                    <div
                      key={skill.skillId || `${skill.skillName || 'skill'}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/85 bg-slate-50/40 px-4 py-4 transition-colors hover:bg-white hover:border-slate-300"
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums ${rankTone}`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            title={skill.skillName}
                            className="text-[13px] font-bold text-slate-800 leading-snug line-clamp-2"
                          >
                            {skill.skillName}
                          </p>
                          {subjectText && (
                            <span className="text-[11px] font-medium text-slate-400">
                              {subjectText}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums whitespace-nowrap">
                          {skill.correctCount}/{skill.totalQuestions} câu
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-xs font-black tabular-nums ${pctTone}`}
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeGroup.skills.length > 6 && (
                <div className="flex justify-center mt-6 mb-2">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpanded((prev) => ({
                        ...prev,
                        [activeGroup.code]: !prev[activeGroup.code],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                  >
                    <span>
                      {isExpanded
                        ? 'Thu gọn'
                        : `Xem thêm ${activeGroup.skills.length - 6} kỹ năng khác (${activeGroup.skills.length})`}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Không có kỹ năng yếu cần củng cố trong phần này.</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Chưa có kỹ năng yếu được ghi nhận trong kết quả này.</span>
        </div>
      )}
      </div>
    </section>
  );
}
