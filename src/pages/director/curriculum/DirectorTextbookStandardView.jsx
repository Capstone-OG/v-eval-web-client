import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Sparkles,
  Edit3,
  Check,
  Clock,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  Save,
  Compass,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  Send,
  History,
  Eye,
  Search,
  X
} from 'lucide-react';
import aiService from '../../../services/aiService.js';
import contentService from '../../../services/contentService.js';
import { tokenStorage } from '../../../services/apiClient.js';
import MathText from '../../../components/common/MathText.jsx';
import CurriculumStudioEditor from './DirectorCurriculumStudioEditor.jsx';
import TextbookRevisionModal from './DirectorTextbookRevisionModal.jsx';
import {
  buildTextbookTargetKey,
  resolveRevisionSourceId,
  normalizeNullableGuid,
  indexRevisionsByTarget,
  resolveEffectiveRevisionContent,
  getRevisionStatusMeta,
  parseRevisionExercises,
  serializeRevisionExercises,
  hasExerciseRevisionPayload
} from '../../../utils/textbookRevisions.js';
import { useToast } from '../../../context/ToastContext.jsx';
import {
  getStoredTextbookContext,
  saveStoredTextbookContext,
  isNonPedagogical,
  filterPedagogicalChapters,
  cleanPrefix,
  getGdptPreset,
  getDefaultLessonTheory,
  buildTheoryFromChunks,
  buildMethodFromChunks,
  getChunksForLesson,
  extractKeyFormulasFromChunks,
  isGenericPlaceholder,
  getSavedTextbookData,
  saveTextbookData,
  clearSavedTextbookData,
  mergeSavedExercisesIntoChapters,
  resolvePersistedChapters,
  syncTextbookSkeletonToCurriculum,
  normalizeViText
} from '../../../components/curriculum/textbookStateBridge.js';

