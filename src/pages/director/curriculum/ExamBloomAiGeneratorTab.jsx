import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  ArrowRight,
  Check,
  Database,
  PenTool,
  RefreshCw,
  Loader2,
  Plus,
  Minus,
  Trash2,
  RotateCcw,
  Search,
  ChevronDown,
  ChevronUp,
  Bookmark,
  X
} from 'lucide-react';
import aiService from '../../../services/aiService.js';
import contentService from '../../../services/contentService.js';
import CurriculumStudioEditor from './DirectorCurriculumStudioEditor.jsx';
import ExamRichContent from './DirectorExamRichContent.jsx';
import DiscriminationControl from './DirectorDiscriminationControl.jsx';
import { useToast } from '../../../context/ToastContext.jsx';
import {
  applyExamStudioQuestionUpdate,
  buildExamStudioPattern,
  formatSubjectLabel,
  getDiscriminationTierMeta
} from '../../../utils/examParserUtils.js';
import { extractGradeFromName, foldVietnamese } from '../../../utils/examCurriculumMatcher.js';
import {
  BLOOM_LEVEL_DETAILS,
  normalizeGeneratedExerciseToDraft
} from '../../../utils/examOrganizerUtils.js';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

const BLOOM_PRESETS = [
  { id: 'all6', label: 'Đều 6 mức', counts: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 } },
  { id: 'dgnl', label: 'Chuẩn ĐGNL', counts: { 1: 1, 2: 2, 3: 2, 4: 1, 5: 0, 6: 0 } },
  { id: 'vdc', label: 'Vận dụng cao', counts: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 1, 6: 1 } }
];

const QUESTION_FORMAT_OPTIONS = [
  {
    id: 'mcq_standard',
    label: 'Trắc nghiệm 4 lựa chọn',
    prompt: 'Trắc nghiệm 4 phương án A/B/C/D chuẩn ĐGNL, nhiễu hợp lý'
  },
  {
    id: 'real_world',
    label: 'Bài toán thực tế',
    prompt: 'Gắn bối cảnh thực tế đời sống/khoa học để vận dụng kiến thức'
  },
  {
    id: 'data_table_chart',
    label: 'Bảng số liệu / Đồ thị',
    prompt: 'Khai thác dữ liệu từ bảng số liệu, đồ thị hoặc biểu đồ định lượng'
  },
  {
    id: 'multi_statement',
    label: 'Đúng / Sai nhiều ý',
    prompt: 'Cho 4 mệnh đề/phát biểu và yêu cầu xác định phát biểu đúng/sai hoặc số phát biểu đúng'
  },
  {
    id: 'reading_context',
    label: 'Ngữ liệu / Tình huống',
    prompt: 'Dựa trên đoạn ngữ liệu ngắn hoặc tình huống thí nghiệm để suy luận'
  },
  {
    id: 'error_trap',
    label: 'Bẫy tư duy / Lỗi sai',
    prompt: 'Tập trung vào lỗi sai kinh điển hoặc bẫy tư duy học sinh hay mắc'
  },
  {
    id: 'logic_fill',
    label: 'Suy luận / Điền khuyết',
    prompt: 'Suy luận điều kiện cần-đủ, điền khuyết lập luận hoặc hoàn thiện chuỗi biến đổi'
  }
];

function normalizeExistingQuestion(raw, source = 'bank') {
  const id = String(raw?.questionId || raw?.id || `${source}_${Math.random().toString(36).slice(2, 9)}`);
  const content = String(raw?.contentLatex ?? raw?.content ?? '').trim();

  let options = { A: '', B: '', C: '', D: '' };
  if (Array.isArray(raw?.options) && raw.options.length > 0) {
    raw.options.forEach((opt, idx) => {
      const k = String(opt?.key || OPTION_KEYS[idx] || '').toUpperCase().slice(0, 1);
      if (OPTION_KEYS.includes(k)) {
        options[k] = typeof opt === 'string' ? opt : String(opt?.content ?? opt?.text ?? '');
      }
    });
  } else if (raw?.options && typeof raw.options === 'object') {
    OPTION_KEYS.forEach((k) => {
      options[k] = String(raw.options[k] ?? raw.options[k.toLowerCase()] ?? '');
    });
  } else {
    options = {
      A: String(raw?.optionA ?? ''),
      B: String(raw?.optionB ?? ''),
      C: String(raw?.optionC ?? ''),
      D: String(raw?.optionD ?? '')
    };
  }

  const rawCorrect = String(raw?.correctOption ?? raw?.correct_option ?? 'A').trim().toUpperCase().slice(0, 1);
  const correctOption = OPTION_KEYS.includes(rawCorrect) ? rawCorrect : 'A';
  const bloomLevel = Math.min(6, Math.max(1, Number(raw?.difficultyLevel ?? raw?.bloomLevel ?? raw?.bloom_level ?? 2) || 2));

  return {
    id,
    source,
    questionNumber: raw?.questionNumber || null,
    content,
    options,
    correctOption,
    difficultyLevel: bloomLevel,
    explanation: String(raw?.explanation ?? raw?.solution ?? '').trim(),
    itemDiscriminationA: Number(raw?.itemDiscriminationA ?? raw?.discrimination ?? 0) || null,
    discriminationTier: raw?.discriminationTier || null,
    createdAt: raw?.createdAt || null
  };
}

/**
 * ExamBloomAiGeneratorTab — Compact AI 6-Level Bloom Generator + Existing Skill Bank + Guide Bookmark Drawer
 */
