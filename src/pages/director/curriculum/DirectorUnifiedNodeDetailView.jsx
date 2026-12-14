import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Sparkles,
  Zap,
  CheckCircle2,
  Pencil,
  Activity,
  Lightbulb,
  Plus,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import MathText from '../../../components/common/MathText.jsx';
import InteractiveMathRenderer from '../../../components/common/InteractiveMathRenderer.jsx';
import {
  buildTheoryFromChunks,
  buildMethodFromChunks,
  extractKeyFormulasFromChunks,
  cleanPrefix,
  findSavedNodeData,
  isGenericPlaceholder,
  isValidGuid,
  normalizeViText
} from '../../../components/curriculum/textbookStateBridge.js';
import contentService from '../../../services/contentService.js';
import { toast } from '../../../context/ToastContext.jsx';

const QUESTIONS_PER_PAGE = 4;

const getPaginationTokens = (current, total) => {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const tokens = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) tokens.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) tokens.push(p);
  if (end < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
};

/**
 * UnifiedNodeDetailView
 * Hiển thị 3 tầng sư phạm chuẩn mực cho 1 Node (Bài học / Dạng bài):
 * - Tầng 1: Lý Thuyết Trọng Tâm từ SGK Chuẩn (kết nối trực tiếp Vector Chunks từ DB)
 * - Tầng 2: Dạng Đề & Phương Pháp Giải Chuyên Sâu (kèm JSXGraph Interactive Board nhúng trực tiếp)
 * - Tầng 3: Ngân Hàng Câu Hỏi Thực Tế & ĐGNL của Node (truy vấn trực tiếp CSDL qua API 16/17/by-skill)
 */
