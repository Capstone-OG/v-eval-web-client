import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe,
  Layers,
  ListTree,
  X,
} from 'lucide-react';
import { groupDiagnosticSkills } from '../../../utils/diagnosticDomains.js';

const DOMAIN_THEMES = {
  DOM_LANG: {
    icon: BookOpen,
    shortName: 'Ngôn ngữ',
    header:
      'border-blue-300/90 bg-gradient-to-r from-blue-100/85 via-blue-50/90 to-indigo-50/75 border-l-[6px] border-l-blue-600 text-blue-950 hover:from-blue-100 hover:to-indigo-100/80',
    badge: 'bg-blue-600 text-white shadow-md shadow-blue-600/25',
    partTag: 'bg-blue-600 text-white',
    subtext: 'text-blue-900/70',
    statPill: 'border-blue-200 text-blue-950',
    pctPill: 'bg-blue-100 text-blue-700',
    chevronBox: 'border-blue-200 bg-white/90 text-blue-700',
    nestBorder: 'border-blue-300/70',
    dot: 'bg-blue-500',
    pillActive: 'bg-blue-600 text-white border-blue-600 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700',
  },
  DOM_MATH: {
    icon: Calculator,
    shortName: 'Toán & Logic',
    header:
      'border-violet-300/90 bg-gradient-to-r from-violet-100/85 via-violet-50/90 to-purple-50/75 border-l-[6px] border-l-violet-600 text-violet-950 hover:from-violet-100 hover:to-purple-100/80',
    badge: 'bg-violet-600 text-white shadow-md shadow-violet-600/25',
    partTag: 'bg-violet-600 text-white',
    subtext: 'text-violet-900/70',
    statPill: 'border-violet-200 text-violet-950',
    pctPill: 'bg-violet-100 text-violet-700',
    chevronBox: 'border-violet-200 bg-white/90 text-violet-700',
    nestBorder: 'border-violet-300/70',
    dot: 'bg-violet-500',
    pillActive: 'bg-violet-600 text-white border-violet-600 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-violet-300 hover:text-violet-700',
  },
  DOM_NAT_SCI: {
    icon: Atom,
    shortName: 'KHTN',
    header:
      'border-emerald-300/90 bg-gradient-to-r from-emerald-100/85 via-emerald-50/90 to-teal-50/75 border-l-[6px] border-l-emerald-600 text-emerald-950 hover:from-emerald-100 hover:to-teal-100/80',
    badge: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25',
    partTag: 'bg-emerald-600 text-white',
    subtext: 'text-emerald-900/70',
    statPill: 'border-emerald-200 text-emerald-950',
    pctPill: 'bg-emerald-100 text-emerald-700',
    chevronBox: 'border-emerald-200 bg-white/90 text-emerald-700',
    nestBorder: 'border-emerald-300/70',
    dot: 'bg-emerald-500',
    pillActive: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
  },
  DOM_SOC_SCI: {
    icon: Globe,
    shortName: 'KHXH',
    header:
      'border-amber-300/90 bg-gradient-to-r from-amber-100/85 via-amber-50/90 to-orange-50/75 border-l-[6px] border-l-amber-500 text-amber-950 hover:from-amber-100 hover:to-orange-100/80',
    badge: 'bg-amber-500 text-white shadow-md shadow-amber-500/25',
    partTag: 'bg-amber-500 text-white',
    subtext: 'text-amber-900/75',
    statPill: 'border-amber-200 text-amber-950',
    pctPill: 'bg-amber-100 text-amber-800',
    chevronBox: 'border-amber-200 bg-white/90 text-amber-700',
    nestBorder: 'border-amber-300/70',
    dot: 'bg-amber-500',
    pillActive: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-amber-300 hover:text-amber-700',
  },
  UNKNOWN: {
    icon: Layers,
    shortName: 'Khác',
    header:
      'border-slate-300 bg-gradient-to-r from-slate-100 to-slate-50 border-l-[6px] border-l-slate-500 text-slate-900 hover:from-slate-200/70',
    badge: 'bg-slate-600 text-white shadow-md shadow-slate-600/20',
    partTag: 'bg-slate-600 text-white',
    subtext: 'text-slate-600',
    statPill: 'border-slate-200 text-slate-800',
    pctPill: 'bg-slate-100 text-slate-700',
    chevronBox: 'border-slate-200 bg-white/90 text-slate-600',
    nestBorder: 'border-slate-300/80',
    dot: 'bg-slate-400',
    pillActive: 'bg-slate-700 text-white border-slate-700 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-slate-400',
  },
};

const TYPES_PER_PAGE = 8;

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