const BLOOM_LEVELS = [
  { level: 1, label: 'Nhận biết', shortLabel: 'Nhận biết', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { level: 2, label: 'Thông hiểu', shortLabel: 'Thông hiểu', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { level: 3, label: 'Vận dụng cơ bản', shortLabel: 'VD cơ bản', color: 'bg-slate-100 text-slate-700 border-slate-300' },
  { level: 4, label: 'Vận dụng cao', shortLabel: 'VD cao', color: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  { level: 5, label: 'Đánh giá', shortLabel: 'Đánh giá', color: 'bg-slate-100 text-slate-800 border-slate-300' },
  { level: 6, label: 'Sáng tạo', shortLabel: 'Sáng tạo', color: 'bg-emerald-50 text-emerald-900 border-emerald-300' }
];

const CHAPTERS_PER_PAGE = 6;
const EXERCISES_PER_PAGE = 5;

const getPaginationTokens = (current, total) => {
  if (total <= 5) return Array.from({ length: total }, (_, idx) => idx + 1);
  const tokens = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) tokens.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) tokens.push(p);
  if (end < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
};

const SGK_CACHE_TTL_MS = 3 * 60 * 1000;
const SGK_SOURCES_LS_KEY = 'veval_sgk_sources_cache_v1';
let TEXTBOOK_SOURCES_CACHE = null; // { list, ts }
let CURRICULUM_LOOKUP_CACHE = null; // { byPair, byName, ts }
const TEXTBOOK_CHUNKS_CACHE = new Map(); // sourceId -> { chunks, ts }
const SKILL_QUESTIONS_CACHE = new Map(); // skillId -> { list, ts }

function readPersistedSourcesList() {
  try {
    const raw = window.localStorage.getItem(SGK_SOURCES_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.list) && parsed.list.length > 0 ? parsed.list : null;
  } catch {
    return null;
  }
}

function writePersistedSourcesList(list) {
  try {
    if (Array.isArray(list) && list.length > 0) {
      window.localStorage.setItem(SGK_SOURCES_LS_KEY, JSON.stringify({ list, ts: Date.now() }));
    }
  } catch {
    // ignore storage quota errors
  }
}

const normalizeSubjectKey = (code = '') => {
  const c = String(code || '').trim().toUpperCase();
  if (c === 'GEOG' || c === 'DIA' || c === 'ĐỊA') return 'GEO';
  if (c === 'PHY' || c === 'PHYSICS') return 'PHYS';
  return c;
};

function CleanTextbookRenderer({ content }) {
  if (!content) return null;
  const normalized = String(content)
    .replace(/\r\n/g, '\n')
    .replace(/\s*>\s*⚠️\s*\*\*Lưu ý\*\*:\s*/gi, '\n> ')
    .replace(/([^\n#])\s*(#{2,4}\s+\d*\.)/g, '$1\n\n$2');
  const lines = normalized.split('\n');
  const blocks = [];

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line || /^#+$/.test(line)) return;

    if (line.startsWith('## ')) {
      blocks.push(
        <h3 key={idx} className="text-base sm:text-lg font-black text-slate-900 pt-1">
          <MathText text={line.slice(3).trim()} />
        </h3>
      );
    } else if (line.startsWith('### ')) {
      blocks.push(
        <div key={idx} className="mt-4 mb-2 border-l-4 border-emerald-600 bg-emerald-50/55 px-3.5 py-2 rounded-r-xl text-sm font-bold text-slate-900">
          <MathText text={line.slice(4).trim()} />
        </div>
      );
    } else if (line.startsWith('#### ')) {
      blocks.push(
        <h4 key={idx} className="mt-3 mb-1 text-sm font-bold text-slate-900">
          <MathText text={line.slice(5).trim()} />
        </h4>
      );
    } else if (line.startsWith('> ')) {
      const qText = line.slice(2).replace(/^#{1,4}\s+/, '').trim();
      blocks.push(
        <div key={idx} className="my-2 rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 leading-relaxed">
          <MathText text={qText} />
        </div>
      );
    } else if (/^[-•+]\s+/.test(line)) {
      const itemText = line.replace(/^[-•+]\s+/, '').replace(/^#{1,4}\s+/, '');
      blocks.push(
        <div key={idx} className="flex items-start gap-2.5 pl-1.5 text-sm text-slate-800 leading-relaxed">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
          <div className="min-w-0 flex-1">
            <MathText text={itemText} />
          </div>
        </div>
      );
    } else {
      blocks.push(
        <div key={idx} className="text-sm text-slate-700 leading-relaxed">
          <MathText text={line} />
        </div>
      );
    }
  });

  return <div className="space-y-2 overflow-x-hidden break-words">{blocks}</div>;
}

const SUBJECT_OPTIONS = [
  { code: 'MATH', name: 'Toán học' },
  { code: 'PHYS', name: 'Vật lí' },
  { code: 'CHEM', name: 'Hóa học' },
  { code: 'BIO', name: 'Sinh học' },
  { code: 'LIT', name: 'Ngữ văn' },
  { code: 'HIST', name: 'Lịch sử' },
  { code: 'GEO', name: 'Địa lí' },
  { code: 'ENG', name: 'Tiếng Anh' }
];

export default function DirectorTextbookStandardView({ onBack, onNavigateTab, isSidebarCollapsed = false, role = 'director' }) {
  const isReadOnly = role === 'teacher';
  const { toast } = useToast();
  const initCtx = getStoredTextbookContext();

  const [ingestedSources, setIngestedSources] = useState([]);
  const [selectedSourceId, setSelectedSourceId] = useState(initCtx.selectedSourceId || '');
  const selectedSourceIdRef = useRef(initCtx.selectedSourceId || '');
  useEffect(() => {
    selectedSourceIdRef.current = selectedSourceId;
  }, [selectedSourceId]);
  const [sourceChunks, setSourceChunks] = useState([]);

  const [skeleton, setSkeleton] = useState(() => {
    const saved = getSavedTextbookData(initCtx.selectedSourceId, initCtx.fileName);
    const preset = getGdptPreset(initCtx.subjectCode || 'PHYS', initCtx.grade || 10);
    const baseChapters = saved?.skeleton?.chapters && saved.skeleton.chapters.length > 0
      ? saved.skeleton.chapters
      : (preset?.chapters || []);
    const merged = mergeSavedExercisesIntoChapters(baseChapters, saved);

    return {
      fileName: saved?.skeleton?.fileName || initCtx.fileName || '',
      subjectCode: saved?.skeleton?.subjectCode || initCtx.subjectCode || 'PHYS',
      subjectName: saved?.skeleton?.subjectName || initCtx.subjectName || 'Vật lí',
      grade: saved?.skeleton?.grade || initCtx.grade || 10,
      bookEdition: saved?.skeleton?.bookEdition || initCtx.bookEdition || preset?.bookEdition || 'Cánh Diều',
      versionTag: saved?.skeleton?.versionTag || initCtx.versionTag || '2025-2026',
      isVersionLocked: false,
      status: 'ACCEPTED',
      totalPages: saved?.skeleton?.totalPages || 0,
      chapters: merged
    };
  });

  const skeletonRef = useRef(skeleton);
  useEffect(() => {
    skeletonRef.current = skeleton;
  }, [skeleton]);

  // Lắng nghe sự kiện đồng bộ câu hỏi & cấu trúc từ các view khác
  useEffect(() => {
    const handleSync = (e) => {
      const detail = e.detail;
      if (!detail?.skeleton?.chapters) return;
      if (detail.sourceId === selectedSourceId || detail.fileName === skeletonRef.current.fileName) {
        setSkeleton(prev => {
          const updated = {
            ...prev,
            chapters: mergeSavedExercisesIntoChapters(prev.chapters, detail)
          };
          skeletonRef.current = updated;
          return updated;
        });
      }
    };
    window.addEventListener('veval:textbook-saved', handleSync);
    return () => window.removeEventListener('veval:textbook-saved', handleSync);
  }, [selectedSourceId]);

  const [selectedChapterIdx, setSelectedChapterIdx] = useState(initCtx.selectedChapterIdx || 0);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(initCtx.selectedLessonIdx || 0);
  const [selectedPatternIdx, setSelectedPatternIdx] = useState(initCtx.selectedPatternIdx || 0);

  // Tree view expansion & 2-screen navigation state
  const [expandedChapters, setExpandedChapters] = useState({});
  const [expandedLessons, setExpandedLessons] = useState({});
  const [isDetailScreenOpen, setIsDetailScreenOpen] = useState(false);
  const [tocSearchQuery, setTocSearchQuery] = useState('');
  const [chapterPage, setChapterPage] = useState(1);
  const [exercisePage, setExercisePage] = useState(1);

  // Theory & Method editing state
  const [isEditingTheory, setIsEditingTheory] = useState(false);
  const [editedTheory, setEditedTheory] = useState('');
  const [isEditingMethod, setIsEditingMethod] = useState(false);
  const [editedMethod, setEditedMethod] = useState('');
  const [isTheoryExpanded, setIsTheoryExpanded] = useState(true);
  const [isMethodExpanded, setIsMethodExpanded] = useState(true);
  const [activeContentTab, setActiveContentTab] = useState('theory'); // 'theory' | 'method' | 'questions'
  const [enrichingKnowledge, setEnrichingKnowledge] = useState(false);
  const [syncingCurriculum, setSyncingCurriculum] = useState(false);

  // Trạng thái thu gọn Mục lục SGK (tương tự như thu gọn Sidebar)
  const [isTocCollapsed, setIsTocCollapsed] = useState(false);

  // Bộ lọc & xem câu hỏi / bài tập SGK của bài học (đồng bộ trực tiếp từ v_eval_content.Questions)
  const [exerciseFilterScope, setExerciseFilterScope] = useState('pattern'); // 'lesson' | 'pattern'
  const [selectedBloomFilter, setSelectedBloomFilter] = useState(0); // 0 = Tất cả, 1..6
  const [expandedExerciseSolutions, setExpandedExerciseSolutions] = useState({});
  const [skillLookupMap, setSkillLookupMap] = useState(() => ({ byPair: new Map(), byName: new Map() }));
  const [dbQuestionsBySkill, setDbQuestionsBySkill] = useState({});
  const [loadingDbQuestions, setLoadingDbQuestions] = useState(false);

  // Quy trình Bản nháp chỉnh sửa SGK (Teacher) & Phê duyệt / Lịch sử phiên bản (Academic Director)
  const [activeRevisions, setActiveRevisions] = useState([]);
  const [myDrafts, setMyDrafts] = useState([]);
  const [revisionQueue, setRevisionQueue] = useState([]);
  const [queueFilter, setQueueFilter] = useState('PENDING_REVIEW');
  const [revisionHistory, setRevisionHistory] = useState([]);
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);
  const [revisionModalTab, setRevisionModalTab] = useState(isReadOnly ? 'my-drafts' : 'queue');
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [revisionActionBusyId, setRevisionActionBusyId] = useState('');
  const [draftChangeSummary, setDraftChangeSummary] = useState('');
  const [previewMyDraft, setPreviewMyDraft] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [teacherStudioState, setTeacherStudioState] = useState({ open: false, initialSection: 'theory' });

  // Tải cây khung chương trình 1 lần từ GET /api/content/curriculum (có cache 3 phút để chuyển tab tức thì)
  useEffect(() => {
    if (CURRICULUM_LOOKUP_CACHE && Date.now() - CURRICULUM_LOOKUP_CACHE.ts < SGK_CACHE_TTL_MS) {
      setSkillLookupMap({ byPair: CURRICULUM_LOOKUP_CACHE.byPair, byName: CURRICULUM_LOOKUP_CACHE.byName });
      return;
    }
    let active = true;
    contentService.getCurriculum()
      .then((res) => {
        if (!active) return;
        const domains = Array.isArray(res) ? res : (res?.domains || res?.data || []);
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

          (dom.skills || []).forEach((sk) => {
            const sid = sk.skillId || sk.id;
            const rawName = sk.name || '';
            if (!sid || !rawName) return;
            const kn = normalizeViText(cleanPrefix(rawName, 'pattern') || rawName);
            if (kn && !byName.has(kn)) byName.set(kn, String(sid));
          });
        });

        CURRICULUM_LOOKUP_CACHE = { byPair, byName, ts: Date.now() };
        setSkillLookupMap({ byPair, byName });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Parsed SGK Dropdown & Sub-Pagination state (Mặc định đóng để chống tràn màn hình)
  const [isOcrDropdownOpen, setIsOcrDropdownOpen] = useState(false);
  const [ocrCurrentPage, setOcrCurrentPage] = useState(1);
  const [ocrScope, setOcrScope] = useState('lesson'); // 'lesson' | 'book'

  const validChapters = (skeleton.chapters || []).filter(ch => ch && !isNonPedagogical(ch.title));
  const hasData = validChapters.length > 0;
  const activeChapter = hasData ? (validChapters[selectedChapterIdx] || validChapters[0]) : null;
  const validLessons = (activeChapter?.lessons || []).filter(l => l && !isNonPedagogical(l.title));
  const activeLesson = validLessons.length > 0 ? (validLessons[selectedLessonIdx] || validLessons[0]) : null;
  const validPatterns = (activeLesson?.patterns || []).filter(p => p && !isNonPedagogical(p.name));
  const activePattern = validPatterns.length > 0 ? (validPatterns[selectedPatternIdx] || validPatterns[0]) : null;
  const isLocked = skeleton.isVersionLocked;

  const resolvePatternSkillId = (les, pat) => {
    if (!pat) return '';
    if (pat.skillId) return String(pat.skillId);
    const kn = normalizeViText(cleanPrefix(pat.name, 'pattern') || pat.name || '');
    const kp = normalizeViText(cleanPrefix(les?.title || '', 'lesson') || les?.title || '');
    if (!kn) return '';
    const exact = skillLookupMap.byPair.get(`${kp}__${kn}`) || skillLookupMap.byName.get(kn);
    if (exact) return exact;
    for (const [k, sid] of skillLookupMap.byName.entries()) {
      if (k.length >= 8 && (k.includes(kn) || kn.includes(k))) {
        return sid;
      }
    }
    return '';
  };

  // Chỉ tải câu hỏi thật từ v_eval_content."Questions" theo nhu cầu (ưu tiên dạng đang mở, chỉ tải cả bài khi xem tab Câu hỏi -> Cả bài) + cache 3 phút
  useEffect(() => {
    if (!activeLesson) return;
    const allPats = (activeLesson.patterns || []).filter(p => p && !isNonPedagogical(p.name));
    const targetPats = activeContentTab === 'questions' && exerciseFilterScope === 'lesson'
      ? allPats
      : (activePattern ? [activePattern] : allPats.slice(0, 1));

    const cachedEntries = [];
    const missingIds = [];
    const now = Date.now();
    targetPats.forEach((pat) => {
      const sid = resolvePatternSkillId(activeLesson, pat);
      if (!sid || dbQuestionsBySkill[sid] !== undefined || missingIds.includes(sid)) return;
      const cached = SKILL_QUESTIONS_CACHE.get(sid);
      if (cached && now - cached.ts < SGK_CACHE_TTL_MS) {
        cachedEntries.push([sid, cached.list]);
      } else {
        missingIds.push(sid);
      }
    });

    if (cachedEntries.length > 0) {
      setDbQuestionsBySkill((prev) => {
        const next = { ...prev };
        cachedEntries.forEach(([sid, list]) => { next[sid] = list; });
        return next;
      });
    }
    if (missingIds.length === 0) return;

    let cancelled = false;
    setLoadingDbQuestions(true);
    Promise.all(
      missingIds.map((sid) =>
        contentService.getQuestionsBySkill(sid)
          .then((res) => {
            const rawList = Array.isArray(res) ? res : (res?.questions || res?.data?.questions || []);
            const mapped = rawList.map((q) => {
              const opts = Array.isArray(q.options) && q.options.length > 0
                ? q.options.map((o) => (typeof o === 'string' ? o : (o?.content ?? '')))
                : [q.optionA, q.optionB, q.optionC, q.optionD].filter((x) => x !== undefined && x !== null);
              const corrLetter = String(q.correctOption || 'A').trim().toUpperCase().slice(0, 1);
              const corrIdx = Math.max(0, ['A', 'B', 'C', 'D'].indexOf(corrLetter));
              return {
                id: q.questionId || q.id,
                stem: q.contentLatex || q.content || '',
                options: opts,
                correctIndex: corrIdx,
                solution: q.explanation || '',
                bloomLevel: Number(q.difficultyLevel || 2)
              };
            });
            SKILL_QUESTIONS_CACHE.set(sid, { list: mapped, ts: Date.now() });
            return [sid, mapped];
          })
          .catch(() => [sid, []])
      )
    ).then((entries) => {
      if (cancelled) return;
      setDbQuestionsBySkill((prev) => {
        const next = { ...prev };
        entries.forEach(([sid, list]) => { next[sid] = list; });
        return next;
      });
    }).finally(() => {
      if (!cancelled) setLoadingDbQuestions(false);
    });
    return () => { cancelled = true; };
  }, [activeLesson, activePattern, activeContentTab, exerciseFilterScope, skillLookupMap]);

  const mergeExercisesWithDb = (les, pat) => {
    if (!pat) return [];
    const sid = resolvePatternSkillId(les, pat);
    const dbList = sid ? (dbQuestionsBySkill[sid] || []) : [];
    const localList = pat.exercises || [];
    const seen = new Set();
    const merged = [];
    [...dbList, ...localList].forEach((ex) => {
      const key = String(ex.id || (ex.stem || '').slice(0, 80));
      if (!key || seen.has(key)) return;
      seen.add(key);
      merged.push({
        ...ex,
        patternName: pat.name,
        patternCode: pat.patternCode,
        bloomLevel: ex.bloomLevel || pat.bloomLevel || 2
      });
    });
    return merged;
  };

  // Danh sách bài tập thuộc bài học hiện tại (gộp CSDL thật + bộ lưu cục bộ)
  const activeLessonExercises = useMemo(() => {
    if (!activeLesson) return [];
    const list = [];
    (activeLesson.patterns || []).filter(p => !isNonPedagogical(p.name)).forEach(pat => {
      list.push(...mergeExercisesWithDb(activeLesson, pat));
    });
    return list;
  }, [activeLesson, dbQuestionsBySkill, skillLookupMap]);

  // Danh sách bài tập gốc thuộc dạng bài đang chọn
  const activePatternExercises = useMemo(() => {
    if (!activePattern) return [];
    return mergeExercisesWithDb(activeLesson, activePattern);
  }, [activeLesson, activePattern, dbQuestionsBySkill, skillLookupMap]);

  // Lấy các chunks bóc tách từ SGK thuộc về bài học đang chọn
  const currentLessonChunks = getChunksForLesson(activeLesson, sourceChunks, skeleton.subjectCode);

  // Tự động đồng bộ trang bắt đầu của bài học vào bộ phân trang SGK bóc tách
  useEffect(() => {
    if (activeLesson?.pageStart) {
      setOcrCurrentPage(activeLesson.pageStart);
    } else {
      setOcrCurrentPage(1);
    }
  }, [activeLesson?.title, activeLesson?.pageStart]);

  // Khớp trực tiếp chunk chuyên sâu của đúng Dạng bài đang chọn (nếu đã nạp chuẩn 4 phần từ bộ SGK thật)
  const matchedPatternChunkText = useMemo(() => {
    if (!activePattern || !Array.isArray(currentLessonChunks) || currentLessonChunks.length === 0) return '';
    const targetNorm = normalizeViText(cleanPrefix(activePattern.name, 'pattern') || activePattern.name || '');
    if (!targetNorm) return '';
    const found = currentLessonChunks.find((c) => {
      const pNorm = normalizeViText(cleanPrefix(c.patternName || '', 'pattern') || c.patternName || '');
      return pNorm && (pNorm === targetNorm || pNorm.includes(targetNorm) || targetNorm.includes(pNorm));
    });
    return (found?.text || found?.content || found?.contentSnippet || '').trim();
  }, [activePattern, currentLessonChunks]);

  const splitStructuredChunk = useMemo(() => {
    if (!matchedPatternChunkText) {
      return { theoryPart: '', methodPart: '' };
    }
    const match = matchedPatternChunkText.match(/^#{2,4}\s*3\./m);
    if (!match || match.index === undefined) {
      return { theoryPart: matchedPatternChunkText, methodPart: '' };
    }
    const splitIdx = match.index;
    return {
      theoryPart: matchedPatternChunkText.slice(0, splitIdx).trim(),
      methodPart: matchedPatternChunkText.slice(splitIdx).trim()
    };
  }, [matchedPatternChunkText]);

  // Tạo lý thuyết thực tế từ các chunks thực tế bóc tách từ SGK trong CSDL
  const rawTheoryFromChunks = splitStructuredChunk.theoryPart
    || buildTheoryFromChunks(currentLessonChunks, activeLesson?.title || '', skeleton.subjectCode);
  const theoryFromChunks = (!isGenericPlaceholder(rawTheoryFromChunks) && rawTheoryFromChunks) ? rawTheoryFromChunks : '';

  // Nội dung lý thuyết thuần của bài học: Ưu tiên 100% dữ liệu thực từ Chunks SGK (loại bỏ triệt để mọi placeholder generic)
  const activeTheoryContent = (activeLesson?.isEdited && activeLesson?.theory && !isGenericPlaceholder(activeLesson.theory))
    ? activeLesson.theory
    : (theoryFromChunks
       || (!isGenericPlaceholder(activeLesson?.theory) && activeLesson?.theory ? activeLesson.theory : '')
       || getDefaultLessonTheory(skeleton.subjectCode, skeleton.grade, activeLesson?.title || '')
       || 'Chưa có nội dung lý thuyết cho bài học này. Vui lòng nạp SGK hoặc bấm nút AI (✨) để sinh lý thuyết.');

  // Lý thuyết chuyên sâu riêng của Dạng bài
  const activePatternTheory = useMemo(() => {
    if (!activePattern) return '';
    if (activePattern.isEdited && activePattern.theoryRecap && !isGenericPlaceholder(activePattern.theoryRecap)) {
      return activePattern.theoryRecap;
    }
    if (splitStructuredChunk.theoryPart) {
      return splitStructuredChunk.theoryPart;
    }
    if (activePattern.theoryRecap && !isGenericPlaceholder(activePattern.theoryRecap)) {
      return activePattern.theoryRecap;
    }
    return '';
  }, [activePattern, splitStructuredChunk.theoryPart]);

  const activePatternMethod = useMemo(() => {
    if (!activePattern) return '';
    if (activePattern.isEdited && activePattern.solutionMethod && !isGenericPlaceholder(activePattern.solutionMethod)) {
      return activePattern.solutionMethod.trim();
    }
    if (splitStructuredChunk.methodPart) {
      return splitStructuredChunk.methodPart;
    }
    const explicitMethod = (activePattern.solutionMethod && !isGenericPlaceholder(activePattern.solutionMethod))
      ? activePattern.solutionMethod.trim()
      : ((activePattern.method && !isGenericPlaceholder(activePattern.method)) ? activePattern.method.trim() : '');

    const isDetailedMethod = explicitMethod && (activePattern.isEdited || explicitMethod.includes('\n') || explicitMethod.length >= 140);
    if (isDetailedMethod) {
      return explicitMethod;
    }

    const synthesized = buildMethodFromChunks(currentLessonChunks, activeLesson, activePattern, skeleton.subjectCode);
    if (synthesized && !isGenericPlaceholder(synthesized)) {
      return synthesized;
    }

    return explicitMethod;
  }, [activePattern, activeLesson, currentLessonChunks, skeleton.subjectCode, splitStructuredChunk.methodPart]);

  // Lý thuyết hiển thị: Ưu tiên lý thuyết của dạng bài nếu có, nếu chưa có thì lấy lý thuyết bài học
  const displayedTheoryContent = (activePatternTheory && activePatternTheory.trim())
    ? activePatternTheory
    : activeTheoryContent;

  const revisionSourceId = useMemo(
    () => resolveRevisionSourceId(selectedSourceId, skeleton.fileName),
    [selectedSourceId, skeleton.fileName]
  );

  const currentTargetKey = useMemo(
    () => buildTextbookTargetKey(activeChapter?.title, activeLesson?.title, activePattern?.name),
    [activeChapter?.title, activeLesson?.title, activePattern?.name]
  );

  const activeRevisionMap = useMemo(() => indexRevisionsByTarget(activeRevisions), [activeRevisions]);
  const myDraftMap = useMemo(() => indexRevisionsByTarget(myDrafts), [myDrafts]);
  const activeRevisionForTarget = activeRevisionMap.get(currentTargetKey) || null;
  const myDraftForTarget = isReadOnly ? (myDraftMap.get(currentTargetKey) || null) : null;

  const revisionResolution = useMemo(
    () => resolveEffectiveRevisionContent({
      baseTheory: displayedTheoryContent,
      baseMethod: activePatternMethod,
      baseExercises: activePatternExercises,
      activeRevision: activeRevisionForTarget,
      myDraftRevision: myDraftForTarget,
      previewMyDraft: isReadOnly && previewMyDraft
    }),
    [displayedTheoryContent, activePatternMethod, activePatternExercises, activeRevisionForTarget, myDraftForTarget, isReadOnly, previewMyDraft]
  );

  const effectiveTheoryContent = revisionResolution.theoryContent;
  const effectiveMethodContent = revisionResolution.methodContent;
  const effectivePatternExercises = revisionResolution.exercises;
  const officialTheoryContent = revisionResolution.officialTheory;
  const officialMethodContent = revisionResolution.officialMethod;
  const officialPatternExercises = revisionResolution.officialExercises;
  const activeVersionNumber = revisionResolution.activeVersionNumber;
  const isShowingDraftPreview = revisionResolution.isShowingDraftPreview;

  // Danh sách bài tập hiệu lực cho cả bài học (áp dụng phiên bản đã duyệt / bản nháp xem trước cho từng dạng)
  const effectiveLessonExercises = useMemo(() => {
    if (!activeLesson) return [];
    const list = [];
    (activeLesson.patterns || []).filter(p => !isNonPedagogical(p.name)).forEach((pat) => {
      if (activePattern && pat.name === activePattern.name) {
        list.push(...effectivePatternExercises.map(ex => ({ ...ex, patternName: ex.patternName || pat.name })));
        return;
      }
      const pKey = buildTextbookTargetKey(activeChapter?.title, activeLesson?.title, pat.name);
      const rev = activeRevisionMap.get(pKey);
      if (rev && String(rev.status || '').toUpperCase() === 'APPROVED' && rev.isActive !== false && hasExerciseRevisionPayload(rev)) {
        list.push(...parseRevisionExercises(rev.proposedExercisesJson).map(ex => ({ ...ex, patternName: ex.patternName || pat.name })));
      } else {
        list.push(...mergeExercisesWithDb(activeLesson, pat));
      }
    });
    return list;
  }, [activeLesson, activeChapter, activePattern, effectivePatternExercises, activeRevisionMap, dbQuestionsBySkill, skillLookupMap]);

  // Danh sách bài tập thực tế hiển thị theo bộ lọc (đã overlay revision đã duyệt / bản nháp xem trước)
  const displayedExercises = useMemo(() => {
    const base = exerciseFilterScope === 'pattern' ? effectivePatternExercises : effectiveLessonExercises;
    if (!selectedBloomFilter || selectedBloomFilter === 0) return base;
    return base.filter(ex => (ex.bloomLevel || 2) === selectedBloomFilter);
  }, [exerciseFilterScope, effectiveLessonExercises, effectivePatternExercises, selectedBloomFilter]);

  const loadRevisionsForSource = async (revSid = revisionSourceId, qStatus = queueFilter) => {
    if (!revSid) return;
    setLoadingRevisions(true);
    try {
      const [activeRes, roleRes] = await Promise.all([
        contentService.getActiveTextbookRevisions(revSid).catch(() => []),
        isReadOnly
          ? contentService.getMyTextbookDrafts(revSid).catch(() => [])
          : contentService.getTextbookRevisionQueue(revSid, qStatus).catch(() => [])
      ]);
      setActiveRevisions(Array.isArray(activeRes) ? activeRes : []);
      if (isReadOnly) {
        setMyDrafts(Array.isArray(roleRes) ? roleRes : []);
      } else {
        setRevisionQueue(Array.isArray(roleRes) ? roleRes : []);
      }
    } finally {
      setLoadingRevisions(false);
    }
  };

  useEffect(() => {
    loadRevisionsForSource(revisionSourceId, queueFilter);
  }, [revisionSourceId, queueFilter, isReadOnly]);

  const loadHistoryForCurrentTarget = async () => {
    if (!revisionSourceId || !currentTargetKey) {
      setRevisionHistory([]);
      return;
    }
    try {
      const list = await contentService.getTextbookRevisionHistory(revisionSourceId, currentTargetKey);
      setRevisionHistory(Array.isArray(list) ? list : []);
    } catch {
      setRevisionHistory([]);
    }
  };

  useEffect(() => {
    if (revisionModalOpen && revisionModalTab === 'history') {
      loadHistoryForCurrentTarget();
    }
  }, [revisionModalOpen, revisionModalTab, revisionSourceId, currentTargetKey]);

  useEffect(() => {
    setIsEditingTheory(false);
    setIsEditingMethod(false);
    setPreviewMyDraft(false);
    setDraftChangeSummary('');
  }, [selectedChapterIdx, selectedLessonIdx, selectedPatternIdx]);

  // Tải danh sách nguồn SGK từ CSDL Supabase (hiển thị tức thì từ localStorage/cache lần đầu, đồng bộ nền từ API)
  const loadIngestedSources = async (forceRefresh = false) => {
    const applySourceList = async (list) => {
      setIngestedSources(list);

      const savedLatest = getSavedTextbookData(selectedSourceIdRef.current, skeletonRef.current?.fileName)
        || getSavedTextbookData();

      const currentSidValid = selectedSourceIdRef.current && list.some(s => s.sourceId === selectedSourceIdRef.current);
      const savedSidValid = savedLatest?.sourceId && list.some(s => s.sourceId === savedLatest.sourceId);
      const savedFileMatch = !savedSidValid && savedLatest?.fileName
        ? list.find(s => s.fileName && s.fileName.toLowerCase().trim() === savedLatest.fileName.toLowerCase().trim())
        : null;

      // Nếu người dùng mới parse Bước 1 & đã lưu (chưa nạp Bước 2 vào DB): giữ nguyên bản đã lưu thay vì nhảy về sách khác
      if (!currentSidValid && !savedSidValid && !savedFileMatch && savedLatest?.skeleton?.hasUserSavedStructure && savedLatest.skeleton.chapters?.length > 0) {
        selectedSourceIdRef.current = '';
        setSelectedSourceId('');
        return;
      }

      const sidToLoad = currentSidValid
        ? selectedSourceIdRef.current
        : (savedSidValid
            ? savedLatest.sourceId
            : (savedFileMatch?.sourceId || list[0]?.sourceId));

      if (sidToLoad) {
        selectedSourceIdRef.current = sidToLoad;
        setSelectedSourceId(sidToLoad);
        await handleSelectSource(sidToLoad, list);
      }
    };

    try {
      if (!forceRefresh && TEXTBOOK_SOURCES_CACHE && Date.now() - TEXTBOOK_SOURCES_CACHE.ts < SGK_CACHE_TTL_MS) {
        await applySourceList(TEXTBOOK_SOURCES_CACHE.list);
        return;
      }

      // Cold load: hiển thị ngay danh sách sách đã lưu từ phiên trước (nếu có) trước khi gọi mạng
      const persisted = !forceRefresh ? readPersistedSourcesList() : null;
      if (persisted) {
        setIngestedSources(persisted);
        const initialSid = selectedSourceIdRef.current || persisted[0]?.sourceId;
        if (initialSid && persisted.some((s) => s.sourceId === initialSid)) {
          void handleSelectSource(initialSid, persisted);
        }
      }

      const res = await aiService.getIngestedTextbooks();
      const list = res?.sources || [];
      TEXTBOOK_SOURCES_CACHE = { list, ts: Date.now() };
      writePersistedSourcesList(list);
      if (!persisted || list.length !== persisted.length || !selectedSourceIdRef.current) {
        await applySourceList(list);
      } else {
        setIngestedSources(list);
      }
    } catch (err) {
      console.warn('Lỗi tải danh sách SGK:', err);
    }
  };

  useEffect(() => {
    loadIngestedSources();
  }, []);

  const handleSelectSource = async (sourceId, sourceList = ingestedSources) => {
    if (!sourceId) {
      selectedSourceIdRef.current = '';
      setSelectedSourceId('');
      setSkeleton(prev => ({ ...prev, fileName: '', totalPages: 0, chapters: [] }));
      return;
    }
    const found = sourceList.find(s => s.sourceId === sourceId);
    if (!found) return;

    selectedSourceIdRef.current = sourceId;
    setSelectedSourceId(sourceId);
    saveStoredTextbookContext({ selectedSourceId: sourceId, fileName: found.fileName });

    try {
      // 0. Hiển thị tức thì từ dữ liệu thật đã lưu trước đó trong Persistent Storage (tuyệt đối không hiển thị mock/preset giả)
      const cachedData = getSavedTextbookData(sourceId, found.fileName);
      if (cachedData?.skeleton?.chapters?.length > 0) {
        setSkeleton(prev => {
          const next = {
            ...prev,
            ...cachedData.skeleton,
            fileName: found.fileName || cachedData.skeleton.fileName || prev.fileName
          };
          skeletonRef.current = next;
          return next;
        });
      }

      const savedPatternData = new Map();
      if (cachedData?.skeleton?.chapters) {
        cachedData.skeleton.chapters.forEach(ch => {
          (ch.lessons || []).forEach(les => {
            (les.patterns || []).forEach(pat => {
              const pKey = `${cleanPrefix(les.title, 'lesson').toLowerCase()}__${cleanPrefix(pat.name, 'pattern').toLowerCase()}`;
              savedPatternData.set(pKey, {
                bloomLevel: pat.bloomLevel,
                exercises: pat.exercises || []
              });
            });
          });
        });
      }

      const cachedChunksEntry = TEXTBOOK_CHUNKS_CACHE.get(sourceId);
      let chunks;
      if (cachedChunksEntry && Date.now() - cachedChunksEntry.ts < SGK_CACHE_TTL_MS) {
        chunks = cachedChunksEntry.chunks;
      } else {
        const res = await aiService.getTextbookChunks(sourceId);
        chunks = res?.chunks || [];
        TEXTBOOK_CHUNKS_CACHE.set(sourceId, { chunks, ts: Date.now() });
      }
      setSourceChunks(chunks);

      // Nhận diện chương & bài học từ chunks (lọc sạch 100% bìa sách, trang trắng, N/A)
      const chapterMap = new Map();
      chunks.forEach(chunk => {
        const sType = (chunk.sectionType || '').toUpperCase();
        if (sType === 'COVER' || sType === 'PREFACE' || sType === 'INDEX') return;

        const rawCName = chunk.chapterName?.trim() || '';
        const rawLName = chunk.lessonName?.trim() || '';
        const rawPName = chunk.patternName?.trim() || '';

        // Bỏ qua nếu cả bài học và dạng bài đều là nhãn phi sư phạm
        if (isNonPedagogical(rawLName) && (isNonPedagogical(rawPName) || !rawPName)) return;

        const cName = !isNonPedagogical(rawCName) && rawCName ? rawCName : 'Chủ đề 1: Kiến thức trọng tâm';
        const lName = !isNonPedagogical(rawLName) && rawLName ? rawLName : '';

        if (!lName) return;

        if (!chapterMap.has(cName)) {
          chapterMap.set(cName, new Map());
        }
        const lessonMap = chapterMap.get(cName);
        if (!lessonMap.has(lName)) {
          lessonMap.set(lName, {
            lessonNumber: lessonMap.size + 1,
            title: lName,
            status: 'ACCEPTED',
            pageStart: chunk.pageNumber,
            pageEnd: chunk.pageNumber,
            keyFormulas: [],
            patterns: []
          });
        }
        const lesObj = lessonMap.get(lName);
        if (chunk.pageNumber < lesObj.pageStart) lesObj.pageStart = chunk.pageNumber;
        if (chunk.pageNumber > lesObj.pageEnd) lesObj.pageEnd = chunk.pageNumber;

        // Chỉ nạp dạng bài sư phạm
        if (rawPName && !isNonPedagogical(rawPName) && !lesObj.patterns.some(p => p.name === rawPName)) {
          const pKey = `${cleanPrefix(lName, 'lesson').toLowerCase()}__${cleanPrefix(rawPName, 'pattern').toLowerCase()}`;
          const saved = savedPatternData.get(pKey);
          lesObj.patterns.push({
            patternCode: `P${lesObj.patterns.length + 1}`,
            skillId: chunk.skillId || '',
            name: rawPName,
            bloomLevel: saved?.bloomLevel || 2,
            status: 'ACCEPTED',
            description: '',
            method: '',
            exercises: saved?.exercises || []
          });
        }
      });

      const rawChapters = [];
      let chIdx = 1;

      // Tự động nhận diện chuẩn xác Môn học & Khối lớp từ metadata nguồn hoặc tên file
      let targetSub = found.subjectCode;
      let targetG = found.grade;
      const fNameUpper = (found.fileName || '').toUpperCase();
      if (!targetSub || targetSub === 'PHYS') {
        if (fNameUpper.includes('HÓA') || fNameUpper.includes('HOÁ') || fNameUpper.includes('HOA') || fNameUpper.includes('CHEM')) {
          targetSub = 'CHEM';
        } else if (fNameUpper.includes('TOÁN') || fNameUpper.includes('TOAN') || fNameUpper.includes('MATH')) {
          targetSub = 'MATH';
        } else if (fNameUpper.includes('SINH') || fNameUpper.includes('BIO')) {
          targetSub = 'BIO';
        } else if (fNameUpper.includes('VẬT LÍ') || fNameUpper.includes('VẬT LÝ') || fNameUpper.includes('VAT LI') || fNameUpper.includes('VL') || fNameUpper.includes('PHYS')) {
          targetSub = 'PHYS';
        }
      }
      if (!targetG || targetG === 10) {
        if (fNameUpper.includes('12') || fNameUpper.includes('L12')) targetG = 12;
        else if (fNameUpper.includes('11') || fNameUpper.includes('L11')) targetG = 11;
        else if (fNameUpper.includes('10') || fNameUpper.includes('L10')) targetG = 10;
      }

      const subNameMap = {
        'CHEM': 'Hóa học',
        'MATH': 'Toán học',
        'PHYS': 'Vật lí',
        'BIO': 'Sinh học'
      };
      const targetSubName = subNameMap[targetSub] || found.subjectName || skeleton.subjectName;
      const preset = getGdptPreset(targetSub, targetG);

      chapterMap.forEach((lessonMap, cName) => {
        const lessons = Array.from(lessonMap.values()).filter(l => !isNonPedagogical(l.title));
        if (lessons.length === 0) return;
        const minPage = Math.min(...lessons.map(l => l.pageStart));
        const maxPage = Math.max(...lessons.map(l => l.pageEnd));

        lessons.forEach((les, lIdx) => {
          les.lessonNumber = lIdx + 1;
          if (!les.keyFormulas || les.keyFormulas.length === 0) {
            const cleanedLesTitle = cleanPrefix(les.title, 'lesson').toLowerCase();
            let matchedLessonPreset = null;
            if (preset?.chapters) {
              for (const pCh of preset.chapters) {
                const pLes = (pCh.lessons || []).find(pl => {
                  const plClean = cleanPrefix(pl.title, 'lesson').toLowerCase();
                  return cleanedLesTitle.includes(plClean) || plClean.includes(cleanedLesTitle);
                });
                if (pLes) {
                  matchedLessonPreset = pLes;
                  break;
                }
              }
            }

            if (!les.keyFormulas || les.keyFormulas.length === 0) {
              let matchedFormulas = matchedLessonPreset?.keyFormulas || [];
              if (matchedFormulas.length === 0 && (targetSub === 'PHYS' || targetSub === 'Vật lí')) {
                matchedFormulas = ['v = \\frac{s}{t}', 'a = \\frac{\\Delta v}{\\Delta t}', 'F = m \\cdot a'];
              }
              les.keyFormulas = matchedFormulas;
            }

            // Nạp và đa dạng hóa dạng bài (Bloom L1 - L4) từ preset nếu bài học chỉ có <= 1 dạng chung chung
            const currentValidPatterns = (les.patterns || []).filter(p => !isNonPedagogical(p.name));
            const isSingleOrGeneric = currentValidPatterns.length <= 1 && (
              currentValidPatterns.length === 0 ||
              currentValidPatterns[0].name.toLowerCase().includes('kiến thức') ||
              currentValidPatterns[0].name.toLowerCase().includes('cốt lõi') ||
              currentValidPatterns[0].name.toLowerCase().includes('trọng tâm') ||
              currentValidPatterns[0].name.toLowerCase().includes('dạng 1')
            );

            if (isSingleOrGeneric && matchedLessonPreset?.patterns?.length > 0) {
              const existingExercises = currentValidPatterns[0]?.exercises || [];
              les.patterns = matchedLessonPreset.patterns.map((presetPat, pIdx) => {
                const pKey = `${cleanPrefix(les.title, 'lesson').toLowerCase()}__${cleanPrefix(presetPat.name, 'pattern').toLowerCase()}`;
                const saved = savedPatternData.get(pKey);
                return {
                  ...presetPat,
                  patternCode: `P${pIdx + 1}`,
                  status: 'ACCEPTED',
                  bloomLevel: saved?.bloomLevel || presetPat.bloomLevel || 2,
                  exercises: saved?.exercises || (pIdx === 0 && existingExercises.length > 0 ? existingExercises : (presetPat.exercises || []))
                };
              });
            } else if (les.patterns?.length > 0) {
              const allSameL2 = les.patterns.every(p => !p.bloomLevel || p.bloomLevel === 2);
              les.patterns = les.patterns.map((p, pIdx) => {
                const pKey = `${cleanPrefix(les.title, 'lesson').toLowerCase()}__${cleanPrefix(p.name, 'pattern').toLowerCase()}`;
                const saved = savedPatternData.get(pKey);
                return {
                  ...p,
                  patternCode: `P${pIdx + 1}`,
                  bloomLevel: saved?.bloomLevel || (allSameL2 ? Math.min(4, Math.max(1, pIdx + 1)) : (p.bloomLevel || 2)),
                  exercises: saved?.exercises || p.exercises || []
                };
              });
            }
          }

          // Gán lý thuyết thuần & công thức KaTeX từ Vector Chunks thực tế hoặc bộ chuẩn sư phạm (loại bỏ hoàn toàn generic placeholder)
          const chunksOfLesson = getChunksForLesson(les, chunks, targetSub);
          if (!les.keyFormulas || les.keyFormulas.length === 0) {
            const extractedFormulas = extractKeyFormulasFromChunks(chunksOfLesson);
            if (extractedFormulas.length > 0) {
              les.keyFormulas = extractedFormulas;
            }
          }
          let synTheory = '';
          if (chunksOfLesson.length > 0) {
            synTheory = buildTheoryFromChunks(chunksOfLesson, les.title, targetSub);
          }
          if (!synTheory || isGenericPlaceholder(synTheory)) {
            synTheory = getDefaultLessonTheory(targetSub, targetG, les.title) || '';
          }
          les.theory = synTheory;
        });

        rawChapters.push({
          chapterNumber: chIdx,
          title: cName,
          status: 'ACCEPTED',
          pageStart: minPage,
          pageEnd: maxPage,
          lessons
        });
        chIdx++;
      });

      // Sắp xếp các chương tuần tự theo số trang tăng dần (khắc phục xáo trộn thứ tự chương)
      rawChapters.sort((a, b) => (a.pageStart || 0) - (b.pageStart || 0));
      rawChapters.forEach((ch, idx) => {
        ch.chapterNumber = idx + 1;
      });

      const detectedChapters = filterPedagogicalChapters(rawChapters);

      const fallbackChapters = (preset?.chapters || []).map(ch => ({
        ...ch,
        lessons: (ch.lessons || []).map(les => ({
          ...les,
          patterns: (les.patterns || []).map(pat => {
            const pKey = `${cleanPrefix(les.title, 'lesson').toLowerCase()}__${cleanPrefix(pat.name, 'pattern').toLowerCase()}`;
            const saved = savedPatternData.get(pKey);
            return {
              ...pat,
              bloomLevel: saved?.bloomLevel || pat.bloomLevel || 2,
              exercises: saved?.exercises || pat.exercises || []
            };
          })
        }))
      }));

      const finalChapters = resolvePersistedChapters(detectedChapters, cachedData, fallbackChapters);

      setSkeleton(prev => {
        const next = {
          ...prev,
          fileName: found.fileName,
          subjectCode: targetSub,
          subjectName: targetSubName,
          grade: targetG,
          bookEdition: found.bookEdition || cachedData?.skeleton?.bookEdition || prev.bookEdition,
          totalPages: found.totalPages || cachedData?.skeleton?.totalPages || prev.totalPages,
          hasUserSavedStructure: Boolean(cachedData?.skeleton?.hasUserSavedStructure),
          chapters: finalChapters.length > 0 ? finalChapters : prev.chapters
        };
        skeletonRef.current = next;
        return next;
      });

      saveStoredTextbookContext({
        selectedSourceId: sourceId,
        fileName: found.fileName,
        subjectCode: targetSub,
        subjectName: targetSubName,
        grade: targetG
      });

      setSelectedChapterIdx(0);
      setSelectedLessonIdx(0);
      setSelectedPatternIdx(0);
    } catch (err) {
      console.warn('Lỗi lấy chunks:', err);
    }
  };

  const updateLesson = (updater) => {
    // Giảng viên không được phép ghi đè trực tiếp vào bản SGK chính thức / cache dùng chung
    if (isReadOnly || isLocked || !activeChapter || !activeLesson) return;
    setSkeleton(prev => {
      const chapters = prev.chapters.map(ch => {
        if (ch.chapterNumber !== activeChapter.chapterNumber && ch.title !== activeChapter.title) {
          return ch;
        }
        const lessons = (ch.lessons || []).map(les => {
          if (les.lessonNumber !== activeLesson.lessonNumber && les.title !== activeLesson.title) {
            return les;
          }
          return updater({ ...les });
        });
        return { ...ch, lessons };
      });
      const next = { ...prev, chapters };
      skeletonRef.current = next;
      saveTextbookData({
        sourceId: selectedSourceId,
        fileName: next.fileName,
        skeleton: next
      });
      return next;
    });
  };

  const toggleLessonStatus = (targetLesson) => {
    updateLesson(les => ({
      ...les,
      status: les.status === 'ACCEPTED' ? 'PENDING_REVIEW' : 'ACCEPTED'
    }));
    toast.success('Đã cập nhật trạng thái kiểm duyệt Bài học!');
  };

  const handleAddNewChapter = () => {
    setSkeleton(prev => {
      const nextNum = (prev.chapters || []).length + 1;
      return {
        ...prev,
        chapters: [
          ...(prev.chapters || []),
          {
            chapterNumber: nextNum,
            title: `Chương ${nextNum}: Tiêu đề chương mới`,
            status: 'ACCEPTED',
            pageStart: 1,
            pageEnd: 20,
            lessons: [
              {
                lessonNumber: 1,
                title: 'Bài 1: Bài học trọng tâm',
                status: 'ACCEPTED',
                pageStart: 1,
                pageEnd: 15,
                theory: '',
                keyFormulas: [],
                patterns: [
                  {
                    patternCode: 'P1',
                    name: 'Dạng 1: Dạng bài cơ bản',
                    bloomLevel: 2,
                    status: 'ACCEPTED',
                    description: 'Mô tả dạng bài',
                    method: 'Phương pháp giải',
                    exercises: []
                  }
                ]
              }
            ]
          }
        ]
      };
    });
    toast.success('Đã thêm Chương mới vào cây thư mục!');
  };

  const handleAddNewLessonToChapter = (cIdx) => {
    setSkeleton(prev => {
      const chapters = [...prev.chapters];
      const ch = { ...chapters[cIdx] };
      const nextNum = (ch.lessons || []).length + 1;
      ch.lessons = [
        ...(ch.lessons || []),
        {
          lessonNumber: nextNum,
          title: `Bài ${nextNum}: Tiêu đề bài học mới`,
          status: 'ACCEPTED',
          pageStart: ch.pageStart || 1,
          pageEnd: (ch.pageStart || 1) + 10,
          theory: '',
          keyFormulas: [],
          patterns: []
        }
      ];
      chapters[cIdx] = ch;
      return { ...prev, chapters };
    });
    setExpandedChapters(prev => ({ ...prev, [cIdx]: true }));
    toast.success('Đã thêm Bài học mới vào chương!');
  };

  const handleAddNewPatternToLesson = (cIdx, lIdx) => {
    setSkeleton(prev => {
      const chapters = [...prev.chapters];
      const ch = { ...chapters[cIdx] };
      const lessons = [...ch.lessons];
      const les = { ...lessons[lIdx] };
      const nextNum = (les.patterns || []).length + 1;
      les.patterns = [
        ...(les.patterns || []),
        {
          patternCode: `P${nextNum}`,
          name: `Dạng ${nextNum}: Dạng bài mới`,
          bloomLevel: 2,
          status: 'ACCEPTED',
          description: 'Mô tả dạng bài',
          method: 'Phương pháp giải',
          exercises: []
        }
      ];
      lessons[lIdx] = les;
      ch.lessons = lessons;
      chapters[cIdx] = ch;
      return { ...prev, chapters };
    });
    setExpandedLessons(prev => ({ ...prev, [`${cIdx}_${lIdx}`]: true }));
    toast.success('Đã thêm Dạng bài mới vào bài học!');
  };

  const handleAiEnrichTheory = async (targetPatIdx = selectedPatternIdx) => {
    if (!activeLesson) return;
    setEnrichingKnowledge(true);
    const targetPattern = validPatterns[targetPatIdx] || activePattern;
    const patClean = cleanPrefix(targetPattern?.name || 'Trọng tâm bài học', 'pattern');
    const lesClean = cleanPrefix(activeLesson.title, 'lesson');

    toast.info(`✨ AI đang phân tích và mở rộng kiến thức lý thuyết & phương pháp cho "${patClean}"...`);
    try {
      let enriched = null;
      try {
        enriched = await aiService.analyzePatternWithAi({
          patternName: targetPattern?.name || `Toàn bộ lý thuyết bài học ${activeLesson.title}`,
          lessonName: activeLesson.title,
          domainName: `${skeleton.subjectName} Lớp ${skeleton.grade}`,
          context: (activeLesson.keyFormulas || []).join('\n')
        });
      } catch (apiErr) {
        console.warn('API call failed or offline, applying intelligent pedagogical synthesis fallback:', apiErr);
      }

      // Tạo nội dung lý thuyết và phương pháp giải chuẩn sư phạm GDPT 2018
      const theoryRecap = enriched?.theory_recap || `### 1. Khái Niệm & Định Lý Trọng Tâm (${patClean})
- **Khái niệm bản chất**: Phân tích cốt lõi của dạng bài "${patClean}" thuộc bài học **${lesClean}** (${skeleton.subjectName} Lớp ${skeleton.grade}).
- **Định luật & Hệ thức**: Vận dụng chuẩn xác các tiên đề, định nghĩa và công thức toán học/khoa học tự nhiên theo chương trình GDPT 2018.
- **Phạm vi áp dụng**: Nhận diện dấu hiệu đặc trưng trong đề thi đánh giá năng lực V-ACT và các kỳ thi chuẩn hóa.`;

      const solutionMethod = enriched?.solution_method || `### 2. Phương Pháp Giải & Các Bước Vận Dụng Chuẩn Mực
- **Bước 1 (Nhận dạng & Phân tích)**: Đọc kỹ đề bài, xác định từ khóa đặc trưng của dạng "${patClean}", phân loại dữ kiện đề bài cho và yêu cầu cần tìm.
- **Bước 2 (Lựa chọn công thức)**: Thiết lập mối liên hệ giữa các đại lượng bằng các công thức và định luật trọng tâm của bài học.
- **Bước 3 (Thực hiện biến đổi)**: Triển khai các bước tính toán, biến đổi đại số hoặc phân tích đồ thị/bảng số liệu một cách khoa học.
- **Bước 4 (Biện luận & Kết luận)**: Đối chiếu với điều kiện bài toán, loại trừ các bẫy thường gặp và chọn đáp án chính xác.`;

      updateLesson(les => {
        const patterns = [...(les.patterns || [])];
        if (targetPattern && patterns[targetPatIdx]) {
          patterns[targetPatIdx] = {
            ...patterns[targetPatIdx],
            theoryRecap: enriched?.theory_recap || theoryRecap,
            description: enriched?.theory_recap || theoryRecap,
            method: enriched?.solution_method || solutionMethod,
            solutionMethod: enriched?.solution_method || solutionMethod,
            bloomLevel: enriched?.bloom_level || patterns[targetPatIdx].bloomLevel || 2,
            status: 'ACCEPTED',
            isEdited: true
          };
        }
        return {
          ...les,
          theory: les.theory ? `${les.theory}\n\n---\n\n${theoryRecap}` : theoryRecap,
          patterns,
          status: 'ACCEPTED',
          isEdited: true
        };
      });

      toast.success(`✨ Đã mở rộng lý thuyết & phương pháp giải cho Dạng "${patClean}"!`);
    } catch (err) {
      toast.error('Lỗi khi mở rộng nội dung AI: ' + (err?.message || 'Có lỗi xảy ra'));
    } finally {
      setEnrichingKnowledge(false);
    }
  };

  const resolveCallerDisplayName = () => {
    const user = tokenStorage.getUser();
    return user?.fullName || user?.name || user?.displayName || user?.email || (isReadOnly ? 'Giảng viên' : 'Giám đốc Học thuật');
  };

  const handleSaveTeacherDraft = async (section, submitForReview = false) => {
    if (!activeLesson) return;
    setSavingDraft(true);
    try {
      const isTheorySection = section === 'THEORY';
      const draftPayload = {
        sourceId: revisionSourceId,
        fileName: skeleton.fileName || '',
        subjectCode: skeleton.subjectCode || 'PHYS',
        grade: Number(skeleton.grade || 12),
        chapterTitle: activeChapter?.title || '',
        lessonTitle: activeLesson?.title || '',
        patternName: activePattern?.name || '',
        targetKey: currentTargetKey,
        skillId: normalizeNullableGuid(resolvePatternSkillId(activeLesson, activePattern)),
        targetSection: section,
        originalTheory: officialTheoryContent,
        originalMethod: officialMethodContent,
        proposedTheory: isTheorySection ? editedTheory : (myDraftForTarget?.proposedTheory || officialTheoryContent),
        proposedMethod: !isTheorySection ? editedMethod : (myDraftForTarget?.proposedMethod || officialMethodContent),
        changeSummary: draftChangeSummary.trim() || (isTheorySection ? 'Đề xuất chỉnh sửa lý thuyết & công thức' : 'Đề xuất chỉnh sửa ví dụ & phương pháp'),
        submitForReview,
        draftRevisionId: normalizeNullableGuid(myDraftForTarget?.revisionId),
        teacherName: resolveCallerDisplayName()
      };

      const saved = await contentService.saveTextbookDraft(draftPayload);
      await loadRevisionsForSource(revisionSourceId, queueFilter);
      if (isTheorySection) setIsEditingTheory(false);
      else setIsEditingMethod(false);
      setPreviewMyDraft(true);
      toast.success(
        submitForReview
          ? 'Đã gửi bản đề xuất tới Giám đốc Học thuật! Bản SGK chính thức vẫn được giữ nguyên cho tới khi được duyệt.'
          : `Đã lưu bản nháp riêng (${saved?.status || 'DRAFT'}). Chỉ bạn nhìn thấy bản nháp này.`
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể lưu bản nháp chỉnh sửa.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmitDraftFromModal = async (rev) => {
    if (!rev?.revisionId) return;
    setRevisionActionBusyId(rev.revisionId);
    try {
      await contentService.submitTextbookRevision(rev.revisionId, rev.changeSummary || null);
      await loadRevisionsForSource(revisionSourceId, queueFilter);
      toast.success('Đã gửi bản nháp lên Giám đốc Học thuật duyệt!');
    } catch (err) {
      toast.error(err?.message || 'Không thể gửi đề xuất duyệt.');
    } finally {
      setRevisionActionBusyId('');
    }
  };

  const openTeacherRevisionStudio = (section = 'theory') => {
    if (!activeLesson) return;
    const normalizedSection = section === 'method' || section === 'questions' ? section : 'theory';
    setTeacherStudioState({ open: true, initialSection: normalizedSection });
  };

  const handleSaveTeacherStudioDraft = async ({
    theoryRecap = '',
    solutionMethod = '',
    exercises = [],
    changeSummary = '',
    submitForReview = false
  }) => {
    if (!activeLesson) return;
    setSavingDraft(true);
    try {
      const draftPayload = {
        sourceId: revisionSourceId,
        fileName: skeleton.fileName || '',
        subjectCode: skeleton.subjectCode || 'PHYS',
        grade: Number(skeleton.grade || 12),
        chapterTitle: activeChapter?.title || '',
        lessonTitle: activeLesson?.title || '',
        patternName: activePattern?.name || '',
        targetKey: currentTargetKey,
        skillId: normalizeNullableGuid(resolvePatternSkillId(activeLesson, activePattern)),
        targetSection: 'ALL',
        originalTheory: officialTheoryContent,
        originalMethod: officialMethodContent,
        originalExercisesJson: serializeRevisionExercises(officialPatternExercises),
        proposedTheory: theoryRecap,
        proposedMethod: solutionMethod,
        proposedExercisesJson: serializeRevisionExercises(exercises),
        changeSummary: String(changeSummary || '').trim() || 'Đề xuất chỉnh sửa SGK qua Studio (Lý thuyết, Ví dụ & Câu hỏi)',
        submitForReview: Boolean(submitForReview),
        draftRevisionId: normalizeNullableGuid(myDraftForTarget?.revisionId),
        teacherName: resolveCallerDisplayName()
      };

      const saved = await contentService.saveTextbookDraft(draftPayload);
      await loadRevisionsForSource(revisionSourceId, queueFilter);
      setTeacherStudioState(prev => ({ ...prev, open: false }));
      setPreviewMyDraft(true);
      toast.success(
        submitForReview
          ? 'Đã gửi bản đề xuất đầy đủ 3 phần tới Giám đốc Học thuật! Bản SGK chính thức vẫn được giữ nguyên cho tới khi được duyệt.'
          : `Đã lưu bản nháp Studio (${saved?.status || 'DRAFT'}). Bạn có thể xem trước hoặc gửi GĐ Học thuật duyệt bất cứ lúc nào.`
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể lưu bản nháp chỉnh sửa từ Studio.');
      throw err;
    } finally {
      setSavingDraft(false);
    }
  };

  const handleEditDraftInEditor = (rev, preferredSection = 'THEORY') => {
    setRevisionModalOpen(false);
    if (isReadOnly) {
      const targetSec = preferredSection === 'METHOD'
        ? 'method'
        : preferredSection === 'EXERCISES'
        ? 'questions'
        : 'theory';
      openTeacherRevisionStudio(targetSec);
      return;
    }
    if (preferredSection === 'METHOD') {
      setIsDetailScreenOpen(true);
      setActiveContentTab('method');
      setEditedMethod(rev?.proposedMethod || officialMethodContent || '');
      setDraftChangeSummary(rev?.changeSummary || '');
      setIsEditingMethod(true);
    } else {
      setIsDetailScreenOpen(true);
      setActiveContentTab('theory');
      setEditedTheory(rev?.proposedTheory || officialTheoryContent || '');
      setDraftChangeSummary(rev?.changeSummary || '');
      setIsEditingTheory(true);
    }
  };

  const handleReviewRevision = async (rev, decision, notes) => {
    if (!rev?.revisionId || isReadOnly) return;
    if (decision === 'REJECTED' && !String(notes || '').trim()) {
      toast.error('Vui lòng nhập ghi chú phản hồi khi từ chối đề xuất.');
      return;
    }
    setRevisionActionBusyId(rev.revisionId);
    try {
      const reviewed = await contentService.reviewTextbookRevision(rev.revisionId, {
        decision,
        reviewNotes: String(notes || '').trim() || null,
        directorName: resolveCallerDisplayName()
      });
      await Promise.all([
        loadRevisionsForSource(revisionSourceId, queueFilter),
        loadHistoryForCurrentTarget()
      ]);
      toast.success(
        decision === 'APPROVED'
          ? `Đã phê duyệt phiên bản v${reviewed?.versionNumber || 1}! Phiên bản trước đó vẫn được lưu trữ trong Lịch sử (ARCHIVED).`
          : 'Đã từ chối đề xuất và gửi phản hồi cho Giảng viên.'
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể xử lý phê duyệt đề xuất.');
    } finally {
      setRevisionActionBusyId('');
    }
  };

  const handleRollbackRevision = async (rev, useOriginalSnapshot = false, reason = '') => {
    if (!rev?.revisionId || isReadOnly) return;
    setRevisionActionBusyId(rev.revisionId);
    try {
      const rolled = await contentService.rollbackTextbookRevision(rev.revisionId, {
        reason: String(reason || '').trim() || null,
        useOriginalSnapshot,
        directorName: resolveCallerDisplayName()
      });
      await Promise.all([
        loadRevisionsForSource(revisionSourceId, queueFilter),
        loadHistoryForCurrentTarget()
      ]);
      toast.success(
        `Đã khôi phục thành phiên bản v${rolled?.versionNumber || 1}. Bản trước đó đã được lưu an toàn vào kho ARCHIVED.`
      );
    } catch (err) {
      toast.error(err?.message || 'Không thể khôi phục phiên bản.');
    } finally {
      setRevisionActionBusyId('');
    }
  };

  const handleSaveTheory = () => {
    if (isReadOnly) {
      handleSaveTeacherDraft('THEORY', false);
      return;
    }
    updateLesson(les => {
      const patterns = [...(les.patterns || [])];
      if (activePattern && patterns[selectedPatternIdx]) {
        patterns[selectedPatternIdx] = {
          ...patterns[selectedPatternIdx],
          theoryRecap: editedTheory,
          description: editedTheory,
          isEdited: true
        };
      }
      return {
        ...les,
        theory: editedTheory,
        patterns,
        isEdited: true
      };
    });
    setIsEditingTheory(false);
    toast.success('Đã lưu nội dung lý thuyết thành công!');
  };

  const handleSaveMethod = () => {
    if (isReadOnly) {
      handleSaveTeacherDraft('METHOD', false);
      return;
    }
    if (!activePattern) return;
    updateLesson(les => {
      const patterns = [...(les.patterns || [])];
      if (patterns[selectedPatternIdx]) {
        patterns[selectedPatternIdx] = {
          ...patterns[selectedPatternIdx],
          method: editedMethod,
          solutionMethod: editedMethod,
          isEdited: true
        };
      }
      return {
        ...les,
        patterns,
        isEdited: true
      };
    });
    setIsEditingMethod(false);
    toast.success('Đã lưu phương pháp giải dạng bài thành công!');
  };

  const handleOpenStudio = (pat = activePattern) => {
    saveToStorage(skeleton, selectedSourceId);
    saveStoredTextbookContext({
      selectedSourceId,
      fileName: skeleton.fileName,
      subjectCode: skeleton.subjectCode,
      subjectName: skeleton.subjectName,
      grade: skeleton.grade,
      bookEdition: skeleton.bookEdition,
      selectedChapterIdx,
      selectedLessonIdx,
      selectedPatternIdx,
      activeChapterTitle: activeChapter?.title || '',
      activeLessonTitle: activeLesson?.title || '',
      activePatternName: (pat || activePattern)?.name || '',
      activeTheoryPreview: displayedTheoryContent || '',
      activeMethodPreview: activePatternMethod || ''
    });
    if (onNavigateTab) {
      onNavigateTab('textbook-studio');
    }
  };

  const handleDeleteBook = async () => {
    if (!selectedSourceId) return;
    const bookName = skeleton.fileName || `${skeleton.subjectName} Lớp ${skeleton.grade}`;
    const confirmed = window.confirm(`Bạn có chắc chắn muốn xóa cuốn sách "${bookName}" và toàn bộ ${sourceChunks.length} chunks tri thức khỏi hệ thống? Hành động này không thể hoàn tác.`);
    if (!confirmed) return;

    try {
      await aiService.deleteTextbookSource(selectedSourceId);
      clearSavedTextbookData(selectedSourceId, skeleton.fileName || bookName);
      toast.success(`Đã xóa thành công cuốn sách "${bookName}" và đồng bộ xóa cache Khung chương trình!`);

      const updatedSources = ingestedSources.filter(s => s.sourceId !== selectedSourceId);
      setIngestedSources(updatedSources);

      if (updatedSources.length > 0) {
        setSelectedSourceId(updatedSources[0].sourceId);
        await handleSelectSource(updatedSources[0].sourceId, updatedSources);
      } else {
        setSelectedSourceId('');
        setSourceChunks([]);
        setSkeleton(prev => ({ ...prev, fileName: '', totalPages: 0, chapters: [] }));
      }
    } catch (err) {
      toast.error('Lỗi khi xóa cuốn sách: ' + (err?.response?.data?.message || err.message));
    }
  };

  const handleSyncToCurriculum = async () => {
    if (!skeleton?.chapters || validChapters.length === 0) {
      toast.warning('Chưa có dữ liệu Chương / Bài học SGK để đồng bộ sang Khung Chương Trình!');
      return;
    }
    setSyncingCurriculum(true);
    toast.info(`⏳ Đang đồng bộ ${validChapters.length} Chương SGK "${skeleton.subjectName} Lớp ${skeleton.grade}" sang CSDL Khung Chương Trình...`);
    try {
      await syncTextbookSkeletonToCurriculum({
        skeleton,
        chunks: sourceChunks,
        contentService
      });
      toast.success(`🎉 Đã đồng bộ 100% Lý thuyết, Phương pháp & Câu hỏi SGK sang Khung Chương Trình & Dàn Kiến Thức!`);
    } catch (err) {
      toast.error('Lỗi đồng bộ Khung Chương Trình: ' + (err?.response?.data?.message || err.message));
    } finally {
      setSyncingCurriculum(false);
    }
  };

  const handleResetToStandardGdpt = () => {
    const preset = getGdptPreset(skeleton.subjectCode, skeleton.grade);
    if (!preset || !preset.chapters) {
      toast.error(`Chưa có preset chuẩn GDPT 2018 cho môn ${skeleton.subjectName} Lớp ${skeleton.grade}`);
      return;
    }
    const sanitizedPresetChapters = filterPedagogicalChapters(preset.chapters).map(ch => ({
      ...ch,
      lessons: (ch.lessons || []).map(les => ({
        ...les,
        theory: les.theory || getDefaultLessonTheory(skeleton.subjectCode, skeleton.grade, les.title)
      }))
    }));

    setSkeleton(prev => ({
      ...prev,
      bookEdition: preset.bookEdition || prev.bookEdition,
      chapters: sanitizedPresetChapters
    }));
    setSelectedChapterIdx(0);
    setSelectedLessonIdx(0);
    setSelectedPatternIdx(0);
    toast.success(`Đã chuẩn hóa cây cấu trúc ${preset.subjectName} Lớp ${preset.grade} theo GDPT 2018!`);
  };

  // Tổng số trang và phạm vi trang cho bộ phân trang SGK bóc tách
  const totalBookPages = skeleton.totalPages
    || (ingestedSources.find(s => s.sourceId === selectedSourceId)?.totalPages)
    || 122;

  const minOcrPage = ocrScope === 'lesson' && activeLesson?.pageStart ? activeLesson.pageStart : 1;
  const maxOcrPage = ocrScope === 'lesson' && activeLesson?.pageEnd ? activeLesson.pageEnd : totalBookPages;

  // Nếu sidebar hoặc mục lục đang thu gọn: hiển thị 2 trang; nếu cả 2 đều mở: 1 trang
  const pageSize = (isSidebarCollapsed || isTocCollapsed) ? 2 : 1;
  const safeCurrentPage = Math.min(Math.max(minOcrPage, ocrCurrentPage), maxOcrPage);

  const handlePrevOcrPage = () => {
    setOcrCurrentPage(prev => Math.max(minOcrPage, prev - pageSize));
  };

  const handleNextOcrPage = () => {
    setOcrCurrentPage(prev => Math.min(maxOcrPage - (pageSize - 1), prev + pageSize));
  };

  // Lọc danh sách phiên bản SGK theo đúng Môn học + Khối lớp đang chọn
  const filteredSourcesForSubjectGrade = useMemo(() => {
    const targetSub = normalizeSubjectKey(skeleton.subjectCode);
    const targetGrade = Number(skeleton.grade);
    return (ingestedSources || []).filter(
      (s) => normalizeSubjectKey(s.subjectCode) === targetSub && Number(s.grade) === targetGrade
    );
  }, [ingestedSources, skeleton.subjectCode, skeleton.grade]);

  const handleChangeSubjectOrGrade = async (newSubCode, newGrade) => {
    const normSub = normalizeSubjectKey(newSubCode);
    const numGrade = Number(newGrade);
    const sub = SUBJECT_OPTIONS.find(s => s.code === normSub);
    const newSubName = sub?.name || normSub;

    // Ưu tiên map trực tiếp tới cuốn SGK đã nạp khớp đúng Môn học + Khối lớp
    const matchedBook = (ingestedSources || []).find(
      (s) => normalizeSubjectKey(s.subjectCode) === normSub && Number(s.grade) === numGrade
    );

    setSelectedChapterIdx(0);
    setSelectedLessonIdx(0);
    setSelectedPatternIdx(0);

    if (matchedBook) {
      await handleSelectSource(matchedBook.sourceId, ingestedSources);
      return;
    }

    // Nếu chưa có bản nạp DB cho môn/lớp này thì load khung GDPT 2018 mặc định
    selectedSourceIdRef.current = '';
    setSelectedSourceId('');
    setSourceChunks([]);
    const newPreset = getGdptPreset(normSub, numGrade);
    setSkeleton(prev => ({
      ...prev,
      fileName: '',
      subjectCode: normSub,
      subjectName: newSubName,
      grade: numGrade,
      totalPages: 0,
      chapters: (newPreset?.chapters && newPreset.chapters.length > 0) ? newPreset.chapters : []
    }));
  };

  // Thống kê toàn cuốn sách
  const totalLessonsInBook = validChapters.reduce((acc, c) => acc + (c.lessons?.filter(l => !isNonPedagogical(l.title)).length || 0), 0);
  const totalPatternsInBook = validChapters.reduce((acc, c) => acc + (c.lessons?.reduce((lAcc, l) => lAcc + (l.patterns?.filter(p => !isNonPedagogical(p.name)).length || 0), 0) || 0), 0);

  // Render thẻ 1 trang con trong bộ bóc tách SGK
  const renderOcrPageCard = (pageNum) => {
    const pageChunks = (sourceChunks || []).filter(c => Number(c.pageNumber) === pageNum);
    const sTypes = [...new Set(pageChunks.map(c => c.sectionType).filter(Boolean))];

    return (
      <div key={pageNum} className="flex-1 bg-white rounded-xl border-2 border-slate-200 shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] p-4 flex flex-col min-h-[340px]">
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b-2 border-slate-100 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-2xs">
              Trang {pageNum}
            </span>
            <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
              {pageChunks.length} khối nội dung
            </span>
          </div>
          {sTypes.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {sTypes.map((st, i) => (
                <span key={i} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  {st}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 flex-1 overflow-y-auto max-h-[440px] pr-1">
          {pageChunks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <FileText className="w-8 h-8 text-slate-300 mb-2 stroke-[1.5]" />
              <p className="text-xs font-semibold text-slate-600">Trang {pageNum}</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                Trang bài tập, sơ đồ hình ảnh lớn hoặc chưa có đoạn text bóc tách qua Vision AI.
              </p>
            </div>
          ) : (
            pageChunks.map((chunk, cIdx) => (
              <div key={chunk.chunkId || cIdx} className="p-3 rounded-xl bg-slate-50/80 border-2 border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px] text-slate-500 font-medium">
                  <span className="font-semibold text-slate-700">Đoạn #{chunk.chunkIndex || cIdx + 1}</span>
                  {chunk.patternName && (
                    <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {chunk.patternName}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-800 leading-relaxed overflow-x-auto">
                  <MathText text={chunk.text || chunk.content || ''} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // Dữ liệu lọc & phân trang cho Màn hình 1 (Mục lục Chương) và Tab Câu hỏi
  const normalizedTocQuery = tocSearchQuery.trim().toLowerCase();
  const filteredIndexedChapters = validChapters
    .map((ch, originalIdx) => {
      const lessons = (ch.lessons || [])
        .map((les, lesIdx) => ({ les, lesIdx }))
        .filter(({ les }) => !isNonPedagogical(les.title));

      if (!normalizedTocQuery) {
        return { ch, originalIdx, lessons };
      }

      const matchChap = (ch.title || '').toLowerCase().includes(normalizedTocQuery);
      const matchedLessons = lessons.filter(({ les }) => {
        if ((les.title || '').toLowerCase().includes(normalizedTocQuery)) return true;
        return (les.patterns || [])
          .filter((p) => !isNonPedagogical(p.name))
          .some((p) => (p.name || '').toLowerCase().includes(normalizedTocQuery));
      });

      if (matchChap) return { ch, originalIdx, lessons };
      if (matchedLessons.length > 0) return { ch, originalIdx, lessons: matchedLessons };
      return null;
    })
    .filter(Boolean);

  const totalChapterPages = Math.max(1, Math.ceil(filteredIndexedChapters.length / CHAPTERS_PER_PAGE));
  const safeChapterPage = Math.min(chapterPage, totalChapterPages);
  const chapterStartOffset = (safeChapterPage - 1) * CHAPTERS_PER_PAGE;
  const paginatedChapters = filteredIndexedChapters.slice(chapterStartOffset, chapterStartOffset + CHAPTERS_PER_PAGE);
  const chapterStartIdx = filteredIndexedChapters.length === 0 ? 0 : chapterStartOffset + 1;
  const chapterEndIdx = Math.min(chapterStartOffset + CHAPTERS_PER_PAGE, filteredIndexedChapters.length);

  const totalExercisePages = Math.max(1, Math.ceil(displayedExercises.length / EXERCISES_PER_PAGE));
  const safeExercisePage = Math.min(exercisePage, totalExercisePages);
  const exerciseStartOffset = (safeExercisePage - 1) * EXERCISES_PER_PAGE;
  const paginatedExercises = displayedExercises.slice(exerciseStartOffset, exerciseStartOffset + EXERCISES_PER_PAGE);
  const exerciseStartIdx = displayedExercises.length === 0 ? 0 : exerciseStartOffset + 1;
  const exerciseEndIdx = Math.min(exerciseStartOffset + EXERCISES_PER_PAGE, displayedExercises.length);

  const pendingReviewCount = revisionQueue.filter((q) => q.status === 'PENDING_REVIEW').length;

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 pb-10 text-slate-900 font-sans">
      {isDetailScreenOpen && activeLesson && !isNonPedagogical(activeLesson.title) ? (
        /* =====================================================================
           MÀN HÌNH 2: CHI TIẾT DẠNG BÀI / BÀI HỌC SGK TOÀN CHIỀU NGANG
           ===================================================================== */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setIsDetailScreenOpen(false);
                setIsEditingTheory(false);
                setIsEditingMethod(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300/90 hover:border-slate-400 shadow-[0_4px_12px_-3px_rgba(71,85,105,0.2)] text-slate-700 text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Quay lại mục lục SGK</span>
            </button>

            <div className="flex items-center gap-2 flex-wrap">
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={() => {
                    setRevisionModalTab('my-drafts');
                    setRevisionModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300/90 hover:border-slate-400 shadow-[0_4px_12px_-3px_rgba(71,85,105,0.16)] text-slate-700 text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Đề xuất của tôi ({myDrafts.length})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRevisionModalTab('history');
                    setRevisionModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300/90 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Lịch sử phiên bản</span>
                </button>
              )}
            </div>
          </div>

          {/* THẺ CHI TIẾT CHÍNH (VIỀN 2PX + SHADOW XÁM ĐỒNG BỘ) */}
          <div className="bg-white rounded-2xl border-2 border-slate-300/90 shadow-[0_14px_36px_-8px_rgba(71,85,105,0.26),0_6px_16px_-4px_rgba(71,85,105,0.16)] overflow-hidden">
            {/* HEADER DẠNG BÀI */}
            <div className="px-5 sm:px-6 py-4 border-b-2 border-slate-200 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5 flex-wrap text-xs font-medium text-slate-500">
                  <span className="truncate max-w-[260px]">
                    {cleanPrefix(activeChapter?.title, 'chapter') || activeChapter?.title}
                  </span>
                  <span className="text-slate-300">/</span>
                  <span className="text-slate-700 font-semibold truncate max-w-[260px]">
                    {cleanPrefix(activeLesson?.title, 'lesson') || activeLesson?.title}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="tabular-nums">Trang {activeLesson.pageStart}–{activeLesson.pageEnd}</span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug tracking-tight">
                  {activePattern
                    ? `Dạng ${selectedPatternIdx + 1}: ${cleanPrefix(activePattern.name, 'pattern') || activePattern.name}`
                    : `Bài ${activeLesson.lessonNumber || selectedLessonIdx + 1}: ${cleanPrefix(activeLesson.title, 'lesson') || activeLesson.title}`}
                </h2>

                <div className="flex items-center gap-2 flex-wrap pt-0.5">
                  {activePattern && (() => {
                    const patBloom = BLOOM_LEVELS.find(b => b.level === (activePattern.bloomLevel || 2)) || BLOOM_LEVELS[1];
                    return (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border-2 border-emerald-200/80 text-[11px] font-semibold">
                        {patBloom.label}
                      </span>
                    );
                  })()}

                  {activeVersionNumber > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border-2 border-slate-200 text-[11px] font-semibold tabular-nums">
                      <History className="w-3 h-3 text-slate-500" />
                      <span>Phiên bản v{activeVersionNumber}</span>
                    </span>
                  )}

                  {isReadOnly ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-50 text-slate-600 border-2 border-slate-200 text-[11px] font-semibold">
                      {(activePattern ? activePattern.status === 'ACCEPTED' : activeLesson.status === 'ACCEPTED') ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Clock className="w-3 h-3 text-slate-500" />
                      )}
                      <span>{(activePattern ? activePattern.status === 'ACCEPTED' : activeLesson.status === 'ACCEPTED') ? 'Đã duyệt' : 'Chờ duyệt'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleLessonStatus(activeLesson)}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border-2 border-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
                    >
                      {(activePattern ? activePattern.status === 'ACCEPTED' : activeLesson.status === 'ACCEPTED') ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Clock className="w-3 h-3 text-slate-500" />
                      )}
                      <span>{(activePattern ? activePattern.status === 'ACCEPTED' : activeLesson.status === 'ACCEPTED') ? 'Đã duyệt' : 'Chờ duyệt'}</span>
                    </button>
                  )}

                  <span className="text-xs text-slate-500 font-medium tabular-nums">
                    {displayedExercises.length} câu hỏi
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isReadOnly && (
                  <button
                    type="button"
                    disabled={enrichingKnowledge}
                    onClick={() => handleAiEnrichTheory(selectedPatternIdx)}
                    title="AI sinh & mở rộng lý thuyết, phương pháp giải chuyên sâu chuẩn GDPT 2018"
                    className="min-h-[38px] px-3.5 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 text-emerald-600 ${enrichingKnowledge ? 'animate-spin' : ''}`} />
                    <span>{enrichingKnowledge ? 'Đang phân tích...' : 'AI Mở rộng'}</span>
                  </button>
                )}

                {isReadOnly ? (
                  !isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        openTeacherRevisionStudio(
                          activeContentTab === 'method'
                            ? 'method'
                            : activeContentTab === 'questions'
                            ? 'questions'
                            : 'theory'
                        )
                      }
                      className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-[0_4px_12px_-3px_rgba(5,150,105,0.45)] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                      title="Mở Studio trực quan để đề xuất chỉnh sửa Lý thuyết, Ví dụ & Câu hỏi bài tập"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{myDraftForTarget ? 'Sửa bản nháp trong Studio' : 'Chỉnh sửa trong Studio'}</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenStudio()}
                    className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-[0_4px_12px_-3px_rgba(5,150,105,0.45)] transition-all"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Mở Studio</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3 TAB SƯ PHẠM (BỎ SỐ 1/2/3, ĐỒNG BỘ XANH DƯƠNG CHỮ TRẮNG) */}
            <div className="px-5 sm:px-6 py-3.5 border-b-2 border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2" role="tablist">
                {[
                  { id: 'theory', label: 'Lý thuyết & Công thức', icon: BookOpen },
                  { id: 'method', label: 'Ví dụ & Phương pháp', icon: Lightbulb },
                  { id: 'questions', label: 'Câu hỏi & Bài tập', icon: FileText, count: displayedExercises.length }
                ].map((tab) => {
                  const isActive = activeContentTab === tab.id;
                  const TabIcon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveContentTab(tab.id);
                        setExercisePage(1);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border-2 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                        isActive
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-[0_4px_12px_-3px_rgba(5,150,105,0.45)]'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 shadow-2xs'
                      }`}
                    >
                      <TabIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                      {tab.count !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                            isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {!isLocked && activeContentTab === 'theory' && !isEditingTheory && (
                <button
                  type="button"
                  onClick={() => {
                    if (isReadOnly) {
                      openTeacherRevisionStudio('theory');
                    } else {
                      setEditedTheory(officialTheoryContent);
                      setIsEditingTheory(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {isReadOnly
                      ? (myDraftForTarget ? 'Sửa Lý thuyết (Studio)' : 'Đề xuất sửa Lý thuyết (Studio)')
                      : 'Chỉnh sửa nhanh'}
                  </span>
                </button>
              )}
              {!isLocked && activeContentTab === 'method' && !isEditingMethod && (
                <button
                  type="button"
                  onClick={() => {
                    if (isReadOnly) {
                      openTeacherRevisionStudio('method');
                    } else {
                      setEditedMethod(officialMethodContent || '');
                      setIsEditingMethod(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {isReadOnly
                      ? (myDraftForTarget ? 'Sửa Ví dụ & PP (Studio)' : 'Đề xuất sửa Ví dụ & PP (Studio)')
                      : 'Chỉnh sửa nhanh'}
                  </span>
                </button>
              )}
              {!isLocked && activeContentTab === 'questions' && isReadOnly && (
                <button
                  type="button"
                  onClick={() => openTeacherRevisionStudio('questions')}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{myDraftForTarget ? 'Sửa Câu hỏi (Studio)' : 'Đề xuất sửa Câu hỏi (Studio)'}</span>
                </button>
              )}
            </div>

            {/* BANNER BẢN NHÁP CỦA GIẢNG VIÊN (NẾU CÓ) */}
            {isReadOnly && myDraftForTarget && ['DRAFT', 'PENDING_REVIEW', 'REJECTED'].includes(String(myDraftForTarget.status).toUpperCase()) && (
              <div className="mx-5 sm:mx-6 mt-5 rounded-xl border-2 border-emerald-200 bg-emerald-50/55 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${getRevisionStatusMeta(myDraftForTarget.status).badgeClass}`}>
                      {getRevisionStatusMeta(myDraftForTarget.status).label}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {isShowingDraftPreview
                        ? 'Bạn đang xem trước bản nháp của mình (chưa áp dụng lên SGK chính thức).'
                        : 'Bạn đang có bản nháp chỉnh sửa chưa duyệt cho mục này; hiện vẫn hiển thị SGK chính thức.'}
                    </span>
                  </div>
                  {myDraftForTarget.reviewNotes && (
                    <p className="text-rose-700 font-medium">
                      Góp ý của GĐ Học thuật: {myDraftForTarget.reviewNotes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewMyDraft((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-700 font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isShowingDraftPreview ? 'Về bản chính thức' : 'Xem thử bản nháp'}</span>
                  </button>
                  {['DRAFT', 'REJECTED'].includes(String(myDraftForTarget.status).toUpperCase()) && (
                    <button
                      type="button"
                      disabled={revisionActionBusyId === myDraftForTarget.revisionId}
                      onClick={() => handleSubmitDraftFromModal(myDraftForTarget)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Gửi GĐ duyệt</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* NỘI DUNG TỪNG TAB */}
            <div className="p-5 sm:p-6">
              {/* TAB: LÝ THUYẾT & CÔNG THỨC */}
              {activeContentTab === 'theory' && (
                <div>
                  {isEditingTheory ? (
                    <div className="space-y-3 p-4 rounded-xl bg-slate-50 border-2 border-slate-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Edit3 className="w-4 h-4 text-emerald-600" />
                          <span>Chỉnh sửa lý thuyết dạng bài / bài học</span>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingTheory(false)}
                            className="px-3 py-1.5 rounded-xl bg-white border-2 border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveTheory}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-xs font-semibold text-white cursor-pointer shadow-xs flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Lưu lý thuyết</span>
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={12}
                        value={editedTheory}
                        onChange={e => setEditedTheory(e.target.value)}
                        placeholder="Nhập nội dung lý thuyết định nghĩa, định luật, nguyên lý vận hành..."
                        className="w-full p-4 rounded-xl border-2 border-slate-200 bg-white text-xs font-mono leading-relaxed outline-none focus:border-emerald-500"
                      />
                    </div>
                  ) : (
                    <CleanTextbookRenderer content={effectiveTheoryContent} />
                  )}
                </div>
              )}

              {/* TAB: VÍ DỤ & PHƯƠNG PHÁP GIẢI */}
              {activeContentTab === 'method' && (
                <div>
                  {isEditingMethod ? (
                    <div className="space-y-3 p-4 rounded-xl bg-slate-50 border-2 border-slate-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Edit3 className="w-4 h-4 text-emerald-600" />
                          <span>Chỉnh sửa ví dụ &amp; phương pháp giải</span>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingMethod(false)}
                            className="px-3 py-1.5 rounded-xl bg-white border-2 border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveMethod}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-xs font-semibold text-white cursor-pointer shadow-xs flex items-center gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Lưu phương pháp</span>
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={10}
                        value={editedMethod}
                        onChange={e => setEditedMethod(e.target.value)}
                        placeholder="Nhập các bước giải: Bước 1: ..., Bước 2: ..., Bước 3: ..."
                        className="w-full p-4 rounded-xl border-2 border-slate-200 bg-white text-xs font-mono leading-relaxed outline-none focus:border-emerald-500"
                      />
                    </div>
                  ) : effectiveMethodContent && effectiveMethodContent.trim() ? (
                    <CleanTextbookRenderer content={effectiveMethodContent} />
                  ) : (
                    <div className="p-8 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-2.5">
                      <Lightbulb className="w-7 h-7 text-slate-400 mx-auto" />
                      <div className="text-sm font-bold text-slate-800">Chưa có ví dụ &amp; phương pháp giải riêng cho dạng bài này</div>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        {isReadOnly
                          ? 'Bạn có thể mở Studio để đề xuất bổ sung ví dụ & phương pháp giải và gửi Giám đốc Học thuật phê duyệt.'
                          : 'Bấm nút bên dưới để AI sinh ngay ví dụ mẫu kèm lời giải chi tiết bám sát SGK GDPT 2018.'}
                      </p>
                      {isReadOnly ? (
                        <button
                          type="button"
                          onClick={() => openTeacherRevisionStudio('method')}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Đề xuất bổ sung phương pháp</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={enrichingKnowledge}
                          onClick={() => handleAiEnrichTheory(selectedPatternIdx)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Sinh Ví Dụ &amp; Phương Pháp Bằng AI</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: NGÂN HÀNG CÂU HỎI & BÀI TẬP SGK (CÓ PHÂN TRANG) */}
              {activeContentTab === 'questions' && (
                <div className="space-y-4">
                  {/* Thanh lọc phạm vi & độ khó */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b-2 border-slate-100">
                    <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border-2 border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setExerciseFilterScope('pattern');
                          setExercisePage(1);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          exerciseFilterScope === 'pattern'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Dạng đang xem ({effectivePatternExercises.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExerciseFilterScope('lesson');
                          setExercisePage(1);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          exerciseFilterScope === 'lesson'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Cả bài ({effectiveLessonExercises.length})
                      </button>
                    </div>

                    {effectiveLessonExercises.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBloomFilter(0);
                            setExercisePage(1);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border-2 ${
                            selectedBloomFilter === 0
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          Tất cả ({exerciseFilterScope === 'pattern' ? effectivePatternExercises.length : effectiveLessonExercises.length})
                        </button>
                        {BLOOM_LEVELS.map(b => {
                          const count = (exerciseFilterScope === 'pattern' ? effectivePatternExercises : effectiveLessonExercises).filter(ex => (ex.bloomLevel || 2) === b.level).length;
                          if (count === 0) return null;
                          return (
                            <button
                              key={b.level}
                              type="button"
                              onClick={() => {
                                setSelectedBloomFilter(b.level);
                                setExercisePage(1);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border-2 ${
                                selectedBloomFilter === b.level
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {b.label} ({count})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {displayedExercises.length === 0 ? (
                    <div className="p-8 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 text-center flex flex-col items-center gap-2.5">
                      <HelpCircle className="w-7 h-7 text-slate-300" />
                      <div className="max-w-md space-y-1">
                        <h4 className="text-xs font-bold text-slate-800">
                          {activeLessonExercises.length === 0
                            ? 'Chưa có bài tập nào được lưu cho mục này'
                            : 'Không có bài tập phù hợp bộ lọc hiện tại'}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {activeLessonExercises.length === 0
                            ? 'Bạn có thể mở Studio để đề xuất bổ sung câu hỏi bài tập mới.'
                            : 'Thử chọn cấp độ khác hoặc xem toàn bộ câu hỏi trong bài.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3.5">
                        {paginatedExercises.map((ex, idx) => {
                          const globalIdx = exerciseStartOffset + idx;
                          const bloomInfo = BLOOM_LEVELS.find(b => b.level === (ex.bloomLevel || 2)) || BLOOM_LEVELS[1];
                          const isSolutionExpanded = !!expandedExerciseSolutions[ex.id || globalIdx];

                          return (
                            <div
                              key={ex.id || globalIdx}
                              className="p-4 sm:p-5 rounded-xl bg-white border-2 border-slate-200 hover:border-slate-300 shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] transition-all flex flex-col gap-3"
                            >
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold tabular-nums">
                                    Câu {globalIdx + 1}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
                                    {bloomInfo.label}
                                  </span>
                                  {ex.patternName && (
                                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-medium">
                                      {cleanPrefix(ex.patternName, 'pattern')}
                                    </span>
                                  )}
                                </div>

                                {ex.sourcePage && (
                                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                                    Trang {ex.sourcePage}
                                  </span>
                                )}
                              </div>

                              <div className="text-sm font-medium text-slate-900 leading-relaxed">
                                <MathText text={ex.stem} />
                              </div>

                              {ex.options && ex.options.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                                  {ex.options.map((opt, optIdx) => {
                                    const isCorrect = optIdx === ex.correctIndex;
                                    const letter = String.fromCharCode(65 + optIdx);
                                    return (
                                      <div
                                        key={optIdx}
                                        className={`p-3 rounded-xl border-2 text-xs transition-all flex items-start gap-2.5 ${
                                          isCorrect
                                            ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold'
                                            : 'bg-slate-50/50 border-slate-200 text-slate-800'
                                        }`}
                                      >
                                        <span
                                          className={`w-5 h-5 rounded-md flex items-center justify-center text-[10.5px] font-bold shrink-0 ${
                                            isCorrect
                                              ? 'bg-emerald-600 text-white'
                                              : 'bg-white border border-slate-200 text-slate-600'
                                          }`}
                                        >
                                          {letter}
                                        </span>
                                        <div className="flex-1 leading-snug">
                                          <MathText text={opt} />
                                        </div>
                                        {isCorrect && (
                                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {ex.solution && (
                                <div className="pt-2.5 border-t-2 border-slate-100">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedExerciseSolutions(prev => ({
                                        ...prev,
                                        [ex.id || globalIdx]: !prev[ex.id || globalIdx]
                                      }))
                                    }
                                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                                  >
                                    <Lightbulb className="w-3.5 h-3.5" />
                                    <span>{isSolutionExpanded ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
                                    {isSolutionExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                  </button>

                                  {isSolutionExpanded && (
                                    <div className="mt-2.5 p-3.5 rounded-xl bg-slate-50 border-2 border-slate-200 text-xs text-slate-800 leading-relaxed">
                                      <MathText text={ex.solution} />
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Phân trang câu hỏi */}
                      {displayedExercises.length > EXERCISES_PER_PAGE && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t-2 border-slate-100 text-xs">
                          <span className="text-slate-500 tabular-nums">
                            Hiển thị <strong className="font-semibold text-slate-800">{exerciseStartIdx}–{exerciseEndIdx}</strong> trên{' '}
                            <strong className="font-semibold text-slate-800">{displayedExercises.length}</strong> câu hỏi
                          </span>
                          <nav aria-label="Phân trang câu hỏi SGK" className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={safeExercisePage <= 1}
                              onClick={() => setExercisePage(p => Math.max(1, p - 1))}
                              aria-label="Trang trước"
                              className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            {getPaginationTokens(safeExercisePage, totalExercisePages).map((token) =>
                              typeof token === 'string' ? (
                                <span key={token} className="px-1.5 text-slate-400 select-none">…</span>
                              ) : (
                                <button
                                  key={token}
                                  type="button"
                                  onClick={() => setExercisePage(token)}
                                  className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                                    safeExercisePage === token
                                      ? 'bg-emerald-600 border-2 border-emerald-600 text-white shadow-2xs'
                                      : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {token}
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              disabled={safeExercisePage >= totalExercisePages}
                              onClick={() => setExercisePage(p => Math.min(totalExercisePages, p + 1))}
                              aria-label="Trang sau"
                              className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </nav>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* PHẦN BÓC TÁCH TỪ SGK GỐC (OCR) THU GỌN DƯỚI CÙNG */}
            <div className="border-t-2 border-slate-200 bg-slate-50/40">
              <button
                type="button"
                onClick={() => setIsOcrDropdownOpen(prev => !prev)}
                className="w-full px-5 sm:px-6 py-3.5 hover:bg-slate-100/70 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 truncate">
                    Nội dung bóc tách từ SGK gốc (OCR)
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold tabular-nums shrink-0">
                    {sourceChunks.length} đoạn trích
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 shrink-0">
                  <span>{isOcrDropdownOpen ? 'Thu gọn' : 'Mở rộng'}</span>
                  {isOcrDropdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isOcrDropdownOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-3 border-t-2 border-slate-100 bg-white space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b-2 border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOcrScope('lesson')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all cursor-pointer ${
                          ocrScope === 'lesson'
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Bài học này (Tr. {activeLesson?.pageStart || 1}–{activeLesson?.pageEnd || 1})
                      </button>
                      <button
                        type="button"
                        onClick={() => setOcrScope('book')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all cursor-pointer ${
                          ocrScope === 'book'
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Toàn cuốn sách ({totalBookPages} trang)
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safeCurrentPage <= minOcrPage}
                        onClick={handlePrevOcrPage}
                        title="Trang trước"
                        className="p-1.5 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-800 tabular-nums">
                        {pageSize === 2
                          ? `Trang ${safeCurrentPage}–${Math.min(safeCurrentPage + 1, maxOcrPage)} / ${maxOcrPage}`
                          : `Trang ${safeCurrentPage} / ${maxOcrPage}`}
                      </div>
                      <button
                        type="button"
                        disabled={safeCurrentPage >= maxOcrPage - (pageSize - 1)}
                        onClick={handleNextOcrPage}
                        title="Trang tiếp theo"
                        className="p-1.5 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className={`grid gap-4 ${pageSize === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                    {renderOcrPageCard(safeCurrentPage)}
                    {pageSize === 2 && safeCurrentPage + 1 <= maxOcrPage && renderOcrPageCard(safeCurrentPage + 1)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
           MÀN HÌNH 1: KHUNG THỐNG NHẤT VIỀN 2PX + SHADOW XÁM
           CHỌN KHỐI LỚP -> CHỌN MÔN HỌC -> THÔNG TIN SÁCH & MỤC LỤC SGK
           ===================================================================== */
        <div className="bg-white rounded-2xl border-2 border-slate-300/90 shadow-[0_14px_36px_-8px_rgba(71,85,105,0.26),0_6px_16px_-4px_rgba(71,85,105,0.16)] overflow-hidden">
          {/* BƯỚC 1: CHỌN KHỐI LỚP + HÀNH ĐỘNG ĐỀ XUẤT / QUẢN TRỊ */}
          <div className="px-4 sm:px-6 py-4 border-b-2 border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Khối lớp
              </span>
              <div
                className="inline-flex items-center p-1 rounded-xl bg-slate-100 border-2 border-slate-200"
                role="group"
                aria-label="Chọn khối lớp SGK"
              >
                {[12, 11, 10].map((gradeNum) => {
                  const isActive = Number(skeleton.grade) === gradeNum;
                  return (
                    <button
                      key={gradeNum}
                      type="button"
                      onClick={() => {
                        handleChangeSubjectOrGrade(skeleton.subjectCode, gradeNum);
                        setExpandedChapters({});
                        setExpandedLessons({});
                        setChapterPage(1);
                      }}
                      className={`min-h-[32px] px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-[0_2px_8px_-2px_rgba(5,150,105,0.45)]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Lớp {gradeNum}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={() => {
                    setRevisionModalTab('my-drafts');
                    setRevisionModalOpen(true);
                  }}
                  className="min-h-[36px] px-3.5 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Đề xuất của tôi ({myDrafts.length})</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQueueFilter('PENDING_REVIEW');
                      setRevisionModalTab('queue');
                      setRevisionModalOpen(true);
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Duyệt đề xuất</span>
                    {pendingReviewCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                        {pendingReviewCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRevisionModalTab('history');
                      setRevisionModalOpen(true);
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5 text-slate-500" />
                    <span>Lịch sử</span>
                  </button>

                  <button
                    type="button"
                    disabled={syncingCurriculum || validChapters.length === 0}
                    onClick={handleSyncToCurriculum}
                    className="min-h-[34px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingCurriculum ? 'animate-spin' : ''}`} />
                    <span>{syncingCurriculum ? 'Đang đồng bộ...' : 'Đồng bộ Khung CT'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetToStandardGdpt}
                    className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-slate-500" />
                    <span>Chuẩn hóa GDPT</span>
                  </button>

                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('ingest')}
                      className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Trang nạp SGK
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenStudio()}
                    className="min-h-[34px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Mở Studio Biên Soạn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSkeleton(prev => ({ ...prev, isVersionLocked: !prev.isVersionLocked }))}
                    className={`min-h-[34px] px-3 rounded-xl border-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      isLocked
                        ? 'bg-slate-100 border-slate-300 text-slate-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isLocked ? <Lock className="w-3.5 h-3.5 text-slate-600" /> : <Unlock className="w-3.5 h-3.5 text-slate-500" />}
                    <span>{isLocked ? 'Đã khóa' : 'Mở khóa'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* BƯỚC 2: CHỌN MÔN HỌC (ĐỒNG BỘ XANH DƯƠNG CHỮ TRẮNG, VIỀN 2PX + SHADOW) */}
          <div className="px-4 sm:px-6 py-4 border-b-2 border-slate-200 bg-slate-50/55 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
              Môn học
            </div>
            <div className="flex flex-wrap items-center gap-2.5" role="tablist" aria-label="Chọn môn học SGK">
              {SUBJECT_OPTIONS.map((subj) => {
                const isActive = normalizeSubjectKey(skeleton.subjectCode) === subj.code;
                return (
                  <button
                    key={subj.code}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      handleChangeSubjectOrGrade(subj.code, skeleton.grade);
                      setExpandedChapters({});
                      setExpandedLessons({});
                      setChapterPage(1);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs border-2 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                      isActive
                        ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-[0_8px_18px_-5px_rgba(5,150,105,0.45)] -translate-y-0.5'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 font-semibold shadow-[0_4px_12px_-4px_rgba(71,85,105,0.16)]'
                    }`}
                  >
                    {subj.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* THÔNG TIN CUỐN SGK ĐANG MỞ + CHỌN PHIÊN BẢN */}
          <div className="px-4 sm:px-6 py-4 border-b-2 border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_10px_-2px_rgba(5,150,105,0.45)]">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 truncate">
                    Sách Giáo Khoa {skeleton.subjectName} Lớp {skeleton.grade} – Bộ {skeleton.bookEdition}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold">
                    {skeleton.status === 'ACCEPTED' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Clock className="w-3 h-3 text-slate-500" />
                    )}
                    <span>{skeleton.status === 'ACCEPTED' ? 'Đã duyệt' : 'Chờ duyệt'}</span>
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2 tabular-nums">
                  <span>Niên khóa {skeleton.versionTag}</span>
                  <span className="text-slate-300">·</span>
                  <span>{totalBookPages} trang</span>
                  <span className="text-slate-300">·</span>
                  <span>{validChapters.length} chương</span>
                  <span className="text-slate-300">·</span>
                  <span>{totalLessonsInBook} bài học</span>
                  <span className="text-slate-300">·</span>
                  <span>{totalPatternsInBook} dạng bài</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <select
                value={selectedSourceId}
                onChange={e => {
                  handleSelectSource(e.target.value);
                  setExpandedChapters({});
                  setExpandedLessons({});
                  setChapterPage(1);
                }}
                aria-label="Chọn phiên bản SGK"
                className="min-h-[36px] px-3 rounded-xl border-2 border-slate-200 hover:border-slate-300 bg-white text-xs font-semibold text-slate-800 max-w-xs truncate cursor-pointer outline-none focus:border-emerald-500"
              >
                {filteredSourcesForSubjectGrade.length === 0 ? (
                  <option value="">SGK chuẩn GDPT {skeleton.subjectName} Lớp {skeleton.grade}</option>
                ) : (
                  filteredSourcesForSubjectGrade.map(s => (
                    <option key={s.sourceId} value={s.sourceId}>
                      {s.fileName} ({s.totalPages} trang)
                    </option>
                  ))
                )}
              </select>

              {selectedSourceId && !isReadOnly && (
                <button
                  type="button"
                  onClick={handleDeleteBook}
                  title="Xóa cuốn sách này khỏi kho CSDL"
                  className="min-h-[36px] px-3 rounded-xl bg-white hover:bg-rose-50 border-2 border-slate-200 hover:border-rose-200 text-rose-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa sách</span>
                </button>
              )}
            </div>
          </div>

          {/* THANH TÌM KIẾM MỤC LỤC + ĐIỀU KHIỂN CHƯƠNG */}
          <div className="px-4 sm:px-6 py-3 border-b-2 border-slate-200 bg-slate-50/55 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Tìm chương, bài học, dạng bài trong sách..."
                value={tocSearchQuery}
                onChange={(e) => {
                  setTocSearchQuery(e.target.value);
                  setChapterPage(1);
                }}
                className="w-full min-h-[36px] pl-8 pr-8 bg-white border-2 border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-all"
              />
              {tocSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setTocSearchQuery('');
                    setChapterPage(1);
                  }}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-500 tabular-nums px-1">
                {filteredIndexedChapters.length} chương
              </span>

              {paginatedChapters.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const anyOpen = paginatedChapters.some(({ originalIdx }) => Boolean(expandedChapters[originalIdx]));
                    if (anyOpen) {
                      setExpandedChapters({});
                    } else {
                      const next = {};
                      paginatedChapters.forEach(({ originalIdx }) => { next[originalIdx] = true; });
                      setExpandedChapters(next);
                    }
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-xs text-slate-700 font-semibold cursor-pointer transition-colors"
                >
                  {paginatedChapters.some(({ originalIdx }) => Boolean(expandedChapters[originalIdx])) ? 'Thu gọn tất cả' : 'Mở tất cả trang này'}
                </button>
              )}

              {!isLocked && !isReadOnly && (
                <button
                  type="button"
                  onClick={handleAddNewChapter}
                  className="min-h-[34px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm chương</span>
                </button>
              )}
            </div>
          </div>

          {/* DANH SÁCH CHƯƠNG -> BÀI HỌC (1 DÒNG) -> DẠNG BÀI (1 DÒNG) */}
          {filteredIndexedChapters.length === 0 ? (
            <div className="py-16 px-5 text-center space-y-1.5">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <div className="text-sm font-semibold text-slate-700">Chưa có chương phù hợp trong cuốn SGK này</div>
              <p className="text-xs text-slate-500">Thử đổi khối lớp, môn học hoặc xóa từ khóa tìm kiếm.</p>
            </div>
          ) : (
            <>
              <div className="divide-y-2 divide-slate-200/80">
                {paginatedChapters.map(({ ch, originalIdx: cIdx, lessons: lessonsInChapter }) => {
                  const isChapExpanded = Boolean(expandedChapters[cIdx]) || Boolean(normalizedTocQuery);
                  const chapNum = String(ch.chapterNumber || cIdx + 1).padStart(2, '0');
                  const totalPatterns = lessonsInChapter.reduce(
                    (acc, { les }) => acc + (les.patterns?.filter(p => !isNonPedagogical(p.name)).length || 0),
                    0
                  );

                  return (
                    <div key={cIdx} className="bg-white">
                      {/* Dòng Chương */}
                      <div
                        onClick={() => setExpandedChapters(prev => ({ ...prev, [cIdx]: !prev[cIdx] }))}
                        className={`px-4 sm:px-6 py-4 flex items-center justify-between gap-4 cursor-pointer transition-colors group/chap ${
                          isChapExpanded ? 'bg-emerald-50/35' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <span
                            className={`w-9 h-9 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 tabular-nums transition-colors ${
                              isChapExpanded
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-600 border-2 border-slate-200 group-hover/chap:border-slate-300 group-hover/chap:text-slate-900'
                            }`}
                          >
                            {chapNum}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className={`text-[14px] font-bold leading-snug truncate transition-colors ${isChapExpanded ? 'text-emerald-700' : 'text-slate-900'}`}>
                              {cleanPrefix(ch.title, 'chapter') || ch.title}
                            </h3>
                            <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2 tabular-nums">
                              <span>{lessonsInChapter.length} bài học</span>
                              <span className="text-slate-300">·</span>
                              <span>{totalPatterns} dạng bài</span>
                              {(ch.pageStart || ch.pageEnd) && (
                                <>
                                  <span className="text-slate-300">·</span>
                                  <span>Tr. {ch.pageStart}–{ch.pageEnd}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isLocked && !isReadOnly && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddNewLessonToChapter(cIdx);
                              }}
                              title="Thêm bài học vào chương này"
                              className="opacity-0 group-hover/chap:opacity-100 focus:opacity-100 px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 border-2 border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Bài</span>
                            </button>
                          )}

                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                              isChapExpanded
                                ? 'bg-emerald-100/70 text-emerald-600'
                                : 'text-slate-400 group-hover/chap:text-slate-700 group-hover/chap:bg-slate-100'
                            }`}
                          >
                            {isChapExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </span>
                        </div>
                      </div>

                      {/* Danh sách Bài học bên trong Chương (gọn 1 dòng, bấm để xổ Dạng bài) */}
                      {isChapExpanded && (
                        <div className="px-4 sm:px-6 pb-5 pt-3.5 bg-slate-50/70 border-t-2 border-slate-100">
                          {lessonsInChapter.length === 0 ? (
                            <div className="p-5 rounded-xl bg-white border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
                              Chưa có bài học trong chương này.
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {lessonsInChapter.map(({ les, lesIdx: lIdx }) => {
                                const patterns = (les.patterns || []).filter(p => !isNonPedagogical(p.name));
                                const lessonKey = `${cIdx}_${lIdx}`;
                                const isLesExpanded = Boolean(expandedLessons[lessonKey]) || Boolean(normalizedTocQuery);

                                return (
                                  <div
                                    key={lIdx}
                                    className={`rounded-xl border-2 bg-white overflow-hidden transition-all shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] ${
                                      isLesExpanded ? 'border-emerald-300' : 'border-slate-200 hover:border-slate-300'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (patterns.length === 0) {
                                          setSelectedChapterIdx(cIdx);
                                          setSelectedLessonIdx(lIdx);
                                          setSelectedPatternIdx(0);
                                          setExercisePage(1);
                                          setIsDetailScreenOpen(true);
                                        } else {
                                          setExpandedLessons(prev => ({ ...prev, [lessonKey]: !prev[lessonKey] }));
                                        }
                                      }}
                                      aria-expanded={isLesExpanded}
                                      className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/30 ${
                                        isLesExpanded
                                          ? 'bg-emerald-50/45 border-b-2 border-slate-100'
                                          : 'hover:bg-slate-50/80'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <span
                                          className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                                            isLesExpanded ? 'bg-emerald-600' : 'bg-slate-300'
                                          }`}
                                        />
                                        <span className={`text-[13.5px] font-bold truncate transition-colors ${isLesExpanded ? 'text-emerald-700' : 'text-slate-800'}`}>
                                          Bài {les.lessonNumber || lIdx + 1}: {cleanPrefix(les.title, 'lesson') || les.title}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        {(les.pageStart || les.pageEnd) && (
                                          <span className="text-[11px] text-slate-400 font-medium tabular-nums hidden sm:inline">
                                            Tr. {les.pageStart}–{les.pageEnd}
                                          </span>
                                        )}
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                                            isLesExpanded
                                              ? 'bg-emerald-100/80 text-emerald-700'
                                              : 'bg-slate-100 text-slate-600'
                                          }`}
                                        >
                                          {patterns.length} dạng bài
                                        </span>
                                        {isLesExpanded ? (
                                          <ChevronDown className="w-4 h-4 text-emerald-600" />
                                        ) : (
                                          <ChevronRight className="w-4 h-4 text-slate-400" />
                                        )}
                                      </div>
                                    </button>

                                    {isLesExpanded && patterns.length > 0 && (
                                      <div className="divide-y divide-slate-100 bg-white">
                                        {patterns.map((pat, pIdx) => {
                                          const bloomMeta = BLOOM_LEVELS.find(b => b.level === pat.bloomLevel) || BLOOM_LEVELS[1];
                                          const patTitle = cleanPrefix(pat.name, 'pattern') || pat.name;
                                          return (
                                            <div
                                              key={pIdx}
                                              onClick={() => {
                                                setSelectedChapterIdx(cIdx);
                                                setSelectedLessonIdx(lIdx);
                                                setSelectedPatternIdx(pIdx);
                                                setActiveContentTab('theory');
                                                setExercisePage(1);
                                                setIsDetailScreenOpen(true);
                                              }}
                                              role="button"
                                              tabIndex={0}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                  e.preventDefault();
                                                  setSelectedChapterIdx(cIdx);
                                                  setSelectedLessonIdx(lIdx);
                                                  setSelectedPatternIdx(pIdx);
                                                  setActiveContentTab('theory');
                                                  setExercisePage(1);
                                                  setIsDetailScreenOpen(true);
                                                }
                                              }}
                                              className="group/pat px-4 py-2.5 hover:bg-emerald-50/45 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                                            >
                                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                <span className="text-xs font-semibold text-slate-400 tabular-nums w-5 shrink-0">
                                                  {pIdx + 1}.
                                                </span>
                                                <span
                                                  title={patTitle}
                                                  className="text-[13px] font-medium text-slate-800 group-hover/pat:text-emerald-700 truncate transition-colors"
                                                >
                                                  {patTitle}
                                                </span>
                                              </div>

                                              <div className="flex items-center gap-2 shrink-0">
                                                {!isLocked && (
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setSelectedChapterIdx(cIdx);
                                                      setSelectedLessonIdx(lIdx);
                                                      setSelectedPatternIdx(pIdx);
                                                      if (isReadOnly) {
                                                        setTeacherStudioState({ open: true, initialSection: 'theory' });
                                                      } else {
                                                        handleOpenStudio(pat);
                                                      }
                                                    }}
                                                    title="Chỉnh sửa dạng bài này trong Studio"
                                                    className="px-2.5 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 border border-emerald-200 hover:border-emerald-600 text-emerald-700 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                                  >
                                                    <Edit3 className="w-3 h-3" />
                                                    <span>Studio</span>
                                                  </button>
                                                )}
                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-slate-600 text-[11px] font-medium whitespace-nowrap">
                                                  {bloomMeta.shortLabel}
                                                </span>
                                                <ChevronRight className="w-4 h-4 text-slate-300 group-hover/pat:text-emerald-600 transition-all group-hover/pat:translate-x-0.5" />
                                              </div>
                                            </div>
                                          );
                                        })}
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
                  );
                })}
              </div>

              {/* Thanh phân trang Chương */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t-2 border-slate-200 bg-slate-50/40 text-xs">
                <span className="text-slate-500 tabular-nums">
                  Hiển thị <strong className="font-semibold text-slate-800">{chapterStartIdx}–{chapterEndIdx}</strong> trên{' '}
                  <strong className="font-semibold text-slate-800">{filteredIndexedChapters.length}</strong> chương
                </span>

                {totalChapterPages > 1 && (
                  <nav aria-label="Phân trang chương SGK" className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safeChapterPage <= 1}
                      onClick={() => setChapterPage((p) => Math.max(1, p - 1))}
                      aria-label="Trang trước"
                      className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {getPaginationTokens(safeChapterPage, totalChapterPages).map((token) =>
                      typeof token === 'string' ? (
                        <span key={token} className="px-1.5 text-slate-400 select-none">…</span>
                      ) : (
                        <button
                          key={token}
                          type="button"
                          onClick={() => setChapterPage(token)}
                          aria-current={safeChapterPage === token ? 'page' : undefined}
                          className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                            safeChapterPage === token
                              ? 'bg-emerald-600 border-2 border-emerald-600 text-white shadow-2xs'
                              : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {token}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safeChapterPage >= totalChapterPages}
                      onClick={() => setChapterPage((p) => Math.min(totalChapterPages, p + 1))}
                      aria-label="Trang sau"
                      className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TEACHER FULL-SCREEN REVISION STUDIO OVERLAY (3 PHẦN: LÝ THUYẾT, VÍ DỤ & PHƯƠNG PHÁP, CÂU HỎI & BÀI TẬP) */}
      {isReadOnly && teacherStudioState.open && activeLesson && (() => {
        const draftWorkingExercises = myDraftForTarget && hasExerciseRevisionPayload(myDraftForTarget)
          ? parseRevisionExercises(myDraftForTarget.proposedExercisesJson)
          : officialPatternExercises;
        const firstEx = draftWorkingExercises[0] || null;
        const studioSampleQuestion = firstEx
          ? {
              questionId: firstEx.id || 'draft-ex-1',
              difficultyLevel: Number(firstEx.bloomLevel || 2),
              content: firstEx.stem || '',
              options: [
                `A. ${firstEx.options?.[0] || ''}`,
                `B. ${firstEx.options?.[1] || ''}`,
                `C. ${firstEx.options?.[2] || ''}`,
                `D. ${firstEx.options?.[3] || ''}`
              ],
              correct: Number(firstEx.correctIndex || 0),
              explanation: firstEx.solution || ''
            }
          : null;
        const studioPatternPayload = {
          ...(activePattern || {}),
          patternId:
            resolvePatternSkillId(activeLesson, activePattern) ||
            activePattern?.patternId ||
            `SGK_${skeleton.subjectCode || 'PHYS'}_G${skeleton.grade || 12}_C${selectedChapterIdx + 1}_L${selectedLessonIdx + 1}_P${selectedPatternIdx + 1}`,
          name: activePattern?.name || activeLesson?.title || 'Dạng bài trọng tâm',
          theoryRecap: myDraftForTarget?.proposedTheory?.trim() ? myDraftForTarget.proposedTheory : officialTheoryContent,
          solutionMethod: myDraftForTarget?.proposedMethod?.trim() ? myDraftForTarget.proposedMethod : officialMethodContent,
          level: `L${activePattern?.bloomLevel || 2}`,
          sampleQuestion: studioSampleQuestion,
          exercises: draftWorkingExercises
        };
        return (
          <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
            <CurriculumStudioEditor
              mode="textbook"
              role="teacher"
              initialSection={teacherStudioState.initialSection}
              pattern={studioPatternPayload}
              domain={{
                name: skeleton.subjectName || 'Sách giáo khoa',
                code: skeleton.subjectCode || 'PHYS'
              }}
              chapter={{
                name: activeChapter?.title || 'Chương 1'
              }}
              lesson={{
                name: activeLesson?.title || 'Bài 1'
              }}
              revisionDraftConfig={{
                changeSummary: myDraftForTarget?.changeSummary || '',
                initialExercises: draftWorkingExercises,
                onSaveRevisionDraft: handleSaveTeacherStudioDraft
              }}
              onClose={() => setTeacherStudioState(prev => ({ ...prev, open: false }))}
            />
          </div>
        );
      })()}

      <TextbookRevisionModal
        isOpen={revisionModalOpen}
        onClose={() => setRevisionModalOpen(false)}
        role={role}
        initialTab={revisionModalTab}
        activeTargetLabel={[activeChapter?.title, activeLesson?.title, activePattern?.name].filter(Boolean).join(' › ')}
        myDrafts={myDrafts}
        queueItems={revisionQueue}
        queueFilter={queueFilter}
        onChangeQueueFilter={setQueueFilter}
        historyItems={revisionHistory}
        loading={loadingRevisions}
        actionBusyId={revisionActionBusyId}
        onRefresh={() => Promise.all([loadRevisionsForSource(revisionSourceId, queueFilter), loadHistoryForCurrentTarget()])}
        onSubmitDraft={handleSubmitDraftFromModal}
        onEditDraftInEditor={handleEditDraftInEditor}
        onReviewRevision={handleReviewRevision}
        onRollbackRevision={handleRollbackRevision}
      />
    </div>
  );
}
