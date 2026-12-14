import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Brain,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FlaskConical,
  Globe2,
  Info,
  Layers,
  Search,
  X,
} from 'lucide-react';
import { SkillEstimateRow } from './DiagnosticSkillProfile.jsx';
import { resolveProfileSkillMetrics } from '../../../utils/diagnosticDisplay.js';
import {
  buildDiagnosticSkillProfileData,
  validPrior,
} from '../../../components/diagnostic/diagnosticSkillProfileUtils.js';

const normalizeSearch = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();

const SKILLS_PER_PAGE = 9;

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

const MASTERY_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'passed', label: 'Đạt (≥55%)' },
  { id: 'failed', label: 'Chưa đạt (<55%)' },
];

const DOMAIN_THEMES = {
  DOM_LANG: {
    icon: BookOpen,
    bar: 'bg-indigo-600',
    surface: 'bg-gradient-to-r from-indigo-50 via-indigo-50/45 to-white border-indigo-200/90',
    iconBox: 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30',
    partBadge: 'bg-indigo-600 text-white',
    countPill: 'bg-white text-indigo-700 border-indigo-200',
    avgValue: 'text-indigo-700',
  },
  DOM_MATH: {
    icon: Calculator,
    bar: 'bg-blue-600',
    surface: 'bg-gradient-to-r from-blue-50 via-blue-50/45 to-white border-blue-200/90',
    iconBox: 'bg-blue-600 text-white shadow-sm shadow-blue-500/30',
    partBadge: 'bg-blue-600 text-white',
    countPill: 'bg-white text-blue-700 border-blue-200',
    avgValue: 'text-blue-700',
  },
  DOM_NAT_SCI: {
    icon: FlaskConical,
    bar: 'bg-emerald-600',
    surface: 'bg-gradient-to-r from-emerald-50 via-emerald-50/45 to-white border-emerald-200/90',
    iconBox: 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/30',
    partBadge: 'bg-emerald-600 text-white',
    countPill: 'bg-white text-emerald-700 border-emerald-200',
    avgValue: 'text-emerald-700',
  },
  DOM_SOC_SCI: {
    icon: Globe2,
    bar: 'bg-amber-500',
    surface: 'bg-gradient-to-r from-amber-50 via-amber-50/45 to-white border-amber-200/90',
    iconBox: 'bg-amber-500 text-white shadow-sm shadow-amber-500/30',
    partBadge: 'bg-amber-600 text-white',
    countPill: 'bg-white text-amber-800 border-amber-200',
    avgValue: 'text-amber-800',
  },
  UNKNOWN: {
    icon: Layers,
    bar: 'bg-slate-600',
    surface: 'bg-gradient-to-r from-slate-100 via-slate-50/60 to-white border-slate-200',
    iconBox: 'bg-slate-700 text-white shadow-sm',
    partBadge: 'bg-slate-700 text-white',
    countPill: 'bg-white text-slate-700 border-slate-300',
    avgValue: 'text-slate-900',
  },
};

