import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { makeQuestionDragProps } from '../../utils/aiQuestionDrag';
import confetti from 'canvas-confetti';
import {
  CalendarClock,
  CheckCircle2,
  XCircle,
  Sparkles,
  RefreshCw,
  Play,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bot,
  BookOpen,
  Save,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  Flag,
  PenLine,
  X
} from 'lucide-react';
import MathText from '../common/MathText';
import MathScratchpadButton from '../common/MathScratchpadButton';
import FlagQuestionModal from '../common/FlagQuestionModal';
import ExamRichContent from '../curriculum/ExamRichContent';
import { practiceService } from '../../services/practiceService';
import contentService from '../../services/contentService';
import { toast } from '../../context/ToastContext';
import { addFlaggedQuestion } from '../../utils/questionFlagStore';
import { carelessLabel, filterMistakes, groupMistakesBySubject, loadAllNotebookPages, mistakeTag, NOTEBOOK_BATCH_SIZE } from '../../utils/mistakeNotebook';

const COGNITIVE_TAG_META = {
  CARELESS: {
    label: 'Tính nhẩm sai / Nhầm dấu',
    shortLabel: 'Tính ẩu',
    cls: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  MISREAD_QUESTION: {
    label: 'Đọc sót dữ kiện / Nhầm yêu cầu',
    shortLabel: 'Đọc sót đề',
    cls: 'bg-purple-50 text-purple-800 border-purple-200'
  },
  MISSING_CONCEPT: {
    label: 'Chưa vững công thức / Lý thuyết',
    shortLabel: 'Chưa vững lý thuyết',
    cls: 'bg-rose-50 text-rose-700 border-rose-200'
  }
};

function subjectAccentBar(subject = '') {
  const normalized = String(subject || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  if (/\btoan\b|dinh luong|logic/.test(normalized)) return 'bg-blue-600';
  if (/tieng viet|ngu van|\bvan\b/.test(normalized)) return 'bg-amber-500';
  if (/tieng anh|ngoai ngu|english/.test(normalized)) return 'bg-indigo-600';
  if (/khoa hoc|vat ly|vat li|hoa hoc|sinh hoc|\bly\b|\bhoa\b|\bsinh\b/.test(normalized)) return 'bg-emerald-600';
  if (/lich su|dia ly|dia li|kinh te|phap luat|xa hoi|\bsu\b|\bdia\b/.test(normalized)) return 'bg-violet-600';
  return 'bg-slate-500';
}

const LOCAL_BOOK_STORAGE_KEY = 'veval_mistake_book_custom_v1';
const QUESTION_DETAIL_CACHE = new Map();
const IN_FLIGHT_QUESTION_FETCHES = new Map();
const DAILY_REVIEW_CACHE = new Map();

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

export default function MistakeNotebookSM2View({
  currentUser,
  onOpenAiTutorWithContext
}) {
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

  // Filters
  const [masteryFilter, setMasteryFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('ALL');
  const [visibleSkillCount, setVisibleSkillCount] = useState(NOTEBOOK_BATCH_SIZE);
  const [visibleBySubject, setVisibleBySubject] = useState({});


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
        setVisibleSkillCount(NOTEBOOK_BATCH_SIZE);
        setVisibleBySubject({});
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

  const enrichedItems = useMemo(() => filterMistakes(allItems, masteryFilter, tagFilter), [allItems, masteryFilter, tagFilter]);

  const changeFilter = (setter, value) => {
    setter(value);
    setVisibleSkillCount(NOTEBOOK_BATCH_SIZE);
    setVisibleBySubject({});
  };

  const subjectGroups = useMemo(() => groupMistakesBySubject(enrichedItems), [enrichedItems]);

  const dueQuestions = dailyReviewData?.questions || [];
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

  const skillReviewGroups = useMemo(() => {
    const map = new Map();
    enrichedItems.forEach((item) => {
      const key = item.skillId || item._skillName;
      if (!map.has(key)) {
        map.set(key, {
          skillId: item.skillId,
          skillName: item._skillName,
          subjectName: item._subjectName,
          totalCount: 0,
          unmasteredCount: 0,
          dueItems: [],
        });
      }
      const g = map.get(key);
      g.totalCount += 1;
      if (!item.isMastered) g.unmasteredCount += 1;
    });
    dueQuestions.forEach((dq) => {
      if ((masteryFilter !== 'ALL' || tagFilter !== 'ALL') &&
          !enrichedItems.some((item) => item.id === dq.mistakeNotebookId)) return;
      const key = dq.skillId || dq.skillName;
      if (!map.has(key)) {
        map.set(key, {
          skillId: dq.skillId,
          skillName: dq.skillName || 'Dạng bài trọng tâm',
          subjectName: 'Chuyên đề ĐGNL',
          totalCount: 0,
          unmasteredCount: 0,
          dueItems: [],
        });
      }
      map.get(key).dueItems.push(dq);
    });
    return Array.from(map.values()).sort((a, b) => b.dueItems.length - a.dueItems.length || b.unmasteredCount - a.unmasteredCount);
  }, [enrichedItems, dueQuestions, masteryFilter, tagFilter]);

  const openIndex = enrichedItems.findIndex((i) => i.id === openMistakeId);
  const activeBookItem = openIndex >= 0 ? enrichedItems[openIndex] : null;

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
      <div className={isBookFullscreen ? 'fixed inset-0 z-50 bg-slate-100/95 p-4 sm:p-6 overflow-y-auto flex flex-col gap-3' : 'space-y-4 animate-fade'}>
        {/* Book Top Navigation Strip (Nút Lưu trang sổ & Phóng to đặt gọn ở thanh ngoài) */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-2xs shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIsBookFullscreen(false);
                setOpenMistakeId(null);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-extrabold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Danh sách câu sai ({enrichedItems.length})</span>
            </button>
            <span className="text-xs font-bold text-slate-400">
              Trang {openIndex + 1} / {enrichedItems.length}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={openIndex <= 0}
              onClick={() => setOpenMistakeId(enrichedItems[openIndex - 1].id)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              disabled={openIndex >= enrichedItems.length - 1}
              onClick={() => setOpenMistakeId(enrichedItems[openIndex + 1].id)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <span>Sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsBookFullscreen((v) => !v)}
              title={isBookFullscreen ? 'Thu nhỏ cuốn sổ' : 'Phóng to cuốn sổ toàn màn hình'}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isBookFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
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
                className="px-3 py-1.5 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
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
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-rose-300 hover:text-rose-700 text-slate-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Báo lỗi</span>
            </button>

            <button
              type="button"
              disabled={savingBookPage}
              onClick={handleSaveBookPage}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingBookPage ? 'Đang lưu...' : 'Lưu trang sổ'}</span>
            </button>
          </div>
        </div>

        {/* CLEAN RULED 2-PAGE NOTEBOOK SPREAD (THIN 7PX SAGE GREEN #7B9268 BOOK RIM + PALE YELLOW RULED PAPER) */}
        <div className={`rounded-xl bg-[#7B9268] p-[7px] border border-[#5E724E] shadow-md ${isBookFullscreen ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
          <div className={`rounded-lg border border-[#D7C7A3] overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-[#FEFAE8] ${isBookFullscreen ? 'flex-1 min-h-0' : 'min-h-[600px]'}`}>
            {/* ==================== MẶT TRÁI (TRANG ĐỀ BÀI - GIẤY KẺ NGANG SẠCH) ==================== */}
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
              className="notebook-paper-ruled p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#DFD1B0] flex flex-col overflow-y-auto cursor-grab active:cursor-grabbing"
            >
              {/* ĐẦU TRANG */}
              <div className="pb-4 mb-4 border-b border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {activeBookItem._stepOrder && (
                      <span className="px-2 py-0.5 rounded-sm bg-blue-600 text-white text-[10.5px] font-black">
                        Chặng #{activeBookItem._stepOrder}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-700 text-[10.5px] font-bold">
                      {activeBookItem._subjectName}
                    </span>
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-900">
                    {activeBookItem.nextReviewDate
                      ? `Nhắc ôn: ${new Date(activeBookItem.nextReviewDate).toLocaleDateString('vi-VN')}`
                      : 'Sổ tay SM-2'}
                  </span>
                </div>

                {activeBookItem._chapterName && (
                  <div className="text-xs font-bold text-slate-900">
                    <span className="text-slate-900 font-black uppercase text-[10px] mr-1.5">Chương:</span>
                    {activeBookItem._chapterName}
                  </div>
                )}
                {activeBookItem._lessonName && (
                  <div className="text-xs font-bold text-slate-900">
                    <span className="text-slate-900 font-black uppercase text-[10px] mr-1.5">Bài:</span>
                    {activeBookItem._lessonName}
                  </div>
                )}
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug pt-0.5">
                  {activeBookItem._skillName}
                </h2>
              </div>

              {/* NỘI DUNG CÂU HỎI & ĐÁP ÁN SAI / ĐÚNG */}
              <div className="flex-1 space-y-5">
                {(activeBookItem._passageContent || activeBookItem._passageImageUrl) && (
                  <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setIsBookPassageOpen((v) => !v)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-slate-50/80 hover:bg-slate-100/70 text-left cursor-pointer transition-colors"
                    >
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-900 truncate">
                        {activeBookItem._passageTitle || 'Ngữ liệu / Bảng số liệu'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 shrink-0">
                        <span>{isBookPassageOpen ? 'Thu gọn' : 'Xem ngữ liệu'}</span>
                        {isBookPassageOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    {isBookPassageOpen && (
                      <div className="p-3.5 border-t border-slate-200 bg-white text-xs sm:text-sm text-slate-800 leading-relaxed max-h-60 overflow-y-auto space-y-2">
                        {activeBookItem._passageContent && (
                          <ExamRichContent text={activeBookItem._passageContent} />
                        )}
                        {activeBookItem._passageImageUrl && (
                          <img
                            src={activeBookItem._passageImageUrl}
                            alt="Hình minh họa ngữ liệu"
                            className="max-h-48 rounded-md border border-slate-200 object-contain bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-900">
                    Nội dung câu hỏi
                  </div>
                  <div className="p-3.5 rounded-lg bg-white border border-slate-200 text-sm sm:text-[15px] font-semibold text-slate-900 leading-relaxed">
                    {activeBookItem._content ? (
                      <ExamRichContent text={activeBookItem._content} />
                    ) : (
                      <span className="text-slate-400 italic">Đang tải nội dung câu hỏi từ ngân hàng đề...</span>
                    )}
                  </div>
                </div>

                {/* Danh sách đáp án A, B, C, D hiện rõ Đúng / Sai */}
                {activeBookItem._options.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-900">
                        Các phương án trả lời
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          activeBookItem._wrongOption ? 'text-rose-600' : 'text-amber-700'
                        }`}
                      >
                        {activeBookItem._wrongOption
                          ? `Bạn đã chọn: ${activeBookItem._wrongOption}`
                          : 'Bạn chưa chọn đáp án (bỏ trống)'}
                      </span>
                    </div>
                    {activeBookItem._options.map((opt) => {
                      const isRight = opt.key === activeBookItem._correctOption;
                      const isWrongPick = opt.key === activeBookItem._wrongOption && !isRight;
                      return (
                        <div
                          key={opt.key}
                          className={`p-3 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${
                            isRight
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                              : isWrongPick
                                ? 'bg-rose-50 border-rose-400 text-rose-950 font-semibold'
                                : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-black shrink-0 ${
                              isRight
                                ? 'bg-emerald-600 text-white'
                                : isWrongPick
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {opt.key}
                          </span>
                          <div className="flex-1 min-w-0 break-words pt-0.5">
                            <ExamRichContent text={opt.content} />
                          </div>
                          {isRight && (
                            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-black text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" /> Đúng
                            </span>
                          )}
                          {isWrongPick && (
                            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-black text-rose-600">
                              <XCircle className="w-4 h-4" /> Bạn đã chọn
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeBookItem._explanation ? (
                  <div className="pt-4 border-t border-slate-200 space-y-1.5">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-900">
                      Lời giải tham khảo
                    </div>
                    <div className="p-3.5 rounded-lg bg-white border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      <ExamRichContent text={activeBookItem._explanation} />
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs text-slate-500">Câu hỏi này chưa có lời giải chi tiết.</span>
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
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        Hỏi Gia sư AI giải thích →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ==================== MẶT PHẢI (TRANG KIẾN THỨC & GHI CHÉP CHỮ VIẾT TAY) ==================== */}
            <div className="notebook-paper-ruled p-5 sm:p-6 flex flex-col gap-4 overflow-y-auto">
              {/* 1. SAI CHỖ NÀO? */}
              <div className="pb-3.5 border-b border-slate-200 space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-rose-600">
                    1. Sai chỗ nào?
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cycleTag(-1)}
                      title="Nguyên nhân trước"
                      className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <select
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      className="px-2.5 py-1.5 rounded-md border border-rose-200 bg-rose-50/70 text-xs font-bold text-rose-900 outline-none cursor-pointer"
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
                      className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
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
                  className="font-handwriting w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-[16px] text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 outline-none focus:border-rose-400"
                />
              </div>

              {/* 2. CÔNG THỨC & KIẾN THỨC ÁP DỤNG */}
              <div className="flex-1 flex flex-col min-h-0 space-y-2">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="text-xs font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>2. Gợi ý kiến thức &amp; Phương pháp ôn tập</span>
                  </div>
                </div>

                <div
                  className={`flex-1 p-4 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 leading-relaxed overflow-y-auto transition-all ${
                    isBookFullscreen
                      ? 'min-h-0'
                      : isBookPassageOpen
                        ? 'min-h-[360px] max-h-[640px]'
                        : 'min-h-[250px] max-h-[380px]'
                  }`}
                >
                  {editFormula ? <MathText text={editFormula} /> : (
                    <span className="text-slate-400 italic">Chưa có gợi ý kiến thức cho dạng bài này.</span>
                  )}
                </div>
              </div>

              {/* 3. GHI CHÚ CÁ NHÂN (PHONG CÁCH CHỮ VIẾT TAY TRÊN GIẤY KẺ DÒNG) */}
              <div className="pt-3 border-t border-slate-200 space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-900 inline-flex items-center gap-1.5">
                    <PenLine className="w-3.5 h-3.5 text-slate-900" />
                    <span>3. Ghi chú cá nhân</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsNotesOpen((v) => !v)}
                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-900 inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>{isNotesOpen ? 'Xem dạng chữ viết tay' : (editNotes.trim() ? 'Sửa ghi chú' : 'Viết ghi chú')}</span>
                    {isNotesOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {isNotesOpen ? (
                  <textarea
                    rows={4}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Viết mẹo làm bài nhanh, dấu hiệu nhận biết hoặc bẫy cần nhớ của riêng bạn..."
                    className="font-handwriting notebook-lined-note w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-[18px] text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 outline-none focus:border-blue-500"
                  />
                ) : editNotes.trim() ? (
                  <div
                    onClick={() => setIsNotesOpen(true)}
                    title="Nhấn để chỉnh sửa ghi chú"
                    className="font-handwriting notebook-lined-note w-full px-4 py-2.5 rounded-lg border border-slate-200 text-[18px] text-slate-900 whitespace-pre-wrap break-words cursor-text"
                  >
                    {editNotes}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsNotesOpen(true)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 bg-white hover:bg-slate-50 text-left text-xs text-slate-500 italic cursor-pointer transition-colors"
                  >
                    Nhấn để viết ghi chú cá nhân bằng nét chữ viết tay...
                  </button>
                )}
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
  // VIEW 1: OUTER LIST OF ALL WRONG QUESTIONS (WITH STAGE # & TOPIC)
  // =========================================================================
  return (
    <div className="space-y-4 animate-fade">
      {/* Compact Summary & Review Action Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1.5 rounded-xl bg-rose-50/80 border border-rose-200/80 text-xs font-bold text-slate-700">
            Cần ôn: <strong className="text-rose-600">{unmasteredCount}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs font-bold text-slate-700">
            Đã thuộc: <strong className="text-emerald-600">{masteredCount}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={loadingDueReview && dueQuestions.length === 0}
            onClick={() => handleStartReviewSession(null)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
          >
            {loadingDueReview && dueQuestions.length === 0 ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-white" />
            )}
            <span>
              {loadingDueReview && dueQuestions.length === 0
                ? 'Đang tải lịch ôn...'
                : `Ôn tập tất cả đến hạn (${dueQuestions.length})`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => loadNotebookAndDue(false)}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Ôn tập riêng theo từng dạng bài */}
      {!loading && skillReviewGroups.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Ôn tập riêng theo từng dạng bài
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold tabular-nums">
                {skillReviewGroups.length} dạng
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              {visibleSkillCount > NOTEBOOK_BATCH_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleSkillCount(NOTEBOOK_BATCH_SIZE)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
                >
                  Thu gọn
                </button>
              )}
              {skillReviewGroups.length > visibleSkillCount && (
                <button
                  type="button"
                  onClick={() => setVisibleSkillCount((count) => count + NOTEBOOK_BATCH_SIZE)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  Xem thêm ({Math.min(NOTEBOOK_BATCH_SIZE, skillReviewGroups.length - visibleSkillCount)} dạng)
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {skillReviewGroups.slice(0, visibleSkillCount).map((grp) => {
              const hasDue = grp.dueItems.length > 0;
              return (
                <div
                  key={grp.skillId || grp.skillName}
                  className="group rounded-lg border border-slate-200 bg-slate-50/40 hover:bg-white hover:border-blue-300 px-3.5 py-3 flex items-center justify-between gap-3 min-w-0 transition-colors"
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`w-1 self-stretch rounded-xs shrink-0 ${subjectAccentBar(grp.subjectName)}`}
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-[13px] font-bold text-slate-900 line-clamp-1 break-words" title={grp.skillName}>
                        <MathText text={grp.skillName} />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {grp.subjectName && (
                          <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-600 text-[10.5px] font-semibold">
                            {grp.subjectName}
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.5 rounded-sm border text-[10.5px] font-bold tabular-nums ${
                            grp.unmasteredCount > 0
                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {grp.unmasteredCount} câu cần ôn
                        </span>
                        {hasDue && (
                          <span className="px-1.5 py-0.5 rounded-sm bg-blue-600 text-white text-[10.5px] font-bold tabular-nums">
                            {grp.dueItems.length} đến hạn
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!hasDue}
                    onClick={() => handleStartReviewSession(grp)}
                    className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                      hasDue
                        ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                        : 'bg-white border border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {!hasDue && loadingDueReview ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Đang tải...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>Ôn dạng này</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold">
          {[
            { id: 'ALL', label: `Tất cả (${allItems.length})` },
            { id: 'UNMASTERED', label: `Cần ôn (${unmasteredCount})` },
            { id: 'MASTERED', label: `Đã thuộc (${masteredCount})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => changeFilter(setMasteryFilter, f.id)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                masteryFilter === f.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          {[
            { id: 'ALL', label: 'Mọi nguyên nhân' },
            { id: 'MISSING_CONCEPT', label: 'Chưa vững lý thuyết' },
            { id: 'MISREAD_QUESTION', label: 'Đọc sót đề' },
            { id: 'CARELESS_GENERAL', label: 'Bất cẩn' },
            { id: 'CARELESS_CALCULATION', label: 'Tính ẩu' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => changeFilter(setTagFilter, t.id)}
              className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                tagFilter === t.id
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Wrong Questions List */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white py-16 text-center text-xs text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
          Đang tải danh sách câu sai và đồng bộ nội dung đề bài...
        </div>
      ) : enrichedItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <BookOpen className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">{allItems.length ? 'Không có câu sai phù hợp bộ lọc' : 'Chưa có câu làm sai nào trong sổ tay'}</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {allItems.length ? 'Hãy chọn bộ lọc khác để xem các câu trong sổ tay.' : 'Các câu bạn làm sai trong quá trình học P-L-A-R sẽ tự động được lưu tại đây kèm thứ tự Chặng, Chương, Bài và Dạng bài.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {subjectGroups.map((group) => {
            const visibleCount = visibleBySubject[group.key] || NOTEBOOK_BATCH_SIZE;
            return (
            <section key={group.key} aria-label={`Sổ tay môn ${group.subject}`} className="space-y-3.5">
              <div className="inline-flex items-center gap-3 pb-2.5 border-b-2 border-slate-200/90 max-w-full">
                <span aria-hidden="true" className={`w-1.5 h-7 rounded-full ${subjectAccentBar(group.subject)} shrink-0`} />
                <h3 className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight leading-tight">
                  {group.subject}
                </h3>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-sm font-bold tabular-nums shrink-0">
                  {group.items.length} câu
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {group.items.slice(0, visibleCount).map((item, idx) => {
            const tag = mistakeTag(item);
            const tagMeta = COGNITIVE_TAG_META[tag];
            return (
              <button
                key={item.id || idx}
                type="button"
                onClick={() => setOpenMistakeId(item.id)}
                {...makeQuestionDragProps({
                  questionId: item.questionId,
                  skillId: item.skillId,
                  skill: item._skillName,
                  question: item._content || '',
                  options: (item._options || []).map((o) => `${o.key}. ${o.text || o.content || ''}`),
                  selectedWrong: item._wrongOption || undefined,
                  correctOption: item._correctOption || undefined,
                })}
                className="group w-full min-w-0 overflow-hidden text-left bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md p-4 transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between gap-3"
              >
                <div className="min-w-0 space-y-2">
                  {/* Top row: Stage # + Subject + Status */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {item._stepOrder && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10.5px] font-black">
                          Chặng #{item._stepOrder}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10.5px] font-bold">
                        {item._subjectName}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tagMeta.cls}`}>
                      {tag === 'CARELESS' ? carelessLabel(item._subjectName) : tagMeta.shortLabel}
                    </span>
                  </div>

                  {/* Chapter > Lesson > Pattern */}
                  <div className="text-xs font-extrabold text-slate-900 leading-snug break-words">
                    <MathText text={item._skillName} />
                  </div>
                  {(item._chapterName || item._lessonName) && (
                    <div className="text-[11px] text-slate-500 truncate">
                      {[item._chapterName, item._lessonName].filter(Boolean).join(' › ')}
                    </div>
                  )}

                  {/* Real question content preview */}
                  <div className="text-xs text-slate-700 line-clamp-2 leading-relaxed pt-1 border-t border-slate-100">
                    {item._content ? (
                      <MathText text={item._content} />
                    ) : (
                      <span className="text-slate-400 italic">Nhấn để mở chi tiết câu hỏi #{idx + 1}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] font-bold">
                  <span className={item.isMastered ? 'text-emerald-600 flex items-center gap-1' : 'text-rose-600 flex items-center gap-1'}>
                    {item.isMastered ? (
                      <><CheckCircle2 className="w-3.5 h-3.5" /> Đã thuộc</>
                    ) : (
                      <><CalendarClock className="w-3.5 h-3.5" /> Ôn lại: {item.nextReviewDate ? new Date(item.nextReviewDate).toLocaleDateString('vi-VN') : 'Hôm nay'}</>
                    )}
                  </span>
                  <span className="text-blue-600 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                    Mở trang sổ <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <span aria-live="polite" className="text-xs font-medium text-slate-500">Đang hiện {Math.min(visibleCount, group.items.length)}/{group.items.length} câu</span>
                {visibleCount > NOTEBOOK_BATCH_SIZE && (
                  <button
                    type="button"
                    onClick={() => setVisibleBySubject((counts) => ({ ...counts, [group.key]: NOTEBOOK_BATCH_SIZE }))}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Thu gọn
                  </button>
                )}
                {visibleCount < group.items.length && (
                  <button type="button"
                    onClick={() => setVisibleBySubject((counts) => ({ ...counts, [group.key]: visibleCount + NOTEBOOK_BATCH_SIZE }))}
                    className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-extrabold text-blue-700 hover:bg-blue-50 shadow-2xs transition-colors cursor-pointer"
                    aria-label={`Xem thêm câu sai môn ${group.subject}`}>
                    Xem thêm ({Math.min(NOTEBOOK_BATCH_SIZE, group.items.length - visibleCount)} câu)
                  </button>
                )}
              </div>
            </section>
            );
          })}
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
                    onClick={() => setIsReviewMode(false)}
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

                  <div className="p-4 sm:p-5 rounded-lg bg-slate-50/80 border border-slate-200 text-sm sm:text-[15px] font-semibold text-slate-900 leading-relaxed">
                    <ExamRichContent text={activeReviewQ.content} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(activeReviewQ.options || []).map((opt) => {
                      const chosen = selectedOption === opt.key;
                      const showRes = Boolean(reviewFeedback);
                      const isCorr = showRes && reviewFeedback.correctOption === opt.key;
                      const isWrong = showRes && chosen && !reviewFeedback.isCorrect;

                      return (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={showRes}
                          onClick={() => setSelectedOption(opt.key)}
                          className={`p-3.5 rounded-lg border text-left text-xs sm:text-sm flex items-start gap-2.5 cursor-pointer transition-all ${
                            isCorr
                              ? 'bg-emerald-50 border-emerald-500 font-bold text-emerald-950'
                              : isWrong
                                ? 'bg-rose-50 border-rose-400 text-rose-950'
                                : chosen
                                  ? 'bg-blue-50 border-blue-500 font-bold text-blue-950'
                                  : 'bg-white border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          <span className={`w-6 h-6 rounded-md text-xs font-black flex items-center justify-center shrink-0 ${
                            isCorr
                              ? 'bg-emerald-600 text-white'
                              : isWrong
                                ? 'bg-rose-600 text-white'
                                : chosen
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 text-slate-700'
                          }`}>
                            {opt.key}
                          </span>
                          <div className="flex-1 min-w-0 break-words pt-0.5">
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
                      <p className="font-handwriting text-[16px] leading-snug text-slate-900 whitespace-pre-wrap break-words">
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
