import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Dna,
  FlaskConical,
  Globe,
  HelpCircle,
  Landmark,
  Languages,
  Lightbulb,
  PenTool,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import aiService from '../../services/aiService';
import contentService from '../../services/contentService';
import MathText from '../common/MathText';
import { makeQuestionDragProps } from '../../utils/aiQuestionDrag';
import MathScratchpadButton from '../common/MathScratchpadButton';
import {
  isNonPedagogical,
  cleanPrefix,
  normalizeViText,
} from './textbookStateBridge';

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
  {
    code: 'MATH',
    label: 'Toán học',
    icon: Calculator,
    heroBg: 'from-blue-600 via-indigo-600 to-blue-700',
    softBg: 'bg-blue-50/70',
    accentText: 'text-blue-700',
    badgeBg: 'bg-blue-600 text-white',
    pillActive: 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20',
    pillHover: 'hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-800',
    chapterHeader: 'bg-white border-l-blue-600',
    chapterBadge: 'bg-blue-600 text-white',
    cardHover: 'hover:border-blue-400/90 hover:shadow-[0_14px_30px_-10px_rgba(37,99,235,0.18)]',
    numBadge: 'bg-blue-50 text-blue-700 border-blue-200/80 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600',
    ctaBtn: 'bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
    chipBg: 'bg-blue-50 text-blue-700 border-blue-200/80 hover:bg-blue-600 hover:text-white hover:border-blue-600',
    tabActive: 'bg-blue-600 text-white shadow-sm shadow-blue-600/25',
    detailChipActive: 'bg-blue-50 text-blue-700 border-blue-400 font-bold shadow-[0_6px_16px_-4px_rgba(37,99,235,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-blue-600 text-blue-700 font-bold',
    detailTabBadge: 'bg-blue-100 text-blue-700',
    headingAccent: 'border-blue-600 bg-blue-50/65 text-blue-950',
    bulletDot: 'bg-blue-500',
  },
  {
    code: 'PHYS',
    label: 'Vật lí',
    icon: Atom,
    heroBg: 'from-violet-600 via-purple-600 to-indigo-700',
    softBg: 'bg-violet-50/70',
    accentText: 'text-violet-700',
    badgeBg: 'bg-violet-600 text-white',
    pillActive: 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-600/20',
    pillHover: 'hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-800',
    chapterHeader: 'bg-white border-l-violet-600',
    chapterBadge: 'bg-violet-600 text-white',
    cardHover: 'hover:border-violet-400/90 hover:shadow-[0_14px_30px_-10px_rgba(124,58,237,0.18)]',
    numBadge: 'bg-violet-50 text-violet-700 border-violet-200/80 group-hover:bg-violet-600 group-hover:text-white group-hover:border-violet-600',
    ctaBtn: 'bg-violet-50 text-violet-700 group-hover:bg-violet-600 group-hover:text-white',
    chipBg: 'bg-violet-50 text-violet-700 border-violet-200/80 hover:bg-violet-600 hover:text-white hover:border-violet-600',
    tabActive: 'bg-violet-600 text-white shadow-sm shadow-violet-600/25',
    detailChipActive: 'bg-violet-50 text-violet-700 border-violet-400 font-bold shadow-[0_6px_16px_-4px_rgba(124,58,237,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-violet-600 text-violet-700 font-bold',
    detailTabBadge: 'bg-violet-100 text-violet-700',
    headingAccent: 'border-violet-600 bg-violet-50/65 text-violet-950',
    bulletDot: 'bg-violet-500',
  },
  {
    code: 'CHEM',
    label: 'Hóa học',
    icon: FlaskConical,
    heroBg: 'from-emerald-600 via-teal-600 to-emerald-700',
    softBg: 'bg-emerald-50/70',
    accentText: 'text-emerald-700',
    badgeBg: 'bg-emerald-600 text-white',
    pillActive: 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/20',
    pillHover: 'hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-800',
    chapterHeader: 'bg-white border-l-emerald-600',
    chapterBadge: 'bg-emerald-600 text-white',
    cardHover: 'hover:border-emerald-400/90 hover:shadow-[0_14px_30px_-10px_rgba(5,150,105,0.18)]',
    numBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600',
    ctaBtn: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
    chipBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-600 hover:text-white hover:border-emerald-600',
    tabActive: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25',
    detailChipActive: 'bg-emerald-50 text-emerald-700 border-emerald-400 font-bold shadow-[0_6px_16px_-4px_rgba(5,150,105,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-emerald-600 text-emerald-700 font-bold',
    detailTabBadge: 'bg-emerald-100 text-emerald-700',
    headingAccent: 'border-emerald-600 bg-emerald-50/65 text-emerald-950',
    bulletDot: 'bg-emerald-500',
  },
  {
    code: 'BIO',
    label: 'Sinh học',
    icon: Dna,
    heroBg: 'from-teal-600 via-emerald-600 to-cyan-700',
    softBg: 'bg-teal-50/70',
    accentText: 'text-teal-700',
    badgeBg: 'bg-teal-600 text-white',
    pillActive: 'bg-teal-600 text-white border-teal-600 shadow-sm shadow-teal-600/20',
    pillHover: 'hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800',
    chapterHeader: 'bg-white border-l-teal-600',
    chapterBadge: 'bg-teal-600 text-white',
    cardHover: 'hover:border-teal-400/90 hover:shadow-[0_14px_30px_-10px_rgba(13,148,136,0.18)]',
    numBadge: 'bg-teal-50 text-teal-700 border-teal-200/80 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600',
    ctaBtn: 'bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
    chipBg: 'bg-teal-50 text-teal-700 border-teal-200/80 hover:bg-teal-600 hover:text-white hover:border-teal-600',
    tabActive: 'bg-teal-600 text-white shadow-sm shadow-teal-600/25',
    detailChipActive: 'bg-teal-50 text-teal-700 border-teal-400 font-bold shadow-[0_6px_16px_-4px_rgba(13,148,136,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-teal-600 text-teal-700 font-bold',
    detailTabBadge: 'bg-teal-100 text-teal-700',
    headingAccent: 'border-teal-600 bg-teal-50/65 text-teal-950',
    bulletDot: 'bg-teal-500',
  },
  {
    code: 'LIT',
    label: 'Ngữ văn',
    icon: PenTool,
    heroBg: 'from-rose-600 via-pink-600 to-rose-700',
    softBg: 'bg-rose-50/70',
    accentText: 'text-rose-700',
    badgeBg: 'bg-rose-600 text-white',
    pillActive: 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/20',
    pillHover: 'hover:border-rose-300 hover:bg-rose-50/60 hover:text-rose-800',
    chapterHeader: 'bg-white border-l-rose-600',
    chapterBadge: 'bg-rose-600 text-white',
    cardHover: 'hover:border-rose-400/90 hover:shadow-[0_14px_30px_-10px_rgba(225,29,72,0.18)]',
    numBadge: 'bg-rose-50 text-rose-700 border-rose-200/80 group-hover:bg-rose-600 group-hover:text-white group-hover:border-rose-600',
    ctaBtn: 'bg-rose-50 text-rose-700 group-hover:bg-rose-600 group-hover:text-white',
    chipBg: 'bg-rose-50 text-rose-700 border-rose-200/80 hover:bg-rose-600 hover:text-white hover:border-rose-600',
    tabActive: 'bg-rose-600 text-white shadow-sm shadow-rose-600/25',
    detailChipActive: 'bg-rose-50 text-rose-700 border-rose-400 font-bold shadow-[0_6px_16px_-4px_rgba(225,29,72,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-rose-600 text-rose-700 font-bold',
    detailTabBadge: 'bg-rose-100 text-rose-700',
    headingAccent: 'border-rose-600 bg-rose-50/65 text-rose-950',
    bulletDot: 'bg-rose-500',
  },
  {
    code: 'ENG',
    label: 'Tiếng Anh',
    icon: Languages,
    heroBg: 'from-sky-600 via-blue-600 to-cyan-700',
    softBg: 'bg-sky-50/70',
    accentText: 'text-sky-700',
    badgeBg: 'bg-sky-600 text-white',
    pillActive: 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-600/20',
    pillHover: 'hover:border-sky-300 hover:bg-sky-50/60 hover:text-sky-800',
    chapterHeader: 'bg-white border-l-sky-600',
    chapterBadge: 'bg-sky-600 text-white',
    cardHover: 'hover:border-sky-400/90 hover:shadow-[0_14px_30px_-10px_rgba(2,132,199,0.18)]',
    numBadge: 'bg-sky-50 text-sky-700 border-sky-200/80 group-hover:bg-sky-600 group-hover:text-white group-hover:border-sky-600',
    ctaBtn: 'bg-sky-50 text-sky-700 group-hover:bg-sky-600 group-hover:text-white',
    chipBg: 'bg-sky-50 text-sky-700 border-sky-200/80 hover:bg-sky-600 hover:text-white hover:border-sky-600',
    tabActive: 'bg-sky-600 text-white shadow-sm shadow-sky-600/25',
    detailChipActive: 'bg-sky-50 text-sky-700 border-sky-400 font-bold shadow-[0_6px_16px_-4px_rgba(2,132,199,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-sky-600 text-sky-700 font-bold',
    detailTabBadge: 'bg-sky-100 text-sky-700',
    headingAccent: 'border-sky-600 bg-sky-50/65 text-sky-950',
    bulletDot: 'bg-sky-500',
  },
  {
    code: 'HIST',
    label: 'Lịch sử',
    icon: Landmark,
    heroBg: 'from-amber-600 via-orange-600 to-amber-700',
    softBg: 'bg-amber-50/70',
    accentText: 'text-amber-800',
    badgeBg: 'bg-amber-600 text-white',
    pillActive: 'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-600/20',
    pillHover: 'hover:border-amber-300 hover:bg-amber-50/60 hover:text-amber-800',
    chapterHeader: 'bg-white border-l-amber-600',
    chapterBadge: 'bg-amber-600 text-white',
    cardHover: 'hover:border-amber-400/90 hover:shadow-[0_14px_30px_-10px_rgba(217,119,6,0.18)]',
    numBadge: 'bg-amber-50 text-amber-800 border-amber-200/80 group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600',
    ctaBtn: 'bg-amber-50 text-amber-800 group-hover:bg-amber-600 group-hover:text-white',
    chipBg: 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-600 hover:text-white hover:border-amber-600',
    tabActive: 'bg-amber-600 text-white shadow-sm shadow-amber-600/25',
    detailChipActive: 'bg-amber-50 text-amber-800 border-amber-400 font-bold shadow-[0_6px_16px_-4px_rgba(217,119,6,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-amber-600 text-amber-800 font-bold',
    detailTabBadge: 'bg-amber-100 text-amber-800',
    headingAccent: 'border-amber-600 bg-amber-50/65 text-amber-950',
    bulletDot: 'bg-amber-500',
  },
  {
    code: 'GEO',
    label: 'Địa lí',
    icon: Globe,
    heroBg: 'from-cyan-600 via-teal-600 to-sky-700',
    softBg: 'bg-cyan-50/70',
    accentText: 'text-cyan-700',
    badgeBg: 'bg-cyan-600 text-white',
    pillActive: 'bg-cyan-600 text-white border-cyan-600 shadow-sm shadow-cyan-600/20',
    pillHover: 'hover:border-cyan-300 hover:bg-cyan-50/60 hover:text-cyan-800',
    chapterHeader: 'bg-white border-l-cyan-600',
    chapterBadge: 'bg-cyan-600 text-white',
    cardHover: 'hover:border-cyan-400/90 hover:shadow-[0_14px_30px_-10px_rgba(8,145,178,0.18)]',
    numBadge: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 group-hover:bg-cyan-600 group-hover:text-white group-hover:border-cyan-600',
    ctaBtn: 'bg-cyan-50 text-cyan-700 group-hover:bg-cyan-600 group-hover:text-white',
    chipBg: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 hover:bg-cyan-600 hover:text-white hover:border-cyan-600',
    tabActive: 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/25',
    detailChipActive: 'bg-cyan-50 text-cyan-700 border-cyan-400 font-bold shadow-[0_6px_16px_-4px_rgba(8,145,178,0.32),0_2px_6px_-2px_rgba(15,23,42,0.08)]',
    detailTabActive: 'border-cyan-600 text-cyan-700 font-bold',
    detailTabBadge: 'bg-cyan-100 text-cyan-700',
    headingAccent: 'border-cyan-600 bg-cyan-50/65 text-cyan-950',
    bulletDot: 'bg-cyan-500',
  },
];