export default function ExamBloomAiGeneratorTab({
  flatCurriculumNodes = [],
  drafts = [],
  setDrafts,
  selectedSkillNode,
  onSelectSkillNode,
  onOpenSkillPicker,
  onZoomImage
}) {
  const { toast } = useToast();

  // Skill explorer filters
  const [domainFilter, setDomainFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [chapterFilter, setChapterFilter] = useState('ALL');
  const [skillSearch, setSkillSearch] = useState('');

  // Question formats (multi-select + custom)
  const [selectedFormats, setSelectedFormats] = useState(['mcq_standard']);
  const [customFormatText, setCustomFormatText] = useState('');
  const [referenceQuestion, setReferenceQuestion] = useState(null);
  const [avoidDuplicateExisting, setAvoidDuplicateExisting] = useState(true);

  // Bloom generation controls
  const [bloomCounts, setBloomCounts] = useState({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 });
  const [extraContext, setExtraContext] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(null);
  const [regeneratingDraftId, setRegeneratingDraftId] = useState(null);
  const [savingDraftId, setSavingDraftId] = useState(null);
  const [savingAllToDb, setSavingAllToDb] = useState(false);

  // Existing questions bank (DB) for selected skill
  const [bankQuestions, setBankQuestions] = useState([]);
  const [loadingBank, setLoadingBank] = useState(false);
  const [bankError, setBankError] = useState('');
  const [bankBloomFilter, setBankBloomFilter] = useState(0);
  const [bankSearch, setBankSearch] = useState('');
  const [expandedExplanationIds, setExpandedExplanationIds] = useState({});

  // Right panel active tab: 'existing' | 'queue'
  const [rightTab, setRightTab] = useState(drafts.length > 0 ? 'queue' : 'existing');

  // Right-edge Guide Bookmark Drawer
  const [guideOpen, setGuideOpen] = useState(false);

  // Full-screen Studio editor target: { mode: 'draft' | 'bank', item, label } | null
  const [studioTarget, setStudioTarget] = useState(null);

  // Queue filter & inline editing state
  const [statusFilter, setStatusFilter] = useState('pending');
  const [bloomQueueFilter, setBloomQueueFilter] = useState(0);
  const [editingDraftId, setEditingDraftId] = useState(null);

  const domainOptions = useMemo(() => {
    const counts = new Map();
    flatCurriculumNodes.forEach((n) => {
      const name = n.domainName || 'Tổng hợp';
      counts.set(name, (counts.get(name) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [flatCurriculumNodes]);

  const chapterOptions = useMemo(() => {
    const counts = new Map();
    flatCurriculumNodes.forEach((n) => {
      if (domainFilter !== 'ALL' && (n.domainName || 'Tổng hợp') !== domainFilter) return;
      const g = n.grade || extractGradeFromName(n.chapterName) || extractGradeFromName(n.lessonName);
      if (gradeFilter !== 'ALL' && String(g || '') !== String(gradeFilter)) return;
      const ch = n.chapterName || 'Chưa phân chương';
      counts.set(ch, (counts.get(ch) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [flatCurriculumNodes, domainFilter, gradeFilter]);

  const filteredSkillNodes = useMemo(() => {
    const qFold = foldVietnamese(skillSearch);
    return flatCurriculumNodes.filter((n) => {
      if (domainFilter !== 'ALL' && (n.domainName || 'Tổng hợp') !== domainFilter) return false;
      const g = n.grade || extractGradeFromName(n.chapterName) || extractGradeFromName(n.lessonName);
      if (gradeFilter !== 'ALL' && String(g || '') !== String(gradeFilter)) return false;
      if (chapterFilter !== 'ALL' && (n.chapterName || 'Chưa phân chương') !== chapterFilter) return false;
      if (qFold) {
        const hay = n.searchText || foldVietnamese(`${n.domainName} ${n.chapterName} ${n.lessonName} ${n.patternName}`);
        if (!hay.includes(qFold)) return false;
      }
      return true;
    });
  }, [flatCurriculumNodes, domainFilter, gradeFilter, chapterFilter, skillSearch]);

  const effectiveSkillNode = selectedSkillNode || filteredSkillNodes[0] || flatCurriculumNodes[0] || null;
  const effectiveGrade =
    extractGradeFromName(effectiveSkillNode?.chapterName) ||
    extractGradeFromName(effectiveSkillNode?.lessonName) ||
    effectiveSkillNode?.grade ||
    (gradeFilter !== 'ALL' ? Number(gradeFilter) : 12);

  const fetchExistingQuestionsForSkill = useCallback(async (skillId) => {
    if (!skillId) {
      setBankQuestions([]);
      return;
    }
    setLoadingBank(true);
    setBankError('');
    try {
      const res = await contentService.getQuestionsBySkill(skillId);
      const rawList = Array.isArray(res)
        ? res
        : Array.isArray(res?.questions)
        ? res.questions
        : Array.isArray(res?.data?.questions)
        ? res.data.questions
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setBankQuestions(rawList.map((item) => normalizeExistingQuestion(item, 'bank')).filter((q) => q.content));
    } catch (err) {
      setBankQuestions([]);
      setBankError(err?.message || 'Không tải được kho câu hỏi của kỹ năng này.');
    } finally {
      setLoadingBank(false);
    }
  }, []);

  useEffect(() => {
    setReferenceQuestion(null);
    setBankBloomFilter(0);
    setBankSearch('');
    if (effectiveSkillNode?.skillId) {
      fetchExistingQuestionsForSkill(effectiveSkillNode.skillId);
    } else {
      setBankQuestions([]);
    }
  }, [effectiveSkillNode?.skillId, fetchExistingQuestionsForSkill]);

  const combinedExistingQuestions = bankQuestions;

  const existingBloomCoverage = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    bankQuestions.forEach((q) => {
      const lvl = Math.min(6, Math.max(1, Number(q.difficultyLevel) || 2));
      counts[lvl] += 1;
    });
    return counts;
  }, [bankQuestions]);

  const visibleExistingQuestions = useMemo(() => {
    const qFold = foldVietnamese(bankSearch);
    return bankQuestions.filter((q) => {
      if (bankBloomFilter > 0 && Number(q.difficultyLevel) !== bankBloomFilter) return false;
      if (qFold) {
        const hay = foldVietnamese(`${q.content} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D}`);
        if (!hay.includes(qFold)) return false;
      }
      return true;
    });
  }, [bankQuestions, bankBloomFilter, bankSearch]);

  const totalToGenerate = Object.values(bloomCounts).reduce((s, v) => s + (Number(v) || 0), 0);
  const pendingCount = drafts.filter((d) => d.status === 'pending').length;
  const approvedCount = drafts.filter((d) => d.status === 'approved').length;
  const rejectedCount = drafts.filter((d) => d.status === 'rejected').length;

  const visibleDrafts = useMemo(() => {
    return drafts.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (bloomQueueFilter > 0 && Number(d.difficultyLevel) !== bloomQueueFilter) return false;
      return true;
    });
  }, [drafts, statusFilter, bloomQueueFilter]);

  const adjustBloomCount = (level, delta) => {
    setBloomCounts((prev) => ({
      ...prev,
      [level]: Math.min(5, Math.max(0, (Number(prev[level]) || 0) + delta))
    }));
  };

  const toggleQuestionFormat = (formatId) => {
    setSelectedFormats((prev) => {
      if (prev.includes(formatId)) {
        return prev.length === 1 && !customFormatText.trim() ? prev : prev.filter((id) => id !== formatId);
      }
      return [...prev, formatId];
    });
  };

  const handleFillMissingBloomLevels = () => {
    const next = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    let missing = 0;
    for (let lvl = 1; lvl <= 6; lvl++) {
      if ((existingBloomCoverage[lvl] || 0) === 0) {
        next[lvl] = 1;
        missing += 1;
      }
    }
    if (missing === 0) {
      setBloomCounts({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 });
      toast.info('Kỹ năng này đã phủ đủ 6 bậc Bloom — đã đặt đều 1 câu/bậc.');
    } else {
      setBloomCounts(next);
      toast.success(`Đã tự động chọn ${missing} bậc Bloom đang trống.`);
    }
  };

  const buildFormatDirective = () => {
    const parts = QUESTION_FORMAT_OPTIONS.filter((f) => selectedFormats.includes(f.id)).map((f) => f.prompt);
    if (customFormatText.trim()) {
      parts.push(`Dạng câu hỏi tùy chỉnh: ${customFormatText.trim()}`);
    }
    return parts.length > 0 ? `Hình thức câu hỏi yêu cầu: ${parts.join('; ')}.` : '';
  };

  const buildDedupeDirective = () => {
    if (!avoidDuplicateExisting || combinedExistingQuestions.length === 0) return '';
    const snippets = combinedExistingQuestions
      .slice(0, 6)
      .map((q, i) => `(${i + 1}) ${q.content.replace(/\s+/g, ' ').slice(0, 95)}`)
      .join(' | ');
    return `TUYỆT ĐỐI KHÔNG TRÙNG LẶP với các câu hỏi đã có trong ngân hàng: ${snippets}.`;
  };

  const handleGenerateBloomQuestions = async () => {
    if (generating) return;
    if (!effectiveSkillNode) {
      toast.warning('Vui lòng chọn một Kỹ năng / Dạng bài trước khi sinh câu hỏi.');
      return;
    }
    if (totalToGenerate <= 0) {
      toast.warning('Vui lòng chọn ít nhất 1 câu hỏi ở một trong 6 mức độ Bloom.');
      return;
    }

    const activeLevels = BLOOM_LEVEL_DETAILS.filter((b) => (Number(bloomCounts[b.level]) || 0) > 0);
    setGenerating(true);
    setGenProgress({ currentLevel: activeLevels[0].level, doneSteps: 0, totalSteps: activeLevels.length, label: '' });

    const newDrafts = [];
    let failedLevels = 0;

    const formatDirective = buildFormatDirective();
    const dedupeDirective = buildDedupeDirective();
    const referenceDirective = referenceQuestion
      ? `Tham khảo phong cách/cấu trúc của câu mẫu sau nhưng thay đổi hoàn toàn số liệu và ngữ cảnh: "${referenceQuestion.content.replace(/\s+/g, ' ').slice(0, 180)}".`
      : '';

    try {
      for (let i = 0; i < activeLevels.length; i++) {
        const b = activeLevels[i];
        const count = Number(bloomCounts[b.level]) || 1;
        setGenProgress({
          currentLevel: b.level,
          doneSteps: i,
          totalSteps: activeLevels.length,
          label: `Đang sinh ${count} câu ${b.code} · ${b.name}...`
        });

        const contextBlocks = [
          extraContext.trim(),
          formatDirective,
          referenceDirective,
          dedupeDirective,
          `Chuẩn GDPT 2018 & ĐGNL ĐHQG-HCM, bậc Bloom ${b.code} - ${b.name}: ${b.shortDesc}`
        ].filter(Boolean);

        try {
          const res = await aiService.generatePatternExercises({
            subject: effectiveSkillNode.domainName || formatSubjectLabel('GENERAL'),
            grade: effectiveGrade,
            chapter: effectiveSkillNode.chapterName || '',
            lesson: effectiveSkillNode.lessonName || '',
            patternName: effectiveSkillNode.patternName || effectiveSkillNode.lessonName || 'Dạng bài trọng tâm',
            bloomLevel: b.level,
            theoryContext: contextBlocks.join(' '),
            count
          });

          const rawList = Array.isArray(res?.exercises)
            ? res.exercises
            : Array.isArray(res)
            ? res
            : [];

          for (const item of rawList) {
            newDrafts.push(
              normalizeGeneratedExerciseToDraft(item, {
                bloomLevel: b.level,
                curriculumNode: effectiveSkillNode
              })
            );
          }
        } catch (lvlErr) {
          failedLevels += 1;
          console.warn(`Lỗi sinh câu hỏi Bloom L${b.level}:`, lvlErr);
        }
      }

      if (newDrafts.length > 0) {
        setDrafts((prev) => [...newDrafts, ...prev]);
        setStatusFilter('pending');
        setRightTab('queue');
        toast.success(
          `AI đã sinh ${newDrafts.length} câu hỏi (${activeLevels.length - failedLevels} bậc Bloom) — mời kiểm duyệt ở hàng đợi!`
        );
      } else {
        toast.error('Không thể sinh câu hỏi từ AI Engine lúc này. Vui lòng kiểm tra kết nối dịch vụ AI Engine.');
      }
    } finally {
      setGenerating(false);
      setGenProgress(null);
    }
  };

  const handleRegenerateSingleDraft = async (draft) => {
    if (regeneratingDraftId) return;
    const node = draft.curriculumNode || effectiveSkillNode;
    if (!node) return;
    const bloom =
      BLOOM_LEVEL_DETAILS.find((b) => b.level === Number(draft.difficultyLevel)) || BLOOM_LEVEL_DETAILS[1];

    setRegeneratingDraftId(draft.draftId);
    try {
      const res = await aiService.generatePatternExercises({
        subject: node.domainName || formatSubjectLabel('GENERAL'),
        grade: extractGradeFromName(node.chapterName) || effectiveGrade,
        chapter: node.chapterName || '',
        lesson: node.lessonName || '',
        patternName: node.patternName || node.lessonName || draft.suggestedSkillName,
        bloomLevel: bloom.level,
        theoryContext: [
          'Sinh 1 câu hỏi mới khác hoàn toàn với câu cũ.',
          buildFormatDirective(),
          `Bậc Bloom ${bloom.code} (${bloom.name}): ${bloom.shortDesc}.`
        ]
          .filter(Boolean)
          .join(' '),
        count: 1
      });
      const rawList = Array.isArray(res?.exercises) ? res.exercises : [];
      if (rawList.length > 0) {
        const replacement = normalizeGeneratedExerciseToDraft(rawList[0], {
          bloomLevel: bloom.level,
          curriculumNode: node
        });
        setDrafts((prev) =>
          prev.map((d) => (d.draftId === draft.draftId ? { ...replacement, draftId: d.draftId } : d))
        );
        toast.success(`Đã sinh lại câu hỏi mới mức ${bloom.code}!`);
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể sinh lại câu hỏi lúc này.');
    } finally {
      setRegeneratingDraftId(null);
    }
  };

  const buildCreateQuestionPayload = (draft) => {
    const skillId = draft.curriculumNode?.skillId || effectiveSkillNode?.skillId;
    const contentLatex = String(draft.content || '').trim();
    const optionA = String(draft.options?.A || '').trim();
    const optionB = String(draft.options?.B || '').trim();
    const optionC = String(draft.options?.C || '').trim();
    const optionD = String(draft.options?.D || '').trim();
    if (!skillId) throw new Error('Chưa xác định được Kỹ năng (SkillId) để lưu vào DB.');
    if (!contentLatex || !optionA || !optionB || !optionC || !optionD) {
      throw new Error('Câu hỏi thiếu nội dung hoặc phương án A/B/C/D.');
    }
    return {
      skillId,
      passageId: null,
      difficultyLevel: Math.min(6, Math.max(1, Number(draft.difficultyLevel) || 2)),
      contentLatex,
      optionA,
      optionB,
      optionC,
      optionD,
      correctOption: draft.correctOption || 'A',
      explanation: String(draft.explanation || '').trim() || null,
      itemDiscriminationA: Number(draft.itemDiscriminationA) || null,
      discriminationTier: draft.discriminationTier || null,
      discriminationReason: draft.discriminationReason || null
    };
  };

  const handleSaveDraftToDb = async (draft) => {
    if (savingDraftId || savingAllToDb || draft.status === 'approved') return;
    setEditingDraftId(null);
    setSavingDraftId(draft.draftId);
    try {
      const payload = buildCreateQuestionPayload(draft);
      const res = await contentService.createQuestion(payload);
      const savedId = res?.questionId || res?.id || res?.data?.questionId || res?.data?.id || null;
      setDrafts((prev) =>
        prev.map((d) =>
          d.draftId === draft.draftId
            ? { ...d, status: 'approved', savedToDb: true, savedQuestionId: savedId }
            : d
        )
      );
      if (effectiveSkillNode?.skillId) {
        await fetchExistingQuestionsForSkill(effectiveSkillNode.skillId);
      }
      toast.success('Đã lưu câu hỏi trực tiếp vào Ngân hàng DB! Xem ngay tại tab Ngân hàng DB.');
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Không thể lưu câu hỏi vào Ngân hàng DB.');
    } finally {
      setSavingDraftId(null);
    }
  };

  const handleSaveAllPendingToDb = async () => {
    if (savingAllToDb || savingDraftId) return;
    const pendings = drafts.filter((d) => d.status === 'pending');
    if (pendings.length === 0) return;
    setEditingDraftId(null);
    setSavingAllToDb(true);
    let savedCount = 0;
    let failedCount = 0;
    try {
      for (const draft of pendings) {
        try {
          const payload = buildCreateQuestionPayload(draft);
          const res = await contentService.createQuestion(payload);
          const savedId = res?.questionId || res?.id || res?.data?.questionId || res?.data?.id || null;
          savedCount += 1;
          setDrafts((prev) =>
            prev.map((d) =>
              d.draftId === draft.draftId
                ? { ...d, status: 'approved', savedToDb: true, savedQuestionId: savedId }
                : d
            )
          );
        } catch {
          failedCount += 1;
        }
      }
      if (effectiveSkillNode?.skillId) {
        await fetchExistingQuestionsForSkill(effectiveSkillNode.skillId);
      }
      if (savedCount > 0) {
        toast.success(
          `Đã lưu ${savedCount}/${pendings.length} câu hỏi vào Ngân hàng DB${failedCount > 0 ? ` (${failedCount} câu lỗi)` : ''}!`
        );
      } else {
        toast.error('Chưa lưu được câu hỏi nào vào Ngân hàng DB. Vui lòng kiểm tra kết nối Content Service.');
      }
    } finally {
      setSavingAllToDb(false);
    }
  };

  const updateDraft = (draftId, updater) => {
    setDrafts((prev) => prev.map((d) => (d.draftId === draftId ? updater({ ...d }) : d)));
  };

  const handleOpenStudioForDraft = (draft, idx) => {
    setEditingDraftId(null);
    setStudioTarget({
      mode: 'draft',
      item: {
        ...draft,
        questionNumber: idx + 1,
        suggestedSkillName:
          draft.curriculumNode?.patternName ||
          draft.curriculumNode?.lessonName ||
          effectiveSkillNode?.patternName ||
          'Câu hỏi AI'
      },
      label: `Câu chờ lưu #${idx + 1}`
    });
  };

  const handleOpenStudioForBankQuestion = (q, idx) => {
    setStudioTarget({
      mode: 'bank',
      item: {
        ...q,
        questionId: q.id,
        questionNumber: idx + 1,
        suggestedSkillName:
          effectiveSkillNode?.patternName ||
          effectiveSkillNode?.lessonName ||
          'Ngân hàng câu hỏi'
      },
      label: `Ngân hàng DB #${idx + 1}`
    });
  };

  const handleStudioSaveSuccess = async (updated) => {
    const target = studioTarget;
    if (!target || !updated) {
      setStudioTarget(null);
      return;
    }

    if (target.mode === 'draft') {
      updateDraft(target.item.draftId, (d) => applyExamStudioQuestionUpdate(d, updated));
      toast.success('Đã cập nhật câu hỏi bằng Studio! Bấm "Lưu vào DB" khi hoàn tất.');
      setStudioTarget(null);
      return;
    }

    // mode === 'bank': persist directly to Content Service DB
    try {
      const merged = applyExamStudioQuestionUpdate(target.item, updated);
      const skillId = effectiveSkillNode?.skillId;
      if (!skillId) {
        throw new Error('Không xác định được kỹ năng (SkillId) của câu hỏi.');
      }
      await contentService.updateQuestion(target.item.id, {
        questionId: target.item.id,
        skillId,
        passageId: null,
        difficultyLevel: Math.min(6, Math.max(1, Number(merged.difficultyLevel) || 2)),
        contentLatex: String(merged.content || '').trim(),
        optionA: String(merged.options?.A || '').trim(),
        optionB: String(merged.options?.B || '').trim(),
        optionC: String(merged.options?.C || '').trim(),
        optionD: String(merged.options?.D || '').trim(),
        correctOption: merged.correctOption || 'A',
        explanation: String(merged.explanation || '').trim() || null,
        itemDiscriminationA: Number(merged.itemDiscriminationA) || null,
        discriminationTier: merged.discriminationTier || null,
        discriminationReason: merged.discriminationReason || null
      });
      await fetchExistingQuestionsForSkill(skillId);
      toast.success('Đã lưu chỉnh sửa câu hỏi từ Studio vào Ngân hàng DB!');
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Không thể cập nhật câu hỏi vào Ngân hàng DB.');
    } finally {
      setStudioTarget(null);
    }
  };

  return (
    <div className="relative w-full">
      <div className="grid grid-cols-1 lg:grid-cols-[356px_minmax(0,1fr)] xl:grid-cols-[388px_minmax(0,1fr)] gap-5 items-start">
        {/* LEFT PANEL: Light & Airy Academic Studio Configuration Console */}
        <aside className="rounded-2xl border border-[#E2E0D8] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Active Target Skill Card — Clean Editorial Surface */}
          <div className="px-4 py-3.5 bg-white border-b border-[#ECEAE4]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold text-slate-500">
                Kỹ năng đang chọn
              </span>
              <button
                type="button"
                onClick={onOpenSkillPicker}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer"
              >
                Chọn từ cây chương trình
              </button>
            </div>
            {effectiveSkillNode ? (
              <div className="pl-3 border-l-[3px] border-l-blue-600 space-y-0.5">
                <div className="text-[11px] font-medium text-slate-500 truncate">
                  {effectiveSkillNode.domainName} › {effectiveSkillNode.chapterName}
                </div>
                <div className="text-[13.5px] font-extrabold leading-snug text-slate-900 line-clamp-2">
                  {effectiveSkillNode.patternName || effectiveSkillNode.lessonName}
                </div>
              </div>
            ) : (
              <div className="pl-3 border-l-[3px] border-l-amber-400 text-xs text-amber-700 font-semibold">
                Chưa chọn kỹ năng — hãy chọn ở danh sách bên dưới.
              </div>
            )}
          </div>

          <div className="p-4 space-y-5">
            {/* 01. Skill Explorer (Command-Palette Style) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-[#EEF2F7] text-[#1E3A5F] text-[10px] font-black flex items-center justify-center tabular-nums">
                    01
                  </span>
                  <h3 className="text-xs font-extrabold text-slate-900">Chọn kỹ năng mục tiêu</h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                  {filteredSkillNodes.length} / {flatCurriculumNodes.length}
                </span>
              </div>

              {/* Unified Filter Group */}
              <div className="rounded-xl border border-[#E2E0D8] bg-[#FAF9F6] overflow-hidden divide-y divide-[#E8E6DF]">
                <div className="grid grid-cols-12 divide-x divide-[#E8E6DF]">
                  <select
                    value={domainFilter}
                    onChange={(e) => {
                      setDomainFilter(e.target.value);
                      setChapterFilter('ALL');
                    }}
                    aria-label="Lọc theo miền hoặc môn học"
                    className="col-span-8 px-2.5 py-2 bg-transparent text-[11.5px] font-bold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Tất cả Môn ({flatCurriculumNodes.length})</option>
                    {domainOptions.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name} ({d.count})
                      </option>
                    ))}
                  </select>

                  <select
                    value={gradeFilter}
                    onChange={(e) => {
                      setGradeFilter(e.target.value);
                      setChapterFilter('ALL');
                    }}
                    aria-label="Lọc theo khối lớp"
                    className="col-span-4 px-2 py-2 bg-transparent text-[11.5px] font-bold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Mọi lớp</option>
                    <option value="10">Lớp 10</option>
                    <option value="11">Lớp 11</option>
                    <option value="12">Lớp 12</option>
                  </select>
                </div>

                <select
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  aria-label="Lọc theo chương"
                  className="w-full px-2.5 py-2 bg-transparent text-[11.5px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Tất cả Chương ({chapterOptions.length})</option>
                  {chapterOptions.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              </div>

              {/* Integrated Search + Skill List */}
              <div className="rounded-xl border border-[#E2E0D8] bg-white overflow-hidden">
                <div className="relative border-b border-[#ECEAE4] bg-[#FCFCFA]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Tìm nhanh theo tên kỹ năng, bài học..."
                    className="w-full pl-8 pr-3 py-2 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="max-h-40 overflow-y-auto divide-y divide-[#F1EFE9]">
                  {filteredSkillNodes.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">Không có kỹ năng khớp bộ lọc.</div>
                  ) : (
                    filteredSkillNodes.slice(0, 80).map((node) => {
                      const active = effectiveSkillNode?.skillId === node.skillId;
                      return (
                        <button
                          key={node.skillId}
                          type="button"
                          onClick={() => onSelectSkillNode?.(node)}
                          className={`w-full text-left px-3 py-2 transition-colors cursor-pointer flex items-center justify-between gap-2 border-l-[3px] ${
                            active
                              ? 'border-l-blue-600 bg-[#EFF6FF] text-blue-900'
                              : 'border-l-transparent hover:bg-[#FAF9F6] text-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11.5px] font-bold truncate">
                              {node.patternName || node.lessonName}
                            </div>
                            <div className="text-[10.5px] text-slate-500 truncate mt-0.5">{node.chapterName}</div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

            {/* 02. Question Format Matrix */}
            <section className="space-y-2.5 pt-4 border-t border-[#ECEAE4]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-[#EEF2F7] text-[#1E3A5F] text-[10px] font-black flex items-center justify-center tabular-nums">
                    02
                  </span>
                  <h3 className="text-xs font-extrabold text-slate-900">Hình thức câu hỏi</h3>
                </div>
                <span className="text-[11px] font-bold text-[#1E3A5F] bg-[#EEF2F7] px-2 py-0.5 rounded-full tabular-nums">
                  {selectedFormats.length + (customFormatText.trim() ? 1 : 0)} dạng
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {QUESTION_FORMAT_OPTIONS.map((fmt) => {
                  const active = selectedFormats.includes(fmt.id);
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => toggleQuestionFormat(fmt.id)}
                      title={fmt.prompt}
                      className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#EFF6FF] border-blue-500 text-blue-800 shadow-2xs'
                          : 'bg-[#FAF9F6] border-[#E5E3DC] text-slate-700 hover:bg-white hover:border-blue-300'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 ${
                          active ? 'bg-blue-600 text-white' : 'border border-slate-300 bg-white'
                        }`}
                      >
                        {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span className="truncate">{fmt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Plus className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customFormatText}
                  onChange={(e) => setCustomFormatText(e.target.value)}
                  placeholder="Nhập thêm dạng câu hỏi khác (VD: Tìm lỗi sai...)"
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-dashed border-[#D4D0C6] bg-[#FCFCFA] focus:bg-white focus:border-[#1E3A5F] text-[11.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none transition-colors"
                />
              </div>

              {referenceQuestion && (
                <div className="px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-[11px] text-amber-950 truncate font-semibold">
                    Câu mẫu: {referenceQuestion.content}
                  </div>
                  <button
                    type="button"
                    onClick={() => setReferenceQuestion(null)}
                    className="text-amber-700 hover:text-amber-950 cursor-pointer shrink-0"
                    title="Bỏ câu mẫu"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </section>

            {/* 03. Question Difficulty Distribution (Plain Vietnamese Names, No L1-L6 Jargon) */}
            <section className="space-y-2.5 pt-4 border-t border-[#ECEAE4]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-[#EEF2F7] text-[#1E3A5F] text-[10px] font-black flex items-center justify-center tabular-nums">
                    03
                  </span>
                  <h3 className="text-xs font-extrabold text-slate-900">Phân bổ mức độ câu hỏi</h3>
                </div>
                <span className="text-[11px] font-extrabold text-blue-700 bg-[#EFF6FF] px-2.5 py-0.5 rounded-full tabular-nums">
                  {totalToGenerate} câu
                </span>
              </div>

              {/* Segmented Quick Presets */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4F3EE] border border-[#E5E3DC]">
                <button
                  type="button"
                  onClick={handleFillMissingBloomLevels}
                  className="px-1.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-extrabold transition-colors cursor-pointer truncate"
                >
                  Bù trống
                </button>
                {BLOOM_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setBloomCounts({ ...p.counts })}
                    className="px-1.5 py-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 hover:text-blue-700 text-[10.5px] font-bold transition-colors cursor-pointer truncate shadow-2xs"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Proportional Visual Bar */}
              <div className="h-1.5 w-full rounded-full bg-[#ECEAE4] overflow-hidden flex gap-0.5">
                {BLOOM_LEVEL_DETAILS.map((b, i) => {
                  const count = Number(bloomCounts[b.level]) || 0;
                  if (count <= 0) return null;
                  const barColors = [
                    'bg-slate-400',
                    'bg-emerald-500',
                    'bg-sky-500',
                    'bg-indigo-500',
                    'bg-amber-500',
                    'bg-rose-500'
                  ];
                  return (
                    <div
                      key={b.level}
                      title={`${b.name}: ${count} câu`}
                      style={{ flexGrow: count }}
                      className={`h-full transition-all ${barColors[i]}`}
                    />
                  );
                })}
              </div>

              {/* 2x3 Clear-Name Stepper Grid (Zero Truncation) */}
              <div className="grid grid-cols-2 gap-2">
                {BLOOM_LEVEL_DETAILS.map((b, i) => {
                  const count = Number(bloomCounts[b.level]) || 0;
                  const isMissingInBank = (existingBloomCoverage[b.level] || 0) === 0;
                  const dotColors = [
                    'bg-slate-400',
                    'bg-emerald-500',
                    'bg-sky-500',
                    'bg-indigo-500',
                    'bg-amber-500',
                    'bg-rose-500'
                  ];
                  return (
                    <div
                      key={b.level}
                      title={b.shortDesc}
                      className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-1.5 transition-all ${
                        count > 0
                          ? 'border-blue-200 bg-white shadow-[0_1px_3px_rgba(37,99,235,0.06)]'
                          : 'border-[#ECEAE4] bg-[#FAF9F6] opacity-75'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColors[i]}`} />
                        <span className="text-xs font-bold text-slate-800 whitespace-nowrap">{b.name}</span>
                        {isMissingInBank && (
                          <span
                            title="Kho đang trống mức này"
                            className="text-[9.5px] font-bold text-rose-600 shrink-0"
                          >
                            •
                          </span>
                        )}
                      </div>

                      <div className="inline-flex items-center rounded-lg border border-[#E2E0D8] bg-[#FAF9F6] p-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={generating || count <= 0}
                          onClick={() => adjustBloomCount(b.level, -1)}
                          className="w-5 h-5 rounded-md hover:bg-white flex items-center justify-center text-slate-600 disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-mono font-bold text-slate-900 tabular-nums">
                          {count}
                        </span>
                        <button
                          type="button"
                          disabled={generating || count >= 5}
                          onClick={() => adjustBloomCount(b.level, 1)}
                          className="w-5 h-5 rounded-md hover:bg-white flex items-center justify-center text-slate-600 disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Grounded Footer: Extra Note, Anti-Duplicate Switch & Primary CTA */}
          <div className="px-4 py-3.5 bg-[#FAF9F6] border-t border-[#ECEAE4] space-y-3">
            <input
              type="text"
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="Ghi chú thêm (VD: Số liệu đẹp, tránh lặp bối cảnh...)"
              className="w-full px-3 py-2 rounded-xl border border-[#E2E0D8] bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
            />

            <button
              type="button"
              role="switch"
              aria-checked={avoidDuplicateExisting}
              onClick={() => setAvoidDuplicateExisting((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <span className="text-[11.5px] font-semibold text-slate-600">
                Chống trùng với {combinedExistingQuestions.length} câu cũ của kỹ năng
              </span>
              <span
                className={`w-8 h-4.5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  avoidDuplicateExisting ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
              </span>
            </button>

            {genProgress && (
              <div className="p-2.5 rounded-xl bg-white border border-blue-200 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-blue-800">
                  <span className="flex items-center gap-1.5 truncate">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                    <span className="truncate">{genProgress.label}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {genProgress.doneSteps}/{genProgress.totalSteps}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-blue-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${Math.max(
                        12,
                        Math.round(((genProgress.doneSteps + 0.5) / Math.max(1, genProgress.totalSteps)) * 100)
                      )}%`
                    }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={generating || totalToGenerate <= 0 || !effectiveSkillNode}
              onClick={handleGenerateBloomQuestions}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-45"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tạo câu hỏi...</span>
                </>
              ) : (
                <span>Tạo {totalToGenerate} câu hỏi vào hàng duyệt</span>
              )}
            </button>
          </div>
        </aside>

        {/* RIGHT PANEL: Fluid Existing Skill Question Bank + Review Queue */}
        <div className="space-y-4 min-w-0">
          {/* Top Switcher + Plain-Vietnamese Coverage Strip */}
          <div className="rounded-2xl border border-[#E7E5DF] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F3EE] border border-[#E5E3DC]">
                <button
                  type="button"
                  onClick={() => setRightTab('existing')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    rightTab === 'existing'
                      ? 'bg-white text-blue-700 border border-blue-200 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Ngân hàng DB ({bankQuestions.length})
                </button>

                <button
                  type="button"
                  onClick={() => setRightTab('queue')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    rightTab === 'queue'
                      ? 'bg-white text-blue-700 border border-blue-200 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <span>Hàng đợi duyệt ({drafts.length})</span>
                  {pendingCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                      {pendingCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Plain Vietnamese coverage strip */}
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Kho hiện có:</span>
                {BLOOM_LEVEL_DETAILS.map((b) => {
                  const cnt = existingBloomCoverage[b.level] || 0;
                  const active = rightTab === 'existing' && bankBloomFilter === b.level;
                  return (
                    <button
                      key={b.level}
                      type="button"
                      onClick={() => {
                        setRightTab('existing');
                        setBankBloomFilter(bankBloomFilter === b.level ? 0 : b.level);
                      }}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer transition-colors tabular-nums ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : cnt === 0
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {b.name}: {cnt}
                    </button>
                  );
                })}
              </div>
            </div>

            {rightTab === 'existing' && (
              <div className="pt-2.5 border-t border-[#ECEAE4] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                  <Database className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    Hiển thị <strong className="text-slate-800">{visibleExistingQuestions.length}</strong> / {bankQuestions.length} câu hỏi đang lưu trong Ngân hàng DB của kỹ năng này
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={bankSearch}
                      onChange={(e) => setBankSearch(e.target.value)}
                      placeholder="Tìm trong Ngân hàng DB..."
                      className="pl-7 pr-2.5 py-1 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] focus:bg-white text-[11px] text-slate-800 w-48 focus:outline-none"
                    />
                  </div>

                  {bankBloomFilter > 0 && (
                    <button
                      type="button"
                      onClick={() => setBankBloomFilter(0)}
                      className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[10.5px] font-bold cursor-pointer"
                    >
                      {BLOOM_LEVEL_DETAILS.find((b) => b.level === bankBloomFilter)?.name} ×
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={loadingBank || !effectiveSkillNode?.skillId}
                    onClick={() => fetchExistingQuestionsForSkill(effectiveSkillNode?.skillId)}
                    className="p-1.5 rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#FAF9F6] text-slate-600 cursor-pointer disabled:opacity-40"
                    title="Tải lại kho câu hỏi"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingBank ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            )}

            {rightTab === 'queue' && (
              <div className="pt-2.5 border-t border-[#ECEAE4] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'pending', label: `Chờ lưu (${pendingCount})` },
                    { id: 'approved', label: `Đã lưu DB (${approvedCount})` },
                    { id: 'rejected', label: `Đã loại (${rejectedCount})` },
                    { id: 'all', label: `Tất cả (${drafts.length})` }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStatusFilter(t.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                        statusFilter === t.id
                          ? 'bg-[#EFF6FF] border-blue-500 text-blue-800'
                          : 'bg-[#FAF9F6] border-[#E5E3DC] text-slate-600 hover:border-blue-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setBloomQueueFilter(0)}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                        bloomQueueFilter === 0
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-[#E5E3DC]'
                      }`}
                    >
                      Tất cả mức
                    </button>
                    {BLOOM_LEVEL_DETAILS.map((b) => (
                      <button
                        key={b.level}
                        type="button"
                        onClick={() => setBloomQueueFilter(b.level === bloomQueueFilter ? 0 : b.level)}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                          bloomQueueFilter === b.level ? b.activeClass : 'bg-white text-slate-600 border-[#E5E3DC]'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>

                  {pendingCount > 0 && (
                    <button
                      type="button"
                      disabled={savingAllToDb || Boolean(savingDraftId)}
                      onClick={handleSaveAllPendingToDb}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {savingAllToDb ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Database className="w-3.5 h-3.5" />
                      )}
                      <span>{savingAllToDb ? 'Đang lưu vào DB...' : `Lưu tất cả vào DB (${pendingCount})`}</span>
                    </button>
                  )}

                  {rejectedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setDrafts((prev) => prev.filter((d) => d.status !== 'rejected'))}
                      className="px-2.5 py-1 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] hover:bg-rose-50 hover:text-rose-700 text-xs font-bold text-slate-600 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Dọn ({rejectedCount})</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* TAB 1: EXISTING SKILL QUESTION BANK */}
          {rightTab === 'existing' && (
            <div className="space-y-3">
              {loadingBank ? (
                <div className="rounded-2xl border border-[#E7E5DF] bg-white p-12 text-center space-y-2">
                  <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                  <div className="text-xs font-bold text-slate-600">Đang tải kho câu hỏi của kỹ năng...</div>
                </div>
              ) : bankError ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center space-y-2">
                  <div className="text-xs font-bold text-rose-700">{bankError}</div>
                  <button
                    type="button"
                    onClick={() => fetchExistingQuestionsForSkill(effectiveSkillNode?.skillId)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-bold text-rose-700 cursor-pointer"
                  >
                    Thử tải lại
                  </button>
                </div>
              ) : visibleExistingQuestions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DCD9D0] bg-white p-12 text-center space-y-2">
                  <div className="text-sm font-extrabold text-slate-700">
                    {combinedExistingQuestions.length === 0
                      ? 'Kỹ năng này chưa có câu hỏi nào trong kho'
                      : 'Không có câu hỏi khớp bộ lọc hiện tại'}
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Bấm <strong>Bù trống</strong> và nhấn <strong>Tạo câu hỏi vào hàng duyệt</strong> ở cột trái để bổ sung câu hỏi mới.
                  </p>
                </div>
              ) : (
                visibleExistingQuestions.map((q, idx) => {
                  const bloom =
                    BLOOM_LEVEL_DETAILS.find((b) => b.level === Number(q.difficultyLevel)) || BLOOM_LEVEL_DETAILS[1];
                  const isExpanded = Boolean(expandedExplanationIds[q.id]);
                  const isPinnedRef = referenceQuestion?.id === q.id;
                  return (
                    <article
                      key={q.id}
                      className={`rounded-2xl border bg-white overflow-hidden transition-all shadow-[0_1px_4px_rgba(15,23,42,0.03)] ${
                        isPinnedRef ? 'border-amber-400 ring-1 ring-amber-300/60' : 'border-[#E7E5DF]'
                      }`}
                    >
                      <div className="px-4 py-2.5 border-b border-[#ECEAE4] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-extrabold text-slate-500">#{idx + 1}</span>
                          <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${bloom.chipClass}`}>
                            {bloom.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold border bg-slate-100 text-slate-700 border-slate-200">
                            Ngân hàng DB
                          </span>
                          {q.itemDiscriminationA && (
                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#E5E3DC] text-[10.5px] font-bold text-slate-600 tabular-nums">
                              Độ phân hóa: {q.itemDiscriminationA.toFixed(2)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenStudioForBankQuestion(q, idx)}
                            title="Mở Studio biên soạn công thức, đồ thị & đáp án"
                            className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PenTool className="w-3 h-3" />
                            <span>Sửa Studio</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setReferenceQuestion(isPinnedRef ? null : q)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                              isPinnedRef
                                ? 'bg-amber-500 border-amber-500 text-white'
                                : 'bg-white border-[#E5E3DC] text-slate-700 hover:bg-amber-50 hover:border-amber-300'
                            }`}
                          >
                            {isPinnedRef ? 'Đang làm mẫu' : 'Làm mẫu'}
                          </button>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <ExamRichContent text={q.content} onImageClick={onZoomImage} />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {OPTION_KEYS.map((key) => {
                            const isCorrect = q.correctOption === key;
                            return (
                              <div
                                key={key}
                                className={`px-3 py-2 rounded-xl border flex items-start gap-2 text-xs ${
                                  isCorrect
                                    ? 'border-emerald-400 bg-emerald-50/70'
                                    : 'border-[#ECEAE4] bg-[#FCFCFA]'
                                }`}
                              >
                                <span
                                  className={`w-5.5 h-5.5 rounded-md text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                                    isCorrect
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-white border border-[#DCD9D0] text-slate-700'
                                  }`}
                                >
                                  {key}
                                </span>
                                <div className="flex-1 min-w-0 leading-relaxed text-slate-800">
                                  <ExamRichContent text={q.options?.[key] || ''} inline onImageClick={onZoomImage} />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {q.explanation && (
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedExplanationIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                              }
                              className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              <span>{isExpanded ? 'Ẩn lời giải' : 'Xem lời giải'}</span>
                            </button>
                            {isExpanded && (
                              <div className="mt-2 p-3 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs text-slate-800">
                                <ExamRichContent text={q.explanation} onImageClick={onZoomImage} />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: REVIEW & APPROVAL QUEUE */}
          {rightTab === 'queue' && (
            visibleDrafts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DCD9D0] bg-white p-14 text-center space-y-2">
                <div className="text-sm font-extrabold text-slate-700">
                  {drafts.length === 0
                    ? 'Hàng đợi kiểm duyệt đang trống'
                    : 'Không có câu hỏi nào thuộc trạng thái đang lọc'}
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Chọn kỹ năng, hình thức và phân bổ mức độ ở cột trái rồi bấm <strong>Tạo câu hỏi vào hàng duyệt</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {visibleDrafts.map((draft, idx) => {
                  const bloom =
                    BLOOM_LEVEL_DETAILS.find((b) => b.level === Number(draft.difficultyLevel)) ||
                    BLOOM_LEVEL_DETAILS[1];
                  const isEditing = editingDraftId === draft.draftId;
                  const isRegen = regeneratingDraftId === draft.draftId;

                  return (
                    <article
                      key={draft.draftId}
                      className={`rounded-2xl border bg-white overflow-hidden transition-all shadow-[0_1px_4px_rgba(15,23,42,0.03)] ${
                        draft.status === 'approved'
                          ? 'border-emerald-300 bg-emerald-50/15'
                          : draft.status === 'rejected'
                          ? 'border-rose-200 opacity-75'
                          : 'border-[#E7E5DF] hover:border-blue-300'
                      }`}
                    >
                      <div className="px-4 py-3 border-b border-[#ECEAE4] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-lg border text-xs font-extrabold ${bloom.chipClass}`}>
                            {bloom.name}
                          </span>
                          {(() => {
                            const dMeta = getDiscriminationTierMeta(draft.itemDiscriminationA, draft.discriminationTier);
                            return (
                              <span
                                title={draft.discriminationReason || dMeta.desc}
                                className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold tabular-nums ${dMeta.badgeClass}`}
                              >
                                Độ phân hóa: {(Number(draft.itemDiscriminationA) || dMeta.value).toFixed(2)}
                              </span>
                            );
                          })()}

                          {draft.status === 'approved' ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold">
                              Đã lưu vào Ngân hàng DB
                            </span>
                          ) : draft.status === 'rejected' ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 text-[10.5px] font-bold">
                              Đã loại
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10.5px] font-bold">
                              Chờ lưu #{idx + 1}
                            </span>
                          )}

                          {draft.curriculumNode?.chapterName && (
                            <span className="text-[11px] font-semibold text-blue-700 truncate max-w-[260px]">
                              {draft.curriculumNode.chapterName}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {draft.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => setRightTab('existing')}
                              className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Xem trong Ngân hàng DB</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}

                          {draft.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(savingDraftId) || savingAllToDb}
                                onClick={() => handleOpenStudioForDraft(draft, idx)}
                                title="Mở Studio biên soạn công thức KaTeX, đồ thị & đáp án"
                                className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <PenTool className="w-3 h-3" />
                                <span>Sửa Studio</span>
                              </button>

                              <button
                                type="button"
                                disabled={Boolean(regeneratingDraftId) || Boolean(savingDraftId) || savingAllToDb}
                                onClick={() => handleRegenerateSingleDraft(draft)}
                                title="Tạo lại 1 câu khác thay thế"
                                className="px-2.5 py-1 rounded-lg border border-[#E5E3DC] bg-white hover:bg-blue-50 text-blue-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                {isRegen && <RefreshCw className="w-3 h-3 animate-spin" />}
                                <span>Tạo lại</span>
                              </button>

                              <button
                                type="button"
                                disabled={Boolean(savingDraftId) || savingAllToDb}
                                onClick={() => handleSaveDraftToDb(draft)}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-2xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                              >
                                {savingDraftId === draft.draftId ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Database className="w-3 h-3" />
                                )}
                                <span>{savingDraftId === draft.draftId ? 'Đang lưu...' : 'Lưu vào DB'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(draft.draftId, (d) => ({ ...d, status: 'rejected' }))
                                }
                                title="Loại câu hỏi này"
                                className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {draft.status === 'rejected' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft(draft.draftId, (d) => ({ ...d, status: 'pending' }))
                              }
                              className="px-2.5 py-1 rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#EFF6FF] text-blue-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Khôi phục</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 space-y-3.5">
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-slate-500 mr-1">Mức độ:</span>
                              {BLOOM_LEVEL_DETAILS.map((b) => (
                                <button
                                  key={b.level}
                                  type="button"
                                  onClick={() =>
                                    updateDraft(draft.draftId, (d) => ({ ...d, difficultyLevel: b.level }))
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                                    Number(draft.difficultyLevel) === b.level
                                      ? b.activeClass
                                      : 'bg-[#FAF9F6] border-[#E5E3DC] text-slate-600'
                                  }`}
                                >
                                  {b.name}
                                </button>
                              ))}
                            </div>

                            <textarea
                              rows={3}
                              value={draft.content}
                              onChange={(e) =>
                                updateDraft(draft.draftId, (d) => ({ ...d, content: e.target.value }))
                              }
                              className="w-full p-2.5 rounded-xl border border-[#DCD9D0] bg-[#FAF9F6] focus:bg-white text-xs font-mono"
                            />

                            <DiscriminationControl
                              compact
                              value={draft.itemDiscriminationA}
                              tier={draft.discriminationTier}
                              reason={draft.discriminationReason}
                              onChange={(next) => updateDraft(draft.draftId, (d) => ({ ...d, ...next }))}
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {OPTION_KEYS.map((key) => {
                                const isCorrect = draft.correctOption === key;
                                return (
                                  <div key={key} className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraft(draft.draftId, (d) => ({ ...d, correctOption: key }))
                                      }
                                      className={`w-7 h-7 rounded-lg text-xs font-extrabold shrink-0 cursor-pointer ${
                                        isCorrect
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-slate-100 text-slate-700 hover:bg-emerald-100'
                                      }`}
                                    >
                                      {key}
                                    </button>
                                    <input
                                      type="text"
                                      value={draft.options?.[key] || ''}
                                      onChange={(e) =>
                                        updateDraft(draft.draftId, (d) => ({
                                          ...d,
                                          options: { ...(d.options || {}), [key]: e.target.value }
                                        }))
                                      }
                                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E5E3DC] text-xs font-mono"
                                    />
                                  </div>
                                );
                              })}
                            </div>

                            <textarea
                              rows={2}
                              value={draft.explanation}
                              onChange={(e) =>
                                updateDraft(draft.draftId, (d) => ({ ...d, explanation: e.target.value }))
                              }
                              placeholder="Lời giải chi tiết..."
                              className="w-full p-2.5 rounded-xl border border-[#DCD9D0] bg-[#FAF9F6] focus:bg-white text-xs font-mono"
                            />
                          </div>
                        ) : (
                          <>
                            <ExamRichContent text={draft.content} onImageClick={onZoomImage} />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {OPTION_KEYS.map((key) => {
                                const isCorrect = draft.correctOption === key;
                                return (
                                  <div
                                    key={key}
                                    className={`px-3 py-2 rounded-xl border flex items-start gap-2.5 text-xs ${
                                      isCorrect
                                        ? 'border-emerald-400 bg-emerald-50/70'
                                        : 'border-[#ECEAE4] bg-[#FCFCFA]'
                                    }`}
                                  >
                                    <span
                                      className={`w-6 h-6 rounded-md text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                                        isCorrect
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-white border border-[#DCD9D0] text-slate-700'
                                      }`}
                                    >
                                      {key}
                                    </span>
                                    <div className="flex-1 min-w-0 leading-relaxed text-slate-800">
                                      <ExamRichContent text={draft.options?.[key] || ''} inline onImageClick={onZoomImage} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {draft.explanation && (
                              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs text-slate-800">
                                <div className="font-bold text-amber-900 mb-1">Lời giải gợi ý</div>
                                <ExamRichContent text={draft.explanation} onImageClick={onZoomImage} />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>

      {/* Right-Edge Fixed Guide & Glossary Bookmark Tab */}
      <button
        type="button"
        onClick={() => setGuideOpen((prev) => !prev)}
        aria-expanded={guideOpen}
        title="Mở chú giải thang Bloom & hướng dẫn"
        className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1.5 px-2 py-3 rounded-l-xl border border-r-0 border-blue-200 bg-white hover:bg-[#EFF6FF] text-blue-700 shadow-[0_4px_16px_rgba(37,99,235,0.12)] transition-all cursor-pointer"
      >
        <Bookmark className="w-3.5 h-3.5 text-blue-600" />
        <span
          className="text-[11px] font-extrabold tracking-wide"
          style={{ writingMode: 'vertical-rl' }}
        >
          Chú giải
        </span>
      </button>

      {/* Guide & Glossary Drawer Overlay */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] flex justify-end"
          onClick={() => setGuideOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white border-l border-[#E7E5DF] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#ECEAE4] bg-[#FAF9F6] flex items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-slate-900">Chú giải &amp; Hướng dẫn</h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-1.5 rounded-lg border border-[#E5E3DC] bg-white text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-slate-700">
              <div className="space-y-2">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Quy trình 3 bước
                </h4>
                <ol className="space-y-2">
                  <li className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#ECEAE4]">
                    <strong className="text-slate-900">1. Chọn kỹ năng &amp; xem kho cũ:</strong> Lọc theo Môn → Lớp → Chương. Hệ thống tự tải câu hỏi cũ của kỹ năng và đánh dấu đỏ các mức độ đang trống.
                  </li>
                  <li className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#ECEAE4]">
                    <strong className="text-slate-900">2. Chọn hình thức &amp; phân bổ mức độ:</strong> Kết hợp nhiều dạng hoặc tự nhập dạng mong muốn. Bấm <em>Bù trống</em> để điền nhanh vào các mức chưa có câu, hoặc ghim <em>Làm mẫu</em> từ câu cũ.
                  </li>
                  <li className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#ECEAE4]">
                    <strong className="text-slate-900">3. Kiểm duyệt &amp; lưu vào Ngân hàng DB:</strong> Rà soát công thức, sửa tại chỗ hoặc bấm <em>Tạo lại</em> nếu chưa ưng, sau đó bấm <em>Lưu vào DB</em> để insert trực tiếp vào ngân hàng câu hỏi của kỹ năng.
                  </li>
                </ol>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Quy đổi 6 mức độ nhận thức (Thang Bloom L1–L6)
                </h4>
                <div className="space-y-1.5">
                  {BLOOM_LEVEL_DETAILS.map((b) => (
                    <div
                      key={b.level}
                      className="p-2.5 rounded-xl border border-[#ECEAE4] bg-white flex items-start gap-2.5"
                    >
                      <span className={`px-1.5 py-0.5 rounded text-[10.5px] font-extrabold border shrink-0 ${b.chipClass}`}>
                        {b.code}
                      </span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900">{b.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{b.shortDesc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-blue-200 space-y-1.5 text-[11.5px] text-slate-700">
                <div className="font-extrabold text-blue-900">Giải thích chỉ số chuyên môn</div>
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Độ phân hóa (IRT a):</strong> Đo khả năng phân loại học sinh giỏi và yếu của câu hỏi (mức chuẩn ĐGNL thường từ 0.80 – 1.80).</li>
                  <li><strong>Chấm đỏ cạnh mức độ:</strong> Báo hiệu kho ngân hàng của kỹ năng đang có 0 câu ở mức đó.</li>
                  <li><strong>Chống trùng:</strong> Tự động gửi tóm tắt câu hỏi cũ để hệ thống tạo câu mới không lặp ý tưởng.</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Full-Screen Studio Editor Bridge for Queue Drafts & DB Bank Questions */}
      {studioTarget?.item && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
          <CurriculumStudioEditor
            mode="exam"
            pattern={buildExamStudioPattern(studioTarget.item, {
              title: effectiveSkillNode?.chapterName || 'Ngân hàng câu hỏi',
              subjectCode: 'GENERAL'
            })}
            domain={{
              name: effectiveSkillNode?.domainName || formatSubjectLabel('GENERAL'),
              code: 'GENERAL'
            }}
            chapter={{
              name: effectiveSkillNode?.chapterName || 'Ngân hàng câu hỏi theo kỹ năng'
            }}
            lesson={{
              name: studioTarget.label || effectiveSkillNode?.patternName || 'Biên soạn câu hỏi'
            }}
            onClose={() => setStudioTarget(null)}
            onSaveSuccess={handleStudioSaveSuccess}
          />
        </div>
      )}
    </div>
  );
}
