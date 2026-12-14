import React, { useState } from 'react';
import { MenuItem, Select } from '@mui/material';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Compass,
  Database,
  Edit3,
  Layers,
  Loader2,
  Lock,
  Save,
  Send,
  Sparkles,
  Trash2,
  Unlock,
  UploadCloud,
  Wand2
} from 'lucide-react';
import {
  SUBJECT_OPTIONS,
  EXAM_CATEGORY_OPTIONS,
  formatSubjectLabel,
  formatTimerSeconds
} from '../../../utils/examParserUtils.js';
import aiService from '../../../services/aiService.js';
import { toast } from '../../../context/ToastContext.jsx';
import ExamAiQuestionGeneratorModal from '../../../components/modals/ExamAiQuestionGeneratorModal.jsx';
import DirectorExamRichContent from './DirectorExamRichContent.jsx';

const EXAM_FLOW_PAGES = [
  { id: 'exam-bank', step: '1', label: 'Kho Đề', icon: BookOpen },
  { id: 'exam-ingest', step: '2', label: 'Phân Tích Đề', icon: UploadCloud },
  { id: 'exam-studio', step: '3', label: 'Studio Biên Soạn', icon: Edit3 }
];

/**
 * ExamPageFlowBar — Bỏ thanh 3 nút điều hướng dư thừa; chỉ hiện pill nhỏ khi đang có tiến trình phân tích chạy nền
 */
export function ExamPageFlowBar({ onNavigateTab, processingJob = null }) {
  if (!processingJob) return null;
  return (
    <div className="flex items-center justify-end print:hidden">
      <button
        type="button"
        onClick={() => onNavigateTab?.('exam-ingest')}
        className="px-3 py-1.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs font-bold flex items-center gap-2 hover:bg-cyan-100 cursor-pointer"
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-700" />
        <span className="truncate max-w-[180px]">Đang phân tích: {processingJob.fileName}</span>
        <span className="font-mono text-[11px] font-extrabold text-cyan-700">
          {formatTimerSeconds(processingJob.elapsedSeconds)}
        </span>
      </button>
    </div>
  );
}

/**
 * ExamWorkspaceHeader — Sticky scholarly header shared when an Exam is active on Page 1 (Bank) or Page 3 (Studio)
 */
