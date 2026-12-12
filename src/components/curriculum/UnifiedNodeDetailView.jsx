import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Sparkles,
  Zap,
  CheckCircle2,
  Pencil,
  Activity,
  Lightbulb,
  RefreshCw,
  Plus
} from 'lucide-react';
import MathText from '../common/MathText';
import InteractiveMathRenderer from '../common/InteractiveMathRenderer';
import {
  buildTheoryFromChunks,
  buildMethodFromChunks,
  extractKeyFormulasFromChunks,
  cleanPrefix,
  findSavedNodeData,
  isGenericPlaceholder,
  isValidGuid,
  normalizeViText
} from './textbookStateBridge';
import contentService from '../../services/contentService';
import { toast } from '../../context/ToastContext';

/**
 * UnifiedNodeDetailView
 * Hiển thị 3 tầng sư phạm chuẩn mực cho 1 Node (Bài học / Dạng bài):
 * - Tầng 1: Lý Thuyết Trọng Tâm từ SGK Chuẩn (kết nối trực tiếp Vector Chunks từ DB)
 * - Tầng 2: Dạng Đề & Phương Pháp Giải Chuyên Sâu (kèm JSXGraph Interactive Board nhúng trực tiếp)
 * - Tầng 3: Ngân Hàng Câu Hỏi Thực Tế & ĐGNL của Node (truy vấn trực tiếp CSDL qua API 16/17/by-skill)
 */
