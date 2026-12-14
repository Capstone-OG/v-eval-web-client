import { useCallback, useEffect, useRef, useState } from 'react';
import { passedRemedial } from '../../../utils/remedialGate.js';
import { makeQuestionDragProps } from '../../../utils/aiQuestionDrag.js';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography
} from '@mui/material';
import confetti from 'canvas-confetti';
import { toast } from '../../../context/ToastContext.jsx';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronRight,
  FileText,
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
import { practiceService } from '../../../services/practiceService.js';
import contentService from '../../../services/contentService.js';
import MathText from '../../../components/common/MathText.jsx';
import MathScratchpadButton from '../../../components/common/MathScratchpadButton.jsx';
import FlagQuestionModal from '../../../components/common/FlagQuestionModal.jsx';
import { addFlaggedQuestion, getFlaggedQuestionIdSet } from '../../../utils/questionFlagStore.js';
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
  WEAK: { label: 'Ưu tiên cải thiện', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  MASTERED: { label: 'Đã nắm vững', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  COMPLETED: { label: 'Đã hoàn thành', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  UNASSESSED: { label: 'Chưa đánh giá', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
};

function PassageContextBox({ title, content, imageUrl }) {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!content && !imageUrl) return null;
  return (
    <div className="rounded-2xl border border-indigo-200/90 bg-indigo-50/40 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-indigo-100/70 border-b border-indigo-200/80 text-xs font-extrabold text-indigo-950">
        <div className="flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
          <span>{title ? `Ngữ cảnh / Đoạn văn: ${title}` : 'Đoạn văn ngữ cảnh (Đọc kỹ trước khi trả lời)'}</span>
        </div>
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
        >
          {isExpanded ? <><Minimize2 className="w-3 h-3" /> Thu gọn</> : <><Maximize2 className="w-3 h-3" /> Xem toàn văn</>}
        </button>
      </div>
      <div className={`p-4 space-y-3 ${isExpanded ? 'max-h-none' : 'max-h-[460px]'} overflow-y-auto text-sm text-slate-800 leading-relaxed whitespace-pre-wrap transition-all`}>
        {imageUrl && (
          <img
            src={imageUrl}
            alt={title || 'Hình minh họa ngữ cảnh câu hỏi'}
            className="max-h-80 rounded-xl border border-slate-200 object-contain bg-white p-1"
          />
        )}
        {content && <MathText text={content} />}
      </div>
    </div>
  );
}

const cleanPatternTitle = (name = '') =>
  String(name).replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-•]\s*/i, '').trim() || name;

