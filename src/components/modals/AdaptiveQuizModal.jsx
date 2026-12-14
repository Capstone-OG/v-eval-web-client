import React, { useState, useEffect, useMemo } from 'react';
import {
  Check,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  X,
  AlertCircle,
  Bot,
  RefreshCw,
  Play,
  Award,
  Sparkles,
  BookOpen,
  Flag,
  Clock,
  Layers,
  SlidersHorizontal,
  Flame
} from 'lucide-react';
import MathText from '../common/MathText';
import ExamRichContent from '../curriculum/ExamRichContent';
import MathScratchpadButton from '../common/MathScratchpadButton';
import FlagQuestionModal from '../common/FlagQuestionModal';
import AttemptAnswerReviewList from '../common/AttemptAnswerReviewList';
import { AnswerLetterCircle } from '../student/StationeryDoodles';
import { ExamRoomBody, ExamSubmitConfirmation } from '../diagnostic/ExamRoom';
import { addFlaggedQuestion, getFlaggedQuestionIdSet } from '../../utils/questionFlagStore';
import { practiceService } from '../../services/practiceService';
import { contentService } from '../../services/contentService';
import apiClient from '../../services/apiClient';
import { resolveExamMediaUrl } from '../../utils/examParserUtils';
import { toast } from '../../context/ToastContext';

const CORE_SUBJECTS = [
  { code: 'MATH', label: 'Toán học', dot: 'bg-indigo-500' },
  { code: 'PHYS', label: 'Vật lí', dot: 'bg-sky-500' },
  { code: 'CHEM', label: 'Hóa học', dot: 'bg-emerald-500' },
  { code: 'BIO', label: 'Sinh học', dot: 'bg-lime-500' },
  { code: 'LIT', label: 'Ngữ văn', dot: 'bg-rose-500' },
  { code: 'ENG', label: 'Tiếng Anh', dot: 'bg-violet-500' },
  { code: 'HIST', label: 'Lịch sử', dot: 'bg-amber-500' },
  { code: 'GEO', label: 'Địa lí', dot: 'bg-teal-500' }
];

const SUBJECT_LABEL_MAP = CORE_SUBJECTS.reduce((acc, item) => {
  acc[item.code] = item.label;
  return acc;
}, { ALL: 'Tổng hợp 8 môn V-ACT' });

const DIFFICULTY_OPTIONS = [
  { value: 0, label: 'Thích ứng (ZPD)', desc: 'Tự động cân bằng độ khó' },
  { value: 1, label: 'Nhận biết', desc: 'Củng cố nền tảng' },
  { value: 2, label: 'Thông hiểu', desc: 'Hiểu bản chất & công thức' },
  { value: 3, label: 'Vận dụng', desc: 'Bài tập chuẩn đề ĐGNL' },
  { value: 4, label: 'Vận dụng cao', desc: 'Câu hỏi phân loại 900+' }
];