export default function UnifiedNodeDetailView({
  selectedPattern,
  parentLesson,
  parentChapter,
  matchedSgkChunks = [],
  activeSourceIds = [],
  onOpenStudio,
  onOpenQuickEdit,
  onLaunchAdaptiveQuiz,
  onSelectPattern,
  instructorMode = true
}) {
  // 1. Quản lý tab 3 tầng sư phạm ('theory' | 'method' | 'questions')
  const [activeLayer, setActiveLayer] = useState('theory');
  const [syncVersion, setSyncVersion] = useState(0);

  // Luôn tự đưa về Lý thuyết trọng tâm khi chuyển sang dạng bài khác
  useEffect(() => {
    setActiveLayer('theory');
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
  const [questionFilterLevel, setQuestionFilterLevel] = useState('ALL'); // 'ALL' | 'L1' | 'L2' | 'L3' | 'L4'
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

  // 6. Lọc câu hỏi theo mức độ nhận thức Bloom
  const filteredQuestions = useMemo(() => {
    if (questionFilterLevel === 'ALL') return questions;
    const targetLvl = Number(questionFilterLevel.replace('L', '')) || 2;
    return questions.filter(q => (q.difficultyLevel || q.bloomLevel || 2) === targetLvl);
  }, [questions, questionFilterLevel]);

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
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* HEADER DẠNG BÀI */}
      <div className="px-5 py-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          {(parentChapter?.name || parentLesson?.name) && (
            <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5 flex-wrap">
              {parentChapter?.name && <span className="truncate max-w-[260px]">{parentChapter.name}</span>}
              {parentChapter?.name && parentLesson?.name && <span className="text-slate-300">/</span>}
              {parentLesson?.name && <span className="text-slate-600 truncate max-w-[260px]">{parentLesson.name}</span>}
            </div>
          )}

          <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 leading-snug tracking-tight">
            {selectedPattern?.name}
          </h2>

          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 text-[11px] font-semibold">
              {levelText}
            </span>
            {hasMatchedSgk && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Đã khớp SGK</span>
              </span>
            )}
            <span className="text-[11px] text-slate-500 tabular-nums">
              {loadingQuestions ? 'Đang tải câu hỏi...' : `${questions.length} câu hỏi`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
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
              className="h-8 px-3 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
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
              className="h-8 w-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onLaunchAdaptiveQuiz && onLaunchAdaptiveQuiz(selectedPattern)}
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Luyện tập (5 câu)</span>
          </button>
        </div>
      </div>

      {/* THANH CHUYỂN 3 TẦNG SƯ PHẠM */}
      <div className="px-5 sm:px-6 bg-slate-50/70 border-b border-slate-200 flex items-center gap-1 overflow-x-auto scrollbar-none">
        {[
          { id: 'theory', num: '01', label: 'Lý thuyết trọng tâm' },
          { id: 'method', num: '02', label: 'Phương pháp & Bẫy' },
          { id: 'questions', num: '03', label: 'Câu hỏi luyện tập', count: loadingQuestions ? null : questions.length }
        ].map(tab => {
          const isActive = activeLayer === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveLayer(tab.id)}
              className={`relative px-3 py-2.5 text-xs flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                isActive ? 'text-blue-700 font-semibold' : 'text-slate-500 hover:text-slate-900 font-medium'
              }`}
            >
              <span className={`font-mono text-[10.5px] ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                {tab.num}
              </span>
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                    isActive ? 'bg-blue-100 text-blue-700' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <span className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full bg-blue-600" />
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
            {activeLayer === 'all' && (
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <span className="font-mono text-xs font-bold text-blue-600">01</span>
                <h3 className="text-sm font-bold text-slate-900">Lý thuyết trọng tâm</h3>
              </div>
            )}

            {synthesizedTheory && synthesizedTheory.trim() ? (
              <div className="text-[13px] text-slate-800 leading-relaxed max-h-[520px] overflow-y-auto pr-1">
                <MathText text={synthesizedTheory} />
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
                <div className="text-xs font-semibold text-slate-700">Chưa có nội dung lý thuyết</div>
                <div className="text-[11px] text-slate-500">
                  Mở Studio để bổ sung lý thuyết trọng tâm cho dạng bài này.
                </div>
              </div>
            )}

            {displayedKeyFormulas.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700">
                  Công thức & phương trình đặc trưng ({displayedKeyFormulas.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {displayedKeyFormulas.map((f, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col gap-1"
                    >
                      <span className="text-[11px] font-medium text-slate-500">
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
          <section className={`space-y-4 ${activeLayer === 'all' ? 'pt-5 border-t border-slate-200' : ''}`}>
            {activeLayer === 'all' && (
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <span className="font-mono text-xs font-bold text-blue-600">02</span>
                <h3 className="text-sm font-bold text-slate-900">Phương pháp giải & Ví dụ minh họa</h3>
              </div>
            )}

            {synthesizedMethod && synthesizedMethod.trim() ? (
              <div className="text-[13px] text-slate-800 leading-relaxed">
                <MathText text={synthesizedMethod} />
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
                <div className="text-xs font-semibold text-slate-700">Chưa có hướng dẫn phương pháp giải</div>
                <div className="text-[11px] text-slate-500">
                  Quy trình giải quyết dạng bài đang được cập nhật cho chuyên đề này.
                </div>
              </div>
            )}

            {embeddedGraphTag ? (
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-200 font-semibold border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400" />
                    <span>Mô hình trực quan Toán học & Vật lí</span>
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

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs flex items-start gap-2.5">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-semibold text-amber-950">Lưu ý sư phạm & bẫy tư duy: </span>
                <span className="text-amber-900">
                  {selectedPattern?.pedagogicalNote || 'Chưa có lưu ý sư phạm cho dạng bài này.'}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* TẦNG 3: NGÂN HÀNG CÂU HỎI LUYỆN TẬP */}
        {showQuestions && (
          <section className={`space-y-4 ${activeLayer === 'all' ? 'pt-5 border-t border-slate-200' : ''}`}>
            {activeLayer === 'all' && (
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <span className="font-mono text-xs font-bold text-blue-600">03</span>
                <h3 className="text-sm font-bold text-slate-900">
                  Câu hỏi luyện tập ({loadingQuestions ? '...' : questions.length})
                </h3>
              </div>
            )}

            <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-medium text-slate-500 mr-1">Mức độ:</span>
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
                    onClick={() => setQuestionFilterLevel(key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      questionFilterLevel === key
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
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
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm câu hỏi</span>
                </button>
              )}
            </div>

            {loadingQuestions ? (
              <div className="p-8 text-center text-slate-500 space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-600" />
                <div className="text-xs font-medium">Đang tải danh sách câu hỏi luyện tập...</div>
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
                <FileText className="w-7 h-7 text-slate-300 mx-auto" />
                <div className="text-xs font-semibold text-slate-700">Chưa có câu hỏi luyện tập cho dạng bài này</div>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Chuyên đề này hiện chưa có câu hỏi ở mức độ đã chọn.
                </p>
                {instructorMode && onOpenStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenStudio(selectedPattern)}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 mt-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mở Studio thêm câu hỏi</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[620px] overflow-y-auto pr-1">
                {filteredQuestions.map((q, idx) => {
                  const qId = q.questionId || `q-${idx}`;
                  const isExp = expandedExplanationMap[qId];
                  const optA = q.optionA || q.options?.find(o => (o.key || o.optionKey) === 'A')?.content || '';
                  const optB = q.optionB || q.options?.find(o => (o.key || o.optionKey) === 'B')?.content || '';
                  const optC = q.optionC || q.options?.find(o => (o.key || o.optionKey) === 'C')?.content || '';
                  const optD = q.optionD || q.options?.find(o => (o.key || o.optionKey) === 'D')?.content || '';
                  const correct = (q.correctOption || 'A').toUpperCase();

                  return (
                    <div
                      key={qId}
                      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors space-y-3"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-blue-700 text-xs">
                            Câu {idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                            {(() => {
                              const lvl = Number(q.difficultyLevel || q.bloomLevel || 2);
                              const lvlMap = { 1: 'Nhận biết', 2: 'Thông hiểu', 3: 'Vận dụng', 4: 'Vận dụng cao' };
                              return lvlMap[lvl] || `Mức độ ${lvl}`;
                            })()}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-semibold">
                            Đáp án {correct}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExplanation(qId)}
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                        >
                          {isExp ? 'Ẩn lời giải' : 'Xem lời giải'}
                        </button>
                      </div>

                      <div className="text-[13px] font-medium text-slate-900 leading-relaxed">
                        <MathText text={q.contentLatex || q.content || ''} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                              className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                                isCorrect
                                  ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold'
                                  : 'bg-slate-50/70 border-slate-200/80 text-slate-700'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                  isCorrect ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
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
                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-800 leading-relaxed space-y-1">
                          <div className="font-semibold text-slate-900">Lời giải chi tiết</div>
                          <div className="whitespace-pre-line text-slate-700">
                            <MathText text={q.explanation || 'Chưa có lời giải chi tiết cho câu hỏi này.'} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
