import React, { useState, useEffect, useMemo, useRef } from 'react';
import { makeQuestionDragProps } from '../../../utils/aiQuestionDrag.js';
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  Sparkles,
  Bot,
  MessageSquare,
  ChevronLeft,
  Eye,
  Trash2,
  Play,
  Flag,
  BookOpen,
  AlertTriangle,
  Filter,
  TrendingUp,
  Target,
  Brain,
  BarChart3,
  RefreshCw,
  User
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { practiceService } from '../../../services/practiceService.js';
import { mockExamService } from '../../../services/mockExamService.js';
import { tokenStorage } from '../../../services/apiClient.js';
import MathText from '../../../components/common/MathText.jsx';
import {
  extractAnswerTimeSeconds,
  isRapidClickAnswer,
  mapMockDetailAnswersToReview,
  summarizeRapidClicks
} from '../../../utils/mockExam.js';

const optionalNumber = (value) => value == null || value === '' ? undefined : Number(value);

const cleanExamTitle = (title, examType) => {
  if (title && !title.includes('(DIAGNOSTIC)') && !title.includes('(ZPD_QUIZ)') && !title.includes('(TOPIC_QUIZ)')) {
    return title;
  }
  if (examType === 'MOCK_EXAM') return 'Đề thi thử V-ACT (120 câu)';
  if (examType === 'ZPD_QUIZ') return 'Phiếu Luyện Tập Thích Ứng Cá Nhân Hóa';
  if (examType === 'TOPIC_QUIZ') return 'Bài Kiểm Tra Chuyên Đề';
  return 'Bài Khảo Sát Năng Lực ĐGNL (30 câu)';
};

const formatThetaDisplay = (theta, isParent = false) => {
  const val = Number(theta);
  if (isNaN(val)) {
    return {
      label: 'Chưa xác định',
      sublabel: 'Chưa đủ dữ liệu bài thi',
      scoreCls: 'text-slate-500',
      badgeCls: 'bg-slate-100 text-slate-700 border-slate-200'
    };
  }

  if (isParent) {
    if (val >= 1.0) {
      return {
        label: 'Vượt trội (Khá - Giỏi)',
        sublabel: 'Năng lực làm bài vững vàng',
        scoreCls: 'text-emerald-600',
        badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200'
      };
    }
    if (val >= 0.0) {
      return {
        label: 'Đạt chuẩn (Trung bình khá)',
        sublabel: 'Tiến độ làm chủ kiến thức tốt',
        scoreCls: 'text-blue-600',
        badgeCls: 'bg-blue-50 text-blue-800 border-blue-200'
      };
    }
    if (val >= -1.0) {
      return {
        label: 'Cần củng cố (Trung bình)',
        sublabel: 'Cần luyện thêm dạng bài cơ bản',
        scoreCls: 'text-amber-600',
        badgeCls: 'bg-amber-50 text-amber-800 border-amber-200'
      };
    }
    return {
      label: 'Khởi đầu nền tảng',
      sublabel: 'Cần gia đình kèm cặp ôn tập thêm',
      scoreCls: 'text-rose-600',
      badgeCls: 'bg-rose-50 text-rose-800 border-rose-200'
    };
  }

  // Góc nhìn học sinh
  const sign = val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2);
  let rank = 'Cần củng cố';
  let scoreCls = 'text-rose-600';
  if (val >= 1.0) { rank = 'Xuất sắc'; scoreCls = 'text-emerald-600'; }
  else if (val >= 0.0) { rank = 'Đạt chuẩn'; scoreCls = 'text-blue-600'; }
  else if (val >= -1.0) { rank = 'Tiệm cận'; scoreCls = 'text-amber-600'; }

  return {
    label: `${sign} (${rank})`,
    sublabel: 'Chỉ số ước lượng năng lực',
    scoreCls,
    badgeCls: 'bg-purple-50 text-purple-800 border-purple-200'
  };
};

