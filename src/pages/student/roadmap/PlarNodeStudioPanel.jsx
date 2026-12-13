import { useCallback, useEffect, useRef, useState } from 'react';
import { passedRemedial } from '../../../utils/remedialGate';
import { makeQuestionDragProps } from '../../../utils/aiQuestionDrag';
import confetti from 'canvas-confetti';
import { toast } from '../../../context/ToastContext';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronRight,
  Flag,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Star,
  Target,
  Maximize2,
  Minimize2,
  XCircle
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import contentService from '../../../services/contentService';
import MathText from '../../../components/common/MathText';
import ExamRichContent from '../curriculum/StudentExamRichContent.jsx';
import MathScratchpadButton from '../../../components/common/MathScratchpadButton';
import FlagQuestionModal from '../../../components/common/FlagQuestionModal';
import {
  AnswerLetterCircle,
  NotebookBinderHoles,
  PaperclipDoodle,
  Pencil2BDoodle,
  PencilSquiggle,
  WashiTape
} from '../../../components/student/StationeryDoodles';
import { addFlaggedQuestion, getFlaggedQuestionIdSet } from '../../../utils/questionFlagStore';
import { normalizeViText } from '../../../components/curriculum/textbookStateBridge.js';

const resolveOptionReviewState = ({ optionId, selectedOption, correctOption, showResult, isQuestionCorrect }) => {
  const opt = String(optionId || '').trim().toUpperCase();
  const chosen = String(selectedOption || '').trim().toUpperCase();
  const correct = String(correctOption || '').trim().toUpperCase();
  const isRightOpt = Boolean(showResult && correct && opt === correct);
  const isChosen = Boolean(chosen && opt === chosen);
  const isWrongSelected = Boolean(showResult && isChosen && (typeof isQuestionCorrect === 'boolean' ? !isQuestionCorrect : correct ? opt !== correct : true));
  const isActivePick = Boolean(!showResult && isChosen);
  return { isRightOpt, isWrongSelected, isActivePick };
};

const resolveSubjectCode = (subjectName = '', domainCode = '') => {
  const s = normalizeViText(subjectName || '');
  if (s.includes('toan')) return 'MATH';
  if (s.includes('vat li') || s.includes('vat ly')) return 'PHYS';
  if (s.includes('hoa hoc') || s.includes('hoa')) return 'CHEM';
  if (s.includes('sinh hoc') || s.includes('sinh')) return 'BIO';
  if (s.includes('ngu van') || s.includes('tieng viet')) return 'LIT';
  if (s.includes('tieng anh') || s.includes('english')) return 'ENG';
  if (s.includes('lich su')) return 'HIST';
  if (s.includes('dia li') || s.includes('dia ly')) return 'GEO';
  if (s.includes('gdkt') || s.includes('phap luat') || s.includes('kinh te')) return 'CIVIC';
  if (domainCode === 'DOM_MATH') return 'MATH';
  if (domainCode === 'DOM_NAT_SCI') return 'PHYS';
  if (domainCode === 'DOM_LANG') return 'LIT';
  if (domainCode === 'DOM_SOC_SCI') return 'HIST';
  return 'MATH';
};

const PLAR_STEPS = [
  { key: 'PREVIEW', code: 'P', label: 'Khởi động', subtitle: '3 câu làm quen' },
  { key: 'LEARN', code: 'L', label: 'Lý thuyết', subtitle: 'Kiến thức trọng tâm' },
  { key: 'APPLY', code: 'A', label: 'Luyện tập', subtitle: 'Bài tập thích ứng' },
  { key: 'REFLECT', code: 'R', label: 'Tổng kết', subtitle: 'Ghi nhớ & Mở khóa' }
];

const BLOOM_LABELS = {
  1: 'Nhận biết',
  2: 'Thông hiểu',
  3: 'Vận dụng',
  4: 'Vận dụng cao',
  5: 'Phân tích',
  6: 'Sáng tạo'
};

const CONFIDENCE_LABELS = {
  1: 'Cần ôn lại thêm',
  2: 'Tạm hiểu cơ bản',
  3: 'Khá ổn, cần luyện thêm',
  4: 'Tự tin làm bài',
  5: 'Rất vững vàng!'
};

const getReflectPresets = (subjectCode = 'MATH') => {
  if (subjectCode === 'LIT' || subjectCode === 'ENG') {
    return {
      tags: [
        'Đã nắm chắc đặc trưng thể loại & cấu trúc',
        'Cần đọc kỹ ngữ liệu & từ khóa câu hỏi',
        'Hay nhầm phương án suy diễn quá mức',
        'Cần cải thiện tốc độ đọc hiểu văn bản'
      ],
      summaryPlaceholder: 'Ví dụ: Nhớ gạch chân từ khóa câu hỏi và đối chiếu trực tiếp với chi tiết trong ngữ liệu...',
      mistakePlaceholder: 'Ví dụ: Dễ bị đánh lừa bởi phương án đúng một nửa hoặc đọc sót từ phủ định KHÔNG...'
    };
  }
  if (subjectCode === 'HIST' || subjectCode === 'GEO' || subjectCode === 'CIVIC') {
    return {
      tags: [
        'Đã nắm chắc mốc sự kiện & nguyên nhân – kết quả',
        'Cần phân biệt kỹ các khái niệm dễ nhầm',
        'Cần chú ý bảng số liệu & biểu đồ',
        'Hay bị đánh lừa bởi phương án nhiễu'
      ],
      summaryPlaceholder: 'Ví dụ: Nhớ liên kết bối cảnh / đặc điểm cốt lõi với hệ quả trực tiếp của sự kiện...',
      mistakePlaceholder: 'Ví dụ: Dễ nhầm mốc thời gian, tên khái niệm tương đồng hoặc đọc sót từ khóa phủ định...'
    };
  }
  return {
    tags: [
      'Đã nắm chắc bản chất công thức',
      'Cần chú ý điều kiện xác định & dấu',
      'Cần cải thiện tốc độ tính toán',
      'Hay bị đánh lừa bởi phương án nhiễu'
    ],
    summaryPlaceholder: 'Ví dụ: Nhớ kiểm tra điều kiện xác định, đơn vị đo trước khi rút gọn và chốt đáp án...',
    mistakePlaceholder: 'Ví dụ: Dễ nhầm dấu, quên đổi đơn vị chuẩn hoặc đọc sót từ KHÔNG trong đề...'
  };
};

const ASSESSMENT_BADGES = {
  WEAK: { label: 'Ưu tiên cải thiện', cls: 'bg-[#FFF1EB] text-[#B0493D] border-[#E8B1A5]' },
  MASTERED: { label: 'Đã nắm vững', cls: 'bg-[#ECF6F0] text-[#286348] border-[#9ECDB2]' },
  COMPLETED: { label: 'Đã hoàn thành', cls: 'bg-[#ECF6F0] text-[#286348] border-[#9ECDB2]' },
  UNASSESSED: { label: 'Chưa đánh giá', cls: 'bg-[#F6F2E8] text-[#6A6155] border-[#D8CEBC]' }
};

function PassageContextBox({ title, content, imageUrl }) {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!content && !imageUrl) return null;
  return (
    <div className="rounded-2xl border-[1.5px] border-[#C2DBF0] bg-[#F7FBFF] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#EEF6FD] border-b border-[#CDE1F4] text-xs font-bold text-[#1F517D]">
        <div className="flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 text-[#2F6FA8] shrink-0" />
          <span>{title ? `Ngữ liệu đọc hiểu: ${title}` : 'Ngữ liệu đọc hiểu (Đọc kỹ trước khi trả lời)'}</span>
        </div>
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2F6FA8] hover:text-[#1D4B73] underline cursor-pointer"
        >
          {isExpanded ? <><Minimize2 className="w-3 h-3" /> Thu gọn</> : <><Maximize2 className="w-3 h-3" /> Xem toàn văn</>}
        </button>
      </div>
      <div className={`p-4 space-y-3 ${isExpanded ? 'max-h-none' : 'max-h-[460px]'} overflow-y-auto text-[14px] text-[#332E28] leading-relaxed transition-all font-sans`}>
        {imageUrl && (
          <img
            src={imageUrl}
            alt={title || 'Hình minh họa ngữ cảnh câu hỏi'}
            className="max-h-80 rounded-xl border border-[#DDD4C2] object-contain bg-white p-1.5"
          />
        )}
        {content && <ExamRichContent text={content} />}
      </div>
    </div>
  );
}

const cleanPatternTitle = (name = '') =>
  String(name).replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-•]\s*/i, '').trim() || name;

const THEORY_TONE_STYLES = {
  theory: {
    h2Highlight: 'bg-[#DFF2E7]',
    h3Box: 'border-l-[3.5px] border-[#357A5A] bg-[#ECF6F0] text-[#1D523A]',
    bulletDot: 'bg-[#357A5A]'
  },
  examples: {
    h2Highlight: 'bg-[#DFEEFB]',
    h3Box: 'border-l-[3.5px] border-[#2F6FA8] bg-[#EEF6FD] text-[#1D4C77]',
    bulletDot: 'bg-[#2F6FA8]'
  },
  traps: {
    h2Highlight: 'bg-[#FCE3D9]',
    h3Box: 'border-l-[3.5px] border-[#D47264] bg-[#FFF2EC] text-[#8F3A2F]',
    bulletDot: 'bg-[#D47264]'
  }
};

function StructuredTheoryRenderer({ content, tone = 'theory' }) {
  if (!content) return null;
  const palette = THEORY_TONE_STYLES[tone] || THEORY_TONE_STYLES.theory;
  const lines = String(content).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return;

    if (line.startsWith('## ')) {
      blocks.push(
        <h3 key={idx} className="text-[15.5px] sm:text-[17px] font-extrabold text-[#2E2923] pt-2 pb-0.5">
          <span className={`inline px-2 py-0.5 rounded-md ${palette.h2Highlight}`}>
            <MathText text={line.slice(3).trim()} />
          </span>
        </h3>
      );
    } else if (line.startsWith('### ')) {
      blocks.push(
        <div key={idx} className={`mt-4 mb-2 px-3.5 py-2.5 rounded-r-xl text-[13.5px] sm:text-sm font-extrabold ${palette.h3Box}`}>
          <MathText text={line.slice(4).trim()} />
        </div>
      );
    } else if (/^[-•+]\s+/.test(line)) {
      const itemText = line.replace(/^[-•+]\s+/, '');
      blocks.push(
        <div key={idx} className="flex items-start gap-2.5 pl-2 text-[14px] sm:text-[15px] text-[#35302A] leading-[1.75]">
          <span className={`w-1.5 h-1.5 rounded-full ${palette.bulletDot} mt-2.5 shrink-0`} />
          <div className="min-w-0 flex-1">
            <MathText text={itemText} />
          </div>
        </div>
      );
    } else {
      blocks.push(
        <p key={idx} className="text-[14px] sm:text-[15px] text-[#3E3831] leading-[1.78]">
          <MathText text={line} />
        </p>
      );
    }
  });

  return <div className="space-y-2.5 font-sans">{blocks}</div>;
}

const getVideoEmbedUrl = (rawUrl) => {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    if (url.hostname === 'youtu.be') return `https://www.youtube.com/embed/${url.pathname.slice(1)}`;
    if (url.hostname.endsWith('youtube.com')) {
      const videoId = url.searchParams.get('v') || url.pathname.split('/embed/')[1];
      return videoId ? `https://www.youtube.com/embed/${encodeURIComponent(videoId)}` : null;
    }
    return null;
  } catch {
    return null;
  }
};

