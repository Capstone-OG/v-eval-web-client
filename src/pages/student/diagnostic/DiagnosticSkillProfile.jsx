import { useMemo, useState } from 'react';
import { resolveProfileSkillMetrics } from '../../../utils/diagnosticDisplay.js';
import { ArrowRight, Brain, ChevronDown, Compass, Info } from 'lucide-react';
import {
  INLINE_SKILL_PREVIEW_LIMIT,
  buildDiagnosticSkillProfileData,
  validPrior,
} from '../../../components/diagnostic/diagnosticSkillProfileUtils.js';

export function SkillEstimateRow({ skill, prior, hasQuestions = false }) {
  const percent = resolveProfileSkillMetrics(skill, prior).pct;
  const hasDisplayPct = percent !== null;
  const isPassed = percent !== null && percent >= 55;
  const hasExamCounts =
    hasQuestions && Number.isFinite(skill.totalQuestions) && skill.totalQuestions > 0;

  return (
    <div
      className={`rounded-2xl border-[3px] px-4 py-4 transition-all shadow-[0_12px_28px_-5px_rgba(0,0,0,0.13),0_4px_12px_-2px_rgba(0,0,0,0.07)] hover:shadow-[0_16px_34px_-5px_rgba(0,0,0,0.18),0_6px_14px_-2px_rgba(0,0,0,0.09)] flex flex-col justify-between gap-3 ${
        !hasDisplayPct
          ? 'border-slate-300/90 bg-white hover:border-slate-400/90'
          : isPassed
            ? 'border-emerald-200/95 bg-white hover:border-emerald-400/90'
            : 'border-rose-200/95 bg-rose-50/35 hover:border-rose-400/90'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h4
            title={skill.skillName || 'Kỹ năng chưa có tên'}
            className="text-[13.5px] font-bold text-slate-900 leading-snug line-clamp-2"
          >
            {skill.skillName || 'Kỹ năng chưa có tên'}
          </h4>
          {hasExamCounts && (
            <p className="text-[11px] font-medium text-slate-500 tabular-nums">
              Bài làm: <span className="font-semibold text-slate-700">{skill.correctCount}/{skill.totalQuestions} câu đúng</span>
              {Number.isFinite(skill.accuracyPercentage)
                ? ` · ${Math.round(skill.accuracyPercentage)}%`
                : ''}
            </p>
          )}
        </div>

        {hasDisplayPct && (
          <div className="text-right shrink-0">
            <div
              className={`text-base font-black tabular-nums leading-none ${
                isPassed ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {percent}%
            </div>
            <span
              className={`mt-1 inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                isPassed
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  : 'bg-rose-50 text-rose-700 border-rose-200/80'
              }`}
            >
              {isPassed ? 'Đạt' : 'Chưa đạt'}
            </span>
          </div>
        )}
      </div>

      {hasDisplayPct ? (
        <div
          role="meter"
          aria-label={`Mức thành thạo ${skill.skillName || 'kỹ năng'}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className={`h-1.5 w-full overflow-hidden rounded-full ${
            isPassed ? 'bg-emerald-100/80' : 'bg-rose-100/80'
          }`}
        >
          <div
            className={`h-full rounded-full ${isPassed ? 'bg-emerald-500' : 'bg-rose-500'}`}
            style={{ width: percent === 0 ? '0%' : `${Math.max(4, percent)}%` }}
          />
        </div>
      ) : (
        <p className="text-[11px] text-slate-400">Chưa có mức thành thạo ước lượng.</p>
      )}
    </div>
  );
}

export default function DiagnosticSkillProfile({ result, onViewAllSkills }) {
  const {
    priors,
    assessedGroups,
    totalAssessed,
    inferred,
    unknown,
  } = useMemo(() => buildDiagnosticSkillProfileData(result), [result]);

  const defaultDomainCode = useMemo(
    () =>
      assessedGroups.find((g) => g.skills.length > 0)?.code ||
      assessedGroups[0]?.code ||
      'DOM_LANG',
    [assessedGroups]
  );

  const [selectedCode, setSelectedCode] = useState(null);
  const [expandedMap, setExpandedMap] = useState({});
  const [showInferred, setShowInferred] = useState(false);
  const [showUnknown, setShowUnknown] = useState(false);

  const activeCode =
    selectedCode && assessedGroups.some((g) => g.code === selectedCode)
      ? selectedCode
      : defaultDomainCode;
  const activeGroup = assessedGroups.find((g) => g.code === activeCode) || null;
  const canNavigateToFullPage = typeof onViewAllSkills === 'function';
  const isGroupExpanded = !canNavigateToFullPage && Boolean(activeGroup && expandedMap[activeGroup.code]);
  const visibleSkills = activeGroup
    ? isGroupExpanded
      ? activeGroup.skills
      : activeGroup.skills.slice(0, INLINE_SKILL_PREVIEW_LIMIT)
    : [];

  return (
    <section className="overflow-hidden rounded-3xl border-[3px] border-slate-300/90 bg-white shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] text-slate-900">
      {/* Clean Minimal Header */}
      <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight">
                Đánh giá năng lực ban đầu
              </h3>
              {totalAssessed > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                  {totalAssessed} kỹ năng
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-slate-500">
              Mức thành thạo ước lượng của hệ thống theo từng kỹ năng, xếp kỹ năng cần ưu tiên lên trước.
            </p>
          </div>
        </div>

        {canNavigateToFullPage && totalAssessed > INLINE_SKILL_PREVIEW_LIMIT && (
          <button
            type="button"
            onClick={() => onViewAllSkills('ALL')}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 hover:text-indigo-900 cursor-pointer shrink-0"
          >
            <span>Xem tất cả ({totalAssessed})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="p-5 sm:p-7 space-y-5">
        {!priors.some(validPrior) && (
          <p className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:text-sm font-medium text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <span>
              Chưa có dữ liệu mức thành thạo ước lượng cho bài này. Kết quả câu trả lời được hiển thị bên dưới nếu có.
            </span>
          </p>
        )}

        {totalAssessed > 0 ? (
          <div className="space-y-4">
            {/* Compact Pill-Style 4-Part Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {assessedGroups.map((group, idx) => {
                  const isSelected = group.code === activeCode;
                  const count = group.skills.length;
                  const partLabel = group.code === 'UNKNOWN' ? group.name : `Phần ${idx + 1}: ${group.name}`;

                  return (
                    <button
                      key={group.code}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedCode(group.code)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-slate-900/15'
                        : count > 0
                          ? 'border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-white hover:border-slate-300 hover:text-slate-950'
                          : 'border-slate-200/70 bg-slate-50 text-slate-400 hover:bg-slate-100/70'
                        }`}
                    >
                      <span className="truncate max-w-[210px] sm:max-w-none">{partLabel}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[11px] font-extrabold tabular-nums ${isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-600 border border-slate-200/70'
                          }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeGroup && activeGroup.avgMastery !== null && (
                <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
                  TB thành thạo phần này: <strong className="text-slate-900">{activeGroup.avgMastery}%</strong>
                </span>
              )}
            </div>

            {/* Active Domain Skill Cards (Max 4 inline for compactness) */}
            {activeGroup && activeGroup.skills.length > 0 ? (
              <div className="mt-6 mb-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  {visibleSkills.map((skill, idx) => (
                    <SkillEstimateRow
                      key={skill.skillId || `${skill.skillName || 'skill'}-${idx}`}
                      skill={skill}
                      prior={skill.prior}
                      hasQuestions
                    />
                  ))}
                </div>

                {activeGroup.skills.length > INLINE_SKILL_PREVIEW_LIMIT && (
                  <div className="flex justify-center mt-6 mb-1">
                    {canNavigateToFullPage ? (
                      <button
                        type="button"
                        onClick={() => onViewAllSkills(activeGroup.code)}
                        className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-bold text-indigo-700 shadow-xs transition-all hover:bg-indigo-600 hover:border-indigo-600 hover:text-white cursor-pointer"
                      >
                        <span>
                          {`Xem thêm ${activeGroup.skills.length - INLINE_SKILL_PREVIEW_LIMIT} kỹ năng khác (${activeGroup.skills.length})`}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-expanded={isGroupExpanded}
                        onClick={() =>
                          setExpandedMap((prev) => ({
                            ...prev,
                            [activeGroup.code]: !prev[activeGroup.code],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                      >
                        <span>
                          {isGroupExpanded
                            ? 'Thu gọn'
                            : `Xem thêm ${activeGroup.skills.length - INLINE_SKILL_PREVIEW_LIMIT} kỹ năng khác (${activeGroup.skills.length})`}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${isGroupExpanded ? 'rotate-180' : ''
                            }`}
                        />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs font-medium text-slate-500">
                Chưa có kỹ năng được đánh giá trực tiếp trong phần này.
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Chưa có dữ liệu phân tích theo kỹ năng.</p>
        )}

        {/* Indirectly Inferred Skills Accordion */}
        {inferred.length > 0 && (
          <div className="rounded-2xl border-[3px] border-slate-300/85 bg-slate-50/50 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.1)] overflow-hidden">
            <button
              type="button"
              aria-expanded={showInferred}
              onClick={() => setShowInferred((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
                <Compass className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Kỹ năng ước lượng gián tiếp ({inferred.length})</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${showInferred ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {showInferred && (
              <div className="p-4 pt-1 space-y-3 border-t border-slate-200/75">
                <p className="text-xs leading-5 text-slate-500">
                  Bài này chưa có câu hỏi đánh giá các kỹ năng dưới đây. Hệ thống ước lượng từ miền kiến thức liên quan để hỗ trợ khởi tạo lộ trình; đây không phải kết quả làm sai.
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
                  {inferred.map((skill, idx) => (
                    <SkillEstimateRow
                      key={skill.skillId || `inf-${idx}`}
                      skill={skill}
                      prior={skill}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Unknown Source Skills Accordion */}
        {unknown.length > 0 && (
          <div className="rounded-2xl border-[3px] border-slate-300/85 bg-slate-50/50 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.1)] overflow-hidden">
            <button
              type="button"
              aria-expanded={showUnknown}
              onClick={() => setShowUnknown((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
            >
              <span className="text-xs sm:text-sm font-bold text-slate-700">
                Ước lượng chưa xác định nguồn ({unknown.length})
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${showUnknown ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {showUnknown && (
              <div className="p-4 pt-1 space-y-3 border-t border-slate-200/75">
                <p className="text-xs text-slate-500">
                  Chưa đủ thông tin để phân loại là đánh giá qua bài làm hay ước lượng gián tiếp.
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
                  {unknown.map((skill, idx) => (
                    <SkillEstimateRow
                      key={skill.skillId || `unk-${idx}`}
                      skill={skill}
                      prior={skill}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
