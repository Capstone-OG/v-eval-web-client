import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';
import { groupDiagnosticSkills } from '../../../utils/diagnosticDomains.js';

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
  const activeGroup = groups.find((g) => g.code === activeCode) || null;
  const isExpanded = Boolean(activeGroup && expanded[activeGroup.code]);
  const visibleSkills = activeGroup
    ? isExpanded
      ? activeGroup.skills
      : activeGroup.skills.slice(0, 6)
    : [];

  return (
    <section className="overflow-hidden rounded-3xl border-[3px] border-slate-300/90 bg-white shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] text-slate-900">
      {/* Clean Section Header */}
      <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight">
                Kỹ năng cần củng cố
              </h3>
              {sorted.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-xs font-bold">
                  {sorted.length} kỹ năng ưu tiên
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-slate-500">
              Chọn từng phần bên dưới để xem nhanh các dạng bài cần ôn tập trước.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-5">

      {sorted.length > 0 ? (
        <div className="space-y-4">
          {/* Compact Pill-Style 4-Part Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {groups.map((group, idx) => {
              const isSelected = group.code === activeCode;
              const count = group.skills.length;
              const partLabel =
                group.code === 'UNKNOWN' ? group.name || 'Khác' : `Phần ${idx + 1}: ${group.name}`;

              return (
                <button
                  key={group.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCode(group.code)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-slate-900/15'
                      : count > 0
                        ? 'border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-white hover:border-slate-300 hover:text-slate-950'
                        : 'border-slate-200/70 bg-slate-50 text-slate-400 hover:bg-slate-100/70'
                  }`}
                >
                  <span className="truncate max-w-[210px] sm:max-w-none">{partLabel}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : count > 0
                          ? 'bg-white text-slate-600 border border-slate-200/70'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                    }`}
                  >
                    {count > 0 ? `${count} yếu` : 'Ổn'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Part Compact Skill List */}
          {activeGroup && activeGroup.skills.length > 0 ? (
            <div className="mt-6 mb-2">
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
                      className="flex items-center justify-between gap-3 rounded-2xl border-[3px] border-slate-300/90 bg-white px-4 py-4 shadow-[0_10px_24px_-4px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] transition-all hover:border-slate-400 hover:shadow-[0_14px_28px_-4px_rgba(0,0,0,0.17)]"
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