export default function DirectorExamWorkspaceHeader({
  controller,
  activePage,
  onNavigateTab,
  showBackToBank = false,
  leftRow2Slot = null,
  isReadOnly = false,
  role = 'director'
}) {
  const isTeacher = role === 'teacher';
  const [generatingSolutions, setGeneratingSolutions] = useState(false);
  const [solutionProgress, setSolutionProgress] = useState({ done: 0, total: 0 });
  const [aiGenModalOpen, setAiGenModalOpen] = useState(false);
  const {
    currentExam,
    orderedView,
    isLocked,
    hasUnsavedChanges,
    dbExams,
    savingExam,
    publishingExam,
    mutateExam,
    toggleLock,
    setBlueprintOpen,
    setDbModalOpen,
    fetchDatabaseExams,
    handleSaveExamToDb,
    handlePublishExam,
    requestDeleteExam,
    handleCloseExamToBank
  } = controller;

  if (!currentExam) return null;
  const { stats, allQuestions } = orderedView;

  const handleOpenAiQuestionGenerator = () => {
    if (isLocked) return;
    setAiGenModalOpen(true);
  };

  const handleAutoGenerateExplanations = async () => {
    if (generatingSolutions || isLocked) return;
    if ((allQuestions || []).length === 0) {
      toast.info('Đề chưa có câu hỏi — hãy dùng AI sinh câu hỏi (kèm lời giải) ngay tại đây.');
      setAiGenModalOpen(true);
      return;
    }
    const missing = (allQuestions || []).filter((q) => !String(q.explanation || '').trim());
    const targets =
      missing.length > 0
        ? missing
        : window.confirm('Tất cả câu hỏi trong đề đều đã có lời giải. Bạn có muốn AI viết lại lời giải mới cho toàn bộ đề không?')
        ? allQuestions || []
        : [];
    if (targets.length === 0) return;

    setGeneratingSolutions(true);
    setSolutionProgress({ done: 0, total: targets.length });
    let successCount = 0;

    try {
      for (let i = 0; i < targets.length; i++) {
        const q = targets[i];
        const optsText = ['A', 'B', 'C', 'D']
          .map((k) => `${k}. ${q.options?.[k] || ''}`)
          .join('\n');
        const prompt =
          `Hãy viết lời giải chi tiết, ngắn gọn, dễ hiểu bằng tiếng Việt (dùng công thức KaTeX dạng $...$ nếu có toán/lý/hóa) cho câu trắc nghiệm sau. ` +
          `Chỉ trả về phần lời giải trực tiếp, không mở đầu/chào hỏi.\n\n` +
          `Câu hỏi: ${q.content || ''}\n${optsText}\nĐáp án đúng: ${q.correctOption || 'A'}`;
        try {
          const res = await aiService.askSocraticTutor({
            question: prompt,
            sessionId: `exam-explain-${currentExam.examId || 'draft'}-${q.localId}`
          });
          const answerText = String(res?.answer || res?.response || res?.reply || res?.content || '').trim();
          if (answerText) {
            successCount += 1;
            mutateExam((prev) => ({
              ...prev,
              singleQuestions: (prev.singleQuestions || []).map((item) =>
                item.localId === q.localId ? { ...item, explanation: answerText } : item
              ),
              questions: (prev.questions || []).map((item) =>
                item.localId === q.localId ? { ...item, explanation: answerText } : item
              ),
              passages: (prev.passages || []).map((p) => ({
                ...p,
                questions: (p.questions || []).map((item) =>
                  item.localId === q.localId ? { ...item, explanation: answerText } : item
                )
              }))
            }));
          }
        } catch {
          // Tiếp tục câu tiếp theo nếu 1 câu lỗi mạng
        }
        setSolutionProgress({ done: i + 1, total: targets.length });
      }
      if (successCount > 0) {
        toast.success(`AI đã tự động tạo lời giải cho ${successCount}/${targets.length} câu hỏi. Nhấn nút Lưu để cập nhật đề!`);
      } else {
        toast.warning('Chưa thể tạo lời giải từ AI Engine. Vui lòng kiểm tra kết nối AI Service.');
      }
    } finally {
      setGeneratingSolutions(false);
    }
  };

  const readOnlyMeta = isReadOnly || isLocked;
  const effectiveCategoryValue = EXAM_CATEGORY_OPTIONS.some((c) => c.value === currentExam.examCategory)
    ? currentExam.examCategory
    : '';
  const effectiveCategoryLabel =
    EXAM_CATEGORY_OPTIONS.find((c) => c.value === currentExam.examCategory)?.label || '';

  return (
    <header className="rounded-2xl border-2 border-slate-300/90 bg-white shadow-[0_12px_30px_-8px_rgba(71,85,105,0.22),0_4px_12px_-4px_rgba(71,85,105,0.12)] overflow-hidden print:hidden">
      {/* Row 1: Back + Title + Primary Actions */}
      <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {showBackToBank && (
            <button
              type="button"
              onClick={handleCloseExamToBank}
              title="Quay lại danh sách kho đề"
              aria-label="Quay lại danh sách kho đề"
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-semibold shrink-0 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kho đề</span>
            </button>
          )}

          <div className="min-w-0 flex-1 flex items-center gap-2.5 flex-wrap">
            {readOnlyMeta ? (
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {currentExam.title}
              </h1>
            ) : (
              <input
                type="text"
                value={currentExam.title}
                onChange={(e) => mutateExam((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Nhập tiêu đề đề thi..."
                className="flex-1 min-w-[180px] max-w-lg px-3 py-1.5 rounded-xl border-2 border-transparent hover:border-slate-200 focus:border-blue-500 bg-slate-50 focus:bg-white text-sm sm:text-[15px] font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            )}

            {currentExam.source === 'database' && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                  currentExam.isPublished
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {currentExam.isPublished ? 'Đã duyệt' : 'Chờ duyệt'}
              </span>
            )}
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setBlueprintOpen(true)}
            className="min-h-[36px] px-3 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <span>Ma Trận</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDbModalOpen(true);
              fetchDatabaseExams(false);
            }}
            className="min-h-[36px] px-3 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <span>Đổi Đề ({dbExams.length})</span>
          </button>

          {!isReadOnly && (
            <>
              <button
                type="button"
                onClick={toggleLock}
                title={isLocked ? 'Mở khóa chỉnh sửa' : 'Khóa chỉnh sửa'}
                className={`p-2 rounded-xl border-2 cursor-pointer transition-colors ${
                  isLocked
                    ? 'bg-slate-100 border-slate-300 text-slate-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              </button>

              {(() => {
                const canSave = currentExam.source !== 'database' || hasUnsavedChanges;
                return (
                  <button
                    type="button"
                    disabled={savingExam || !canSave}
                    onClick={handleSaveExamToDb}
                    title={!canSave ? 'Chưa có thay đổi nào để lưu' : isTeacher ? 'Lưu bản nháp' : 'Lưu đề thi'}
                    aria-label={isTeacher ? 'Lưu bản nháp' : 'Lưu đề thi'}
                    className={`p-2 rounded-xl border-2 flex items-center justify-center transition-colors ${
                      canSave
                        ? 'bg-blue-600 hover:bg-blue-700 border-blue-600 text-white shadow-xs cursor-pointer disabled:opacity-60'
                        : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {savingExam ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </button>
                );
              })()}

              {isTeacher ? (
                <button
                  type="button"
                  disabled={publishingExam}
                  onClick={() => {
                    toast.success('Đã gửi đề thi lên Giám đốc Học thuật chờ duyệt!');
                  }}
                  className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  title="Gửi đề thi lên Giám đốc Học thuật phê duyệt xuất bản toàn hệ thống"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi duyệt</span>
                </button>
              ) : (
                currentExam.source === 'database' && currentExam.examId && !currentExam.isPublished && (
                  <button
                    type="button"
                    disabled={publishingExam}
                    onClick={() => handlePublishExam(currentExam)}
                    className="min-h-[36px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {publishingExam ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Phê Duyệt</span>
                  </button>
                )
              )}

              {!isTeacher && (
                <button
                  type="button"
                  onClick={() => requestDeleteExam(currentExam)}
                  title="Xóa đề thi"
                  aria-label="Xóa đề thi"
                  className="p-2 rounded-xl bg-white hover:bg-rose-50 border-2 border-slate-200 hover:border-rose-200 text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Row 2: Sub-Tabs + Clean Exam Metadata */}
      <div className="px-4 sm:px-5 py-3 border-t-2 border-slate-100 bg-slate-50/55 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {leftRow2Slot}

          {activePage !== 'exam-ingest' && !isReadOnly && (
            <>
              <button
                type="button"
                disabled={isLocked}
                onClick={handleOpenAiQuestionGenerator}
                title="Dùng AI sinh câu hỏi và chèn trực tiếp vào đề thi đang soạn"
                className="min-h-[34px] px-3 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <span>AI Sinh Câu Hỏi</span>
              </button>

              {!isLocked && (
                <button
                  type="button"
                  disabled={generatingSolutions}
                  onClick={handleAutoGenerateExplanations}
                  title={
                    (allQuestions || []).length === 0
                      ? 'Đề chưa có câu hỏi — bấm để mở AI sinh câu hỏi kèm lời giải'
                      : 'Tự động tạo lời giải chi tiết cho các câu chưa có lời giải trong đề'
                  }
                  className="min-h-[34px] px-3 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {generatingSolutions && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />}
                  <span>
                    {generatingSolutions
                      ? `Đang tạo (${solutionProgress.done}/${solutionProgress.total})...`
                      : 'Tạo Lời Giải'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Clean Exam Metadata */}
        {readOnlyMeta ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-medium tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-slate-200 text-slate-800 font-semibold">
              {formatSubjectLabel(currentExam.subjectCode || 'GENERAL')}
            </span>
            {effectiveCategoryLabel && (
              <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-slate-200 text-slate-600 font-medium">
                {effectiveCategoryLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border-2 border-slate-200 text-slate-700 font-semibold">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>{currentExam.durationMinutes} phút</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border-2 border-slate-200 text-slate-700 font-semibold">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {stats.totalQuestions} câu
                {stats.totalPassages > 0 ? ` · ${stats.totalPassages} chùm` : ''}
              </span>
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <Select
              size="small"
              value={currentExam.subjectCode || 'GENERAL'}
              onChange={(e) => mutateExam((prev) => ({ ...prev, subjectCode: e.target.value }))}
              sx={{
                height: 32,
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#1e293b',
                bgcolor: '#ffffff',
                borderRadius: '10px',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1', borderWidth: '2px' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#94a3b8' },
                '& .MuiSelect-select': { py: 0.5, pl: 1.25, pr: '28px !important' }
              }}
              MenuProps={{
                PaperProps: {
                  sx: { borderRadius: '10px', mt: 0.5, border: '2px solid #e2e8f0', boxShadow: '0 8px 24px rgba(71,85,105,0.16)' }
                }
              }}
            >
              {SUBJECT_OPTIONS.map((s) => (
                <MenuItem key={s.code} value={s.code} sx={{ fontSize: '0.78rem', fontWeight: 600, py: 0.75 }}>
                  {s.label}
                </MenuItem>
              ))}
            </Select>

            <Select
              size="small"
              displayEmpty
              value={effectiveCategoryValue}
              onChange={(e) => mutateExam((prev) => ({ ...prev, examCategory: e.target.value }))}
              sx={{
                height: 32,
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#334155',
                bgcolor: '#ffffff',
                borderRadius: '10px',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1', borderWidth: '2px' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#94a3b8' },
                '& .MuiSelect-select': { py: 0.5, pl: 1.25, pr: '28px !important' }
              }}
              MenuProps={{
                PaperProps: {
                  sx: { borderRadius: '10px', mt: 0.5, border: '2px solid #e2e8f0', boxShadow: '0 8px 24px rgba(71,85,105,0.16)' }
                }
              }}
            >
              {!effectiveCategoryValue && (
                <MenuItem value="" sx={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Phân loại đề
                </MenuItem>
              )}
              {EXAM_CATEGORY_OPTIONS.map((c) => (
                <MenuItem key={c.value} value={c.value} sx={{ fontSize: '0.78rem', fontWeight: 600, py: 0.75 }}>
                  {c.label}
                </MenuItem>
              ))}
            </Select>

            <label className="inline-flex items-center gap-1 px-2.5 h-8 rounded-xl border-2 border-slate-200 bg-white text-xs font-semibold text-slate-700">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="number"
                min={5}
                max={300}
                value={currentExam.durationMinutes}
                onChange={(e) =>
                  mutateExam((prev) => ({ ...prev, durationMinutes: Number(e.target.value) || 150 }))
                }
                className="w-10 bg-transparent font-mono font-bold text-slate-900 focus:outline-none text-center"
              />
              <span className="text-slate-500">ph</span>
            </label>

            <span className="hidden xl:inline-flex items-center gap-1 px-2.5 h-8 rounded-xl bg-white border-2 border-slate-200 text-slate-700 text-xs font-semibold tabular-nums">
              <span>{stats.totalQuestions} câu · {stats.totalPassages} chùm</span>
            </span>
          </div>
        )}
      </div>
      <ExamAiQuestionGeneratorModal
        open={aiGenModalOpen}
        onClose={() => setAiGenModalOpen(false)}
        controller={controller}
        onNavigateTab={onNavigateTab}
        activePage={activePage}
        RichContentComponent={DirectorExamRichContent}
      />
    </header>
  );
}