export default function DiagnosticAnswerTree({ questions = [], children }) {
  const rootRef = useRef(null);
  const outlineRef = useRef(null);
  const targets = useRef(new Map());
  const pendingScrollKeyRef = useRef(null);
  const childList = React.Children.toArray(children);

  const groups = useMemo(() => {
    const indexed = (Array.isArray(questions) ? questions : []).map((question, index) => ({
      ...question,
      reviewIndex: index,
    }));

    return groupDiagnosticSkills(indexed)
      .map((group) => {
        const typesMap = new Map();
        for (const question of group.skills) {
          const rawName = (question.skill_name || question.skillName || '').trim();
          const key =
            question.skill_id ||
            question.skillId ||
            (rawName ? rawName.toLowerCase() : 'other');
          if (!typesMap.has(key)) {
            typesMap.set(key, {
              key,
              name: rawName || 'Chưa xác định dạng bài',
              questions: [],
            });
          }
          typesMap.get(key).questions.push(question);
        }

        const types = [...typesMap.values()].map((t, idx) => {
          const correctCount = t.questions.filter((q) => q.isCorrect).length;
          return {
            ...t,
            anchorId: `${group.code}-type-${idx}`,
            correctCount,
          };
        });

        const correctCount = group.skills.filter((q) => q.isCorrect).length;
        return {
          ...group,
          correctCount,
          types,
        };
      });
  }, [questions]);

  const firstDomainCode = groups.find((group) => group.skills.length > 0)?.code || groups[0]?.code || null;
  const isSmallSet = questions.length <= 6;

  const [activeKey, setActiveKey] = useState(null);
  const [expandedDomains, setExpandedDomains] = useState({});
  const [bodyTypeOverrides, setBodyTypeOverrides] = useState({});
  const [typePageByDomain, setTypePageByDomain] = useState({});

  const questionParentMap = useMemo(() => {
    const map = new Map();
    for (const group of groups) {
      group.types.forEach((type, typeIdx) => {
        for (const q of type.questions) {
          map.set(`question-${q.reviewIndex}`, {
            groupCode: group.code,
            typeAnchorId: type.anchorId,
            typePage: Math.floor(typeIdx / TYPES_PER_PAGE) + 1,
          });
        }
      });
    }
    return map;
  }, [groups]);

  const activeParent = activeKey ? questionParentMap.get(activeKey) : null;

  const activeDomainCode = useMemo(() => {
    if (activeParent?.groupCode) {
      return activeParent.groupCode;
    }
    if (typeof activeKey === 'string') {
      const matched = groups.find(
        (g) =>
          (activeKey === g.code || activeKey.startsWith(`${g.code}-type-`))
      );
      if (matched) return matched.code;
    }
    return firstDomainCode;
  }, [activeKey, activeParent, groups, firstDomainCode]);

  const isBodyTypeExpanded = (anchorId) => {
    if (anchorId in bodyTypeOverrides) return bodyTypeOverrides[anchorId];
    return isSmallSet;
  };

  const register = (key) => (node) => {
    if (node) targets.current.set(key, node);
    else targets.current.delete(key);
  };

  const performScroll = (key) => {
    const node = targets.current.get(key);
    if (!node) return false;
    const scrollContainer = findScrollContainer(rootRef.current);
    if (scrollContainer) {
      const targetTop =
        node.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top +
        scrollContainer.scrollTop -
        142;
      scrollContainer.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    } else {
      const targetTop = node.getBoundingClientRect().top + window.scrollY - 142;
      window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
    setActiveKey(key);
    return true;
  };

  useEffect(() => {
    const pending = pendingScrollKeyRef.current;
    if (!pending) return;
    const raf = window.requestAnimationFrame(() => {
      if (performScroll(pending)) {
        pendingScrollKeyRef.current = null;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  });

  // Scroll-spy for top outline bar (updates active domain/type without fighting scroll)
  useEffect(() => {
    if (groups.length === 0) return undefined;
    const scrollContainer = findScrollContainer(rootRef.current);
    let rafId = null;

    const updateActiveFromScroll = () => {
      rafId = null;
      const scrollContainer = findScrollContainer(rootRef.current);
      const viewportTop = scrollContainer?.getBoundingClientRect().top || 0;
      const viewportBottom = scrollContainer
        ? Math.min(window.innerHeight, scrollContainer.getBoundingClientRect().bottom)
        : window.innerHeight;
      const anchorTop = Math.max(viewportTop, outlineRef.current?.getBoundingClientRect().bottom || viewportTop) + 12;
      const sections = groups.filter(group => expandedDomains[group.code]).map(group => {
        const section = targets.current.get(group.code);
        // Only expanded answer content participates, not the compact section headers.
        const content = section?.children[1];
        return { key: group.code, rect: content?.getBoundingClientRect() };
      }).filter(section => section.rect?.height > 0);
      // Select the expanded content occupying most of the visible reading area.
      // A few remaining rows above it must not pin the outline to the previous part.
      let nextActive = null;
      let largestVisible = 0;
      for (const section of sections) {
        const visible = Math.min(section.rect.bottom, viewportBottom) - Math.max(section.rect.top, anchorTop);
        if (visible > largestVisible) {
          largestVisible = visible;
          nextActive = section.key;
        }
      }
      if (nextActive) setActiveKey(prev => prev === nextActive ? prev : nextActive);
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    scrollContainer?.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll);
    const resizeObserver = new ResizeObserver(onScroll);
    if (rootRef.current) resizeObserver.observe(rootRef.current);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      scrollContainer?.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      resizeObserver.disconnect();
    };
  }, [groups, expandedDomains]);

  const scheduleScroll = (key) => {
    pendingScrollKeyRef.current = key;
    window.requestAnimationFrame(() => {
      if (performScroll(key)) {
        pendingScrollKeyRef.current = null;
      }
    });
  };

  const handleToggleDomain = (groupCode) => {
    const nextExpanded = !expandedDomains[groupCode];
    setExpandedDomains((prev) => ({ ...prev, [groupCode]: nextExpanded }));
    if (nextExpanded) {
      setActiveKey(groupCode);
    }
  };

  const handleJumpDomain = (groupCode) => {
    setExpandedDomains((prev) => (prev[groupCode] ? prev : { ...prev, [groupCode]: true }));
    scheduleScroll(groupCode);
  };

  const handleJumpQuestion = (qKey) => {
    const parent = questionParentMap.get(qKey);
    if (parent) {
      setExpandedDomains((prev) => ({ ...prev, [parent.groupCode]: true }));
      setTypePageByDomain((prev) => ({ ...prev, [parent.groupCode]: parent.typePage }));
      setBodyTypeOverrides((prev) => ({ ...prev, [parent.typeAnchorId]: true }));
    }
    scheduleScroll(qKey);
  };

  if (!questions.length) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        Không có câu hỏi phù hợp với bộ lọc.
      </p>
    );
  }

  return (
    <div ref={rootRef} className="space-y-4">
      {/* Top Sticky Outline Bar */}
      <nav
        ref={outlineRef}
        aria-label="Mục lục bài làm"
        className="sticky top-[68px] z-10 rounded-2xl border-[3px] border-slate-300/90 bg-white/90 backdrop-blur-md px-3.5 py-2.5 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.14),0_4px_10px_-3px_rgba(0,0,0,0.08)] space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* 4-Domain Jump Pills */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-slate-400 mr-1">
              <ListTree className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Mục lục:</span>
            </span>

            {groups.map((group, gIdx) => {
              const theme = DOMAIN_THEMES[group.code] || DOMAIN_THEMES.UNKNOWN;
              const isDomainOpen = Boolean(expandedDomains[group.code]);
              const isActive = group.code === activeDomainCode;
              const label =
                group.code === 'UNKNOWN' ? group.name : `Phần ${gIdx + 1}: ${theme.shortName}`;

              return (
                <button
                  key={group.code}
                  type="button"
                  aria-expanded={isDomainOpen}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => handleJumpDomain(group.code)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isActive ? theme.pillActive : theme.pillIdle
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-white' : theme.dot
                    }`}
                  />
                  <span>{label}</span>
                  <span
                    className={`text-[10px] font-extrabold tabular-nums px-1.5 py-0.2 rounded-md ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {group.correctCount}/{group.skills.length}
                  </span>
                </button>
              );
            })}
          </div>

        </div>

      </nav>

      {/* Full-Width Natural Flow Questions */}
      <div className="space-y-3">
        {groups.map((group, gIdx) => {
          const theme = DOMAIN_THEMES[group.code] || DOMAIN_THEMES.UNKNOWN;
          const Icon = theme.icon;
          const isDomainOpen = Boolean(expandedDomains[group.code]);
          const accuracyPct =
            group.skills.length > 0
              ? Math.round((group.correctCount / group.skills.length) * 100)
              : 0;

          return (
            <section
              key={group.code}
              ref={register(group.code)}
              className="space-y-2.5 scroll-mt-36"
            >
              {/* Domain Header (Prominent Collapsible Trigger) */}
              <button
                type="button"
                aria-expanded={isDomainOpen}
                onClick={() => handleToggleDomain(group.code)}
                className={`w-full text-left rounded-2xl border-[3px] px-4 sm:px-5 py-3 sm:py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_10px_22px_-8px_rgba(15,23,42,0.13),0_3px_8px_-2px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_26px_-8px_rgba(15,23,42,0.17)] transition-all cursor-pointer ${theme.header}`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${theme.badge}`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {group.code !== 'UNKNOWN' && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider shrink-0 ${theme.partTag}`}
                      >
                        Phần {gIdx + 1}
                      </span>
                    )}
                    <h4 className="text-[15px] sm:text-base font-black tracking-tight leading-snug truncate">
                      {group.name}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/95 border text-xs sm:text-[13px] font-extrabold tabular-nums shadow-2xs ${theme.statPill}`}
                  >
                    <span>
                      Đúng {group.correctCount}/{group.skills.length} câu
                    </span>
                    <span className="opacity-45">·</span>
                    <span className="font-bold opacity-80">{group.types.length} dạng bài</span>
                    {group.skills.length > 0 && (
                      <span
                        className={`ml-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-black ${theme.pctPill}`}
                      >
                        {accuracyPct}%
                      </span>
                    )}
                  </div>
                  <span
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${theme.chevronBox}`}
                  >
                    {isDomainOpen ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </span>
                </div>
              </button>

              {/* Compact Collapsible Pattern Bars (Paginated per Part) */}
              {isDomainOpen && (() => {
                const totalTypePages = Math.max(1, Math.ceil(group.types.length / TYPES_PER_PAGE));
                const currentTypePage = Math.min(
                  Math.max(1, typePageByDomain[group.code] || 1),
                  totalTypePages
                );
                const startIdx = (currentTypePage - 1) * TYPES_PER_PAGE;
                const endIdx = Math.min(startIdx + TYPES_PER_PAGE, group.types.length);
                const pagedTypes = group.types.slice(startIdx, endIdx);
                const setGroupPage = (nextPage) => {
                  const clamped = Math.min(Math.max(1, nextPage), totalTypePages);
                  setTypePageByDomain((prev) => ({ ...prev, [group.code]: clamped }));
                };

                return (
                  <div className={`space-y-2 pl-2 sm:pl-3.5 border-l-[3px] ${theme.nestBorder}`}>
                    {group.skills.length === 0 && (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-sm text-slate-500">
                        Không có câu hỏi thuộc phần này trong dữ liệu hoặc bộ lọc hiện tại.
                      </p>
                    )}
                    {pagedTypes.map((type) => {
                      const isExpanded = isBodyTypeExpanded(type.anchorId);

                      return (
                        <section
                          key={type.anchorId}
                          ref={register(type.anchorId)}
                          className="rounded-2xl border-[3px] border-slate-300/90 bg-white shadow-[0_10px_24px_-6px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] overflow-hidden scroll-mt-36"
                        >
                          <div
                            className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
                              isExpanded
                                ? 'bg-slate-100/80 border-b border-slate-200/80'
                                : 'bg-slate-50/45 hover:bg-slate-50'
                            }`}
                          >
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setBodyTypeOverrides((prev) => ({
                                  ...prev,
                                  [type.anchorId]: !isExpanded,
                                }))
                              }
                              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-indigo-600 shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                              <h5 className="text-[13px] font-bold text-slate-800 leading-snug line-clamp-1">
                                {type.name}
                              </h5>
                            </button>

                            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                              {type.questions.map((question) => {
                                const qKey = `question-${question.reviewIndex}`;
                                const pillTone = question.isCorrect
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400'
                                  : question.studentChoice
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-400'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400';

                                return (
                                  <button
                                    key={qKey}
                                    type="button"
                                    onClick={() => handleJumpQuestion(qKey)}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${pillTone}`}
                                  >
                                    <span>Câu {question.question_number}</span>
                                    {question.isCorrect ? (
                                      <Check className="w-3 h-3" />
                                    ) : question.studentChoice ? (
                                      <X className="w-3 h-3" />
                                    ) : null}
                                  </button>
                                );
                              })}

                              <span className="ml-1 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-extrabold text-slate-600 tabular-nums">
                                {type.correctCount}/{type.questions.length}
                              </span>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-3 sm:p-4 space-y-3 bg-white">
                              {type.questions.map((question) => {
                                const qKey = `question-${question.reviewIndex}`;
                                return (
                                  <div key={qKey} ref={register(qKey)} className="scroll-mt-36">
                                    {childList[question.reviewIndex]}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </section>
                      );
                    })}

                    {totalTypePages > 1 && (
                      <nav
                        aria-label={`Phân trang dạng bài ${group.name}`}
                        className="pt-2.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <span className="text-xs text-slate-500 tabular-nums">
                          Hiển thị <strong className="font-semibold text-slate-800">{startIdx + 1}–{endIdx}</strong> / {group.types.length} dạng bài
                        </span>

                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={currentTypePage <= 1}
                            onClick={() => setGroupPage(currentTypePage - 1)}
                            aria-label="Trang trước"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          {getPaginationTokens(currentTypePage, totalTypePages).map((token) =>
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
                                aria-current={token === currentTypePage ? 'page' : undefined}
                                onClick={() => setGroupPage(token)}
                                className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                                  token === currentTypePage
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
                            disabled={currentTypePage >= totalTypePages}
                            onClick={() => setGroupPage(currentTypePage + 1)}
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
            </section>
          );
        })}
      </div>
    </div>
  );
}