export default function DirectorUnifiedNodeDetailView({
  selectedPattern,
  parentLesson,
  parentChapter,
  matchedSgkChunks = [],
  activeSourceIds = [],
  onOpenStudio,
  onOpenQuickEdit,
  onLaunchAdaptiveQuiz,
  onSelectPattern,
  instructorMode = true,
  showPracticeAction = true
}) {
  // 1. Quản lý tab 3 tầng sư phạm ('theory' | 'method' | 'questions')
  const [activeLayer, setActiveLayer] = useState('theory');
  const [syncVersion, setSyncVersion] = useState(0);
  const [questionFilterLevel, setQuestionFilterLevel] = useState('ALL'); // 'ALL' | 'L1' | 'L2' | 'L3' | 'L4'
  const [questionPage, setQuestionPage] = useState(1);

  // Luôn tự đưa về Lý thuyết trọng tâm & trang 1 khi chuyển sang dạng bài khác
  useEffect(() => {
    setActiveLayer('theory');
    setQuestionFilterLevel('ALL');
    setQuestionPage(1);
  }, [selectedPattern?.patternId]);

  // Lắng nghe sự kiện đồng bộ real-time khi bên SGK lưu/sửa/xóa sách
  useEffect(() => {
    const bump = () => setSyncVersion(v => v + 1);
    window.addEventListener('veval:textbook-saved', bump);
    window.addEventListener('veval:textbook-deleted', bump);
    window.addEventListener('veval:curriculum-synced', bump);
    return () => {
      window.removeEventListener('veval:textbook-saved', bump);
      window.removeEventListener('veval:textbook-deleted', bump);
      window.removeEventListener('veval:curriculum-synced', bump);
    };
  }, []);

  // Tra cứu dữ liệu mới nhất bên SGK (chỉ duyệt các sourceId còn tồn tại trong DB, triệt tiêu bóng ma sách đã xóa)
  const savedSgkNode = useMemo(() => {
    if (!selectedPattern) return null;
    return findSavedNodeData(parentLesson?.name || '', selectedPattern?.name || '', activeSourceIds);
  }, [parentLesson?.name, selectedPattern?.name, activeSourceIds, syncVersion]);

  const detectedSub = useMemo(() => {
    if (matchedSgkChunks && matchedSgkChunks.length > 0 && matchedSgkChunks[0]?.subjectCode) {
      return String(matchedSgkChunks[0].subjectCode).toUpperCase();
    }
    const ctxLabel = normalizeViText(`${parentChapter?.name || ''} ${parentLesson?.name || ''} ${selectedPattern?.name || ''}`);
    if (ctxLabel.includes('hóa') || ctxLabel.includes('nguyên tử') || ctxLabel.includes('phản ứng') || ctxLabel.includes('halogen') || ctxLabel.includes('ester') || ctxLabel.includes('hydrocarbon')) return 'CHEM';
    if (ctxLabel.includes('vật lí') || ctxLabel.includes('chuyển động') || ctxLabel.includes('newton') || ctxLabel.includes('động lượng')) return 'PHYS';
    if (ctxLabel.includes('sinh học') || ctxLabel.includes('di truyền')) return 'BIO';
    if (ctxLabel.includes('toán') || ctxLabel.includes('hàm số') || ctxLabel.includes('xác suất') || ctxLabel.includes('vectơ')) return 'MATH';
    return '';
  }, [matchedSgkChunks, parentChapter?.name, parentLesson?.name, selectedPattern?.name]);

  // 2. State Ngân hàng câu hỏi thực tế của Node
  const [questions, setQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [expandedExplanationMap, setExpandedExplanationMap] = useState({});

  // 3. Tự động truy vấn câu hỏi thực tế từ Content Service (Database) & hợp nhất câu hỏi SGK còn hiệu lực
  useEffect(() => {
    let isMounted = true;
    const fetchNodeQuestions = async () => {
      const patternId = selectedPattern?.patternId;
      if (!patternId) {
        setQuestions([]);
        return;
      }

      setLoadingQuestions(true);
      const localExercises = Array.isArray(savedSgkNode?.pattern?.exercises)
        ? savedSgkNode.pattern.exercises.map((ex, idx) => ({
            questionId: ex.id || `sgk-q-${idx}`,
            contentLatex: ex.contentLatex || ex.stem || ex.content || '',
            optionA: ex.optionA || ex.options?.[0] || '',
            optionB: ex.optionB || ex.options?.[1] || '',
            optionC: ex.optionC || ex.options?.[2] || '',
            optionD: ex.optionD || ex.options?.[3] || '',
            correctOption: typeof ex.correctOption === 'string'
              ? ex.correctOption
              : String.fromCharCode(65 + (Number(ex.correctIndex) || 0)),
            explanation: ex.explanation || ex.solution || '',
            difficultyLevel: Number(ex.difficultyLevel || ex.bloomLevel) || 2
          }))
        : [];

      try {
        // Truy vấn câu hỏi từ CSDL thông qua API Content Service (chỉ gọi khi patternId là GUID chuẩn)
        const res = isValidGuid(patternId) ? await contentService.getQuestionsBySkill(patternId) : [];
        if (isMounted && res) {
          const list = Array.isArray(res) ? res : (res.questions || []);

          // Gộp không trùng lặp giữa CSDL Content Service và câu hỏi mới sinh bên SGK
          const combined = [...list];
          localExercises.forEach(locQ => {
            const locText = (locQ.content || locQ.contentLatex || '').trim();
            const exists = combined.some(q => (q.content || q.contentLatex || '').trim() === locText);
            if (!exists && locText) {
              combined.push(locQ);
            }
          });

          setQuestions(combined);
        }
      } catch (err) {
        // Fallback: Lấy từ câu hỏi SGK còn hiệu lực hoặc sampleQuestion nếu API chưa có
        if (isMounted) {
          const fallbackList = [...localExercises];
          if (fallbackList.length === 0 && selectedPattern.sampleQuestion) {
            fallbackList.push({
              questionId: 'sample-' + (selectedPattern.patternId || '0'),
              contentLatex: selectedPattern.sampleQuestion.content,
              optionA: selectedPattern.sampleQuestion.options?.[0] || '',
              optionB: selectedPattern.sampleQuestion.options?.[1] || '',
              optionC: selectedPattern.sampleQuestion.options?.[2] || '',
              optionD: selectedPattern.sampleQuestion.options?.[3] || '',
              correctOption: String.fromCharCode(65 + (selectedPattern.sampleQuestion.correct || 0)),
              explanation: selectedPattern.sampleQuestion.explanation,
              difficultyLevel: 2
            });
          }
          setQuestions(fallbackList);
        }
      } finally {
        if (isMounted) setLoadingQuestions(false);
      }
    };

    fetchNodeQuestions();
    return () => { isMounted = false; };
  }, [selectedPattern?.patternId, selectedPattern?.name, savedSgkNode, syncVersion]);

  // 4. Tổng hợp lý thuyết thuần đồng nhất 100% với bên SGK:
  //    Ưu tiên 1: Lý thuyết giảng viên vừa chỉnh sửa / AI mở rộng bên SGK (còn hiệu lực trong DB)
  //    Ưu tiên 2: Dữ liệu thực tế từ cuốn SGK mới nhất đang khớp trong DB (matchedSgkChunks) — không để dữ liệu seed cũ đè lên sách mới
  //    Ưu tiên 3: Lý thuyết đã lưu trong Content Service DB (nếu chưa nạp sách SGK cho bài này)
  const synthesizedTheory = useMemo(() => {
    if (savedSgkNode?.pattern?.isEdited && savedSgkNode?.pattern?.theoryRecap && !isGenericPlaceholder(savedSgkNode.pattern.theoryRecap)) {
      return savedSgkNode.pattern.theoryRecap;
    }
    if (savedSgkNode?.lesson?.isEdited && savedSgkNode?.lesson?.theory && !isGenericPlaceholder(savedSgkNode.lesson.theory)) {
      return savedSgkNode.lesson.theory;
    }
    if (matchedSgkChunks && matchedSgkChunks.length > 0) {
      const pure = buildTheoryFromChunks(matchedSgkChunks, parentLesson?.name || selectedPattern?.name || '', detectedSub);
      if (pure && pure.trim() && !isGenericPlaceholder(pure)) return pure;
    }
    if (selectedPattern?.theoryRecap && selectedPattern.theoryRecap.trim() && !isGenericPlaceholder(selectedPattern.theoryRecap)) {
      return selectedPattern.theoryRecap;
    }
    return '';
  }, [savedSgkNode, matchedSgkChunks, parentLesson?.name, selectedPattern?.name, selectedPattern?.theoryRecap, detectedSub]);

  // 4.1. Công thức KaTeX đặc trưng đồng bộ trực tiếp từ SGK chunks + bài học đã lưu + CSDL
  const displayedKeyFormulas = useMemo(() => {
    const out = [];
    const seen = new Set();
    const pushItem = (f) => {
      const latex = typeof f === 'string' ? f.trim() : (f?.latex || '').trim();
      if (!latex) return;
      const norm = latex.replace(/^\$+|\$+$/g, '').trim().toLowerCase();
      if (!norm || seen.has(norm)) return;
      seen.add(norm);
      out.push(typeof f === 'string' ? { label: 'Công thức', latex: latex.replace(/^\$+|\$+$/g, '').trim() } : f);
    };

    if (matchedSgkChunks && matchedSgkChunks.length > 0) {
      extractKeyFormulasFromChunks(matchedSgkChunks).forEach(pushItem);
    }
    (savedSgkNode?.lesson?.keyFormulas || []).forEach(pushItem);
    (selectedPattern?.keyFormulas || []).forEach(pushItem);
    return out;
  }, [matchedSgkChunks, savedSgkNode?.lesson?.keyFormulas, selectedPattern?.keyFormulas]);

  // 4.2. Phương pháp giải đồng bộ 100% với Khối 2 bên SGK (ưu tiên biên soạn mới -> tổng hợp từ SGK mới nhất -> CSDL Content Service)
  const synthesizedMethod = useMemo(() => {
    const savedMethod = (savedSgkNode?.pattern?.solutionMethod && !isGenericPlaceholder(savedSgkNode.pattern.solutionMethod))
      ? savedSgkNode.pattern.solutionMethod.trim()
      : ((savedSgkNode?.pattern?.method && !isGenericPlaceholder(savedSgkNode.pattern.method)) ? savedSgkNode.pattern.method.trim() : '');

    if (savedMethod && (savedSgkNode?.pattern?.isEdited || savedMethod.includes('\n') || savedMethod.length >= 140)) {
      return savedMethod;
    }

    const dbMethod = (selectedPattern?.solutionMethod && !isGenericPlaceholder(selectedPattern.solutionMethod))
      ? selectedPattern.solutionMethod.trim()
      : '';

    if (matchedSgkChunks && matchedSgkChunks.length > 0) {
      const fromSgk = buildMethodFromChunks(
        matchedSgkChunks,
        { title: parentLesson?.name || '', keyFormulas: displayedKeyFormulas.map(f => f.latex || f) },
        { name: selectedPattern?.name || '', method: savedMethod || (dbMethod.length < 140 ? dbMethod : '') },
        detectedSub
      );
      if (fromSgk && !isGenericPlaceholder(fromSgk)) {
        return fromSgk;
      }
    }

    return dbMethod || savedMethod || '';
  }, [savedSgkNode, matchedSgkChunks, parentLesson?.name, selectedPattern?.name, selectedPattern?.solutionMethod, displayedKeyFormulas, detectedSub]);

  // 5. Trích xuất tag đồ thị JSXGraph từ phương pháp giải hoặc đề mẫu
  const embeddedGraphTag = useMemo(() => {
    const textSources = [
      selectedPattern?.solutionMethod,
      selectedPattern?.theoryRecap,
      selectedPattern?.sampleQuestion?.content,
      selectedPattern?.sampleQuestion?.explanation
    ].filter(Boolean);

    for (const src of textSources) {
      const match = src.match(/(\[MATH_GRAPH_3D\][\s\S]*?\[\/MATH_GRAPH_3D\]|\[MATH_GRAPH\][\s\S]*?\[\/MATH_GRAPH\]|\[MATH_GEOMETRY_2D\][\s\S]*?\[\/MATH_GEOMETRY_2D\])/i);
      if (match) return match[0];
    }
    return null;
  }, [selectedPattern]);

  // 6. Lọc & phân trang câu hỏi theo mức độ nhận thức Bloom
  const filteredQuestions = useMemo(() => {
    if (questionFilterLevel === 'ALL') return questions;
    const targetLvl = Number(questionFilterLevel.replace('L', '')) || 2;
    return questions.filter(q => (q.difficultyLevel || q.bloomLevel || 2) === targetLvl);
  }, [questions, questionFilterLevel]);

  const totalQuestionPages = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE));
  const safeQuestionPage = Math.min(questionPage, totalQuestionPages);
  const questionStartOffset = (safeQuestionPage - 1) * QUESTIONS_PER_PAGE;
  const paginatedQuestions = useMemo(
    () => filteredQuestions.slice(questionStartOffset, questionStartOffset + QUESTIONS_PER_PAGE),
    [filteredQuestions, questionStartOffset]
  );
  const questionStartIdx = filteredQuestions.length === 0 ? 0 : questionStartOffset + 1;
  const questionEndIdx = Math.min(questionStartOffset + QUESTIONS_PER_PAGE, filteredQuestions.length);

  const toggleExplanation = (qId) => {
    setExpandedExplanationMap(prev => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  const showTheory = activeLayer === 'theory';
  const showMethod = activeLayer === 'method';
  const showQuestions = activeLayer === 'questions';

  const levelText = useMemo(() => {
    const raw = String(selectedPattern?.level || '').trim();
    const num = Number(selectedPattern?.bloomLevel || selectedPattern?.difficultyLevel || (raw.match(/(\d)/)?.[1] || 0));
    if (num === 1 || /nhận biết/i.test(raw)) return 'Nhận biết';
    if (num === 2 || /thông hiểu/i.test(raw)) return 'Thông hiểu';
    if (num === 3 || /vận dụng(?!\s*cao)/i.test(raw)) return 'Vận dụng';
    if (num >= 4 || /vận dụng cao/i.test(raw)) return 'Vận dụng cao';
    return raw.replace(/bloom\s*l?\d*\s*[:•\-–]?\s*/gi, '').replace(/^l\d+\s*[:•\-–]?\s*/i, '').trim() || 'Vận dụng';
  }, [selectedPattern]);

  const hasMatchedSgk = matchedSgkChunks && matchedSgkChunks.length > 0;

  return (
    <div className="bg-white rounded-2xl border-2 border-slate-300/90 shadow-[0_14px_36px_-8px_rgba(71,85,105,0.26),0_6px_16px_-4px_rgba(71,85,105,0.16)] overflow-hidden">
      {/* HEADER DẠNG BÀI */}
      <div className="px-5 py-4 sm:px-6 border-b-2 border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          {(parentChapter?.name || parentLesson?.name) && (
            <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5 flex-wrap">
              {parentChapter?.name && <span className="truncate max-w-[340px]">{parentChapter.name}</span>}
              {parentChapter?.name && parentLesson?.name && <span className="text-slate-300">/</span>}
              {parentLesson?.name && <span className="text-slate-700 font-semibold truncate max-w-[340px]">{parentLesson.name}</span>}
            </div>
          )}

          <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug tracking-tight">
            {selectedPattern?.name}
          </h2>

          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 border-2 border-blue-200/80 text-[11px] font-semibold">
              {levelText}
            </span>
            {hasMatchedSgk && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border-2 border-emerald-200/80 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Đã khớp SGK</span>
              </span>
            )}
            <span className="text-xs text-slate-500 font-medium tabular-nums">
              {loadingQuestions ? 'Đang tải câu hỏi...' : `${questions.length} câu hỏi`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenStudio && (
            <button
              type="button"
              onClick={() =>
                onOpenStudio({
                  ...selectedPattern,
                  theoryRecap: synthesizedTheory || selectedPattern?.theoryRecap || '',
                  solutionMethod: synthesizedMethod || selectedPattern?.solutionMethod || ''
                })
              }
              className="min-h-[36px] px-3.5 rounded-xl bg-white hover:bg-blue-50 border-2 border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 text-xs font-semibold flex items-center gap-1.5 shadow-[0_3px_10px_-3px_rgba(71,85,105,0.18)] transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Studio</span>
            </button>
          )}
          {instructorMode && onOpenQuickEdit && (
            <button
              type="button"
              onClick={() => onOpenQuickEdit(selectedPattern)}
              title="Sửa nhanh dạng bài"
              className="min-h-[36px] w-9 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-900 flex items-center justify-center shadow-[0_3px_10px_-3px_rgba(71,85,105,0.16)] transition-all cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          {showPracticeAction && onLaunchAdaptiveQuiz && (
            <button
              type="button"
              onClick={() => onLaunchAdaptiveQuiz(selectedPattern)}
              className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-[0_4px_12px_-3px_rgba(37,99,235,0.4)] transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Luyện tập (5 câu)</span>
            </button>
          )}
        </div>
      </div>

      {/* THANH CHUYỂN 3 TẦNG SƯ PHẠM (XANH DƯƠNG ĐỒNG BỘ, BỎ SỐ 01/02/03) */}
      <div className="px-5 sm:px-6 py-3.5 bg-slate-50/60 border-b-2 border-slate-200 flex flex-wrap items-center gap-2" role="tablist">
        {[
          { id: 'theory', label: 'Lý thuyết trọng tâm' },
          { id: 'method', label: 'Phương pháp & Bẫy' },
          { id: 'questions', label: 'Câu hỏi luyện tập', count: loadingQuestions ? null : questions.length }
        ].map(tab => {
          const isActive = activeLayer === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveLayer(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap border-2 transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 border-blue-600 text-white shadow-[0_4px_12px_-3px_rgba(37,99,235,0.45)]'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 shadow-2xs'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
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

      {/* NỘI DUNG 3 TẦNG SƯ PHẠM */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* TẦNG 1: LÝ THUYẾT TRỌNG TÂM */}
        {showTheory && (
          <section className="space-y-4">
            {synthesizedTheory && synthesizedTheory.trim() ? (
              <div className="text-[13.5px] text-slate-800 leading-relaxed">
                <MathText text={synthesizedTheory} />
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-1">
                <div className="text-xs font-semibold text-slate-700">Chưa có nội dung lý thuyết</div>
                <div className="text-xs text-slate-500">
                  Nội dung lý thuyết trọng tâm cho dạng bài này đang được cập nhật.
                </div>
              </div>
            )}

            {displayedKeyFormulas.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t-2 border-slate-200">
                <div className="text-xs font-bold text-slate-800">
                  Công thức &amp; phương trình đặc trưng ({displayedKeyFormulas.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {displayedKeyFormulas.map((f, idx) => (
                    <div
                      key={idx}
                      className="px-4 py-3 rounded-xl bg-slate-50/80 border-2 border-slate-200 shadow-[0_2px_8px_-3px_rgba(71,85,105,0.12)] flex flex-col gap-1"
                    >
                      <span className="text-[11px] font-semibold text-slate-500">
                        {f.label || `Công thức ${idx + 1}`}
                      </span>
                      <div className="text-slate-900 text-xs font-medium overflow-x-auto py-0.5">
                        <MathText text={`$$${f.latex || f}$$`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* TẦNG 2: PHƯƠNG PHÁP GIẢI & BẪY TƯ DUY */}
        {showMethod && (
          <section className="space-y-4">
            {synthesizedMethod && synthesizedMethod.trim() ? (
              <div className="text-[13.5px] text-slate-800 leading-relaxed">
                <MathText text={synthesizedMethod} />
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-1">
                <div className="text-xs font-semibold text-slate-700">Chưa có hướng dẫn phương pháp giải</div>
                <div className="text-xs text-slate-500">
                  Quy trình giải quyết dạng bài đang được cập nhật cho chuyên đề này.
                </div>
              </div>
            )}

            {embeddedGraphTag ? (
              <div className="p-4 rounded-xl bg-slate-900 border-2 border-slate-800 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.3)] space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-200 font-semibold border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400" />
                    <span>Mô hình trực quan Toán học &amp; Vật lí</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-blue-300 text-[10px] font-mono">
                    Tương tác trực quan
                  </span>
                </div>
                <div className="flex justify-center p-2 bg-slate-950 rounded-lg overflow-hidden">
                  <InteractiveMathRenderer rawTag={embeddedGraphTag} />
                </div>
                <p className="text-[11px] text-slate-400 text-center">
                  Kéo chuột để xoay mô hình 3D hoặc thay đổi tham số trực tiếp trên đồ thị.
                </p>
              </div>
            ) : null}

            <div className="p-4 rounded-xl bg-amber-50/70 border-2 border-amber-200 text-xs flex items-start gap-2.5">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-semibold text-amber-950">Lưu ý sư phạm &amp; bẫy tư duy: </span>
                <span className="text-amber-900">
                  {selectedPattern?.pedagogicalNote || 'Chưa có lưu ý sư phạm cho dạng bài này.'}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* TẦNG 3: NGÂN HÀNG CÂU HỎI LUYỆN TẬP (CÓ PHÂN TRANG) */}
        {showQuestions && (
          <section className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b-2 border-slate-200">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-slate-600 mr-1">Mức độ:</span>
                {[
                  { key: 'ALL', label: 'Tất cả' },
                  { key: 'L1', label: 'Nhận biết' },
                  { key: 'L2', label: 'Thông hiểu' },
                  { key: 'L3', label: 'Vận dụng' },
                  { key: 'L4', label: 'Vận dụng cao' }
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setQuestionFilterLevel(key);
                      setQuestionPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all cursor-pointer ${
                      questionFilterLevel === key
                        ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 shadow-2xs'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {instructorMode && onOpenStudio && (
                <button
                  type="button"
                  onClick={() => onOpenStudio(selectedPattern)}
                  className="px-3.5 py-1.5 bg-white border-2 border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm câu hỏi</span>
                </button>
              )}
            </div>

            {loadingQuestions ? (
              <div className="space-y-3" aria-label="Đang tải danh sách câu hỏi luyện tập">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-32 rounded-xl bg-slate-100 border-2 border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 text-center space-y-2">
                <FileText className="w-7 h-7 text-slate-300 mx-auto" />
                <div className="text-xs font-semibold text-slate-700">Chưa có câu hỏi luyện tập cho dạng bài này</div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Chuyên đề này hiện chưa có câu hỏi ở mức độ đã chọn.
                </p>
                {instructorMode && onOpenStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenStudio(selectedPattern)}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 mt-1 shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mở Studio thêm câu hỏi</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-3.5">
                  {paginatedQuestions.map((q, idx) => {
                    const globalIdx = questionStartOffset + idx;
                    const qId = q.questionId || `q-${globalIdx}`;
                    const isExp = expandedExplanationMap[qId];
                    const optA = q.optionA || q.options?.find(o => (o.key || o.optionKey) === 'A')?.content || '';
                    const optB = q.optionB || q.options?.find(o => (o.key || o.optionKey) === 'B')?.content || '';
                    const optC = q.optionC || q.options?.find(o => (o.key || o.optionKey) === 'C')?.content || '';
                    const optD = q.optionD || q.options?.find(o => (o.key || o.optionKey) === 'D')?.content || '';
                    const correct = (q.correctOption || 'A').toUpperCase();

                    return (
                      <div
                        key={qId}
                        className="p-4 rounded-xl border-2 border-slate-200 bg-white hover:border-slate-300 shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] transition-all space-y-3"
                      >
                        <div className="flex items-center justify-between pb-2.5 border-b-2 border-slate-100 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-blue-700 text-xs tabular-nums">
                              Câu {globalIdx + 1}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
                              {(() => {
                                const lvl = Number(q.difficultyLevel || q.bloomLevel || 2);
                                const lvlMap = { 1: 'Nhận biết', 2: 'Thông hiểu', 3: 'Vận dụng', 4: 'Vận dụng cao' };
                                return lvlMap[lvl] || `Mức độ ${lvl}`;
                              })()}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                              Đáp án {correct}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleExplanation(qId)}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                          >
                            {isExp ? 'Ẩn lời giải' : 'Xem lời giải'}
                          </button>
                        </div>

                        <div className="text-[13.5px] font-medium text-slate-900 leading-relaxed">
                          <MathText text={q.contentLatex || q.content || ''} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {[
                            { key: 'A', text: optA },
                            { key: 'B', text: optB },
                            { key: 'C', text: optC },
                            { key: 'D', text: optD }
                          ].map((opt) => {
                            const isCorrect = opt.key === correct;
                            return (
                              <div
                                key={opt.key}
                                className={`p-3 rounded-xl border-2 text-xs flex items-start gap-2.5 ${
                                  isCorrect
                                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold'
                                    : 'bg-slate-50/70 border-slate-200 text-slate-700'
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                    isCorrect ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-600'
                                  }`}
                                >
                                  {opt.key}
                                </span>
                                <div className="leading-snug pt-0.5">
                                  <MathText text={opt.text} />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {isExp && (
                          <div className="p-3.5 bg-slate-50 rounded-xl border-2 border-slate-200 text-xs text-slate-800 leading-relaxed space-y-1">
                            <div className="font-bold text-slate-900">Lời giải chi tiết</div>
                            <div className="whitespace-pre-line text-slate-700">
                              <MathText text={q.explanation || 'Chưa có lời giải chi tiết cho câu hỏi này.'} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Bar for Questions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-slate-200 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    Hiển thị <strong className="font-semibold text-slate-800">{questionStartIdx}–{questionEndIdx}</strong> trên{' '}
                    <strong className="font-semibold text-slate-800">{filteredQuestions.length}</strong> câu hỏi
                  </span>

                  {totalQuestionPages > 1 && (
                    <nav aria-label="Phân trang câu hỏi luyện tập" className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={safeQuestionPage <= 1}
                        onClick={() => setQuestionPage((p) => Math.max(1, p - 1))}
                        aria-label="Trang trước"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      {getPaginationTokens(safeQuestionPage, totalQuestionPages).map((token) =>
                        typeof token === 'string' ? (
                          <span key={token} className="px-1.5 text-slate-400 select-none">
                            …
                          </span>
                        ) : (
                          <button
                            key={token}
                            type="button"
                            onClick={() => setQuestionPage(token)}
                            aria-current={safeQuestionPage === token ? 'page' : undefined}
                            className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                              safeQuestionPage === token
                                ? 'bg-blue-600 border-2 border-blue-600 text-white shadow-2xs'
                                : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {token}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        disabled={safeQuestionPage >= totalQuestionPages}
                        onClick={() => setQuestionPage((p) => Math.min(totalQuestionPages, p + 1))}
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
          </section>
        )}
      </div>
    </div>
  );
}