const BLOOM_META = {
  1: { label: 'Nhận biết', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  2: { label: 'Thông hiểu', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  3: { label: 'Vận dụng cơ bản', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  4: { label: 'Vận dụng cao', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
};

function normSub(code = '') {
  const c = String(code || '').trim().toUpperCase();
  if (c === 'GEOG' || c === 'DIA' || c === 'ĐỊA') return 'GEO';
  if (c === 'PHY' || c === 'PHYSICS') return 'PHYS';
  return c;
}

function CleanKnowledgeMarkdown({ content, skipTitle = '', theme }) {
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
          className="text-base sm:text-lg font-bold text-slate-900 pt-3 pb-1.5 border-b border-slate-200/80"
        >
          <MathText text={line.slice(3).trim()} />
        </h3>
      );
    } else if (line.startsWith('### ')) {
      blocks.push(
        <h4
          key={idx}
          className={`mt-6 first:mt-0 mb-3 pl-3 border-l-[3px] text-[15.5px] font-bold text-slate-900 tracking-tight ${
            theme?.chapterHeader?.split(' ').find((c) => c.startsWith('border-l-')) || 'border-l-blue-600'
          }`}
        >
          <MathText text={line.slice(4).trim()} />
        </h4>
      );
    } else if (line.startsWith('#### ')) {
      blocks.push(
        <h5 key={idx} className="mt-4 mb-1 text-[14.5px] font-bold text-slate-800">
          <MathText text={line.slice(5).trim()} />
        </h5>
      );
    } else if (line.startsWith('> ')) {
      const qText = line.slice(2).replace(/^#{1,4}\s+/, '').trim();
      blocks.push(
        <div
          key={idx}
          className="my-3.5 rounded-xl border border-amber-200/80 bg-amber-50/55 px-4 py-3 text-[14.5px] text-amber-950 leading-relaxed flex items-start gap-2.5"
        >
          <Lightbulb className="w-4 h-4 text-amber-600 mt-1 shrink-0" />
          <div className="min-w-0 flex-1 break-words">
            <MathText text={qText} />
          </div>
        </div>
      );
    } else if (/^[-•+]\s+/.test(line)) {
      const itemText = line.replace(/^[-•+]\s+/, '').replace(/^#{1,4}\s+/, '');
      blocks.push(
        <div
          key={idx}
          className="flex items-start gap-3 pl-1 text-[15px] text-slate-700 leading-7"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full mt-[11px] shrink-0 ${
              theme?.bulletDot || 'bg-blue-500'
            }`}
          />
          <div className="min-w-0 flex-1 break-words">
            <MathText text={itemText} />
          </div>
        </div>
      );
    } else {
      blocks.push(
        <div key={idx} className="text-[15px] text-slate-700 leading-7 break-words">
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

  // 'catalog' (library overview) | 'detail' (dedicated lesson & pattern reading page)
  const [viewMode, setViewMode] = useState('catalog');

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
    setViewMode('catalog');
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

  // Fetch real questions for active pattern lazily when inside detail view
  useEffect(() => {
    if (
      viewMode !== 'detail' ||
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
  }, [viewMode, activeSkillId, activeTab, questionsBySkill]);

  const patternQuestions = activeSkillId ? questionsBySkill[activeSkillId] || [] : [];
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
  const SubjectIcon = activeSubjectMeta.icon;
  const subjectLabel = activeSubjectMeta.label;

  const handleOpenLesson = (cIdx, lIdx, pIdx = 0) => {
    setSelectedChIdx(cIdx);
    setSelectedLesIdx(lIdx);
    setSelectedPatIdx(pIdx);
    setActiveTab('theory');
    setBloomFilter(0);
    setViewMode('detail');
    scrollPageToTop(rootRef.current);
  };

  const handleBackToCatalog = () => {
    setViewMode('catalog');
    scrollPageToTop(rootRef.current);
  };

  // =========================================================================
  // VIEW 2: DEDICATED LESSON & PATTERN READING PAGE (DETAIL MODE)
  // =========================================================================
  if (viewMode === 'detail' && activeLesson && activePattern) {
    const answeredCount = patternQuestions.filter((q) => Boolean(selfCheckAnswers[q.id])).length;
    const correctCount = patternQuestions.filter(
      (q) => selfCheckAnswers[q.id] && selfCheckAnswers[q.id] === q.correct
    ).length;
    const cleanPatternTitle = cleanPrefix(activePattern.name, 'pattern') || activePattern.name;

    return (
      <div ref={rootRef} className="space-y-4 animate-fade w-full">
        {/* Top Back Bar + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToCatalog}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs sm:text-[13px] font-semibold text-slate-700 shadow-2xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Quay lại {subjectLabel} {selectedGrade}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <MathScratchpadButton
              text={`${activePattern.name || ''} ${activeLesson.title || ''} ${activeChapter?.title || ''}`}
              subjectHint={subjectLabel}
              className="py-2"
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
                className="px-3.5 py-2 rounded-xl border border-violet-200 bg-violet-50/75 hover:bg-violet-100/80 text-violet-700 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Bot className="w-4 h-4" />
                <span>Hỏi Gia sư AI</span>
              </button>
            )}
          </div>
        </div>

        {/* Spacious, Refined Reading Card */}
        <div className="rounded-3xl border border-slate-200/90 bg-white shadow-[0_14px_34px_-10px_rgba(15,23,42,0.13),0_4px_12px_-4px_rgba(15,23,42,0.06)] overflow-hidden">
          {/* Calm White Header with Gentle Subject Accent */}
          <div className="px-6 sm:px-8 pt-6 pb-5 space-y-4">
            {/* Subtle Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 min-w-0">
                <span className={`font-bold ${activeSubjectMeta.accentText}`}>
                  {subjectLabel} {selectedGrade}
                </span>
                <span className="text-slate-300">/</span>
                <span className="truncate">{activeChapter?.title}</span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-800 font-semibold truncate">{activeLesson.title}</span>
              </div>

              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${activeSubjectMeta.detailTabBadge}`}
              >
                Dạng {selectedPatIdx + 1}/{activeLesson.patterns.length}
              </span>
            </div>

            {/* Clean Main Title */}
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
              {cleanPatternTitle}
            </h1>

            {/* Gentle Tinted Pattern Switcher (if lesson has multiple patterns) */}
            {activeLesson.patterns.length > 1 && (
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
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
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-[1.5px] text-xs transition-all cursor-pointer ${
                        isCurrent
                          ? activeSubjectMeta.detailChipActive
                          : 'bg-white text-slate-600 border-slate-200/90 font-medium shadow-[0_3px_10px_-3px_rgba(15,23,42,0.12),0_1px_3px_rgba(15,23,42,0.06)] hover:shadow-[0_6px_16px_-4px_rgba(15,23,42,0.16)] hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      <span className="text-[11px] tabular-nums opacity-70">{pIdx + 1}.</span>
                      <span className="line-clamp-1">
                        {cleanPrefix(pat.name, 'pattern') || pat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Clean Editorial Underline Tabs with Gentle Subject Accent */}
          <div className="px-6 sm:px-8 border-b border-slate-200 flex items-center gap-6 overflow-x-auto bg-slate-50/40">
            {[
              { id: 'theory', label: 'Lý thuyết & Công thức', icon: BookOpen },
              { id: 'examples', label: 'Ví dụ mẫu & Lời giải', icon: Lightbulb },
              {
                id: 'questions',
                label: 'Tự luyện nhanh',
                count: patternQuestions.length,
                icon: HelpCircle,
              },
            ].map(({ id, label, count, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`relative py-3.5 text-[13.5px] transition-colors flex items-center gap-2 shrink-0 border-b-2 -mb-px cursor-pointer ${
                    active
                      ? activeSubjectMeta.detailTabActive
                      : 'border-transparent text-slate-500 hover:text-slate-800 font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                  {typeof count === 'number' && count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                        active ? activeSubjectMeta.detailTabBadge : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Reading Body Content */}
          <div className="px-6 sm:px-8 py-6 sm:py-7 bg-white">
            {activeTab === 'theory' &&
              (theory ? (
                <CleanKnowledgeMarkdown
                  content={theory}
                  skipTitle={cleanPatternTitle}
                  theme={activeSubjectMeta}
                />
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  Chưa có nội dung lý thuyết cho dạng bài này.
                </div>
              ))}

            {activeTab === 'examples' &&
              (examples ? (
                <CleanKnowledgeMarkdown
                  content={examples}
                  skipTitle={cleanPatternTitle}
                  theme={activeSubjectMeta}
                />
              ) : (
                <div className="py-12 text-center space-y-2 text-slate-500">
                  <Lightbulb className="w-8 h-8 text-amber-400 mx-auto" />
                  <div className="text-sm font-bold text-slate-800">
                    Ví dụ minh họa nằm ngay trong mục Lý thuyết
                  </div>
                  <p className="text-xs sm:text-sm max-w-md mx-auto text-slate-500">
                    Bạn có thể chuyển sang tab <strong>Tự luyện nhanh</strong> để thực hành câu
                    hỏi trắc nghiệm có lời giải chi tiết.
                  </p>
                </div>
              ))}

            {activeTab === 'questions' && (
              <div className="space-y-5">
                {patternQuestions.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-1.5 flex-wrap text-xs">
                      <button
                        type="button"
                        onClick={() => setBloomFilter(0)}
                        className={`px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                          bloomFilter === 0
                            ? activeSubjectMeta.detailChipActive
                            : 'bg-white text-slate-600 border-slate-200 font-medium hover:bg-slate-50'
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
                            className={`px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                              bloomFilter === lvl
                                ? activeSubjectMeta.detailChipActive
                                : 'bg-white text-slate-600 border-slate-200 font-medium hover:bg-slate-50'
                            }`}
                          >
                            {BLOOM_META[lvl].label} ({cnt})
                          </button>
                        );
                      })}
                    </div>

                    {answeredCount > 0 && (
                      <div className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 tabular-nums">
                        Đã làm {answeredCount}/{patternQuestions.length} · Đúng {correctCount}
                      </div>
                    )}
                  </div>
                )}

                {displayedQuestions.length === 0 ? (
                  <div className="py-12 text-center space-y-2 text-slate-500">
                    <HelpCircle className="w-8 h-8 text-slate-300 mx-auto" />
                    <div className="text-sm font-semibold text-slate-600">
                      Chưa có câu hỏi tự luyện riêng cho dạng bài này.
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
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
                          className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-slate-50/40 space-y-3.5 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-7 h-7 rounded-lg border text-xs font-bold flex items-center justify-center tabular-nums ${activeSubjectMeta.detailChipActive}`}
                              >
                                {qIdx + 1}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${
                                  (BLOOM_META[q.bloom] || BLOOM_META[2]).cls
                                }`}
                              >
                                {(BLOOM_META[q.bloom] || BLOOM_META[2]).label}
                              </span>
                            </div>
                          </div>

                          <div className="text-[15px] font-medium text-slate-900 leading-relaxed">
                            <MathText text={q.stem} />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {q.options.map((opt) => {
                              const isPicked = picked === opt.key;
                              const isRight = opt.key === q.correct;
                              let cls =
                                'bg-white border-slate-200 hover:border-slate-400 text-slate-800';
                              if (picked) {
                                if (isRight) {
                                  cls =
                                    'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                                } else if (isPicked) {
                                  cls = 'bg-rose-50 border-rose-400 text-rose-950';
                                } else {
                                  cls = 'bg-white/60 border-slate-200 text-slate-400';
                                }
                              }
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() =>
                                    setSelfCheckAnswers((prev) => ({ ...prev, [q.id]: opt.key }))
                                  }
                                  className={`p-3 rounded-xl border text-left text-[13.5px] flex items-start gap-2.5 cursor-pointer transition-colors ${cls}`}
                                >
                                  <span className="font-bold shrink-0">{opt.key}.</span>
                                  <div className="flex-1 min-w-0 break-words">
                                    <MathText text={opt.content} />
                                  </div>
                                  {picked && isRight && (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                  )}
                                  {picked && isPicked && !isRight && (
                                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {q.explanation && (
                            <div className="pt-2.5 border-t border-slate-200/70">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSolutions((prev) => ({ ...prev, [q.id]: !showSol }))
                                }
                                className="text-xs font-semibold text-amber-700 hover:text-amber-900 cursor-pointer"
                              >
                                {showSol ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}
                              </button>
                              {showSol && (
                                <div className="mt-2.5 p-4 rounded-xl bg-amber-50/55 border border-amber-200/80 text-[13.5px] text-slate-700 leading-relaxed">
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

        {/* Bottom Prev / Catalog / Next Lesson Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-4">
          {prevLessonNav ? (
            <button
              type="button"
              onClick={() => handleOpenLesson(prevLessonNav.cIdx, prevLessonNav.lIdx, 0)}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-left transition-colors cursor-pointer max-w-[280px] sm:max-w-xs"
            >
              <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Bài trước
                </div>
                <div className="text-xs font-semibold text-slate-800 truncate">
                  {prevLessonNav.lessonTitle}
                </div>
              </div>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={handleBackToCatalog}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer transition-colors"
          >
            Danh sách chương & bài
          </button>

          {nextLessonNav ? (
            <button
              type="button"
              onClick={() => handleOpenLesson(nextLessonNav.cIdx, nextLessonNav.lIdx, 0)}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-right transition-colors cursor-pointer max-w-[280px] sm:max-w-xs"
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Bài tiếp theo
                </div>
                <div className="text-xs font-semibold text-slate-800 truncate">
                  {nextLessonNav.lessonTitle}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ) : (
            <div />
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: LIBRARY / CATALOG OVERVIEW (OUTER SCREEN — CLICK LESSON TO OPEN)
  // =========================================================================
  return (
    <div ref={rootRef} className="space-y-5 animate-fade">
      {/* 1. HERO BANNER + SUBJECT & GRADE SELECTOR */}
      <div className="rounded-3xl border-[2.5px] border-slate-200/90 bg-white shadow-[0_14px_34px_-12px_rgba(15,23,42,0.12)] overflow-hidden">
        {/* Top Colored Banner */}
        <div
          className={`px-5 sm:px-7 py-5 bg-gradient-to-r text-white ${activeSubjectMeta.heroBg}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
                <SubjectIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/80">
                  Thư viện kiến thức nền SGK · Chân trời sáng tạo
                </div>
                <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-tight">
                  {subjectLabel} — Lớp {selectedGrade}
                </h1>
                {!loadingBook && chapters.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold text-white/90">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20">
                      {bookStats.chapterCount} chương
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20">
                      {bookStats.lessonCount} bài học
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20">
                      {bookStats.patternCount} dạng bài trọng tâm
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Grade Selector Pills */}
            <div className="flex items-center gap-1 bg-black/20 backdrop-blur-sm p-1 rounded-2xl border border-white/15 shrink-0">
              {[10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleSelectSubjectOrGrade(selectedSubject, g)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-[13px] font-black transition-all cursor-pointer ${
                    selectedGrade === g
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  Lớp {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Subject Strip + Search Controls */}
        <div className="px-5 sm:px-6 py-4 bg-white space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {SUBJECTS.map((sub) => {
                const Icon = sub.icon;
                const active = selectedSubject === sub.code;
                return (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => handleSelectSubjectOrGrade(sub.code, selectedGrade)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition-all cursor-pointer ${
                      active
                        ? sub.pillActive
                        : `bg-white text-slate-700 border-slate-200/90 ${sub.pillHover}`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end min-w-[220px]">
              {matchingSources.length > 1 && (
                <select
                  value={selectedSourceId}
                  onChange={(e) => setSelectedSourceId(e.target.value)}
                  className="px-3 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none cursor-pointer max-w-[200px]"
                >
                  {matchingSources.map((s) => (
                    <option key={s.sourceId} value={s.sourceId}>
                      {s.fileName}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative flex-1 sm:w-72 sm:flex-initial">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm nhanh chương, bài hoặc dạng bài..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border-2 border-slate-200 bg-slate-50/70 focus:bg-white focus:border-slate-400 text-xs sm:text-[13px] font-medium outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    title="Xóa từ khóa"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CHAPTER & LESSON CARD CATALOG */}
      {loadingBook ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="rounded-3xl border-2 border-slate-200/80 bg-white p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-24 rounded-lg bg-slate-200" />
              <div className="h-5 w-3/4 rounded-lg bg-slate-200" />
              <div className="flex gap-2 pt-2">
                <div className="h-6 w-24 rounded-lg bg-slate-100" />
                <div className="h-6 w-28 rounded-lg bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : chapters.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white py-16 text-center space-y-2.5">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-base font-black text-slate-800">
            Chưa có dữ liệu sách {subjectLabel} Lớp {selectedGrade}
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Hãy chọn môn học hoặc khối lớp khác ở thanh bên trên.
          </p>
        </div>
      ) : filteredChapters.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white py-14 text-center space-y-2">
          <Search className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-black text-slate-700">
            Không tìm thấy bài học nào khớp với &ldquo;{searchQuery}&rdquo;
          </div>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-1 px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            Xem toàn bộ chương
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredChapters.map((ch) => {
            const cIdx = ch._origCIdx;
            const isOpen = searchQuery.trim() ? true : Boolean(expandedCh[cIdx]);
            const totalPatternsInCh = ch.lessons.reduce(
              (acc, les) => acc + les.patterns.length,
              0
            );

            return (
              <section
                key={cIdx}
                className="rounded-3xl border-[2.5px] border-slate-200/90 bg-white shadow-[0_10px_28px_-10px_rgba(15,23,42,0.1)] overflow-hidden"
              >
                {/* Chapter Header */}
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setExpandedCh((prev) => ({ ...prev, [cIdx]: !isOpen }))
                  }
                  className={`w-full px-5 py-3.5 border-l-[6px] hover:bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer ${activeSubjectMeta.chapterHeader} ${
                    isOpen ? 'border-b border-slate-200/80' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider shrink-0 ${activeSubjectMeta.chapterBadge}`}
                    >
                      Chương {cIdx + 1}
                    </span>
                    <h2 className="text-[15px] sm:text-base font-black text-slate-900 truncate">
                      {cleanPrefix(ch.title, 'chapter') || ch.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="px-3 py-1 rounded-xl bg-white/95 border border-slate-200 text-xs font-extrabold text-slate-700 tabular-nums">
                      {ch.lessons.length} bài · {totalPatternsInCh} dạng bài
                    </span>
                    <span className="w-8 h-8 rounded-xl border border-slate-200 bg-white/90 flex items-center justify-center text-slate-600">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Lesson Cards Grid */}
                {isOpen && (
                  <div className="p-4 sm:p-5 bg-slate-50/55 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {ch.lessons.map((les) => {
                      const lIdx = les._origLIdx;
                      const previewPatterns = les.patterns.slice(0, 3);
                      const hiddenCount = Math.max(0, les.patterns.length - previewPatterns.length);
                      const cleanLessonTitle = cleanPrefix(les.title, 'lesson') || les.title;
                      const lessonNumStr = String(lIdx + 1).padStart(2, '0');

                      return (
                        <div
                          key={`${cIdx}_${lIdx}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleOpenLesson(cIdx, lIdx, 0)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleOpenLesson(cIdx, lIdx, 0);
                            }
                          }}
                          className={`group rounded-2xl border-2 border-slate-200/85 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-[0_6px_18px_-8px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 transition-all cursor-pointer ${activeSubjectMeta.cardHover}`}
                        >
                          <div className="space-y-3.5">
                            {/* Lesson Header with Numbered Badge */}
                            <div className="flex items-start gap-3">
                              <span
                                className={`w-10 h-10 rounded-xl border font-black text-sm tabular-nums flex items-center justify-center shrink-0 transition-colors ${activeSubjectMeta.numBadge}`}
                              >
                                {lessonNumStr}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                  Bài {lIdx + 1} · {les.patterns.length} dạng bài
                                </div>
                                <h3 className="text-[15px] font-black text-slate-900 leading-snug line-clamp-2 mt-0.5">
                                  {cleanLessonTitle}
                                </h3>
                              </div>
                            </div>

                            {/* Clean Full-Width Pattern List */}
                            <div className="rounded-xl bg-slate-50/85 border border-slate-200/70 divide-y divide-slate-200/60 overflow-hidden">
                              {previewPatterns.map((pat) => {
                                const pIdx = pat._origPIdx;
                                return (
                                  <button
                                    key={pIdx}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenLesson(cIdx, lIdx, pIdx);
                                    }}
                                    className="group/pat w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-white transition-colors cursor-pointer"
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${activeSubjectMeta.bulletDot}`}
                                      />
                                      <span className="text-xs font-semibold text-slate-700 group-hover/pat:text-slate-950 truncate">
                                        {cleanPrefix(pat.name, 'pattern') || pat.name}
                                      </span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover/pat:text-slate-700 group-hover/pat:translate-x-0.5 transition-all shrink-0" />
                                  </button>
                                );
                              })}
                              {hiddenCount > 0 && (
                                <div className="px-3 py-1.5 bg-slate-100/65 text-[11px] font-bold text-slate-500">
                                  +{hiddenCount} dạng bài khác
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Clean Card Footer */}
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold text-slate-400">
                              Lý thuyết · Ví dụ · Tự luyện
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${activeSubjectMeta.ctaBtn}`}
                            >
                              <span>Vào học</span>
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