export default function DiagnosticAllSkillsPage({
  result,
  examTitle = '',
  completedAt = null,
  onBack,
}) {
  const containerRef = useRef(null);

  const {
    priors,
    assessedGroups,
    totalAssessed,
    overallAvgMastery,
    totalFocusCount,
    inferred,
    unknown,
  } = useMemo(() => buildDiagnosticSkillProfileData(result), [result]);

  const [selectedCode, setSelectedCode] = useState('ALL');
  const [masteryFilter, setMasteryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('priority_first'); // 'priority_first' | 'mastery_desc'
  const [pageBySection, setPageBySection] = useState({});
  const [showInferred, setShowInferred] = useState(false);
  const [showUnknown, setShowUnknown] = useState(false);

  // Start the dedicated full-page skill view at the top across both dashboard overflow containers and window.
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    let parent = containerRef.current.parentElement;
    while (parent) {
      if (
        parent.scrollHeight > parent.clientHeight &&
        /(auto|scroll)/.test(getComputedStyle(parent).overflowY)
      ) {
        parent.scrollTo({ top: 0, behavior: 'instant' });
      }
      parent = parent.parentElement;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const activeCode =
    selectedCode === 'ALL' || assessedGroups.some((g) => g.code === selectedCode)
      ? selectedCode
      : 'ALL';

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredSections = useMemo(() => {
    const baseGroups =
      activeCode === 'ALL'
        ? assessedGroups.filter((g) => g.skills.length > 0)
        : assessedGroups.filter((g) => g.code === activeCode);

    return baseGroups.map((group) => {
      const groupIndex = assessedGroups.findIndex((g) => g.code === group.code);
      const partLabel =
        group.code === 'UNKNOWN' ? group.name : `Phần ${groupIndex + 1}: ${group.name}`;

      const matched = group.skills.filter((skill) => {
        const percent = resolveProfileSkillMetrics(skill, skill.prior).pct;
        if (masteryFilter === 'passed' && (percent === null || percent < 55)) {
          return false;
        }
        if (masteryFilter === 'failed' && (percent === null || percent >= 55)) {
          return false;
        }
        if (normalizedQuery) {
          const hay = normalizeSearch(
            `${skill.skillName || ''} ${skill.subjectName || skill.subject_name || ''} ${group.name || ''}`
          );
          if (!hay.includes(normalizedQuery)) return false;
        }
        return true;
      });

      const sorted = [...matched].sort((a, b) => {
        const pA = resolveProfileSkillMetrics(a, a.prior).pct ?? (sortOrder === 'priority_first' ? 101 : -1);
        const pB = resolveProfileSkillMetrics(b, b.prior).pct ?? (sortOrder === 'priority_first' ? 101 : -1);
        return sortOrder === 'priority_first' ? pA - pB : pB - pA;
      });

      return {
        ...group,
        partNumber: group.code === 'UNKNOWN' ? null : groupIndex + 1,
        partLabel,
        filteredSkills: sorted,
      };
    });
  }, [activeCode, assessedGroups, masteryFilter, normalizedQuery, sortOrder]);

  const totalMatchingSkills = useMemo(
    () => filteredSections.reduce((sum, sec) => sum + sec.filteredSkills.length, 0),
    [filteredSections]
  );

  const hasActiveFilters = masteryFilter !== 'all' || normalizedQuery.length > 0;

  return (
    <div ref={containerRef} className="space-y-4 sm:space-y-5 animate-fade-in text-slate-900">
      {/* Top Dark Navigation Bar matching Chi tiết lần thi */}
      <div className="relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 border-[3px] border-slate-700/80 shadow-[0_20px_44px_-10px_rgba(0,0,0,0.32),0_8px_18px_-4px_rgba(0,0,0,0.18)]">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 shadow-xs text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            aria-label="Quay lại kết quả bài làm"
            title="Quay lại kết quả bài làm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/25 border border-indigo-400/30 text-[10px] font-extrabold uppercase tracking-wider text-indigo-200">
                Đánh giá năng lực ban đầu
              </span>
              {completedAt && (
                <span className="text-xs text-slate-300 font-medium">
                  Nộp lúc {new Date(completedAt).toLocaleString('vi-VN')}
                </span>
              )}
            </div>
            <h1 className="text-base sm:text-xl font-extrabold text-white tracking-tight leading-snug">
              Tất cả kỹ năng đã đánh giá ({totalAssessed} kỹ năng)
            </h1>
            {examTitle && (
              <p className="text-xs text-slate-300 font-medium truncate">{examTitle}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {overallAvgMastery !== null && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white tabular-nums">
              <Brain className="w-3.5 h-3.5 text-indigo-300" />
              <span>TB thành thạo: {overallAvgMastery}%</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-xs font-bold text-emerald-200 tabular-nums">
            <span>Đạt: {Math.max(0, totalAssessed - totalFocusCount)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/35 text-xs font-bold text-rose-200 tabular-nums">
            <span>Chưa đạt: {totalFocusCount}</span>
          </span>
        </div>
      </div>

      {/* Main White Card Container */}
      <section className="overflow-hidden rounded-3xl border-[3px] border-slate-300/90 bg-white shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)]">
        {/* Part Selector & Search / Filter Toolbar */}
        <div className="p-5 sm:p-7 border-b border-slate-100 space-y-4">
          {/* Part Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={activeCode === 'ALL'}
              onClick={() => {
                setSelectedCode('ALL');
                setPageBySection({});
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                activeCode === 'ALL'
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-slate-900/15'
                  : 'border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-white hover:border-slate-300 hover:text-slate-950'
              }`}
            >
              <span>Tất cả các phần</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-extrabold tabular-nums ${
                  activeCode === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-600 border border-slate-200/70'
                }`}
              >
                {totalAssessed}
              </span>
            </button>

            {assessedGroups.map((group, idx) => {
              const isSelected = group.code === activeCode;
              const count = group.skills.length;
              const partLabel =
                group.code === 'UNKNOWN' ? group.name : `Phần ${idx + 1}: ${group.name}`;

              return (
                <button
                  key={group.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedCode(group.code);
                    setPageBySection({});
                  }}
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
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-extrabold tabular-nums ${
                      isSelected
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

          {/* Search, Mastery Filters, and Sort */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPageBySection({});
                }}
                placeholder="Tìm kiếm theo tên kỹ năng..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-9 py-2 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {MASTERY_FILTERS.map((f) => {
                  const isActive = masteryFilter === f.id;
                  const activeCls =
                    f.id === 'passed'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : f.id === 'failed'
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : 'border-slate-900 bg-slate-900 text-white';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setMasteryFilter(f.id);
                        setPageBySection({});
                      }}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        isActive
                          ? activeCls
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSortOrder((prev) =>
                    prev === 'priority_first' ? 'mastery_desc' : 'priority_first'
                  );
                  setPageBySection({});
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                title="Đổi thứ tự sắp xếp kỹ năng"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {sortOrder === 'priority_first' ? 'Ưu tiên ôn trước' : 'Thành thạo cao → thấp'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* All Skills Grid Body */}
        <div className="p-5 sm:p-7 space-y-7">
          {!priors.some(validPrior) && (
            <p className="flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:text-sm font-medium text-slate-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <span>
                Chưa có dữ liệu mức thành thạo ước lượng cho bài này. Kết quả câu trả lời được hiển thị bên dưới nếu có.
              </span>
            </p>
          )}

          {totalAssessed === 0 ? (
            <p className="text-sm text-slate-500">Chưa có dữ liệu phân tích theo kỹ năng.</p>
          ) : totalMatchingSkills === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-5 py-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700">
                {hasActiveFilters
                  ? 'Không tìm thấy kỹ năng nào phù hợp với bộ lọc hiện tại.'
                  : 'Chưa có kỹ năng được đánh giá trực tiếp trong phần này.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setMasteryFilter('all');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đặt lại bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              {filteredSections.map((section) => {
                if (section.filteredSkills.length === 0) return null;
                const theme = DOMAIN_THEMES[section.code] || DOMAIN_THEMES.UNKNOWN;
                const PartIcon = theme.icon;

                return (
                  <div key={section.code} className="space-y-4">
                    {/* Highlighted Domain Section Header */}
                    <div
                      className={`relative overflow-hidden rounded-2xl border-2 px-4 sm:px-5 py-3.5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 ${theme.surface}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-1.5 ${theme.bar}`}
                      />

                      <div className="flex items-center gap-3.5 min-w-0 pl-1">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          <PartIcon className="w-5 h-5" />
                        </div>

                        <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                          {section.partNumber !== null && (
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider shrink-0 shadow-2xs ${theme.partBadge}`}
                            >
                              Phần {section.partNumber}
                            </span>
                          )}
                          <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 leading-snug">
                            {section.name}
                          </h2>
                          <span
                            className={`inline-flex items-center px-3 py-0.5 rounded-full border-2 text-xs font-extrabold tabular-nums shadow-2xs ${theme.countPill}`}
                          >
                            {section.filteredSkills.length}
                            {section.filteredSkills.length !== section.skills.length
                              ? ` / ${section.skills.length}`
                              : ''}{' '}
                            kỹ năng
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-white/90 border border-slate-200/80 px-3.5 py-2 text-xs font-semibold text-slate-500 tabular-nums shrink-0 shadow-2xs">
                        {section.avgMastery !== null && (
                          <span>
                            TB thành thạo:{' '}
                            <strong className={`text-sm font-black ${theme.avgValue}`}>
                              {section.avgMastery}%
                            </strong>
                          </span>
                        )}
                        <span className="text-slate-300 hidden sm:inline">|</span>
                        <span className="text-emerald-700">
                          Đạt: <strong>{section.progressingCount + section.solidCount}</strong>
                        </span>
                        <span className="text-rose-600">
                          Chưa đạt: <strong>{section.focusCount}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Paginated Grid of Skills */}
                    {(() => {
                      const totalPages = Math.max(
                        1,
                        Math.ceil(section.filteredSkills.length / SKILLS_PER_PAGE)
                      );
                      const currentPage = Math.min(
                        Math.max(1, pageBySection[section.code] || 1),
                        totalPages
                      );
                      const startIdx = (currentPage - 1) * SKILLS_PER_PAGE;
                      const endIdx = Math.min(
                        startIdx + SKILLS_PER_PAGE,
                        section.filteredSkills.length
                      );
                      const pagedSkills = section.filteredSkills.slice(startIdx, endIdx);
                      const setSectionPage = (nextPage) => {
                        const clamped = Math.min(Math.max(1, nextPage), totalPages);
                        setPageBySection((prev) => ({ ...prev, [section.code]: clamped }));
                      };

                      return (
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {pagedSkills.map((skill, idx) => (
                              <SkillEstimateRow
                                key={
                                  skill.skillId ||
                                  `${section.code}-${skill.skillName || 'skill'}-${startIdx + idx}`
                                }
                                skill={skill}
                                prior={skill.prior}
                                hasQuestions
                              />
                            ))}
                          </div>

                          {totalPages > 1 && (
                            <nav
                              aria-label={`Phân trang kỹ năng ${section.partLabel}`}
                              className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3"
                            >
                              <span className="text-xs text-slate-500 tabular-nums">
                                Hiển thị{' '}
                                <strong className="font-semibold text-slate-800">
                                  {startIdx + 1}–{endIdx}
                                </strong>{' '}
                                / {section.filteredSkills.length} kỹ năng
                              </span>

                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={currentPage <= 1}
                                  onClick={() => setSectionPage(currentPage - 1)}
                                  aria-label="Trang trước"
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>

                                {getPaginationTokens(currentPage, totalPages).map((token) =>
                                  typeof token === 'string' ? (
                                    <span
                                      key={token}
                                      className="w-7 text-center text-xs text-slate-400 select-none"
                                    >
                                      …
                                    </span>
                                  ) : (
                                    <button
                                      key={token}
                                      type="button"
                                      aria-current={token === currentPage ? 'page' : undefined}
                                      onClick={() => setSectionPage(token)}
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
                                  onClick={() => setSectionPage(currentPage + 1)}
                                  aria-label="Trang sau"
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </nav>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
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
                  className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
                    showInferred ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showInferred && (
                <div className="p-4 pt-2 space-y-3 border-t border-slate-200/75">
                  <p className="text-xs leading-5 text-slate-500">
                    Bài này chưa có câu hỏi đánh giá các kỹ năng dưới đây. Hệ thống ước lượng từ miền kiến thức liên quan để hỗ trợ khởi tạo lộ trình; đây không phải kết quả làm sai.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
                  className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
                    showUnknown ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showUnknown && (
                <div className="p-4 pt-2 space-y-3 border-t border-slate-200/75">
                  <p className="text-xs text-slate-500">
                    Chưa đủ thông tin để phân loại là đánh giá qua bài làm hay ước lượng gián tiếp.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
    </div>
  );
}
