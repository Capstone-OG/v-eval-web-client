import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useMemo } from 'react';
import { makeQuestionDragProps } from '../../../utils/aiQuestionDrag';
import confetti from 'canvas-confetti';
import {
  Atom,
  BookOpen,
  Bot,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flag,
  Globe,
  Layers,
  Maximize2,
  Minimize2,
  PenLine,
  Play,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  X,
  XCircle,
} from 'lucide-react';
import MathText from '../../../components/common/MathText';
import MathScratchpadButton from '../../../components/common/MathScratchpadButton';
import FlagQuestionModal from '../../../components/common/FlagQuestionModal';
import ExamRichContent from '../curriculum/StudentExamRichContent.jsx';
import {
  AnswerLetterCircle,
  NotebookBinderHoles,
  PaperclipDoodle,
  Pencil2BDoodle,
  PencilSquiggle,
  WashiTape
} from '../../../components/student/StationeryDoodles';
import { practiceService } from '../../../services/practiceService';
import contentService from '../../../services/contentService';
import { toast } from '../../../context/ToastContext';
import { addFlaggedQuestion } from '../../../utils/questionFlagStore';
import {
  carelessLabel,
  filterMistakes,
  loadAllNotebookPages,
  mistakeTag,
  NOTEBOOK_BATCH_SIZE,
  getDuePracticePatterns,
} from '../../../utils/mistakeNotebook';
import { DIAGNOSTIC_DOMAINS, resolveDiagnosticDomain } from '../../../utils/diagnosticDomains';

const NOTEBOOK_DOMAIN_THEMES = {
  DOM_LANG: {
    icon: BookOpen,
    shortName: 'Ngôn ngữ',
    washi: 'blue',
    folderCard: 'border-[#BDD8F1] bg-white shadow-[3px_3px_0_rgba(47,111,168,0.14)]',
    folderHeader: 'bg-[#F3F9FF] hover:bg-[#EAF4FD]',
    folderBody: 'bg-[#FAFCFF]',
    borderLeft: 'border-l-[#3B7CB8]',
    iconBox: 'bg-white border-[#B9D8F4] text-[#2F6FA8]',
    badge: 'bg-[#EEF6FD] text-[#225684] border border-[#B9D8F4]',
    countAccent: 'text-[#225684]',
    dot: 'bg-[#3B7CB8]',
    tabActive: 'bg-[#EEF6FD] text-[#1F517D] border-[1.5px] border-[#86B8E5] font-bold shadow-[2px_2px_0_rgba(47,111,168,0.16)]',
    tabCountActive: 'bg-[#2F6FA8] text-white',
    nestBorder: 'border-[#C2DBF0]',
    btnSoft: 'bg-[#EEF6FD] text-[#225684] border-[#B9D8F4] hover:bg-[#2F6FA8] hover:text-white hover:border-[#2F6FA8]',
  },
  DOM_MATH: {
    icon: Calculator,
    shortName: 'Toán & Logic',
    washi: 'peach',
    folderCard: 'border-[#ECC0B3] bg-white shadow-[3px_3px_0_rgba(196,90,76,0.14)]',
    folderHeader: 'bg-[#FFF7F4] hover:bg-[#FFEEE8]',
    folderBody: 'bg-[#FFFCFB]',
    borderLeft: 'border-l-[#D47264]',
    iconBox: 'bg-white border-[#F0C8BA] text-[#C45A4C]',
    badge: 'bg-[#FFF1EB] text-[#9A3F34] border border-[#F0C8BA]',
    countAccent: 'text-[#B0493D]',
    dot: 'bg-[#D47264]',
    tabActive: 'bg-[#FFF1EB] text-[#963F34] border-[1.5px] border-[#E4A495] font-bold shadow-[2px_2px_0_rgba(196,90,76,0.16)]',
    tabCountActive: 'bg-[#C45A4C] text-white',
    nestBorder: 'border-[#F0C8BA]',
    btnSoft: 'bg-[#FFF1EB] text-[#9A3F34] border-[#F0C8BA] hover:bg-[#C45A4C] hover:text-white hover:border-[#C45A4C]',
  },
  DOM_NAT_SCI: {
    icon: Atom,
    shortName: 'KHTN',
    washi: 'mint',
    folderCard: 'border-[#B2DAC3] bg-white shadow-[3px_3px_0_rgba(53,122,90,0.14)]',
    folderHeader: 'bg-[#F2FAF5] hover:bg-[#E7F5ED]',
    folderBody: 'bg-[#FAFDFB]',
    borderLeft: 'border-l-[#357A5A]',
    iconBox: 'bg-white border-[#A7D4BC] text-[#357A5A]',
    badge: 'bg-[#ECF6F0] text-[#225C41] border border-[#A7D4BC]',
    countAccent: 'text-[#225C41]',
    dot: 'bg-[#357A5A]',
    tabActive: 'bg-[#ECF6F0] text-[#1D523A] border-[1.5px] border-[#8EC2A5] font-bold shadow-[2px_2px_0_rgba(53,122,90,0.16)]',
    tabCountActive: 'bg-[#357A5A] text-white',
    nestBorder: 'border-[#B2DEC3]',
    btnSoft: 'bg-[#ECF6F0] text-[#225C41] border-[#A7D4BC] hover:bg-[#357A5A] hover:text-white hover:border-[#357A5A]',
  },
  DOM_SOC_SCI: {
    icon: Globe,
    shortName: 'KHXH',
    washi: 'cream',
    folderCard: 'border-[#E6D18C] bg-white shadow-[3px_3px_0_rgba(181,134,34,0.14)]',
    folderHeader: 'bg-[#FFFBF0] hover:bg-[#FFF6DA]',
    folderBody: 'bg-[#FFFDF7]',
    borderLeft: 'border-l-[#C9962B]',
    iconBox: 'bg-white border-[#E4CB7E] text-[#9F6F1F]',
    badge: 'bg-[#FFF6CC] text-[#7A5316] border border-[#E4CB7E]',
    countAccent: 'text-[#8F6116]',
    dot: 'bg-[#C9962B]',
    tabActive: 'bg-[#FFF6CC] text-[#7A5316] border-[1.5px] border-[#DEC16B] font-bold shadow-[2px_2px_0_rgba(181,134,34,0.16)]',
    tabCountActive: 'bg-[#B98520] text-white',
    nestBorder: 'border-[#E6D292]',
    btnSoft: 'bg-[#FFF6CC] text-[#7A5316] border-[#E4CB7E] hover:bg-[#B98520] hover:text-white hover:border-[#B98520]',
  },
  UNKNOWN: {
    icon: Layers,
    shortName: 'Khác',
    washi: 'cream',
    folderCard: 'border-[#DDD4C2] bg-white shadow-[3px_3px_0_rgba(148,136,114,0.14)]',
    folderHeader: 'bg-[#FAF7F0] hover:bg-[#F4EFE4]',
    folderBody: 'bg-[#FFFEFA]',
    borderLeft: 'border-l-[#8A8174]',
    iconBox: 'bg-white border-[#D6CEBE] text-[#6B6356]',
    badge: 'bg-[#F5F0E4] text-[#5E564B] border border-[#D8CEBC]',
    countAccent: 'text-[#5E564B]',
    dot: 'bg-[#8A8174]',
    tabActive: 'bg-[#F5F0E4] text-[#3A352F] border-[1.5px] border-[#B8AE9B] font-bold shadow-[2px_2px_0_rgba(148,136,114,0.16)]',
    tabCountActive: 'bg-[#6B6356] text-white',
    nestBorder: 'border-[#DDD4C2]',
    btnSoft: 'bg-[#FAF7F0] text-[#4E473E] border-[#DDD4C2] hover:bg-[#5E564B] hover:text-white hover:border-[#5E564B]',
  },
};