const EXAM_TYPE_LABELS = {
  DIAGNOSTIC: {
    label: 'Khảo sát ĐGNL (30 câu)',
    badge: 'bg-blue-500/15 text-cyan-300 border-blue-500/30'
  },
  MOCK_EXAM: {
    label: 'Thi thử V-ACT (120 câu)',
    badge: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30'
  },
  ZPD_QUIZ: {
    label: 'Luyện tập Thích ứng',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  TOPIC_QUIZ: {
    label: 'Kiểm tra Chuyên đề',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  }
};

export default function SubmissionHistoryView({
  studentId = null,
  studentName = null,
  childrenList = [],
  onSelectChildId,
  isParent = false,
  onStartNewDiagnostic,
  onOpenAiTutorWithContext,
  initialSubmissionId = null
}) {
  const [internalChildren, setInternalChildren] = useState(childrenList || []);
  const [activeChildId, setActiveChildId] = useState(
    studentId || (childrenList && childrenList[0]?.studentId) || null
  );
  const [historyList, setHistoryList] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [activeTab, setActiveTab] = useState('submissions'); // 'submissions' | 'mistakes'
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'DIAGNOSTIC' | 'ZPD_QUIZ' | 'TOPIC_QUIZ'
  const [reviewFilter, setReviewFilter] = useState('ALL'); // 'ALL' | 'CORRECT' | 'WRONG' | 'FLAGGED'
  const [isSyncingBackend, setIsSyncingBackend] = useState(false);

  // Inline Socratic AI Tutor Stream State
  const [activeTutorQuestionId, setActiveTutorQuestionId] = useState(null);
  const [tutorResponse, setTutorResponse] = useState('');
  const [tutorStreaming, setTutorStreaming] = useState(false);
  const tutorAbortRef = useRef(null);

  // Sync internal children and activeChildId when props change
  useEffect(() => {
    if (Array.isArray(childrenList) && childrenList.length > 0) {
      setInternalChildren(childrenList);
      setActiveChildId((prev) => {
        if (prev && childrenList.some((c) => (c.studentId || c.id) === prev)) {
          return prev;
        }
        return childrenList[0]?.studentId || childrenList[0]?.id || null;
      });
    } else if (studentId) {
      setActiveChildId(studentId);
    }
  }, [childrenList, studentId]);

  // If parent has no children loaded yet (e.g. direct nav or refresh), fetch parent dashboard
  useEffect(() => {
    if (isParent && (!internalChildren || internalChildren.length === 0)) {
      const user = tokenStorage.getUser();
      const parentUid = user?.id || user?.userId;
      if (parentUid) {
        practiceService
          .getParentDashboard(parentUid)
          .then((data) => {
            const kids = data?.children || [];
            if (kids.length > 0) {
              setInternalChildren(kids);
              setActiveChildId((prev) => prev || kids[0]?.studentId || kids[0]?.id || null);
            }
          })
          .catch(() => {});
      }
    }
  }, [isParent, internalChildren]);

  const activeChild = internalChildren.find(
    (c) => (c.studentId || c.id) === activeChildId
  );
  const resolvedStudentName = activeChild?.studentName || studentName || '';

  const loadHistory = async () => {
    const user = tokenStorage.getUser();
    const targetId = isParent
      ? (activeChildId || studentId || null)
      : (studentId || user?.id || user?.userId);

    const localItems = practiceService.getSubmissionHistory(targetId).map((item) => ({
      ...item,
      title: cleanExamTitle(item.title, item.examType)
    }));
    setHistoryList(localItems);

    if (initialSubmissionId) {
      const found = localItems.find((item) => item.id === initialSubmissionId);
      if (found) setSelectedSubmission(found);
    }

    if (!targetId) return;

    // Attempt to sync summaries from Backend Practice Service if available
    setIsSyncingBackend(true);
    try {
      const remoteList = await practiceService.getStudentDiagnosticHistory(targetId);
      const unwrapped = Array.isArray(remoteList)
        ? remoteList
        : Array.isArray(remoteList?.data)
        ? remoteList.data
        : Array.isArray(remoteList?.value)
        ? remoteList.value
        : [];

      if (unwrapped.length > 0) {
        const existingIds = new Set(localItems.map((i) => String(i.id)));
        const merged = [...localItems];
        unwrapped.forEach((remoteItem) => {
          const rId = String(remoteItem.submissionId || remoteItem.id);
          if (rId && !existingIds.has(rId)) {
            merged.push({
              id: rId,
              studentId: targetId,
              title: cleanExamTitle(remoteItem.title, remoteItem.examType || 'DIAGNOSTIC'),
              examType: remoteItem.examType || 'DIAGNOSTIC',
              completedAt: remoteItem.completedAt || new Date().toISOString(),
              theta_0: remoteItem.theta0 ?? 0,
              placement_class: remoteItem.placementClass || '',
              radar_chart: (remoteItem.radarChart || remoteItem.radar_chart || []).map((r) => ({
                domain_id: r.domainId || r.domain_id,
                domain_name: r.domainName || r.domain_name,
                student_pct: optionalNumber(r.studentPct ?? r.student_pct),
                benchmark_pct: optionalNumber(r.benchmarkPct ?? r.benchmark_pct)
              })).filter((r) => Number.isFinite(r.student_pct)),
              skill_priors: (remoteItem.skillPriors || remoteItem.skill_priors || []).map((sp) => ({
                skill_id: sp.skillId || sp.skill_id,
                skill_name: sp.skillName || sp.skill_name,
                domain_id: sp.domainId || sp.domain_id,
                domain_name: sp.domainName || sp.domain_name,
                theta_skill: optionalNumber(sp.thetaSkill ?? sp.theta_skill),
                p_l0: optionalNumber(sp.pL0 ?? sp.pl0 ?? sp.p_l0),
                source: sp.source || 'measured'
              })),
              pacing: {
                totalCorrect: remoteItem.totalCorrect ?? 0,
                totalQuestions: remoteItem.totalQuestions ?? 0,
                totalTimeSpent: remoteItem.totalTimeSpentSeconds ?? 0,
                avgTimePerQ:
                  remoteItem.totalQuestions > 0
                    ? Math.round((remoteItem.totalTimeSpentSeconds || 0) / remoteItem.totalQuestions)
                    : 0
              },
              reviewedQuestions: []
            });
          }
        });
        setHistoryList(merged);
      }
    } catch {
      // Backend offline or no remote submissions yet — local history is already loaded
    } finally {
      setIsSyncingBackend(false);
    }
  };

  useEffect(() => {
    loadHistory();
    return () => {
      if (tutorAbortRef.current) {
        tutorAbortRef.current.abort();
      }
    };
  }, [activeChildId, initialSubmissionId]);

  const handleSelectSubmission = async (sub) => {
    setActiveTutorQuestionId(null);
    setTutorResponse('');
    setReviewFilter('ALL');

    // If remote submission has no local reviewedQuestions yet, try fetching detail by ID
    if ((!sub.reviewedQuestions || sub.reviewedQuestions.length === 0) && sub.id) {
      try {
        if (String(sub.examType || '').toUpperCase() === 'MOCK_EXAM') {
          const mockDetail = await mockExamService.getResult(sub.id);
          if (mockDetail && Array.isArray(mockDetail.answers) && mockDetail.answers.length > 0) {
            const mappedMock = mapMockDetailAnswersToReview(mockDetail, sub.reviewedQuestions || []).map((q) => ({
              ...q,
              skill_name: q.skillName || '',
              timeSpent: q.timeSpentSeconds
            }));
            setSelectedSubmission({
              ...sub,
              reviewedQuestions: mappedMock
            });
            return;
          }
        }
        const detailRes = await practiceService.getDiagnosticSubmissionById(sub.id);
        const dto = detailRes?.data || detailRes?.value || detailRes;
        if (dto && Array.isArray(dto.questions) && dto.questions.length > 0) {
          const mappedQuestions = dto.questions.map((q, idx) => ({
            id: String(q.questionId || `q_${idx + 1}`),
            question_number: q.questionOrder || idx + 1,
            content: q.content || '',
            options: Array.isArray(q.options) ? q.options : [],
            skill_id: q.skillId,
            skill_name: q.skillName || '',
            domain_id: q.domainId,
            domain_name: q.domainName || '',
            bloom: q.difficultyLevel || 0,
            studentChoice: q.selectedOption || '',
            correctChoice: q.correctOption || '',
            correct: q.correctOption || '',
            isCorrect: Boolean(q.isCorrect),
            timeSpent: q.timeSpentSeconds ?? 0,
            explanation: q.explanation || ''
          }));
          const mappedRadar = (dto.radarChart || dto.radar_chart || sub.radar_chart || []).map((r) => ({
            domain_id: r.domainId || r.domain_id,
            domain_name: r.domainName || r.domain_name,
            student_pct: optionalNumber(r.studentPct ?? r.student_pct),
            benchmark_pct: optionalNumber(r.benchmarkPct ?? r.benchmark_pct)
          })).filter((r) => Number.isFinite(r.student_pct));
          const mappedPriors = (dto.skillPriors || dto.skill_priors || sub.skill_priors || []).map((sp) => ({
            skill_id: sp.skillId || sp.skill_id,
            skill_name: sp.skillName || sp.skill_name,
            domain_id: sp.domainId || sp.domain_id,
            domain_name: sp.domainName || sp.domain_name,
            theta_skill: optionalNumber(sp.thetaSkill ?? sp.theta_skill),
            p_l0: optionalNumber(sp.pL0 ?? sp.pl0 ?? sp.p_l0),
            source: sp.source || 'measured'
          }));
          const enriched = {
            ...sub,
            ai_commentary: dto.aiCommentary || sub.ai_commentary || '',
            radar_chart: mappedRadar,
            skill_priors: mappedPriors,
            reviewedQuestions: mappedQuestions
          };
          setSelectedSubmission(enriched);
          return;
        }
      } catch {
        // Fallback to existing sub
      }
    }

    setSelectedSubmission(sub);
  };

  const handleDeleteSubmission = (e, submissionId) => {
    e.stopPropagation();
    const user = tokenStorage.getUser();
    const targetId = isParent
      ? (activeChildId || studentId || null)
      : (studentId || user?.id || user?.userId);
    const updated = practiceService.deleteSubmissionFromHistory(submissionId, targetId);
    setHistoryList(updated);
    if (selectedSubmission?.id === submissionId) {
      setSelectedSubmission(null);
    }
  };

  // Build contextual Socratic guidance for any reviewed question
  const buildContextualSocraticAnalysis = (q) => {
    const chosenChar = q.studentChoice || '';
    const chosenIdx = ['A', 'B', 'C', 'D'].indexOf(chosenChar);
    const chosenText = chosenIdx >= 0 && q.options?.[chosenIdx] ? q.options[chosenIdx] : '';

    const correctChar = q.correctChoice || q.correct || 'A';
    const correctIdx = ['A', 'B', 'C', 'D'].indexOf(correctChar);
    const correctText = correctIdx >= 0 && q.options?.[correctIdx] ? q.options[correctIdx] : '';

    const choiceLine = chosenChar
      ? q.isCorrect
        ? `- **Ghi nhận kết quả:** Em đã chọn đúng phương án **${chosenChar}** (${chosenText}). Hãy cùng kiểm tra lại bản chất toán học để nắm chắc phương pháp giải nhanh cho dạng bài **${q.skill_name || 'ĐGNL'}** này.`
        : `- **Phân tích lựa chọn của em:** Em đã chọn phương án **${chosenChar}** (${chosenText}), trong khi đáp án chuẩn của câu hỏi là **${correctChar}** (${correctText}). Điểm dễ nhầm lẫn ở câu này thường nằm ở việc chưa xét hết điều kiện trên toàn miền xác định hoặc nhầm dấu khi biến đổi.`
      : `- **Phân tích câu hỏi:** Ở câu này em chưa chọn phương án trả lời. Đáp án đúng là **${correctChar}** (${correctText}) thuộc chuyên đề **${q.skill_name || 'ĐGNL'}**.`;

    const theoremLine = q.explanation
      ? `- **Định lý & Lập luận cốt lõi:** ${q.explanation}`
      : `- **Định lý & Lập luận cốt lõi:** Áp dụng trực tiếp tính chất của chuyên đề **${q.skill_name || 'ĐGNL'}** để loại trừ các phương án vi phạm điều kiện cần.`;

    const socraticQuestion = !q.isCorrect && chosenChar
      ? `👉 *Câu hỏi gợi mở:* Khi thay một giá trị cụ thể hoặc xét đạo hàm / điều kiện của phương án **${chosenChar}** (${chosenText}) so với phương án **${correctChar}** (${correctText}), em thấy phương án **${chosenChar}** bị vi phạm ở điều kiện nào?`
      : `👉 *Câu hỏi gợi mở:* Nếu bài toán đổi dữ kiện theo chiều ngược lại, em sẽ biến đổi bước nào trong lập luận trên để tìm nhanh đáp án?`;

    return `💡 **Phân tích tư duy Socratic (${q.skill_name || 'Chuyên đề ĐGNL'}):**\n\n${choiceLine}\n${theoremLine}\n\n${socraticQuestion}`;
  };

  const handleAskSocraticTutor = async (q) => {
    if (!q) return;
    setActiveTutorQuestionId(q.id);
    setTutorResponse('');
    setTutorStreaming(true);

    if (tutorAbortRef.current) {
      tutorAbortRef.current.abort();
    }
    const abortController = new AbortController();
    tutorAbortRef.current = abortController;

    const optionsDict = {};
    if (Array.isArray(q.options)) {
      q.options.forEach((opt, i) => {
        optionsDict[['A', 'B', 'C', 'D'][i] || `${i}`] = opt;
      });
    }

    const studentAttempt = q.studentChoice || 'A';
    const correctChoice = q.correctChoice || q.correct || 'A';
    let accumulated = '';

    try {
      await practiceService.askAiTutorStream({
        questionId: q.id,
        questionLatex: q.content,
        options: optionsDict,
        studentWrongOption: studentAttempt,
        correctOption: correctChoice,
        skillId: q.skill_id || null,
        signal: abortController.signal,
        onToken: (token) => {
          accumulated += token;
          if (
            accumulated.includes('Bước nào trong quá trình biến đổi khiến em chọn phương án này') ||
            accumulated.includes('Hướng kiểm tra bản chất:')
          ) {
            setTutorResponse(buildContextualSocraticAnalysis(q));
          } else {
            setTutorResponse(accumulated);
          }
        },
        onError: () => {
          setTutorResponse(buildContextualSocraticAnalysis(q));
        },
        onComplete: () => {
          if (
            !accumulated ||
            accumulated.includes('Bước nào trong quá trình biến đổi khiến em chọn phương án này') ||
            accumulated.includes('Hướng kiểm tra bản chất:')
          ) {
            setTutorResponse(buildContextualSocraticAnalysis(q));
          }
          setTutorStreaming(false);
        }
      });
    } catch {
      if (!accumulated) {
        setTutorResponse(buildContextualSocraticAnalysis(q));
      }
      setTutorStreaming(false);
    }
  };

  const handleOpenFullSocraticModal = (q) => {
    if (!q || !onOpenAiTutorWithContext) return;
    const chosenChar = q.studentChoice;
    const chosenIdx = ['A', 'B', 'C', 'D'].indexOf(chosenChar);
    const correctChar = q.correctChoice || q.correct || 'A';
    const correctIdx = ['A', 'B', 'C', 'D'].indexOf(correctChar);
    onOpenAiTutorWithContext({
      questionId: q.id,
      question: q.content,
      options: q.options,
      skill: q.skill_name,
      selectedWrong: !q.isCorrect && chosenIdx >= 0 ? `${chosenChar}. ${q.options?.[chosenIdx] || ''}` : null,
      correctOption: correctIdx >= 0 ? `${correctChar}. ${q.options?.[correctIdx] || ''}` : correctChar,
      difficultyB: q.bloom ? ((q.bloom - 3) * 0.5).toFixed(2) : 0.25,
      predictedProb: 0.65
    });
  };

  // Filtered submissions
  const filteredSubmissions = useMemo(() => {
    if (typeFilter === 'ALL') return historyList;
    return historyList.filter((item) => (item.examType || 'DIAGNOSTIC') === typeFilter);
  }, [historyList, typeFilter]);

  // Aggregated wrong questions across all submissions (Mistake Notebook)
  const allWrongQuestions = useMemo(() => {
    const list = [];
    historyList.forEach((sub) => {
      (sub.reviewedQuestions || []).forEach((q) => {
        if (!q.isCorrect) {
          list.push({
            ...q,
            id: `${sub.id}_${q.id}`,
            submissionTitle: sub.title,
            completedAt: sub.completedAt
          });
        }
      });
    });
    return list;
  }, [historyList]);

  // Filtered questions inside selected submission
  const rapidSummary = useMemo(
    () => summarizeRapidClicks(selectedSubmission?.reviewedQuestions || []),
    [selectedSubmission]
  );

  const filteredReviewQuestions = useMemo(() => {
    if (!selectedSubmission?.reviewedQuestions) return [];
    if (reviewFilter === 'CORRECT') return selectedSubmission.reviewedQuestions.filter((q) => q.isCorrect);
    if (reviewFilter === 'WRONG') return selectedSubmission.reviewedQuestions.filter((q) => !q.isCorrect);
    if (reviewFilter === 'RAPID') return selectedSubmission.reviewedQuestions.filter((q) => isRapidClickAnswer(q));
    if (reviewFilter === 'FLAGGED') return selectedSubmission.reviewedQuestions.filter((q) => q.isFlagged);
    return selectedSubmission.reviewedQuestions;
  }, [selectedSubmission, reviewFilter]);

  // Overall stats
  const summaryStats = useMemo(() => {
    const totalAttempts = historyList.length;
    let totalQ = 0;
    let totalRight = 0;
    let totalWrong = 0;
    historyList.forEach((s) => {
      const qCount = s.pacing?.totalQuestions || s.reviewedQuestions?.length || 0;
      const rightCount = s.pacing?.totalCorrect ?? (s.reviewedQuestions || []).filter((q) => q.isCorrect).length;
      totalQ += qCount;
      totalRight += rightCount;
      totalWrong += Math.max(0, qCount - rightCount);
    });
    const avgAcc = totalQ > 0 ? Math.round((totalRight / totalQ) * 100) : 0;
    const latestTheta = historyList[0]?.theta_0 ?? 0;
    return { totalAttempts, totalQ, totalRight, totalWrong, avgAcc, latestTheta };
  }, [historyList]);

  const formatDate = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Vừa xong';
    }
  };

  // ============================================================================
  // VIEW 1: DETAILED SUBMISSION REVIEW (WHEN A STUDENT CLICKS A PAST EXAM)
  // ============================================================================
  if (selectedSubmission) {
    const totalCorrect =
      selectedSubmission.pacing?.totalCorrect ??
      (selectedSubmission.reviewedQuestions || []).filter((q) => q.isCorrect).length;
    const totalQuestions =
      selectedSubmission.pacing?.totalQuestions ||
      (selectedSubmission.reviewedQuestions || []).length ||
      1;
    const accPct = Math.round((totalCorrect / totalQuestions) * 100);

    return (
      <div className="space-y-6 animate-fade pb-12">
        {/* Top Back Navigation Bar */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 border-[3px] border-slate-700/80 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_20px_44px_-10px_rgba(0,0,0,0.32),0_8px_18px_-4px_rgba(0,0,0,0.18)] text-white">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedSubmission(null)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FACC15] hover:text-yellow-300 mb-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{isParent ? 'Quay lại Danh sách Lịch sử bài thi của con' : 'Quay lại Danh sách Lịch sử làm bài'}</span>
            </button>
            <h2 className="text-lg sm:text-xl font-black text-white flex flex-wrap items-center gap-2.5">
              <span>{cleanExamTitle(selectedSubmission.title, selectedSubmission.examType)}</span>
              <span
                className="text-[11px] px-2.5 py-0.5 rounded-full border font-bold bg-white/10 text-[#FACC15] border-white/20"
              >
                {EXAM_TYPE_LABELS[selectedSubmission.examType]?.label || 'Khảo sát ĐGNL'}
              </span>
            </h2>
            <p className="text-xs text-slate-300">
              {isParent && resolvedStudentName ? (
                <>Bài thi của: <strong className="text-[#FACC15]">{resolvedStudentName}</strong> • </>
              ) : null}
              Hoàn thành lúc: <strong className="text-white">{formatDate(selectedSubmission.completedAt)}</strong> • Bấm vào bất kỳ câu hỏi nào bên dưới để xem đáp án giải chi tiết và gợi ý phương pháp giải.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-300">Kết quả làm bài</div>
              <div className="text-base font-black text-[#FACC15]">
                {totalCorrect}/{totalQuestions} câu ({accPct}%)
              </div>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-300">
                {isParent ? 'Đánh giá năng lực' : 'Ước lượng năng lực'}
              </div>
              <div className="text-sm font-black text-cyan-200">
                {formatThetaDisplay(selectedSubmission.theta_0, isParent).label}
              </div>
            </div>
          </div>
        </div>

        {/* AI Commentary Banner */}
        {selectedSubmission.ai_commentary && (
          <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-slate-50 border-[3px] border-blue-300/85 rounded-2xl p-5 text-xs sm:text-sm text-slate-800 flex items-start gap-3.5 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.13),0_4px_10px_-3px_rgba(0,0,0,0.06)]">
            <div className="p-2.5 rounded-xl bg-blue-600 text-[#FACC15] shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="font-black text-blue-900 text-xs uppercase tracking-wider">
                Nhận Xét Sư Phạm &amp; Định Hướng Ôn Tập Từ Trợ Lý AI:
              </div>
              <div className="leading-relaxed text-slate-700 font-medium">{selectedSubmission.ai_commentary}</div>
            </div>
          </div>
        )}

        {/* Radar Chart & Skill Priors P(L0) in History Detail */}
        {((Array.isArray(selectedSubmission.radar_chart) && selectedSubmission.radar_chart.length > 0) ||
          (Array.isArray(selectedSubmission.skill_priors) && selectedSubmission.skill_priors.length > 0)) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {Array.isArray(selectedSubmission.radar_chart) && selectedSubmission.radar_chart.length > 0 && (
              <div className="lg:col-span-5 bg-white border-[3px] border-slate-300/90 rounded-3xl p-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                    <BarChart3 className="w-4 h-4 text-blue-600" />
                    <span>Biểu Đồ Radar Năng Lực ĐGNL</span>
                  </div>
                  <span className="text-xs font-bold text-slate-500">Thang đo %</span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={selectedSubmission.radar_chart}>
                      <PolarGrid stroke="#cbd5e1" />
                      <PolarAngleAxis dataKey="domain_name" tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#94a3b8" />
                      <Radar name="Điểm Thí Sinh" dataKey="student_pct" stroke="#2563eb" fill="#2563eb" fillOpacity={0.45} />
                      {selectedSubmission.radar_chart.some((item) => Number.isFinite(item.benchmark_pct)) && (
                        <Radar name="Chuẩn Mục Tiêu" dataKey="benchmark_pct" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} />
                      )}
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {Array.isArray(selectedSubmission.skill_priors) && selectedSubmission.skill_priors.length > 0 && (
              <div className="lg:col-span-7 bg-white border-[3px] border-slate-300/90 rounded-3xl p-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                    <Brain className="w-4 h-4 text-indigo-600" />
                    <span>Đánh Giá Mức Độ Nắm Vững Theo Dạng Bài</span>
                  </div>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                    {selectedSubmission.skill_priors.length} dạng bài
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                  {selectedSubmission.skill_priors.map((sp, idx) => {
                    const rawPL0 = optionalNumber(sp.p_l0 ?? sp.pL0);
                    const pl0Pct = Number.isFinite(rawPL0) ? Math.round(rawPL0 * 100) : undefined;
                    return (
                      <div
                        key={sp.skill_id || idx}
                        className="p-3.5 rounded-2xl bg-slate-50 border-[3px] border-slate-300/85 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.09)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-black text-slate-900 line-clamp-1">
                            {sp.skill_name || sp.skillName}
                          </div>
                          <span className="text-[11px] font-black text-indigo-700 shrink-0">
                            {Number.isFinite(pl0Pct) ? `${pl0Pct}%` : '?'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                          <span>{sp.domain_name || sp.domainName}</span>
                          <span className="text-blue-700">
                            {Number.isFinite(pl0Pct) ? (pl0Pct >= 75 ? 'Vững kiến thức' : pl0Pct >= 55 ? 'Khá ổn' : 'Cần ôn tập') : '—'}
                          </span>
                        </div>
                        {Number.isFinite(pl0Pct) && <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-blue-600 h-full rounded-full"
                            style={{ width: `${Math.min(100, Math.max(5, pl0Pct))}%` }}
                          />
                        </div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Question Review List + Filter */}
        <div className="bg-white border-[3px] border-slate-300/90 rounded-3xl p-5 sm:p-8 space-y-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <span>Bảng Đáp Án Chi Tiết & Hỏi Gia Sư AI Socratic</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Xem lại phương án đã chọn và lời giải chi tiết
                {rapidSummary.rapidCount > 0 && (
                  <span className="ml-2 font-semibold text-amber-700">
                    · Làm nhanh &lt; 5s: {rapidSummary.rapidCount}/{rapidSummary.answeredCount} câu ({rapidSummary.rapidPct}%)
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-[#FDFBF7] p-1.5 rounded-2xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setReviewFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  reviewFilter === 'ALL'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả ({totalQuestions})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('CORRECT')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  reviewFilter === 'CORRECT'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đúng ({totalCorrect})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('WRONG')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  reviewFilter === 'WRONG'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sai ({totalQuestions - totalCorrect})
              </button>
              {rapidSummary.rapidCount > 0 && (
                <button
                  type="button"
                  onClick={() => setReviewFilter('RAPID')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    reviewFilter === 'RAPID'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-amber-700 hover:text-amber-900'
                  }`}
                >
                  Nhanh &lt; 5s ({rapidSummary.rapidCount})
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {filteredReviewQuestions.map((q, idx) => {
              const isSelected = Boolean(q.studentChoice);
              return (
                <div
                  key={q.id || idx}
                  {...makeQuestionDragProps({
                    questionId: q.id,
                    skill: q.skill_name || q.domain_name || 'Chuyên đề ĐGNL',
                    question: q.content || '',
                    options: q.options || [],
                    selectedWrong: !q.isCorrect ? q.studentChoice : undefined,
                    correctOption: q.correctChoice || q.correct || undefined,
                  })}
                  className={`p-5 sm:p-6 rounded-2xl border-[3px] transition-all space-y-4 cursor-grab active:cursor-grabbing shadow-[0_10px_24px_-6px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] ${
                    q.isCorrect
                      ? 'bg-[#FDFBF7] border-emerald-300'
                      : 'bg-[#FDFBF7] border-rose-300'
                  }`}
                >
                  {/* Question Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-blue-700">
                        Câu {q.question_number || idx + 1}:
                      </span>
                      {q.domain_name && (
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {q.domain_name}
                        </span>
                      )}
                      {q.skill_name && (
                        <span className="text-xs text-slate-500 font-semibold">{q.skill_name}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {(() => {
                        const sec = extractAnswerTimeSeconds(q);
                        const rapid = isRapidClickAnswer(q);
                        if (sec === null) return null;
                        const desc = rapid
                          ? `Trả lời nhanh (${sec}s < 5s) — có dấu hiệu chọn vội hoặc đoán đáp án`
                          : `Thời gian làm câu này: ${sec}s`;
                        return (
                          <span
                            title={desc}
                            className={`group relative inline-flex items-center justify-center cursor-help ${
                              rapid ? 'text-amber-500' : 'text-slate-400'
                            }`}
                          >
                            <Clock className="w-4 h-4" />
                            <span className="pointer-events-none absolute bottom-full right-0 mb-1.5 hidden w-max max-w-60 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-md group-hover:block z-20">
                              {desc}
                            </span>
                          </span>
                        );
                      })()}
                      <span
                        className={`px-3 py-1 rounded-xl text-xs font-black ${
                          q.isCorrect
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isSelected
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {q.isCorrect ? '✅ Chính xác' : isSelected ? '❌ Chưa đúng' : '⚪ Bỏ trống'}
                      </span>
                    </div>
                  </div>

                  {/* Question Stem */}
                  <div className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                    <MathText text={q.content} />
                  </div>

                  {/* Options Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {(q.options || []).map((optText, optIdx) => {
                      const optChar = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                      const isStudentChoice = q.studentChoice === optChar;
                      const isCorrectChoice = (q.correctChoice || q.correct) === optChar;

                      let cardStyle = 'bg-white border-slate-200/90 text-slate-700';
                      if (isCorrectChoice) {
                        cardStyle = 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-bold shadow-xs';
                      } else if (isStudentChoice && !q.isCorrect) {
                        cardStyle = 'bg-rose-50/90 border-rose-400 text-rose-900 font-bold';
                      }

                      return (
                        <div
                          key={optChar}
                          className={`p-3 rounded-xl border text-xs sm:text-sm flex items-start gap-3 ${cardStyle}`}
                        >
                          <div
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                              isCorrectChoice
                                ? 'bg-emerald-600 text-white'
                                : isStudentChoice
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {optChar}
                          </div>
                          <div className="flex-1 pt-0.5 leading-normal">
                            <MathText text={optText} />
                          </div>
                          {isCorrectChoice && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-black border border-emerald-300 shrink-0">
                              Đáp án đúng
                            </span>
                          )}
                          {isStudentChoice && !isCorrectChoice && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 text-rose-800 font-black border border-rose-300 shrink-0">
                              {isParent ? 'Con đã chọn' : 'Bạn đã chọn'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation & Socratic AI Tutor Action Bar */}
                  <div className="p-4 rounded-xl bg-white border border-slate-200/90 text-xs sm:text-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-black text-indigo-700 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        <span>Lời Giải & Hướng Dẫn Tư Duy Chi Tiết:</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAskSocraticTutor(q)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                        >
                          <Bot className="w-3.5 h-3.5 text-blue-600" />
                          <span>💡 Hỏi Gia Sư AI Socratic Về Câu Này</span>
                        </button>

                        {onOpenAiTutorWithContext && (
                          <button
                            type="button"
                            onClick={() => handleOpenFullSocraticModal(q)}
                            className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Chat Socratic Chuyên Sâu</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-slate-700 leading-relaxed font-medium">
                      <MathText text={q.explanation} />
                    </div>

                    {/* Inline Socratic Tutor Stream */}
                    {activeTutorQuestionId === q.id && (
                      <div className="mt-3 p-5 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 border border-blue-500/40 shadow-lg space-y-3 animate-fade-in">
                        <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#FACC15]">
                            <Bot className="w-4 h-4 text-[#FACC15]" />
                            <span>
                              Gia Sư AI Socratic Phân Tích Tư Duy Câu {q.question_number || idx + 1}:
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTutorQuestionId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-slate-200 hover:text-white hover:bg-white/20 cursor-pointer transition-all"
                          >
                            Đóng
                          </button>
                        </div>

                        <div className="text-xs sm:text-sm text-white leading-relaxed">
                          {tutorResponse ? (
                            <MathText text={tutorResponse} className="text-white" />
                          ) : (
                            <div className="flex items-center gap-2 text-[#FACC15] animate-pulse py-2">
                              <Sparkles className="w-4 h-4 animate-spin" />
                              <span>Gia sư Socratic đang phân tích lỗi sai và gợi mở hướng tư duy...</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: SUBMISSION HISTORY LIST & MISTAKE NOTEBOOK
  // ============================================================================
  return (
    <div className="space-y-6 animate-fade pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 border-[3px] border-slate-700/80 rounded-3xl p-6 lg:p-8 text-white shadow-[0_20px_44px_-10px_rgba(0,0,0,0.32),0_8px_18px_-4px_rgba(0,0,0,0.18)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-500/20 text-cyan-300 border border-indigo-400/30 text-xs font-bold uppercase tracking-wider">
            <History className="w-3.5 h-3.5" />
            <span>{isParent ? 'Không Gian Phụ Huynh • Nhật Ký Khảo Thí Của Con' : 'Hồ Sơ Học Thuật & Lịch Sử Khảo Thí'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex flex-wrap items-center gap-2.5">
            <span>{isParent ? `Lịch Sử Bài Thi Của Con${resolvedStudentName ? `: ${resolvedStudentName}` : ''}` : 'Lịch Sử Làm Bài & Sổ Tay Ôn Tập'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            {isParent
              ? `Theo dõi toàn bộ kết quả bài khảo sát năng lực (ĐGNL) và các bài luyện tập của con${resolvedStudentName ? ` (${resolvedStudentName})` : ''}. Bấm vào bài làm bất kỳ để xem chi tiết điểm số, bảng phân tích từng câu hỏi và gợi ý phương pháp giải.`
              : 'Lưu trữ toàn bộ các bài khảo sát ĐGNL, phiếu luyện tập thích ứng và bài kiểm tra chuyên đề đã hoàn thành. Bấm vào bất kỳ bài làm nào để xem lại đáp án chi tiết và hướng dẫn giải.'}
          </p>

          {/* Multi-Child Selector Chips */}
          {isParent && internalChildren.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
              <span className="text-xs text-slate-400 font-bold mr-1">Chọn con:</span>
              {internalChildren.map((c, idx) => {
                const cId = c.studentId || c.id || `child_${idx}`;
                const isSelected = cId === activeChildId;
                return (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => {
                      setActiveChildId(cId);
                      onSelectChildId?.(cId);
                      setSelectedSubmission(null);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FACC15] text-slate-950 shadow-md font-black'
                        : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                    }`}
                  >
                    {c.studentName || 'Học sinh'}
                    {c.grade ? ` (${c.grade})` : ''}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Action: Diagnostic Button (Students) or Refresh Button (Parents) */}
        {!isParent && onStartNewDiagnostic && (
          <button
            type="button"
            onClick={onStartNewDiagnostic}
            className="px-5 py-3.5 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-slate-950 font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Làm Đề Khảo Sát Mới</span>
          </button>
        )}

        {isParent && (
          <button
            type="button"
            onClick={() => loadHistory()}
            disabled={isSyncingBackend}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingBackend ? 'animate-spin' : ''}`} />
            <span>{isSyncingBackend ? 'Đang đồng bộ...' : 'Làm mới danh sách'}</span>
          </button>
        )}
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border-[3px] border-slate-300/90 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.13),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18)] transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
            <History className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng số bài đã làm</div>
            <div className="text-2xl font-black text-slate-900">{summaryStats.totalAttempts} bài</div>
            <div className="text-[11px] text-slate-400 font-medium">Khảo sát &amp; bài luyện tập</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border-[3px] border-slate-300/90 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.13),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18)] transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Độ chính xác trung bình</div>
            <div className="text-2xl font-black text-emerald-600">{summaryStats.avgAcc}%</div>
            <div className="text-[11px] text-slate-400 font-medium">Tỷ lệ câu làm đúng</div>
          </div>
        </div>

        {(() => {
          const thetaInfo = formatThetaDisplay(summaryStats.latestTheta, isParent);
          return (
            <div className="bg-white rounded-2xl p-5 border-[3px] border-slate-300/90 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.13),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18)] transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {isParent ? 'Đánh giá năng lực' : 'Ước lượng năng lực'}
                </div>
                <div className={`text-base sm:text-lg font-black truncate ${thetaInfo.scoreCls}`}>
                  {thetaInfo.label}
                </div>
                <div className="text-[11px] text-slate-400 font-medium truncate">{thetaInfo.sublabel}</div>
              </div>
            </div>
          );
        })()}

        <div className="bg-white rounded-2xl p-5 border-[3px] border-slate-300/90 shadow-[0_12px_28px_-6px_rgba(0,0,0,0.13),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_34px_-6px_rgba(0,0,0,0.18)] transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isParent ? 'Câu con làm chưa đúng' : 'Câu cần ôn lại (Sai)'}
            </div>
            <div className="text-2xl font-black text-rose-600">
              {summaryStats.totalWrong || allWrongQuestions.length} câu
            </div>
            <div className="text-[11px] text-slate-400 font-medium">Cần xem lại phương pháp giải</div>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs: Lịch Sử Bài Làm vs Sổ Tay Lỗi Sai */}
      <div className="bg-white rounded-3xl border-[3px] border-slate-300/90 p-5 sm:p-6 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('submissions')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'submissions'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Danh Sách Đề Đã Làm ({historyList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('mistakes')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'mistakes'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Sổ Tay Câu Làm Chưa Đúng ({summaryStats.totalWrong || allWrongQuestions.length})</span>
            </button>
          </div>

          {activeTab === 'submissions' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'DIAGNOSTIC', label: 'Khảo sát ĐGNL' },
                { id: 'ZPD_QUIZ', label: 'Luyện tập thích ứng' },
                { id: 'TOPIC_QUIZ', label: 'Chuyên đề' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    typeFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TAB 1: SUBMISSIONS LIST */}
        {activeTab === 'submissions' && (
          <div className="space-y-3">
            {filteredSubmissions.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <History className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">Chưa có bài làm nào trong danh mục này</div>
                <p className="text-xs text-slate-500">
                  {isParent
                    ? 'Chưa ghi nhận bài khảo sát hoặc luyện tập nào của con. Khi con hoàn thành bài thi, kết quả sẽ tự động đồng bộ về đây.'
                    : 'Hãy bắt đầu một bài khảo sát hoặc luyện tập để hệ thống lưu lại lịch sử và phân tích đáp án cùng AI.'}
                </p>
              </div>
            ) : (
              filteredSubmissions.map((sub) => {
                const totalCorrect =
                  sub.pacing?.totalCorrect ??
                  (sub.reviewedQuestions || []).filter((q) => q.isCorrect).length;
                const totalQuestions =
                  sub.pacing?.totalQuestions || (sub.reviewedQuestions || []).length || 1;
                const accPct = Math.round((totalCorrect / totalQuestions) * 100);
                const wrongCount = totalQuestions - totalCorrect;

                return (
                  <div
                    key={sub.id}
                    onClick={() => handleSelectSubmission(sub)}
                    className="p-5 rounded-2xl border-[3px] border-slate-300/90 hover:border-blue-400 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] hover:shadow-[0_14px_30px_-6px_rgba(0,0,0,0.17)] bg-slate-50/70 hover:bg-white transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold bg-blue-100 text-blue-700">
                          {EXAM_TYPE_LABELS[sub.examType]?.label || 'Khảo sát ĐGNL (30 câu)'}
                        </span>
                        <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDate(sub.completedAt)}</span>
                        </span>
                        {sub.placement_class && (
                          <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Phân nhóm: {sub.placement_class}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {cleanExamTitle(sub.title, sub.examType)}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-slate-600 font-semibold">
                        <span>
                          Điểm số: <strong className="text-slate-900">{totalCorrect}/{totalQuestions} câu</strong> ({accPct}%)
                        </span>
                        <span className="text-emerald-600">✓ {totalCorrect} câu đúng</span>
                        <span className="text-rose-600">✗ {wrongCount} câu cần xem lại</span>
                        {sub.theta_0 !== undefined && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700">
                            {isParent
                              ? `Năng lực: ${formatThetaDisplay(sub.theta_0, true).label}`
                              : `Ước lượng năng lực: ${formatThetaDisplay(sub.theta_0, false).label}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectSubmission(sub);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Xem Lại Đáp Án &amp; Lời Giải</span>
                      </button>

                      {historyList.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSubmission(e, sub.id)}
                          title="Xóa bản ghi này"
                          className="p-2.5 rounded-xl bg-slate-200/70 hover:bg-rose-100 text-slate-500 hover:text-rose-600 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: MISTAKE NOTEBOOK (ALL WRONG QUESTIONS ACROSS EXAMS) */}
        {activeTab === 'mistakes' && (
          <div className="space-y-4">
            {allWrongQuestions.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <div className="text-sm font-bold text-slate-800">
                  {summaryStats.totalWrong > 0
                    ? 'Nhấn vào bài làm ở tab "Danh Sách Đề Đã Làm" để xem chi tiết đáp án và nạp sổ tay các câu con làm chưa đúng.'
                    : isParent
                    ? 'Tuyệt vời! Con không có câu hỏi làm sai nào tồn đọng.'
                    : 'Tuyệt vời! Bạn không có câu hỏi làm sai nào tồn đọng.'}
                </div>
              </div>
            ) : (
              allWrongQuestions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  {...makeQuestionDragProps({
                    questionId: q.id,
                    skill: q.skill_name || 'Chuyên đề ĐGNL',
                    question: q.content || '',
                    options: q.options || [],
                    selectedWrong: q.studentChoice || undefined,
                    correctOption: q.correctChoice || q.correct || undefined,
                  })}
                  className="p-5 rounded-2xl bg-[#FDFBF7] border-[3px] border-rose-300/90 text-slate-900 space-y-4 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.06)] cursor-grab active:cursor-grabbing"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black">
                        Câu sai #{idx + 1}
                      </span>
                      <span className="text-xs font-bold text-blue-700">{q.skill_name || 'Chuyên đề ĐGNL'}</span>
                      <span className="text-xs text-slate-500">• Từ đề: {q.submissionTitle}</span>
                    </div>
                    <span className="text-xs text-slate-500">{formatDate(q.completedAt)}</span>
                  </div>

                  <div className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                    <MathText text={q.content} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(q.options || []).map((optText, optIdx) => {
                      const optChar = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                      const isStudentChoice = q.studentChoice === optChar;
                      const isCorrectChoice = (q.correctChoice || q.correct) === optChar;

                      let cardStyle = 'bg-white border-slate-200/90 text-slate-700';
                      if (isCorrectChoice) {
                        cardStyle = 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-bold';
                      } else if (isStudentChoice) {
                        cardStyle = 'bg-rose-50/90 border-rose-400 text-rose-900 font-bold';
                      }

                      return (
                        <div key={optChar} className={`p-3 rounded-xl border text-xs sm:text-sm flex items-start gap-3 ${cardStyle}`}>
                          <div
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                              isCorrectChoice
                                ? 'bg-emerald-600 text-white'
                                : isStudentChoice
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {optChar}
                          </div>
                          <div className="flex-1 pt-0.5">
                            <MathText text={optText} />
                          </div>
                          {isCorrectChoice && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-black border border-emerald-300 shrink-0">
                              Đáp án đúng
                            </span>
                          )}
                          {isStudentChoice && !isCorrectChoice && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 text-rose-800 font-black border border-rose-300 shrink-0">
                              {isParent ? 'Con đã chọn' : 'Bạn đã chọn'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-4 rounded-xl bg-white border border-slate-200/90 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-black text-indigo-700 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        <span>Giải thích & Phân tích Socratic:</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAskSocraticTutor(q)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Bot className="w-3.5 h-3.5 text-blue-600" />
                          <span>💡 Hỏi Gia Sư AI Socratic Về Câu Này</span>
                        </button>
                        {onOpenAiTutorWithContext && (
                          <button
                            type="button"
                            onClick={() => handleOpenFullSocraticModal(q)}
                            className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Chat Socratic Chuyên Sâu</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
                      <MathText text={q.explanation} />
                    </div>

                    {activeTutorQuestionId === q.id && (
                      <div className="mt-3 p-5 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 border border-blue-500/40 shadow-lg space-y-3">
                        <div className="flex items-center justify-between border-b border-white/15 pb-2">
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#FACC15]">
                            <Bot className="w-4 h-4 text-[#FACC15]" />
                            <span>Gia Sư AI Socratic Phân Tích Tư Duy:</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTutorQuestionId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-slate-200 hover:text-white cursor-pointer"
                          >
                            Đóng
                          </button>
                        </div>
                        <div className="text-xs sm:text-sm text-white leading-relaxed">
                          {tutorResponse ? (
                            <MathText text={tutorResponse} className="text-white" />
                          ) : (
                            <div className="flex items-center gap-2 text-[#FACC15] animate-pulse py-2">
                              <Sparkles className="w-4 h-4 animate-spin" />
                              <span>Gia sư Socratic đang phân tích lỗi sai...</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