function StructuredTheoryRenderer({ content }) {
  if (!content) return null;
  const lines = String(content).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return;

    if (line.startsWith('## ')) {
      blocks.push(
        <h3 key={idx} className="text-base sm:text-lg font-black text-slate-900 pt-1">
          <MathText text={line.slice(3).trim()} />
        </h3>
      );
    } else if (line.startsWith('### ')) {
      blocks.push(
        <div key={idx} className="mt-4 mb-2 border-l-4 border-blue-600 bg-blue-50/50 px-3.5 py-2 rounded-r-xl text-sm font-black text-blue-950">
          <MathText text={line.slice(4).trim()} />
        </div>
      );
    } else if (/^[-•+]\s+/.test(line)) {
      const itemText = line.replace(/^[-•+]\s+/, '');
      blocks.push(
        <div key={idx} className="flex items-start gap-2.5 pl-2 text-sm sm:text-[15px] text-slate-800 leading-relaxed">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <MathText text={itemText} />
          </div>
        </div>
      );
    } else {
      blocks.push(
        <p key={idx} className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
          <MathText text={line} />
        </p>
      );
    }
  });

  return <div className="space-y-2">{blocks}</div>;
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
  onSelectNextNode
}) {
  const [detail, setDetail] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [stage, setStage] = useState(null);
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

  // Phase R (Reflect) state
  const [confidenceRating, setConfidenceRating] = useState(4);
  const [learnedSummary, setLearnedSummary] = useState('');
  const [mistakeNotes, setMistakeNotes] = useState('');
  const [reflectBusy, setReflectBusy] = useState(false);
  const [flagTarget, setFlagTarget] = useState(null); // { mode: 'preview' | 'apply', question }
  const [flagBusy, setFlagBusy] = useState(false);
  const [flagNotice, setFlagNotice] = useState('');
  const [holdPreviewReview, setHoldPreviewReview] = useState(false);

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

  const handleConfirmFlagPlarQuestion = async ({ reasonCode, note }) => {
    if (!flagTarget?.question) return;
    const q = flagTarget.question;
    setFlagBusy(true);
    const opts = (q.options || []).map((o) => o.content || o.text || '');
    addFlaggedQuestion({
      questionId: q.questionId,
      skillId: node?.skillId || '',
      skillName: node?.skillName || '',
      subjectName: node?.subjectName || node?.domainName || '',
      questionContent: q.content || '',
      options: opts,
      correctOption: answerFeedback?.correctOption || '',
      explanation: answerFeedback?.explanation || '',
      difficultyLevel: q.difficultyLevel || 2,
      reasonCode,
      note,
      sourcePage: flagTarget.mode === 'preview' ? 'Lộ trình PLAR • Pha Preview' : 'Lộ trình PLAR • Pha Apply'
    });

    if (flagTarget.mode === 'preview') {
      const usedIds = new Set([...(stage?.previewQuestions || []).map((x) => String(x.questionId)), ...getFlaggedQuestionIdSet()]);
      const currentSubj = resolveSubjectCode(detail?.subjectName || node?.subjectName, detail?.domainCode || node?.domainCode);
      let swapped = false;
      if (node?.skillId) {
        try {
          const res = await contentService.getQuestionsBySkill(node.skillId);
          const rawList = Array.isArray(res) ? res : (res?.questions || res?.data?.questions || []);
          const found = rawList.find((item) => {
            const qid = String(item.questionId || item.id || '');
            if (!qid || usedIds.has(qid)) return false;
            const stem = item.contentLatex || item.content || '';
            if (!stem.trim()) return false;
            if (currentSubj !== 'ENG' && looksLikeEnglishQuestion(stem)) return false;
            const candidateOpts = Array.isArray(item.options) && item.options.length > 0
              ? item.options.map((o) => o.content || '')
              : [item.optionA || '', item.optionB || '', item.optionC || '', item.optionD || ''];
            const validOptCount = candidateOpts.filter(isValidOptionText).length;
            if (validOptCount < 2) return false;
            return true;
          });
          if (found) {
            const newOpts = Array.isArray(found.options) && found.options.length > 0
              ? found.options.map((o, idx) => ({
                  optionId: o.key || ['A', 'B', 'C', 'D'][idx],
                  content: o.content || ''
                }))
              : [
                  { optionId: 'A', content: found.optionA || '' },
                  { optionId: 'B', content: found.optionB || '' },
                  { optionId: 'C', content: found.optionC || '' },
                  { optionId: 'D', content: found.optionD || '' }
                ];
            const replacement = {
              questionId: String(found.questionId || found.id),
              questionOrder: q.questionOrder,
              content: found.contentLatex || found.content || '',
              difficultyLevel: Number(found.difficultyLevel || 2),
              options: newOpts
            };
            setStage((prev) => {
              const nextQs = (prev?.previewQuestions || []).map((item) =>
                item.questionId === q.questionId ? replacement : item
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
            // Mở khóa lại để học sinh có thể chọn đáp án trên câu mới vừa đổi và nộp lại bài khởi động
            setPreviewResult(null);
            swapped = true;
          }
        } catch {
          // ignore
        }
      }
      const msg = swapped
        ? 'Đã gửi báo cáo lỗi thành công và tự động đổi sang câu hỏi mới!'
        : 'Đã gửi báo cáo lỗi thành công tới Giảng viên / Ban quản lý để xét duyệt.';
      setFlagNotice(msg);
      toast.success(msg, 'Báo cáo lỗi thành công');
    } else {
      // Pha Apply: đổi ngay sang câu hỏi thích ứng kế tiếp
      setSelectedOption('');
      setAnswerFeedback(null);
      try {
        await loadNextAdaptiveQuestion(stage.stageProgressId);
        const msg = 'Đã gửi báo cáo lỗi thành công và tự động đổi sang câu hỏi mới!';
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
      const pkg = await practiceService.getStageRemedial(stageProgressId);
      if (!Array.isArray(pkg?.questions) || pkg.questions.length === 0) {
        throw new Error('Gói bổ trợ chưa có câu hỏi. Vui lòng tải lại gói bổ trợ.');
      }
      setRemedialPkg(pkg);
    } catch (err) {
      const message = err?.data?.detail || err?.message || 'Không thể tải gói cứu trợ phụ đạo BR-03.';
      setRemedialError(message);
      setError(message);
    } finally {
      setRemedialBusy(false);
    }
  }, []);

  const loadNextAdaptiveQuestion = useCallback(async (stageProgressId) => {
    setApplyBusy(true);
    setAnswerFeedback(null);
    setSelectedOption('');
    setApplyFinishedMsg('');
    try {
      if (isCurriculumSkillMode) {
        const pool = localPoolRef.current || [];
        const answered = localAnsweredIdsRef.current;
        const nextLocal = pool.find((item) => !answered.has(String(item.questionId)));
        if (!nextLocal) {
          setCurrentQuestion(null);
          setStage((prev) => (prev ? { ...prev, currentStep: 'REFLECT' } : prev));
          setApplyFinishedMsg('Bạn đã hoàn thành toàn bộ câu hỏi luyện tập của kỹ năng này. Chuyển sang bước Tổng kết để ghi nhớ!');
        } else {
          setCurrentQuestion(nextLocal);
          questionStartRef.current = Date.now();
        }
        return;
      }

      const next = await practiceService.getNextStageQuestion(stageProgressId);
      setStage((prev) => prev ? {
        ...prev,
        currentStep: next.currentStep || prev.currentStep,
        status: next.status || prev.status,
        bktMasteryPlt: typeof next.bktMasteryPlt === 'number' ? next.bktMasteryPlt : prev.bktMasteryPlt
      } : prev);

      if (next.status === 'REMEDIAL_REQUIRED') {
        setCurrentQuestion(null);
        await loadRemedialPackage(stageProgressId);
        return;
      }

      if (next.isFinished || !next.questionId) {
        setCurrentQuestion(null);
        setApplyFinishedMsg(next.message || 'Bạn đã hoàn thành các câu hỏi thích ứng của chặng này.');
      } else {
        setCurrentQuestion(next);
        questionStartRef.current = Date.now();
      }
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không tải được câu hỏi thích ứng tiếp theo.');
    } finally {
      setApplyBusy(false);
    }
  }, [loadRemedialPackage, isCurriculumSkillMode]);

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

          localPoolRef.current = normalizedPool.length > 3 ? normalizedPool.slice(3) : normalizedPool;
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
          setError(errMsg);
        }
      } finally {
        if (reqId === requestSeqRef.current) setLoading(false);
      }
    })();
  }, [node?.nodeId, node?.skillId, studentId, isPaid, isCurriculumSkillMode, loadNextAdaptiveQuestion, loadRemedialPackage]);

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
              ? Math.min(0.98, Number((curPlt + (1 - curPlt) * 0.35).toFixed(4)))
              : Math.max(0.1, Number((curPlt * 0.85).toFixed(4)));
            const nextAdv = isCorrect ? (stage.consecutiveAdvancedCorrect || 0) + 1 : 0;
            const remaining = (localPoolRef.current || []).filter((q) => !localAnsweredIdsRef.current.has(String(q.questionId))).length;
            const achieved = nextPlt >= 0.85 || remaining === 0;
            return {
              isCorrect,
              correctOption: cor,
              explanation: currentQuestion._explanation || '',
              feedbackMessage: isCorrect ? 'Chính xác!' : `Đáp án đúng là ${cor}.`,
              updatedBktMasteryPlt: nextPlt,
              newBktMasteryPlt: nextPlt,
              posteriorPlt: nextPlt,
              consecutiveAdvancedCorrect: nextAdv,
              consecutiveIncorrect: isCorrect ? 0 : (stage.consecutiveIncorrect || 0) + 1,
              isMasteryAchieved: achieved,
              currentStep: achieved ? 'REFLECT' : 'APPLY',
              status: 'IN_PROGRESS'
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
        setStage((prev) => prev ? { ...prev, status: 'REMEDIAL_REQUIRED' } : prev);
        setHoldPreviewReview(false);
        setSelectedTab('LEARN');
        setCurrentQuestion(null);
        await loadRemedialPackage(stage.stageProgressId);
      }
      onNodeEvaluated?.({ nodeId: node?.nodeId, evaluatedPlt: res.posteriorPlt, isEvaluatedOk: res.posteriorPlt >= 0.7 });
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không thể chấm câu trả lời thích ứng.');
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
      const answers = remedialPkg.questions.map((q) => ({
        questionId: q.questionId,
        selectedOption: remedialAnswers[q.questionId] || '',
        timeSpentSeconds: 20
      }));
      const res = await practiceService.submitStageRemedial(stage.stageProgressId, {
        studentId,
        answers
      });
      // Keep the rescue result visible until the student chooses to resume APPLY.
      setRemedialResult(res);
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không thể nộp gói cứu trợ phụ đạo.');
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
        ? {
            status: 'COMPLETED',
            message: 'Đã hoàn thành ghi nhớ & tổng kết kỹ năng.'
          }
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

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
      {/* Unified Compact Editorial Studio Header (Back + Metadata + Inline Mastery + Tools) */}
      <div className="bg-white border-b border-slate-200/80 px-4 sm:px-5 pt-3 pb-3.5 space-y-2.5">
        {/* Row 1: Slim Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-[11px]">
            {onBackToMap && (
              <button
                type="button"
                onClick={onBackToMap}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/80 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer mr-1"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
                <span>Sơ đồ</span>
              </button>
            )}
            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-bold text-[10.5px]">
              {node.stepOrder > 0 ? `Chặng #${node.stepOrder}` : 'Khung chuẩn'}
            </span>
            {activeSubjectName && (
              <span className="font-bold text-slate-700">
                {activeSubjectName}{Number(node.gradeLevel) > 0 ? ` · Lớp ${node.gradeLevel}` : ''}
              </span>
            )}
            {showDomainSuffix && (
              <span className="hidden md:inline text-slate-400">· {activeDomainName}</span>
            )}
            {ASSESSMENT_BADGES[node.assessmentStatus] && (
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${ASSESSMENT_BADGES[node.assessmentStatus].cls}`}>
                {ASSESSMENT_BADGES[node.assessmentStatus].label}
              </span>
            )}
            {(node.isPrescriptionBoost || String(node.sourceType || '').toUpperCase() === 'PRESCRIPTION') && (
              <span className="px-2 py-0.5 rounded-md border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-extrabold">
                Chặng bổ sung từ Toa bù điểm{Number(node.reopenedCount || 0) > 0 ? ` · Lượt ôn #${Number(node.reopenedCount) + 1}` : ''}
              </span>
            )}
          </div>

          {/* Right: Inline Mastery Gauge + Scratchpad + AI Tutor */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {stage && (
              <div
                className="hidden sm:flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1"
                title={`Độ thành thạo ${masteryPct}% / Mục tiêu 85% · Vận dụng đúng liên tiếp: ${stage.consecutiveAdvancedCorrect || 0}/2`}
              >
                <span className="text-[10.5px] font-semibold text-slate-500">Thành thạo</span>
                <span className={`text-[11px] font-black tabular-nums ${masteryPct >= 85 ? 'text-emerald-600' : 'text-blue-700'}`}>
                  {masteryPct}%
                </span>
                <div className="relative w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      masteryPct >= 85 ? 'bg-emerald-500' : masteryPct >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.max(4, Math.min(100, masteryPct))}%` }}
                  />
                  <div className="absolute top-0 bottom-0 left-[85%] w-px bg-slate-600/70" />
                </div>
                <span className="text-[10px] font-bold text-slate-400 tabular-nums border-l border-slate-200 pl-2">
                  {stage.consecutiveAdvancedCorrect || 0}/2
                </span>
                {(stage.consecutiveIncorrect || 0) > 0 && (
                  <span className="text-[10px] font-bold text-rose-600 tabular-nums">
                    Sai {stage.consecutiveIncorrect}/3
                  </span>
                )}
              </div>
            )}

            <MathScratchpadButton
              text={`${detail?.skillName || node.skillName || ''} ${detail?.lessonName || ''} ${currentQuestion?.content || ''}`}
              subjectHint={activeSubjectName}
              className="py-1 text-[11px]"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200/80 px-2.5 py-1 text-[11px] font-bold text-violet-700 transition-colors cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5 text-violet-600" />
                <span>Gia sư AI</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Crisp De-duplicated Title + Concise Path */}
        <div className="space-y-0.5">
          <h2 className="text-[15.5px] sm:text-[17px] font-extrabold text-slate-900 tracking-tight leading-snug">
            <MathText text={displaySkillTitle} />
          </h2>
          {(activeChapterName || activeLessonName) && (
            <p className="text-[11.5px] text-slate-500 truncate">
              {activeChapterName}
              {activeLessonName ? ` › ${activeLessonName}` : ''}
            </p>
          )}
        </div>

        {/* Mobile-only compact mastery strip */}
        {stage && (
          <div className="flex sm:hidden items-center gap-2 pt-0.5">
            <span className="text-[10.5px] font-bold text-slate-600 tabular-nums">Thành thạo {masteryPct}%/85%</span>
            <div className="relative flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full ${masteryPct >= 85 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                style={{ width: `${Math.max(4, Math.min(100, masteryPct))}%` }}
              />
              <div className="absolute top-0 bottom-0 left-[85%] w-px bg-slate-600/70" />
            </div>
          </div>
        )}
      </div>

      {/* Sleek Architectural 4-Step Underline Stepper (No Bulky Cards!) */}
      <div className="bg-slate-50/70 border-b border-slate-200/80 px-2 sm:px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-slate-200/60">
          {PLAR_STEPS.map((step, idx) => {
            const isDone = stage?.status === 'COMPLETED' || idx < activeStepIndex;
            const isUnlocked = (!remedialRequired || idx <= 1) && (stage?.status === 'COMPLETED' || idx <= activeStepIndex);
            const isViewing = visibleTab === step.key;
            return (
              <button
                key={step.key}
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && setSelectedTab(step.key)}
                title={isUnlocked ? `Mở bước ${step.label}` : `Hoàn thành bước trước để mở khóa ${step.label}`}
                className={`relative px-3 py-2.5 text-left transition-colors flex items-center gap-2.5 ${
                  isViewing
                    ? 'bg-white cursor-pointer'
                    : isUnlocked
                      ? 'hover:bg-white/70 cursor-pointer'
                      : 'opacity-55 cursor-not-allowed'
                }`}
              >
                {isViewing && (
                  <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-blue-600" />
                )}
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : isViewing
                        ? 'bg-blue-600 text-white'
                        : isUnlocked
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-slate-200/80 text-slate-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : !isUnlocked ? <Lock className="w-2.5 h-2.5" /> : idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-bold truncate ${isViewing ? 'text-blue-700' : isUnlocked ? 'text-slate-800' : 'text-slate-400'}`}>
                    {step.label}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate hidden sm:block">
                    {step.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {loading && (
          <div className="py-12 text-center space-y-2 text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
            <p className="text-sm font-semibold">Đang đồng bộ chu trình P-L-A-R &amp; học liệu SGK...</p>
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* PRUNED NODE ON DAG */}
        {!loading && node.status === 'SKIPPED_PRUNED' && (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center space-y-3">
            <Lock className="w-9 h-9 text-slate-400 mx-auto" />
            <h3 className="text-base font-extrabold text-slate-800">
              Chặng học đã được rút gọn
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Chặng #{node.stepOrder} nằm ngoài danh sách đang kích hoạt trên lộ trình hiện tại.
            </p>
          </div>
        )}

        {/* TUITION GATE LOCK (REAL BACKEND + FRONTEND CHECK) */}
        {!loading && tuitionBlocked && node.status !== 'SKIPPED_PRUNED' && (
          <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-blue-50 p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider">
                Cần kích hoạt khóa học
              </span>
              <h3 className="text-lg font-black text-slate-900">
                Thanh toán học phí để bắt đầu học
              </h3>
              <p className="text-sm text-slate-600">
                Lộ trình của bạn đã sẵn sàng dựa trên kết quả đầu vào. Sau khi thanh toán được xác nhận, bạn có thể <strong>xem trước bài, học, luyện tập và ôn lại</strong>, cùng với gia sư AI.
              </p>
            </div>
            {materials.length > 0 && (
              <div className="text-left rounded-2xl border border-slate-200 bg-white p-4 max-w-2xl mx-auto space-y-2">
                <div className="text-xs font-extrabold text-slate-500 uppercase">Xem trước mục lục học liệu SGK của chặng này</div>
                <div className="text-sm font-bold text-slate-800">{materials[0].title || detail?.skillName}</div>
                <p className="text-xs text-slate-600 line-clamp-3">{materials[0].content}</p>
              </div>
            )}
            {onNavigateTuition && (
              <button
                type="button"
                onClick={onNavigateTuition}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>Đến Trang Đóng Học Phí PayOS VietQR</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {!loading && !tuitionBlocked && stage && (stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED') && (
          <Alert severity="success" sx={{ borderRadius: 3 }}>
            <strong>Chặng học đã hoàn thành:</strong> Bạn có toàn quyền xem lại tự do tất cả các phần (Khởi động, Lý thuyết, Luyện tập, Tổng kết) mà không cần đi lại từng bước.
          </Alert>
        )}

        {/* =============================================================== */}
        {/* PHASE P: PREVIEW (3 QUICK CHECK QUESTIONS)                       */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'PREVIEW' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h3 className="text-[13px] font-extrabold text-slate-900">Khởi động nhanh</h3>
                <span className="text-[11.5px] text-slate-500">
                  Kiểm tra kiến thức nền (không tính điểm tiến độ) trước khi vào Lý thuyết
                </span>
              </div>
              <span className="text-[11px] font-bold text-slate-500 tabular-nums bg-slate-100 px-2.5 py-0.5 rounded-full">
                {previewAnsweredCount}/{(stage.previewQuestions || []).length} câu
              </span>
            </div>

            {flagNotice && (
              <Alert severity="success" onClose={() => setFlagNotice('')} sx={{ borderRadius: 2.5 }}>
                {flagNotice}
              </Alert>
            )}

            {(stage.previewQuestions || []).length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-center justify-between gap-3">
                <p className="text-sm text-amber-800">Chặng này chưa có câu khởi động riêng — bạn có thể chuyển thẳng sang pha Learn.</p>
                <button
                  type="button"
                  onClick={handleSubmitPreview}
                  disabled={previewBusy}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Sang Pha Learn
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
                    className={`rounded-2xl border p-4 space-y-3 cursor-grab active:cursor-grabbing transition-colors ${
                      showReview
                        ? fb.isCorrect
                          ? 'border-emerald-300/90 bg-emerald-50/25'
                          : 'border-rose-300/90 bg-rose-50/25'
                        : 'border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <PassageContextBox
                      title={q.passageTitle}
                      content={q.passageContent}
                      imageUrl={q.passageImageUrl}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <legend className="text-[13.5px] font-semibold text-slate-900 leading-relaxed">
                        <span className="inline-block mr-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700">
                          Câu {q.questionOrder}
                        </span>
                        <MathText text={q.content} />
                      </legend>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                        {showReview && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              fb.isCorrect
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {fb.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            <span>{fb.isCorrect ? 'Đúng' : 'Sai'}</span>
                          </span>
                        )}
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          {BLOOM_LABELS[q.difficultyLevel] || 'Thông hiểu'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFlagTarget({ mode: 'preview', question: q })}
                          title="Báo lỗi câu hỏi & đổi câu mới"
                          className="rounded-md p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt) => {
                        const checked = previewAnswers[q.questionId] === opt.optionId;
                        const { isRightOpt, isWrongSelected, isActivePick } = resolveOptionReviewState({
                          optionId: opt.optionId,
                          selectedOption: chosenPreview,
                          correctOption: fb?.correctOption,
                          showResult: showReview,
                          isQuestionCorrect: fb?.isCorrect,
                        });
                        return (
                          <label
                            key={opt.optionId}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] transition-all ${
                              showReview ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              isRightOpt
                                ? 'border-emerald-500 bg-emerald-50/80 font-semibold text-emerald-950'
                                : isWrongSelected
                                  ? 'border-rose-400 bg-rose-50/80 font-semibold text-rose-950'
                                  : isActivePick
                                    ? 'border-blue-500 bg-blue-50/60 font-semibold text-slate-900'
                                    : 'border-slate-200/90 bg-slate-50/40 hover:bg-white hover:border-slate-300 text-slate-700'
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
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5 ${
                                isRightOpt
                                  ? 'bg-emerald-600 text-white'
                                  : isWrongSelected
                                    ? 'bg-rose-600 text-white'
                                    : isActivePick
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-white border border-slate-200 text-slate-600'
                              }`}
                            >
                              {opt.optionId}
                            </span>
                            <span className="flex-1 min-w-0 leading-relaxed pt-0.5">
                              <MathText text={opt.content} />
                              {isRightOpt && (
                                <span className="ml-1.5 text-[11px] font-bold text-emerald-700">✓ Đúng</span>
                              )}
                              {isWrongSelected && (
                                <span className="ml-1.5 text-[11px] font-bold text-rose-600">✗ Đã chọn</span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {showReview && fb?.explanation && (
                      <div className="rounded-xl border border-indigo-200/80 bg-white/95 p-3 text-xs text-slate-700 space-y-1">
                        <div className="font-extrabold text-indigo-700">Lời giải chi tiết:</div>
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
                      className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-indigo-500/20 transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                    >
                      <span>Chuyển nhanh sang Lý thuyết</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : !previewResult ? (
                    <button
                      type="button"
                      onClick={handleSubmitPreview}
                      disabled={previewBusy || (stage.previewQuestions || []).some((q) => !previewAnswers[q.questionId])}
                      className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 px-6 py-3 text-sm font-extrabold text-white shadow-md cursor-pointer"
                    >
                      <span>{previewBusy ? 'Đang chấm bài khởi động...' : 'Nộp bài khởi động'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>

                {/* Kết quả bài khởi động */}
                {previewResult && (
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2.25,
                      borderRadius: 3,
                      borderColor: 'success.light',
                      bgcolor: 'rgba(16,185,129,0.05)',
                    }}
                  >
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'success.dark' }}>
                          Hoàn thành bài khởi động: Đúng {previewResult.totalCorrect}/{previewResult.totalQuestions} câu
                        </Typography>
                      </Stack>
                      <Button
                        variant="contained"
                        color="primary"
                        endIcon={<ArrowRight size={16} />}
                        onClick={() => {
                          setHoldPreviewReview(false);
                          setSelectedTab('LEARN');
                        }}
                      >
                        Tiếp tục sang Lý thuyết
                      </Button>
                    </Stack>
                  </Paper>
                )}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE L: LEARN (OPTIONAL THEORY AND VIDEO)        */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'LEARN' && (
          <div className="space-y-5">

            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h3 className="text-[13px] font-extrabold text-slate-900">Lý thuyết trọng tâm &amp; Phương pháp giải</h3>
                {hasAnyVideo && (
                  <span className="text-[11.5px] text-slate-500">
                    Xem bài giảng hoặc chuyển sang Luyện tập bất cứ lúc nào
                  </span>
                )}
              </div>
            </div>

            {/* Video Player if real videoUrl exists */}
            {hasAnyVideo && (
              <div className="rounded-2xl border border-slate-200 bg-slate-950 overflow-hidden">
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

            {/* 3-Tab Studio cho Pha Learn: Lý Thuyết | Ví Dụ Mẫu & Lời Giải | Bẫy Đề Thi V-ACT */}
            {(() => {
              const primaryContent = materials.length > 0
                ? materials.map((m) => m.content || '').filter(Boolean).join('\n\n')
                : '';
              const sec = splitLearnSections(primaryContent);
              const hasStructuredTabs = Boolean(sec.examples || sec.traps);

              return (
                <div className="space-y-4">
                  {/* Thanh 3 Tab Học Tập */}
                  <div className="flex items-center gap-2 flex-wrap bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200">
                    {[
                      { id: 'theory', label: '1. Lý Thuyết & Công Thức', hasData: Boolean(sec.theory) },
                      { id: 'examples', label: '2. Ví Dụ Mẫu & Lời Giải', hasData: Boolean(sec.examples) },
                      { id: 'traps', label: '3. Bẫy Đề Thi V-ACT & Lưu Ý', hasData: Boolean(sec.traps) }
                    ].map((tab) => {
                      const active = learnSubTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setLearnSubTab(tab.id)}
                          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            active
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'bg-transparent text-slate-600 hover:bg-white hover:text-slate-900'
                          }`}
                        >
                          <span>{tab.label}</span>
                          {tab.hasData && !active && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!primaryContent ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
                      Chuyên đề <strong>{cleanPatternTitle(detail?.skillName || node.skillName)}</strong> chưa có bài đọc riêng trong bảng Materials. Bạn có thể bấm nút bên dưới để chuyển sang pha Luyện tập thích ứng APPLY ngay.
                    </div>
                  ) : (
                    <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                          <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
                            {learnSubTab === 'theory'
                              ? `Lý thuyết & Công thức: ${cleanPatternTitle(detail?.skillName || node.skillName)}`
                              : learnSubTab === 'examples'
                                ? `Ví dụ mẫu & Lời giải chi tiết: ${cleanPatternTitle(detail?.skillName || node.skillName)}`
                                : `Lưu ý sư phạm & Bẫy đề thi ĐGNL V-ACT`}
                          </h4>
                        </div>

                      </div>

                      <div className="overflow-x-hidden break-words">
                        {learnSubTab === 'theory' && (
                          <StructuredTheoryRenderer content={hasStructuredTabs ? (sec.theory || primaryContent) : primaryContent} />
                        )}

                        {learnSubTab === 'examples' && (
                          sec.examples ? (
                            <StructuredTheoryRenderer content={sec.examples} />
                          ) : (
                            <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                              Chuyên đề này chưa có mục Ví dụ mẫu riêng trong học liệu. Bạn có thể xem ở tab <strong>1. Lý Thuyết &amp; Công Thức</strong> hoặc chuyển sang phần <strong>Luyện tập</strong>.
                            </Alert>
                          )
                        )}

                        {learnSubTab === 'traps' && (
                          sec.traps ? (
                            <StructuredTheoryRenderer content={sec.traps} />
                          ) : (
                            <Alert severity="info" sx={{ borderRadius: 2.5 }}>
                              Chuyên đề này chưa có mục Bẫy đề thi riêng trong học liệu.
                            </Alert>
                          )
                        )}
                      </div>

                      {/* Quick Next Sub-tab Button */}
                      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                        {learnSubTab !== 'theory' ? (
                          <button
                            type="button"
                            onClick={() => setLearnSubTab(learnSubTab === 'traps' ? 'examples' : 'theory')}
                            className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            ← Phần trước
                          </button>
                        ) : <div />}

                        {learnSubTab !== 'traps' && (
                          <button
                            type="button"
                            onClick={() => setLearnSubTab(learnSubTab === 'theory' ? 'examples' : 'traps')}
                            className="px-4 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-black cursor-pointer"
                          >
                            {learnSubTab === 'theory' ? 'Xem Ví Dụ Mẫu & Lời Giải →' : 'Xem Bẫy Đề Thi V-ACT →'}
                          </button>
                        )}
                      </div>
                    </article>
                  )}
                </div>
              );
            })()}

            {learnMessage && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-800">
                {learnMessage}
              </div>
            )}

            {!remedialRequired && (<div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              {stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED' ? (
                <>
                  <span className="text-xs font-semibold text-emerald-700">
                    Bạn đã hoàn thành phần Lý thuyết của chặng này.
                  </span>
                  <button
                    type="button"
                    disabled={learnBusy}
                    onClick={() => reportLearnProgress(80, 100)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/20 transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  >
                    <span>Chuyển nhanh sang Luyện tập</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <span className="text-xs text-slate-500">
                    Bấm Sang Luyện Tập khi bạn muốn bắt đầu làm bài.
                  </span>
                  <button
                    type="button"
                    disabled={learnBusy}
                    onClick={() => reportLearnProgress(80, 100)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 px-6 py-3 text-sm font-extrabold text-white shadow-md cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>{learnBusy ? 'Đang mở luyện tập...' : 'Sang Luyện Tập'}</span>
                  </button>
                </>
              )}
            </div>)}
          </div>
        )}

        {/* =============================================================== */}
        {/* BR-03 REMEDIAL INTERVENTION PANEL (3 CONSECUTIVE WRONG)          */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && stage.status === 'REMEDIAL_REQUIRED' && (
          <div ref={remedialPanelRef} className="space-y-5 scroll-mt-24">
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <span>Gói Bổ Trợ Nền Tảng (khi sai 3 câu liên tiếp)</span>
              </div>
              <p className="text-xs text-amber-800">
                {remedialPkg?.instruction || 'Hãy xem lại tóm tắt công thức nền tảng và hoàn thành 3 câu hỏi cơ bản dưới đây để khôi phục pha Luyện tập thích ứng APPLY.'}
              </p>
              {remedialPkg?.summaryFormula && (
                <div className="mt-2 rounded-xl bg-white border border-amber-200 p-3.5 text-xs text-slate-700 whitespace-pre-wrap">
                  <MathText text={remedialPkg.summaryFormula} />
                </div>
              )}
            </div>

            {!remedialBusy && (!remedialPkg?.questions?.length || remedialError) && (
              <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                <p className="text-sm text-amber-900">{remedialError || 'Chưa tải được câu hỏi bổ trợ. Bấm tải lại để tiếp tục.'}</p>
                <button type="button" onClick={() => loadRemedialPackage(stage.stageProgressId)} className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white cursor-pointer">
                  Tải lại câu hỏi bổ trợ
                </button>
              </div>
            )}
            {remedialPkg?.questions?.length > 0 && (
              <button type="button" onClick={() => remedialQuestionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900 cursor-pointer">
                Đến phần câu hỏi bổ trợ ↓
              </button>
            )}
            <div ref={remedialQuestionsRef} className="scroll-mt-24" />

            {remedialBusy && !remedialPkg && (
              <div className="py-6 text-center text-sm text-slate-500">Đang tải gói cứu trợ phụ đạo...</div>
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
                className={`rounded-2xl border p-4 space-y-3 ${
                  showRemReview
                    ? remFb.isCorrect
                      ? 'border-emerald-300 bg-emerald-50/35'
                      : 'border-rose-300 bg-rose-50/35'
                    : 'border-amber-200 bg-white'
                }`}
              >
                <PassageContextBox
                  title={q.passageTitle}
                  content={q.passageContent}
                  imageUrl={q.passageImageUrl}
                />
                <div className="flex items-start justify-between gap-2">
                  <legend className="text-sm font-bold text-slate-900">
                    <span className="text-amber-700 mr-1.5">Câu cứu trợ {q.questionOrder}.</span>
                    <MathText text={q.content} />
                  </legend>
                  {showRemReview && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold shrink-0 ${
                        remFb.isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-rose-300 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {remFb.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      <span>{remFb.isCorrect ? 'Trả lời đúng' : 'Trả lời sai'}</span>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                    return (
                      <label
                        key={optKey}
                        className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
                          showRemReview ? 'cursor-default' : 'cursor-pointer'
                        } ${
                          isRightOpt
                            ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950'
                            : isWrongSelected
                              ? 'border-rose-500 bg-rose-50 font-semibold text-rose-950'
                              : isActivePick
                                ? 'border-amber-500 bg-amber-50 font-semibold'
                                : 'border-slate-200 bg-white hover:border-amber-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`rem-${q.questionId}`}
                          value={optKey}
                          checked={remedialAnswers[q.questionId] === optKey}
                          disabled={Boolean(remedialResult)}
                          onChange={() => setRemedialAnswers((prev) => ({ ...prev, [q.questionId]: optKey }))}
                          className={`mt-1 ${
                            isRightOpt ? 'accent-emerald-600' : isWrongSelected ? 'accent-rose-600' : 'accent-amber-600'
                          }`}
                        />
                        <span className="flex-1 min-w-0 leading-relaxed">
                          <strong>{optKey}.</strong> <MathText text={optText} />
                          {isRightOpt && (
                            <span className="ml-1.5 text-xs font-extrabold text-emerald-700">(Đáp án đúng)</span>
                          )}
                          {isWrongSelected && (
                            <span className="ml-1.5 text-xs font-extrabold text-rose-700">(Bạn đã chọn)</span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {showRemReview && remFb?.explanation && (
                  <div className="rounded-xl border border-indigo-200/80 bg-white/95 p-3 text-xs text-slate-700 space-y-1">
                    <div className="font-extrabold text-indigo-700">Lời giải chi tiết:</div>
                    <div className="leading-relaxed">
                      <MathText text={remFb.explanation} />
                    </div>
                  </div>
                )}
              </fieldset>
              );
            })}

            {remedialResult && (
              <div className={`rounded-2xl border p-4 text-sm flex flex-wrap items-center justify-between gap-3 ${
                remedialPassed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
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
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white cursor-pointer shrink-0"
                  >
                    <span>Quay Lại Pha Luyện Tập APPLY</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => loadRemedialPackage(stage.stageProgressId)}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-extrabold text-white cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tải Đợt Biến Thể Cứu Trợ Mới</span>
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
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 px-6 py-3 text-sm font-extrabold text-white cursor-pointer"
                >
                  <span>{remedialBusy ? 'Đang chấm gói cứu trợ...' : 'Nộp Gói Cứu Trợ BR-03'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE A: APPLY (REAL ZPD QUESTION SELECTOR + BKT ENGINE)         */}
        {/* =============================================================== */}
        {!loading && !tuitionBlocked && stage && visibleTab === 'APPLY' && stage.status !== 'REMEDIAL_REQUIRED' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h3 className="text-[13px] font-extrabold text-slate-900">Luyện tập thích ứng</h3>
                <span className="text-[11.5px] text-slate-500">
                  Đạt thành thạo <strong className="text-slate-700">85%</strong> để hoàn thành và chuyển sang Tổng kết
                </span>
              </div>
              {currentQuestion && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold text-[10.5px]">
                    {BLOOM_LABELS[currentQuestion.difficultyLevel] || 'Thông hiểu'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFlagTarget({ mode: 'apply', question: currentQuestion })}
                    title="Báo lỗi câu hỏi & đổi câu mới"
                    className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {flagNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
                {flagNotice}
              </div>
            )}

            {applyBusy && !currentQuestion && (
              <div className="py-10 text-center text-sm text-slate-500">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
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
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs cursor-grab active:cursor-grabbing"
              >
                <PassageContextBox
                  title={currentQuestion.passageTitle}
                  content={currentQuestion.passageContent}
                  imageUrl={currentQuestion.passageImageUrl}
                />
                <div className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                  <MathText text={currentQuestion.content} />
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

                    let cardStyle = 'border-slate-200 bg-slate-50/50 hover:border-blue-400 text-slate-800';
                    if (isRightOpt) cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                    else if (isWrongSelected) cardStyle = 'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                    else if (isActivePick) cardStyle = 'border-blue-600 bg-blue-50 text-blue-950 font-bold';

                    return (
                      <button
                        key={opt.optionId}
                        type="button"
                        disabled={showResult || applyBusy}
                        onClick={() => setSelectedOption(opt.optionId)}
                        className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default ${cardStyle}`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                          isRightOpt ? 'bg-emerald-600 text-white' : isWrongSelected ? 'bg-rose-600 text-white' : isActivePick ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
                        }`}>
                          {opt.optionId}
                        </span>
                        <span className="flex-1 min-w-0 leading-relaxed">
                          <MathText text={opt.content} />
                          {isRightOpt && (
                            <span className="ml-1.5 text-xs font-extrabold text-emerald-700">(Đáp án đúng)</span>
                          )}
                          {isWrongSelected && (
                            <span className="ml-1.5 text-xs font-extrabold text-rose-700">(Bạn đã chọn)</span>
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
                      className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 px-6 py-3 text-sm font-extrabold text-white shadow-md cursor-pointer"
                    >
                      <span>{applyBusy ? 'Đang chấm đáp án...' : 'Kiểm Tra Đáp Án'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className={`rounded-2xl border p-4 space-y-3 ${
                    answerFeedback.isCorrect ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-sm font-black ${answerFeedback.isCorrect ? 'text-emerald-800' : 'text-rose-800'}`}>
                        {answerFeedback.isCorrect ? '✓ Chính xác!' : '✗ Chưa chính xác'}
                      </span>
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
                        Mức độ nắm vững: {(answerFeedback.priorPlt * 100).toFixed(0)}% → <strong>{(answerFeedback.posteriorPlt * 100).toFixed(0)}%</strong>
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{answerFeedback.feedbackMessage}</p>
                    {answerFeedback.explanation && (
                      <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1">
                        <div className="font-extrabold text-indigo-700">Lời giải chi tiết:</div>
                        <div className="leading-relaxed whitespace-pre-wrap">
                          <MathText text={answerFeedback.explanation} />
                        </div>
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAfterApplyFeedback}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        <span>
                          {answerFeedback.isRemedialTriggered
                            ? 'Vào Gói Bổ Trợ Nền Tảng'
                            : answerFeedback.isMasteryAchieved
                            ? 'Chuyển Sang Tổng Kết Chặng'
                            : 'Câu Hỏi Tiếp Theo'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!applyBusy && !currentQuestion && !applyFinishedMsg && (stage.status === 'COMPLETED' || node.status === 'COMPLETED' || node.assessmentStatus === 'MASTERED') && (
              <Alert
                severity="info"
                sx={{ borderRadius: 3 }}
                action={
                  <Button
                    color="primary"
                    variant="contained"
                    size="small"
                    onClick={() => loadNextAdaptiveQuestion(stage.stageProgressId)}
                  >
                    Luyện ôn thêm câu hỏi
                  </Button>
                }
              >
                Bạn đã hoàn thành mục tiêu luyện tập của chặng này. Bạn có thể bấm <strong>Luyện ôn thêm câu hỏi</strong> bất cứ lúc nào để củng cố lại kiến thức.
              </Alert>
            )}

            {!applyBusy && !currentQuestion && applyFinishedMsg && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 space-y-3">
                <p className="text-sm font-bold text-indigo-950">{applyFinishedMsg}</p>
                {stage.currentStep !== 'REFLECT' && (
                  <button
                    type="button"
                    onClick={() => loadNextAdaptiveQuestion(stage.stageProgressId)}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Tải lại trạng thái
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* PHASE R: REFLECT & COMPLETE NODE (UNLOCK NEXT NODE ON ROADMAP)   */}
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
                <div className="rounded-3xl border border-emerald-200/80 bg-white shadow-sm overflow-hidden">
                  {/* Celebratory Hero Banner */}
                  <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 px-6 py-7 sm:px-8 sm:py-8 text-white">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-10 -bottom-16 w-48 h-48 rounded-full bg-emerald-300/20 blur-2xl"
                    />

                    <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shadow-md">
                            <Award className="w-7 h-7 text-amber-300" />
                          </div>
                          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-400 border-2 border-emerald-700 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-emerald-950" />
                          </span>
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-emerald-50">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            <span>Hoàn thành trọn vẹn chu trình P-L-A-R</span>
                          </div>
                          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                            Xuất sắc! Chặng #{node?.stepOrder || ''} đã hoàn tất
                          </h3>
                          <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl leading-relaxed">
                            {reflectResult?.message || 'Kết quả học tập của bạn đã được ghi nhận vào hồ sơ năng lực và chặng kế tiếp trên lộ trình đã sẵn sàng.'}
                          </p>
                        </div>
                      </div>

                      {/* Circular Mastery Gauge */}
                      <div className="flex items-center gap-3.5 rounded-2xl bg-white/12 backdrop-blur-xs border border-white/20 px-4 py-3 self-start sm:self-center shrink-0">
                        <div className="relative w-16 h-16 flex items-center justify-center">
                          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                            <circle
                              cx="32"
                              cy="32"
                              r={ringRadius}
                              fill="none"
                              stroke="rgba(255,255,255,0.22)"
                              strokeWidth="5.5"
                            />
                            <circle
                              cx="32"
                              cy="32"
                              r={ringRadius}
                              fill="none"
                              stroke="#6ee7b7"
                              strokeWidth="5.5"
                              strokeLinecap="round"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={ringOffset}
                            />
                          </svg>
                          <span className="absolute text-base font-black tabular-nums text-white">
                            {finalPct}%
                          </span>
                        </div>
                        <div className="text-left">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                            Độ thành thạo
                          </div>
                          <div className="text-xs font-extrabold text-amber-200 mt-0.5">
                            Vượt mục tiêu 85%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Body: Stats Strip + Saved Reflection Notes */}
                  <div className="p-5 sm:p-6 space-y-5 bg-gradient-to-b from-slate-50/60 to-white">
                    {/* 3 Achievement Metric Pills */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 flex items-center gap-3 shadow-2xs">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-500">Chu trình P-L-A-R</div>
                          <div className="text-sm font-black text-slate-900">4/4 Pha hoàn tất</div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 flex items-center gap-3 shadow-2xs">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                          <Star className="w-5 h-5 fill-amber-400" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-500">Mức độ tự tin</div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-black text-slate-900">{savedRating}/5 sao</span>
                            <span className="text-[11px] font-semibold text-amber-700 truncate">
                              • {CONFIDENCE_LABELS[savedRating] || 'Tự tin'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 flex items-center gap-3 shadow-2xs">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Target className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-500">Trạng thái lộ trình</div>
                          <div className="text-sm font-black text-blue-700 truncate">
                            {reflectResult?.nextUnlockedNodeId ? 'Đã mở khóa chặng kế tiếp' : 'Đã lưu vào hồ sơ'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Saved Reflection Journal Card */}
                    {(savedSummary || savedMistakes) && (
                      <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
                        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-100">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                            Nhật ký phản tư của bạn
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã lưu hồ sơ
                          </span>
                        </div>

                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5 font-extrabold text-slate-700">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Kiến thức cốt lõi rút ra
                            </div>
                            {summaryChips.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {summaryChips.map((chip, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50/90 border border-emerald-200/80 px-2.5 py-1 text-xs font-semibold text-emerald-900"
                                  >
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                    <span>{chip}</span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-slate-400 italic">Chưa ghi chú thêm</p>
                            )}
                          </div>

                          <div className="space-y-2 md:border-l md:border-slate-100 md:pl-4">
                            <div className="flex items-center gap-1.5 font-extrabold text-slate-700">
                              <span className="w-2 h-2 rounded-full bg-amber-500" />
                              Bẫy / Lỗi sai cần tránh
                            </div>
                            {savedMistakes ? (
                              <p className="rounded-xl bg-amber-50/70 border border-amber-200/70 px-3 py-2 text-slate-800 leading-relaxed">
                                {savedMistakes}
                              </p>
                            ) : (
                              <p className="text-slate-400 italic">Không có ghi chú lỗi sai</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      {onBackToMap ? (
                        <button
                          type="button"
                          onClick={onBackToMap}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 cursor-pointer transition-colors"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Quay lại Lộ trình</span>
                        </button>
                      ) : <div />}

                      {resolvedNextNodeId && onSelectNextNode && (
                        <button
                          type="button"
                          onClick={() => onSelectNextNode(resolvedNextNodeId)}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-6 py-3 text-sm font-extrabold text-white shadow-md hover:shadow-lg cursor-pointer transition-all"
                        >
                          <span>
                            {nextNode?.stepOrder
                              ? `Sang Chặng Kế Tiếp (Chặng #${nextNode.stepOrder})`
                              : 'Chuyển Sang Chặng Kế Tiếp Đã Mở Khóa'}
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
                  className="rounded-3xl border border-emerald-200/90 bg-white shadow-xs overflow-hidden"
                >
                  {/* Header Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-white border-b border-emerald-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
                            Pha R • Reflect
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            Vượt mục tiêu 85%
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 mt-0.5">
                          Phản Tư Nhận Thức &amp; Mở Khóa Chặng Kế Tiếp
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-2xl bg-white border border-emerald-200 px-3.5 py-2 shadow-2xs">
                      <span className="text-[11px] font-bold text-slate-500">Thành thạo</span>
                      <span className="text-lg font-black text-emerald-600 tabular-nums leading-none">
                        {masteryPct}%
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Confidence Rating Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5">
                      <div>
                        <div className="text-xs font-extrabold text-slate-800">
                          Mức độ tự tin của bạn với dạng bài này
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Hệ thống dùng mức tự tin để gợi ý tần suất ôn tập lại phù hợp
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setConfidenceRating(star)}
                            className={`p-2 rounded-xl border transition-all cursor-pointer ${
                              star <= confidenceRating
                                ? 'border-amber-300 bg-amber-50 text-amber-500 shadow-2xs scale-105'
                                : 'border-slate-200 bg-white text-slate-300 hover:border-amber-200 hover:text-amber-300'
                            }`}
                            aria-label={`${star} sao`}
                          >
                            <Star className={`w-4 h-4 ${star <= confidenceRating ? 'fill-amber-400' : ''}`} />
                          </button>
                        ))}
                        <span className="ml-2 inline-flex items-center rounded-lg bg-amber-50 border border-amber-200/80 px-2.5 py-1 text-xs font-extrabold text-amber-800 whitespace-nowrap">
                          {confidenceRating}/5 • {CONFIDENCE_LABELS[confidenceRating]}
                        </span>
                      </div>
                    </div>

                    {/* Quick Tags */}
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-slate-700">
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
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                isPicked
                                  ? 'border-emerald-500 bg-emerald-600 text-white shadow-2xs'
                                  : 'border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800'
                              }`}
                            >
                              {isPicked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span>+</span>}
                              <span>{tag}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Two-Column Reflection Notes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Kiến thức cốt lõi em rút ra được
                        </span>
                        <textarea
                          rows={3}
                          value={learnedSummary}
                          onChange={(e) => setLearnedSummary(e.target.value)}
                          placeholder={reflectPreset.summaryPlaceholder}
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:outline-none transition-all resize-none"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          Bẫy / Lỗi sai cần tránh lần sau
                        </span>
                        <textarea
                          rows={3}
                          value={mistakeNotes}
                          onChange={(e) => setMistakeNotes(e.target.value)}
                          placeholder={reflectPreset.mistakePlaceholder}
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-100 focus:outline-none transition-all resize-none"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Footer CTA Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-slate-50/90 border-t border-slate-100">
                    <span className="text-xs text-slate-500">
                      Nhật ký được lưu vào hồ sơ năng lực &amp; tự động mở khóa chặng kế tiếp.
                    </span>
                    <button
                      type="submit"
                      disabled={reflectBusy}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm cursor-pointer transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{reflectBusy ? 'Đang lưu & mở khóa...' : 'Hoàn Thành Chặng & Mở Khóa Chặng Kế Tiếp'}</span>
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        )}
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