function resolveMistakeDomainCode(item) {
  const direct = resolveDiagnosticDomain({
    subjectName: item._subjectName || item.subjectName,
    domainCode: item._domainCode || item.domainCode,
    domainName: item._domainName || item.domainName || item._subjectName || item.subjectName,
    domainId: item._domainId || item.domainId,
    skillName: item._skillName || item.skillName,
  });
  if (direct) return direct;

  const text = `${item._subjectName || ''} ${item._skillName || ''}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  if (/english|tieng anh|grammar|reading|vocabulary|ngu van|tieng viet|van hoc|ngon ngu/.test(text)) {
    return 'DOM_LANG';
  }
  if (/toan|logic|ham so|tich phan|xac suat|hinh hoc|sap xep|so lieu|phuong trinh|bat dang thuc/.test(text)) {
    return 'DOM_MATH';
  }
  if (/vat li|vat ly|hoa hoc|sinh hoc|tu nhien|quang hoc|dien|huu co|di truyen/.test(text)) {
    return 'DOM_NAT_SCI';
  }
  if (/lich su|dia li|dia ly|xa hoi|kinh te|phap luat|chien tranh|cach mang/.test(text)) {
    return 'DOM_SOC_SCI';
  }
  return 'UNKNOWN';
}

const COGNITIVE_TAG_META = {
  CARELESS: {
    label: 'Tính nhẩm sai / Nhầm dấu',
    shortLabel: 'Tính ẩu',
    cls: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  MISREAD_QUESTION: {
    label: 'Đọc sót dữ kiện / Nhầm yêu cầu',
    shortLabel: 'Đọc sót đề',
    cls: 'bg-[#FDF8DF] text-[#78350F] border-[#9A9081]'
  },
  MISSING_CONCEPT: {
    label: 'Chưa vững công thức / Lý thuyết',
    shortLabel: 'Chưa vững lý thuyết',
    cls: 'bg-rose-50 text-rose-700 border-rose-200'
  }
};

const LOCAL_BOOK_STORAGE_KEY = 'veval_mistake_book_custom_v1';
const QUESTION_DETAIL_CACHE = new Map();
const IN_FLIGHT_QUESTION_FETCHES = new Map();
const DAILY_REVIEW_CACHE = new Map();
const EMPTY_REVIEW_QUESTIONS = [];

function fetchQuestionCached(qid) {
  const key = String(qid || '');
  if (!key) return Promise.resolve(null);
  if (QUESTION_DETAIL_CACHE.has(key)) {
    return Promise.resolve(QUESTION_DETAIL_CACHE.get(key));
  }
  if (IN_FLIGHT_QUESTION_FETCHES.has(key)) {
    return IN_FLIGHT_QUESTION_FETCHES.get(key);
  }
  const req = contentService
    .getQuestionById(key)
    .then((q) => {
      if (q) QUESTION_DETAIL_CACHE.set(key, q);
      return q || null;
    })
    .catch(() => null)
    .finally(() => {
      IN_FLIGHT_QUESTION_FETCHES.delete(key);
    });
  IN_FLIGHT_QUESTION_FETCHES.set(key, req);
  return req;
}

function readCustomBookMap() {
  try {
    const raw = window.localStorage.getItem(LOCAL_BOOK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCustomBookEntry(mistakeId, patch) {
  try {
    const all = readCustomBookMap();
    all[mistakeId] = { ...(all[mistakeId] || {}), ...patch, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(LOCAL_BOOK_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

function extractFormulaSection(markdown = '') {
  const text = String(markdown || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  const m3 = text.match(/^#{2,4}\s*3\./m);
  const head = m3 && m3.index !== undefined ? text.slice(0, m3.index).trim() : text;
  return head.slice(0, 4000);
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

export default function MistakeNotebookSM2View({
  currentUser,
  onOpenAiTutorWithContext
}) {
  const rootRef = useRef(null);
  const savedListScrollTopRef = useRef(0);
  const shouldRestoreListScrollRef = useRef(false);
  const [notebookData, setNotebookData] = useState(null);
  const [dailyReviewData, setDailyReviewData] = useState(() => {
    const sid = currentUser?.userId || currentUser?.id || currentUser?.studentId;
    return sid && DAILY_REVIEW_CACHE.has(String(sid)) ? DAILY_REVIEW_CACHE.get(String(sid)) : null;
  });
  const [loadingDueReview, setLoadingDueReview] = useState(false);
  const [roadmapNodeBySkill, setRoadmapNodeBySkill] = useState({});
  const [questionDetailsById, setQuestionDetailsById] = useState({});
  const [formulaBySkill, setFormulaBySkill] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingMorePages, setLoadingMorePages] = useState(false);

  // Filters & 2-level tree UI state
  const [activeSectionTab, setActiveSectionTab] = useState('due'); // 'due' | 'notebook'
  const [masteryFilter, setMasteryFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('ALL');
  const [activeDomainFilter, setActiveDomainFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDomains, setExpandedDomains] = useState({});
  const [expandedDueDomains, setExpandedDueDomains] = useState({});
  const [expandedPatterns, setExpandedPatterns] = useState({});
  const [itemPageByPattern, setItemPageByPattern] = useState({});
  const [patternPageByDomain, setPatternPageByDomain] = useState({});
  const [duePageByDomain, setDuePageByDomain] = useState({});


  // Book Page State: null = Outer List View | mistakeId = Open 2-Page White Book View
  const [openMistakeId, setOpenMistakeId] = useState(null);

  // Right-page editable fields
  const [editTag, setEditTag] = useState('MISSING_CONCEPT');
  const [editWrongDetail, setEditWrongDetail] = useState('');
  const [editFormula, setEditFormula] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingBookPage, setSavingBookPage] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isBookPassageOpen, setIsBookPassageOpen] = useState(false);
  const [isReviewPassageOpen, setIsReviewPassageOpen] = useState(false);
  const [isBookFullscreen, setIsBookFullscreen] = useState(false);

  // Active SM-2 Review Runner State
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [reviewSkillLabel, setReviewSkillLabel] = useState('');
  const [reviewIdx, setReviewIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [reviewResultsByIdx, setReviewResultsByIdx] = useState({});
  const [reviewReportModalQ, setReviewReportModalQ] = useState(null);
  const [reportedReviewIds, setReportedReviewIds] = useState({});
  const questionStartRef = useRef(Date.now());

  const studentId = currentUser?.userId || currentUser?.id || currentUser?.studentId;

  const hydrateQuestionDetailsInBackground = useCallback((rawItems = []) => {
    const uniqueQIds = [...new Set(rawItems.map((i) => i.questionId || i.originalQuestionId).filter(Boolean).map(String))];
    if (uniqueQIds.length === 0) return;

    const cachedHits = {};
    const missingIds = [];
    uniqueQIds.forEach((qid) => {
      if (QUESTION_DETAIL_CACHE.has(qid)) {
        cachedHits[qid] = QUESTION_DETAIL_CACHE.get(qid);
      } else {
        missingIds.push(qid);
      }
    });
    if (Object.keys(cachedHits).length > 0) {
      setQuestionDetailsById((prev) => ({ ...prev, ...cachedHits }));
    }
    if (missingIds.length === 0) return;

    void (async () => {
      const BATCH = 15;
      for (let offset = 0; offset < missingIds.length; offset += BATCH) {
        const slice = missingIds.slice(offset, offset + BATCH);
        const batchEntries = await Promise.all(
          slice.map((qid) => fetchQuestionCached(qid).then((q) => [qid, q]))
        );
        const patch = {};
        batchEntries.forEach(([qid, q]) => {
          if (q) patch[qid] = q;
        });
        if (Object.keys(patch).length > 0) {
          setQuestionDetailsById((prev) => ({ ...prev, ...patch }));
        }
      }
    })();
  }, []);

  const loadNotebookAndDue = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setItemPageByPattern({});
        setPatternPageByDomain({});
      }
      try {
        // Bắn song song lịch ôn + lộ trình nhưng KHÔNG chặn render Sổ tay đợt 1
        const cachedDue = studentId ? DAILY_REVIEW_CACHE.get(String(studentId)) : null;
        if (!cachedDue) setLoadingDueReview(true);
        practiceService
          .getDailyMistakeReview({ studentId })
          .then((dueRes) => {
            const normalized = dueRes || { questions: [] };
            if (studentId) DAILY_REVIEW_CACHE.set(String(studentId), normalized);
            setDailyReviewData(normalized);
          })
          .catch(() => {
            if (!cachedDue) setDailyReviewData({ questions: [] });
          })
          .finally(() => setLoadingDueReview(false));

        if (studentId) {
          practiceService
            .getMyRoadmap(studentId)
            .then((rmRes) => {
              if (rmRes?.nodes?.length) {
                const map = {};
                rmRes.nodes.forEach((n) => {
                  if (n.skillId) {
                    map[String(n.skillId)] = {
                      stepOrder: n.stepOrder,
                      subjectName: n.subjectName || n.domainName || '',
                      domainCode: n.domainCode || '',
                      domainName: n.domainName || '',
                      domainId: n.domainId || '',
                      chapterName: n.chapterName || '',
                      lessonName: n.lessonName || '',
                      skillName: n.skillName || ''
                    };
                  }
                });
                setRoadmapNodeBySkill(map);
              } else {
                setRoadmapNodeBySkill({});
              }
            })
            .catch(() => {});
        } else {
          setRoadmapNodeBySkill({});
        }

        // Load nhanh trang đầu tiên (25 mục) để hiển thị Sổ tay tức thì ngay lần mở đầu tiên
        const INITIAL_PAGE_SIZE = 25;
        const firstPage = await practiceService.getMistakeNotebook({
          studentId,
          pageIndex: 1,
          pageSize: INITIAL_PAGE_SIZE
        });
        const firstItems = Array.isArray(firstPage?.items) ? firstPage.items : [];
        const totalCount = Number(firstPage?.totalCount || firstItems.length);

        setNotebookData({
          ...firstPage,
          items: firstItems,
          masteredCount: firstPage?.masteredCount ?? firstItems.filter((i) => i.isMastered).length,
          unmasteredCount: firstPage?.unmasteredCount ?? firstItems.filter((i) => !i.isMastered).length
        });
        setLoading(false);
        hydrateQuestionDetailsInBackground(firstItems);

        // Nếu tổng lỗi sai > 25, nạp nối tiếp các trang còn lại song song chạy nền
        if (totalCount > firstItems.length) {
          setLoadingMorePages(true);
          void loadAllNotebookPages((params) => practiceService.getMistakeNotebook(params), { studentId })
            .then((fullRes) => {
              setNotebookData(fullRes);
              hydrateQuestionDetailsInBackground(fullRes?.items || []);
            })
            .catch(() => {})
            .finally(() => setLoadingMorePages(false));
        }
      } catch {
        toast.error('Không thể tải đầy đủ sổ tay. Vui lòng thử làm mới.');
        setLoading(false);
      }
    },
    [studentId, hydrateQuestionDetailsInBackground]
  );

  // Ưu tiên nạp ngay lập tức câu hỏi khi học sinh bấm mở trang sổ tay cụ thể
  useEffect(() => {
    if (!openMistakeId || !notebookData?.items?.length) return;
    const target = notebookData.items.find((i) => i.id === openMistakeId);
    const qid = String(target?.questionId || target?.originalQuestionId || '');
    if (!qid || questionDetailsById[qid]) return;
    let active = true;
    fetchQuestionCached(qid).then((q) => {
      if (active && q) {
        setQuestionDetailsById((prev) => ({ ...prev, [qid]: q }));
      }
    });
    return () => {
      active = false;
    };
  }, [openMistakeId, notebookData, questionDetailsById]);

  useEffect(() => {
    loadNotebookAndDue(false);
  }, [loadNotebookAndDue]);

  useEffect(() => {
    const handleSync = () => loadNotebookAndDue(true);
    window.addEventListener('veval:flow6-updated', handleSync);
    return () => window.removeEventListener('veval:flow6-updated', handleSync);
  }, [loadNotebookAndDue]);

  // Enrich every mistake item with its Roadmap stage order + Chapter/Lesson/Pattern + Real Question Content
  const allItems = useMemo(() => {
    const rawItems = notebookData?.items || [];
    const customMap = readCustomBookMap();
    return rawItems.map((item) => {
      const qid = String(item.questionId || item.originalQuestionId || '');
      const sid = String(item.skillId || '');
      const rm = roadmapNodeBySkill[sid] || {};
      const qDetail = questionDetailsById[qid] || null;
      const custom = customMap[item.id] || {};

      const opts = Array.isArray(qDetail?.options) && qDetail.options.length > 0
        ? qDetail.options.map((o, idx) => ({
            key: o.key || ['A', 'B', 'C', 'D'][idx],
            content: o.content || o.text || ''
          }))
        : [];

      return {
        ...item,
        _stepOrder: rm.stepOrder || null,
        _domainCode: rm.domainCode || item.domainCode || qDetail?.domainCode || '',
        _domainName: rm.domainName || item.domainName || qDetail?.domainName || '',
        _domainId: rm.domainId || item.domainId || qDetail?.domainId || '',
        _subjectName: rm.subjectName?.trim() || item.subjectName?.trim() || item.domainName?.trim() || qDetail?.subjectName?.trim() || qDetail?.domainName?.trim() || 'Chưa xác định môn',
        _chapterName: rm.chapterName || item.chapterName || '',
        _lessonName: rm.lessonName || item.lessonName || '',
        _skillName: rm.skillName || item.skillName || qDetail?.skillName || 'Dạng bài trọng tâm',
        _content: qDetail?.contentLatex || qDetail?.content || item.questionContent || item.content || '',
        _passageTitle: qDetail?.passageTitle || qDetail?.passage_title || item.passageTitle || '',
        _passageContent: qDetail?.passageContent || qDetail?.passage_content || item.passageContent || '',
        _passageImageUrl: qDetail?.passageImageUrl || qDetail?.passage_image_url || item.passageImageUrl || '',
        _options: opts,
        _correctOption: String(qDetail?.correctOption || item.correctOption || '').trim().toUpperCase(),
        _wrongOption: String(item.wrongOption || item.selectedOption || '').trim().toUpperCase(),
        _explanation: qDetail?.explanation || item.explanation || '',
        _customWrongDetail: custom.wrongDetail || '',
        _customFormula: custom.formula || ''
      };
    });
  }, [notebookData, roadmapNodeBySkill, questionDetailsById]);

  const enrichedItems = useMemo(() => {
    const base = filterMistakes(allItems, masteryFilter, tagFilter);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((item) => {
      const haystack = `${item._skillName || ''} ${item._subjectName || ''} ${item._chapterName || ''} ${item._lessonName || ''} ${item._content || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [allItems, masteryFilter, tagFilter, searchQuery]);

  const changeFilter = (setter, value) => {
    setter(value);
    setItemPageByPattern({});
    setPatternPageByDomain({});
  };

  const dueQuestions = dailyReviewData?.questions || EMPTY_REVIEW_QUESTIONS;
  const activeReviewList = reviewQueue.length > 0 ? reviewQueue : dueQuestions;
  const activeReviewQ = activeReviewList[reviewIdx] || null;
  const activeReviewQuestionId = String(activeReviewQ?.reviewQuestionId || activeReviewQ?.originalQuestionId || '');
  const activeReviewDetail = activeReviewQuestionId ? questionDetailsById[activeReviewQuestionId] || null : null;

  useEffect(() => {
    if (!isReviewMode || !activeReviewQuestionId || questionDetailsById[activeReviewQuestionId]) return;
    let active = true;
    fetchQuestionCached(activeReviewQuestionId).then((q) => {
      if (active && q) {
        setQuestionDetailsById((prev) => ({ ...prev, [activeReviewQuestionId]: q }));
      }
    });
    return () => {
      active = false;
    };
  }, [isReviewMode, activeReviewQuestionId, questionDetailsById]);

  const domainGroups = useMemo(() => {
    const allowedIds = new Set(enrichedItems.map((i) => i.id));
    const isFiltered = masteryFilter !== 'ALL' || tagFilter !== 'ALL' || Boolean(searchQuery.trim());

    const domainMap = new Map();
    DIAGNOSTIC_DOMAINS.forEach((d, idx) => {
      domainMap.set(d.code, {
        code: d.code,
        name: d.name,
        partNumber: idx + 1,
        patternMap: new Map(),
        totalCount: 0,
        unmasteredCount: 0,
        dueItems: [],
      });
    });
    domainMap.set('UNKNOWN', {
      code: 'UNKNOWN',
      name: 'Chuyên đề khác',
      partNumber: null,
      patternMap: new Map(),
      totalCount: 0,
      unmasteredCount: 0,
      dueItems: [],
    });

    const itemDomainBySkill = new Map();

    enrichedItems.forEach((item) => {
      const dCode = resolveMistakeDomainCode(item);
      const dBucket = domainMap.get(dCode) || domainMap.get('UNKNOWN');
      const pKey = String(item.skillId || item._skillName || 'other');
      itemDomainBySkill.set(pKey, dBucket.code);

      if (!dBucket.patternMap.has(pKey)) {
        dBucket.patternMap.set(pKey, {
          key: `${dBucket.code}__${pKey}`,
          skillId: item.skillId,
          skillName: item._skillName,
          subjectName: item._subjectName,
          items: [],
          unmasteredCount: 0,
          dueItems: [],
        });
      }
      const pat = dBucket.patternMap.get(pKey);
      pat.items.push(item);
      dBucket.totalCount += 1;
      if (!item.isMastered) {
        pat.unmasteredCount += 1;
        dBucket.unmasteredCount += 1;
      }
    });

    dueQuestions.forEach((dq) => {
      if (isFiltered && !allowedIds.has(dq.mistakeNotebookId)) return;
      const pKey = String(dq.skillId || dq.skillName || 'other');
      const dCode =
        itemDomainBySkill.get(pKey) ||
        resolveMistakeDomainCode({
          subjectName: dq.subjectName,
          domainName: dq.domainName,
          skillName: dq.skillName,
        });
      const dBucket = domainMap.get(dCode) || domainMap.get('UNKNOWN');
      if (!dBucket.patternMap.has(pKey)) {
        dBucket.patternMap.set(pKey, {
          key: `${dBucket.code}__${pKey}`,
          skillId: dq.skillId,
          skillName: dq.skillName || 'Dạng bài trọng tâm',
          subjectName: dq.subjectName || 'Chuyên đề ĐGNL',
          items: [],
          unmasteredCount: 0,
          dueItems: [],
        });
      }
      dBucket.patternMap.get(pKey).dueItems.push(dq);
      dBucket.dueItems.push(dq);
    });

    const built = [];
    domainMap.forEach((d) => {
      const patterns = Array.from(d.patternMap.values()).sort(
        (a, b) =>
          b.dueItems.length - a.dueItems.length ||
          b.unmasteredCount - a.unmasteredCount ||
          b.items.length - a.items.length
      );
      if (d.code === 'UNKNOWN' && patterns.length === 0) return;
      built.push({
        code: d.code,
        name: d.name,
        partNumber: d.partNumber,
        totalCount: d.totalCount,
        unmasteredCount: d.unmasteredCount,
        dueItems: d.dueItems,
        patterns,
      });
    });
    return built;
  }, [enrichedItems, dueQuestions, masteryFilter, tagFilter, searchQuery]);

  const totalPatternCount = useMemo(
    () => domainGroups.reduce((acc, d) => acc + d.patterns.length, 0),
    [domainGroups]
  );

  const selectedDomainGroups = useMemo(() => {
    if (activeDomainFilter === 'ALL') return domainGroups;
    return domainGroups.filter((d) => d.code === activeDomainFilter);
  }, [domainGroups, activeDomainFilter]);

  const displayedDomainGroups = selectedDomainGroups;

  // Independent due-practice domain grouping (only filtered by searchQuery, not Tab 2's mastery/cause filters)
  const dueDomainGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const domainMap = new Map();
    DIAGNOSTIC_DOMAINS.forEach((d, idx) => {
      domainMap.set(d.code, {
        code: d.code,
        name: d.name,
        partNumber: idx + 1,
        patternMap: new Map(),
        dueItems: [],
      });
    });
    domainMap.set('UNKNOWN', {
      code: 'UNKNOWN',
      name: 'Chuyên đề khác',
      partNumber: null,
      patternMap: new Map(),
      dueItems: [],
    });

    const itemDomainBySkill = new Map();
    const itemSubjectBySkill = new Map();
    allItems.forEach((item) => {
      const pKey = String(item.skillId || item._skillName || 'other');
      if (!itemDomainBySkill.has(pKey)) {
        itemDomainBySkill.set(pKey, resolveMistakeDomainCode(item));
      }
      if (!itemSubjectBySkill.has(pKey) && item._subjectName) {
        itemSubjectBySkill.set(pKey, item._subjectName);
      }
    });

    dueQuestions.forEach((dq) => {
      const skillName = dq.skillName || 'Dạng bài trọng tâm';
      const pKey = String(dq.skillId || skillName || 'other');
      const subjectName = dq.subjectName || itemSubjectBySkill.get(pKey) || 'Chuyên đề ĐGNL';
      if (q) {
        const hay = `${skillName} ${subjectName} ${dq.domainName || ''}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      const dCode =
        itemDomainBySkill.get(pKey) ||
        resolveMistakeDomainCode({
          subjectName,
          domainName: dq.domainName,
          skillName,
        });
      const dBucket = domainMap.get(dCode) || domainMap.get('UNKNOWN');
      if (!dBucket.patternMap.has(pKey)) {
        dBucket.patternMap.set(pKey, {
          key: `${dBucket.code}__${pKey}`,
          domainCode: dBucket.code,
          skillId: dq.skillId,
          skillName,
          subjectName,
          items: [],
          dueItems: [],
        });
      }
      dBucket.patternMap.get(pKey).dueItems.push(dq);
      dBucket.dueItems.push(dq);
    });

    const built = [];
    domainMap.forEach((d) => {
      const patterns = Array.from(d.patternMap.values()).sort(
        (a, b) => b.dueItems.length - a.dueItems.length
      );
      if (d.code === 'UNKNOWN' && patterns.length === 0) return;
      built.push({
        code: d.code,
        name: d.name,
        partNumber: d.partNumber,
        totalCount: d.dueItems.length,
        dueItems: d.dueItems,
        patterns,
      });
    });
    return built;
  }, [allItems, dueQuestions, searchQuery]);

  const selectedDueDomainGroups = useMemo(() => {
    if (activeDomainFilter === 'ALL') return dueDomainGroups;
    return dueDomainGroups.filter((d) => d.code === activeDomainFilter);
  }, [dueDomainGroups, activeDomainFilter]);

  const totalDuePatternCount = useMemo(
    () => getDuePracticePatterns(dueDomainGroups).length,
    [dueDomainGroups]
  );

  const duePracticePatterns = useMemo(
    () => getDuePracticePatterns(selectedDueDomainGroups),
    [selectedDueDomainGroups]
  );

  const filteredDueQuestionCount = useMemo(
    () => duePracticePatterns.reduce((sum, pat) => sum + pat.dueItems.length, 0),
    [duePracticePatterns]
  );

  const openIndex = enrichedItems.findIndex((i) => i.id === openMistakeId);
  const activeBookItem = openIndex >= 0 ? enrichedItems[openIndex] : null;

  const handleOpenMistake = (mistakeId) => {
    const scroller = findScrollContainer(rootRef.current);
    savedListScrollTopRef.current = scroller ? scroller.scrollTop : window.scrollY;
    shouldRestoreListScrollRef.current = false;
    setOpenMistakeId(mistakeId);
  };

  const handleCloseMistake = () => {
    shouldRestoreListScrollRef.current = true;
    setIsBookFullscreen(false);
    setOpenMistakeId(null);
  };

  // Preserve outer list scroll position and start detail book cleanly at the top before paint
  useLayoutEffect(() => {
    const scroller = findScrollContainer(rootRef.current);
    if (openMistakeId) {
      if (scroller) scroller.scrollTop = 0;
      else window.scrollTo(0, 0);
      return;
    }
    if (shouldRestoreListScrollRef.current) {
      shouldRestoreListScrollRef.current = false;
      const targetTop = savedListScrollTopRef.current || 0;
      if (scroller) scroller.scrollTop = targetTop;
      else window.scrollTo(0, targetTop);
    }
  }, [openMistakeId]);

  // Populate Right-Page fields & fetch suggested SGK formula whenever a book page is opened
  useEffect(() => {
    if (!activeBookItem) return;
    setIsBookPassageOpen(false);
    setEditTag(mistakeTag(activeBookItem));
    setEditWrongDetail(activeBookItem._customWrongDetail || '');
    setEditNotes(activeBookItem.studentNotes || '');

    const sid = String(activeBookItem.skillId || '');
    if (sid && formulaBySkill[sid] !== undefined) {
      setEditFormula(formulaBySkill[sid]);
      return;
    }

    if (sid) {
      setEditFormula('');
      contentService
        .getMaterialsBySkill(sid)
        .then((res) => {
          const list = Array.isArray(res) ? res : (res?.materials || res?.items || res?.data || []);
          const raw = list.map((m) => m.content || m.contentMarkdown || '').filter(Boolean).join('\n\n');
          const extracted = extractFormulaSection(raw);
          setFormulaBySkill((prev) => ({ ...prev, [sid]: extracted }));
          setEditFormula((cur) => (cur ? cur : extracted));
        })
        .catch(() => {
          setFormulaBySkill((prev) => ({ ...prev, [sid]: '' }));
        });
    }
  }, [activeBookItem?.id]);

  const handleSaveBookPage = async () => {
    if (!activeBookItem || savingBookPage) return;
    setSavingBookPage(true);
    try {
      writeCustomBookEntry(activeBookItem.id, {
        wrongDetail: editWrongDetail
      });
      await practiceService.tagMistakeCognitiveError(activeBookItem.id, {
        cognitiveErrorTag: editTag,
        studentNotes: editNotes
      });
      toast.success('Đã lưu lỗi sai và ghi chú cá nhân!');
      await loadNotebookAndDue(true);
    } catch (err) {
      toast.error(err?.message || 'Không thể lưu trang sổ.');
    } finally {
      setSavingBookPage(false);
    }
  };

  useEffect(() => {
    setIsReviewPassageOpen(false);
  }, [reviewIdx, isReviewMode]);

  const handleStartReviewSession = (specificSkillGroup = null) => {
    const targetList = specificSkillGroup
      ? specificSkillGroup.dueItems
      : dueQuestions;
    if (!targetList || targetList.length === 0) {
      toast.info(
        specificSkillGroup
          ? `Dạng "${specificSkillGroup.skillName}" hiện chưa có câu nào đến hạn ôn tập hôm nay!`
          : 'Hôm nay chưa có câu hỏi nào đến lịch ôn lại!'
      );
      return;
    }
    setReviewQueue(targetList);
    setReviewSkillLabel(specificSkillGroup ? specificSkillGroup.skillName : '');
    setReviewIdx(0);
    setSelectedOption(null);
    setReviewFeedback(null);
    setReviewResultsByIdx({});
    questionStartRef.current = Date.now();
    setIsReviewMode(true);
  };

  const handleSubmitReviewAnswer = async () => {
    if (!activeReviewQ || !selectedOption || submittingReview) return;
    setSubmittingReview(true);
    const elapsedSec = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
    try {
      const res = await practiceService.submitDailyMistakeReview(activeReviewQ.mistakeNotebookId, {
        selectedOption,
        timeSpentSeconds: elapsedSec,
        reviewQuestionId: activeReviewQ.reviewQuestionId || activeReviewQ.originalQuestionId || null
      });
      setReviewFeedback(res);
      void loadNotebookAndDue(true);
      setReviewResultsByIdx((prev) => ({
        ...prev,
        [reviewIdx]: { isCorrect: Boolean(res?.isCorrect), selectedOption }
      }));
      if (res?.isMastered) {
        try { confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } }); } catch { /* ignore */ }
        toast.success('Xuất sắc! Bạn đã nắm vững hoàn toàn câu này!');
      } else if (res?.isCorrect) {
        toast.success('Chính xác! Đã cập nhật lịch nhắc ôn tiếp theo.');
      } else {
        toast.warning('Chưa chính xác! Sổ tay sẽ nhắc bạn ôn lại vào ngày mai.');
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể nộp câu trả lời.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleNextReviewQuestion = async () => {
    if (reviewIdx + 1 < activeReviewList.length) {
      setReviewIdx((p) => p + 1);
      setSelectedOption(null);
      setReviewFeedback(null);
      questionStartRef.current = Date.now();
    } else {
      setIsReviewMode(false);
      setReviewFeedback(null);
      setSelectedOption(null);
      await loadNotebookAndDue(true);
      toast.success('Đã hoàn thành toàn bộ bài ôn tập hôm nay!');
    }
  };

  const unmasteredCount = allItems.filter((i) => !i.isMastered).length;
  const masteredCount = allItems.filter((i) => i.isMastered).length;

  // =========================================================================
  // VIEW 2: OPEN 2-PAGE PURE WHITE BOOK FOR 1 SELECTED MISTAKE
  // =========================================================================
  if (activeBookItem) {
    const tagKeys = Object.keys(COGNITIVE_TAG_META);
    const currentTagIdx = Math.max(0, tagKeys.indexOf(editTag));
    const cycleTag = (dir) => {
      const nextIdx = (currentTagIdx + dir + tagKeys.length) % tagKeys.length;
      setEditTag(tagKeys[nextIdx]);
    };

    return (
      <div
        ref={rootRef}
        className={isBookFullscreen ? 'fixed inset-0 z-50 bg-[#F4EFE2]/95 p-4 sm:p-6 overflow-y-auto flex flex-col gap-3.5' : 'space-y-4 animate-fade pt-1'}
      >
        {/* Book Top Navigation Strip — Clean Pastel Stationery Desk Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border-[1.5px] border-[#D8CEBC] px-4 py-2.5 shadow-[3px_3px_0_rgba(148,136,114,0.14)] shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleCloseMistake}
              className="student-btn-paper px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#357A5A]" />
              <span>Danh sách câu sai ({enrichedItems.length})</span>
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF6CC] border border-[#E4CB7E] text-xs font-bold text-[#7A5316] tabular-nums">
              Trang {openIndex + 1} / {enrichedItems.length}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center rounded-xl border border-[#DDD4C2] bg-[#FAF7F0] p-0.5">
              <button
                type="button"
                disabled={openIndex <= 0}
                onClick={() => setOpenMistakeId(enrichedItems[openIndex - 1].id)}
                className="px-2.5 py-1 rounded-lg hover:bg-white text-xs font-bold text-[#4E473E] inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>
              <span className="w-px h-4 bg-[#DDD4C2]" />
              <button
                type="button"
                disabled={openIndex >= enrichedItems.length - 1}
                onClick={() => setOpenMistakeId(enrichedItems[openIndex + 1].id)}
                className="px-2.5 py-1 rounded-lg hover:bg-white text-xs font-bold text-[#4E473E] inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 transition-colors"
              >
                <span>Sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsBookFullscreen((v) => !v)}
              title={isBookFullscreen ? 'Thu nhỏ cuốn sổ' : 'Phóng to cuốn sổ toàn màn hình'}
              className="student-btn-paper px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isBookFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#2F6FA8]" /> : <Maximize2 className="w-3.5 h-3.5 text-[#2F6FA8]" />}
              <span>{isBookFullscreen ? 'Thu nhỏ sổ' : 'Phóng to sổ'}</span>
            </button>

            <MathScratchpadButton
              text={`${activeBookItem._skillName || ''} ${activeBookItem._content || ''}`}
              subjectHint={activeBookItem._subjectName || ''}
            />

            {onOpenAiTutorWithContext && (
              <button
                type="button"
                onClick={() =>
                  onOpenAiTutorWithContext({
                    questionId: activeBookItem.questionId,
                    skillId: activeBookItem.skillId,
                    skillName: activeBookItem._skillName,
                    questionContent: activeBookItem._content
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF6FD] hover:bg-[#DCECFB] border-[1.5px] border-[#9EC5E8] px-3 py-1.5 text-xs font-bold text-[#225684] shadow-[2px_2px_0_rgba(47,111,168,0.14)] cursor-pointer transition-colors"
              >
                <Bot className="w-3.5 h-3.5 text-[#2F6FA8]" />
                <span>Hỏi Gia sư AI</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setReviewReportModalQ({
                  id: String(activeBookItem.questionId || ''),
                  content: activeBookItem._content || '',
                  skillName: activeBookItem._skillName || '',
                  options: (activeBookItem._options || []).map((o) => `${o.key}. ${o.content || ''}`)
                })
              }
              className="px-3 py-1.5 rounded-xl border border-[#DDD4C2] bg-white hover:border-[#E4A495] hover:bg-[#FFF2EE] hover:text-[#963F34] text-[#6B6356] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Báo lỗi</span>
            </button>

            <button
              type="button"
              disabled={savingBookPage}
              onClick={handleSaveBookPage}
              className="student-btn-primary px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingBookPage ? 'Đang lưu...' : 'Lưu trang sổ'}</span>
            </button>
          </div>
        </div>

        {/* PHYSICAL OPEN DOUBLE-PAGE SPIRAL NOTEBOOK SPREAD */}
        <div className={`relative pt-2 ${isBookFullscreen ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
          {/* Resting 2B Pencil & Washi Tape on Open Book Cover */}
          <WashiTape
            tone="mint"
            className="w-20 h-5 pointer-events-none select-none hidden sm:block absolute -top-0.5 left-12 -rotate-2 z-30 opacity-90"
          />
          <Pencil2BDoodle className="w-28 sm:w-32 h-8 pointer-events-none select-none hidden sm:block absolute -top-2 right-12 -rotate-2 z-30" />

          {/* Botanical Sage Cloth Hardcover Rim + Layered Page Edges */}
          <div className={`relative rounded-[26px] bg-[#6E8F7A] p-2 sm:p-2.5 border-[1.5px] border-[#516E5C] shadow-[0_14px_30px_-12px_rgba(68,58,44,0.28)] ${isBookFullscreen ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
            <div className={`relative rounded-[18px] border-[1.5px] border-[#D8CEBC] overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-[#FFFEF9] shadow-[inset_0_0_0_2px_rgba(242,235,218,0.75)] ${isBookFullscreen ? 'flex-1 min-h-0' : 'min-h-[640px]'}`}>
              {/* Center Spiral Binding Spine + Subtle Page Fold Shadow (Desktop lg+) */}
              <div
                aria-hidden="true"
                className="hidden lg:flex flex-col justify-evenly items-center pointer-events-none select-none absolute left-1/2 top-4 bottom-4 -translate-x-1/2 z-20 w-9"
              >
                {Array.from({ length: 9 }).map((_, ringIdx) => (
                  <div key={ringIdx} className="relative w-9 h-4 flex items-center justify-between">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E6DFD0] border border-[#9E9484] shadow-[inset_1px_1px_1px_rgba(0,0,0,0.18)]" />
                    <span className="absolute left-1.5 right-1.5 top-1/2 -translate-y-1/2 h-[4px] rounded-full bg-gradient-to-b from-[#A6A096] via-[#E8E4DC] to-[#746D63] shadow-[0_1px_2px_rgba(0,0,0,0.28)]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E6DFD0] border border-[#9E9484] shadow-[inset_1px_1px_1px_rgba(0,0,0,0.18)]" />
                  </div>
                ))}
              </div>
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-10 z-10"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(140,126,102,0.10) 44%, rgba(105,94,76,0.18) 50%, rgba(140,126,102,0.10) 56%, transparent 100%)'
                }}
              />

              {/* ==================== MẶT TRÁI (TRANG ĐỀ BÀI & CHẤM BÚT ĐỎ) ==================== */}
              <div
                {...makeQuestionDragProps({
                  questionId: activeBookItem.questionId,
                  skillId: activeBookItem.skillId,
                  skill: activeBookItem._skillName,
                  question: activeBookItem._content || '',
                  options: (activeBookItem._options || []).map((o) => `${o.key}. ${o.text || o.content || ''}`),
                  selectedWrong: activeBookItem._wrongOption || undefined,
                  correctOption: activeBookItem._correctOption || undefined,
                })}
                className="relative p-5 sm:p-6 sm:pl-9 lg:pr-9 border-b lg:border-b-0 border-[#DFD5C2] flex flex-col overflow-y-auto cursor-grab active:cursor-grabbing bg-[#FFFEF9]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 29px, rgba(203, 215, 228, 0.30) 29px, rgba(203, 215, 228, 0.30) 30px)'
                }}
              >
                {/* Left Vertical Red Margin Line */}
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute left-6 top-0 bottom-0 w-px bg-[#E8B3A7]/75 pointer-events-none"
                />

                {/* ĐẦU TRANG TRÁI */}
                <div className="pb-4 mb-4 border-b border-dashed border-[#D8CEBC] space-y-2">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeBookItem._stepOrder && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-[#225684] text-[11px] font-bold tabular-nums">
                          Chặng #{activeBookItem._stepOrder}
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#ECF6F0] border border-[#A7D4BC] text-[#225C41] text-[11px] font-bold">
                        {activeBookItem._subjectName}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#FFF8DD] border border-[#E6D292] text-[#7A5316] text-[11px] font-semibold tabular-nums">
                        {activeBookItem.nextReviewDate
                          ? `Nhắc ôn: ${new Date(activeBookItem.nextReviewDate).toLocaleDateString('vi-VN')}`
                          : 'Ôn định kỳ'}
                      </span>
                    </div>

                    <span
                      className={`student-stamp text-[10.5px] shrink-0 ${
                        activeBookItem.isMastered ? 'text-[#357A5A]' : 'text-[#C45A4C]'
                      }`}
                    >
                      {activeBookItem.isMastered ? 'ĐÃ THUỘC ✓' : 'CẦN ÔN LẠI'}
                    </span>
                  </div>

                  {(activeBookItem._chapterName || activeBookItem._lessonName) && (
                    <div className="text-xs text-[#6B6356] font-medium leading-relaxed">
                      {activeBookItem._chapterName}
                      {activeBookItem._lessonName ? ` › ${activeBookItem._lessonName}` : ''}
                    </div>
                  )}

                  <div className="space-y-1">
                    <h2 className="font-handwriting-bold text-lg sm:text-[22px] font-bold text-[#2F2B25] leading-snug">
                      {activeBookItem._skillName}
                    </h2>
                    <PencilSquiggle color="#D47264" className="w-32 h-2" />
                  </div>
                </div>

                {/* NỘI DUNG CÂU HỎI & ĐÁP ÁN SAI / ĐÚNG */}
                <div className="flex-1 space-y-4">
                  {(activeBookItem._passageContent || activeBookItem._passageImageUrl) && (
                    <div className="rounded-2xl border border-[#C2DBF0] bg-[#F7FBFF] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setIsBookPassageOpen((v) => !v)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#EEF6FD] hover:bg-[#E2EFFC] text-left cursor-pointer transition-colors"
                      >
                        <span className="text-xs font-bold text-[#1F517D] truncate">
                          {activeBookItem._passageTitle || 'Ngữ liệu / Bảng số liệu'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2F6FA8] shrink-0">
                          <span>{isBookPassageOpen ? 'Thu gọn' : 'Xem ngữ liệu'}</span>
                          {isBookPassageOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                      {isBookPassageOpen && (
                        <div className="p-3.5 border-t border-[#CDE1F4] bg-white text-xs sm:text-sm text-[#35302A] leading-relaxed max-h-60 overflow-y-auto space-y-2 font-sans">
                          {activeBookItem._passageContent && (
                            <ExamRichContent text={activeBookItem._passageContent} />
                          )}
                          {activeBookItem._passageImageUrl && (
                            <img
                              src={activeBookItem._passageImageUrl}
                              alt="Hình minh họa ngữ liệu"
                              className="max-h-48 rounded-xl border border-[#DDD4C2] object-contain bg-white p-1"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Question Stem */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[#5E564B]">
                      Nội dung câu hỏi
                    </div>
                    <div className="p-4 rounded-2xl bg-white border-[1.5px] border-[#DDD4C2] border-l-[3.5px] border-l-[#3B7CB8] text-sm sm:text-[15px] font-semibold text-[#2E2924] leading-relaxed shadow-[2px_2px_0_rgba(148,136,114,0.12)] font-sans">
                      {activeBookItem._content ? (
                        <ExamRichContent text={activeBookItem._content} />
                      ) : (
                        <span className="text-[#8A8174] italic">Đang tải nội dung câu hỏi từ ngân hàng đề...</span>
                      )}
                    </div>
                  </div>

                  {/* Danh sách đáp án A, B, C, D với vòng bút đỏ / xanh */}
                  {activeBookItem._options.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#5E564B]">
                          Các phương án trả lời
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            activeBookItem._wrongOption ? 'text-[#C45A4C]' : 'text-[#9F6F1F]'
                          }`}
                        >
                          {activeBookItem._wrongOption
                            ? `Lần trước chọn: ${activeBookItem._wrongOption}`
                            : 'Lần trước bỏ trống'}
                        </span>
                      </div>
                      {activeBookItem._options.map((opt) => {
                        const isRight = opt.key === activeBookItem._correctOption;
                        const isWrongPick = opt.key === activeBookItem._wrongOption && !isRight;
                        const circleState = isRight
                          ? 'correct'
                          : isWrongPick
                            ? 'wrong'
                            : 'idle';

                        return (
                          <div
                            key={opt.key}
                            className={`p-3 rounded-xl border-[1.5px] text-xs sm:text-sm flex items-start gap-3 font-sans ${
                              isRight
                                ? 'bg-[#ECF6F0] border-[#69B18B] text-[#1C4532] font-semibold'
                                : isWrongPick
                                  ? 'bg-[#FFF2EE] border-[#E49C8B] text-[#8E372D] font-semibold'
                                  : 'bg-white/95 border-[#DDD4C2] text-[#4A433A]'
                            }`}
                          >
                            <AnswerLetterCircle
                              letter={opt.key}
                              state={circleState}
                              size="sm"
                              className="mt-0.5"
                            />
                            <div className="flex-1 min-w-0 break-words pt-0.5 leading-relaxed">
                              <ExamRichContent text={opt.content} />
                            </div>
                            {isRight && (
                              <span className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#286348] pt-0.5">
                                <CheckCircle2 className="w-4 h-4" /> Đúng
                              </span>
                            )}
                            {isWrongPick && (
                              <span className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#C45A4C] pt-0.5">
                                <XCircle className="w-4 h-4" /> Đã chọn
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeBookItem._explanation ? (
                    <div className="pt-3 border-t border-dashed border-[#D8CEBC] space-y-1.5">
                      <div className="text-xs font-bold text-[#225684]">
                        Lời giải tham khảo
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#F7FBFF] border border-[#C2DBF0] text-xs sm:text-[13.5px] text-[#35302A] leading-relaxed font-sans">
                        <ExamRichContent text={activeBookItem._explanation} />
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-dashed border-[#D8CEBC] flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs text-[#6B6356]">Câu hỏi này chưa có lời giải chi tiết.</span>
                      {onOpenAiTutorWithContext && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAiTutorWithContext({
                              questionId: activeBookItem.questionId,
                              question: activeBookItem._content,
                              skill: activeBookItem.skillName,
                              options: activeBookItem._options.map((o) => `${o.key}. ${o.content}`),
                              selectedWrong: activeBookItem._wrongOption || undefined,
                              correctOption: activeBookItem._correctOption || undefined
                            })
                          }
                          className="text-xs font-bold text-[#2F6FA8] hover:underline cursor-pointer"
                        >
                          Hỏi Gia sư AI giải thích →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ==================== MẶT PHẢI (STICKY NOTES + PHIẾU ÔN TẬP CÀI GHIM) ==================== */}
              <div
                className="relative p-5 sm:p-6 lg:pl-9 flex flex-col gap-5 overflow-y-auto bg-[#FFFEF8]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 29px, rgba(203, 215, 228, 0.30) 29px, rgba(203, 215, 228, 0.30) 30px)'
                }}
              >
                {/* 1. SAI CHỖ NÀO? — Pastel Peach Sticky Note pinned with Washi Tape */}
                <div className="relative rounded-2xl border-[1.5px] border-[#EAB9AB] bg-[#FFF4EE] p-4 shadow-[3px_3px_0_rgba(196,90,76,0.14)] -rotate-[0.35deg] hover:rotate-0 transition-transform space-y-2.5 shrink-0">
                  <WashiTape
                    tone="peach"
                    className="w-16 h-4 pointer-events-none select-none absolute -top-2 left-1/2 -translate-x-1/2 rotate-1 opacity-90"
                  />
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#9A3F34]">
                      1. Sai chỗ nào?
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => cycleTag(-1)}
                        title="Nguyên nhân trước"
                        className="p-1.5 rounded-lg border border-[#EAB9AB] bg-white hover:bg-[#FFF9F6] text-[#9A3F34] cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <select
                        value={editTag}
                        onChange={(e) => setEditTag(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#EAB9AB] bg-white text-xs font-bold text-[#9A3F34] outline-none cursor-pointer"
                      >
                        {Object.entries(COGNITIVE_TAG_META).map(([key, meta]) => (
                          <option key={key} value={key}>
                            {key === 'CARELESS' && carelessLabel(activeBookItem._subjectName) === 'Bất cẩn' ? 'Bất cẩn / Sơ suất khi làm bài' : meta.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => cycleTag(1)}
                        title="Nguyên nhân tiếp theo"
                        className="p-1.5 rounded-lg border border-[#EAB9AB] bg-white hover:bg-[#FFF9F6] text-[#9A3F34] cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={editWrongDetail}
                    onChange={(e) => setEditWrongDetail(e.target.value)}
                    placeholder="Ghi ngắn gọn bước bị sai (vd: quên đổi đơn vị, nhầm dấu âm...)"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#F0C8BA] bg-white text-sm text-[#2F2B25] placeholder:text-xs placeholder:text-[#9A857C] outline-none focus:border-[#D47264]"
                  />
                </div>

                {/* 2. CÔNG THỨC & KIẾN THỨC ÁP DỤNG — Paperclipped Pastel Mint Revision Slip */}
                <div className="relative flex-1 flex flex-col min-h-0 rounded-2xl border-[1.5px] border-[#A7D4BC] bg-white shadow-[3px_3px_0_rgba(53,122,90,0.14)] overflow-visible">
                  <PaperclipDoodle className="w-5 h-10 pointer-events-none select-none hidden sm:block absolute -top-3.5 right-5 z-10 rotate-6" />

                  <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-t-[14px] bg-[#ECF6F0] border-b border-[#CBE7D7] shrink-0">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#1D523A] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#357A5A]" />
                      <span>2. Gợi ý kiến thức &amp; Phương pháp ôn tập</span>
                    </div>
                  </div>

                  <div
                    className={`flex-1 p-4 text-sm text-[#35302A] leading-relaxed overflow-y-auto transition-all font-sans ${
                      isBookFullscreen
                        ? 'min-h-0'
                        : isBookPassageOpen
                          ? 'min-h-[340px] max-h-[600px]'
                          : 'min-h-[240px] max-h-[360px]'
                    }`}
                  >
                    {editFormula ? <MathText text={editFormula} /> : (
                      <span className="text-[#8A8174] italic">Chưa có gợi ý kiến thức cho dạng bài này.</span>
                    )}
                  </div>
                </div>

                {/* 3. GHI CHÚ CÁ NHÂN — Warm Butter Sticky Memo Pad */}
                <div className="relative rounded-2xl border-[1.5px] border-[#E6D18C] bg-[#FFFBEB] p-4 shadow-[3px_3px_0_rgba(181,134,34,0.14)] rotate-[0.3deg] hover:rotate-0 transition-transform space-y-2.5 shrink-0">
                  <WashiTape
                    tone="cream"
                    className="w-16 h-4 pointer-events-none select-none absolute -top-2 right-8 -rotate-2 opacity-90"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#7A5316] inline-flex items-center gap-1.5">
                      <PenLine className="w-3.5 h-3.5 text-[#9F6F1F]" />
                      <span>3. Ghi chú cá nhân</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsNotesOpen((v) => !v)}
                      className="px-2.5 py-1 rounded-lg border border-[#E4CB7E] bg-white hover:bg-[#FFF6CC] text-xs font-bold text-[#7A5316] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>{isNotesOpen ? 'Xong' : (editNotes.trim() ? 'Sửa ghi chú' : 'Viết ghi chú')}</span>
                      {isNotesOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {isNotesOpen ? (
                    <textarea
                      rows={4}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Viết mẹo làm bài nhanh, dấu hiệu nhận biết hoặc bẫy cần nhớ của riêng bạn..."
                      className="notebook-lined-note w-full px-3.5 py-2.5 rounded-xl border border-[#E4CB7E] bg-white text-sm text-[#2F2B25] placeholder:text-xs placeholder:text-[#9A8C6C] outline-none focus:border-[#C59528]"
                    />
                  ) : editNotes.trim() ? (
                    <div
                      onClick={() => setIsNotesOpen(true)}
                      title="Nhấn để chỉnh sửa ghi chú"
                      className="notebook-lined-note w-full px-4 py-2.5 rounded-xl border border-[#EDE0B5] bg-white/90 text-sm text-[#2F2B25] whitespace-pre-wrap break-words cursor-text"
                    >
                      {editNotes}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsNotesOpen(true)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-[#DEC16B] bg-white/80 hover:bg-white text-left text-xs text-[#7A6A46] italic cursor-pointer transition-colors"
                    >
                      Nhấn để viết mẹo nhớ nhanh hoặc bẫy cần tránh của riêng bạn...
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <FlagQuestionModal
          isOpen={Boolean(reviewReportModalQ)}
          reportOnly
          onClose={() => setReviewReportModalQ(null)}
          questionPreview={reviewReportModalQ?.content || ''}
          onConfirm={({ reasonCode, note }) => {
            if (!reviewReportModalQ) return;
            addFlaggedQuestion({
              questionId: reviewReportModalQ.id,
              skillName: reviewReportModalQ.skillName || '',
              subjectName: activeBookItem._subjectName || 'Sổ tay lỗi sai SM-2',
              questionContent: reviewReportModalQ.content || '',
              options: Array.isArray(reviewReportModalQ.options) ? reviewReportModalQ.options : [],
              reasonCode,
              note,
              sourcePage: 'Trang chi tiết Sổ tay lỗi sai SM-2',
              reportedBy: currentUser?.fullName || currentUser?.email || 'Học sinh'
            });
            setReportedReviewIds((prev) => ({ ...prev, [reviewReportModalQ.id]: true }));
            setReviewReportModalQ(null);
            toast.success('Đã ghi nhận báo lỗi câu hỏi.');
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: CLEAN UNIFIED 2-LEVEL TREE (4 DOMAINS -> PATTERNS -> MISTAKES)
  const DUE_PAGE_SIZE = 8;
  const NOTEBOOK_PATTERN_PAGE_SIZE = 8;

  const getPaginationTokens = (current, total) => {
    if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
    const pages = new Set([1, total, current, current - 1, current + 1]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    const tokens = [];
    for (let i = 0; i < sorted.length; i += 1) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) tokens.push(`ellipsis-${i}`);
      tokens.push(sorted[i]);
    }
    return tokens;
  };

  const renderPaginationBar = ({
    currentPage,
    totalPages,
    startIdx,
    endIdx,
    totalItems,
    unitLabel,
    onChange,
    ariaLabel,
  }) => {
    if (totalPages <= 1) return null;
    return (
      <nav
        aria-label={ariaLabel}
        className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3"
      >
        <span className="text-xs text-slate-500 tabular-nums">
          Hiển thị <strong className="font-semibold text-slate-800">{startIdx + 1}–{endIdx}</strong> / {totalItems} {unitLabel}
        </span>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onChange(currentPage - 1)}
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
                onClick={() => onChange(token)}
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
            onClick={() => onChange(currentPage + 1)}
            aria-label="Trang sau"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </nav>
    );
  };

  // =========================================================================
  const renderPatternRow = (pat) => {
    const isPatOpen = Boolean(expandedPatterns[pat.key]);
    const hasDue = pat.dueItems.length > 0;
    const itemTotalPages = Math.max(1, Math.ceil(pat.items.length / NOTEBOOK_BATCH_SIZE));
    const itemPage = Math.min(Math.max(1, itemPageByPattern[pat.key] || 1), itemTotalPages);
    const itemStartIdx = (itemPage - 1) * NOTEBOOK_BATCH_SIZE;
    const itemEndIdx = Math.min(itemStartIdx + NOTEBOOK_BATCH_SIZE, pat.items.length);
    const pagedItems = pat.items.slice(itemStartIdx, itemEndIdx);

    return (
      <div
        key={pat.key}
        className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_12px_-6px_rgba(15,23,42,0.1)] overflow-hidden transition-colors"
      >
        <div
          className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${
            isPatOpen ? 'bg-slate-50/90 border-b border-slate-200/80' : 'hover:bg-slate-50/60'
          }`}
        >
          <button
            type="button"
            aria-expanded={isPatOpen}
            onClick={() =>
              setExpandedPatterns((prev) => ({ ...prev, [pat.key]: !isPatOpen }))
            }
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
              {isPatOpen ? (
                <ChevronDown className="w-4 h-4 text-slate-700" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div
                className="text-[13.5px] sm:text-sm font-bold text-slate-900 leading-snug line-clamp-1 break-words"
                title={pat.skillName}
              >
                <MathText text={pat.skillName} />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                {pat.subjectName && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                    {pat.subjectName}
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-md border font-semibold tabular-nums ${
                    pat.unmasteredCount > 0
                      ? 'bg-amber-50/80 border-amber-200/80 text-amber-800'
                      : 'bg-emerald-50/80 border-emerald-200/80 text-emerald-700'
                  }`}
                >
                  {pat.unmasteredCount} câu chưa thuộc
                </span>
                {hasDue && (
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200/80 text-blue-700 font-bold tabular-nums">
                    {pat.dueItems.length} câu đến hạn ôn
                  </span>
                )}
                <span className="text-slate-400 font-medium tabular-nums">
                  · {pat.items.length} câu trong sổ
                </span>
              </div>
            </div>
          </button>

        </div>

        {/* Expanded Mistake Cards inside this Pattern */}
        {isPatOpen && (
          <div className="p-3.5 sm:p-4 bg-slate-50/55 space-y-3">
            {pat.items.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Các câu đến hạn của dạng này chưa có trong bộ lọc hiện tại.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pagedItems.map((item, idx) => {
                    const displayIdx = itemStartIdx + idx;
                    const tag = mistakeTag(item);
                    const tagMeta = COGNITIVE_TAG_META[tag];
                    return (
                      <button
                        key={item.id || displayIdx}
                        type="button"
                        onClick={() => handleOpenMistake(item.id)}
                        {...makeQuestionDragProps({
                          questionId: item.questionId,
                          skillId: item.skillId,
                          skill: item._skillName,
                          question: item._content || '',
                          options: (item._options || []).map(
                            (o) => `${o.key}. ${o.text || o.content || ''}`
                          ),
                          selectedWrong: item._wrongOption || undefined,
                          correctOption: item._correctOption || undefined,
                        })}
                        className="group w-full min-w-0 overflow-hidden text-left bg-white rounded-xl border border-slate-200/90 hover:border-blue-300 hover:shadow-md p-3.5 transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between gap-2.5"
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item._stepOrder && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10.5px] font-bold">
                                  Chặng #{item._stepOrder}
                                </span>
                              )}
                              {(item._chapterName || item._lessonName) && (
                                <span className="text-[11px] font-medium text-slate-500 truncate max-w-[220px]">
                                  {[item._chapterName, item._lessonName].filter(Boolean).join(' › ')}
                                </span>
                              )}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold shrink-0 ${tagMeta.cls}`}
                            >
                              {tag === 'CARELESS' ? carelessLabel(item._subjectName) : tagMeta.shortLabel}
                            </span>
                          </div>

                          <div className="text-xs sm:text-[13px] text-slate-800 line-clamp-2 leading-relaxed">
                            {item._content ? (
                              <MathText text={item._content} />
                            ) : (
                              <span className="text-slate-400 italic">
                                Nhấn để mở chi tiết câu hỏi #{displayIdx + 1}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-semibold">
                          <span
                            className={
                              item.isMastered
                                ? 'text-emerald-600 flex items-center gap-1'
                                : 'text-slate-500 flex items-center gap-1'
                            }
                          >
                            {item.isMastered ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Đã thuộc
                              </>
                            ) : (
                              <>
                                <CalendarClock className="w-3.5 h-3.5 text-rose-500" /> Ôn lại:{' '}
                                {item.nextReviewDate
                                  ? new Date(item.nextReviewDate).toLocaleDateString('vi-VN')
                                  : 'Hôm nay'}
                              </>
                            )}
                          </span>
                          <span className="text-blue-600 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 font-bold">
                            Mở trang sổ <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {renderPaginationBar({
                  currentPage: itemPage,
                  totalPages: itemTotalPages,
                  startIdx: itemStartIdx,
                  endIdx: itemEndIdx,
                  totalItems: pat.items.length,
                  unitLabel: 'câu',
                  ariaLabel: `Phân trang câu sai dạng ${pat.skillName}`,
                  onChange: (nextPage) =>
                    setItemPageByPattern((prev) => ({
                      ...prev,
                      [pat.key]: Math.min(Math.max(1, nextPage), itemTotalPages),
                    })),
                })}
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderNotebookPatternList = (patterns, domainCode) => {
    if (!patterns.length) {
      return (
        <p className="py-5 text-center text-xs text-slate-500">
          Không có câu sai thuộc phần này trong bộ lọc hiện tại.
        </p>
      );
    }
    const totalPages = Math.max(1, Math.ceil(patterns.length / NOTEBOOK_PATTERN_PAGE_SIZE));
    const currentPage = Math.min(Math.max(1, patternPageByDomain[domainCode] || 1), totalPages);
    const startIdx = (currentPage - 1) * NOTEBOOK_PATTERN_PAGE_SIZE;
    const endIdx = Math.min(startIdx + NOTEBOOK_PATTERN_PAGE_SIZE, patterns.length);
    const visiblePatterns = patterns.slice(startIdx, endIdx);

    return (
      <div className="space-y-3">
        <div className="space-y-2.5">
          {visiblePatterns.map((pat) => renderPatternRow(pat))}
        </div>
        {renderPaginationBar({
          currentPage,
          totalPages,
          startIdx,
          endIdx,
          totalItems: patterns.length,
          unitLabel: 'dạng bài',
          ariaLabel: 'Phân trang dạng bài trong sổ tay',
          onChange: (nextPage) =>
            setPatternPageByDomain((prev) => ({
              ...prev,
              [domainCode]: Math.min(Math.max(1, nextPage), totalPages),
            })),
        })}
      </div>
    );
  };

  const isDueTab = activeSectionTab === 'due';
  const activeDomainTabGroups = isDueTab ? dueDomainGroups : domainGroups;
  const activeDomainAllCount = isDueTab
    ? dueDomainGroups.reduce((sum, dom) => sum + dom.dueItems.length, 0)
    : enrichedItems.length;

  const renderDuePatternList = (patterns, domainCode) => {
    if (!patterns.length) {
      return (
        <p className="py-5 text-center text-xs text-slate-500">
          Chưa có dạng bài đến hạn nào thuộc phần này.
        </p>
      );
    }
    const totalPages = Math.max(1, Math.ceil(patterns.length / DUE_PAGE_SIZE));
    const currentPage = Math.min(Math.max(1, duePageByDomain[domainCode] || 1), totalPages);
    const startIdx = (currentPage - 1) * DUE_PAGE_SIZE;
    const endIdx = Math.min(startIdx + DUE_PAGE_SIZE, patterns.length);
    const visiblePatterns = patterns.slice(startIdx, endIdx);
    const domTheme = NOTEBOOK_DOMAIN_THEMES[domainCode] || NOTEBOOK_DOMAIN_THEMES.UNKNOWN;

    return (
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          {visiblePatterns.map((pattern) => {
            const pTheme =
              NOTEBOOK_DOMAIN_THEMES[pattern.domainCode] || domTheme;
            return (
              <div
                key={pattern.key}
                className="group flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#DDD4C2] bg-white hover:border-[#C2B7A3] hover:bg-[#FFFDF9] px-4 py-3.5 shadow-[2px_2px_0_rgba(148,136,114,0.12)] transition-all"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-bold text-[#2F2B25] leading-snug line-clamp-2">
                    <MathText text={pattern.skillName} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#8A8174]">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${pTheme.dot}`} />
                    <span className="truncate max-w-[160px] text-[#5E564B] font-medium">
                      {pattern.subjectName}
                    </span>
                    <span>·</span>
                    <span className={`font-bold tabular-nums ${pTheme.countAccent}`}>
                      {pattern.dueItems.length} câu đến hạn
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartReviewSession(pattern)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-[1.5px] px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${pTheme.btnSoft}`}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Luyện</span>
                </button>
              </div>
            );
          })}
        </div>

        {renderPaginationBar({
          currentPage,
          totalPages,
          startIdx,
          endIdx,
          totalItems: patterns.length,
          unitLabel: 'dạng',
          ariaLabel: 'Phân trang dạng bài đến hạn',
          onChange: (nextPage) =>
            setDuePageByDomain((prev) => ({
              ...prev,
              [domainCode]: Math.min(Math.max(1, nextPage), totalPages),
            })),
        })}
      </div>
    );
  };

  return (
    <div ref={rootRef} className="space-y-5 max-w-[1380px] mx-auto pt-1">
      {/* 1. RING-BOUND NOTEBOOK COVER HEADER, TABS & PASTEL DOMAIN FILTER */}
      <div className="relative">
        <WashiTape
          tone="peach"
          className="w-20 h-5 pointer-events-none select-none hidden sm:block absolute -top-2 left-14 -rotate-2 z-20 opacity-90"
        />
        <Pencil2BDoodle className="w-28 sm:w-32 h-8 pointer-events-none select-none hidden sm:block absolute -top-3.5 right-10 -rotate-2 z-20" />

        <div className="relative rounded-[24px] bg-white border-[1.5px] border-[#C9C0AE] shadow-[4px_4px_0_rgba(148,136,114,0.2)] overflow-hidden sm:pl-10">
          <NotebookBinderHoles
            count={3}
            className="absolute left-3 top-8 bottom-8 z-10"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute left-10 top-0 bottom-0 w-px bg-[#E8B3A7]/80 pointer-events-none z-10"
          />

          <div
            className="px-5 sm:px-6 pt-4 pb-4 space-y-3.5 bg-[#FFFEFA]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(180deg, transparent 0px, transparent 27px, rgba(203, 215, 228, 0.28) 27px, rgba(203, 215, 228, 0.28) 28px)'
            }}
          >
            {/* Title Row + Primary Action */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-0.5">
                <h1 className="font-handwriting-bold text-xl sm:text-[26px] font-bold text-[#2F2B25] leading-snug">
                  Sổ tay lỗi sai &amp; Lịch ôn tập
                </h1>
                <PencilSquiggle color="#D47264" className="w-40 h-2.5" />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative w-52 sm:w-60">
                  <Search className="w-3.5 h-3.5 text-[#357A5A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setDuePageByDomain({});
                      setPatternPageByDomain({});
                      setItemPageByPattern({});
                    }}
                    placeholder={isDueTab ? 'Tìm dạng bài đến hạn...' : 'Tìm dạng bài hoặc câu sai...'}
                    className="w-full pl-8 pr-7 py-2 rounded-xl border-[1.5px] border-[#D8CEBC] bg-white focus:border-[#357A5A] text-xs font-medium text-[#3A352F] placeholder:text-[#8A8174] outline-none transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      title="Xóa tìm kiếm"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#6E665B] hover:text-[#3A352F] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={loadingDueReview && dueQuestions.length === 0}
                  onClick={() => handleStartReviewSession(null)}
                  className="student-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {loadingDueReview && dueQuestions.length === 0 ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  <span>
                    {loadingDueReview && dueQuestions.length === 0
                      ? 'Đang tải lịch ôn...'
                      : `Ôn ${dueQuestions.length} câu đến hạn`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => loadNotebookAndDue(false)}
                  className="student-btn-paper p-2 cursor-pointer"
                  title="Làm mới"
                >
                  <RefreshCw className={`w-4 h-4 text-[#357A5A] ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* 2-Tab Notebook Switcher + 4 Pastel Domain Pills */}
            <div className="pt-2.5 border-t border-dashed border-[#DDD4C2] flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Phân khu Sổ tay lỗi sai"
                className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#D8CEBC] bg-[#FAF6EC] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isDueTab}
                  onClick={() => setActiveSectionTab('due')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
                    isDueTab
                      ? 'bg-[#357A5A] text-[#FFFDF8] border border-[#2A6348] font-bold shadow-[2px_2px_0_rgba(42,99,72,0.22)]'
                      : 'border border-transparent text-[#4F483F] font-semibold hover:bg-white'
                  }`}
                >
                  <CalendarClock className={`w-3.5 h-3.5 ${isDueTab ? 'text-[#FCE79C]' : 'text-[#357A5A]'}`} />
                  <span>Ôn tập đến hạn</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                      isDueTab ? 'bg-white/20 text-[#FFFDF8]' : 'bg-white text-[#3A352F] border border-[#DDD4C2]'
                    }`}
                  >
                    {totalDuePatternCount}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={!isDueTab}
                  onClick={() => setActiveSectionTab('notebook')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
                    !isDueTab
                      ? 'bg-[#357A5A] text-[#FFFDF8] border border-[#2A6348] font-bold shadow-[2px_2px_0_rgba(42,99,72,0.22)]'
                      : 'border border-transparent text-[#4F483F] font-semibold hover:bg-white'
                  }`}
                >
                  <BookOpen className={`w-3.5 h-3.5 ${!isDueTab ? 'text-[#FCE79C]' : 'text-[#357A5A]'}`} />
                  <span>Kho câu sai</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                      !isDueTab ? 'bg-white/20 text-[#FFFDF8]' : 'bg-white text-[#3A352F] border border-[#DDD4C2]'
                    }`}
                  >
                    {allItems.length}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveDomainFilter('ALL')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-[1.5px] text-xs transition-all cursor-pointer ${
                    activeDomainFilter === 'ALL'
                      ? 'bg-[#357A5A] text-[#FFFDF8] border-[#2A6348] font-bold shadow-[2px_2px_0_rgba(42,99,72,0.22)]'
                      : 'bg-white text-[#4F483F] border-[#D8CEBC] font-semibold hover:border-[#B8AE9B] hover:bg-[#FAF6EC]'
                  }`}
                >
                  <span>Tất cả 4 phần</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                      activeDomainFilter === 'ALL' ? 'bg-white/20 text-[#FFFDF8]' : 'bg-[#FAF6EC] text-[#3A352F]'
                    }`}
                  >
                    {activeDomainAllCount}
                  </span>
                </button>

                {activeDomainTabGroups.map((dom) => {
                  const theme = NOTEBOOK_DOMAIN_THEMES[dom.code] || NOTEBOOK_DOMAIN_THEMES.UNKNOWN;
                  const isActive = activeDomainFilter === dom.code;
                  const label = dom.partNumber
                    ? `Phần ${dom.partNumber}: ${theme.shortName}`
                    : dom.name;
                  const countValue = isDueTab ? dom.dueItems.length : dom.totalCount;

                  return (
                    <button
                      key={dom.code}
                      type="button"
                      onClick={() => setActiveDomainFilter(dom.code)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-[1.5px] text-xs transition-all cursor-pointer ${
                        isActive
                          ? theme.tabActive
                          : 'bg-white text-[#5E564B] border-[#DDD4C2] font-semibold hover:border-[#BFB5A3] hover:bg-[#FAF7F0] hover:text-[#2F2B25]'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${theme.dot}`} />
                      <span>{label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                          isActive ? theme.tabCountActive : 'bg-[#F5F0E4] text-[#5E564B]'
                        }`}
                      >
                        {countValue}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. CALM INLINE FILTER STRIP — ONLY SHOWN ON NOTEBOOK TAB */}
            {!isDueTab && (
              <div className="pt-2.5 border-t border-dashed border-[#E2D9C8] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="inline-flex items-center gap-1 bg-[#FAF6EC] border border-[#E2D9C8] p-1 rounded-xl font-semibold">
                  {[
                    { id: 'ALL', label: `Tất cả (${allItems.length})` },
                    { id: 'UNMASTERED', label: `Chưa thuộc (${unmasteredCount})` },
                    { id: 'MASTERED', label: `Đã thuộc (${masteredCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => changeFilter(setMasteryFilter, f.id)}
                      className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                        masteryFilter === f.id
                          ? 'bg-white text-[#2F2B25] font-bold shadow-2xs border border-[#DDD4C2]'
                          : 'text-[#6B6356] hover:text-[#2F2B25]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'ALL', label: 'Mọi nguyên nhân' },
                    { id: 'MISSING_CONCEPT', label: 'Chưa vững lý thuyết' },
                    { id: 'MISREAD_QUESTION', label: 'Đọc sót đề' },
                    { id: 'CARELESS_GENERAL', label: 'Bất cẩn' },
                    { id: 'CARELESS_CALCULATION', label: 'Tính ẩu' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => changeFilter(setTagFilter, t.id)}
                      className={`px-2.5 py-1 rounded-xl border text-[11.5px] transition-colors cursor-pointer ${
                        tagFilter === t.id
                          ? 'bg-[#FFF6CC] text-[#7A5316] border-[#DEC16B] font-bold'
                          : 'bg-white text-[#5E564B] border-[#DDD4C2] font-medium hover:bg-[#FAF7F0] hover:text-[#2F2B25]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: DUE PRACTICE GROUPED BY 4 PASTEL BINDER FOLDERS */}
      {isDueTab ? (
        <div className="space-y-3.5" aria-label="Luyện tập các câu đến hạn">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs font-medium text-[#6B6356]">
              Các dạng bài đã tới lịch ôn được xếp theo 4 ngăn bìa ĐGNL — ưu tiên dạng có nhiều câu đến hạn lên trước.
            </p>
            <div className="text-xs text-[#6B6356] tabular-nums shrink-0">
              <strong className="font-bold text-[#2F2B25]">{duePracticePatterns.length}</strong> dạng ·{' '}
              <strong className="font-bold text-[#2F6FA8]">{filteredDueQuestionCount}</strong> câu đến hạn
            </div>
          </div>

          {loadingDueReview ? (
            <div className="rounded-2xl border border-[#DDD4C2] bg-white py-14 text-center text-xs text-[#6B6356]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#357A5A]" />
              Đang tải các câu đến hạn luyện tập...
            </div>
          ) : duePracticePatterns.length === 0 ? (
            <div className="rounded-2xl border-[1.5px] border-[#B2DAC3] bg-[#F5FCF8] py-12 px-5 text-center space-y-2.5">
              <CheckCircle2 className="w-8 h-8 text-[#357A5A] mx-auto" />
              <p className="text-sm font-bold text-[#1D523A]">
                {dueQuestions.length === 0
                  ? 'Tuyệt vời! Bạn đã hoàn thành các câu đến hạn hôm nay.'
                  : 'Chưa có dạng bài đến hạn nào khớp bộ lọc hiện tại.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveSectionTab('notebook')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2F6FA8] hover:underline cursor-pointer"
              >
                <span>Mở Kho câu sai ({allItems.length} câu)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : activeDomainFilter !== 'ALL' ? (
            (() => {
              const dom = selectedDueDomainGroups[0];
              if (!dom || dom.patterns.length === 0) {
                return (
                  <div className="rounded-2xl border-2 border-dashed border-[#DDD4C2] bg-white p-10 text-center text-xs text-[#6B6356]">
                    Chưa có dạng bài đến hạn nào thuộc phần này.
                  </div>
                );
              }
              const theme = NOTEBOOK_DOMAIN_THEMES[dom.code] || NOTEBOOK_DOMAIN_THEMES.UNKNOWN;
              const Icon = theme.icon;
              return (
                <section
                  aria-label={dom.name}
                  className={`rounded-2xl border-[1.5px] overflow-hidden ${theme.folderCard}`}
                >
                  <div
                    className={`px-4 sm:px-5 py-3.5 border-l-[5px] border-b border-dashed border-[#DDD4C2] flex flex-wrap items-center justify-between gap-3 ${theme.borderLeft} ${theme.folderHeader}`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`w-9 h-9 rounded-xl border-[1.5px] flex items-center justify-center shrink-0 ${theme.iconBox}`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        {dom.partNumber && (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider shrink-0 ${theme.badge}`}
                          >
                            Phần {dom.partNumber}
                          </span>
                        )}
                        <h3 className="text-[15px] sm:text-base font-extrabold text-[#2F2B25] truncate">
                          {dom.name}
                        </h3>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#DDD4C2] text-xs font-bold text-[#4E473E] tabular-nums shrink-0">
                      <span>{dom.patterns.length} dạng</span>
                      <span className="text-[#C9C0AE]">·</span>
                      <span className={dom.dueItems.length > 0 ? theme.countAccent : 'text-[#357A5A]'}>
                        {dom.dueItems.length} câu đến hạn
                      </span>
                    </div>
                  </div>

                  <div className={`p-4 ${theme.folderBody}`}>
                    {renderDuePatternList(dom.patterns, dom.code)}
                  </div>
                </section>
              );
            })()
          ) : (
            <div className="space-y-3.5">
              {selectedDueDomainGroups.map((dom) => {
                const theme = NOTEBOOK_DOMAIN_THEMES[dom.code] || NOTEBOOK_DOMAIN_THEMES.UNKNOWN;
                const Icon = theme.icon;
                const isDomainOpen = searchQuery.trim()
                  ? dom.patterns.length > 0
                  : Boolean(expandedDueDomains[dom.code]);

                return (
                  <section
                    key={dom.code}
                    aria-label={dom.name}
                    className={`rounded-2xl border-[1.5px] overflow-hidden transition-shadow ${theme.folderCard}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isDomainOpen}
                      onClick={() =>
                        setExpandedDueDomains((prev) => ({ ...prev, [dom.code]: !isDomainOpen }))
                      }
                      className={`w-full px-4 sm:px-5 py-3.5 border-l-[5px] flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer ${theme.borderLeft} ${theme.folderHeader} ${
                        isDomainOpen ? 'border-b border-dashed border-[#DDD4C2]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`w-9 h-9 rounded-xl border-[1.5px] flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          <Icon className="w-[18px] h-[18px]" />
                        </span>
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          {dom.partNumber && (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider shrink-0 ${theme.badge}`}
                            >
                              Phần {dom.partNumber}
                            </span>
                          )}
                          <h3 className="text-[15px] sm:text-base font-extrabold text-[#2F2B25] truncate">
                            {dom.name}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#DDD4C2] text-xs font-bold text-[#4E473E] tabular-nums">
                          <span>{dom.patterns.length} dạng</span>
                          <span className="text-[#C9C0AE]">·</span>
                          <span className={dom.dueItems.length > 0 ? theme.countAccent : 'text-[#357A5A]'}>
                            {dom.dueItems.length} câu đến hạn
                          </span>
                        </div>
                        <span className="w-8 h-8 rounded-xl border border-[#DDD4C2] bg-white flex items-center justify-center text-[#6B6356]">
                          {isDomainOpen ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </span>
                      </div>
                    </button>

                    {isDomainOpen && (
                      <div className={`p-4 ${theme.folderBody}`}>
                        {renderDuePatternList(dom.patterns, dom.code)}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: COMPLETE MISTAKE NOTEBOOK (4 PASTEL BINDER FOLDERS) */
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs font-medium text-[#6B6356]">
              Lưu đầy đủ câu sai và ghi chú theo 4 phần ĐGNL — kết quả sau khi ôn được cập nhật tự động.
            </p>
            <div className="flex items-center gap-3 text-xs text-[#6B6356] tabular-nums shrink-0">
              <span>
                Chưa thuộc <strong className="font-bold text-[#C45A4C]">{unmasteredCount}</strong>
              </span>
              <span>
                Đã thuộc <strong className="font-bold text-[#357A5A]">{masteredCount}</strong>
              </span>
              <span>
                <strong className="font-bold text-[#2F2B25]">{totalPatternCount}</strong> dạng bài
              </span>
            </div>
          </div>

          {loading ? (
        <div className="rounded-2xl border border-[#DDD4C2] bg-white py-16 text-center text-xs text-[#6B6356]">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#357A5A]" />
          Đang tải danh sách câu sai và đồng bộ nội dung đề bài...
        </div>
      ) : enrichedItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-[#DDD4C2] bg-white p-12 text-center space-y-2">
          <BookOpen className="w-9 h-9 text-[#C9C0AE] mx-auto" />
          <h3 className="text-base font-bold text-[#2F2B25]">
            {allItems.length
              ? 'Không có câu sai phù hợp bộ lọc'
              : 'Chưa có câu làm sai nào trong sổ tay'}
          </h3>
          <p className="text-xs text-[#6B6356] max-w-md mx-auto">
            {allItems.length
              ? 'Hãy thử đổi bộ lọc hoặc từ khóa tìm kiếm để xem các câu khác trong sổ tay.'
              : 'Các câu bạn làm sai trong quá trình học và làm bài sẽ tự động được lưu tại đây kèm thứ tự Chặng, Chương, Bài và Dạng bài.'}
          </p>
        </div>
      ) : activeDomainFilter !== 'ALL' ? (
        (() => {
          const dom = displayedDomainGroups[0];
          if (!dom || dom.patterns.length === 0) {
            return (
              <div className="rounded-2xl border-2 border-dashed border-[#DDD4C2] bg-white p-10 text-center text-xs text-[#6B6356]">
                Chưa có câu sai nào thuộc phần này trong bộ lọc hiện tại.
              </div>
            );
          }
          const theme = NOTEBOOK_DOMAIN_THEMES[dom.code] || NOTEBOOK_DOMAIN_THEMES.UNKNOWN;
          const Icon = theme.icon;
          return (
            <section
              aria-label={dom.name}
              className={`rounded-2xl border-[1.5px] overflow-hidden ${theme.folderCard}`}
            >
              <div
                className={`px-4 sm:px-5 py-3.5 border-l-[5px] border-b border-dashed border-[#DDD4C2] flex flex-wrap items-center justify-between gap-3 ${theme.borderLeft} ${theme.folderHeader}`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`w-9 h-9 rounded-xl border-[1.5px] flex items-center justify-center shrink-0 ${theme.iconBox}`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {dom.partNumber && (
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider shrink-0 ${theme.badge}`}
                      >
                        Phần {dom.partNumber}
                      </span>
                    )}
                    <h3 className="text-[15px] sm:text-base font-extrabold text-[#2F2B25] truncate">
                      {dom.name}
                    </h3>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#DDD4C2] text-xs font-bold text-[#4E473E] tabular-nums shrink-0">
                  <span>{dom.patterns.length} dạng bài</span>
                  <span className="text-[#C9C0AE]">·</span>
                  <span className={dom.unmasteredCount > 0 ? 'text-[#C45A4C]' : 'text-[#357A5A]'}>
                    {dom.unmasteredCount} chưa thuộc
                  </span>
                </div>
              </div>

              <div className={`p-4 ${theme.folderBody}`}>
                {renderNotebookPatternList(dom.patterns, dom.code)}
              </div>
            </section>
          );
        })()
      ) : (
        <div className="space-y-3.5">
          {displayedDomainGroups.map((dom) => {
            const theme = NOTEBOOK_DOMAIN_THEMES[dom.code] || NOTEBOOK_DOMAIN_THEMES.UNKNOWN;
            const Icon = theme.icon;
            const isDomainOpen = searchQuery.trim()
              ? dom.patterns.length > 0
              : Boolean(expandedDomains[dom.code]);

            return (
              <section
                key={dom.code}
                aria-label={dom.name}
                className={`rounded-2xl border-[1.5px] overflow-hidden transition-shadow ${theme.folderCard}`}
              >
                <button
                  type="button"
                  aria-expanded={isDomainOpen}
                  onClick={() =>
                    setExpandedDomains((prev) => ({ ...prev, [dom.code]: !isDomainOpen }))
                  }
                  className={`w-full px-4 sm:px-5 py-3.5 border-l-[5px] flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer ${theme.borderLeft} ${theme.folderHeader} ${
                    isDomainOpen ? 'border-b border-dashed border-[#DDD4C2]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`w-9 h-9 rounded-xl border-[1.5px] flex items-center justify-center shrink-0 ${theme.iconBox}`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {dom.partNumber && (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider shrink-0 ${theme.badge}`}
                        >
                          Phần {dom.partNumber}
                        </span>
                      )}
                      <h3 className="text-[15px] sm:text-base font-extrabold text-[#2F2B25] truncate">
                        {dom.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#DDD4C2] text-xs font-bold text-[#4E473E] tabular-nums">
                      <span>{dom.patterns.length} dạng bài</span>
                      <span className="text-[#C9C0AE]">·</span>
                      <span className={dom.unmasteredCount > 0 ? 'text-[#C45A4C]' : 'text-[#357A5A]'}>
                        {dom.unmasteredCount} chưa thuộc
                      </span>
                    </div>
                    <span className="w-8 h-8 rounded-xl border border-[#DDD4C2] bg-white flex items-center justify-center text-[#6B6356]">
                      {isDomainOpen ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {isDomainOpen && (
                  <div className={`p-4 ${theme.folderBody}`}>
                    {renderNotebookPatternList(dom.patterns, dom.code)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
        </div>
      )}

      {/* Interactive SM-2 Daily Review Runner Modal (Wide Clean 2-Column Workspace) */}
      {isReviewMode && activeReviewQ && (() => {
        const totalInSession = Math.max(1, activeReviewList.length);
        const progressPct = Math.round(((reviewIdx + 1) / totalInSession) * 100);
        const passageText = activeReviewDetail?.passageContent || activeReviewDetail?.passage_content || activeReviewQ.passageContent || activeReviewQ.passage_content || '';
        const passageTitle = activeReviewDetail?.passageTitle || activeReviewDetail?.passage_title || activeReviewQ.passageTitle || activeReviewQ.passage_title || '';
        const passageImg = activeReviewDetail?.passageImageUrl || activeReviewDetail?.passage_image_url || activeReviewQ.passageImageUrl || activeReviewQ.passage_image_url || '';
        const isReported = Boolean(reportedReviewIds[activeReviewQuestionId]);
        const streakNow = reviewFeedback ? reviewFeedback.consecutiveCorrectReviews : (activeReviewQ.consecutiveCorrect || 0);
        const errorTagKey = COGNITIVE_TAG_META[activeReviewQ.cognitiveErrorTag] ? activeReviewQ.cognitiveErrorTag : 'MISSING_CONCEPT';
        const errorTagMeta = COGNITIVE_TAG_META[errorTagKey];

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-6xl w-[96vw] max-h-[92vh] flex flex-col overflow-hidden">
              {/* Top Progress Bar */}
              <div className="h-1 w-full bg-slate-100 shrink-0">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Header */}
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/90 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-black text-slate-900">
                      Ôn Tập Lỗi Sai • Câu {reviewIdx + 1} / {activeReviewList.length}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-sm text-[10.5px] font-bold border ${
                      activeReviewQ.isIsomorphicVariant
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}>
                      {activeReviewQ.isIsomorphicVariant ? 'Câu biến thể cùng dạng' : 'Câu gốc cần củng cố'}
                    </span>
                    <span className="px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold tabular-nums">
                      Chuỗi đúng: {streakNow}/3
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600 truncate">
                    {reviewSkillLabel || activeReviewQ.skillName}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setReviewReportModalQ({
                        id: activeReviewQuestionId,
                        content: activeReviewQ.content || '',
                        skillName: reviewSkillLabel || activeReviewQ.skillName || '',
                        options: (activeReviewQ.options || []).map((o) => `${o.key}. ${o.text || o.content || ''}`)
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-md border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      isReported
                        ? 'bg-rose-50 border-rose-200 text-rose-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-700'
                    }`}
                    title="Báo lỗi nội dung, đáp án hoặc lời giải câu hỏi này"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{isReported ? 'Đã báo lỗi' : 'Báo lỗi'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsReviewMode(false); void loadNotebookAndDue(true); }}
                    className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-slate-900 cursor-pointer"
                    title="Đóng cửa sổ ôn tập"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 2-Column Main Body */}
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                {/* LEFT COLUMN (9/12): Wide Reading Passage, Question, Options & Feedback */}
                <div className="lg:col-span-9 p-5 sm:p-6 space-y-4 overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-200">
                  {(passageText || passageImg) && (
                    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setIsReviewPassageOpen((v) => !v)}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-2 bg-slate-50 hover:bg-slate-100/80 text-left cursor-pointer transition-colors"
                      >
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 truncate">
                          {passageTitle || 'Ngữ liệu đọc hiểu / Bảng số liệu'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 shrink-0">
                          <span>{isReviewPassageOpen ? 'Thu gọn' : 'Xem ngữ liệu'}</span>
                          {isReviewPassageOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                      {isReviewPassageOpen && (
                        <div className="p-4 border-t border-slate-200 bg-white space-y-2.5 max-h-64 overflow-y-auto">
                          {passageText && (
                            <div className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                              <ExamRichContent text={passageText} />
                            </div>
                          )}
                          {passageImg && (
                            <img
                              src={passageImg}
                              alt="Hình minh họa ngữ liệu"
                              className="max-h-56 rounded-md border border-slate-200 object-contain bg-white"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 sm:p-5 rounded-xl bg-[#FFFDF8] border border-[#DDD4C2] border-l-[3.5px] border-l-[#3B7CB8] text-sm sm:text-[15px] font-semibold text-[#2E2924] leading-relaxed font-sans">
                    <ExamRichContent text={activeReviewQ.content} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(activeReviewQ.options || []).map((opt) => {
                      const chosen = selectedOption === opt.key;
                      const showRes = Boolean(reviewFeedback);
                      const isCorr = showRes && reviewFeedback.correctOption === opt.key;
                      const isWrong = showRes && chosen && !reviewFeedback.isCorrect;

                      const circleState = showRes
                        ? isCorr
                          ? chosen
                            ? 'correct'
                            : 'missed'
                          : isWrong
                            ? 'wrong'
                            : 'idle'
                        : chosen
                          ? 'selected'
                          : 'idle';

                      return (
                        <button
                          key={opt.key}
                          type="button"
                          aria-pressed={chosen}
                          disabled={showRes}
                          onClick={() => setSelectedOption(opt.key)}
                          className={`group p-3.5 rounded-xl border-[1.5px] text-left text-xs sm:text-sm flex items-start gap-3.5 cursor-pointer disabled:cursor-default transition-all font-sans ${
                            isCorr
                              ? 'bg-[#ECF6F0] border-[#5EAD83] font-semibold text-[#1C4332]'
                              : isWrong
                                ? 'bg-[#FDF1ED] border-[#E49C8B] text-[#863B31]'
                                : chosen
                                  ? 'bg-[#FFF9F7] border-[#E4A495] font-semibold text-[#2F2420] shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                                  : 'bg-white border-[#DDD4C2] hover:border-[#CBBFA8] hover:bg-[#FFFDF8] text-[#332E28]'
                          }`}
                        >
                          <AnswerLetterCircle
                            letter={opt.key}
                            state={circleState}
                            size="sm"
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0 break-words pt-0.5 leading-relaxed">
                            <ExamRichContent text={opt.text || opt.content || ''} />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {reviewFeedback && (
                    <div className={`p-4 rounded-lg border text-xs sm:text-sm space-y-2.5 ${
                      reviewFeedback.isCorrect
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-rose-50/70 border-rose-200 text-rose-950'
                    }`}>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="font-black flex items-center gap-1.5">
                          {reviewFeedback.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <span>
                            {reviewFeedback.isCorrect
                              ? 'Chính xác!'
                              : `Chưa chính xác. Đáp án đúng là ${reviewFeedback.correctOption}.`}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-sm bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                          {reviewFeedback.isMastered
                            ? 'Đã thuộc hoàn toàn (3/3)'
                            : reviewFeedback.nextReviewDate
                              ? `Nhắc ôn tiếp: ${new Date(reviewFeedback.nextReviewDate).toLocaleDateString('vi-VN')}`
                              : 'Đã cập nhật lịch ôn SM-2'}
                        </span>
                      </div>

                      {reviewFeedback.explanation && (
                        <div className="pt-2 border-t border-slate-200/70 text-xs sm:text-[13px] leading-relaxed text-slate-800">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1">
                            Lời giải chi tiết
                          </div>
                          <ExamRichContent text={reviewFeedback.explanation} />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN (3/12): Clean Question Navigator & Compact SM-2 Profile */}
                <aside className="lg:col-span-3 bg-slate-50/60 p-4 space-y-3.5 overflow-y-auto">
                  {/* Question Number Navigator */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                        Danh sách câu ({activeReviewList.length})
                      </span>
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                      {activeReviewList.map((rq, idx) => {
                        const res = reviewResultsByIdx[idx];
                        const isCur = idx === reviewIdx;
                        return (
                          <button
                            key={rq.mistakeNotebookId || idx}
                            type="button"
                            onClick={() => {
                              setReviewIdx(idx);
                              setSelectedOption(res?.selectedOption || null);
                              setReviewFeedback(null);
                              questionStartRef.current = Date.now();
                            }}
                            className={`h-7 rounded-md text-[11px] font-bold tabular-nums border cursor-pointer transition-colors ${
                              isCur
                                ? 'bg-blue-600 text-white border-blue-600'
                                : res?.isCorrect
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                  : res
                                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* SM-2 Card for Current Question */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                      Hồ sơ SM-2 câu này
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-medium">Lý do sai gốc</span>
                      <span className={`px-2 py-0.5 rounded-sm border text-[10.5px] font-bold ${errorTagMeta.cls}`}>
                        {errorTagMeta.shortLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-medium">Số lần đã ôn</span>
                      <span className="font-bold text-slate-900 tabular-nums">{activeReviewQ.reviewCount || 0} lần</span>
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">Mốc thuộc bài SM-2</span>
                        <span className="font-black text-emerald-700 tabular-nums">{Math.min(3, streakNow)}/3</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`h-1.5 rounded-xs ${streakNow >= step ? 'bg-emerald-500' : 'bg-slate-200'}`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-500 pt-0.5">
                        Đúng liên tiếp 3 lần sẽ đánh dấu <strong>Đã thuộc</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Handwritten Personal Note Reminder (if any) */}
                  {activeReviewQ.studentNotes && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
                      <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1">
                        <PenLine className="w-3 h-3" />
                        <span>Ghi chú sổ tay của bạn</span>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-900 whitespace-pre-wrap break-words">
                        {activeReviewQ.studentNotes}
                      </p>
                    </div>
                  )}
                </aside>
              </div>

              {/* Footer Actions */}
              <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div className="flex items-center gap-2">
                  {reviewFeedback && onOpenAiTutorWithContext && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiTutorWithContext({
                          questionId: activeReviewQuestionId,
                          question: activeReviewQ.content,
                          skill: reviewSkillLabel || activeReviewQ.skillName,
                          options: (activeReviewQ.options || []).map((o) => `${o.key}. ${o.text || o.content || ''}`),
                          selectedWrong: !reviewFeedback.isCorrect ? selectedOption : undefined,
                          correctOption: reviewFeedback.correctOption
                        })
                      }
                      className="px-3 py-2 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Hỏi Gia sư AI</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {!reviewFeedback ? (
                    <button
                      type="button"
                      disabled={!selectedOption || submittingReview}
                      onClick={handleSubmitReviewAnswer}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer disabled:opacity-40"
                    >
                      {submittingReview ? 'Đang chấm...' : 'Kiểm tra đáp án'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextReviewQuestion}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{reviewIdx + 1 < activeReviewList.length ? 'Câu ôn tiếp theo' : 'Hoàn thành ôn tập'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Flag Question Modal for SM-2 Review */}
      <FlagQuestionModal
        isOpen={Boolean(reviewReportModalQ)}
        reportOnly
        onClose={() => setReviewReportModalQ(null)}
        questionPreview={reviewReportModalQ?.content || ''}
        onConfirm={({ reasonCode, note }) => {
          if (!reviewReportModalQ) return;
          addFlaggedQuestion({
            questionId: reviewReportModalQ.id,
            skillName: reviewReportModalQ.skillName || '',
            subjectName: 'Sổ tay lỗi sai SM-2',
            questionContent: reviewReportModalQ.content || '',
            options: Array.isArray(reviewReportModalQ.options) ? reviewReportModalQ.options : [],
            reasonCode,
            note,
            sourcePage: 'Ôn tập Sổ tay lỗi sai SM-2',
            reportedBy: currentUser?.fullName || currentUser?.email || 'Học sinh'
          });
          setReportedReviewIds((prev) => ({ ...prev, [reviewReportModalQ.id]: true }));
          setReviewReportModalQ(null);
          toast.success('Đã ghi nhận báo lỗi câu hỏi. Bạn có thể tiếp tục ôn tập.');
        }}
      />
    </div>
  );
}