export default function PlarNodeStudioPanel({
  node,
  nextNode = null,
  studentId,
  isPaid,
  onBackToMap,
  onNavigateTuition,
  onOpenAiTutorWithContext,
  onNodeCompleted,
  onNodeEvaluated,
  onSelectNextNode,
  onOpenSupplementarySkill
}) {
  const [detail, setDetail] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [stage, setStage] = useState(null);
  const stageRef = useRef(null);
  stageRef.current = stage;
  const detailRef = useRef(null);
  detailRef.current = detail;
  const materialsRef = useRef([]);
  materialsRef.current = materials;
  const [selectedTab, setSelectedTab] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tuitionBlocked, setTuitionBlocked] = useState(false);

  // Phase P (Preview) state
  const [previewAnswers, setPreviewAnswers] = useState({});
  const [previewResult, setPreviewResult] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const previewStartTimeRef = useRef(0);

  // Phase L (Learn) state
  const [learnBusy, setLearnBusy] = useState(false);
  const [learnMessage, setLearnMessage] = useState('');
  const [learnSubTab, setLearnSubTab] = useState('theory'); // 'theory' | 'examples' | 'traps'
  const lastVideoReportRef = useRef(0);

  const splitLearnSections = (rawContent = '') => {
    const text = String(rawContent || '').replace(/\r\n/g, '\n').trim();
    if (!text) return { theory: '', examples: '', traps: '' };

    const m3 = text.match(/^#{2,4}\s*3\./m);
    const m4 = text.match(/^#{2,4}\s*4\./m);

    const idx3 = m3 && m3.index !== undefined ? m3.index : -1;
    const idx4 = m4 && m4.index !== undefined ? m4.index : -1;

    if (idx3 !== -1 && idx4 !== -1 && idx4 > idx3) {
      return {
        theory: text.slice(0, idx3).trim(),
        examples: text.slice(idx3, idx4).trim(),
        traps: text.slice(idx4).trim()
      };
    }
    if (idx3 !== -1) {
      return {
        theory: text.slice(0, idx3).trim(),
        examples: text.slice(idx3).trim(),
        traps: ''
      };
    }
    if (idx4 !== -1) {
      return {
        theory: text.slice(0, idx4).trim(),
        examples: '',
        traps: text.slice(idx4).trim()
      };
    }
    return { theory: text, examples: '', traps: '' };
  };

  // Phase A (Apply - ZPD + BKT) state
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyFinishedMsg, setApplyFinishedMsg] = useState('');
  const questionStartRef = useRef(0);
  const localPoolRef = useRef([]);
  const localAnsweredIdsRef = useRef(new Set());
  const isCurriculumSkillMode = !node?.nodeId && Boolean(node?.skillId);

  // BR-03 Remedial state
  const remedialPanelRef = useRef(null);
  const remedialQuestionsRef = useRef(null);
  const [remedialError, setRemedialError] = useState('');
  const [remedialPkg, setRemedialPkg] = useState(null);
  const [remedialAnswers, setRemedialAnswers] = useState({});
  const [remedialResult, setRemedialResult] = useState(null);
  const [remedialBusy, setRemedialBusy] = useState(false);
  const [mappedRemedialStage, setMappedRemedialStage] = useState(null);
  const [lastRemedialTriggerAnswer, setLastRemedialTriggerAnswer] = useState(null);
  const sessionFlaggedIdsRef = useRef(new Set());

  // Phase R (Reflect) state
  const [confidenceRating, setConfidenceRating] = useState(4);
  const [learnedSummary, setLearnedSummary] = useState('');
  const [mistakeNotes, setMistakeNotes] = useState('');
  const [reflectBusy, setReflectBusy] = useState(false);
  const [flagTarget, setFlagTarget] = useState(null); // { mode: 'preview' | 'apply' | 'remedial', question }
  const [flagBusy, setFlagBusy] = useState(false);
  const [flagNotice, setFlagNotice] = useState('');
  const [holdPreviewReview, setHoldPreviewReview] = useState(false);

  const isInvalidPreviewStepBanner = (msg = '') => {
    const s = String(msg || '');
    return (
      s.includes('StageProgress.InvalidStep') ||
      (s.includes('Tiến trình chặng học hiện đang ở bước') && s.includes('mở khóa luyện tập APPLY'))
    );
  };

  const setSafeError = useCallback((rawMsg) => {
    const s = String(rawMsg || '').trim();
    if (!s || isInvalidPreviewStepBanner(s)) {
      setError('');
      return;
    }
    setError(s);
  }, []);

  const isValidOptionText = (txt = '') => {
    const clean = String(txt || '').trim();
    return clean.length > 0 && !/^[.\u2026\s\-_]+$/.test(clean);
  };

  const looksLikeEnglishQuestion = (text = '') => {
    const clean = String(text || '').trim();
    if (clean.length < 20) return false;
    const hasVietnameseDiacritics = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(clean);
    if (hasVietnameseDiacritics) return false;
    return /\b(the|and|for|with|that|this|from|have|has|was|were|said|asked|told|she|her|his|before|after|which|what|choose)\b/i.test(clean);
  };

  const normalizeReplacementCandidate = useCallback((item, fallbackOrder = 1) => {
    if (!item) return null;
    const qid = String(item.questionId || item.id || '').trim();
    if (!qid) return null;
    const stem = String(item.contentLatex || item.content || '').trim();
    if (!stem) return null;
    const newOpts = Array.isArray(item.options) && item.options.length > 0
      ? item.options.map((o, idx) => ({
          optionId: String(o.optionId || o.key || ['A', 'B', 'C', 'D'][idx]).toUpperCase(),
          content: o.content || o.text || ''
        }))
      : [
          { optionId: 'A', content: item.optionA || '' },
          { optionId: 'B', content: item.optionB || '' },
          { optionId: 'C', content: item.optionC || '' },
          { optionId: 'D', content: item.optionD || '' }
        ].filter((o) => isValidOptionText(o.content));
    if (newOpts.filter((o) => isValidOptionText(o.content)).length < 2) return null;
    return {
      questionId: qid,
      questionOrder: fallbackOrder,
      content: stem,
      difficultyLevel: Number(item.difficultyLevel || 2),
      options: newOpts,
      passageTitle: item.passageTitle || '',
      passageContent: item.passageContent || '',
      passageImageUrl: item.passageImageUrl || '',
      _correctOption: String(item._correctOption || item.correctOption || item.answer || '').trim().toUpperCase(),
      _explanation: item._explanation || item.explanation || item.solutionLatex || ''
    };
  }, []);

  const findReplacementQuestion = useCallback(async ({ excludeIds = new Set(), fallbackOrder = 1 } = {}) => {
    const curDetail = detailRef.current;
    const currentSubj = resolveSubjectCode(curDetail?.subjectName || node?.subjectName, curDetail?.domainCode || node?.domainCode);
    const blocked = new Set([...Array.from(excludeIds).map((x) => String(x)), ...getFlaggedQuestionIdSet(), ...Array.from(sessionFlaggedIdsRef.current)]);

    const pickFromList = (rawList) => {
      if (!Array.isArray(rawList)) return null;
      for (const item of rawList) {
        const norm = normalizeReplacementCandidate(item, fallbackOrder);
        if (!norm) continue;
        if (blocked.has(String(norm.questionId))) continue;
        if (currentSubj !== 'ENG' && looksLikeEnglishQuestion(norm.content)) continue;
        return norm;
      }
      return null;
    };

    // 1. Ưu tiên rút từ localPool hiện tại nếu có câu chưa dùng
    const fromLocal = pickFromList(localPoolRef.current);
    if (fromLocal) return fromLocal;

    // 2. Truy vấn câu hỏi thuộc trực tiếp kỹ năng đang học
    if (node?.skillId) {
      try {
        const res = await contentService.getQuestionsBySkill(node.skillId);
        const rawList = Array.isArray(res) ? res : (res?.questions || res?.data?.questions || []);
        const directMatch = pickFromList(rawList);
        if (directMatch) return directMatch;
      } catch {
        // continue to sibling skills fallback
      }
    }

    // 3. Nếu kỹ năng hiện tại chỉ có đúng 3 câu vừa dùng, mở rộng sang các kỹ năng cùng Bài / Chương trong cây SGK
    try {
      const curRes = await contentService.getCurriculum();
      const domains = Array.isArray(curRes) ? curRes : (curRes?.domains || curRes?.data || []);
      const siblingSkillIds = [];
      const targetChapter = String(curDetail?.chapterName || node?.chapterName || '').trim().toLowerCase();
      const targetLesson = String(curDetail?.lessonName || node?.lessonName || '').trim().toLowerCase();
      const selfId = String(node?.skillId || '').toLowerCase();

      domains.forEach((dom) => {
        (dom.chapters || []).forEach((ch) => {
          const chMatch = targetChapter && String(ch.name || '').trim().toLowerCase() === targetChapter;
          (ch.lessons || []).forEach((les) => {
            const lesMatch = targetLesson && String(les.name || '').trim().toLowerCase() === targetLesson;
            if (!chMatch && !lesMatch) return;
            (les.patterns || []).forEach((pat) => {
              const pid = String(pat.patternId || pat.skillId || pat.id || '').trim();
              if (pid && pid.toLowerCase() !== selfId) {
                siblingSkillIds.push({ id: pid, sameLesson: lesMatch });
              }
            });
          });
        });
      });

      siblingSkillIds.sort((a, b) => Number(b.sameLesson) - Number(a.sameLesson));
      for (const sib of siblingSkillIds.slice(0, 6)) {
        try {
          const sibRes = await contentService.getQuestionsBySkill(sib.id);
          const sibList = Array.isArray(sibRes) ? sibRes : (sibRes?.questions || sibRes?.data?.questions || []);
          const sibMatch = pickFromList(sibList);
          if (sibMatch) return sibMatch;
        } catch {
          // try next sibling
        }
      }
    } catch {
      // ignore curriculum lookup failure
    }

    // 4. Fallback cuối từ ngân hàng câu hỏi cùng môn
    if (typeof contentService.getQuestions === 'function') {
      try {
        const bankRes = await contentService.getQuestions({ page: 1, pageSize: 40 });
        const bankItems = Array.isArray(bankRes) ? bankRes : (bankRes?.items || bankRes?.questions || bankRes?.data?.items || []);
        const bankMatch = pickFromList(bankItems);
        if (bankMatch) return bankMatch;
      } catch {
        // ignore
      }
    }

    return null;
  }, [node?.subjectName, node?.domainCode, node?.chapterName, node?.lessonName, node?.skillId, normalizeReplacementCandidate]);

  const handleConfirmFlagPlarQuestion = async ({ reasonCode, note }) => {
    if (!flagTarget?.question) return;
    const q = flagTarget.question;
    const flaggedIdStr = String(q.questionId || '');
    setFlagBusy(true);
    if (flaggedIdStr) {
      sessionFlaggedIdsRef.current.add(flaggedIdStr);
      localAnsweredIdsRef.current.add(flaggedIdStr);
    }

    const opts = (q.options || []).map((o) => o.content || o.text || '');
    addFlaggedQuestion({
      questionId: q.questionId,
      skillId: node?.skillId || '',
      skillName: node?.skillName || '',
      subjectName: node?.subjectName || node?.domainName || '',
      questionContent: q.content || '',
      options: opts,
      correctOption: answerFeedback?.correctOption || q._correctOption || '',
      explanation: answerFeedback?.explanation || q._explanation || '',
      difficultyLevel: q.difficultyLevel || 2,
      reasonCode,
      note,
      sourcePage:
        flagTarget.mode === 'preview'
          ? 'Lộ trình PLAR • Pha Preview'
          : flagTarget.mode === 'remedial'
            ? 'Lộ trình PLAR • Gói bổ trợ BR-03'
            : 'Lộ trình PLAR • Pha Apply'
    });

    if (flagTarget.mode === 'preview') {
      const usedIds = new Set([
        ...(stage?.previewQuestions || []).map((x) => String(x.questionId)),
        flaggedIdStr
      ]);
      const found = await findReplacementQuestion({
        excludeIds: usedIds,
        fallbackOrder: q.questionOrder || 1
      });
      let swapped = false;
      if (found) {
        setStage((prev) => {
          const nextQs = (prev?.previewQuestions || []).map((item) =>
            String(item.questionId) === flaggedIdStr ? found : item
          );
          if (studentId && node?.nodeId) {
            try {
              const nextAns = { ...previewAnswers };
              delete nextAns[q.questionId];
              localStorage.setItem(
                `veval_plar_preview_${studentId}_${node.nodeId}`,
                JSON.stringify({
                  previewQuestions: nextQs,
                  previewAnswers: nextAns,
                  previewResult: null,
                  savedAt: new Date().toISOString()
                })
              );
            } catch { /* ignore */ }
          }
          return { ...prev, previewQuestions: nextQs };
        });
        setPreviewAnswers((prev) => {
          const next = { ...prev };
          delete next[q.questionId];
          return next;
        });
        setPreviewResult(null);
        swapped = true;
      }
      const msg = swapped
        ? 'Đã gửi báo cáo lỗi thành công và tự động đổi sang câu hỏi mới!'
        : 'Đã ghi nhận báo lỗi câu hỏi. Ngân hàng chuyên đề hiện chưa còn câu thay thế khác.';
      setFlagNotice(msg);
      toast.success(msg, 'Báo cáo lỗi thành công');
    } else if (flagTarget.mode === 'remedial') {
      const usedIds = new Set([
        ...(remedialPkg?.questions || []).map((x) => String(x.questionId)),
        flaggedIdStr
      ]);
      const found = await findReplacementQuestion({
        excludeIds: usedIds,
        fallbackOrder: q.questionOrder || 1
      });
      let swapped = false;
      if (found) {
        setRemedialPkg((prev) =>
          prev
            ? {
                ...prev,
                questions: (prev.questions || []).map((item) =>
                  String(item.questionId) === flaggedIdStr ? found : item
                )
              }
            : prev
        );
        setRemedialAnswers((prev) => {
          const next = { ...prev };
          delete next[q.questionId];
          return next;
        });
        setRemedialResult(null);
        swapped = true;
      }
      const msg = swapped
        ? 'Đã gửi báo cáo lỗi thành công và tự động đổi sang câu bổ trợ mới!'
        : 'Đã gửi báo cáo lỗi câu hỏi tới Giảng viên / Ban quản lý.';
      setFlagNotice(msg);
      toast.success(msg, 'Báo cáo lỗi thành công');
    } else {
      // Pha Apply: truyền danh sách câu đã báo lỗi để Backend & Frontend đổi ngay sang câu hỏi mới khác 100%
      setSelectedOption('');
      setAnswerFeedback(null);
      try {
        const swappedQ = await loadNextAdaptiveQuestion(stage.stageProgressId, {
          excludeQuestionIds: Array.from(new Set([...getFlaggedQuestionIdSet(), ...sessionFlaggedIdsRef.current])),
          previousQuestionId: flaggedIdStr
        });
        const msg = swappedQ
          ? 'Đã gửi báo cáo lỗi thành công và tự động đổi sang câu hỏi mới!'
          : 'Đã gửi báo cáo lỗi thành công tới Giảng viên / Ban quản lý để xét duyệt.';
        setFlagNotice(msg);
        toast.success(msg, 'Báo cáo lỗi thành công');
      } catch {
        const msg = 'Đã gửi báo cáo lỗi thành công tới Giảng viên / Ban quản lý để xét duyệt.';
        setFlagNotice(msg);
        toast.success(msg, 'Báo cáo lỗi thành công');
      }
    }

    setFlagBusy(false);
    setFlagTarget(null);
  };
  const [reflectResult, setReflectResult] = useState(null);

  const requestSeqRef = useRef(0);

  const loadRemedialPackage = useCallback(async (stageProgressId) => {
    setError('');
    setRemedialBusy(true);
    setRemedialError('');
    setRemedialPkg(null);
    setRemedialResult(null);
    setRemedialAnswers({});
    try {
      if (isCurriculumSkillMode) {
        const flagged = new Set([...getFlaggedQuestionIdSet(), ...sessionFlaggedIdsRef.current]);
        const pool = (localPoolRef.current || []).filter((q) => !flagged.has(String(q.questionId)));
        const sortedEasy = [...(pool.length > 0 ? pool : localPoolRef.current || [])]
          .sort((a, b) => Number(a.difficultyLevel || 2) - Number(b.difficultyLevel || 2))
          .slice(0, 3)
          .map((q, idx) => ({
            ...q,
            questionOrder: idx + 1
          }));
        if (sortedEasy.length === 0) {
          throw new Error('Gói bổ trợ chưa có câu hỏi. Vui lòng xem lại lý thuyết.');
        }
        const sName = cleanPatternTitle(detailRef.current?.skillName || node?.skillName || 'Chuyên đề nền tảng');
        const matList = materialsRef.current || [];
        setRemedialPkg({
          stageProgressId,
          title: `Gói Củng Cố Nền Tảng — ${sName}`,
          instruction: `Bạn vừa sai 3 câu liên tiếp ở chuyên đề "${sName}". Hãy ôn nhanh phương pháp cốt lõi và hoàn thành ${sortedEasy.length} câu cơ bản dưới đây (hoặc chuyển sang học Chặng bổ sung nền tảng vừa được mở trên lộ trình).`,
          summaryFormula: matList[0]?.content
            ? String(matList[0].content).slice(0, 520)
            : `1. Đọc kỹ giả thiết cốt lõi của chuyên đề ${sName}.\n2. Áp dụng công thức cơ bản từng bước và kiểm tra đơn vị / điều kiện xác định trước khi khoanh đáp án.`,
          questions: sortedEasy
        });
        return;
      }

      const pkg = await practiceService.getStageRemedial(stageProgressId);
      if (!Array.isArray(pkg?.questions) || pkg.questions.length === 0) {
        throw new Error('Gói bổ trợ chưa có câu hỏi. Vui lòng tải lại gói bổ trợ.');
      }
      setRemedialPkg(pkg);
    } catch (err) {
      const message = err?.data?.detail || err?.message || 'Không thể tải gói cứu trợ phụ đạo BR-03.';
      setRemedialError(message);
      setSafeError(message);
    } finally {
      setRemedialBusy(false);
    }
  }, [isCurriculumSkillMode, node?.skillName, setSafeError]);

  // Tự động tìm & map Chặng bổ sung nền tảng vào Lộ trình + Sơ đồ DAG cá nhân khi học sinh sai 3 câu liên tiếp (dự phòng cả khi BE chưa restart hoặc học từ node DAG ngoài lộ trình)
  const ensureSupplementaryStageMapped = useCallback(async (backendRes = null) => {
    const notifyRoadmapRefresh = (mapped) => {
      practiceService.invalidateStudentCaches(studentId);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('veval:flow6-updated', { detail: { type: 'remedial_stage_mapped', ...mapped } }));
        window.dispatchEvent(new CustomEvent('veval:submission-updated'));
      }
    };

    if (backendRes?.remedialSkillId || backendRes?.remedialNodeId) {
      const mapped = {
        nodeId: backendRes.remedialNodeId || null,
        skillId: backendRes.remedialSkillId || null,
        skillName: backendRes.remedialSkillName || 'Chuyên đề nền tảng bổ trợ'
      };
      setMappedRemedialStage(mapped);
      notifyRoadmapRefresh(mapped);
      return mapped;
    }

    // Fallback phía Frontend: tìm kỹ năng tiên quyết / liền trước cùng Bài hoặc Chương rồi gọi startPrescriptionStage để map ngay vào Roadmap & DAG
    try {
      const curRes = await contentService.getCurriculum();
      const domains = Array.isArray(curRes) ? curRes : (curRes?.domains || curRes?.data || []);
      const selfId = String(node?.skillId || '').toLowerCase();
      const targetChapter = String(detail?.chapterName || node?.chapterName || '').trim().toLowerCase();
      let candidateSkill = null;

      for (const dom of domains) {
        for (const ch of dom.chapters || []) {
          const flatPatterns = [];
          (ch.lessons || []).forEach((les) => {
            (les.patterns || []).forEach((pat) => {
              const sid = String(pat.patternId || pat.skillId || pat.id || '').trim();
              if (sid) {
                flatPatterns.push({
                  skillId: sid,
                  name: pat.name || 'Kỹ năng nền tảng',
                  chapterName: ch.name || '',
                  lessonName: les.name || '',
                  subjectName: detail?.subjectName || node?.subjectName || dom.title || dom.name || '',
                  prerequisiteIds: Array.isArray(pat.prerequisiteIds) ? pat.prerequisiteIds : []
                });
              }
            });
          });

          const idx = flatPatterns.findIndex((p) => p.skillId.toLowerCase() === selfId);
          if (idx >= 0) {
            const curPat = flatPatterns[idx];
            const explicitPreId = (curPat.prerequisiteIds || [])[0];
            if (explicitPreId) {
              candidateSkill = flatPatterns.find((p) => p.skillId.toLowerCase() === String(explicitPreId).toLowerCase()) || null;
            }
            if (!candidateSkill && idx > 0) {
              candidateSkill = flatPatterns[idx - 1];
            }
            if (!candidateSkill && flatPatterns.length > 1) {
              candidateSkill = flatPatterns.find((p) => p.skillId.toLowerCase() !== selfId) || null;
            }
            break;
          } else if (!candidateSkill && targetChapter && String(ch.name || '').trim().toLowerCase() === targetChapter && flatPatterns.length > 0) {
            candidateSkill = flatPatterns.find((p) => p.skillId.toLowerCase() !== selfId) || null;
          }
        }
        if (candidateSkill) break;
      }

      if (candidateSkill?.skillId) {
        const mappedRes = await practiceService.startPrescriptionStage({
          skillId: candidateSkill.skillId,
          studentId,
          unlockPrerequisites: true
        });
        const mapped = {
          nodeId: mappedRes?.recommendedStartNodeId || mappedRes?.roadmapNodeId || null,
          skillId: candidateSkill.skillId,
          skillName: candidateSkill.name,
          chapterName: candidateSkill.chapterName,
          lessonName: candidateSkill.lessonName,
          subjectName: candidateSkill.subjectName
        };
        setMappedRemedialStage(mapped);
        notifyRoadmapRefresh(mapped);
        return mapped;
      }
    } catch {
      // non-fatal if curriculum or prescription endpoint unreachable
    }
    return null;
  }, [studentId, node?.skillId, node?.chapterName, node?.subjectName, detail?.chapterName, detail?.subjectName]);

  const loadNextAdaptiveQuestion = useCallback(async (stageProgressId, options = {}) => {
    const {
      excludeQuestionIds = [],
      previousQuestionId = null,
      allowPracticeMore = false
    } = options;
    setApplyBusy(true);
    setAnswerFeedback(null);
    setSelectedOption('');
    setApplyFinishedMsg('');
    try {
      const flaggedSet = new Set([
        ...getFlaggedQuestionIdSet(),
        ...sessionFlaggedIdsRef.current,
        ...(Array.isArray(excludeQuestionIds) ? excludeQuestionIds.map((x) => String(x)) : []),
        ...(previousQuestionId ? [String(previousQuestionId)] : [])
      ]);

      if (isCurriculumSkillMode) {
        const pool = localPoolRef.current || [];
        const answered = localAnsweredIdsRef.current;
        let nextLocal = pool.find(
          (item) => !answered.has(String(item.questionId)) && !flaggedSet.has(String(item.questionId))
        );
        if (!nextLocal && previousQuestionId) {
          nextLocal = await findReplacementQuestion({ excludeIds: new Set([...answered, ...flaggedSet]) });
          if (nextLocal) {
            localPoolRef.current = [...pool, nextLocal];
          }
        }
        const curStage = stageRef.current;
        if (!nextLocal && pool.length > 0 && (allowPracticeMore || Number(curStage?.bktMasteryPlt || 0) < 0.85)) {
          localAnsweredIdsRef.current = new Set(flaggedSet);
          nextLocal = pool.find((item) => !flaggedSet.has(String(item.questionId))) || null;
        }
        if (!nextLocal) {
          setCurrentQuestion(null);
          setStage((prev) => (prev ? { ...prev, currentStep: 'REFLECT' } : prev));
          setApplyFinishedMsg('Bạn đã đạt mục tiêu nắm vững kỹ năng này. Chuyển sang bước Tổng kết để ghi nhớ!');
          return null;
        }
        setCurrentQuestion(nextLocal);
        questionStartRef.current = Date.now();
        return nextLocal;
      }

      // Nếu tiến trình trên Backend đang ở PREVIEW hoặc LEARN (ví dụ học sinh bấm Luyện ôn thêm trên chặng đã nắm vững),
      // tự động mở khóa sang APPLY trước để không bao giờ phát sinh lỗi StageProgress.InvalidStep
      const curStage = stageRef.current;
      if (curStage?.currentStep && curStage.currentStep !== 'APPLY' && curStage.status !== 'COMPLETED') {
        try {
          await practiceService.trackStageVideo(stageProgressId, {
            studentId,
            watchedSeconds: 100,
            totalSeconds: 100
          });
        } catch {
          // ignore if already unlocked
        }
      }

      let next = null;
      try {
        next = await practiceService.getNextStageQuestion(stageProgressId, {
          excludeQuestionIds: Array.from(flaggedSet),
          allowPracticeMore
        });
      } catch (innerErr) {
        const innerMsg = innerErr?.data?.detail || innerErr?.message || '';
        if (isInvalidPreviewStepBanner(innerMsg)) {
          await practiceService.trackStageVideo(stageProgressId, {
            studentId,
            watchedSeconds: 100,
            totalSeconds: 100
          }).catch(() => null);
          next = await practiceService.getNextStageQuestion(stageProgressId, {
            excludeQuestionIds: Array.from(flaggedSet),
            allowPracticeMore
          });
        } else {
          throw innerErr;
        }
      }

      setStage((prev) => prev ? {
        ...prev,
        currentStep: next.currentStep || prev.currentStep,
        status: next.status || prev.status,
        bktMasteryPlt: typeof next.bktMasteryPlt === 'number' ? next.bktMasteryPlt : prev.bktMasteryPlt
      } : prev);

      if (next.status === 'REMEDIAL_REQUIRED') {
        setCurrentQuestion(null);
        await loadRemedialPackage(stageProgressId);
        return null;
      }

      // Nếu học sinh vừa Báo lỗi đổi câu nhưng Backend (chưa restart) vẫn trả lại đúng câu vừa báo lỗi -> tự động thay bằng câu khác từ Content Service!
      if (
        previousQuestionId &&
        (!next?.questionId || String(next.questionId) === String(previousQuestionId) || flaggedSet.has(String(next.questionId)))
      ) {
        const fallbackQ = await findReplacementQuestion({ excludeIds: flaggedSet });
        if (fallbackQ) {
          setCurrentQuestion(fallbackQ);
          questionStartRef.current = Date.now();
          return fallbackQ;
        }
      }

      if (next.isFinished || !next.questionId) {
        if (allowPracticeMore) {
          const extraQ = await findReplacementQuestion({ excludeIds: flaggedSet });
          if (extraQ) {
            setCurrentQuestion(extraQ);
            questionStartRef.current = Date.now();
            return extraQ;
          }
        }
        setCurrentQuestion(null);
        setApplyFinishedMsg(next.message || 'Bạn đã hoàn thành các câu hỏi thích ứng của chặng này.');
        return null;
      }

      setCurrentQuestion(next);
      questionStartRef.current = Date.now();
      return next;
    } catch (err) {
      setSafeError(err?.data?.detail || err?.message || 'Không tải được câu hỏi thích ứng tiếp theo.');
      return null;
    } finally {
      setApplyBusy(false);
    }
  }, [loadRemedialPackage, isCurriculumSkillMode, studentId, findReplacementQuestion, setSafeError]);

  // Boot node details + materials + PLAR StageProgress
  useEffect(() => {
    if ((!node?.nodeId && !node?.skillId) || !studentId) return;
    const reqId = ++requestSeqRef.current;

    setLoading(true);
    setError('');
    setTuitionBlocked(false);
    setDetail(null);
    setMaterials([]);
    setStage(null);
    setPreviewAnswers({});
    setPreviewResult(null);
    setLearnMessage('');
    setCurrentQuestion(null);
    setAnswerFeedback(null);
    setApplyFinishedMsg('');
    setRemedialPkg(null);
    setRemedialResult(null);
    setMappedRemedialStage(null);
    setLastRemedialTriggerAnswer(null);
    sessionFlaggedIdsRef.current = new Set(getFlaggedQuestionIdSet());
    setReflectResult(null);
    setLearnedSummary('');
    setMistakeNotes('');
    setConfidenceRating(4);

    (async () => {
      try {
        if (isCurriculumSkillMode) {
          const [matRes, qRes] = await Promise.all([
            contentService.getMaterialsBySkill(node.skillId).catch(() => null),
            contentService.getQuestionsBySkill(node.skillId).catch(() => null)
          ]);
          if (reqId !== requestSeqRef.current) return;

          const matList = matRes?.materials || matRes?.data?.materials || (Array.isArray(matRes) ? matRes : []);
          const rawQs = Array.isArray(qRes) ? qRes : (qRes?.questions || qRes?.data?.questions || []);
          const normalizedPool = rawQs.map((item, idx) => {
            const opts = Array.isArray(item.options) && item.options.length > 0
              ? item.options.map((o, i) => ({
                  optionId: String(o.key || o.optionId || ['A', 'B', 'C', 'D'][i]).toUpperCase(),
                  content: o.content || o.text || ''
                }))
              : [
                  { optionId: 'A', content: item.optionA || '' },
                  { optionId: 'B', content: item.optionB || '' },
                  { optionId: 'C', content: item.optionC || '' },
                  { optionId: 'D', content: item.optionD || '' }
                ].filter((o) => o.content);
            return {
              questionId: String(item.questionId || item.id || `q_${idx}`),
              questionOrder: idx + 1,
              content: item.contentLatex || item.content || '',
              difficultyLevel: Number(item.difficultyLevel || 2),
              options: opts,
              _correctOption: String(item.correctOption || item.answer || '').trim().toUpperCase(),
              _explanation: item.explanation || item.solutionLatex || ''
            };
          });

          localPoolRef.current =
            normalizedPool.length > 3
              ? [...normalizedPool.slice(3), ...normalizedPool.slice(0, 3)]
              : normalizedPool;
          localAnsweredIdsRef.current = new Set();

          const firstVideo = matList.find((m) => m.videoUrl)?.videoUrl || null;
          setDetail({
            skillName: node.skillName,
            subjectName: node.subjectName,
            chapterName: node.chapterName,
            lessonName: node.lessonName,
            domainName: node.domainName || node.subjectName,
            videoUrl: firstVideo
          });
          setMaterials(matList);
          setSelectedTab(null);
          setLearnSubTab('theory');

          if (!isPaid) {
            setTuitionBlocked(true);
            setLoading(false);
            return;
          }

          setStage({
            stageProgressId: `curriculum_${node.skillId}`,
            currentStep: normalizedPool.length > 0 ? 'PREVIEW' : 'LEARN',
            status: 'IN_PROGRESS',
            bktMasteryPlt: Number(node.masteryPlt || 0),
            consecutiveAdvancedCorrect: 0,
            consecutiveIncorrect: 0,
            resolvedVideoUrl: firstVideo,
            previewQuestions: normalizedPool.slice(0, Math.min(3, normalizedPool.length))
          });
          previewStartTimeRef.current = Date.now();
          return;
        }

        const [detailRes, matRes] = await Promise.all([
          practiceService.getRoadmapNodeDetail(node.nodeId, studentId),
          contentService.getMaterialsBySkill(node.skillId).catch(() => null)
        ]);
        if (reqId !== requestSeqRef.current) return;

        setDetail(detailRes);
        const matList = matRes?.materials || matRes?.data?.materials || (Array.isArray(matRes) ? matRes : []);
        setMaterials(matList);
        setSelectedTab(null);
        setLearnSubTab('theory');

        if (node.status === 'SKIPPED_PRUNED') {
          setLoading(false);
          return;
        }

        if (!isPaid) {
          setTuitionBlocked(true);
          setLoading(false);
          return;
        }

        const started = await practiceService.startRoadmapStage(node.nodeId, studentId);
        if (reqId !== requestSeqRef.current) return;

        // Ưu tiên khôi phục bài Khởi động (P) đã lưu trong PostgreSQL DB,
        // nhưng nếu bản DB có chứa câu vừa bị báo lỗi (flagged) thì ưu tiên bản mới đã đổi câu trong localStorage (hoặc bộ mới từ BE)
        const flaggedIds = getFlaggedQuestionIdSet();
        const hasFlaggedQ = (qs) => Array.isArray(qs) && qs.some((x) => flaggedIds.has(String(x?.questionId || '')));

        let dbPreview = null;
        if (started.previewSubmissionJson) {
          try {
            dbPreview = JSON.parse(started.previewSubmissionJson);
          } catch {
            // ignore malformed DB json
          }
        }

        let localPreview = null;
        const previewStorageKey = studentId && node?.nodeId ? `veval_plar_preview_${studentId}_${node.nodeId}` : null;
        if (previewStorageKey) {
          try {
            const rawSaved = localStorage.getItem(previewStorageKey);
            if (rawSaved) localPreview = JSON.parse(rawSaved);
          } catch {
            // ignore corrupted storage
          }
        }

        let restoredPreview = null;
        if (dbPreview && !hasFlaggedQ(dbPreview.previewQuestions)) {
          restoredPreview = dbPreview;
        } else if (localPreview && !hasFlaggedQ(localPreview.previewQuestions)) {
          restoredPreview = localPreview;
        }

        const mergedStage = restoredPreview?.previewQuestions?.length
          ? { ...started, previewQuestions: restoredPreview.previewQuestions }
          : {
              ...started,
              previewQuestions: (started.previewQuestions || []).filter((x) => !flaggedIds.has(String(x?.questionId || '')))
            };

        setStage(mergedStage);
        if (restoredPreview?.previewAnswers) setPreviewAnswers(restoredPreview.previewAnswers);
        if (restoredPreview?.previewResult) setPreviewResult(restoredPreview.previewResult);
        if (started.confidenceRating) setConfidenceRating(started.confidenceRating);
        if (started.learnedSummary) setLearnedSummary(started.learnedSummary);
        if (started.mistakeNotes) setMistakeNotes(started.mistakeNotes);
        previewStartTimeRef.current = Date.now();

        if (started.status === 'REMEDIAL_REQUIRED') {
          await loadRemedialPackage(started.stageProgressId);
        } else if (started.currentStep === 'APPLY' && started.status !== 'COMPLETED') {
          await loadNextAdaptiveQuestion(started.stageProgressId);
        }
      } catch (err) {
        if (reqId !== requestSeqRef.current) return;
        const errCode = err?.data?.errorCode || err?.data?.title || '';
        const errMsg = err?.data?.detail || err?.data?.message || err?.message || 'Không thể khởi tạo chặng học P-L-A-R.';
        if (err?.status === 403 || String(errCode).includes('Tuition.Required') || String(errMsg).toLowerCase().includes('học phí')) {
          setTuitionBlocked(true);
        } else {
          setSafeError(errMsg);
        }
      } finally {
        if (reqId === requestSeqRef.current) setLoading(false);
      }
    })();
  }, [node?.nodeId, node?.skillId, studentId, isPaid, isCurriculumSkillMode, loadNextAdaptiveQuestion, loadRemedialPackage, setSafeError]);

  // Lưu tự động câu hỏi, đáp án & kết quả pha Khởi động (P) vào localStorage để F5/refresh không bị mất
  useEffect(() => {
    if (!studentId || !node?.nodeId || !stage?.previewQuestions?.length) return;
    const hasAnswers = previewAnswers && Object.keys(previewAnswers).length > 0;
    if (!hasAnswers && !previewResult) return;
    try {
      localStorage.setItem(
        `veval_plar_preview_${studentId}_${node.nodeId}`,
        JSON.stringify({
          previewQuestions: stage.previewQuestions,
          previewAnswers,
          previewResult,
          savedAt: new Date().toISOString()
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [studentId, node?.nodeId, stage?.previewQuestions, previewAnswers, previewResult]);

  // Phase P: Submit Preview 3 questions
  const handleSubmitPreview = async () => {
    if (!stage || previewBusy) return;
    setPreviewBusy(true);
    setError('');
    try {
      const totalElapsed = Math.max(3, Math.round((Date.now() - previewStartTimeRef.current) / 1000));
      const previewQs = stage.previewQuestions || [];
      const perQSec = Math.max(1, Math.round(totalElapsed / Math.max(1, previewQs.length)));
      const answers = previewQs.map((q) => ({
        questionId: q.questionId,
        selectedOption: previewAnswers[q.questionId] || '',
        timeSpentSeconds: perQSec
      }));

      const res = isCurriculumSkillMode
        ? (() => {
            const feedbacks = previewQs.map((q) => {
              const sel = String(previewAnswers[q.questionId] || '').trim().toUpperCase();
              const cor = String(q._correctOption || '').trim().toUpperCase();
              return {
                questionId: q.questionId,
                selectedOption: sel,
                correctOption: cor,
                isCorrect: Boolean(sel && cor && sel === cor),
                explanation: q._explanation || ''
              };
            });
            return {
              totalQuestions: previewQs.length,
              totalCorrect: feedbacks.filter((f) => f.isCorrect).length,
              feedbacks,
              currentStep: 'LEARN',
              status: 'IN_PROGRESS'
            };
          })()
        : await practiceService.submitRoadmapPreview(stage.stageProgressId, answers);
      setPreviewResult(res);
      setHoldPreviewReview(true);
      setSelectedTab('PREVIEW');
      const totalQ = Number(res.totalQuestions || previewQs.length || 0);
      const totalRight = Number(res.totalCorrect || 0);
      const acc = totalQ > 0 ? totalRight / totalQ : 0;
      const evaluatedPlt = totalQ > 0
        ? (acc >= 0.7 ? Math.max(stage.bktMasteryPlt || 0, Math.min(0.85, 0.75 + (acc - 0.7) * 0.3)) : Math.max(0.2, Math.min(0.65, acc * 0.85)))
        : stage.bktMasteryPlt;
      setStage((prev) => prev ? {
        ...prev,
        bktMasteryPlt: evaluatedPlt,
        currentStep: res.currentStep || 'LEARN',
        status: res.status || prev.status,
        resolvedVideoUrl: res.videoUrl || prev.resolvedVideoUrl
      } : prev);
      onNodeEvaluated?.({ nodeId: node?.nodeId, evaluatedPlt, isEvaluatedOk: acc >= 0.7 });
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không gửi được bài khởi động Preview.');
    } finally {
      setPreviewBusy(false);
    }
  };

  // Phase L: Optional video telemetry and explicit entry to practice.
  const reportLearnProgress = async (watchedSeconds, totalSeconds) => {
    if (!stage?.stageProgressId || learnBusy || stage.status === 'REMEDIAL_REQUIRED') return;
    setLearnBusy(true);
    setError('');
    try {
      const res = isCurriculumSkillMode
        ? {
            currentStep: 'APPLY',
            videoWatchPercentage: 100,
            isCompletedLearn: true,
            message: 'Đã mở bước Luyện tập.'
          }
        : await practiceService.trackStageVideo(stage.stageProgressId, {
            studentId,
            watchedSeconds,
            totalSeconds
          });
      setLearnMessage(res.message || '');
      setStage((prev) => prev ? {
        ...prev,
        currentStep: res.currentStep || prev.currentStep,
        videoWatchPercentage: res.videoWatchPercentage
      } : prev);

      if (res.isCompletedLearn || res.currentStep === 'APPLY') {
        setHoldPreviewReview(false);
        setSelectedTab('APPLY');
        await loadNextAdaptiveQuestion(stage.stageProgressId);
      }
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không thể ghi nhận tiến độ học lý thuyết.');
    } finally {
      setLearnBusy(false);
    }
  };

  const handleVideoTimeUpdate = (e) => {
    const vid = e.currentTarget;
    if (!vid.duration || vid.duration <= 0) return;
    const now = Date.now();
    if (now - lastVideoReportRef.current >= 5000) {
      lastVideoReportRef.current = now;
      reportLearnProgress(Math.round(vid.currentTime), Math.round(vid.duration));
    }
  };

  // Phase A: Submit ZPD Adaptive Answer -> BKT update
  const handleSubmitApplyAnswer = async () => {
    if (!stage?.stageProgressId || !currentQuestion?.questionId || !selectedOption || applyBusy) return;
    setApplyBusy(true);
    setError('');
    try {
      const timeSpent = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
      const res = isCurriculumSkillMode
        ? (() => {
            const cor = String(currentQuestion._correctOption || '').trim().toUpperCase();
            const isCorrect = Boolean(cor && String(selectedOption).toUpperCase() === cor);
            localAnsweredIdsRef.current.add(String(currentQuestion.questionId));
            const curPlt = Number(stage.bktMasteryPlt || 0);
            const nextPlt = isCorrect
              ? Math.min(0.98, Number((curPlt + (1 - curPlt) * 0.28).toFixed(4)))
              : Math.max(0.1, Number((curPlt * 0.80).toFixed(4)));
            const nextAdv = isCorrect ? (stage.consecutiveAdvancedCorrect || 0) + 1 : 0;
            const nextWrong = isCorrect ? 0 : (stage.consecutiveIncorrect || 0) + 1;
            const achieved = isCorrect && nextPlt >= 0.85 && nextAdv >= 2;
            const remedialTriggered = !isCorrect && nextWrong >= 3;
            return {
              isCorrect,
              correctOption: cor,
              priorPlt: curPlt,
              explanation: currentQuestion._explanation || '',
              feedbackMessage: isCorrect
                ? achieved
                  ? `Chính xác! Bạn đã đạt ngưỡng nắm vững ${Math.round(nextPlt * 100)}% — sẵn sàng chuyển sang bước Tổng kết.`
                  : `Chính xác! Độ nắm vững hiện tại: ${Math.round(nextPlt * 100)}% (cần >= 85% và đúng ít nhất 2 câu liên tiếp).`
                : remedialTriggered
                  ? 'Bạn vừa trả lời chưa đúng 3 câu liên tiếp. Hệ thống đã mở gói kiến thức bổ trợ và tự động map Chặng bổ sung nền tảng vào lộ trình của bạn.'
                  : `Chưa chính xác. Đáp án đúng là ${cor}. Độ nắm vững hiện tại: ${Math.round(nextPlt * 100)}%.`,
              updatedBktMasteryPlt: nextPlt,
              newBktMasteryPlt: nextPlt,
              posteriorPlt: nextPlt,
              consecutiveAdvancedCorrect: nextAdv,
              consecutiveIncorrect: nextWrong,
              isMasteryAchieved: achieved,
              isRemedialTriggered: remedialTriggered,
              currentStep: achieved ? 'REFLECT' : 'APPLY',
              status: remedialTriggered ? 'REMEDIAL_REQUIRED' : 'IN_PROGRESS'
            };
          })()
        : await practiceService.submitStageAnswer(stage.stageProgressId, {
            studentId,
            questionId: currentQuestion.questionId,
            selectedOption,
            timeSpentSeconds: timeSpent,
            patternId: node?.skillName || 'STANDARD'
          });

      setAnswerFeedback(res);

      // Lưu vết câu hỏi luyện tập PLAR vào lịch sử bài làm (đầy đủ 4 đáp án, đáp án chọn, đáp án đúng & lời giải)
      try {
        const historyId = `plar_${node?.nodeId || stage.stageProgressId}`;
        const existingList = practiceService.getSubmissionHistory() || [];
        const existingEntry = existingList.find((it) => it.id === historyId);
        const prevQuestions = Array.isArray(existingEntry?.reviewedQuestions) ? existingEntry.reviewedQuestions : [];
        const newQ = {
          id: currentQuestion.questionId,
          question_number: prevQuestions.length + 1,
          content: currentQuestion.content || '',
          skillName: detail?.skillName || node?.skillName || '',
          options: (currentQuestion.options || []).map((o) => ({ optionId: o.optionId, content: o.content })),
          studentChoice: selectedOption,
          correctChoice: res.correctOption || '',
          isCorrect: Boolean(res.isCorrect),
          explanation: res.explanation || res.feedbackMessage || ''
        };
        const updatedQuestions = [...prevQuestions.filter((q) => q.id !== newQ.id), newQ];
        const correctCnt = updatedQuestions.filter((q) => q.isCorrect).length;
        practiceService.saveSubmissionToHistory({
          id: historyId,
          studentId,
          examType: 'ZPD_QUIZ',
          title: `Chặng #${node?.stepOrder || ''} — ${cleanPatternTitle(detail?.skillName || node?.skillName || 'Luyện tập theo lộ trình')}`,
          completedAt: new Date().toISOString(),
          totalQuestions: updatedQuestions.length,
          totalCorrect: correctCnt,
          reviewedQuestions: updatedQuestions
        });
      } catch {
        // ignore storage quota errors
      }
      setStage((prev) => prev ? {
        ...prev,
        bktMasteryPlt: res.posteriorPlt,
        currentStep: res.currentStep || prev.currentStep,
        status: res.status || prev.status,
        consecutiveAdvancedCorrect: res.consecutiveAdvancedCorrect,
        consecutiveIncorrect: res.consecutiveIncorrect
      } : prev);
      if (res.isRemedialTriggered || res.status === 'REMEDIAL_REQUIRED') {
        setLastRemedialTriggerAnswer({
          questionContent: currentQuestion?.content || '',
          selectedOption,
          correctOption: res.correctOption || '',
          explanation: res.explanation || '',
          feedbackMessage: res.feedbackMessage || ''
        });
        setStage((prev) => prev ? { ...prev, status: 'REMEDIAL_REQUIRED' } : prev);
        setHoldPreviewReview(false);
        setSelectedTab('LEARN');
        setCurrentQuestion(null);
        await Promise.all([
          loadRemedialPackage(stage.stageProgressId),
          ensureSupplementaryStageMapped(res)
        ]);
      }
      onNodeEvaluated?.({ nodeId: node?.nodeId, evaluatedPlt: res.posteriorPlt, isEvaluatedOk: res.posteriorPlt >= 0.7 });
    } catch (err) {
      setSafeError(err?.data?.detail || err?.message || 'Không thể chấm câu trả lời thích ứng.');
    } finally {
      setApplyBusy(false);
    }
  };

  const handleAfterApplyFeedback = async () => {
    if (!stage?.stageProgressId) return;
    if (answerFeedback?.isRemedialTriggered || stage.status === 'REMEDIAL_REQUIRED') {
      await loadRemedialPackage(stage.stageProgressId);
      return;
    }
    if (answerFeedback?.isMasteryAchieved || stage.currentStep === 'REFLECT') {
      setCurrentQuestion(null);
      setAnswerFeedback(null);
      return;
    }
    await loadNextAdaptiveQuestion(stage.stageProgressId);
  };

  // BR-03: Submit Remedial Rescue 3 easy questions
  const handleSubmitRemedial = async () => {
    if (!stage?.stageProgressId || !remedialPkg?.questions?.length || remedialBusy) return;
    setRemedialBusy(true);
    setError('');
    try {
      if (isCurriculumSkillMode) {
        const results = remedialPkg.questions.map((q) => {
          const sel = String(remedialAnswers[q.questionId] || '').trim().toUpperCase();
          const cor = String(q._correctOption || 'A').trim().toUpperCase();
          return {
            questionId: q.questionId,
            selectedOption: sel,
            correctOption: cor,
            isCorrect: Boolean(sel && cor && sel === cor),
            explanation: q._explanation || ''
          };
        });
        const rightCount = results.filter((r) => r.isCorrect).length;
        const passed = rightCount === results.length;
        if (passed) {
          setStage((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'IN_PROGRESS',
                  currentStep: 'APPLY',
                  consecutiveIncorrect: 0
                }
              : prev
          );
        }
        setRemedialResult({
          score: rightCount,
          totalQuestions: results.length,
          isRemedialPassed: passed,
          currentStatus: passed ? 'IN_PROGRESS' : 'REMEDIAL_REQUIRED',
          currentStep: 'APPLY',
          consecutiveIncorrect: passed ? 0 : 3,
          message: passed
            ? `Xuất sắc! Bạn đã hoàn thành ${rightCount}/${results.length} câu bổ trợ nền tảng. Hãy quay lại phần Luyện tập để tiếp tục!`
            : `Bạn trả lời đúng ${rightCount}/${results.length} câu bổ trợ. Hãy xem kỹ lời giải hoặc chuyển sang học Chặng bổ sung nền tảng trên lộ trình nhé!`,
          results
        });
        return;
      }

      const answers = remedialPkg.questions.map((q) => ({
        questionId: q.questionId,
        selectedOption: remedialAnswers[q.questionId] || '',
        timeSpentSeconds: 20
      }));
      const res = await practiceService.submitStageRemedial(stage.stageProgressId, {
        studentId,
        answers
      });
      if (passedRemedial(res)) {
        setStage((prev) =>
          prev
            ? {
                ...prev,
                status: 'IN_PROGRESS',
                currentStep: 'APPLY',
                consecutiveIncorrect: 0
              }
            : prev
        );
      }
      // Keep the rescue result visible until the student chooses to resume APPLY.
      setRemedialResult(res);
    } catch (err) {
      setSafeError(err?.data?.detail || err?.message || 'Không thể nộp gói cứu trợ phụ đạo.');
    } finally {
      setRemedialBusy(false);
    }
  };

  // Phase R: Reflect & Complete Node -> Unlock Next Node
  const handleSubmitReflect = async (e) => {
    e.preventDefault();
    if (!stage?.stageProgressId || reflectBusy) return;
    setReflectBusy(true);
    setError('');
    try {
      const res = isCurriculumSkillMode
        ? await practiceService.completeSkillMastery(node.skillId, {
            studentId,
            masteryPlt: Math.max(0.85, Number(stage?.bktMasteryPlt || 0.85)),
            confidenceRating,
            learnedSummary: learnedSummary.trim() || `Đã hoàn thành chuyên đề ${detail?.skillName || node.skillName}`,
            mistakeNotes: mistakeNotes.trim()
          })
        : await practiceService.reflectCompleteStage(stage.stageProgressId, {
            studentId,
            confidenceRating,
            learnedSummary: learnedSummary.trim() || `Đã hoàn thành chuyên đề ${detail?.skillName || node.skillName}`,
            mistakeNotes: mistakeNotes.trim()
          });
      setReflectResult(res);
      setStage((prev) => prev ? {
        ...prev,
        status: 'COMPLETED',
        currentStep: 'REFLECT',
        confidenceRating,
        learnedSummary: learnedSummary.trim() || `Đã hoàn thành chuyên đề ${detail?.skillName || node.skillName}`,
        mistakeNotes: mistakeNotes.trim()
      } : prev);
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 } });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('veval:flow6-updated', { detail: { type: 'stage_reflected', nodeId: node.nodeId } }));
      }
      onNodeCompleted?.(res);
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không thể hoàn tất phản tư chặng học.');
    } finally {
      setReflectBusy(false);
    }
  };

  useEffect(() => {
    if (!loading && stage?.status === 'REMEDIAL_REQUIRED' && !remedialBusy) {
      remedialPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [loading, stage?.status, remedialBusy]);

  const activeStepKey = stage?.status === 'COMPLETED'
    ? 'REFLECT'
    : (stage?.currentStep || 'PREVIEW');
  const activeStepIndex = Math.max(0, PLAR_STEPS.findIndex((s) => s.key === activeStepKey));
  const remedialRequired = stage?.status === 'REMEDIAL_REQUIRED';
  const remedialPassed = passedRemedial(remedialResult);
  const visibleTab = remedialRequired
    ? (selectedTab === 'PREVIEW' ? 'PREVIEW' : 'LEARN')
    : selectedTab || activeStepKey;
  const masteryPct = Math.round(Number(stage?.bktMasteryPlt ?? node?.masteryPlt ?? 0) * 100);

  // Tự động đồng bộ tab khi học sinh mở khóa pha mới (trừ khi vừa nộp Khởi động và đang xem lại đáp án ở pha P)
  useEffect(() => {
    if (!holdPreviewReview) {
      setSelectedTab(null);
    }
  }, [stage?.currentStep, stage?.status, holdPreviewReview]);

  const primaryVideoUrl = stage?.resolvedVideoUrl || detail?.videoUrl || materials.find((m) => m.videoUrl)?.videoUrl || '';
  const hasAnyVideo = Boolean(primaryVideoUrl);

  const rawSkillTitle = cleanPatternTitle(detail?.skillName || node.skillName || '');
  const activeLessonName = detail?.lessonName || node.lessonName || '';
  const activeChapterName = detail?.chapterName || node.chapterName || '';
  const activeSubjectName = detail?.subjectName || node.subjectName || '';
  const activeDomainName = detail?.domainName || node.domainName || '';
  const displaySkillTitle = (() => {
    let s = rawSkillTitle;
    if (activeLessonName) {
      const core = String(activeLessonName).replace(/^(Bài|Chủ đề|Tiết)\s*\d+\s*[:.\-•]\s*/i, '').trim();
      if (core.length >= 8) {
        const esc = core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        s = s
          .replace(new RegExp(`\\s*\\(${esc}[^)]*\\)\\s*$`, 'i'), '')
          .replace(new RegExp(`\\s*[:\\-–—]\\s*${esc}.*$`, 'i'), '')
          .trim();
      }
    }
    return s || rawSkillTitle;
  })();
  const showDomainSuffix = Boolean(
    activeDomainName &&
    activeSubjectName &&
    activeDomainName.trim().toLowerCase() !== activeSubjectName.trim().toLowerCase()
  );
  const previewAnsweredCount = (stage?.previewQuestions || []).filter((q) => Boolean(previewAnswers[q.questionId])).length;

  const stepTabPalettes = {
    PREVIEW: {
      active: 'bg-white border-[#86B8E5] border-t-[#2F6FA8] text-[#1D4E7B]',
      idle: 'bg-[#EEF6FD]/85 border-[#CBE0F4] text-[#2B5A84] hover:bg-[#EEF6FD]',
      badge: 'bg-[#2F6FA8] text-white',
      dot: 'bg-[#2F6FA8]'
    },
    LEARN: {
      active: 'bg-white border-[#8BC4A6] border-t-[#357A5A] text-[#1D523A]',
      idle: 'bg-[#ECF6F0]/85 border-[#C4E4D1] text-[#286348] hover:bg-[#ECF6F0]',
      badge: 'bg-[#357A5A] text-white',
      dot: 'bg-[#357A5A]'
    },
    APPLY: {
      active: 'bg-white border-[#E4A495] border-t-[#D47264] text-[#923C31]',
      idle: 'bg-[#FFF2EB]/85 border-[#F2CFC3] text-[#9A493D] hover:bg-[#FFF2EB]',
      badge: 'bg-[#D47264] text-white',
      dot: 'bg-[#D47264]'
    },
    REFLECT: {
      active: 'bg-white border-[#DFC16A] border-t-[#C59528] text-[#7A5316]',
      idle: 'bg-[#FFF6CC]/85 border-[#ECDC9A] text-[#845C19] hover:bg-[#FFF6CC]',
      badge: 'bg-[#C59528] text-white',
      dot: 'bg-[#C59528]'
    }
  };

  return (
    <section className="relative max-w-[1380px] mx-auto pt-2">
      {/* Resting 2B Pencil & Washi Tape on top edge of open notebook */}
      <WashiTape
        tone="mint"
        className="w-20 h-5 pointer-events-none select-none hidden sm:block absolute -top-0.5 left-14 -rotate-2 z-20 opacity-90"
      />
      <Pencil2BDoodle className="w-28 sm:w-32 h-8 pointer-events-none select-none hidden sm:block absolute -top-2 right-10 -rotate-2 z-20" />

      <div className="relative rounded-[24px] bg-white border-[1.5px] border-[#C9C0AE] shadow-[4px_4px_0_rgba(148,136,114,0.22)] overflow-hidden sm:pl-10">
        {/* Left Ring-Binder Margin & Red Margin Line */}
        <NotebookBinderHoles
          count={4}
          className="absolute left-3 top-14 bottom-14 z-10"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute left-10 top-0 bottom-0 w-px bg-[#E8B3A7]/80 pointer-events-none z-10"
        />

        {/* Ruled Notebook Cover Header */}
        <div
          className="relative px-4 sm:px-6 pt-4 pb-5 border-b border-dashed border-[#D6CCBA] bg-[#FFFEFA] space-y-3.5"
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, transparent 0px, transparent 27px, rgba(203, 215, 228, 0.32) 27px, rgba(203, 215, 228, 0.32) 28px)'
          }}
        >
          {/* Row 1: Utility Navigation & Study Desk Tools */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-xs">
              {onBackToMap && (
                <button
                  type="button"
                  onClick={onBackToMap}
                  className="student-btn-paper inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold cursor-pointer mr-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#357A5A]" />
                  <span>Sơ đồ</span>
                </button>
              )}
              <span className="px-2.5 py-0.5 rounded-lg bg-[#ECF6F0] border border-[#9ECDB2] text-[#225C41] font-bold text-xs tabular-nums">
                {node.stepOrder > 0 ? `Chặng #${node.stepOrder}` : 'Khung chuẩn'}
              </span>
              {activeSubjectName && (
                <span className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-[#225684] font-bold text-xs">
                  {activeSubjectName}{Number(node.gradeLevel) > 0 ? ` · Lớp ${node.gradeLevel}` : ''}
                </span>
              )}
              {showDomainSuffix && (
                <span className="hidden md:inline text-xs font-medium text-[#6B6356]">· {activeDomainName}</span>
              )}
              {ASSESSMENT_BADGES[node.assessmentStatus] && (
                <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${ASSESSMENT_BADGES[node.assessmentStatus].cls}`}>
                  {ASSESSMENT_BADGES[node.assessmentStatus].label}
                </span>
              )}
              {(node.isPrescriptionBoost || ['PRESCRIPTION', 'REMEDIAL'].includes(String(node.sourceType || '').toUpperCase())) && (
                <span className="px-2.5 py-0.5 rounded-lg border border-[#DEC16B] bg-[#FFF6CC] text-[#7D5616] text-[11px] font-bold">
                  {String(node.sourceType || '').toUpperCase() === 'REMEDIAL' ? 'Chặng bổ sung nền tảng' : 'Chặng bổ sung ưu tiên'}
                  {Number(node.reopenedCount || 0) > 0 ? ` · Lượt #${Number(node.reopenedCount) + 1}` : ''}
                </span>
              )}
            </div>

            {/* Right: Scratchpad + AI Tutor */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <MathScratchpadButton
                text={`${detail?.skillName || node.skillName || ''} ${detail?.lessonName || ''} ${currentQuestion?.content || ''}`}
                subjectHint={activeSubjectName}
                className="py-1 text-xs"
              />
              {onOpenAiTutorWithContext && (
                <button
                  type="button"
                  onClick={() => onOpenAiTutorWithContext({
                    questionId: currentQuestion?.questionId || stage?.previewQuestions?.[0]?.questionId || null,
                    skill: detail?.skillName || node.skillName,
                    subject: activeSubjectName || activeDomainName,
                    question: currentQuestion?.content || stage?.previewQuestions?.[0]?.content || `Giải thích phương pháp giải dạng bài: ${detail?.skillName || node.skillName}`,
                    options: (currentQuestion?.options || stage?.previewQuestions?.[0]?.options || []).map((o) => `${o.optionId}. ${o.content}`),
                    selectedWrong: answerFeedback && !answerFeedback.isCorrect ? selectedOption : undefined,
                    correctOption: answerFeedback?.correctOption || undefined
                  })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF6FD] hover:bg-[#DCECFB] border-[1.5px] border-[#9EC5E8] px-3 py-1.5 text-xs font-bold text-[#225684] shadow-[2px_2px_0_rgba(47,111,168,0.16)] transition-all cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 text-[#2F6FA8]" />
                  <span>Hỏi Gia sư AI</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Hand-Lettered Display Heading + Tactile Ruler Mastery Bar */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-handwriting-bold text-xl sm:text-[26px] font-bold text-[#2F2B25] leading-snug">
                <MathText text={displaySkillTitle} />
              </h2>
              <PencilSquiggle color="#5EAD83" className="w-40 h-2.5" />
              {(activeChapterName || activeLessonName) && (
                <p className="text-xs font-medium text-[#6B6356] truncate pt-0.5">
                  {activeChapterName}
                  {activeLessonName ? ` › ${activeLessonName}` : ''}
                </p>
              )}
            </div>

            {/* Miniature School Ruler Mastery Strip */}
            {stage && (
              <div
                className="w-full lg:w-[310px] shrink-0 rounded-2xl bg-[#FFFDF5] border-[1.5px] border-[#D7CEBC] px-3.5 py-2.5 shadow-[2.5px_2.5px_0_rgba(148,136,114,0.16)] space-y-2"
                title={`Độ thành thạo ${masteryPct}% / Mục tiêu 85% · Câu vận dụng đúng liên tiếp: ${Math.min(2, stage.consecutiveAdvancedCorrect || 0)}/2`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#5E564B]">Thước thành thạo</span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className={`text-sm font-extrabold ${masteryPct >= 85 ? 'text-[#286348]' : 'text-[#2F6FA8]'}`}>
                      {masteryPct}%
                    </span>
                    <span className="text-[11px] font-medium text-[#7A7164]">/ 85%</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#F6F1E4] border border-[#DDD4C2] text-[11px] font-bold text-[#5A5247]">
                      {Math.min(2, stage.consecutiveAdvancedCorrect || 0)}/2 VD
                    </span>
                  </div>
                </div>

                {/* Ruler bar with subtle ticks + red pin at 85% */}
                <div className="relative h-4 rounded-md bg-[#FAF5E4] border border-[#CBBFA8] overflow-visible">
                  <div
                    className={`h-full rounded-l-[5px] transition-all duration-500 ${
                      masteryPct >= 85
                        ? 'student-pencil-hatch rounded-r-[5px]'
                        : masteryPct >= 45
                          ? 'student-pencil-hatch-blue'
                          : 'bg-[#E9B949]'
                    }`}
                    style={{ width: `${Math.max(4, Math.min(100, masteryPct))}%` }}
                  />
                  {/* Subtle ruler graduation ticks */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-35"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, transparent 0px, transparent 11px, #8A8174 11px, #8A8174 12px)'
                    }}
                  />
                  {/* Red Pin Marker at 85% */}
                  <div
                    className="absolute -top-1.5 bottom-0 left-[85%] flex flex-col items-center -translate-x-1/2 pointer-events-none"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D1342A] border border-white shadow-xs" />
                    <span className="w-[1.5px] flex-1 bg-[#D1342A]" />
                  </div>
                </div>

                {(stage.consecutiveIncorrect || 0) > 0 && (
                  <div className="text-[11px] font-semibold text-[#B94035] tabular-nums">
                    Cảnh báo sai liên tiếp: {stage.consecutiveIncorrect}/3 câu
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 4 Physical Pastel Folder Index Tabs */}
        <div className="bg-[#F6F1E7] border-b-[1.5px] border-[#D8CEBC] px-4 sm:px-6 pt-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {PLAR_STEPS.map((step, idx) => {
              const isDone = stage?.status === 'COMPLETED' || idx < activeStepIndex;
              const isUnlocked = (!remedialRequired || idx <= 1) && (stage?.status === 'COMPLETED' || idx <= activeStepIndex);
              const isViewing = visibleTab === step.key;
              const tone = stepTabPalettes[step.key] || stepTabPalettes.LEARN;

              return (
                <button
                  key={step.key}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => isUnlocked && setSelectedTab(step.key)}
                  title={isUnlocked ? `Mở bước ${step.label}` : `Hoàn thành bước trước để mở khóa ${step.label}`}
                  className={`relative rounded-t-2xl border-x-[1.5px] px-3.5 py-2.5 text-left transition-all flex items-center gap-2.5 ${
                    isViewing
                      ? `border-t-[3.5px] -mb-[1.5px] pb-3 z-10 shadow-[0_-2px_8px_rgba(148,136,114,0.09)] cursor-pointer ${tone.active}`
                      : isUnlocked
                        ? `border-t-[1.5px] mb-0.5 rounded-b-lg cursor-pointer ${tone.idle}`
                        : 'border-t-[1.5px] mb-0.5 rounded-b-lg bg-[#EFEAE0]/70 border-[#DDD5C5] text-[#9A9081] opacity-70 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 tabular-nums ${
                      isDone
                        ? 'bg-[#357A5A] text-white'
                        : isViewing
                          ? tone.badge
                          : isUnlocked
                            ? 'bg-white/90 text-[#4A433A] border border-current/25'
                            : 'bg-[#E6E0D3] text-[#9A9081]'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : !isUnlocked ? <Lock className="w-3 h-3" /> : idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold truncate leading-tight">
                      {step.label}
                    </div>
                    <div className={`text-[11px] truncate hidden sm:block ${isViewing ? 'text-[#6B6356]' : 'opacity-80'}`}>
                      {step.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 bg-white">
        {loading && (
          <div className="py-12 text-center space-y-2 text-[#6B6356]">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#357A5A]" />
            <p className="text-sm font-semibold">Đang mở trang vở &amp; tải học liệu chuyên đề...</p>
          </div>
        )}

        {!loading && error && !isInvalidPreviewStepBanner(error) && (
          <div role="alert" className="rounded-2xl border-[1.5px] border-[#E8B1A5] bg-[#FFF1EB] p-4 text-sm text-[#923C31] flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* PRUNED NODE ON DAG */}
        {!loading && node.status === 'SKIPPED_PRUNED' && (
          <div className="rounded-2xl border-2 border-dashed border-[#D8CEBC] bg-[#FAF6EC] p-8 text-center space-y-3">
            <Lock className="w-9 h-9 text-[#8A8174] mx-auto" />
            <h3 className="text-base font-extrabold text-[#3A352F]">
              Chặng học đã được rút gọn
            </h3>
            <p className="text-sm text-[#6B6356] max-w-md mx-auto">
              Chặng #{node.stepOrder} nằm ngoài danh sách đang kích hoạt trên lộ trình hiện tại.
            </p>
          </div>
        )}

        {/* TUITION GATE LOCK (REAL BACKEND + FRONTEND CHECK) */}
        {!loading && tuitionBlocked && node.status !== 'SKIPPED_PRUNED' && (
          <div className="rounded-3xl border-[1.5px] border-[#DEC16B] bg-[#FFFDF4] p-6 sm:p-8 text-center space-y-4 shadow-[3px_3px_0_rgba(197,149,40,0.18)]">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF6CC] border border-[#DEC16B] text-[#8E6216] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFF6CC] border border-[#E4CB7E] text-[#7A5316] text-[11px] font-bold uppercase tracking-wider">
                Cần kích hoạt khóa học
              </span>
              <h3 className="font-handwriting-bold text-xl font-bold text-[#2F2B25]">
                Thanh toán học phí để bắt đầu học
              </h3>
              <p className="text-sm text-[#5E564B]">
                Lộ trình của bạn đã sẵn sàng dựa trên kết quả đầu vào. Sau khi thanh toán được xác nhận, bạn có thể <strong>xem trước bài, học, luyện tập và ôn lại</strong> cùng Gia sư AI.
              </p>
            </div>
            {materials.length > 0 && (
              <div className="text-left rounded-2xl border border-[#DDD4C2] bg-white p-4 max-w-2xl mx-auto space-y-2">
                <div className="text-xs font-bold text-[#6B6356] uppercase">Xem trước mục lục học liệu SGK của chặng này</div>
                <div className="text-sm font-bold text-[#2F2B25]">{materials[0].title || detail?.skillName}</div>
                <p className="text-xs text-[#5E564B] line-clamp-3">{materials[0].content}</p>
              </div>
            )}
            {onNavigateTuition && (
              <button
                type="button"
                onClick={onNavigateTuition}
                className="student-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-bold cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>Đến Trang Đóng Học Phí PayOS VietQR</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {!loading && !tuitionBlocked && stage && (stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED') && (
          <div className="rounded-2xl border-[1.5px] border-[#A7D4BC] bg-[#ECF6F0] px-4 py-3 text-xs sm:text-sm text-[#1E523A] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#357A5A] shrink-0 mt-0.5" />
            <span>
              <strong>Chặng học đã hoàn thành:</strong> Bạn có thể xem lại tự do tất cả các bước (Khởi động, Lý thuyết, Luyện tập, Tổng kết) bất cứ lúc nào.
            </span>
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE P: PREVIEW (3 QUICK CHECK QUESTIONS)                       */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'PREVIEW' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-dashed border-[#DDD4C2]">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-xs font-bold text-[#225684]">
                  Bước 1 · Khởi động
                </span>
                <span className="text-xs text-[#6B6356]">
                  Làm nóng tư duy bằng vài câu kiểm tra nhanh (không ảnh hưởng điểm tiến độ)
                </span>
              </div>
              <span className="text-xs font-bold text-[#225684] tabular-nums bg-[#EEF6FD] border border-[#BFD9F2] px-2.5 py-0.5 rounded-full">
                Đã chọn {previewAnsweredCount}/{(stage.previewQuestions || []).length} câu
              </span>
            </div>

            {flagNotice && (
              <div className="rounded-2xl border border-[#A7D4BC] bg-[#ECF6F0] px-4 py-2.5 text-xs font-bold text-[#1E523A] flex items-center justify-between gap-2">
                <span>{flagNotice}</span>
                <button
                  type="button"
                  onClick={() => setFlagNotice('')}
                  className="text-[#286348] hover:underline cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {(stage.previewQuestions || []).length === 0 ? (
              <div className="rounded-2xl border-[1.5px] border-[#DEC16B] bg-[#FFFDF4] p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#6B4E17]">Chặng này chưa có câu khởi động riêng — bạn có thể chuyển thẳng sang phần Lý thuyết.</p>
                <button
                  type="button"
                  onClick={handleSubmitPreview}
                  disabled={previewBusy}
                  className="student-btn-primary px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Sang Lý thuyết →
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {(stage.previewQuestions || []).map((q) => {
                  const fb = Array.isArray(previewResult?.feedbacks)
                    ? previewResult.feedbacks.find((item) => String(item.questionId) === String(q.questionId))
                    : null;
                  const showReview = Boolean(fb);
                  const chosenPreview = fb?.selectedOption || previewAnswers[q.questionId];
                  return (
                  <fieldset
                    key={q.questionId}
                    {...makeQuestionDragProps({
                      questionId: q.questionId,
                      skill: detail?.skillName || node.skillName,
                      skillId: node.skillId || null,
                      question: q.content || '',
                      options: (q.options || []).map((o) => `${o.optionId}. ${o.content}`),
                      selectedWrong: fb && !fb.isCorrect ? chosenPreview : undefined,
                      correctOption: fb?.correctOption || undefined,
                    })}
                    className={`rounded-2xl border-[1.5px] p-4 sm:p-5 space-y-3.5 cursor-grab active:cursor-grabbing transition-colors ${
                      showReview
                        ? fb.isCorrect
                          ? 'border-[#8EC2A5] bg-[#F6FCF8]'
                          : 'border-[#E6A79A] bg-[#FFF9F7]'
                        : 'border-[#DDD4C2] bg-[#FFFDF9] shadow-[2px_2px_0_rgba(148,136,114,0.14)]'
                    }`}
                  >
                    <PassageContextBox
                      title={q.passageTitle}
                      content={q.passageContent}
                      imageUrl={q.passageImageUrl}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <legend className="text-[14.5px] font-semibold text-[#2E2924] leading-relaxed font-sans">
                        <span className="inline-block mr-2 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] px-2 py-0.5 text-xs font-bold text-[#225684]">
                          Câu {q.questionOrder}
                        </span>
                        <ExamRichContent text={q.content} />
                      </legend>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                        {showReview && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                              fb.isCorrect
                                ? 'bg-[#ECF6F0] border-[#9ECDB2] text-[#225C41]'
                                : 'bg-[#FFF1EB] border-[#E8B1A5] text-[#A43F34]'
                            }`}
                          >
                            {fb.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            <span>{fb.isCorrect ? 'Đúng' : 'Sai'}</span>
                          </span>
                        )}
                        <span className="rounded-lg bg-[#F6F2E8] border border-[#E2D9C8] px-2 py-0.5 text-[11px] font-semibold text-[#665E52]">
                          {BLOOM_LABELS[q.difficultyLevel] || 'Thông hiểu'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFlagTarget({ mode: 'preview', question: q })}
                          title="Báo lỗi câu hỏi & đổi câu mới"
                          className="rounded-lg p-1.5 text-[#8A8174] hover:text-[#B94035] hover:bg-[#FFF1EB] transition-colors cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(q.options || []).map((opt) => {
                        const checked = previewAnswers[q.questionId] === opt.optionId;
                        const { isRightOpt, isWrongSelected, isActivePick } = resolveOptionReviewState({
                          optionId: opt.optionId,
                          selectedOption: chosenPreview,
                          correctOption: fb?.correctOption,
                          showResult: showReview,
                          isQuestionCorrect: fb?.isCorrect,
                        });
                        const circleState = showReview
                          ? isRightOpt
                            ? String(chosenPreview || '').toUpperCase() === String(opt.optionId || '').toUpperCase()
                              ? 'correct'
                              : 'missed'
                            : isWrongSelected
                              ? 'wrong'
                              : 'idle'
                          : isActivePick
                            ? 'selected'
                            : 'idle';

                        return (
                          <label
                            key={opt.optionId}
                            className={`group flex items-start gap-3 rounded-xl border-[1.5px] px-3.5 py-3 text-[13.5px] transition-all font-sans ${
                              showReview ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              isRightOpt
                                ? 'border-[#69B18B] bg-[#ECF6F0] font-semibold text-[#1C4532]'
                                : isWrongSelected
                                  ? 'border-[#E49C8B] bg-[#FFF2EE] font-semibold text-[#8E372D]'
                                  : isActivePick
                                    ? 'border-[#E4A495] bg-[#FFF9F7] font-semibold text-[#2F2420] shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                                    : 'border-[#DDD4C2] bg-white hover:bg-[#FFFDF8] hover:border-[#CBBFA8] text-[#35302A]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`preview-${q.questionId}`}
                              value={opt.optionId}
                              checked={checked}
                              disabled={Boolean(previewResult)}
                              onChange={() => setPreviewAnswers((prev) => ({ ...prev, [q.questionId]: opt.optionId }))}
                              className="sr-only"
                            />
                            <AnswerLetterCircle
                              letter={opt.optionId}
                              state={circleState}
                              size="sm"
                              className="mt-0.5"
                            />
                            <span className="flex-1 min-w-0 leading-relaxed pt-0.5">
                              <MathText text={opt.content} />
                              {isRightOpt && (
                                <span className="ml-1.5 text-[11px] font-bold text-[#286348]">✓ Đúng</span>
                              )}
                              {isWrongSelected && (
                                <span className="ml-1.5 text-[11px] font-bold text-[#B94035]">✗ Đã chọn</span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {showReview && fb?.explanation && (
                      <div className="rounded-xl border border-[#C2DBF0] bg-[#F7FBFF] p-3.5 text-xs sm:text-[13px] text-[#35302A] space-y-1 font-sans">
                        <div className="font-bold text-[#225684]">Lời giải chi tiết:</div>
                        <div className="leading-relaxed">
                          <MathText text={fb.explanation} />
                        </div>
                      </div>
                    )}
                  </fieldset>
                  );
                })}

                <div className="flex justify-end">
                  {stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setHoldPreviewReview(false);
                        setSelectedTab('LEARN');
                      }}
                      className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
                    >
                      <span>Chuyển nhanh sang Lý thuyết</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : !previewResult ? (
                    <button
                      type="button"
                      onClick={handleSubmitPreview}
                      disabled={previewBusy || (stage.previewQuestions || []).some((q) => !previewAnswers[q.questionId])}
                      className="student-btn-primary inline-flex items-center gap-2 disabled:opacity-50 px-6 py-2.5 text-sm font-bold cursor-pointer"
                    >
                      <span>{previewBusy ? 'Đang chấm bài khởi động...' : 'Nộp bài khởi động'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>

                {/* Kết quả bài khởi động */}
                {previewResult && (
                  <div className="rounded-2xl border-[1.5px] border-[#8EC2A5] bg-[#ECF6F0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-[#1D523A]">
                      <CheckCircle2 className="w-5 h-5 text-[#357A5A] shrink-0" />
                      <span className="text-sm font-bold">
                        Hoàn thành khởi động: Đúng {previewResult.totalCorrect}/{previewResult.totalQuestions} câu
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHoldPreviewReview(false);
                        setSelectedTab('LEARN');
                      }}
                      className="student-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      <span>Tiếp tục sang Lý thuyết</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* REMEDIAL INTERVENTION PANEL & MAPPED SUPPLEMENTARY STAGE (TOP)  */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && stage.status === 'REMEDIAL_REQUIRED' && visibleTab !== 'PREVIEW' && (
          <div ref={remedialPanelRef} className="space-y-4 scroll-mt-24 pb-4 border-b-2 border-dashed border-[#E4D6B8]">
            <div className="rounded-2xl border-[1.5px] border-[#DEC16B] bg-[#FFF8DD] p-5 space-y-3 shadow-[2.5px_2.5px_0_rgba(197,149,40,0.18)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#7A5316] font-extrabold text-sm sm:text-base">
                  <ShieldAlert className="w-5 h-5 text-[#B97D19] shrink-0" />
                  <span>Củng cố nền tảng sau khi sai 3 câu liên tiếp</span>
                </div>
                <span className="rounded-full bg-white border border-[#E4CB7E] px-2.5 py-0.5 text-[11px] font-bold text-[#7A5316]">
                  Hỗ trợ phụ đạo tự động
                </span>
              </div>

              {lastRemedialTriggerAnswer?.correctOption && (
                <div className="rounded-xl border border-[#E8B1A5] bg-[#FFF4F0] p-3 text-xs sm:text-[13px] text-[#7A2E25] space-y-1">
                  <div className="font-bold">
                    Đáp án đúng của câu vừa làm là <span className="underline">{lastRemedialTriggerAnswer.correctOption}</span> (bạn chọn {lastRemedialTriggerAnswer.selectedOption}).
                  </div>
                  {lastRemedialTriggerAnswer.explanation && (
                    <div className="text-[#4E3833] leading-relaxed">
                      <MathText text={lastRemedialTriggerAnswer.explanation} />
                    </div>
                  )}
                </div>
              )}

              {mappedRemedialStage && (
                <div className="rounded-xl border-[1.5px] border-[#8EC2A5] bg-[#ECF6F0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#225C41]">
                      Đã tự động map Chặng bổ sung nền tảng vào Lộ trình &amp; Sơ đồ DAG
                    </div>
                    <div className="text-sm font-bold text-[#1C4332] leading-snug">
                      <MathText text={cleanPatternTitle(mappedRemedialStage.skillName || 'Chuyên đề nền tảng bổ trợ')} />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(mappedRemedialStage.nodeId && onSelectNextNode) || (mappedRemedialStage.skillId && onOpenSupplementarySkill) ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (mappedRemedialStage.nodeId && onSelectNextNode) {
                            onSelectNextNode(mappedRemedialStage.nodeId);
                          } else if (onOpenSupplementarySkill) {
                            onOpenSupplementarySkill({
                              skillId: mappedRemedialStage.skillId,
                              roadmapNodeId: mappedRemedialStage.nodeId || null,
                              name: mappedRemedialStage.skillName,
                              subjectName: mappedRemedialStage.subjectName || activeSubjectName,
                              chapterName: mappedRemedialStage.chapterName || activeChapterName,
                              lessonName: mappedRemedialStage.lessonName || activeLessonName,
                              status: 'IN_PROGRESS',
                              sourceType: 'REMEDIAL',
                              isPrescriptionBoost: true
                            });
                          }
                        }}
                        className="student-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        <span>Học Chặng bổ sung này ngay</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                    {onBackToMap && (
                      <button
                        type="button"
                        onClick={onBackToMap}
                        className="student-btn-paper inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer"
                      >
                        <span>Xem trên Sơ đồ</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <p className="text-xs sm:text-[13px] text-[#6B4E17] leading-relaxed">
                {remedialPkg?.instruction || 'Hãy xem lại tóm tắt công thức nền tảng và hoàn thành 3 câu hỏi cơ bản dưới đây để mở khóa lại phần Luyện tập.'}
              </p>
              {remedialPkg?.summaryFormula && (
                <div className="mt-1 rounded-xl bg-white border border-[#E6D292] p-3.5 text-xs sm:text-[13px] text-[#35302A] whitespace-pre-wrap leading-relaxed font-sans">
                  <MathText text={remedialPkg.summaryFormula} />
                </div>
              )}
            </div>

            {flagNotice && (
              <div className="rounded-xl border border-[#A7D4BC] bg-[#ECF6F0] px-4 py-2.5 text-xs font-bold text-[#1E523A]">
                {flagNotice}
              </div>
            )}

            {!remedialBusy && (!remedialPkg?.questions?.length || remedialError) && (
              <div role="alert" className="rounded-2xl border border-[#DEC16B] bg-[#FFFDF4] p-4 space-y-3">
                <p className="text-sm text-[#6B4E17]">{remedialError || 'Chưa tải được câu hỏi bổ trợ. Bấm tải lại để tiếp tục.'}</p>
                <button type="button" onClick={() => loadRemedialPackage(stage.stageProgressId)} className="student-btn-yellow px-4 py-2 text-xs font-bold cursor-pointer">
                  Tải lại câu hỏi bổ trợ
                </button>
              </div>
            )}
            <div ref={remedialQuestionsRef} className="scroll-mt-24" />

            {remedialBusy && !remedialPkg && (
              <div className="py-6 text-center text-sm text-[#6B6356]">Đang tải bài tập bổ trợ nền tảng...</div>
            )}

            {remedialPkg?.questions?.map((q, qIdx) => {
              const remFb = Array.isArray(remedialResult?.results)
                ? remedialResult.results.find((r) => String(r.questionId) === String(q.questionId)) || remedialResult.results[qIdx]
                : null;
              const showRemReview = Boolean(remFb);
              const chosenRem = remFb?.selectedOption || remedialAnswers[q.questionId];
              return (
              <fieldset
                key={q.questionId}
                className={`rounded-2xl border-[1.5px] p-4 sm:p-5 space-y-3.5 ${
                  showRemReview
                    ? remFb.isCorrect
                      ? 'border-[#8EC2A5] bg-[#F6FCF8]'
                      : 'border-[#E6A79A] bg-[#FFF9F7]'
                    : 'border-[#E4CF92] bg-[#FFFDF9] shadow-[2px_2px_0_rgba(148,136,114,0.14)]'
                }`}
              >
                <PassageContextBox
                  title={q.passageTitle}
                  content={q.passageContent}
                  imageUrl={q.passageImageUrl}
                />
                <div className="flex items-start justify-between gap-2">
                  <legend className="text-[14.5px] font-semibold text-[#2E2924] leading-relaxed font-sans">
                    <span className="inline-block mr-2 rounded-lg bg-[#FFF6CC] border border-[#E4CB7E] px-2 py-0.5 text-xs font-bold text-[#7A5316]">
                      Câu bổ trợ {q.questionOrder || qIdx + 1}
                    </span>
                    <ExamRichContent text={q.content} />
                  </legend>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {showRemReview && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                          remFb.isCorrect
                            ? 'border-[#9ECDB2] bg-[#ECF6F0] text-[#225C41]'
                            : 'border-[#E8B1A5] bg-[#FFF1EB] text-[#A43F34]'
                        }`}
                      >
                        {remFb.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{remFb.isCorrect ? 'Trả lời đúng' : 'Trả lời sai'}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setFlagTarget({ mode: 'remedial', question: q })}
                      title="Báo lỗi câu hỏi & đổi câu bổ trợ mới"
                      className="rounded-lg p-1.5 text-[#8A8174] hover:text-[#B94035] hover:bg-[#FFF1EB] transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(q.options || []).map((opt) => {
                    const optKey = opt.optionId || opt.key;
                    const optText = opt.content || opt.text;
                    const { isRightOpt, isWrongSelected, isActivePick } = resolveOptionReviewState({
                      optionId: optKey,
                      selectedOption: chosenRem,
                      correctOption: remFb?.correctOption,
                      showResult: showRemReview,
                      isQuestionCorrect: remFb?.isCorrect,
                    });
                    const circleState = showRemReview
                      ? isRightOpt
                        ? String(chosenRem || '').toUpperCase() === String(optKey || '').toUpperCase()
                          ? 'correct'
                          : 'missed'
                        : isWrongSelected
                          ? 'wrong'
                          : 'idle'
                      : isActivePick
                        ? 'selected'
                        : 'idle';

                    return (
                      <label
                        key={optKey}
                        className={`group flex items-start gap-3 rounded-xl border-[1.5px] p-3 text-[13.5px] transition-all font-sans ${
                          showRemReview ? 'cursor-default' : 'cursor-pointer'
                        } ${
                          isRightOpt
                            ? 'border-[#69B18B] bg-[#ECF6F0] font-semibold text-[#1C4532]'
                            : isWrongSelected
                              ? 'border-[#E49C8B] bg-[#FFF2EE] font-semibold text-[#8E372D]'
                              : isActivePick
                                ? 'border-[#E4A495] bg-[#FFF9F7] font-semibold text-[#2F2420] shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                                : 'border-[#DDD4C2] bg-white hover:border-[#CBBFA8] hover:bg-[#FFFDF8] text-[#35302A]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`rem-${q.questionId}`}
                          value={optKey}
                          checked={remedialAnswers[q.questionId] === optKey}
                          disabled={Boolean(remedialResult)}
                          onChange={() => setRemedialAnswers((prev) => ({ ...prev, [q.questionId]: optKey }))}
                          className="sr-only"
                        />
                        <AnswerLetterCircle
                          letter={optKey}
                          state={circleState}
                          size="sm"
                          className="mt-0.5"
                        />
                        <span className="flex-1 min-w-0 leading-relaxed pt-0.5">
                          <MathText text={optText} />
                          {isRightOpt && (
                            <span className="ml-1.5 text-xs font-bold text-[#286348]">✓ Đúng</span>
                          )}
                          {isWrongSelected && (
                            <span className="ml-1.5 text-xs font-bold text-[#B94035]">✗ Đã chọn</span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {showRemReview && remFb?.explanation && (
                  <div className="rounded-xl border border-[#C2DBF0] bg-[#F7FBFF] p-3.5 text-xs sm:text-[13px] text-[#35302A] space-y-1 font-sans">
                    <div className="font-bold text-[#225684]">Lời giải chi tiết:</div>
                    <div className="leading-relaxed">
                      <MathText text={remFb.explanation} />
                    </div>
                  </div>
                )}
              </fieldset>
              );
            })}

            {remedialResult && (
              <div className={`rounded-2xl border-[1.5px] p-4 text-sm flex flex-wrap items-center justify-between gap-3 ${
                remedialPassed
                  ? 'border-[#8EC2A5] bg-[#ECF6F0] text-[#1D523A]'
                  : 'border-[#E6A79A] bg-[#FFF1EB] text-[#8E372D]'
              }`}>
                <p className="font-bold">{remedialResult.message}</p>
                {(remedialPassed) ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!remedialPassed || applyBusy) return;
                      await loadNextAdaptiveQuestion(stage.stageProgressId);
                      setSelectedTab('APPLY');
                    }}
                    disabled={applyBusy}
                    className="student-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                  >
                    <span>Quay lại Luyện tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => loadRemedialPackage(stage.stageProgressId)}
                    className="student-btn-yellow inline-flex items-center gap-2 px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tải đợt bài bổ trợ mới</span>
                  </button>
                )}
              </div>
            )}

            {!remedialResult && remedialPkg?.questions?.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSubmitRemedial}
                  disabled={remedialBusy || remedialPkg.questions.some((q) => !remedialAnswers[q.questionId])}
                  className="student-btn-yellow inline-flex items-center gap-2 disabled:opacity-50 px-6 py-2.5 text-sm font-bold cursor-pointer"
                >
                  <span>{remedialBusy ? 'Đang chấm bài bổ trợ...' : 'Nộp bài bổ trợ'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE L: LEARN (OPTIONAL THEORY AND VIDEO)        */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'LEARN' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-dashed border-[#DDD4C2]">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#ECF6F0] border border-[#9ECDB2] text-xs font-bold text-[#225C41]">
                  Bước 2 · Vở ghi trọng tâm
                </span>
                <span className="text-xs text-[#6B6356]">
                  {hasAnyVideo
                    ? 'Xem video bài giảng hoặc chuyển sang Luyện tập bất cứ lúc nào'
                    : 'Đọc nhanh công thức, ví dụ mẫu và các bẫy hay gặp trong đề V-ACT'}
                </span>
              </div>
            </div>

            {/* Video Player if real videoUrl exists */}
            {hasAnyVideo && (
              <div className="rounded-2xl border-[1.5px] border-[#C9C0AE] bg-slate-950 overflow-hidden shadow-[3px_3px_0_rgba(148,136,114,0.2)]">
                {getVideoEmbedUrl(primaryVideoUrl) ? (
                  <div className="aspect-video">
                    <iframe
                      className="h-full w-full"
                      src={getVideoEmbedUrl(primaryVideoUrl)}
                      title={detail?.skillName || node.skillName}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <video
                    className="w-full max-h-[420px]"
                    controls
                    preload="metadata"
                    src={primaryVideoUrl}
                    onTimeUpdate={handleVideoTimeUpdate}
                  />
                )}
              </div>
            )}

            {/* 3-Tab Pastel Stationery Study Notebook for Learn */}
            {(() => {
              const primaryContent = materials.length > 0
                ? materials.map((m) => m.content || '').filter(Boolean).join('\n\n')
                : '';
              const sec = splitLearnSections(primaryContent);
              const hasStructuredTabs = Boolean(sec.examples || sec.traps);

              const learnTabStyles = {
                theory: {
                  active: 'bg-[#357A5A] border-[#2A6348] text-[#FFFDF8] shadow-[2px_2px_0_rgba(42,99,72,0.26)]',
                  idle: 'bg-[#ECF6F0]/75 border-[#C4E4D1] text-[#225C41] hover:bg-[#ECF6F0]',
                  cardBorder: 'border-[#A7D4BC]',
                  headerBg: 'bg-[#ECF6F0]/70 border-[#CBE7D7]',
                  iconCls: 'text-[#357A5A]'
                },
                examples: {
                  active: 'bg-[#2F6FA8] border-[#255A89] text-[#FFFDF8] shadow-[2px_2px_0_rgba(37,90,137,0.26)]',
                  idle: 'bg-[#EEF6FD]/75 border-[#C4DEF4] text-[#225684] hover:bg-[#EEF6FD]',
                  cardBorder: 'border-[#B4D4EF]',
                  headerBg: 'bg-[#EEF6FD]/75 border-[#CDE1F4]',
                  iconCls: 'text-[#2F6FA8]'
                },
                traps: {
                  active: 'bg-[#C45A4C] border-[#A3473B] text-[#FFFDF8] shadow-[2px_2px_0_rgba(163,71,59,0.26)]',
                  idle: 'bg-[#FFF2EB]/80 border-[#F0CBC0] text-[#963F34] hover:bg-[#FFF2EB]',
                  cardBorder: 'border-[#EAB9AB]',
                  headerBg: 'bg-[#FFF4EC] border-[#F2D0C4]',
                  iconCls: 'text-[#C45A4C]'
                }
              };
              const activeTabStyle = learnTabStyles[learnSubTab] || learnTabStyles.theory;

              return (
                <div className="space-y-4">
                  {/* 3 Pastel Stationery Bookmark Tabs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'theory', label: '1. Lý thuyết & Công thức', hasData: Boolean(sec.theory) },
                      { id: 'examples', label: '2. Ví dụ mẫu & Lời giải', hasData: Boolean(sec.examples) },
                      { id: 'traps', label: '3. Bẫy đề thi V-ACT & Lưu ý', hasData: Boolean(sec.traps) }
                    ].map((tab) => {
                      const active = learnSubTab === tab.id;
                      const style = learnTabStyles[tab.id];
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setLearnSubTab(tab.id)}
                          className={`px-4 py-2.5 rounded-xl border-[1.5px] text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            active ? style.active : style.idle
                          }`}
                        >
                          <span>{tab.label}</span>
                          {tab.hasData && !active && (
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-65" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!primaryContent ? (
                    <div className="rounded-2xl border-2 border-dashed border-[#D8CEBC] bg-[#FAF6EC] p-6 text-sm text-[#5E564B]">
                      Chuyên đề <strong>{cleanPatternTitle(detail?.skillName || node.skillName)}</strong> chưa có bài đọc riêng. Bạn có thể bấm nút bên dưới để chuyển sang phần Luyện tập ngay.
                    </div>
                  ) : (
                    <article className={`relative rounded-2xl border-[1.5px] ${activeTabStyle.cardBorder} bg-[#FFFEFA] shadow-[3px_3px_0_rgba(148,136,114,0.16)] overflow-visible`}>
                      <PaperclipDoodle className="w-5 h-10 pointer-events-none select-none hidden sm:block absolute -top-3.5 right-6 z-10 rotate-6" />

                      <div className={`flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 rounded-t-[14px] border-b ${activeTabStyle.headerBg}`}>
                        <div className="flex items-center gap-2">
                          <BookOpen className={`w-4 h-4 shrink-0 ${activeTabStyle.iconCls}`} />
                          <h4 className="font-bold text-sm sm:text-[15px] text-[#2F2B25]">
                            {learnSubTab === 'theory'
                              ? `Lý thuyết & Công thức: ${cleanPatternTitle(detail?.skillName || node.skillName)}`
                              : learnSubTab === 'examples'
                                ? `Ví dụ mẫu & Lời giải chi tiết: ${cleanPatternTitle(detail?.skillName || node.skillName)}`
                                : 'Lưu ý sư phạm & Bẫy đề thi ĐGNL V-ACT'}
                          </h4>
                        </div>
                      </div>

                      <div className="p-5 sm:p-6 overflow-x-hidden break-words">
                        {learnSubTab === 'theory' && (
                          <StructuredTheoryRenderer
                            content={hasStructuredTabs ? (sec.theory || primaryContent) : primaryContent}
                            tone="theory"
                          />
                        )}

                        {learnSubTab === 'examples' && (
                          sec.examples ? (
                            <StructuredTheoryRenderer content={sec.examples} tone="examples" />
                          ) : (
                            <div className="rounded-xl border border-[#C2DBF0] bg-[#EEF6FD] px-4 py-3 text-xs sm:text-sm text-[#225684]">
                              Chuyên đề này chưa có mục Ví dụ mẫu riêng trong học liệu. Bạn có thể xem ở tab <strong>1. Lý thuyết &amp; Công thức</strong> hoặc chuyển sang phần <strong>Luyện tập</strong>.
                            </div>
                          )
                        )}

                        {learnSubTab === 'traps' && (
                          sec.traps ? (
                            <StructuredTheoryRenderer content={sec.traps} tone="traps" />
                          ) : (
                            <div className="rounded-xl border border-[#ECDC9A] bg-[#FFF8DD] px-4 py-3 text-xs sm:text-sm text-[#7A5316]">
                              Chuyên đề này chưa có mục Bẫy đề thi riêng trong học liệu.
                            </div>
                          )
                        )}
                      </div>

                      {/* Quick Next Sub-tab Button */}
                      <div className="flex items-center justify-between px-5 py-3 border-t border-dashed border-[#E2D9C8] bg-[#FAF7F0]/60 rounded-b-[14px]">
                        {learnSubTab !== 'theory' ? (
                          <button
                            type="button"
                            onClick={() => setLearnSubTab(learnSubTab === 'traps' ? 'examples' : 'theory')}
                            className="student-btn-paper px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            ← Phần trước
                          </button>
                        ) : <div />}

                        {learnSubTab !== 'traps' && (
                          <button
                            type="button"
                            onClick={() => setLearnSubTab(learnSubTab === 'theory' ? 'examples' : 'traps')}
                            className="px-4 py-1.5 rounded-xl bg-white hover:bg-[#ECF6F0] border-[1.5px] border-[#9ECDB2] text-[#225C41] text-xs font-bold shadow-[1.5px_1.5px_0_rgba(53,122,90,0.16)] cursor-pointer transition-colors"
                          >
                            {learnSubTab === 'theory' ? 'Xem Ví dụ mẫu & Lời giải →' : 'Xem Bẫy đề thi V-ACT →'}
                          </button>
                        )}
                      </div>
                    </article>
                  )}
                </div>
              );
            })()}

            {learnMessage && (
              <div className="rounded-xl border border-[#BFD9F2] bg-[#EEF6FD] px-4 py-2.5 text-xs font-semibold text-[#225684]">
                {learnMessage}
              </div>
            )}

            {!remedialRequired && (<div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-dashed border-[#DDD4C2]">
              {stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED' ? (
                <>
                  <span className="text-xs font-semibold text-[#286348]">
                    Bạn đã hoàn thành phần Lý thuyết của chặng này.
                  </span>
                  <button
                    type="button"
                    disabled={learnBusy}
                    onClick={() => reportLearnProgress(80, 100)}
                    className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    <span>Chuyển nhanh sang Luyện tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <span className="text-xs text-[#6B6356]">
                    Khi đã nắm công thức, bấm <strong>Sang Luyện tập</strong> để bắt đầu làm bài.
                  </span>
                  <button
                    type="button"
                    disabled={learnBusy}
                    onClick={() => reportLearnProgress(80, 100)}
                    className="student-btn-primary inline-flex items-center gap-2 disabled:opacity-50 px-6 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{learnBusy ? 'Đang mở luyện tập...' : 'Sang Luyện tập'}</span>
                  </button>
                </>
              )}
            </div>)}
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE A: APPLY (ADAPTIVE PRACTICE SHEET)                        */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'APPLY' && stage.status !== 'REMEDIAL_REQUIRED' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-dashed border-[#DDD4C2]">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#FFF2EB] border border-[#F0C8BA] text-xs font-bold text-[#963F34]">
                  Bước 3 · Luyện tập thích ứng
                </span>
                <span className="text-xs text-[#6B6356]">
                  Đạt thành thạo <strong className="text-[#2F2B25]">85%</strong> để hoàn thành và chuyển sang Tổng kết
                </span>
              </div>
              {currentQuestion && (
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#F6F2E8] border border-[#E2D9C8] text-[#665E52] text-[11px]">
                    {BLOOM_LABELS[currentQuestion.difficultyLevel] || 'Thông hiểu'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFlagTarget({ mode: 'apply', question: currentQuestion })}
                    title="Báo lỗi câu hỏi & đổi câu mới"
                    className="p-1.5 rounded-lg text-[#8A8174] hover:text-[#B94035] hover:bg-[#FFF1EB] transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {flagNotice && (
              <div className="rounded-xl border border-[#A7D4BC] bg-[#ECF6F0] px-4 py-2.5 text-xs font-bold text-[#1E523A]">
                {flagNotice}
              </div>
            )}

            {applyBusy && !currentQuestion && (
              <div className="py-10 text-center text-sm text-[#6B6356]">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#D47264]" />
                Đang chọn câu hỏi phù hợp với bạn...
              </div>
            )}

            {currentQuestion && (
              <div
                draggable
                onDragStart={(e) => {
                  const payload = {
                    questionId: currentQuestion.questionId,
                    skill: detail?.skillName || node.skillName,
                    question: currentQuestion.content || '',
                    options: (currentQuestion.options || []).map((o) => `${o.optionId}. ${o.content}`),
                    selectedWrong: answerFeedback && !answerFeedback.isCorrect ? selectedOption : undefined,
                    correctOption: answerFeedback?.correctOption || undefined,
                  };
                  e.dataTransfer.setData('application/x-veval-question', JSON.stringify(payload));
                  e.dataTransfer.setData('text/plain', payload.question);
                }}
                title="Bạn có thể kéo thả câu hỏi này sang Sổ tay Gia sư AI để phân tích"
                className="relative rounded-2xl border-[1.5px] border-[#DDD4C2] bg-[#FFFDF9] p-5 space-y-4 shadow-[2.5px_2.5px_0_rgba(148,136,114,0.16)] cursor-grab active:cursor-grabbing"
              >
                <PassageContextBox
                  title={currentQuestion.passageTitle}
                  content={currentQuestion.passageContent}
                  imageUrl={currentQuestion.passageImageUrl}
                />
                    <div className="rounded-xl bg-white border border-[#DDD4C2] border-l-[3.5px] border-l-[#D47264] p-4 text-[14.5px] sm:text-[15.5px] font-semibold text-[#2E2924] leading-relaxed font-sans">
                      <ExamRichContent text={currentQuestion.content} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(currentQuestion.options || []).map((opt) => {
                        const showResult = Boolean(answerFeedback);
                        const { isRightOpt, isWrongSelected, isActivePick } = resolveOptionReviewState({
                          optionId: opt.optionId,
                          selectedOption,
                          correctOption: answerFeedback?.correctOption,
                          showResult,
                          isQuestionCorrect: answerFeedback?.isCorrect,
                        });

                        let cardStyle = 'border-[#DDD4C2] bg-[#FFFFFF] hover:border-[#CBBFA8] hover:bg-[#FFFDF8] text-[#332E28]';
                        if (isRightOpt) cardStyle = 'border-[#69B18B] bg-[#ECF6F0] text-[#1C4332] font-semibold';
                        else if (isWrongSelected) cardStyle = 'border-[#E49C8B] bg-[#FFF2EE] text-[#863B31] font-semibold';
                        else if (isActivePick) cardStyle = 'border-[#E4A495] bg-[#FFF9F7] text-[#2F2420] font-semibold shadow-[2px_2px_0_rgba(209,52,42,0.12)]';

                        const circleState = showResult
                          ? isRightOpt
                            ? String(selectedOption || '').toUpperCase() === String(opt.optionId || '').toUpperCase()
                              ? 'correct'
                              : 'missed'
                            : isWrongSelected
                              ? 'wrong'
                              : 'idle'
                          : isActivePick
                            ? 'selected'
                            : 'idle';

                        return (
                          <button
                            key={opt.optionId}
                            type="button"
                            aria-pressed={isActivePick}
                            disabled={showResult || applyBusy}
                            onClick={() => setSelectedOption(opt.optionId)}
                            className={`group flex items-start gap-3.5 rounded-xl border-[1.5px] p-3.5 text-left text-[14px] transition-all cursor-pointer disabled:cursor-default font-sans ${cardStyle}`}
                          >
                            <AnswerLetterCircle
                              letter={opt.optionId}
                              state={circleState}
                              size="sm"
                              className="mt-0.5"
                            />
                            <span className="flex-1 min-w-0 leading-relaxed pt-0.5">
                              <MathText text={opt.content} />
                              {isRightOpt && (
                                <span className="ml-1.5 text-xs font-bold text-[#286348]">✓ Đáp án đúng</span>
                              )}
                              {isWrongSelected && (
                                <span className="ml-1.5 text-xs font-bold text-[#B94035]">✗ Đã chọn</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {!answerFeedback ? (
                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={handleSubmitApplyAnswer}
                          disabled={!selectedOption || applyBusy}
                          className="student-btn-primary inline-flex items-center gap-2 disabled:opacity-50 px-6 py-2.5 text-sm font-bold cursor-pointer"
                        >
                          <span>{applyBusy ? 'Đang chấm đáp án...' : 'Kiểm tra đáp án'}</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className={`rounded-2xl border-[1.5px] p-4 space-y-3 ${
                        answerFeedback.isCorrect ? 'border-[#9ECDB2] bg-[#ECF6F0]' : 'border-[#E8B1A5] bg-[#FFF2EE]'
                      }`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-sm font-extrabold ${answerFeedback.isCorrect ? 'text-[#225C41]' : 'text-[#963F34]'}`}>
                            {answerFeedback.isCorrect ? '✓ Chính xác!' : '✗ Chưa chính xác'}
                          </span>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-[#DDD4C2] text-[#4E473E] tabular-nums">
                            Mức độ nắm vững: {(answerFeedback.priorPlt * 100).toFixed(0)}% → <strong>{(answerFeedback.posteriorPlt * 100).toFixed(0)}%</strong>
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#4E473E]">{answerFeedback.feedbackMessage}</p>
                        {answerFeedback.explanation && (
                          <div className="rounded-xl bg-white border border-[#DDD4C2] p-3.5 text-xs sm:text-[13px] text-[#35302A] space-y-1 font-sans">
                            <div className="font-bold text-[#225684]">Lời giải chi tiết:</div>
                            <div className="leading-relaxed whitespace-pre-wrap">
                              <MathText text={answerFeedback.explanation} />
                            </div>
                          </div>
                        )}
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleAfterApplyFeedback}
                            className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                          >
                        <span>
                          {answerFeedback.isRemedialTriggered
                            ? 'Vào bài bổ trợ nền tảng'
                            : answerFeedback.isMasteryAchieved
                            ? 'Chuyển sang Tổng kết chặng'
                            : 'Câu hỏi tiếp theo'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!applyBusy && !currentQuestion && !applyFinishedMsg && (stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED') && (
              <div className="rounded-2xl border-[1.5px] border-[#BFD9F2] bg-[#EEF6FD] p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#225684]">
                  Bạn đã hoàn thành mục tiêu luyện tập của chặng này. Bạn có thể bấm <strong>Luyện ôn thêm câu hỏi</strong> bất cứ lúc nào để củng cố.
                </p>
                <button
                  type="button"
                  onClick={() => loadNextAdaptiveQuestion(stage.stageProgressId, { allowPracticeMore: true })}
                  className="student-btn-primary px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                >
                  Luyện ôn thêm câu hỏi
                </button>
              </div>
            )}

            {!applyBusy && !currentQuestion && applyFinishedMsg && (
              <div className="rounded-2xl border-[1.5px] border-[#BFD9F2] bg-[#EEF6FD] p-5 space-y-3">
                <p className="text-sm font-bold text-[#1D4E7B]">{applyFinishedMsg}</p>
                {stage.currentStep !== 'REFLECT' && (
                  <button
                    type="button"
                    onClick={() => loadNextAdaptiveQuestion(stage.stageProgressId)}
                    className="student-btn-primary px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Tải lại trạng thái
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE R: REFLECT & COMPLETE NODE (STUDY JOURNAL & STAMP)        */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'REFLECT' && (
          <div className="space-y-5">
            {stage.status === 'COMPLETED' || reflectResult ? (() => {
              const finalPct = Math.round((reflectResult?.finalMasteryPlt ?? stage.bktMasteryPlt ?? 0.85) * 100);
              const savedRating = Number(reflectResult?.confidenceRating ?? stage.confidenceRating ?? confidenceRating ?? 4);
              const savedSummary = stage.learnedSummary || learnedSummary || '';
              const savedMistakes = stage.mistakeNotes || mistakeNotes || '';
              const summaryChips = savedSummary
                .split(';')
                .map((s) => s.trim())
                .filter(Boolean);
              const ringRadius = 26;
              const ringCircumference = 2 * Math.PI * ringRadius;
              const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, finalPct)) / 100);
              const resolvedNextNodeId = reflectResult?.nextUnlockedNodeId || nextNode?.nodeId || null;

              return (
                <div className="student-exam-sheet overflow-hidden">
                  {/* Celebratory Soft Pastel Mint Hero Banner */}
                  <div className="relative overflow-hidden bg-[#ECF6F0] border-b border-[#B2DEC3] px-6 py-6 sm:px-8 text-[#1C4332]">
                    <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-13 h-13 rounded-2xl bg-white border-[1.5px] border-[#8EC2A5] flex items-center justify-center shadow-[2px_2px_0_rgba(53,122,90,0.16)]">
                            <Award className="w-6 h-6 text-[#357A5A]" />
                          </div>
                          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#357A5A] border-2 border-[#ECF6F0] flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                          </span>
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#B2DEC3] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#286348]">
                            <Sparkles className="w-3 h-3 text-[#BD8B2B]" />
                            <span>Hoàn thành trọn vẹn chặng học</span>
                          </div>
                          <h3 className="font-handwriting-bold text-xl sm:text-2xl font-bold tracking-tight text-[#1C4332]">
                            Xuất sắc! Chặng #{node?.stepOrder || ''} đã hoàn tất
                          </h3>
                          <p className="text-xs sm:text-sm text-[#2B654A] max-w-xl leading-relaxed">
                            {reflectResult?.message || 'Kết quả học tập của bạn đã được ghi nhận vào hồ sơ năng lực và chặng kế tiếp trên lộ trình đã sẵn sàng.'}
                          </p>
                        </div>
                      </div>

                      {/* Circular Mastery Gauge */}
                      <div className="flex items-center gap-3.5 rounded-2xl bg-white border-[1.5px] border-[#A7D4BC] px-4 py-3 self-start sm:self-center shrink-0 shadow-[2px_2px_0_rgba(53,122,90,0.14)]">
                        <div className="relative w-16 h-16 flex items-center justify-center">
                          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                            <circle
                              cx="32"
                              cy="32"
                              r={ringRadius}
                              fill="none"
                              stroke="#DCECE1"
                              strokeWidth="5.5"
                            />
                            <circle
                              cx="32"
                              cy="32"
                              r={ringRadius}
                              fill="none"
                              stroke="#357A5A"
                              strokeWidth="5.5"
                              strokeLinecap="round"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={ringOffset}
                            />
                          </svg>
                          <span className="absolute text-base font-bold tabular-nums text-[#1C4332]">
                            {finalPct}%
                          </span>
                        </div>
                        <div className="text-left">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#357A5A]">
                            Độ thành thạo
                          </div>
                          <div className="text-xs font-bold text-[#825A18] mt-0.5">
                            Vượt mục tiêu 85%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Body: 3 Pastel Paper Metric Cards + Saved Study Journal */}
                  <div className="p-5 sm:p-6 space-y-5 bg-[#FFFEFA]">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-2xl border-[1.5px] border-[#B2DEC3] bg-[#ECF6F0]/65 p-3.5 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white border border-[#A7D4BC] text-[#357A5A] flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#2B654A]">Tiến trình chặng</div>
                          <div className="text-sm font-bold text-[#1C4332]">4/4 bước hoàn tất</div>
                        </div>
                      </div>

                      <div className="rounded-2xl border-[1.5px] border-[#ECDC9A] bg-[#FFF8DD]/80 p-3.5 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white border border-[#E4CB7E] text-[#B97D19] flex items-center justify-center shrink-0">
                          <Star className="w-5 h-5 fill-[#EAB308]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#7A5316]">Mức độ tự tin</div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-[#5A3D0E] tabular-nums">{savedRating}/5 sao</span>
                            <span className="text-[11px] font-medium text-[#845C19] truncate">
                              · {CONFIDENCE_LABELS[savedRating] || 'Tự tin'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border-[1.5px] border-[#C2DBF0] bg-[#EEF6FD]/75 p-3.5 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white border border-[#A9CDEE] text-[#2F6FA8] flex items-center justify-center shrink-0">
                          <Target className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#225684]">Trạng thái lộ trình</div>
                          <div className="text-sm font-bold text-[#1D4E7B] truncate">
                            {reflectResult?.nextUnlockedNodeId ? 'Đã mở khóa chặng kế tiếp' : 'Đã lưu vào hồ sơ'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Saved Reflection Journal Card */}
                    {(savedSummary || savedMistakes) && (
                      <div className="rounded-2xl border-[1.5px] border-[#DDD4C2] bg-white overflow-hidden shadow-[2px_2px_0_rgba(148,136,114,0.14)]">
                        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#FAF6EC] border-b border-dashed border-[#DDD4C2]">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3A352F]">
                            <BookOpen className="w-3.5 h-3.5 text-[#357A5A]" />
                            Trang sổ ghi nhớ của bạn
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF6F0] border border-[#A7D4BC] px-2.5 py-0.5 text-[11px] font-bold text-[#225C41]">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã lưu hồ sơ
                          </span>
                        </div>

                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5 font-bold text-[#2E2924]">
                              <span className="w-2 h-2 rounded-full bg-[#357A5A]" />
                              Kiến thức cốt lõi rút ra
                            </div>
                            {summaryChips.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {summaryChips.map((chip, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#ECF6F0] border border-[#B2DEC3] px-2.5 py-1 text-xs font-semibold text-[#1C4332]"
                                  >
                                    <CheckCircle2 className="w-3 h-3 text-[#357A5A] shrink-0" />
                                    <span>{chip}</span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[#8A8174] italic">Chưa ghi chú thêm</p>
                            )}
                          </div>

                          <div className="space-y-2 md:border-l md:border-dashed md:border-[#DDD4C2] md:pl-4">
                            <div className="flex items-center gap-1.5 font-bold text-[#2E2924]">
                              <span className="w-2 h-2 rounded-full bg-[#D47264]" />
                              Bẫy / Lỗi sai cần tránh
                            </div>
                            {savedMistakes ? (
                              <p className="rounded-xl bg-[#FFF6CC]/75 border border-[#E6D292] px-3 py-2 text-[#4A3A15] leading-relaxed">
                                {savedMistakes}
                              </p>
                            ) : (
                              <p className="text-[#8A8174] italic">Không có ghi chú lỗi sai</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dashed border-[#DDD4C2]">
                      {onBackToMap ? (
                        <button
                          type="button"
                          onClick={onBackToMap}
                          className="student-btn-paper inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Quay lại Lộ trình</span>
                        </button>
                      ) : <div />}

                      {resolvedNextNodeId && onSelectNextNode && (
                        <button
                          type="button"
                          onClick={() => onSelectNextNode(resolvedNextNodeId)}
                          className="student-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold cursor-pointer"
                        >
                          <span>
                            {nextNode?.stepOrder
                              ? `Sang Chặng kế tiếp (Chặng #${nextNode.stepOrder})`
                              : 'Chuyển sang Chặng kế tiếp đã mở khóa'}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })() : (() => {
              const subjCode = resolveSubjectCode(detail?.subjectName || node?.subjectName, detail?.domainCode || node?.domainCode);
              const reflectPreset = getReflectPresets(subjCode);
              const toggleReflectTag = (tag) => {
                setLearnedSummary((prev) => {
                  const parts = prev
                    .split(';')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (parts.includes(tag)) {
                    return parts.filter((s) => s !== tag).join('; ');
                  }
                  return [...parts, tag].join('; ');
                });
              };
              const activeParts = learnedSummary
                .split(';')
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <form
                  onSubmit={handleSubmitReflect}
                  className="rounded-3xl border-[1.5px] border-[#DEC16B] bg-[#FFFEFA] shadow-[3px_3px_0_rgba(197,149,40,0.18)] overflow-hidden"
                >
                  {/* Header Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-[#FFF8DD] border-b border-dashed border-[#E4CB7E]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-white border-[1.5px] border-[#DEC16B] text-[#9F6F1F] flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A5316]">
                            Bước 4 · Tổng kết &amp; Ghi nhớ
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF6F0] border border-[#A7D4BC] px-2.5 py-0.5 text-[11px] font-bold text-[#225C41]">
                            <CheckCircle2 className="w-3 h-3" />
                            Vượt mục tiêu 85%
                          </span>
                        </div>
                        <h3 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#2F2B25] mt-0.5">
                          Ghi sổ tổng kết &amp; Mở khóa chặng kế tiếp
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-2xl bg-white border-[1.5px] border-[#A7D4BC] px-3.5 py-2">
                      <span className="text-xs font-semibold text-[#5E564B]">Thành thạo</span>
                      <span className="text-lg font-extrabold text-[#286348] tabular-nums leading-none">
                        {masteryPct}%
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Confidence Rating Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DEC9] bg-[#FAF7EE] px-4 py-3.5">
                      <div>
                        <div className="text-xs font-bold text-[#2F2B25]">
                          Mức độ tự tin của bạn với dạng bài này
                        </div>
                        <div className="text-[11.5px] text-[#6B6356] mt-0.5">
                          Hệ thống dùng mức tự tin để gợi ý lịch ôn lại phù hợp
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setConfidenceRating(star)}
                            className={`p-2 rounded-xl border-[1.5px] transition-all cursor-pointer ${
                              star <= confidenceRating
                                ? 'border-[#DEC16B] bg-[#FFF6CC] text-[#C59528] scale-105'
                                : 'border-[#DDD4C2] bg-white text-[#C9C0AE] hover:border-[#DEC16B] hover:text-[#C59528]'
                            }`}
                            aria-label={`${star} sao`}
                          >
                            <Star className={`w-4 h-4 ${star <= confidenceRating ? 'fill-[#EAB308]' : ''}`} />
                          </button>
                        ))}
                        <span className="ml-2 inline-flex items-center rounded-lg bg-[#FFF6CC] border border-[#E4CB7E] px-2.5 py-1 text-xs font-bold text-[#7A5316] whitespace-nowrap tabular-nums">
                          {confidenceRating}/5 · {CONFIDENCE_LABELS[confidenceRating]}
                        </span>
                      </div>
                    </div>

                    {/* Quick Tags */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[#3A352F]">
                        Chọn nhanh ghi nhận (bấm để thêm / bỏ)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {reflectPreset.tags.map((tag) => {
                          const isPicked = activeParts.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleReflectTag(tag)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border-[1.5px] px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                isPicked
                                  ? 'border-[#2A6348] bg-[#357A5A] text-[#FFFDF8] shadow-[1.5px_1.5px_0_rgba(42,99,72,0.24)]'
                                  : 'border-[#DDD4C2] bg-white hover:bg-[#ECF6F0] hover:border-[#9ECDB2] text-[#4A433A] hover:text-[#225C41]'
                              }`}
                            >
                              {isPicked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span>+</span>}
                              <span>{tag}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Two-Column Stationery Memo Boxes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-[#225C41]">
                          <span className="w-2 h-2 rounded-full bg-[#357A5A]" />
                          Kiến thức cốt lõi em rút ra được
                        </span>
                        <textarea
                          rows={3}
                          value={learnedSummary}
                          onChange={(e) => setLearnedSummary(e.target.value)}
                          placeholder={reflectPreset.summaryPlaceholder}
                          className="w-full rounded-2xl border-[1.5px] border-[#B8DEC8] bg-[#F7FCF9] p-3.5 text-sm text-[#2F2B25] placeholder:text-[#8A8174] focus:bg-white focus:border-[#357A5A] focus:outline-none transition-all resize-none font-sans"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-[#963F34]">
                          <span className="w-2 h-2 rounded-full bg-[#D47264]" />
                          Bẫy / Lỗi sai cần tránh lần sau
                        </span>
                        <textarea
                          rows={3}
                          value={mistakeNotes}
                          onChange={(e) => setMistakeNotes(e.target.value)}
                          placeholder={reflectPreset.mistakePlaceholder}
                          className="w-full rounded-2xl border-[1.5px] border-[#F0C8BA] bg-[#FFF8F5] p-3.5 text-sm text-[#2F2B25] placeholder:text-[#8A8174] focus:bg-white focus:border-[#D47264] focus:outline-none transition-all resize-none font-sans"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Footer CTA Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-[#FAF6EC] border-t border-dashed border-[#E4CB7E]">
                    <span className="text-xs text-[#6B6356]">
                      Ghi chú được lưu vào hồ sơ năng lực &amp; tự động mở khóa chặng kế tiếp.
                    </span>
                    <button
                      type="submit"
                      disabled={reflectBusy}
                      className="student-btn-primary inline-flex items-center gap-2 disabled:opacity-50 px-5 py-2.5 text-sm font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{reflectBusy ? 'Đang lưu & mở khóa...' : 'Hoàn thành chặng & Mở khóa chặng kế tiếp'}</span>
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        )}
      </div>
      </div>
      <FlagQuestionModal
        isOpen={Boolean(flagTarget)}
        onClose={() => setFlagTarget(null)}
        onConfirm={handleConfirmFlagPlarQuestion}
        questionPreview={flagTarget?.question?.content}
        busy={flagBusy}
      />
    </section>
  );
}
