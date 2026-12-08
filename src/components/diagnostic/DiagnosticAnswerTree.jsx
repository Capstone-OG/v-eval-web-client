import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Globe,
  Layers,
  ListTree,
  X,
} from 'lucide-react';
import { groupDiagnosticSkills } from '../../utils/diagnosticDomains.js';

const DOMAIN_THEMES = {
  DOM_LANG: {
    icon: BookOpen,
    shortName: 'Ngôn ngữ',
    header:
      'border-blue-200/90 bg-gradient-to-r from-blue-50 to-indigo-50/60 border-l-4 border-l-blue-600 text-blue-950',
    badge: 'bg-blue-600 text-white',
    dot: 'bg-blue-500',
    pillActive: 'bg-blue-600 text-white border-blue-600 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700',
  },
  DOM_MATH: {
    icon: Calculator,
    shortName: 'Toán & Logic',
    header:
      'border-violet-200/90 bg-gradient-to-r from-violet-50 to-purple-50/60 border-l-4 border-l-violet-600 text-violet-950',
    badge: 'bg-violet-600 text-white',
    dot: 'bg-violet-500',
    pillActive: 'bg-violet-600 text-white border-violet-600 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-violet-300 hover:text-violet-700',
  },
  DOM_NAT_SCI: {
    icon: Atom,
    shortName: 'KHTN',
    header:
      'border-emerald-200/90 bg-gradient-to-r from-emerald-50 to-teal-50/60 border-l-4 border-l-emerald-600 text-emerald-950',
    badge: 'bg-emerald-600 text-white',
    dot: 'bg-emerald-500',
    pillActive: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
  },
  DOM_SOC_SCI: {
    icon: Globe,
    shortName: 'KHXH',
    header:
      'border-amber-200/90 bg-gradient-to-r from-amber-50 to-orange-50/60 border-l-4 border-l-amber-500 text-amber-950',
    badge: 'bg-amber-500 text-white',
    dot: 'bg-amber-500',
    pillActive: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-amber-300 hover:text-amber-700',
  },
  UNKNOWN: {
    icon: Layers,
    shortName: 'Khác',
    header:
      'border-slate-200 bg-slate-50 border-l-4 border-l-slate-500 text-slate-900',
    badge: 'bg-slate-600 text-white',
    dot: 'bg-slate-400',
    pillActive: 'bg-slate-700 text-white border-slate-700 shadow-xs',
    pillIdle: 'bg-white/80 text-slate-700 border-slate-200 hover:border-slate-400',
  },
};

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
  const targets = useRef(new Map());
  const pendingScrollKeyRef = useRef(null);
  const childList = React.Children.toArray(children);

  const groups = useMemo(() => {
    const indexed = (Array.isArray(questions) ? questions : []).map((question, index) => ({
      ...question,
      reviewIndex: index,
    }));

    return groupDiagnosticSkills(indexed)
      .filter((group) => group.skills.length > 0)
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

  const firstDomainCode = groups[0]?.code || null;
  const firstTypeAnchorId = groups[0]?.types[0]?.anchorId || null;
  const isSmallSet = questions.length <= 6;

  const [activeKey, setActiveKey] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerDomainCode, setDrawerDomainCode] = useState(null);
  const [bodyTypeOverrides, setBodyTypeOverrides] = useState({});

  const questionParentMap = useMemo(() => {
    const map = new Map();
    for (const group of groups) {
      for (const type of group.types) {
        for (const q of type.questions) {
          map.set(`question-${q.reviewIndex}`, {
            groupCode: group.code,
            typeAnchorId: type.anchorId,
          });
        }
      }
    }
    return map;
  }, [groups]);

  const activeParent = activeKey ? questionParentMap.get(activeKey) : null;

  const activeDomainCode = useMemo(() => {
    if (activeParent?.groupCode) return activeParent.groupCode;
    if (typeof activeKey === 'string') {
      const matched = groups.find(
        (g) => activeKey === g.code || activeKey.startsWith(`${g.code}-type-`)
      );
      if (matched) return matched.code;
    }
    return firstDomainCode;
  }, [activeKey, activeParent, groups, firstDomainCode]);

  const isBodyTypeExpanded = (anchorId) => {
    if (anchorId in bodyTypeOverrides) return bodyTypeOverrides[anchorId];
    return isSmallSet || anchorId === firstTypeAnchorId;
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
      const anchorTop = scrollContainer
        ? scrollContainer.getBoundingClientRect().top + 150
        : 150;

      let currentCandidate = null;
      let nearestFallback = null;
      let nearestDist = Infinity;

      for (const [key, node] of targets.current) {
        const rect = node.getBoundingClientRect();
        if (rect.height === 0) continue;
        const dist = rect.top - anchorTop;
        if (dist <= 28 && (!currentCandidate || dist > currentCandidate.dist)) {
          currentCandidate = { key, dist };
        }
        const absDist = Math.abs(dist);
        if (absDist < nearestDist) {
          nearestDist = absDist;
          nearestFallback = key;
        }
      }

      const nextActive = currentCandidate?.key || nearestFallback;
      if (nextActive) {
        setActiveKey((prev) => (prev === nextActive ? prev : nextActive));
      }
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    scrollContainer?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      scrollContainer?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
    };
  }, [groups]);

  const scheduleScroll = (key) => {
    pendingScrollKeyRef.current = key;
    window.requestAnimationFrame(() => {
      if (performScroll(key)) {
        pendingScrollKeyRef.current = null;
      }
    });
  };

  const handleJumpDomain = (groupCode) => {
    setDrawerDomainCode(groupCode);
    scheduleScroll(groupCode);
  };

  const handleJumpType = (typeAnchorId) => {
    setBodyTypeOverrides((prev) => ({ ...prev, [typeAnchorId]: true }));
    setIsDrawerOpen(false);
    scheduleScroll(typeAnchorId);
  };

  const handleJumpQuestion = (qKey) => {
    const parent = questionParentMap.get(qKey);
    if (parent) {
      setBodyTypeOverrides((prev) => ({ ...prev, [parent.typeAnchorId]: true }));
    }
    setIsDrawerOpen(false);
    scheduleScroll(qKey);
  };

  const expandedBodyCount = groups.reduce(
    (sum, g) => sum + g.types.filter((t) => isBodyTypeExpanded(t.anchorId)).length,
    0
  );
  const totalTypesCount = groups.reduce((sum, g) => sum + g.types.length, 0);
  const allBodyExpanded = totalTypesCount > 0 && expandedBodyCount >= totalTypesCount;

  const toggleAllBody = () => {
    const next = {};
    for (const g of groups) {
      for (const t of g.types) next[t.anchorId] = !allBodyExpanded;
    }
    setBodyTypeOverrides(next);
  };

  if (!questions.length) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        Không có câu hỏi phù hợp với bộ lọc.
      </p>
    );
  }

  const activeDrawerGroup =
    groups.find((g) => g.code === (drawerDomainCode || activeDomainCode)) || groups[0];

  return (
    <div ref={rootRef} className="space-y-4">
      {/* Top Sticky Outline Bar */}
      <nav
        aria-label="Mục lục bài làm"
        className="sticky top-[68px] z-10 rounded-2xl border border-slate-200/90 bg-white/85 backdrop-blur-md px-3.5 py-2.5 shadow-sm space-y-2.5"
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
              const isActive = group.code === activeDomainCode;
              const label =
                group.code === 'UNKNOWN' ? group.name : `Phần ${gIdx + 1}: ${theme.shortName}`;

              return (
                <button
                  key={group.code}
                  type="button"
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

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-expanded={isDrawerOpen}
              onClick={() => {
                setDrawerDomainCode(activeDomainCode);
                setIsDrawerOpen((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isDrawerOpen
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              <span>Dạng bài ({totalTypesCount})</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  isDrawerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={toggleAllBody}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer"
            >
              {allBodyExpanded ? (
                <>
                  <ChevronsDownUp className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Thu gọn câu</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Mở hết ({questions.length} câu)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Top Skill Pattern Picker */}
        {isDrawerOpen && activeDrawerGroup && (
          <div className="pt-2.5 border-t border-slate-200/80 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {groups.map((g, idx) => {
                  const selected = g.code === activeDrawerGroup.code;
                  return (
                    <button
                      key={g.code}
                      type="button"
                      onClick={() => setDrawerDomainCode(g.code)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {g.code === 'UNKNOWN' ? g.name : `Phần ${idx + 1}`} ({g.types.length} dạng)
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Đóng mục lục
              </button>
            </div>

            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 max-h-56 overflow-y-auto pr-1">
              {activeDrawerGroup.types.map((type) => {
                const isTypeActive =
                  activeKey === type.anchorId || activeParent?.typeAnchorId === type.anchorId;
                return (
                  <div
                    key={type.anchorId}
                    className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1.5 transition-colors ${
                      isTypeActive
                        ? 'border-indigo-300 bg-indigo-50/70'
                        : 'border-slate-200/85 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleJumpType(type.anchorId)}
                      className="flex items-start justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-start gap-1.5 min-w-0">
                        <FileText className="w-3.5 h-3.5 mt-0.5 text-indigo-500 shrink-0" />
                        <span
                          title={type.name}
                          className="text-xs font-bold text-slate-800 leading-snug line-clamp-2"
                        >
                          {type.name}
                        </span>
                      </span>
                      <span className="text-[10px] font-extrabold text-slate-500 shrink-0 tabular-nums">
                        {type.correctCount}/{type.questions.length}
                      </span>
                    </button>

                    <div className="flex flex-wrap gap-1">
                      {type.questions.map((question) => {
                        const qKey = `question-${question.reviewIndex}`;
                        const pillTone = question.isCorrect
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400'
                          : question.studentChoice
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-400'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-400';

                        return (
                          <button
                            key={qKey}
                            type="button"
                            onClick={() => handleJumpQuestion(qKey)}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-bold tabular-nums cursor-pointer ${pillTone}`}
                          >
                            Câu {question.question_number}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Full-Width Natural Flow Questions */}
      <div className="space-y-5">
        {groups.map((group, gIdx) => {
          const theme = DOMAIN_THEMES[group.code] || DOMAIN_THEMES.UNKNOWN;
          const Icon = theme.icon;

          return (
            <section
              key={group.code}
              ref={register(group.code)}
              className="space-y-2.5 scroll-mt-36"
            >
              {/* Domain Header */}
              <div
                className={`rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs ${theme.header}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${theme.badge}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <h4 className="text-sm font-black truncate">
                    {group.code === 'UNKNOWN' ? group.name : `Phần ${gIdx + 1} · ${group.name}`}
                  </h4>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200/80 text-xs font-extrabold text-slate-700 tabular-nums shrink-0">
                  Đúng {group.correctCount}/{group.skills.length} câu · {group.types.length} dạng bài
                </span>
              </div>

              {/* Compact Collapsible Pattern Bars */}
              <div className="space-y-2">
                {group.types.map((type) => {
                  const isExpanded = isBodyTypeExpanded(type.anchorId);

                  return (
                    <section
                      key={type.anchorId}
                      ref={register(type.anchorId)}
                      className="rounded-xl border border-slate-200/90 bg-white overflow-hidden scroll-mt-36"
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
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
