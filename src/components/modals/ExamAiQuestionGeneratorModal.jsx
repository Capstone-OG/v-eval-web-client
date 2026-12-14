import React, { useMemo, useState } from 'react';
import { Check, Loader2, Minus, Plus, RefreshCw, Search, X } from 'lucide-react';
import aiService from '../../services/aiService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatSubjectLabel, getDiscriminationTierMeta, nextLocalId } from '../../utils/examParserUtils.js';
import { extractGradeFromName, foldVietnamese } from '../../utils/examCurriculumMatcher.js';
import {
  BLOOM_LEVEL_DETAILS,
  convertDraftToExamQuestion,
  normalizeGeneratedExerciseToDraft
} from '../../utils/examOrganizerUtils.js';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

const QUESTION_FORMAT_OPTIONS = [
  { id: 'mcq_standard', label: 'Trắc nghiệm 4 lựa chọn', prompt: 'Trắc nghiệm 4 lựa chọn A, B, C, D chuẩn kỳ thi ĐGNL' },
  { id: 'real_world', label: 'Bài toán thực tế', prompt: 'Gắn bối cảnh thực tiễn, đời sống, khoa học hoặc kinh tế' },
  { id: 'data_table', label: 'Bảng số liệu / Đồ thị', prompt: 'Kèm bảng số liệu (Markdown table) hoặc thông số đồ thị cần đọc hiểu' },
  { id: 'true_false_count', label: 'Đúng / Sai nhiều ý', prompt: 'Dạng đếm số mệnh đề đúng/sai (I, II, III, IV) để chọn A/B/C/D' },
  { id: 'reading_context', label: 'Ngữ liệu / Tình huống', prompt: 'Dựa trên đoạn ngữ liệu ngắn hoặc tình huống thí nghiệm' },
  { id: 'trap_error', label: 'Bẫy tư duy / Lỗi sai', prompt: 'Cài phương án nhiễu từ lỗi tính toán hoặc ngộ nhận phổ biến' },
  { id: 'logic_fill', label: 'Suy luận / Điền khuyết', prompt: 'Suy luận logic, điền từ/biểu thức khuyết hoặc sắp xếp trình tự' }
];

const BLOOM_BAR_COLORS = {
  1: 'bg-slate-400',
  2: 'bg-emerald-500',
  3: 'bg-sky-500',
  4: 'bg-indigo-500',
  5: 'bg-amber-500',
  6: 'bg-rose-500'
};