const BLOOM_BADGE = {
  1: { label: 'Nhận biết', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  2: { label: 'Thông hiểu', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  3: { label: 'Vận dụng', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  4: { label: 'Vận dụng cao', cls: 'bg-violet-50 text-violet-700 border-violet-200' }
};

const COUNT_PRESETS = [5, 10, 15, 20, 30, 45, 60];
const MAX_QUESTIONS = 60;
const MIN_QUESTIONS = 5;

function detectSubjectCode(text = '') {
  const s = String(text || '').toLowerCase();
  if (s.includes('toán') || s.includes('math')) return 'MATH';
  if (s.includes('vật lí') || s.includes('vật lý') || s.includes('phys')) return 'PHYS';
  if (s.includes('hóa') || s.includes('hoá') || s.includes('chem')) return 'CHEM';
  if (s.includes('sinh') || s.includes('bio')) return 'BIO';
  if (s.includes('ngữ văn') || s.includes('văn học') || s.includes('tiếng việt') || s.includes('lit')) return 'LIT';
  if (s.includes('tiếng anh') || s.includes('english') || s.includes('eng')) return 'ENG';
  if (s.includes('lịch sử') || s.includes('hist')) return 'HIST';
  if (s.includes('địa lí') || s.includes('địa lý') || s.includes('geo')) return 'GEO';
  return 'OTHER';
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function AdaptiveQuizModal({ isOpen, isEmbedded = false, onClose, onOpenAiTutorWithContext }) {
  const [stage, setStage] = useState('setup'); // 'setup' | 'practice' | 'summary'
  const [setupMode, setSetupMode] = useState('random'); // 'random' | 'preset'
  const [curriculumPatterns, setCurriculumPatterns] = useState([]);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);

  // Preset exams state (published non-diagnostic exams from Content Service)
  const [presetExams, setPresetExams] = useState([]);
  const [loadingPresetExams, setLoadingPresetExams] = useState(false);
  const [presetSearch, setPresetSearch] = useState('');
  const [presetCategory, setPresetCategory] = useState('ALL'); // 'ALL' | 'SUBJECT_PRACTICE' | 'TOPICAL_PRACTICE' | 'FULL_MOCK'
  const [presetSubject, setPresetSubject] = useState('ALL');
  const [presetLength, setPresetLength] = useState('ALL'); // 'ALL' | 'SHORT' | 'MEDIUM' | 'LONG'
  const [presetSort, setPresetSort] = useState('default'); // 'default' | 'asc' | 'desc'
  const [startingExamId, setStartingExamId] = useState(null);

  // Preset Exam Room (ExamRoom layout without fullscreen / proctoring)
  const [presetSession, setPresetSession] = useState(null); // { examId, title, durationMinutes, questions }
  const [presetAnswers, setPresetAnswers] = useState({});
  const [presetFlagged, setPresetFlagged] = useState({});
  const [presetIndex, setPresetIndex] = useState(0);
  const [presetTimeSpent, setPresetTimeSpent] = useState({});
  const [presetElapsedSec, setPresetElapsedSec] = useState(0);
  const [presetConfirmSubmit, setPresetConfirmSubmit] = useState(false);
  const [presetResult, setPresetResult] = useState(null);
  const [presetReportQ, setPresetReportQ] = useState(null);
  const [presetReported, setPresetReported] = useState({});

  // Setup filters: empty array = ALL 8 subjects; non-empty = multi-selected subject codes
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState(0);
  const [questionCount, setQuestionCount] = useState(20);

  // Practice state
  const [bktMastery, setBktMastery] = useState(0.5);
  const [consecutiveCorrect, setConsecutiveCorrect] = useState(0);
  const [consecutiveWrong, setConsecutiveWrong] = useState(0);
  const [remedialNodeActive, setRemedialNodeActive] = useState(false);

  const [quizItems, setQuizItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [itemIndex, setItemIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [answerHistory, setAnswerHistory] = useState({});
  const [extraQuestionPool, setExtraQuestionPool] = useState([]);
  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [flagBusy, setFlagBusy] = useState(false);
  const [flagNotice, setFlagNotice] = useState('');

  // Load real curriculum pattern pool once
  useEffect(() => {
    if (!isOpen && !isEmbedded) return;
    setStage('setup');
    setLoadError('');
    if (curriculumPatterns.length > 0) return;

    let mounted = true;
    setLoadingCurriculum(true);
    contentService
      .getCurriculum()
      .then((res) => {
        if (!mounted) return;
        const domains = Array.isArray(res) ? res : (res?.domains || res?.data || []);
        const patterns = [];
        const seen = new Set();

        domains.forEach((dom) => {
          const domTitle = dom.title || dom.name || '';
          (dom.chapters || []).forEach((ch) => {
            const chName = ch.name || '';
            const subFromCh = detectSubjectCode(`${chName} ${domTitle}`);
            (ch.lessons || []).forEach((les) => {
              (les.patterns || []).forEach((pat) => {
                const sid = pat.patternId || pat.skillId || pat.id;
                if (!sid || seen.has(String(sid))) return;
                seen.add(String(sid));
                const sub = subFromCh !== 'OTHER'
                  ? subFromCh
                  : detectSubjectCode(`${les.name || ''} ${pat.name || ''} ${domTitle}`);
                patterns.push({
                  skillId: String(sid),
                  name: pat.name || 'Chuyên đề GDPT 2018',
                  lessonName: les.name || '',
                  chapterName: chName,
                  subjectCode: sub,
                  questionCount: Number(pat.questionBankCount || 0)
                });
              });
            });
          });
        });

        setCurriculumPatterns(patterns);
      })
      .catch(() => {
        if (mounted) setCurriculumPatterns([]);
      })
      .finally(() => {
        if (mounted) setLoadingCurriculum(false);
      });

    return () => {
      mounted = false;
    };
  }, [isOpen, isEmbedded]);

  // Load published preset practice exams when user switches to 'preset' tab
  useEffect(() => {
    if ((!isOpen && !isEmbedded) || setupMode !== 'preset' || presetExams.length > 0) return;
    let mounted = true;
    setLoadingPresetExams(true);
    contentService
      .getMockExams()
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res) ? res : (res?.data || []);
        const published = list.filter((e) => {
          const cat = String(e.examCategory || '').toUpperCase();
          return e.isPublished === true && cat !== 'DIAGNOSTIC';
        });
        setPresetExams(published);
      })
      .catch(() => {
        if (mounted) setPresetExams([]);
      })
      .finally(() => {
        if (mounted) setLoadingPresetExams(false);
      });
    return () => {
      mounted = false;
    };
  }, [isOpen, isEmbedded, setupMode, presetExams.length]);

  const resolvePresetSubject = (exam) => {
    const raw = String(exam?.subjectCode || '').trim().toUpperCase();
    if (raw === 'VIET' || raw === 'LIT') return 'LIT';
    if (raw === 'ENGL' || raw === 'ENG') return 'ENG';
    if (raw === 'BIOL' || raw === 'BIO') return 'BIO';
    if (['MATH', 'PHYS', 'CHEM', 'HIST', 'GEO'].includes(raw)) return raw;
    const detected = detectSubjectCode(exam?.title || '');
    return detected !== 'OTHER' ? detected : 'GENERAL';
  };

  const presetCategoryCounts = useMemo(() => {
    const counts = { ALL: presetExams.length, SUBJECT_PRACTICE: 0, TOPICAL_PRACTICE: 0, FULL_MOCK: 0 };
    presetExams.forEach((e) => {
      const cat = String(e.examCategory || '').toUpperCase();
      if (counts[cat] !== undefined) counts[cat] += 1;
    });
    return counts;
  }, [presetExams]);

  const presetSubjectCounts = useMemo(() => {
    const map = {};
    presetExams.forEach((e) => {
      const code = resolvePresetSubject(e);
      map[code] = (map[code] || 0) + 1;
    });
    return map;
  }, [presetExams]);

  const filteredPresetExams = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    const list = presetExams.filter((e) => {
      if (presetCategory !== 'ALL' && String(e.examCategory || '').toUpperCase() !== presetCategory) {
        return false;
      }
      if (presetSubject !== 'ALL' && resolvePresetSubject(e) !== presetSubject) {
        return false;
      }
      const n = Number(e.totalQuestions || 0);
      if (presetLength === 'SHORT' && n > 15) return false;
      if (presetLength === 'MEDIUM' && (n <= 15 || n > 50)) return false;
      if (presetLength === 'LONG' && n <= 50) return false;
      if (!q) return true;
      const subLabel = SUBJECT_LABEL_MAP[resolvePresetSubject(e)] || '';
      return (
        String(e.title || '').toLowerCase().includes(q) ||
        String(e.subjectCode || '').toLowerCase().includes(q) ||
        subLabel.toLowerCase().includes(q)
      );
    });
    if (presetSort === 'asc') {
      return [...list].sort((a, b) => Number(a.totalQuestions || 0) - Number(b.totalQuestions || 0));
    }
    if (presetSort === 'desc') {
      return [...list].sort((a, b) => Number(b.totalQuestions || 0) - Number(a.totalQuestions || 0));
    }
    return list;
  }, [presetExams, presetSearch, presetCategory, presetSubject, presetLength, presetSort]);

  const hasActivePresetFilters =
    Boolean(presetSearch.trim()) ||
    presetCategory !== 'ALL' ||
    presetSubject !== 'ALL' ||
    presetLength !== 'ALL' ||
    presetSort !== 'default';

  // Simple 1-second timer for Preset Exam Room (tracks elapsed + per-question seconds, no lock/proctoring)
  useEffect(() => {
    if (stage !== 'preset-room' || !presetSession || presetResult) return undefined;
    const currentQ = presetSession.questions[presetIndex];
    const timer = window.setInterval(() => {
      setPresetElapsedSec((s) => s + 1);
      if (currentQ?.id) {
        setPresetTimeSpent((prev) => ({ ...prev, [currentQ.id]: (prev[currentQ.id] || 0) + 1 }));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, presetSession, presetIndex, presetResult]);

  const handleSubmitPresetExam = () => {
    if (!presetSession) return;
    const reviewed = presetSession.questions.map((q, idx) => {
      const chosen = String(presetAnswers[q.id] || '').trim().toUpperCase();
      const correct = String(q.correctOption || 'A').trim().toUpperCase();
      const isCorrect = Boolean(chosen && chosen === correct);
      return {
        id: q.id,
        question_number: idx + 1,
        content: q.content,
        skillName: q.skill_name || '',
        passageTitle: q.passage_title || '',
        passageContent: q.passage_content || '',
        options: (q.options || []).map((txt, oi) => ({ id: ['A', 'B', 'C', 'D'][oi], content: txt })),
        studentChoice: chosen,
        correctChoice: correct,
        isCorrect,
        timeSpentSeconds: presetTimeSpent[q.id] ?? 0,
        explanation: q.explanation || ''
      };
    });
    const totalCorrect = reviewed.filter((r) => r.isCorrect).length;
    const totalQuestions = reviewed.length;
    const accuracyPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    try {
      practiceService.saveSubmissionToHistory({
        id: `preset_${presetSession.examId}_${Date.now()}`,
        examType: 'TOPIC_QUIZ',
        title: presetSession.title,
        completedAt: new Date().toISOString(),
        totalCorrect,
        totalQuestions,
        totalTimeSpentSeconds: presetElapsedSec,
        reviewedQuestions: reviewed
      });
    } catch {
      // ignore localStorage quota errors
    }

    setPresetConfirmSubmit(false);
    setPresetResult({ totalCorrect, totalQuestions, accuracyPct, elapsedSec: presetElapsedSec, reviewedQuestions: reviewed });
    setStage('preset-result');
  };

  const handleStartPresetExam = async (exam) => {
    const eid = exam?.examId || exam?.id;
    if (!eid) return;
    setStartingExamId(eid);
    setLoadError('');
    setItemIndex(0);
    setSelectedOpt(null);
    setFeedback(null);
    setAnswerHistory({});
    setConsecutiveCorrect(0);
    setConsecutiveWrong(0);
    setRemedialNodeActive(false);

    try {
      const detail = await contentService.getExamDetail(eid);
      const rawItems = [];
      const passages = Array.isArray(detail?.passages) ? detail.passages : [];
      passages.forEach((p) => {
        const pTitle = p.title || p.passageTitle || p.passage_title || '';
        const pContent = p.content || p.passageContent || p.passage_content || '';
        const pImg = p.imageUrl || p.image_url || (Array.isArray(p.images) ? p.images[0] : '') || '';
        (p.questions || []).forEach((q) => {
          rawItems.push({ ...q, passageTitle: pTitle, passageContent: pContent, passageImageUrl: pImg });
        });
      });
      const singles = Array.isArray(detail?.single_questions)
        ? detail.single_questions
        : Array.isArray(detail?.singleQuestions)
          ? detail.singleQuestions
          : Array.isArray(detail?.questions)
            ? detail.questions
            : [];
      singles.forEach((q) => rawItems.push(q));

      rawItems.sort(
        (a, b) =>
          Number(a.question_number || a.questionNumber || a.questionOrder || 0) -
          Number(b.question_number || b.questionNumber || b.questionOrder || 0)
      );

      const normalized = rawItems.map((q, idx) => {
        const optsObj = q.options;
        let opts = ['', '', '', ''];
        if (Array.isArray(optsObj) && optsObj.length > 0) {
          opts = optsObj.map((o) => (typeof o === 'string' ? o : (o?.content ?? '')));
        } else if (optsObj && typeof optsObj === 'object') {
          opts = [optsObj.A ?? optsObj.a ?? '', optsObj.B ?? optsObj.b ?? '', optsObj.C ?? optsObj.c ?? '', optsObj.D ?? optsObj.d ?? ''];
        } else {
          opts = [
            q.optionA || q.option_a || '',
            q.optionB || q.option_b || '',
            q.optionC || q.option_c || '',
            q.optionD || q.option_d || ''
          ];
        }
        const corrLetter = String(q.correctOption || q.correct_option || 'A').trim().toUpperCase().slice(0, 1);
        const corrIdx = Math.max(0, ['A', 'B', 'C', 'D'].indexOf(corrLetter));
        const imgUrl = q.imageUrl || q.image_url || (Array.isArray(q.images) ? q.images[0] : '') || '';
        const rawStem = q.contentLatex || q.content_latex || q.content || '';
        const fullStem = imgUrl && !rawStem.includes(imgUrl) ? `![Hình minh họa](${imgUrl})\n\n${rawStem}` : rawStem;

        return {
          id: String(q.questionId || q.question_id || q.id || `${eid}_${idx + 1}`),
          skillId: String(q.skillId || q.skill_id || ''),
          skill: q.skillName || q.skill_name || q.suggestedSkillName || q.suggested_skill_name || exam.title || 'Đề luyện có sẵn',
          lessonName: '',
          subjectCode: exam.subjectCode || 'ALL',
          bloom: Math.max(1, Math.min(4, Number(q.difficultyLevel || q.difficulty_level || 2))),
          question: fullStem,
          passageTitle: q.passageTitle || '',
          passageContent: q.passageContent || '',
          passageImageUrl: q.passageImageUrl || '',
          options: opts,
          correct: corrIdx,
          explanation: q.explanation || `Đáp án chính xác là phương án ${corrLetter}.`
        };
      });

      if (normalized.length === 0) {
        setLoadError('Đề này chưa có câu hỏi nào.');
        return;
      }

      const roomQuestions = normalized.map((q, idx) => ({
        id: q.id,
        question_number: idx + 1,
        domain_id: q.subjectCode || 'GENERAL',
        domain_name: SUBJECT_LABEL_MAP[resolvePresetSubject(exam)] || 'Đề luyện có sẵn',
        skill_name: q.skill || '',
        content: q.question,
        passage_title: q.passageTitle || '',
        passage_content: q.passageContent || '',
        passage_image_url: q.passageImageUrl || '',
        options: q.options,
        optionIds: ['A', 'B', 'C', 'D'],
        correctOption: ['A', 'B', 'C', 'D'][q.correct] || 'A',
        explanation: q.explanation || ''
      }));

      setPresetSession({
        examId: eid,
        title: exam.title || 'Đề luyện có sẵn',
        durationMinutes: Number(exam.durationMinutes || 0),
        questions: roomQuestions
      });
      setPresetAnswers({});
      setPresetFlagged({});
      setPresetIndex(0);
      setPresetTimeSpent({});
      setPresetElapsedSec(0);
      setPresetConfirmSubmit(false);
      setPresetResult(null);
      setPresetReported({});
      setStage('preset-room');
    } catch {
      setLoadError('Không thể tải chi tiết đề luyện này. Vui lòng thử lại.');
    } finally {
      setStartingExamId(null);
    }
  };

  const subjectStats = useMemo(() => {
    const map = {};
    CORE_SUBJECTS.forEach((s) => {
      map[s.code] = { questions: 0, patterns: 0 };
    });
    curriculumPatterns.forEach((p) => {
      if (map[p.subjectCode]) {
        map[p.subjectCode].questions += p.questionCount || 0;
        map[p.subjectCode].patterns += 1;
      }
    });
    return map;
  }, [curriculumPatterns]);

  const isAllSubjects = selectedSubjects.length === 0 || selectedSubjects.length === CORE_SUBJECTS.length;

  const filteredPatterns = useMemo(() => {
    if (isAllSubjects) return curriculumPatterns;
    const set = new Set(selectedSubjects);
    return curriculumPatterns.filter((p) => set.has(p.subjectCode));
  }, [curriculumPatterns, selectedSubjects, isAllSubjects]);

  const availableQuestionEstimate = useMemo(() => {
    return filteredPatterns.reduce((acc, p) => acc + (p.questionCount || 0), 0);
  }, [filteredPatterns]);

  const selectedSubjectsLabel = useMemo(() => {
    if (isAllSubjects) return 'Tổng hợp 8 môn V-ACT';
    return selectedSubjects.map((c) => SUBJECT_LABEL_MAP[c] || c).join(', ');
  }, [selectedSubjects, isAllSubjects]);

  const toggleSubject = (code) => {
    if (code === 'ALL') {
      setSelectedSubjects([]);
      return;
    }
    setSelectedSubjects((prev) => {
      const exists = prev.includes(code);
      const next = exists ? prev.filter((c) => c !== code) : [...prev, code];
      if (next.length === CORE_SUBJECTS.length) return [];
      return next;
    });
  };

  const subjectBreakdown = useMemo(() => {
    if (stage !== 'summary') return [];
    const bySub = {};
    quizItems.forEach((it) => {
      const code = it.subjectCode || 'OTHER';
      if (!bySub[code]) bySub[code] = { code, label: SUBJECT_LABEL_MAP[code] || 'Tổng hợp', total: 0, correct: 0 };
      bySub[code].total += 1;
      if (answerHistory[it.id] === it.correct) bySub[code].correct += 1;
    });
    return Object.values(bySub);
  }, [stage, quizItems, answerHistory]);

  if (!isOpen && !isEmbedded) return null;

  const handleStartPractice = async () => {
    const targetCount = Math.max(MIN_QUESTIONS, Math.min(MAX_QUESTIONS, Number(questionCount) || 20));
    setLoadingItems(true);
    setLoadError('');
    setItemIndex(0);
    setSelectedOpt(null);
    setFeedback(null);
    setAnswerHistory({});
    setBktMastery(0.5);
    setConsecutiveCorrect(0);
    setConsecutiveWrong(0);
    setRemedialNodeActive(false);

    try {
      const poolWithQ = filteredPatterns.filter((p) => p.questionCount > 0);
      const candidates = shuffleArray(poolWithQ.length > 0 ? poolWithQ : filteredPatterns);
      const flaggedSet = getFlaggedQuestionIdSet();
      const uniqueMap = new Map();
      const fallbackMap = new Map();

      // Batch fetch in chunks of 10 skills until we collect enough questions (fast even for 60 questions)
      const batchSize = 10;
      const maxSkillsToScan = Math.min(candidates.length, 40);

      for (let start = 0; start < maxSkillsToScan; start += batchSize) {
        const chunk = candidates.slice(start, start + batchSize);
        const responses = await Promise.all(
          chunk.map((sk) =>
            contentService
              .getQuestionsBySkill(sk.skillId)
              .then((res) => {
                const rawList = Array.isArray(res) ? res : (res?.questions || res?.data?.questions || []);
                return rawList.map((q) => ({ q, sk }));
              })
              .catch(() => [])
          )
        );

        shuffleArray(responses.flat()).forEach(({ q, sk }) => {
          const qid = String(q.questionId || q.id || '');
          if (!qid || flaggedSet.has(qid) || uniqueMap.has(qid) || fallbackMap.has(qid)) return;
          const opts = Array.isArray(q.options) && q.options.length > 0
            ? q.options.map((o) => (typeof o === 'string' ? o : (o?.content ?? '')))
            : [q.optionA || '', q.optionB || '', q.optionC || '', q.optionD || ''];
          const corrLetter = String(q.correctOption || 'A').trim().toUpperCase().slice(0, 1);
          const corrIdx = Math.max(0, ['A', 'B', 'C', 'D'].indexOf(corrLetter));
          const normalized = {
            id: qid,
            skillId: sk.skillId,
            skill: sk.name.replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-–]\s*/i, ''),
            lessonName: sk.lessonName,
            subjectCode: sk.subjectCode,
            bloom: Math.max(1, Math.min(4, Number(q.difficultyLevel || 2))),
            question: q.contentLatex || q.content || '',
            options: opts,
            correct: corrIdx,
            explanation: q.explanation || `Đáp án chính xác là phương án ${corrLetter}.`
          };

          if (selectedDifficulty === 0 || normalized.bloom === selectedDifficulty) {
            uniqueMap.set(qid, normalized);
          } else {
            fallbackMap.set(qid, normalized);
          }
        });

        if (uniqueMap.size >= targetCount + 5) break;
      }

      // If strict difficulty didn't yield enough, top up from fallback pool
      const combined = [...Array.from(uniqueMap.values())];
      if (combined.length < targetCount && fallbackMap.size > 0) {
        for (const item of fallbackMap.values()) {
          combined.push(item);
          if (combined.length >= targetCount + 5) break;
        }
      }

      const finalItems = combined.slice(0, targetCount);
      if (finalItems.length === 0) {
        setLoadError('Chưa tìm thấy câu hỏi phù hợp cho bộ lọc này. Hãy thử chọn "Tổng hợp 8 môn V-ACT" hoặc mức độ "Thích ứng (ZPD)".');
        setLoadingItems(false);
        return;
      }

      setQuizItems(finalItems);
      setExtraQuestionPool(combined.slice(targetCount));
      setFlagNotice('');
      setStage('practice');
    } catch {
      setLoadError('Không thể kết nối máy chủ ngân hàng câu hỏi. Vui lòng thử lại sau giây lát.');
    } finally {
      setLoadingItems(false);
    }
  };

  const currentItem = quizItems[itemIndex] || null;

  const handleConfirmFlag = async ({ reasonCode, note }) => {
    if (!currentItem) return;
    setFlagBusy(true);
    addFlaggedQuestion({
      questionId: currentItem.id,
      skillId: currentItem.skillId,
      skillName: currentItem.skill,
      subjectName: SUBJECT_LABEL_MAP[currentItem.subjectCode] || 'Luyện tập Quiz',
      questionContent: currentItem.question,
      options: currentItem.options,
      correctOption: ['A', 'B', 'C', 'D'][currentItem.correct] || 'A',
      explanation: currentItem.explanation,
      difficultyLevel: currentItem.bloom,
      reasonCode,
      note,
      sourcePage: 'Luyện tập Quiz Tự Chọn'
    });

    const usedIds = new Set([...quizItems.map((x) => x.id), ...getFlaggedQuestionIdSet()]);
    let replacement = extraQuestionPool.find((x) => !usedIds.has(x.id));
    if (replacement) {
      setExtraQuestionPool((prev) => prev.filter((x) => x.id !== replacement.id));
    } else {
      const candidates = shuffleArray(filteredPatterns.filter((p) => p.questionCount > 0)).slice(0, 4);
      for (const sk of candidates) {
        try {
          const res = await contentService.getQuestionsBySkill(sk.skillId);
          const rawList = Array.isArray(res) ? res : (res?.questions || res?.data?.questions || []);
          const found = rawList.find((q) => !usedIds.has(String(q.questionId || q.id || '')));
          if (found) {
            const opts = Array.isArray(found.options) && found.options.length > 0
              ? found.options.map((o) => (typeof o === 'string' ? o : (o?.content ?? '')))
              : [found.optionA || '', found.optionB || '', found.optionC || '', found.optionD || ''];
            const corrLetter = String(found.correctOption || 'A').trim().toUpperCase().slice(0, 1);
            replacement = {
              id: String(found.questionId || found.id),
              skillId: sk.skillId,
              skill: sk.name.replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-–]\s*/i, ''),
              lessonName: sk.lessonName,
              subjectCode: sk.subjectCode,
              bloom: Math.max(1, Math.min(4, Number(found.difficultyLevel || 2))),
              question: found.contentLatex || found.content || '',
              options: opts,
              correct: Math.max(0, ['A', 'B', 'C', 'D'].indexOf(corrLetter)),
              explanation: found.explanation || `Đáp án chính xác là ${corrLetter}.`
            };
            break;
          }
        } catch {
          // continue
        }
      }
    }

    if (replacement) {
      setQuizItems((prev) => prev.map((it, idx) => (idx === itemIndex ? replacement : it)));
      setSelectedOpt(null);
      setFeedback(null);
      const msg = 'Đã gửi báo cáo lỗi thành công và tự động đổi sang câu hỏi mới.';
      setFlagNotice(msg);
      if (window.toast?.success) window.toast.success(msg, 'Báo cáo lỗi thành công');
    } else {
      const msg = 'Đã gửi báo cáo lỗi thành công tới hệ thống xét duyệt.';
      setFlagNotice(msg);
      if (window.toast?.success) window.toast.success(msg, 'Báo cáo lỗi thành công');
    }
    setFlagBusy(false);
    setFlagModalOpen(false);
  };

  const handleAnswerSubmit = (optIdx) => {
    if (selectedOpt !== null || !currentItem) return;
    setSelectedOpt(optIdx);
    setAnswerHistory((prev) => ({ ...prev, [currentItem.id]: optIdx }));
    const isCorrect = optIdx === currentItem.correct;

    if (isCorrect) {
      const newMastery = Math.min(0.98, bktMastery + 0.08);
      setBktMastery(newMastery);
      setConsecutiveCorrect((c) => c + 1);
      setConsecutiveWrong(0);
      setFeedback({
        type: 'correct',
        msg: `Chính xác! Độ nắm vững đạt ${Math.round(newMastery * 100)}%.`
      });
    } else {
      const newMastery = Math.max(0.08, bktMastery - 0.1);
      setBktMastery(newMastery);
      const nextWrong = consecutiveWrong + 1;
      setConsecutiveWrong(nextWrong);
      setConsecutiveCorrect(0);
      if (nextWrong >= 3) {
        setRemedialNodeActive(true);
        setFeedback({
          type: 'remedial',
          msg: 'Bạn vừa sai 3 câu liên tiếp — hãy xem kỹ lời giải hoặc hỏi Gia sư AI trước khi chuyển câu.'
        });
      } else {
        setFeedback({
          type: 'wrong',
          msg: `Chưa chính xác. Đáp án đúng là ${['A', 'B', 'C', 'D'][currentItem.correct]}.`
        });
      }
    }
  };

  const handleNextItem = () => {
    setSelectedOpt(null);
    setFeedback(null);
    setFlagNotice('');
    if (itemIndex < quizItems.length - 1) {
      setItemIndex(itemIndex + 1);
    } else {
      const reviewedQuestions = quizItems.map((item, idx) => {
        const chosenIdx = answerHistory[item.id];
        const chosenChar = chosenIdx !== undefined ? ['A', 'B', 'C', 'D'][chosenIdx] : '';
        const correctChar = ['A', 'B', 'C', 'D'][item.correct] || 'A';
        return {
          id: item.id,
          question_number: idx + 1,
          content: item.question,
          options: item.options,
          skill_name: item.skill,
          domain_name: SUBJECT_LABEL_MAP[item.subjectCode] || 'Luyện tập Quiz',
          bloom: item.bloom,
          studentChoice: chosenChar,
          correctChoice: correctChar,
          correct: correctChar,
          isCorrect: chosenIdx === item.correct,
          timeSpent: 35,
          explanation: item.explanation
        };
      });
      const correctCount = reviewedQuestions.filter((q) => q.isCorrect).length;
      practiceService.saveSubmissionToHistory({
        id: `zpd_${Date.now()}`,
        title: `Luyện tập Quiz • ${selectedSubjectsLabel} (${quizItems.length} câu)`,
        examType: 'ZPD_QUIZ',
        completedAt: new Date().toISOString(),
        theta_0: Number((bktMastery - 0.25).toFixed(2)),
        placement_class: bktMastery >= 0.8 ? 'BREAKTHROUGH' : bktMastery >= 0.55 ? 'ACCELERATION' : 'FOUNDATION',
        ai_commentary: `Hoàn thành ${correctCount}/${quizItems.length} câu đúng (${Math.round((correctCount / Math.max(1, quizItems.length)) * 100)}%) với độ nắm vững đạt ${Math.round(bktMastery * 100)}%.`,
        reviewedQuestions,
        pacing: {
          totalCorrect: correctCount,
          totalQuestions: quizItems.length,
          totalTimeSpent: quizItems.length * 35,
          avgTimePerQ: 35
        }
      });
      setStage('summary');
    }
  };

  const correctTotal = quizItems.filter((it) => answerHistory[it.id] === it.correct).length;
  const accuracyPct = Math.round((correctTotal / Math.max(1, quizItems.length)) * 100);
  const progressPct = quizItems.length > 0 ? Math.round(((itemIndex + 1) / quizItems.length) * 100) : 0;
  const estimatedMinutes = Math.max(5, Math.round(questionCount * 1.1));
  const selectedDiffObj = DIFFICULTY_OPTIONS.find((d) => d.value === selectedDifficulty) || DIFFICULTY_OPTIONS[0];

  const content = (
    <div className="w-full space-y-5">
      {/* ========================================================= */}
      {/* STAGE 1: FULL-WIDTH MODERN STUDENT QUIZ WORKSPACE         */}
      {/* ========================================================= */}
      {stage === 'setup' && (
        <div className="w-full space-y-5">
          {/* Top Unified Control Bar */}
          <div className="student-paper px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF6E8] border-[1.5px] border-[#8A8174] self-start">
              <button
                type="button"
                onClick={() => { setSetupMode('random'); setLoadError(''); }}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  setupMode === 'random'
                    ? 'bg-[#357A5A] text-[#FFFDF8] border-[1.5px] border-[#2A6348] shadow-[2px_2px_0_rgba(42,99,72,0.22)]'
                    : 'border-2 border-transparent text-[#4F483F] hover:bg-[#FFFFFF]'
                }`}
              >
                Tạo đề ngẫu nhiên
              </button>
              <button
                type="button"
                onClick={() => { setSetupMode('preset'); setLoadError(''); }}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
                  setupMode === 'preset'
                    ? 'bg-[#357A5A] text-[#FFFDF8] border-[1.5px] border-[#2A6348] shadow-[2px_2px_0_rgba(42,99,72,0.22)]'
                    : 'border-2 border-transparent text-[#4F483F] hover:bg-[#FFFFFF]'
                }`}
              >
                <span>Kho đề có sẵn</span>
                {presetExams.length > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${
                    setupMode === 'preset' ? 'bg-white/20 text-[#FFFDF8]' : 'bg-[#FFFFFF] border border-[#C9C0AE] text-[#3A352F]'
                  }`}>
                    {presetExams.length}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2.5 flex-1 md:flex-initial md:justify-end">
              {setupMode === 'preset' ? (
                <>
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => setPresetSearch(e.target.value)}
                    placeholder="Tìm tên đề hoặc môn học..."
                    className="w-full md:w-72 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#8A8174] text-xs font-medium text-[#3A352F] placeholder:text-[#7A7060] outline-none focus:bg-[#FFFEFA] transition-all"
                  />
                  <select
                    value={presetSort}
                    onChange={(e) => setPresetSort(e.target.value)}
                    aria-label="Sắp xếp đề luyện"
                    className="px-3 py-2 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#8A8174] text-xs font-bold text-[#3A352F] outline-none cursor-pointer shrink-0"
                  >
                    <option value="default">Mặc định</option>
                    <option value="asc">Ít câu trước</option>
                    <option value="desc">Nhiều câu trước</option>
                  </select>
                </>
              ) : (
                <p className="text-xs font-medium text-[#6E665B] hidden sm:block">
                  Tùy chỉnh nhanh bộ câu hỏi theo môn học và mức độ mục tiêu.
                </p>
              )}
              {!isEmbedded && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="student-btn-paper p-2 cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {setupMode === 'preset' ? (
            /* 2-Column Catalog: Left Sticky Filter Rail + Right Clean Exam Grid */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <aside className="lg:col-span-3 xl:col-span-2 lg:sticky lg:top-20 student-paper-soft p-4 space-y-5">
                <div className="space-y-1.5">
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Phân loại đề
                  </div>
                  <div className="space-y-0.5">
                    {[
                      { id: 'ALL', label: 'Tất cả đề' },
                      { id: 'FULL_MOCK', label: 'Đề tổng hợp' },
                      { id: 'SUBJECT_PRACTICE', label: 'Luyện theo môn' },
                      { id: 'TOPICAL_PRACTICE', label: 'Luyện chuyên đề' }
                    ]
                      .filter((c) => c.id === 'ALL' || presetCategoryCounts[c.id] > 0)
                      .map((cat) => {
                        const active = presetCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setPresetCategory(cat.id)}
                            className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-blue-50 text-blue-700 font-semibold'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            <span className={`text-[11px] tabular-nums ${active ? 'text-blue-600' : 'text-slate-400'}`}>
                              {presetCategoryCounts[cat.id] || 0}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="space-y-1.5 pt-4 border-t border-slate-100">
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Môn học
                  </div>
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => setPresetSubject('ALL')}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        presetSubject === 'ALL'
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span>Tất cả môn</span>
                      <span className="text-[11px] tabular-nums text-slate-400">{presetExams.length}</span>
                    </button>
                    {[...CORE_SUBJECTS, { code: 'GENERAL', label: 'Tổng hợp ĐGNL' }]
                      .filter((sub) => (presetSubjectCounts[sub.code] || 0) > 0)
                      .map((sub) => {
                        const active = presetSubject === sub.code;
                        return (
                          <button
                            key={sub.code}
                            type="button"
                            onClick={() => setPresetSubject(sub.code)}
                            className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'bg-blue-50 text-blue-700 font-semibold'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <span className="truncate">{sub.label}</span>
                            <span className={`text-[11px] tabular-nums ${active ? 'text-blue-600' : 'text-slate-400'}`}>
                              {presetSubjectCounts[sub.code]}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="space-y-1.5 pt-4 border-t border-slate-100">
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Số lượng câu
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {[
                      { id: 'ALL', label: 'Tất cả' },
                      { id: 'SHORT', label: '≤ 15 câu' },
                      { id: 'MEDIUM', label: '16 – 50 câu' },
                      { id: 'LONG', label: '> 50 câu' }
                    ].map((len) => {
                      const active = presetLength === len.id;
                      return (
                        <button
                          key={len.id}
                          type="button"
                          onClick={() => setPresetLength(len.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700'
                          }`}
                        >
                          {len.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {hasActivePresetFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setPresetSearch('');
                      setPresetCategory('ALL');
                      setPresetSubject('ALL');
                      setPresetLength('ALL');
                      setPresetSort('default');
                    }}
                    className="w-full py-2 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    Đặt lại tất cả bộ lọc
                  </button>
                )}
              </aside>

              <div className="lg:col-span-9 xl:col-span-10 space-y-4">
                {loadError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                    {loadError}
                  </div>
                )}

                {loadingPresetExams ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="h-36 rounded-2xl bg-white border border-slate-200/70 p-5 animate-pulse space-y-3">
                        <div className="h-3 w-28 bg-slate-100 rounded" />
                        <div className="h-4 w-3/4 bg-slate-100 rounded" />
                        <div className="h-3 w-1/3 bg-slate-100 rounded mt-6" />
                      </div>
                    ))}
                  </div>
                ) : filteredPresetExams.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-dashed border-slate-300 py-16 px-6 text-center space-y-2">
                    <div className="text-sm font-semibold text-slate-700">Không có đề nào khớp bộ lọc</div>
                    <p className="text-xs text-slate-500">Thử đổi môn học hoặc đặt lại bộ lọc để xem toàn bộ kho đề.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
                      <span>
                        Hiển thị <strong className="text-slate-800">{filteredPresetExams.length}</strong> đề luyện tập
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredPresetExams.map((exam) => {
                        const eid = exam.examId || exam.id;
                        const subCode = resolvePresetSubject(exam);
                        const subLabel = SUBJECT_LABEL_MAP[subCode] || 'Tổng hợp ĐGNL';
                        const catLabel =
                          exam.examCategory === 'SUBJECT_PRACTICE'
                            ? 'Luyện theo môn'
                            : exam.examCategory === 'TOPICAL_PRACTICE'
                              ? 'Luyện chuyên đề'
                              : exam.examCategory === 'FULL_MOCK'
                                ? 'Đề tổng hợp'
                                : 'Đề luyện tập';
                        const isStarting = startingExamId === eid;
                        return (
                          <article
                            key={eid}
                            className="group rounded-2xl bg-white border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:border-blue-300 hover:shadow-[0_6px_24px_rgba(37,99,235,0.07)] transition-all"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold text-blue-600">{subLabel}</span>
                                <span className="text-slate-400 font-medium">{catLabel}</span>
                              </div>
                              <h3 className="text-[14px] font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors">
                                {exam.title}
                              </h3>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                              <div className="text-xs text-slate-500 tabular-nums">
                                <span className="font-semibold text-slate-700">{exam.totalQuestions || 0} câu</span>
                                {exam.durationMinutes ? ` · ${exam.durationMinutes} phút` : ''}
                              </div>
                              <button
                                type="button"
                                disabled={Boolean(startingExamId)}
                                onClick={() => handleStartPresetExam(exam)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <span>{isStarting ? 'Đang mở...' : 'Làm bài'}</span>
                                {!isStarting && <ArrowRight className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 student-paper divide-y divide-[#E8DFCF]">
                <section className="p-5 sm:p-6 space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[13px] font-extrabold text-[#332E28]">Môn học</h2>
                    <button
                      type="button"
                      onClick={() => toggleSubject('ALL')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isAllSubjects
                          ? 'bg-[#EEF6FD] text-[#265C8C] border border-[#8DBCE4]'
                          : 'text-[#61594E] hover:text-[#332E28] hover:bg-[#FAF6EC]'
                      }`}
                    >
                      Tất cả 8 môn
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {CORE_SUBJECTS.map((sub) => {
                      const isPicked = !isAllSubjects && selectedSubjects.includes(sub.code);
                      const count = subjectStats[sub.code]?.questions || 0;
                      return (
                        <button
                          key={sub.code}
                          type="button"
                          onClick={() => toggleSubject(sub.code)}
                          className={`rounded-xl border-[1.5px] px-3.5 py-3 text-left transition-all cursor-pointer active:scale-[0.98] ${
                            isPicked
                              ? 'border-[#4584C2] bg-[#EEF6FD] text-[#1B4062]'
                              : 'border-[#DDD4C2] bg-[#FFFFFF] text-[#4E473E] hover:border-[#8DBCE4] hover:bg-[#F5FAFE]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`text-[13px] font-bold truncate ${isPicked ? 'text-[#265C8C]' : 'text-[#332E28]'}`}>
                              {sub.label}
                            </span>
                            {isPicked && <Check className="w-3.5 h-3.5 text-[#2F6FA8] shrink-0" />}
                          </div>
                          <div className={`mt-1 text-[11px] tabular-nums ${isPicked ? 'text-[#2F6FA8]' : 'text-[#776F63]'}`}>
                            {loadingCurriculum ? '...' : `${count.toLocaleString('vi-VN')} câu`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-[13px] font-extrabold text-[#332E28]">Mức độ câu hỏi</h2>
                    <span className="text-xs text-[#6B6356]">{selectedDiffObj.desc}</span>
                  </div>

                  <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#FAF6EC] border border-[#DDD4C2]">
                    {DIFFICULTY_OPTIONS.map((opt) => {
                      const active = selectedDifficulty === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSelectedDifficulty(opt.value)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#FFFFFF] text-[#265C8C] shadow-2xs ring-1 ring-[#B9D8F4]'
                              : 'text-[#61594E] hover:text-[#332E28]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[13px] font-extrabold text-[#332E28]">Số lượng câu hỏi</h2>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={questionCount <= MIN_QUESTIONS}
                        onClick={() => setQuestionCount((c) => Math.max(MIN_QUESTIONS, c - 5))}
                        aria-label="Giảm 5 câu"
                        className="w-7 h-7 rounded-lg border border-[#CFC5B2] bg-white text-[#4E473E] hover:bg-[#FFF8DD] text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="min-w-[54px] text-center text-xs font-extrabold text-[#332E28] tabular-nums">
                        {questionCount} câu
                      </span>
                      <button
                        type="button"
                        disabled={questionCount >= MAX_QUESTIONS}
                        onClick={() => setQuestionCount((c) => Math.min(MAX_QUESTIONS, c + 5))}
                        aria-label="Tăng 5 câu"
                        className="w-7 h-7 rounded-lg border border-[#CFC5B2] bg-white text-[#4E473E] hover:bg-[#FFF8DD] text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {COUNT_PRESETS.map((cnt) => {
                      const active = questionCount === cnt;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setQuestionCount(cnt)}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer tabular-nums active:scale-[0.98] ${
                            active
                              ? 'bg-[#2F6FA8] text-white border-[#2F6FA8] shadow-2xs'
                              : 'bg-white text-[#5C5449] border-[#DDD4C2] hover:border-[#8DBCE4] hover:text-[#265C8C]'
                          }`}
                        >
                          {cnt} câu
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              <aside className="lg:col-span-4 lg:sticky lg:top-20">
                <div className="student-paper-sky p-5 sm:p-6 space-y-5">
                  <div className="pb-4 border-b border-[#C9DDF0]">
                    <div className="text-xs font-bold text-[#2F6FA8]">Phiếu luyện tập</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-[28px] leading-tight font-bold text-[#1B4062] tracking-tight tabular-nums">
                        {questionCount} câu
                      </span>
                      <span className="text-xs font-semibold text-[#5A7A99] tabular-nums">~{estimatedMinutes} phút</span>
                    </div>
                  </div>

                  <dl className="space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-[#5A7A99] shrink-0">Phạm vi</dt>
                      <dd className="font-bold text-[#332E28] text-right">{selectedSubjectsLabel}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-[#5A7A99]">Mức độ</dt>
                      <dd className="font-bold text-[#332E28]">{selectedDiffObj.label}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#C9DDF0]">
                      <dt className="text-[#5A7A99]">Ngân hàng khả dụng</dt>
                      <dd className="font-bold text-[#2F6FA8] tabular-nums">
                        {loadingCurriculum
                          ? 'Đang tải...'
                          : `${availableQuestionEstimate.toLocaleString('vi-VN')} câu`}
                      </dd>
                    </div>
                  </dl>

                  {loadError && (
                    <div className="p-3 rounded-xl bg-[#FDF1ED] border border-[#F2C0B3] text-xs font-semibold text-[#A5493D]">
                      {loadError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={loadingItems || loadingCurriculum}
                    onClick={handleStartPractice}
                    className="student-btn-primary w-full py-3 px-4 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loadingItems ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Đang tạo đề...</span>
                      </>
                    ) : (
                      <>
                        <span>Bắt đầu làm bài</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* STAGE 1B: PRESET EXAM ROOM (NO FULLSCREEN / NO PROCTORING) */}
      {/* ========================================================= */}
      {stage === 'preset-room' && presetSession && (
        <div className="student-exam-sheet overflow-hidden flex flex-col h-[calc(100vh-145px)] min-h-[620px]">
          <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-[#E3DAC9] bg-[#FFFDF7] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setStage('setup');
                  setSetupMode('preset');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#CFC5B2] bg-white text-xs font-bold text-[#4E473E] hover:bg-[#FFF8DD] cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Chọn đề khác</span>
              </button>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[#332E28] truncate">{presetSession.title}</div>
                <div className="text-[11px] text-[#6B6356] tabular-nums">
                  Đã tô {Object.keys(presetAnswers).length}/{presetSession.questions.length} câu
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-[#FAF6EC] border border-[#DDD4C2] text-xs font-mono font-bold text-[#332E28] tabular-nums">
                {String(Math.floor(presetElapsedSec / 60)).padStart(2, '0')}:{String(presetElapsedSec % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setPresetConfirmSubmit(true)}
                className="px-4 py-1.5 rounded-xl bg-[#357A5A] hover:bg-[#2B654A] text-white text-xs font-extrabold cursor-pointer transition-colors"
              >
                Nộp bài
              </button>
            </div>
          </div>

          <ExamRoomBody
            currentQ={presetSession.questions[presetIndex]}
            currentIndex={presetIndex}
            questions={presetSession.questions}
            answers={presetAnswers}
            flagged={presetFlagged}
            timeSpentPerQ={presetTimeSpent}
            handleSelectOption={(qid, optChar) => setPresetAnswers((prev) => ({ ...prev, [qid]: optChar }))}
            handleToggleFlag={(qid) => setPresetFlagged((prev) => ({ ...prev, [qid]: !prev[qid] }))}
            setCurrentIndex={setPresetIndex}
            handlePromptSubmitExam={() => setPresetConfirmSubmit(true)}
            onReportQuestion={(q) => setPresetReportQ(q)}
            reportedQuestions={presetReported}
          />

          {presetConfirmSubmit && (
            <ExamSubmitConfirmation
              title="Xác nhận nộp bài luyện?"
              answers={presetAnswers}
              questions={presetSession.questions}
              busy={false}
              onCancel={() => setPresetConfirmSubmit(false)}
              onSubmit={handleSubmitPresetExam}
            />
          )}

          <FlagQuestionModal
            isOpen={Boolean(presetReportQ)}
            reportOnly
            onClose={() => setPresetReportQ(null)}
            questionPreview={presetReportQ?.content || ''}
            onConfirm={({ reasonCode, note }) => {
              if (!presetReportQ) return;
              addFlaggedQuestion({
                questionId: presetReportQ.id,
                skillName: presetReportQ.skill_name || '',
                subjectName: presetReportQ.domain_name || 'Đề luyện có sẵn',
                questionContent: presetReportQ.content || '',
                options: Array.isArray(presetReportQ.options) ? presetReportQ.options : [],
                reasonCode,
                note,
                sourcePage: presetSession.title
              });
              setPresetReported((prev) => ({ ...prev, [presetReportQ.id]: true }));
              setPresetReportQ(null);
              toast.success('Đã ghi nhận báo lỗi câu hỏi.');
            }}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* STAGE 1C: PRESET EXAM RESULT & ANSWER REVIEW              */}
      {/* ========================================================= */}
      {stage === 'preset-result' && presetSession && presetResult && (
        <div className="w-full space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-blue-600">Hoàn thành bài luyện</div>
              <h2 className="text-lg font-bold text-slate-900">{presetSession.title}</h2>
              <div className="text-xs text-slate-500 tabular-nums">
                Đúng <strong className="text-slate-900">{presetResult.totalCorrect}/{presetResult.totalQuestions}</strong> câu ({presetResult.accuracyPct}%) · Thời gian {Math.max(1, Math.round(presetResult.elapsedSec / 60))} phút
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPresetAnswers({});
                  setPresetFlagged({});
                  setPresetIndex(0);
                  setPresetTimeSpent({});
                  setPresetElapsedSec(0);
                  setPresetResult(null);
                  setStage('preset-room');
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Làm lại đề này
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('setup');
                  setSetupMode('preset');
                }}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Chọn đề khác
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <AttemptAnswerReviewList
              questions={presetResult.reviewedQuestions}
              chunkSize={7}
              onAskAiTutor={onOpenAiTutorWithContext}
              allowAiTutor={Boolean(onOpenAiTutorWithContext)}
            />
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* STAGE 2: CLEAN INTERACTIVE PRACTICE STUDIO                */}
      {/* ========================================================= */}
      {stage === 'practice' && currentItem && (
        <div className="max-w-4xl mx-auto student-exam-sheet overflow-hidden font-sans">
          {/* Progress Bar */}
          <div className="h-1.5 w-full bg-[#E8DFCF]">
            <div
              className="h-full bg-[#2F6FA8] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="p-5 sm:p-7 space-y-5 bg-[#FFFFFF]">
            {/* Top Session Bar */}
            <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-[#E8DFCF]">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setStage('setup')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CFC5B2] bg-[#FAF6EC] text-xs font-bold text-[#4E473E] hover:bg-[#FFF8DD] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Đổi cấu hình</span>
                </button>
                <span className="px-2.5 py-1 rounded-lg bg-[#2F6FA8] text-white text-xs font-extrabold tabular-nums">
                  Câu {itemIndex + 1} / {quizItems.length}
                </span>
                <span className="px-2.5 py-1 rounded-lg border border-[#DDD4C2] bg-[#FAF6EC] text-[#4E473E] text-xs font-bold">
                  {(BLOOM_BADGE[currentItem.bloom] || BLOOM_BADGE[2]).label}
                </span>
                <span className="text-xs font-medium text-[#6B6356] truncate max-w-xs">
                  {SUBJECT_LABEL_MAP[currentItem.subjectCode] || ''} · {currentItem.skill}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold">
                {consecutiveCorrect >= 2 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF4C2] border border-[#DFBC5B] text-[#825A18]">
                    <Flame className="w-3.5 h-3.5 text-[#BD8B2B]" />
                    {consecutiveCorrect} liên tiếp
                  </span>
                )}
                <span className="text-[#6B6356]">
                  Đúng: <strong className="text-[#357A5A] font-bold tabular-nums">{correctTotal}</strong>/{Object.keys(answerHistory).length}
                </span>
              </div>
            </div>

            {/* Question Stem — Crisp printed paper block (normal font-sans) */}
            <div
              draggable
              onDragStart={(e) => {
                const payload = {
                  questionId: currentItem.id,
                  skill: currentItem.skillName || selectedSkillObj?.name || 'Luyện tập tự chọn',
                  question: currentItem.question || '',
                  options: (currentItem.options || []).map((opt, idx) => `${['A', 'B', 'C', 'D'][idx]}. ${opt}`),
                  selectedWrong: selectedOpt !== null && selectedOpt !== currentItem.correct ? ['A', 'B', 'C', 'D'][selectedOpt] : undefined,
                  correctOption: selectedOpt !== null ? ['A', 'B', 'C', 'D'][currentItem.correct] : undefined,
                };
                e.dataTransfer.setData('application/x-veval-question', JSON.stringify(payload));
                e.dataTransfer.setData('text/plain', payload.question);
              }}
              title="Kéo thả câu hỏi này sang Sổ tay Gia sư AI để được phân tích từng bước"
              className="p-5 rounded-xl bg-[#FFFDF8] border border-[#DDD4C2] border-l-[3.5px] border-l-[#3B7CB8] text-[15px] font-medium text-[#2E2924] leading-relaxed cursor-grab active:cursor-grabbing space-y-3 font-sans"
            >
              {currentItem.passageContent && (
                <div className="p-3.5 rounded-xl bg-[#FCFBF6] border border-[#DDD4C2] text-xs sm:text-sm text-[#3E3932] space-y-2">
                  {currentItem.passageTitle && (
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#265C8C]">
                      {currentItem.passageTitle}
                    </div>
                  )}
                  <ExamRichContent text={currentItem.passageContent} detectCharts />
                  {currentItem.passageImageUrl && (
                    <img
                      src={resolveExamMediaUrl(currentItem.passageImageUrl, apiClient.getBaseUrl())}
                      alt={currentItem.passageTitle || 'Hình minh họa ngữ liệu'}
                      className="max-h-72 w-auto mx-auto rounded-lg object-contain border border-[#E3DAC9]"
                    />
                  )}
                </div>
              )}
              <ExamRichContent text={currentItem.question} detectCharts />
            </div>

            {/* OMR Bubble Answer Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentItem.options.map((opt, oIdx) => {
                const letter = ['A', 'B', 'C', 'D'][oIdx];
                const isAnswered = selectedOpt !== null;
                const isSelected = selectedOpt === oIdx;
                const isCorrectOpt = oIdx === currentItem.correct;

                let cardStyle = 'bg-[#FFFFFF] border-[#DDD4C2] hover:border-[#8FBEEC] hover:bg-[#F5FAFE] text-[#332E28]';
                if (isAnswered) {
                  if (isCorrectOpt) {
                    cardStyle = 'bg-[#ECF6F0] border-[#5EAD83] text-[#1C4332] ring-1 ring-[#B2DEC3] font-semibold';
                  } else if (isSelected && !isCorrectOpt) {
                    cardStyle = 'bg-[#FDF1ED] border-[#E49C8B] text-[#863B31] ring-1 ring-[#F2C0B3]';
                  } else {
                    cardStyle = 'bg-[#FAF7EE]/60 border-[#E6DEC9] text-[#9B9283]';
                  }
                }

                const circleState = isAnswered
                  ? isCorrectOpt
                    ? isSelected
                      ? 'correct'
                      : 'missed'
                    : isSelected
                      ? 'wrong'
                      : 'idle'
                  : 'idle';

                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleAnswerSubmit(oIdx)}
                    className={`group p-3.5 rounded-xl border-[1.5px] text-left transition-all flex items-start gap-3.5 cursor-pointer disabled:cursor-default font-sans ${cardStyle}`}
                  >
                    <AnswerLetterCircle
                      letter={letter}
                      state={circleState}
                      size="sm"
                      className="mt-0.5"
                    />
                    <div className="flex-1 min-w-0 overflow-x-auto text-sm leading-relaxed pt-0.5 break-words">
                      <MathText text={opt} />
                    </div>
                    {isAnswered && isCorrectOpt && <CheckCircle2 className="w-5 h-5 text-[#357A5A] shrink-0 mt-0.5" />}
                    {isAnswered && isSelected && !isCorrectOpt && <XCircle className="w-5 h-5 text-[#C45A4C] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Detailed Solution */}
            {feedback && (
              <div
                className={`p-4 rounded-xl border space-y-2 ${feedback.type === 'correct'
                  ? 'bg-[#ECF6F0] border-[#B2DEC3] text-[#1C4332]'
                  : feedback.type === 'remedial'
                    ? 'bg-[#FFF8DD] border-[#F4DC8B] text-[#6A4813]'
                    : 'bg-[#FDF1ED] border-[#F2C0B3] text-[#863B31]'
                  }`}
              >
                <div className="text-xs font-bold flex items-center gap-2">
                  {feedback.type === 'correct' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#357A5A]" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-[#C45A4C]" />
                  )}
                  <span>{feedback.msg}</span>
                </div>
                <div className="pt-2 border-t border-black/10 text-xs sm:text-sm text-[#3E3932] leading-relaxed">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B6356] mb-1">
                    Lời giải chi tiết
                  </div>
                  <MathText text={currentItem.explanation} />
                </div>
              </div>
            )}

            {flagNotice && (
              <div className="p-3 rounded-xl bg-[#ECF6F0] border border-[#B2DEC3] text-xs font-semibold text-[#2B654A]">
                {flagNotice}
              </div>
            )}

            {/* Bottom Controls */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-3 border-t border-[#E8DFCF]">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFlagModalOpen(true)}
                  className="px-3 py-2 rounded-xl border border-[#CFC5B2] bg-white hover:bg-[#FDF1ED] hover:border-[#E49C8B] hover:text-[#A5493D] text-[#5C5449] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Báo lỗi &amp; Đổi câu</span>
                </button>
                <MathScratchpadButton
                  text={`${currentItem.skill || ''} ${currentItem.lessonName || ''} ${currentItem.question || ''}`}
                  subjectHint={SUBJECT_LABEL_MAP[currentItem.subjectCode] || ''}
                  className="py-2"
                />
                {onOpenAiTutorWithContext && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAiTutorWithContext({
                        questionContent: currentItem.question,
                        skillName: currentItem.skill,
                        studentChoice: selectedOpt !== null ? ['A', 'B', 'C', 'D'][selectedOpt] : '',
                        correctChoice: ['A', 'B', 'C', 'D'][currentItem.correct],
                        explanation: currentItem.explanation
                      });
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[#8DBCE4] bg-[#EEF6FD] hover:bg-[#DCECFB] text-[#265C8C] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Bot className="w-4 h-4" />
                    <span>Hỏi Gia sư AI</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={selectedOpt === null}
                onClick={handleNextItem}
                className="px-5 py-2.5 rounded-xl bg-[#357A5A] hover:bg-[#2B654A] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition-colors"
              >
                <span>{itemIndex < quizItems.length - 1 ? 'Câu tiếp theo' : 'Xem tổng kết'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <FlagQuestionModal
            isOpen={flagModalOpen}
            onClose={() => setFlagModalOpen(false)}
            onConfirm={handleConfirmFlag}
            questionPreview={currentItem?.question}
            busy={flagBusy}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* STAGE 3: SUMMARY REPORT                                   */}
      {/* ========================================================= */}
      {stage === 'summary' && (
        <div className="max-w-3xl mx-auto student-exam-sheet p-6 sm:p-8 space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#ECF6F0] border border-[#B2DEC3] text-[#357A5A] flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-handwriting-bold text-xl font-bold text-[#332E28]">Hoàn thành phiên luyện tập</h3>
            <p className="text-xs text-[#6B6356] mt-1">
              Kết quả đã được lưu vào Lịch sử làm bài.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
            <div className="p-3.5 rounded-xl bg-[#ECF6F0] border border-[#B2DEC3]">
              <div className="text-[11px] font-semibold text-[#2B654A]">Số câu đúng</div>
              <div className="text-2xl font-bold text-[#1C4332] mt-0.5 tabular-nums">
                {correctTotal}/{quizItems.length}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#EEF6FD] border border-[#B9D8F4]">
              <div className="text-[11px] font-semibold text-[#265C8C]">Độ chính xác</div>
              <div className="text-2xl font-bold text-[#1B4062] mt-0.5 tabular-nums">
                {accuracyPct}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FFF8DD] border border-[#F4DC8B]">
              <div className="text-[11px] font-semibold text-[#825A18]">Độ nắm vững</div>
              <div className="text-2xl font-bold text-[#6A4813] mt-0.5 tabular-nums">
                {Math.round(bktMastery * 100)}%
              </div>
            </div>
          </div>

          {subjectBreakdown.length > 1 && (
            <div className="max-w-lg mx-auto text-left rounded-xl border border-[#DDD4C2] bg-[#FAF7EE] p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-[#3E3932]">Kết quả theo từng môn</div>
              <div className="grid grid-cols-2 gap-2">
                {subjectBreakdown.map((sb) => (
                  <div key={sb.code} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-white border border-[#E6DEC9]">
                    <span className="font-semibold text-[#4E473E]">{sb.label}</span>
                    <span className="font-bold text-[#2F6FA8] tabular-nums">{sb.correct}/{sb.total}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {remedialNodeActive && (
            <div className="max-w-lg mx-auto p-3.5 rounded-xl bg-[#FFF8DD] border border-[#F4DC8B] text-xs text-[#6A4813]">
              Gợi ý: Bạn có thể xem lại phần <strong>Kiến thức nền (SGK)</strong> hoặc <strong>Luyện tập theo chặng</strong> để củng cố các dạng bài vừa sai.
            </div>
          )}

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="student-btn-primary px-5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Tạo bộ câu hỏi mới</span>
            </button>
            {!isEmbedded && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="student-btn-paper px-5 py-2.5 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (isEmbedded) {
    return <div className="w-full max-w-6xl mx-auto py-1">{content}</div>;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5">
      <div className="bg-slate-50 rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] overflow-y-auto p-5 sm:p-6">
        {content}
      </div>
    </div>
  );
}
