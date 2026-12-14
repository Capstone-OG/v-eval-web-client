import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import aiService from '../../../services/aiService.js';
import contentService from '../../../services/contentService.js';
import MathText from '../../../components/common/MathText.jsx';
import { makeQuestionDragProps } from '../../../utils/aiQuestionDrag.js';
import MathScratchpadButton from '../../../components/common/MathScratchpadButton.jsx';
import {
  isNonPedagogical,
  cleanPrefix,
  normalizeViText,
} from '../../../components/curriculum/textbookStateBridge.js';

const FK_CACHE_TTL_MS = 5 * 60 * 1000;
const FK_SOURCES_LS_KEY = 'veval_fk_sources_v1';
const FK_CHAPTERS_LS_PREFIX = 'veval_fk_chapters_v1_';
let FK_SOURCES_CACHE = null; // { list, ts }
let FK_CURRICULUM_CACHE = null; // { byPair, byName, ts }
const FK_CHAPTERS_CACHE = new Map(); // sourceId -> { chapters, ts }
const FK_QUESTIONS_CACHE = new Map(); // skillId -> { list, ts }

function readFkStorage(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeFkStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function scrollPageToTop(rootEl) {
  let current = rootEl?.parentElement || null;
  while (current && current !== document.body) {
    const { overflowY } = window.getComputedStyle(current);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      current.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    current = current.parentElement;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function buildChaptersFromChunks(chunks = []) {
  const chMap = new Map();
  chunks.forEach((chunk) => {
    const sType = String(chunk.sectionType || '').toUpperCase();
    if (sType === 'COVER' || sType === 'PREFACE' || sType === 'INDEX') return;
    const rawC = chunk.chapterName?.trim() || 'Chủ đề trọng tâm';
    const rawL = chunk.lessonName?.trim() || '';
    const rawP = chunk.patternName?.trim() || '';
    if (!rawL || isNonPedagogical(rawL)) return;

    if (!chMap.has(rawC)) chMap.set(rawC, new Map());
    const lesMap = chMap.get(rawC);
    if (!lesMap.has(rawL)) {
      lesMap.set(rawL, { title: rawL, patterns: [] });
    }
    const lesObj = lesMap.get(rawL);
    const text = (chunk.text || chunk.content || chunk.contentSnippet || '').trim();
    if (rawP && !isNonPedagogical(rawP)) {
      const existing = lesObj.patterns.find((p) => p.name === rawP);
      if (!existing) {
        lesObj.patterns.push({
          name: rawP,
          skillId: chunk.skillId || '',
          content: text,
        });
      } else if (text.length > existing.content.length) {
        existing.content = text;
      }
    }
  });

  const built = [];
  chMap.forEach((lesMap, cTitle) => {
    const lessons = [];
    lesMap.forEach((lObj) => {
      if (lObj.patterns.length > 0) lessons.push(lObj);
    });
    if (lessons.length > 0) built.push({ title: cTitle, lessons });
  });
  return built;
}

const SUBJECTS = [
  { code: 'MATH', label: 'Toán học' },
  { code: 'PHYS', label: 'Vật lí' },
  { code: 'CHEM', label: 'Hóa học' },
  { code: 'BIO', label: 'Sinh học' },
  { code: 'LIT', label: 'Ngữ văn' },
  { code: 'ENG', label: 'Tiếng Anh' },
  { code: 'HIST', label: 'Lịch sử' },
  { code: 'GEO', label: 'Địa lí' },
];

const BLOOM_META = {
  1: { label: 'Nhận biết', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  2: { label: 'Thông hiểu', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  3: { label: 'Vận dụng cơ bản', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  4: { label: 'Vận dụng cao', cls: 'bg-[#C2A68C]/18 text-[#7A5E45] border-[#C2A68C]/45' },
};

function normSub(code = '') {
  const c = String(code || '').trim().toUpperCase();
  if (c === 'GEOG' || c === 'DIA' || c === 'ĐỊA') return 'GEO';
  if (c === 'PHY' || c === 'PHYSICS') return 'PHYS';
  return c;
}

function CleanKnowledgeMarkdown({ content, skipTitle = '' }) {
  if (!content) return null;
  const normalized = String(content)
    .replace(/\r\n/g, '\n')
    .replace(/\s*>\s*⚠️\s*\*\*Lưu ý\*\*:\s*/gi, '\n> ')
    .replace(/([^\n#])\s*(#{2,4}\s+\d*\.)/g, '$1\n\n$2');
  const lines = normalized.split('\n');
  const blocks = [];
  const normSkipTitle = skipTitle ? normalizeViText(skipTitle) : '';
  let seenBodyBlock = false;

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line)) return;

    // Skip duplicate leading title & "Chuyên đề:" line already shown in the page header
    if (!seenBodyBlock) {
      if (line.startsWith('## ')) {
        const headingText = line.slice(3).trim();
        if (normSkipTitle && normalizeViText(headingText) === normSkipTitle) {
          return;
        }
      }
      if (/^(\*\*)?Chuyên đề(\*\*)?\s*:/i.test(line)) {
        return;
      }
    }

    seenBodyBlock = true;

    if (line.startsWith('## ')) {
      blocks.push(
        <h3
          key={idx}
          className="text-[15.5px] sm:text-base font-bold text-slate-900 pt-2.5 pb-1.5 border-b border-[#E8ECE8]"
        >
          <MathText text={line.slice(3).trim()} />
        </h3>
      );
    } else if (line.startsWith('### ')) {
      blocks.push(
        <h4
          key={idx}
          className="mt-5 first:mt-0 mb-2 pl-3 border-l-2 border-emerald-700 text-[15px] font-semibold text-slate-900 tracking-tight"
        >
          <MathText text={line.slice(4).trim()} />
        </h4>
      );
    } else if (line.startsWith('#### ')) {
      blocks.push(
        <h5 key={idx} className="mt-3.5 mb-1 text-[14px] font-semibold text-slate-800">
          <MathText text={line.slice(5).trim()} />
        </h5>
      );
    } else if (line.startsWith('> ')) {
      const qText = line.slice(2).replace(/^#{1,4}\s+/, '').trim();
      blocks.push(
        <div
          key={idx}
          className="my-3 rounded-lg border-l-2 border-[#C2A68C] bg-[#C2A68C]/[0.09] px-3.5 py-2.5 text-[14px] text-slate-700 leading-relaxed"
        >
          <MathText text={qText} />
        </div>
      );
    } else if (/^[-•+]\s+/.test(line)) {
      const itemText = line.replace(/^[-•+]\s+/, '').replace(/^#{1,4}\s+/, '');
      blocks.push(
        <div
          key={idx}
          className="flex items-start gap-2.5 pl-1 text-[14.5px] text-slate-700 leading-7"
        >
          <span className="w-1.5 h-1.5 rounded-full mt-[11px] shrink-0 bg-emerald-600" />
          <div className="min-w-0 flex-1 break-words">
            <MathText text={itemText} />
          </div>
        </div>
      );
    } else {
      blocks.push(
        <div key={idx} className="text-[14.5px] text-slate-700 leading-7 break-words">
          <MathText text={line} />
        </div>
      );
    }
  });

  return <div className="space-y-2.5 overflow-x-hidden break-words">{blocks}</div>;
}

function splitPatternContent(raw = '') {
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) return { theory: '', examples: '' };
  const m3 = text.match(/^#{2,4}\s*3\./m);
  if (!m3 || m3.index === undefined) return { theory: text, examples: '' };
  return {
    theory: text.slice(0, m3.index).trim(),
    examples: text.slice(m3.index).trim(),
  };
}

export default function StudentFoundationKnowledgeView({ onOpenAiTutorWithContext }) {
  const rootRef = useRef(null);

  const initialBootstrap = useMemo(() => {
    const cachedSources =
      (FK_SOURCES_CACHE &&
        Date.now() - FK_SOURCES_CACHE.ts < FK_CACHE_TTL_MS &&
        FK_SOURCES_CACHE.list) ||
      readFkStorage(FK_SOURCES_LS_KEY)?.list ||
      [];
    const firstMatch =
      cachedSources.find((s) => normSub(s.subjectCode) === 'MATH' && Number(s.grade) === 10) ||
      cachedSources[0] ||
      null;
    const initSub = firstMatch ? normSub(firstMatch.subjectCode) : 'MATH';
    const initGrade = firstMatch ? Number(firstMatch.grade || 10) : 10;
    const initSourceId = firstMatch?.sourceId || '';

    let initChapters = [];
    if (initSourceId) {
      const memCh = FK_CHAPTERS_CACHE.get(initSourceId);
      const lsCh = readFkStorage(`${FK_CHAPTERS_LS_PREFIX}${initSourceId}`);
      if (memCh?.chapters?.length) initChapters = memCh.chapters;
      else if (lsCh?.chapters?.length) initChapters = lsCh.chapters;
    }
    return { cachedSources, initSub, initGrade, initSourceId, initChapters };
  }, []);

  const [sources, setSources] = useState(initialBootstrap.cachedSources);
  const [selectedSubject, setSelectedSubject] = useState(initialBootstrap.initSub);
  const [selectedGrade, setSelectedGrade] = useState(initialBootstrap.initGrade);
  const [selectedSourceId, setSelectedSourceId] = useState(initialBootstrap.initSourceId);
  const [loadingBook, setLoadingBook] = useState(initialBootstrap.initChapters.length === 0);

  const [chapters, setChapters] = useState(initialBootstrap.initChapters);
  const [selectedChIdx, setSelectedChIdx] = useState(0);
  const [selectedLesIdx, setSelectedLesIdx] = useState(0);
  const [selectedPatIdx, setSelectedPatIdx] = useState(0);
  const [expandedCh, setExpandedCh] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  // Detail page reading tabs: 'theory' | 'examples' | 'questions'
  const [activeTab, setActiveTab] = useState('theory');

  // Skill map + real DB questions
  const [skillMap, setSkillMap] = useState(() => ({ byPair: new Map(), byName: new Map() }));
  const [questionsBySkill, setQuestionsBySkill] = useState({});
  const [bloomFilter, setBloomFilter] = useState(0);
  const [selfCheckAnswers, setSelfCheckAnswers] = useState({});
  const [expandedSolutions, setExpandedSolutions] = useState({});

  // Load ingested textbooks & curriculum skill map independently
  useEffect(() => {
    let mounted = true;

    const applySources = (list) => {
      setSources(list);
      setSelectedSourceId((prevSid) => {
        if (prevSid && list.some((s) => s.sourceId === prevSid)) return prevSid;
        const firstMatch =
          list.find((s) => normSub(s.subjectCode) === 'MATH' && Number(s.grade) === 10) || list[0];
        if (firstMatch) {
          setSelectedSubject(normSub(firstMatch.subjectCode));
          setSelectedGrade(Number(firstMatch.grade || 10));
          return firstMatch.sourceId;
        }
        setLoadingBook(false);
        return '';
      });
    };

    if (FK_SOURCES_CACHE && Date.now() - FK_SOURCES_CACHE.ts < FK_CACHE_TTL_MS) {
      applySources(FK_SOURCES_CACHE.list);
    } else {
      const persisted = readFkStorage(FK_SOURCES_LS_KEY);
      if (Array.isArray(persisted?.list) && persisted.list.length > 0) {
        applySources(persisted.list);
      }
      aiService
        .getIngestedTextbooks()
        .then((tbRes) => {
          if (!mounted) return;
          const list = tbRes?.sources || [];
          FK_SOURCES_CACHE = { list, ts: Date.now() };
          writeFkStorage(FK_SOURCES_LS_KEY, { list, ts: Date.now() });
          applySources(list);
        })
        .catch(() => {
          if (mounted) setLoadingBook(false);
        });
    }

    if (FK_CURRICULUM_CACHE && Date.now() - FK_CURRICULUM_CACHE.ts < FK_CACHE_TTL_MS) {
      setSkillMap({ byPair: FK_CURRICULUM_CACHE.byPair, byName: FK_CURRICULUM_CACHE.byName });
    } else {
      contentService
        .getCurriculum()
        .then((currRes) => {
          if (!mounted) return;
          const domains = Array.isArray(currRes)
            ? currRes
            : currRes?.domains || currRes?.data || [];
          const byPair = new Map();
          const byName = new Map();
          domains.forEach((dom) => {
            (dom.chapters || []).forEach((ch) => {
              (ch.lessons || []).forEach((les) => {
                const kp = normalizeViText(cleanPrefix(les.name || '', 'lesson') || les.name || '');
                (les.patterns || []).forEach((pat) => {
                  const sid = pat.patternId || pat.skillId || pat.id;
                  const rawName = pat.name || '';
                  if (!sid || !rawName) return;
                  const kn = normalizeViText(cleanPrefix(rawName, 'pattern') || rawName);
                  if (kn) {
                    if (kp) byPair.set(`${kp}__${kn}`, String(sid));
                    if (!byName.has(kn)) byName.set(kn, String(sid));
                  }
                });
              });
            });
          });
          FK_CURRICULUM_CACHE = { byPair, byName, ts: Date.now() };
          setSkillMap({ byPair, byName });
        })
        .catch(() => {});
    }

    return () => {
      mounted = false;
    };
  }, []);

  const matchingSources = useMemo(() => {
    return sources.filter(
      (s) => normSub(s.subjectCode) === selectedSubject && Number(s.grade) === selectedGrade
    );
  }, [sources, selectedSubject, selectedGrade]);

  const handleSelectSubjectOrGrade = (sub, grade) => {
    setSelectedSubject(sub);
    setSelectedGrade(grade);
    setSearchQuery('');
    const match = sources.find(
      (s) => normSub(s.subjectCode) === sub && Number(s.grade) === grade
    );
    setSelectedSourceId(match ? match.sourceId : '');
  };

  // Load chunks whenever selectedSourceId changes
  useEffect(() => {
    if (!selectedSourceId) {
      setChapters([]);
      setLoadingBook(false);
      return;
    }
    let cancelled = false;

    const resetSelection = (built) => {
      setChapters(built);
      setSelectedChIdx(0);
      setSelectedLesIdx(0);
      setSelectedPatIdx(0);
      setExpandedCh({});
      setActiveTab('theory');
      setLoadingBook(false);
    };

    const memCached = FK_CHAPTERS_CACHE.get(selectedSourceId);
    if (memCached && Date.now() - memCached.ts < FK_CACHE_TTL_MS) {
      resetSelection(memCached.chapters);
      return () => {
        cancelled = true;
      };
    }

    const lsCached = readFkStorage(`${FK_CHAPTERS_LS_PREFIX}${selectedSourceId}`);
    if (Array.isArray(lsCached?.chapters) && lsCached.chapters.length > 0) {
      resetSelection(lsCached.chapters);
    } else {
      setChapters([]);
      setLoadingBook(true);
    }

    aiService
      .getTextbookChunks(selectedSourceId)
      .then((res) => {
        if (cancelled) return;
        const built = buildChaptersFromChunks(res?.chunks || []);
        FK_CHAPTERS_CACHE.set(selectedSourceId, { chapters: built, ts: Date.now() });
        if (built.length > 0) {
          writeFkStorage(`${FK_CHAPTERS_LS_PREFIX}${selectedSourceId}`, {
            chapters: built,
            ts: Date.now(),
          });
          setChapters(built);
        }
      })
      .catch(() => {
        if (!cancelled && !lsCached?.chapters?.length) setChapters([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingBook(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSourceId]);

  const activeChapter = chapters[selectedChIdx] || null;
  const activeLesson = activeChapter?.lessons?.[selectedLesIdx] || null;
  const activePattern = activeLesson?.patterns?.[selectedPatIdx] || null;

  const activeSkillId = useMemo(() => {
    if (!activePattern) return '';
    if (activePattern.skillId) return String(activePattern.skillId);
    const kn = normalizeViText(
      cleanPrefix(activePattern.name, 'pattern') || activePattern.name || ''
    );
    const kp = normalizeViText(
      cleanPrefix(activeLesson?.title || '', 'lesson') || activeLesson?.title || ''
    );
    return skillMap.byPair.get(`${kp}__${kn}`) || skillMap.byName.get(kn) || '';
  }, [activePattern, activeLesson, skillMap]);

  // Auto-expand first chapter when chapters load so left tree is immediately useful
  useEffect(() => {
    if (chapters.length > 0) {
      setExpandedCh((prev) => (Object.keys(prev).length > 0 ? prev : { 0: true }));
    }
  }, [chapters]);

  // Fetch real questions for active pattern lazily when on 'questions' tab
  useEffect(() => {
    if (
      !activeSkillId ||
      activeTab !== 'questions' ||
      questionsBySkill[activeSkillId] !== undefined
    ) {
      return;
    }
    const cached = FK_QUESTIONS_CACHE.get(activeSkillId);
    if (cached && Date.now() - cached.ts < FK_CACHE_TTL_MS) {
      setQuestionsBySkill((prev) => ({ ...prev, [activeSkillId]: cached.list }));
      return;
    }
    let cancelled = false;
    contentService
      .getQuestionsBySkill(activeSkillId)
      .then((res) => {
        if (cancelled) return;
        const raw = Array.isArray(res) ? res : res?.questions || res?.data?.questions || [];
        const mapped = raw.map((q) => {
          const opts =
            Array.isArray(q.options) && q.options.length > 0
              ? q.options.map((o, i) => ({
                  key: o.key || ['A', 'B', 'C', 'D'][i],
                  content: o.content || '',
                }))
              : ['A', 'B', 'C', 'D']
                  .map((k) => ({ key: k, content: q[`option${k}`] || '' }))
                  .filter((x) => x.content);
          return {
            id: String(q.questionId || q.id),
            stem: q.contentLatex || q.content || '',
            options: opts,
            correct: String(q.correctOption || 'A').trim().toUpperCase().slice(0, 1),
            explanation: q.explanation || '',
            bloom: Math.max(1, Math.min(4, Number(q.difficultyLevel || 2))),
          };
        });
        FK_QUESTIONS_CACHE.set(activeSkillId, { list: mapped, ts: Date.now() });
        setQuestionsBySkill((prev) => ({ ...prev, [activeSkillId]: mapped }));
      })
      .catch(() => {
        if (!cancelled) setQuestionsBySkill((prev) => ({ ...prev, [activeSkillId]: [] }));
      });
    return () => {
      cancelled = true;
    };
  }, [activeSkillId, activeTab, questionsBySkill]);

  const patternQuestions = useMemo(
    () => (activeSkillId ? questionsBySkill[activeSkillId] || [] : []),
    [activeSkillId, questionsBySkill]
  );
  const displayedQuestions = useMemo(() => {
    if (!bloomFilter) return patternQuestions;
    return patternQuestions.filter((q) => q.bloom === bloomFilter);
  }, [patternQuestions, bloomFilter]);

  const { theory, examples } = useMemo(
    () => splitPatternContent(activePattern?.content || ''),
    [activePattern?.content]
  );

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return chapters.map((ch, cIdx) => ({
        ...ch,
        _origCIdx: cIdx,
        lessons: ch.lessons.map((les, lIdx) => ({
          ...les,
          _origLIdx: lIdx,
          patterns: les.patterns.map((pat, pIdx) => ({ ...pat, _origPIdx: pIdx })),
        })),
      }));
    }
    return chapters
      .map((ch, cIdx) => {
        const matchCh = ch.title.toLowerCase().includes(q);
        const lessons = ch.lessons
          .map((les, lIdx) => {
            const matchLes = matchCh || les.title.toLowerCase().includes(q);
            const patterns = les.patterns
              .map((pat, pIdx) => ({ ...pat, _origPIdx: pIdx }))
              .filter((pat) => matchLes || pat.name.toLowerCase().includes(q));
            return { ...les, _origLIdx: lIdx, patterns };
          })
          .filter((les) => les.patterns.length > 0);
        return { ...ch, _origCIdx: cIdx, lessons };
      })
      .filter((ch) => ch.lessons.length > 0);
  }, [chapters, searchQuery]);

  // Flat list of lessons for Prev / Next lesson navigation in detail page
  const flatLessons = useMemo(() => {
    const list = [];
    chapters.forEach((ch, cIdx) => {
      ch.lessons.forEach((les, lIdx) => {
        list.push({ cIdx, lIdx, chapterTitle: ch.title, lessonTitle: les.title });
      });
    });
    return list;
  }, [chapters]);

  const currentFlatIdx = useMemo(
    () => flatLessons.findIndex((item) => item.cIdx === selectedChIdx && item.lIdx === selectedLesIdx),
    [flatLessons, selectedChIdx, selectedLesIdx]
  );
  const prevLessonNav = currentFlatIdx > 0 ? flatLessons[currentFlatIdx - 1] : null;
  const nextLessonNav =
    currentFlatIdx >= 0 && currentFlatIdx < flatLessons.length - 1
      ? flatLessons[currentFlatIdx + 1]
      : null;

  const bookStats = useMemo(() => {
    let lessonCount = 0;
    let patternCount = 0;
    chapters.forEach((ch) => {
      lessonCount += ch.lessons.length;
      ch.lessons.forEach((les) => {
        patternCount += les.patterns.length;
      });
    });
    return { chapterCount: chapters.length, lessonCount, patternCount };
  }, [chapters]);

  const activeSubjectMeta =
    SUBJECTS.find((s) => s.code === selectedSubject) || SUBJECTS[0];
  const subjectLabel = activeSubjectMeta.label;

  const handleSelectPattern = (cIdx, lIdx, pIdx = 0) => {
    setSelectedChIdx(cIdx);
    setSelectedLesIdx(lIdx);
    setSelectedPatIdx(pIdx);
    setExpandedCh((prev) => ({ ...prev, [cIdx]: true }));
    setActiveTab('theory');
    setBloomFilter(0);
    scrollPageToTop(rootRef.current);
  };

  // =========================================================================
  // UNIFIED 2-PANE LIVE KNOWLEDGE READER (ZERO PAGE FLIPPING — DOCS-GRADE UX)
  // =========================================================================
  const answeredCount = patternQuestions.filter((q) => Boolean(selfCheckAnswers[q.id])).length;
  const correctCount = patternQuestions.filter(
    (q) => selfCheckAnswers[q.id] && selfCheckAnswers[q.id] === q.correct
  ).length;
  const cleanPatternTitle = activePattern
    ? cleanPrefix(activePattern.name, 'pattern') || activePattern.name
    : '';
  const isSearching = Boolean(searchQuery.trim());

  return (
    <div ref={rootRef} className="space-y-3 animate-fade w-full">
      {/* 1. ULTRA-SLIM SINGLE NAVIGATION BAR (Subjects + Grade + Search) */}
      <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Subjects */}
        <div className="flex items-center gap-1 overflow-x-auto min-w-0">
          {SUBJECTS.map((sub) => {
            const active = selectedSubject === sub.code;
            return (
              <button
                key={sub.code}
                type="button"
                onClick={() => handleSelectSubjectOrGrade(sub.code, selectedGrade)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-700 text-white font-semibold'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 font-medium'
                }`}
              >
                {sub.label}
              </button>
            );
          })}
        </div>

        {/* Grade + Source + Search */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
            {[10, 11, 12].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => handleSelectSubjectOrGrade(selectedSubject, g)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-500 hover:text-emerald-800'
                }`}
              >
                Lớp {g}
              </button>
            ))}
          </div>

          {matchingSources.length > 1 && (
            <select
              value={selectedSourceId}
              onChange={(e) => setSelectedSourceId(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none cursor-pointer max-w-[160px]"
            >
              {matchingSources.map((s) => (
                <option key={s.sourceId} value={s.sourceId}>
                  {s.fileName}
                </option>
              ))}
            </select>
          )}

          <div className="relative w-48 sm:w-56">
            <Search className="w-3.5 h-3.5 text-emerald-700 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Lọc chương, bài học..."
              className="w-full h-8 pl-8 pr-7 rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-emerald-600 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title="Xóa từ khóa"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. UNIFIED 2-PANE LIVE DOCS WORKSPACE */}
      {loadingBook ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-slate-200 bg-white p-3 space-y-2 animate-pulse">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-8 rounded-lg bg-slate-100" />
            ))}
          </div>
          <div className="lg:col-span-8 xl:col-span-9 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 animate-pulse">
            <div className="h-4 w-48 rounded bg-slate-100" />
            <div className="h-7 w-2/3 rounded bg-slate-100" />
            <div className="space-y-2.5 pt-4">
              <div className="h-4 w-full rounded bg-slate-50" />
              <div className="h-4 w-5/6 rounded bg-slate-50" />
              <div className="h-4 w-4/6 rounded bg-slate-50" />
            </div>
          </div>
        </div>
      ) : chapters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center space-y-1.5">
          <div className="text-sm font-semibold text-slate-700">
            Chưa có dữ liệu sách {subjectLabel} Lớp {selectedGrade}
          </div>
          <p className="text-xs text-slate-400">
            Hãy chọn môn học hoặc khối lớp khác ở thanh phía trên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* LEFT PANE: Persistent Interactive Curriculum Tree */}
          <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border border-slate-200/90 bg-white overflow-hidden lg:sticky lg:top-3">
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                {subjectLabel} {selectedGrade}
              </span>
              <span className="text-[11px] font-medium text-[#A38160] tabular-nums">
                {bookStats.chapterCount} chương · {bookStats.lessonCount} bài
              </span>
            </div>

            <nav className="p-2 max-h-[74vh] overflow-y-auto space-y-0.5">
              {filteredChapters.length === 0 ? (
                <div className="py-8 px-3 text-center space-y-2">
                  <div className="text-xs text-slate-500">
                    Không tìm thấy &ldquo;{searchQuery}&rdquo;
                  </div>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                filteredChapters.map((ch) => {
                  const cIdx = ch._origCIdx;
                  const isExpanded = isSearching ? true : Boolean(expandedCh[cIdx]);
                  const hasActiveLesson = cIdx === selectedChIdx;
                  const chNum = String(cIdx + 1).padStart(2, '0');

                  return (
                    <div key={cIdx} className="space-y-0.5">
                      {/* Chapter Tree Node */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCh((prev) => ({ ...prev, [cIdx]: !isExpanded }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg flex items-start gap-2 text-left transition-colors cursor-pointer ${
                          hasActiveLesson
                            ? 'bg-emerald-50/80 text-emerald-950'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <span className="text-[11px] font-bold text-[#B08C68] tabular-nums mt-0.5 shrink-0">
                          {chNum}
                        </span>
                        <span className="text-[12.5px] font-semibold leading-snug line-clamp-2 flex-1 min-w-0">
                          {cleanPrefix(ch.title, 'chapter') || ch.title}
                        </span>
                      </button>

                      {/* Lessons under Chapter */}
                      {isExpanded && (
                        <div className="ml-4 pl-2.5 border-l border-slate-200/80 space-y-0.5 py-0.5">
                          {ch.lessons.map((les) => {
                            const lIdx = les._origLIdx;
                            const isActiveLes = cIdx === selectedChIdx && lIdx === selectedLesIdx;
                            const cleanLesTitle = cleanPrefix(les.title, 'lesson') || les.title;

                            return (
                              <button
                                key={`${cIdx}_${lIdx}`}
                                type="button"
                                onClick={() => handleSelectPattern(cIdx, lIdx, 0)}
                                className={`w-full px-2.5 py-1.5 rounded-lg text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                                  isActiveLes
                                    ? 'bg-emerald-700 text-white font-semibold'
                                    : 'text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-900 font-medium'
                                }`}
                              >
                                <span className="text-xs leading-snug line-clamp-2 min-w-0">
                                  <span className={`mr-1.5 tabular-nums ${isActiveLes ? 'text-emerald-200' : 'text-slate-400'}`}>
                                    {lIdx + 1}.
                                  </span>
                                  {cleanLesTitle}
                                </span>
                                <span className={`text-[10.5px] tabular-nums shrink-0 mt-0.5 ${isActiveLes ? 'text-emerald-200' : 'text-slate-400'}`}>
                                  {les.patterns.length}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </nav>
          </aside>

          {/* RIGHT PANE: Instant Live Editorial Reading Canvas */}
          <main className="lg:col-span-8 xl:col-span-9 rounded-2xl border border-slate-200/90 bg-white overflow-hidden min-h-[74vh] flex flex-col">
            {activeLesson && activePattern ? (
              <>
                {/* Clean Editorial Header */}
                <div className="px-6 sm:px-8 pt-5 pb-4 space-y-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 min-w-0">
                      <span className="font-semibold text-emerald-700">
                        Chương {String(selectedChIdx + 1).padStart(2, '0')}
                      </span>
                      <span>/</span>
                      <span className="truncate text-slate-600 font-medium">
                        {cleanPrefix(activeLesson.title, 'lesson') || activeLesson.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <MathScratchpadButton
                        text={`${activePattern.name || ''} ${activeLesson.title || ''} ${activeChapter?.title || ''}`}
                        subjectHint={subjectLabel}
                        className="py-1 text-xs"
                      />
                      {onOpenAiTutorWithContext && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAiTutorWithContext({
                              topic: activePattern.name,
                              subject: `${subjectLabel} Lớp ${selectedGrade}`,
                              questionContent: `Giải thích chi tiết kiến thức nền & ví dụ cho dạng bài: ${activePattern.name}`,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-700 hover:text-white text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Bot className="w-3.5 h-3.5" />
                          <span>Hỏi Gia sư AI</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <h1 className="text-xl sm:text-[23px] font-extrabold text-slate-900 tracking-tight leading-snug">
                    {cleanPatternTitle}
                  </h1>

                  {/* Instant Pattern Switcher within Active Lesson */}
                  {activeLesson.patterns.length > 1 && (
                    <div className="pt-0.5 flex flex-wrap items-center gap-1.5">
                      {activeLesson.patterns.map((pat, pIdx) => {
                        const isCurrent = pIdx === selectedPatIdx;
                        return (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => {
                              setSelectedPatIdx(pIdx);
                              setActiveTab('theory');
                              setBloomFilter(0);
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-500 hover:text-emerald-800'
                            }`}
                          >
                            <span className="text-[11px] tabular-nums opacity-75">{pIdx + 1}.</span>
                            <span className="line-clamp-1">
                              {cleanPrefix(pat.name, 'pattern') || pat.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Clean 3-Tab Underline Bar */}
                <div className="px-6 sm:px-8 border-b border-slate-200/80 flex items-center gap-6 overflow-x-auto bg-slate-50/40">
                  {[
                    { id: 'theory', label: 'Lý thuyết & Công thức' },
                    { id: 'examples', label: 'Ví dụ mẫu & Lời giải' },
                    { id: 'questions', label: 'Tự luyện nhanh', count: patternQuestions.length },
                  ].map(({ id, label, count }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveTab(id)}
                        className={`relative py-2.5 text-[13px] transition-colors flex items-center gap-1.5 shrink-0 border-b-2 -mb-px cursor-pointer ${
                          active
                            ? 'border-emerald-700 text-emerald-800 font-semibold'
                            : 'border-transparent text-slate-500 hover:text-slate-800 font-medium'
                        }`}
                      >
                        <span>{label}</span>
                        {typeof count === 'number' && count > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10.5px] font-semibold tabular-nums ${
                              active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200/70 text-slate-600'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Optimal-Measure Reading Body */}
                <div className="px-6 sm:px-8 py-6 flex-1">
                  <div className="max-w-3xl">
                    {activeTab === 'theory' &&
                      (theory ? (
                        <CleanKnowledgeMarkdown content={theory} skipTitle={cleanPatternTitle} />
                      ) : (
                        <div className="py-12 text-center text-sm text-slate-400">
                          Chưa có nội dung lý thuyết cho dạng bài này.
                        </div>
                      ))}

                    {activeTab === 'examples' &&
                      (examples ? (
                        <CleanKnowledgeMarkdown content={examples} skipTitle={cleanPatternTitle} />
                      ) : (
                        <div className="py-12 text-center space-y-1.5 text-slate-500">
                          <div className="text-sm font-semibold text-slate-700">
                            Ví dụ minh họa nằm ngay trong mục Lý thuyết
                          </div>
                          <p className="text-xs max-w-md mx-auto text-slate-400">
                            Chuyển sang tab <strong>Tự luyện nhanh</strong> để làm câu hỏi trắc nghiệm có lời giải.
                          </p>
                        </div>
                      ))}

                    {activeTab === 'questions' && (
                      <div className="space-y-4">
                        {patternQuestions.length > 0 && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-1.5 flex-wrap text-xs">
                              <button
                                type="button"
                                onClick={() => setBloomFilter(0)}
                                className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                                  bloomFilter === 0
                                    ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-500'
                                }`}
                              >
                                Tất cả ({patternQuestions.length})
                              </button>
                              {[1, 2, 3, 4].map((lvl) => {
                                const cnt = patternQuestions.filter((q) => q.bloom === lvl).length;
                                if (!cnt) return null;
                                return (
                                  <button
                                    key={lvl}
                                    type="button"
                                    onClick={() => setBloomFilter(lvl)}
                                    className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                                      bloomFilter === lvl
                                        ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-500'
                                    }`}
                                  >
                                    {BLOOM_META[lvl].label} ({cnt})
                                  </button>
                                );
                              })}
                            </div>

                            {answeredCount > 0 && (
                              <div className="px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-800 tabular-nums">
                                Đã làm {answeredCount}/{patternQuestions.length} · Đúng {correctCount}
                              </div>
                            )}
                          </div>
                        )}

                        {displayedQuestions.length === 0 ? (
                          <div className="py-12 text-center text-sm text-slate-400">
                            Chưa có câu hỏi tự luyện riêng cho dạng bài này.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {displayedQuestions.map((q, qIdx) => {
                              const picked = selfCheckAnswers[q.id];
                              const showSol = Boolean(expandedSolutions[q.id] || picked);
                              return (
                                <div
                                  key={q.id}
                                  {...makeQuestionDragProps({
                                    questionId: q.id,
                                    skill: activePattern?.name || subjectLabel,
                                    question: q.stem || '',
                                    options: (q.options || []).map((o) => `${o.key}. ${o.content}`),
                                    selectedWrong: picked && picked !== q.correct ? picked : undefined,
                                    correctOption: picked ? q.correct : undefined,
                                  })}
                                  className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white space-y-3 cursor-grab active:cursor-grabbing"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-[#A88462] tabular-nums">
                                      Câu {qIdx + 1}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                                        (BLOOM_META[q.bloom] || BLOOM_META[2]).cls
                                      }`}
                                    >
                                      {(BLOOM_META[q.bloom] || BLOOM_META[2]).label}
                                    </span>
                                  </div>

                                  <div className="text-[14.5px] font-medium text-slate-900 leading-relaxed">
                                    <MathText text={q.stem} />
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {q.options.map((opt) => {
                                      const isPicked = picked === opt.key;
                                      const isRight = opt.key === q.correct;
                                      let cls =
                                        'bg-white border-slate-200 hover:border-emerald-500 text-slate-700';
                                      if (picked) {
                                        if (isRight) {
                                          cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                                        } else if (isPicked) {
                                          cls = 'bg-rose-50/70 border-rose-300 text-rose-900';
                                        } else {
                                          cls = 'bg-white border-slate-100 text-slate-400';
                                        }
                                      }
                                      return (
                                        <button
                                          key={opt.key}
                                          type="button"
                                          onClick={() =>
                                            setSelfCheckAnswers((prev) => ({ ...prev, [q.id]: opt.key }))
                                          }
                                          className={`px-3 py-2.5 rounded-lg border text-left text-[13.5px] flex items-start gap-2 cursor-pointer transition-colors ${cls}`}
                                        >
                                          <span className="font-semibold shrink-0">{opt.key}.</span>
                                          <div className="flex-1 min-w-0 break-words">
                                            <MathText text={opt.content} />
                                          </div>
                                          {picked && isRight && (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                          )}
                                          {picked && isPicked && !isRight && (
                                            <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {q.explanation && (
                                    <div className="pt-2 border-t border-slate-100">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedSolutions((prev) => ({ ...prev, [q.id]: !showSol }))
                                        }
                                        className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                                      >
                                        {showSol ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}
                                      </button>
                                      {showSol && (
                                        <div className="mt-2 p-3.5 rounded-lg bg-[#C2A68C]/[0.09] border-l-2 border-[#C2A68C] text-[13.5px] text-slate-700 leading-relaxed">
                                          <MathText text={q.explanation} />
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Seamless Prev / Next Lesson Footer */}
                <div className="px-6 sm:px-8 py-3.5 border-t border-slate-100 bg-slate-50/40 flex items-center justify-between gap-3">
                  {prevLessonNav ? (
                    <button
                      type="button"
                      onClick={() => handleSelectPattern(prevLessonNav.cIdx, prevLessonNav.lIdx, 0)}
                      className="flex items-center gap-2 text-left group cursor-pointer max-w-[46%]"
                    >
                      <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Bài trước
                        </div>
                        <div className="text-xs font-semibold text-slate-700 group-hover:text-emerald-800 truncate transition-colors">
                          {cleanPrefix(prevLessonNav.lessonTitle, 'lesson') || prevLessonNav.lessonTitle}
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextLessonNav ? (
                    <button
                      type="button"
                      onClick={() => handleSelectPattern(nextLessonNav.cIdx, nextLessonNav.lIdx, 0)}
                      className="flex items-center gap-2 text-right group cursor-pointer max-w-[46%]"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Bài tiếp theo
                        </div>
                        <div className="text-xs font-semibold text-slate-700 group-hover:text-emerald-800 truncate transition-colors">
                          {cleanPrefix(nextLessonNav.lessonTitle, 'lesson') || nextLessonNav.lessonTitle}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-12 text-sm text-slate-400">
                Chọn một bài học ở mục lục bên trái để bắt đầu đọc.
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