export default function ExamAiQuestionGeneratorModal({
  open,
  onClose,
  controller,
  onNavigateTab,
  activePage,
  RichContentComponent
}) {
  const { toast } = useToast();
  const { currentExam, flatCurriculumNodes = [], orderedView, mutateExam, setSelectedQuestionLocalId } = controller;

  // 01. Skill filters
  const [domainFilter, setDomainFilter] = useState('ALL');
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [chapterFilter, setChapterFilter] = useState('ALL');
  const [skillSearch, setSkillSearch] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState('');

  // 02. Question formats
  const [selectedFormats, setSelectedFormats] = useState(['mcq_standard']);
  const [customFormatText, setCustomFormatText] = useState('');

  // 03. Multi-level Bloom counts
  const [bloomCounts, setBloomCounts] = useState({ 1: 1, 2: 1, 3: 1, 4: 0, 5: 0, 6: 0 });

  // Generation & queue state
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(null);
  const [regeneratingDraftId, setRegeneratingDraftId] = useState(null);
  const [generatedDrafts, setGeneratedDrafts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' | 'added' | 'all'
  const [bloomFilter, setBloomFilter] = useState(0);

  const domainOptions = useMemo(() => {
    const map = new Map();
    (flatCurriculumNodes || []).forEach((n) => {
      const d = n.domainName || 'Tổng hợp';
      map.set(d, (map.get(d) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [flatCurriculumNodes]);

  const chapterOptions = useMemo(() => {
    const map = new Map();
    (flatCurriculumNodes || []).forEach((n) => {
      if (domainFilter !== 'ALL' && (n.domainName || 'Tổng hợp') !== domainFilter) return;
      const g = n.grade || extractGradeFromName(n.chapterName) || extractGradeFromName(n.lessonName);
      if (gradeFilter !== 'ALL' && String(g || '') !== String(gradeFilter)) return;
      const ch = n.chapterName || 'Chưa phân chương';
      map.set(ch, (map.get(ch) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [flatCurriculumNodes, domainFilter, gradeFilter]);

  const filteredSkills = useMemo(() => {
    const q = foldVietnamese(skillSearch);
    return (flatCurriculumNodes || []).filter((n) => {
      if (domainFilter !== 'ALL' && (n.domainName || 'Tổng hợp') !== domainFilter) return false;
      const g = n.grade || extractGradeFromName(n.chapterName) || extractGradeFromName(n.lessonName);
      if (gradeFilter !== 'ALL' && String(g || '') !== String(gradeFilter)) return false;
      if (chapterFilter !== 'ALL' && (n.chapterName || 'Chưa phân chương') !== chapterFilter) return false;
      if (q) {
        const hay = n.searchText || foldVietnamese(`${n.domainName} ${n.chapterName} ${n.lessonName} ${n.patternName}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [flatCurriculumNodes, domainFilter, gradeFilter, chapterFilter, skillSearch]);

  const activeSkillNode = useMemo(() => {
    if (selectedSkillId) {
      const found = (flatCurriculumNodes || []).find((n) => String(n.skillId) === String(selectedSkillId));
      if (found) return found;
    }
    return filteredSkills[0] || flatCurriculumNodes[0] || null;
  }, [selectedSkillId, filteredSkills, flatCurriculumNodes]);

  const totalToGenerate = Object.values(bloomCounts).reduce((s, v) => s + (Number(v) || 0), 0);
  const pendingDrafts = useMemo(() => generatedDrafts.filter((d) => !d._added), [generatedDrafts]);
  const addedDrafts = useMemo(() => generatedDrafts.filter((d) => d._added), [generatedDrafts]);

  const visibleDrafts = useMemo(() => {
    return generatedDrafts.filter((d) => {
      if (statusFilter === 'pending' && d._added) return false;
      if (statusFilter === 'added' && !d._added) return false;
      if (bloomFilter > 0 && Number(d.difficultyLevel) !== bloomFilter) return false;
      return true;
    });
  }, [generatedDrafts, statusFilter, bloomFilter]);

  if (!open || !currentExam) return null;

  const toggleFormat = (id) => {
    setSelectedFormats((prev) => {
      if (prev.includes(id)) {
        return prev.length === 1 && !customFormatText.trim() ? prev : prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const adjustBloomCount = (level, delta) => {
    setBloomCounts((prev) => ({
      ...prev,
      [level]: Math.min(5, Math.max(0, (Number(prev[level]) || 0) + delta))
    }));
  };

  const buildFormatDirective = () => {
    const parts = QUESTION_FORMAT_OPTIONS.filter((f) => selectedFormats.includes(f.id)).map((f) => f.prompt);
    if (customFormatText.trim()) {
      parts.push(`Dạng câu hỏi tùy chỉnh: ${customFormatText.trim()}`);
    }
    return parts.length > 0 ? `Hình thức câu hỏi yêu cầu: ${parts.join('; ')}.` : '';
  };

  const handleGenerate = async () => {
    if (generating) return;
    if (!activeSkillNode) {
      toast.warning('Vui lòng chọn một kỹ năng trước khi sinh câu hỏi.');
      return;
    }
    if (totalToGenerate <= 0) {
      toast.warning('Vui lòng chọn ít nhất 1 câu hỏi ở một trong 6 mức độ.');
      return;
    }

    const activeLevels = BLOOM_LEVEL_DETAILS.filter((b) => (Number(bloomCounts[b.level]) || 0) > 0);
    const grade =
      extractGradeFromName(activeSkillNode.chapterName) ||
      extractGradeFromName(activeSkillNode.lessonName) ||
      activeSkillNode.grade ||
      (gradeFilter !== 'ALL' ? Number(gradeFilter) : 12);
    const formatDirective = buildFormatDirective();

    setGenerating(true);
    setGenProgress({ done: 0, total: activeLevels.length, label: '' });

    const newDrafts = [];
    let failedLevels = 0;

    try {
      for (let i = 0; i < activeLevels.length; i++) {
        const b = activeLevels[i];
        const qty = Number(bloomCounts[b.level]) || 1;
        setGenProgress({
          done: i,
          total: activeLevels.length,
          label: `Đang sinh ${qty} câu ${b.name} (${i + 1}/${activeLevels.length})...`
        });

        try {
          const res = await aiService.generatePatternExercises({
            subject: activeSkillNode.domainName || formatSubjectLabel(currentExam.subjectCode),
            grade,
            chapter: activeSkillNode.chapterName || '',
            lesson: activeSkillNode.lessonName || '',
            patternName: activeSkillNode.patternName || activeSkillNode.lessonName || 'Dạng bài trọng tâm',
            bloomLevel: b.level,
            theoryContext: [
              formatDirective,
              `Chuẩn GDPT 2018 & ĐGNL ĐHQG-HCM, mức độ ${b.name}: ${b.shortDesc}. Kèm lời giải chi tiết rõ ràng.`
            ]
              .filter(Boolean)
              .join(' '),
            count: qty
          });

          const rawList = Array.isArray(res?.exercises) ? res.exercises : Array.isArray(res) ? res : [];
          for (const item of rawList) {
            newDrafts.push({
              ...normalizeGeneratedExerciseToDraft(item, {
                bloomLevel: b.level,
                curriculumNode: activeSkillNode
              }),
              _added: false
            });
          }
        } catch {
          failedLevels += 1;
        }
      }

      if (newDrafts.length > 0) {
        setGeneratedDrafts((prev) => [...newDrafts, ...prev]);
        setStatusFilter('pending');
        setBloomFilter(0);
        toast.success(
          `AI đã sinh ${newDrafts.length} câu hỏi (${activeLevels.length - failedLevels} mức độ) — bấm "Thêm vào đề" để chèn trực tiếp!`
        );
      } else {
        toast.error('Không thể sinh câu hỏi từ AI Engine lúc này. Vui lòng kiểm tra kết nối AI Service.');
      }
    } finally {
      setGenerating(false);
      setGenProgress(null);
    }
  };

  const handleRegenerateSingle = async (draft) => {
    if (regeneratingDraftId || generating) return;
    const node = draft.curriculumNode || activeSkillNode;
    if (!node) return;
    const bloom =
      BLOOM_LEVEL_DETAILS.find((b) => b.level === Number(draft.difficultyLevel)) || BLOOM_LEVEL_DETAILS[1];
    const grade = extractGradeFromName(node.chapterName) || node.grade || 12;

    setRegeneratingDraftId(draft.draftId);
    try {
      const res = await aiService.generatePatternExercises({
        subject: node.domainName || formatSubjectLabel(currentExam.subjectCode),
        grade,
        chapter: node.chapterName || '',
        lesson: node.lessonName || '',
        patternName: node.patternName || node.lessonName || 'Dạng bài trọng tâm',
        bloomLevel: bloom.level,
        theoryContext: [
          'Sinh 1 câu hỏi mới khác hoàn toàn với câu cũ.',
          buildFormatDirective(),
          `Mức độ ${bloom.name}: ${bloom.shortDesc}. Kèm lời giải chi tiết.`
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
        setGeneratedDrafts((prev) =>
          prev.map((d) => (d.draftId === draft.draftId ? { ...replacement, draftId: d.draftId, _added: false } : d))
        );
        toast.success(`Đã tạo lại 1 câu hỏi mới mức ${bloom.name}!`);
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể tạo lại câu hỏi lúc này.');
    } finally {
      setRegeneratingDraftId(null);
    }
  };

  const insertDraftsIntoExam = (draftList) => {
    if (!draftList || draftList.length === 0) return;
    let cursor = (orderedView?.stats?.maxQuestionNumber || 0) + 1;
    const newQuestions = draftList.map((draft) => ({
      ...convertDraftToExamQuestion(draft, cursor++),
      localId: nextLocalId('q')
    }));

    mutateExam((prev) => ({
      ...prev,
      singleQuestions: [...(prev.singleQuestions || []), ...newQuestions]
    }));

    const addedIds = new Set(draftList.map((d) => d.draftId));
    setGeneratedDrafts((prev) =>
      prev.map((d) => (addedIds.has(d.draftId) ? { ...d, _added: true } : d))
    );

    const lastAdded = newQuestions[newQuestions.length - 1];
    if (lastAdded) {
      setSelectedQuestionLocalId?.(lastAdded.localId);
    }

    toast.success(`Đã thêm ${newQuestions.length} câu hỏi trực tiếp vào đề "${currentExam.title}"!`);
    if (activePage !== 'exam-studio') {
      onNavigateTab?.('exam-studio');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[88vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 truncate">
              AI Sinh Câu Hỏi trực tiếp vào đề
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Đề đang soạn: <strong className="text-slate-700">{currentExam.title}</strong> ({orderedView?.stats?.totalQuestions || 0} câu hiện có)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Compact 2-Column Studio */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* LEFT PANE: Compact 3-Step Configuration */}
          <div className="lg:col-span-5 flex flex-col min-h-0 bg-[#FAF9F6]">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Active Skill Strip */}
              <div className="px-3 py-2 rounded-xl bg-white border border-slate-200 border-l-[3px] border-l-blue-600">
                <div className="text-[10.5px] font-semibold text-slate-500 truncate">
                  {activeSkillNode
                    ? `${activeSkillNode.domainName} › ${activeSkillNode.chapterName}`
                    : 'Chưa chọn kỹ năng'}
                </div>
                <div className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                  {activeSkillNode
                    ? activeSkillNode.patternName || activeSkillNode.lessonName
                    : 'Hãy chọn kỹ năng ở mục 01 bên dưới'}
                </div>
              </div>

              {/* 01. Skill Explorer */}
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-4.5 h-4.5 rounded bg-blue-50 text-blue-700 text-[10px] font-black flex items-center justify-center">
                      01
                    </span>
                    <h3 className="text-xs font-extrabold text-slate-900">Chọn kỹ năng mục tiêu</h3>
                  </div>
                  <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                    {filteredSkills.length} / {flatCurriculumNodes.length}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-100">
                  <div className="grid grid-cols-12 divide-x divide-slate-100 bg-slate-50/60">
                    <select
                      value={domainFilter}
                      onChange={(e) => {
                        setDomainFilter(e.target.value);
                        setChapterFilter('ALL');
                      }}
                      className="col-span-8 px-2.5 py-1.5 bg-transparent text-[11px] font-bold text-slate-800 focus:outline-none cursor-pointer"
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
                      className="col-span-4 px-2 py-1.5 bg-transparent text-[11px] font-bold text-slate-800 focus:outline-none cursor-pointer"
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
                    className="w-full px-2.5 py-1.5 bg-slate-50/40 text-[11px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Tất cả Chương ({chapterOptions.length})</option>
                    {chapterOptions.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.count})
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={skillSearch}
                      onChange={(e) => setSkillSearch(e.target.value)}
                      placeholder="Tìm theo tên kỹ năng, dạng bài..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>

                  <div className="max-h-28 overflow-y-auto divide-y divide-slate-100">
                    {filteredSkills.length === 0 ? (
                      <div className="p-3 text-center text-[11px] text-slate-400">Không có kỹ năng khớp bộ lọc.</div>
                    ) : (
                      filteredSkills.slice(0, 60).map((node) => {
                        const active = activeSkillNode?.skillId === node.skillId;
                        return (
                          <button
                            key={node.skillId}
                            type="button"
                            onClick={() => setSelectedSkillId(node.skillId)}
                            className={`w-full text-left px-2.5 py-1.5 transition-colors cursor-pointer border-l-[3px] ${
                              active
                                ? 'border-l-blue-600 bg-blue-50/70 text-blue-900'
                                : 'border-l-transparent hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="text-[11px] font-bold truncate">{node.patternName || node.lessonName}</div>
                            <div className="text-[10px] text-slate-500 truncate">{node.chapterName}</div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </section>

              {/* 02. Question Formats */}
              <section className="space-y-2 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-4.5 h-4.5 rounded bg-blue-50 text-blue-700 text-[10px] font-black flex items-center justify-center">
                      02
                    </span>
                    <h3 className="text-xs font-extrabold text-slate-900">Hình thức câu hỏi</h3>
                  </div>
                  <span className="text-[10.5px] font-bold text-blue-600">
                    {selectedFormats.length + (customFormatText.trim() ? 1 : 0)} dạng
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUESTION_FORMAT_OPTIONS.map((fmt) => {
                    const active = selectedFormats.includes(fmt.id);
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => toggleFormat(fmt.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                          active
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 shrink-0" />}
                        <span>{fmt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={customFormatText}
                  onChange={(e) => setCustomFormatText(e.target.value)}
                  placeholder="+ Dạng khác (VD: Tìm lỗi sai, Ghép cặp, Sắp xếp...)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 bg-white text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </section>

              {/* 03. Multi-Level Bloom Counts */}
              <section className="space-y-2 pt-2 border-t border-slate-200/80">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-4.5 h-4.5 rounded bg-blue-50 text-blue-700 text-[10px] font-black flex items-center justify-center">
                      03
                    </span>
                    <h3 className="text-xs font-extrabold text-slate-900">Phân bổ mức độ &amp; số câu</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10.5px] font-extrabold tabular-nums">
                    Tổng: {totalToGenerate} câu
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setBloomCounts({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 })}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-blue-50 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                  >
                    Đều 6 mức (6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBloomCounts({ 1: 1, 2: 2, 3: 2, 4: 1, 5: 0, 6: 0 })}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-blue-50 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                  >
                    Chuẩn ĐGNL (6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBloomCounts({ 1: 0, 2: 0, 3: 1, 4: 1, 5: 1, 6: 1 })}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-blue-50 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                  >
                    Vận dụng cao (4)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBloomCounts({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 })}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-rose-50 text-[10.5px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    Đặt về 0
                  </button>
                </div>

                {/* Proportion bar */}
                {totalToGenerate > 0 && (
                  <div className="h-1.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-200/70">
                    {BLOOM_LEVEL_DETAILS.map((b) => {
                      const val = Number(bloomCounts[b.level]) || 0;
                      if (val === 0) return null;
                      return (
                        <div
                          key={b.level}
                          style={{ width: `${(val / totalToGenerate) * 100}%` }}
                          className={`${BLOOM_BAR_COLORS[b.level]} h-full transition-all`}
                          title={`${b.name}: ${val} câu`}
                        />
                      );
                    })}
                  </div>
                )}

                {/* 2x3 Compact Steppers */}
                <div className="grid grid-cols-2 gap-1.5">
                  {BLOOM_LEVEL_DETAILS.map((b) => {
                    const val = Number(bloomCounts[b.level]) || 0;
                    return (
                      <div
                        key={b.level}
                        className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-1.5 transition-colors ${
                          val > 0 ? 'bg-white border-blue-200 shadow-2xs' : 'bg-white/60 border-slate-200'
                        }`}
                      >
                        <span className="text-[11px] font-extrabold text-slate-800 truncate">{b.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={val <= 0}
                            onClick={() => adjustBloomCount(b.level, -1)}
                            className="w-5.5 h-5.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer disabled:opacity-30"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center text-[11px] font-mono font-extrabold text-slate-900 tabular-nums">
                            {val}
                          </span>
                          <button
                            type="button"
                            disabled={val >= 5}
                            onClick={() => adjustBloomCount(b.level, 1)}
                            className="w-5.5 h-5.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer disabled:opacity-30"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Sticky Generate Footer */}
            <div className="p-3.5 border-t border-slate-200 bg-white shrink-0">
              <button
                type="button"
                disabled={generating || totalToGenerate <= 0 || !activeSkillNode}
                onClick={handleGenerate}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="truncate">{genProgress?.label || `Đang sinh ${totalToGenerate} câu hỏi...`}</span>
                  </>
                ) : (
                  <span>AI Sinh {totalToGenerate} câu hỏi ngay</span>
                )}
              </button>
            </div>
          </div>

          {/* RIGHT PANE: Detailed Preview & Direct Insert into Exam */}
          <div className="lg:col-span-7 flex flex-col min-h-0 bg-white">
            {/* Queue Toolbar */}
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 space-y-2 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'pending', label: `Chờ thêm (${pendingDrafts.length})` },
                    { id: 'added', label: `Đã thêm (${addedDrafts.length})` },
                    { id: 'all', label: `Tất cả (${generatedDrafts.length})` }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStatusFilter(t.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        statusFilter === t.id
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {pendingDrafts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => insertDraftsIntoExam(pendingDrafts)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm tất cả vào đề ({pendingDrafts.length})</span>
                  </button>
                )}
              </div>

              {generatedDrafts.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setBloomFilter(0)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                      bloomFilter === 0
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Tất cả mức
                  </button>
                  {BLOOM_LEVEL_DETAILS.map((b) => (
                    <button
                      key={b.level}
                      type="button"
                      onClick={() => setBloomFilter(bloomFilter === b.level ? 0 : b.level)}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                        bloomFilter === b.level ? b.activeClass : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cards List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {visibleDrafts.length === 0 ? (
                <div className="h-full min-h-[260px] rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center text-center p-6 space-y-1.5">
                  <div className="text-xs font-extrabold text-slate-700">
                    {generatedDrafts.length === 0
                      ? 'Chưa có câu hỏi AI nào được sinh'
                      : 'Không có câu hỏi thuộc bộ lọc hiện tại'}
                  </div>
                  <p className="text-[11px] text-slate-500 max-w-sm">
                    Chọn kỹ năng, hình thức và số câu cho từng mức độ ở cột trái rồi bấm <strong>AI Sinh câu hỏi ngay</strong>.
                  </p>
                </div>
              ) : (
                visibleDrafts.map((draft, idx) => {
                  const bloom =
                    BLOOM_LEVEL_DETAILS.find((b) => b.level === Number(draft.difficultyLevel)) || BLOOM_LEVEL_DETAILS[1];
                  const dMeta = getDiscriminationTierMeta(draft.itemDiscriminationA, draft.discriminationTier);
                  const isRegen = regeneratingDraftId === draft.draftId;

                  return (
                    <article
                      key={draft.draftId}
                      className={`rounded-xl border overflow-hidden ${
                        draft._added ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="px-3.5 py-2 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-mono font-extrabold text-slate-500">#{idx + 1}</span>
                          <span className={`px-2 py-0.5 rounded-md border text-[10.5px] font-extrabold ${bloom.chipClass}`}>
                            {bloom.name}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold tabular-nums ${dMeta.badgeClass}`}>
                            Độ phân hóa: {(Number(draft.itemDiscriminationA) || dMeta.value).toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {draft._added ? (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-extrabold inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Đã thêm vào đề</span>
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(regeneratingDraftId) || generating}
                                onClick={() => handleRegenerateSingle(draft)}
                                title="Tạo lại 1 câu khác cùng mức độ"
                                className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <RefreshCw className={`w-3 h-3 ${isRegen ? 'animate-spin' : ''}`} />
                                <span>Tạo lại</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => insertDraftsIntoExam([draft])}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Thêm vào đề</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setGeneratedDrafts((prev) => prev.filter((d) => d.draftId !== draft.draftId))
                                }
                                title="Bỏ câu này"
                                className="p-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        <div className="text-xs text-slate-800 leading-relaxed">
                          {RichContentComponent ? (
                            <RichContentComponent text={draft.content} />
                          ) : (
                            <span>{draft.content}</span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {OPTION_KEYS.map((key) => {
                            const isCorrect = draft.correctOption === key;
                            return (
                              <div
                                key={key}
                                className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] flex items-start gap-1.5 ${
                                  isCorrect ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 bg-slate-50/50'
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                                    isCorrect ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
                                  }`}
                                >
                                  {key}
                                </span>
                                <div className="min-w-0 flex-1 text-slate-800">
                                  {RichContentComponent ? (
                                    <RichContentComponent text={draft.options?.[key] || ''} inline />
                                  ) : (
                                    <span>{draft.options?.[key] || ''}</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {draft.explanation && (
                          <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200/70 text-[11px] text-slate-700">
                            <div className="font-bold text-amber-900 mb-0.5">Lời giải AI:</div>
                            {RichContentComponent ? (
                              <RichContentComponent text={draft.explanation} />
                            ) : (
                              <span>{draft.explanation}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
