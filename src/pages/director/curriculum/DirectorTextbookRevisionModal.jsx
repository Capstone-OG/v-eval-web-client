import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Clock,
  History,
  Send,
  RotateCcw,
  FileEdit,
  Eye,
  AlertCircle,
  UserCheck,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import MathText from '../../../components/common/MathText.jsx';
import {
  getRevisionStatusMeta,
  getRevisionSectionLabel,
  parseRevisionExercises
} from '../../../utils/textbookRevisions.js';

const formatDateTimeVi = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

const renderReadableBlock = (text, renderMath) => {
  const clean = (text || '').trim();
  if (!clean) {
    return <p className="text-xs italic text-slate-400">(Không có nội dung / giữ nguyên mục này)</p>;
  }
  if (!renderMath) {
    return (
      <pre className="whitespace-pre-wrap font-mono text-xs text-slate-700 leading-relaxed break-words">
        {clean}
      </pre>
    );
  }
  return (
    <div className="space-y-1.5 text-sm text-slate-800 leading-relaxed break-words">
      {clean.split('\n').map((line, idx) => (
        <div key={idx}>
          <MathText text={line || ' '} />
        </div>
      ))}
    </div>
  );
};

const renderExercisesDiffList = (exercises, renderMath) => {
  if (!Array.isArray(exercises) || exercises.length === 0) {
    return <p className="text-xs italic text-slate-400">(Không có câu hỏi bài tập nào ở phiên bản này)</p>;
  }
  return (
    <div className="space-y-3">
      {exercises.map((ex, idx) => (
        <div
          key={ex.id || idx}
          className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-800">Câu {idx + 1}</span>
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">
                L{ex.bloomLevel || 2}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                Đáp án {String.fromCharCode(65 + Math.max(0, Number(ex.correctIndex || 0)))}
              </span>
            </div>
          </div>
          <div className="text-slate-900 leading-relaxed break-words">
            {renderMath ? <MathText text={ex.stem} /> : <pre className="whitespace-pre-wrap font-mono text-[11px]">{ex.stem}</pre>}
          </div>
          {Array.isArray(ex.options) && ex.options.some((o) => String(o || '').trim()) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {ex.options.map((opt, oIdx) => {
                if (!String(opt || '').trim()) return null;
                const isCorrect = oIdx === ex.correctIndex;
                return (
                  <div
                    key={oIdx}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] flex items-start gap-1.5 ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="font-bold shrink-0">{String.fromCharCode(65 + oIdx)}.</span>
                    <div className="min-w-0 break-words">
                      {renderMath ? <MathText text={opt} /> : opt}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {ex.solution && (
            <div className="pt-1.5 border-t border-slate-100 text-[11px] text-amber-900 bg-amber-50/50 rounded-lg p-2">
              <span className="font-bold">Lời giải: </span>
              {renderMath ? <MathText text={ex.solution} /> : ex.solution}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default function DirectorTextbookRevisionModal({
  isOpen,
  onClose,
  role = 'teacher',
  initialTab = 'queue', // 'my-drafts' | 'queue' | 'history'
  activeTargetLabel = '',
  myDrafts = [],
  queueItems = [],
  queueFilter = 'PENDING_REVIEW',
  onChangeQueueFilter,
  historyItems = [],
  loading = false,
  actionBusyId = '',
  onRefresh,
  onSubmitDraft,
  onEditDraftInEditor,
  onReviewRevision,
  onRollbackRevision
}) {
  const isDirector = role !== 'teacher';
  const [activeTab, setActiveTab] = useState(isDirector ? initialTab : 'my-drafts');
  const [selectedId, setSelectedId] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [rollbackReason, setRollbackReason] = useState('');
  const [previewSection, setPreviewSection] = useState('THEORY'); // 'THEORY' | 'METHOD'
  const [renderMath, setRenderMath] = useState(true);
  const [teacherStatusFilter, setTeacherStatusFilter] = useState('ALL');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(isDirector ? (initialTab || 'queue') : 'my-drafts');
    setReviewNotes('');
    setRollbackReason('');
  }, [isOpen, isDirector, initialTab]);

  const currentList = useMemo(() => {
    if (!isDirector || activeTab === 'my-drafts') {
      if (teacherStatusFilter === 'ALL') return myDrafts;
      return myDrafts.filter((d) => String(d.status).toUpperCase() === teacherStatusFilter);
    }
    if (activeTab === 'history') return historyItems;
    return queueItems;
  }, [isDirector, activeTab, myDrafts, queueItems, historyItems, teacherStatusFilter]);

  useEffect(() => {
    if (!isOpen) return;
    if (currentList.length === 0) {
      setSelectedId('');
      return;
    }
    if (!selectedId || !currentList.some((x) => x.revisionId === selectedId)) {
      setSelectedId(currentList[0].revisionId);
    }
  }, [isOpen, currentList, selectedId]);

  const selectedItem = useMemo(
    () => currentList.find((x) => x.revisionId === selectedId) || null,
    [currentList, selectedId]
  );

  useEffect(() => {
    if (!selectedItem) return;
    const hasTheoryChange =
      Boolean((selectedItem.proposedTheory || '').trim())
      && (selectedItem.proposedTheory || '').trim() !== (selectedItem.originalTheory || '').trim();
    const hasMethodChange =
      Boolean((selectedItem.proposedMethod || '').trim())
      && (selectedItem.proposedMethod || '').trim() !== (selectedItem.originalMethod || '').trim();
    const hasExercisesChange =
      (selectedItem.proposedExercisesJson || '[]').trim() !== (selectedItem.originalExercisesJson || '[]').trim()
      && parseRevisionExercises(selectedItem.proposedExercisesJson).length > 0;
    if (!hasTheoryChange && hasMethodChange) {
      setPreviewSection('METHOD');
    } else if (!hasTheoryChange && !hasMethodChange && hasExercisesChange) {
      setPreviewSection('EXERCISES');
    } else {
      setPreviewSection('THEORY');
    }
  }, [selectedItem]);

  if (!isOpen) return null;

  const statusMeta = selectedItem ? getRevisionStatusMeta(selectedItem.status) : null;
  const selectedStatus = String(selectedItem?.status || '').toUpperCase();

  const beforeText = previewSection === 'METHOD'
    ? (selectedItem?.originalMethod || '')
    : (selectedItem?.originalTheory || '');
  const afterText = previewSection === 'METHOD'
    ? (selectedItem?.proposedMethod || '')
    : (selectedItem?.proposedTheory || '');
  const beforeExercises = parseRevisionExercises(selectedItem?.originalExercisesJson);
  const afterExercises = parseRevisionExercises(selectedItem?.proposedExercisesJson);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý bản nháp & phiên bản Sách Giáo Khoa"
    >
      <div className="w-full max-w-6xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-emerald-50/70 via-white to-teal-50/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              {isDirector ? <UserCheck className="w-5 h-5" /> : <FileEdit className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {isDirector
                  ? 'Kiểm duyệt đề xuất chỉnh sửa SGK & Lịch sử phiên bản'
                  : 'Bản nháp & Đề xuất chỉnh sửa Sách Giáo Khoa của tôi'}
              </h2>
              <p className="text-xs text-slate-600 truncate">
                {activeTargetLabel
                  ? `Mục đang chọn: ${activeTargetLabel}`
                  : 'Mọi bản duyệt mới luôn lưu giữ nguyên bản cũ trong kho lịch sử để đối chiếu và khôi phục.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isDirector ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('queue')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === 'queue'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Hàng đợi duyệt ({queueItems.filter((q) => q.status === 'PENDING_REVIEW').length} chờ)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === 'history'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  Lịch sử phiên bản mục đang xem ({historyItems.length})
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'ALL', label: `Tất cả (${myDrafts.length})` },
                  { id: 'DRAFT', label: 'Bản nháp riêng' },
                  { id: 'PENDING_REVIEW', label: 'Đang chờ duyệt' },
                  { id: 'APPROVED', label: 'Đã được duyệt' },
                  { id: 'REJECTED', label: 'Cần sửa lại' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTeacherStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      teacherStatusFilter === f.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isDirector && activeTab === 'queue' && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Lọc trạng thái:</span>
              {[
                { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
                { value: 'APPROVED', label: 'Đang hiệu lực' },
                { value: 'ARCHIVED', label: 'Bản cũ lưu trữ' },
                { value: 'REJECTED', label: 'Đã từ chối' },
                { value: 'ALL', label: 'Tất cả' }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeQueueFilter?.(opt.value)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    queueFilter === opt.value
                      ? 'bg-slate-800 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main 2-column body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left list */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto p-3 space-y-2 bg-slate-50/40 max-h-60 lg:max-h-none">
            {currentList.length === 0 ? (
              <div className="text-center py-10 px-4">
                <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-600">Chưa có bản ghi nào</p>
                <p className="text-xs text-slate-500 mt-1">
                  {activeTab === 'history'
                    ? 'Mục đang chọn hiện chưa có lịch sử chỉnh sửa được duyệt.'
                    : isDirector
                      ? 'Chưa có đề xuất nào trong bộ lọc hiện tại.'
                      : 'Bạn có thể mở Tab Lý Thuyết hoặc Ví Dụ & Phương Pháp rồi bấm "Đề xuất chỉnh sửa (Nháp)".'}
                </p>
              </div>
            ) : (
              currentList.map((item) => {
                const meta = getRevisionStatusMeta(item.status);
                const isSelected = item.revisionId === selectedId;
                return (
                  <button
                    key={item.revisionId}
                    type="button"
                    onClick={() => setSelectedId(item.revisionId)}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      isSelected
                        ? 'bg-white border-emerald-500 ring-2 ring-emerald-100 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                        {item.versionNumber > 0 ? `v${item.versionNumber} · ` : ''}
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTimeVi(item.submittedAt || item.updatedAt)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-800 line-clamp-1">
                      {item.patternName || item.lessonTitle || item.chapterTitle || 'Nội dung SGK'}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {item.lessonTitle}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-slate-600">
                      <span className="truncate font-medium">GV: {item.teacherName || 'Giảng viên'}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        {item.targetSection === 'METHOD' ? 'Phương pháp' : item.targetSection === 'BOTH' ? 'Lý thuyết + PP' : 'Lý thuyết'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right detail & diff panel */}
          <div className="lg:col-span-8 overflow-y-auto p-4 sm:p-5 space-y-4">
            {!selectedItem ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 py-12">
                Chọn một bản đề xuất hoặc phiên bản bên trái để xem chi tiết so sánh.
              </div>
            ) : (
              <>
                {/* Item metadata card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${statusMeta?.badgeClass}`}>
                        {selectedItem.versionNumber > 0 ? `Phiên bản v${selectedItem.versionNumber} · ` : ''}
                        {statusMeta?.label}
                      </span>
                      {selectedItem.isActive && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-600 text-white">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Đang hiển thị chính thức
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setRenderMath((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {renderMath ? 'Xem mã Markdown gốc' : 'Xem hiển thị KaTeX'}
                    </button>
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">{selectedItem.chapterTitle}</span>
                    {' › '}
                    <span className="font-semibold text-slate-800">{selectedItem.lessonTitle}</span>
                    {selectedItem.patternName ? (
                      <>
                        {' › '}
                        <span className="font-semibold text-emerald-700">{selectedItem.patternName}</span>
                      </>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-500">Người đề xuất:</span>{' '}
                      <strong className="text-slate-800">{selectedItem.teacherName || 'Giảng viên'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Cập nhật:</span>{' '}
                      <strong className="text-slate-800">{formatDateTimeVi(selectedItem.updatedAt)}</strong>
                    </div>
                    {selectedItem.changeSummary && (
                      <div className="sm:col-span-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
                        <span className="font-semibold text-slate-700">Tóm tắt chỉnh sửa: </span>
                        {selectedItem.changeSummary}
                      </div>
                    )}
                    {selectedItem.reviewNotes && (
                      <div className="sm:col-span-2 bg-amber-50/70 px-3 py-2 rounded-lg border border-amber-200 text-amber-900">
                        <span className="font-semibold">Phản hồi từ Giám đốc Học thuật ({selectedItem.directorName || 'GĐHT'}): </span>
                        {selectedItem.reviewNotes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Section switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex flex-wrap rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewSection('THEORY')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                        previewSection === 'THEORY'
                          ? 'bg-white text-emerald-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      1. Lý thuyết &amp; Công thức
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSection('METHOD')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                        previewSection === 'METHOD'
                          ? 'bg-white text-amber-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      2. Ví dụ &amp; Phương pháp
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSection('EXERCISES')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                        previewSection === 'EXERCISES'
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      3. Câu hỏi &amp; Bài tập ({afterExercises.length})
                    </button>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Phạm vi: <strong className="text-slate-700">{getRevisionSectionLabel(selectedItem.targetSection)}</strong>
                  </span>
                </div>

                {/* Side-by-side comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-slate-200 bg-slate-100/80 text-xs font-bold text-slate-700">
                      Bản trước khi sửa {previewSection === 'EXERCISES' ? `(${beforeExercises.length} câu)` : '(Được lưu trữ đối chiếu)'}
                    </div>
                    <div className="p-3.5 max-h-80 overflow-y-auto">
                      {previewSection === 'EXERCISES'
                        ? renderExercisesDiffList(beforeExercises, renderMath)
                        : renderReadableBlock(beforeText, renderMath)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/20 flex flex-col overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-800">
                      Nội dung đề xuất / Phiên bản v{selectedItem.versionNumber || 'Nháp'} {previewSection === 'EXERCISES' ? `(${afterExercises.length} câu)` : ''}
                    </div>
                    <div className="p-3.5 max-h-80 overflow-y-auto">
                      {previewSection === 'EXERCISES'
                        ? renderExercisesDiffList(afterExercises, renderMath)
                        : renderReadableBlock(afterText, renderMath)}
                    </div>
                  </div>
                </div>

                {/* Role-specific Actions */}
                {!isDirector && (selectedStatus === 'DRAFT' || selectedStatus === 'REJECTED') && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-700">
                      {selectedStatus === 'REJECTED'
                        ? 'Bạn có thể chỉnh sửa lại trên trình soạn thảo hoặc gửi lại cho Giám đốc Học thuật.'
                        : 'Bản nháp này hiện chỉ mình bạn nhìn thấy. Gửi để Giám đốc Học thuật kiểm duyệt.'}
                    </div>
                    <div className="flex items-center gap-2">
                      {onEditDraftInEditor && (
                        <button
                          type="button"
                          onClick={() => onEditDraftInEditor(selectedItem, previewSection)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
                        >
                          <FileEdit className="w-3.5 h-3.5" />
                          Mở sửa tiếp trong Studio
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={actionBusyId === selectedItem.revisionId}
                        onClick={() => onSubmitDraft?.(selectedItem)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Gửi Giám đốc Học thuật duyệt
                      </button>
                    </div>
                  </div>
                )}

                {isDirector && selectedStatus === 'PENDING_REVIEW' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-amber-900">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      <span>
                        Khi bấm <strong>Phê duyệt</strong>, phiên bản chính thức hiện tại (nếu có) và ảnh chụp bản gốc đều được giữ lại ở trạng thái <strong>ARCHIVED</strong> để đối chiếu và khôi phục bất kỳ lúc nào.
                      </span>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Ghi chú phản hồi / Nhận xét kiểm duyệt (bắt buộc nếu từ chối)
                      </label>
                      <textarea
                        rows={2}
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Ví dụ: Đã chuẩn hóa công thức KaTeX và đơn vị theo CT GDPT 2018..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={actionBusyId === selectedItem.revisionId}
                        onClick={() => onReviewRevision?.(selectedItem, 'REJECTED', reviewNotes)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100 transition disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        Từ chối & Yêu cầu sửa
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyId === selectedItem.revisionId}
                        onClick={() => onReviewRevision?.(selectedItem, 'APPROVED', reviewNotes)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-xs disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Phê duyệt & Lưu bản cũ
                      </button>
                    </div>
                  </div>
                )}

                {isDirector && (selectedStatus === 'ARCHIVED' || selectedStatus === 'APPROVED') && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-indigo-900">
                        {selectedStatus === 'ARCHIVED'
                          ? `Khôi phục phiên bản v${selectedItem.versionNumber} thành bản chính thức mới (bản đang hiệu lực hiện tại vẫn được giữ nguyên trong lịch sử ARCHIVED).`
                          : `Phiên bản v${selectedItem.versionNumber} đang hiển thị chính thức. Bạn có thể hoàn tác về bản gốc SGK trước khi chỉnh sửa nếu cần.`}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={rollbackReason}
                      onChange={(e) => setRollbackReason(e.target.value)}
                      placeholder="Lý do khôi phục phiên bản (tùy chọn)..."
                      className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {selectedStatus === 'ARCHIVED' && (
                        <button
                          type="button"
                          disabled={actionBusyId === selectedItem.revisionId}
                          onClick={() => onRollbackRevision?.(selectedItem, false, rollbackReason)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Khôi phục về v{selectedItem.versionNumber}
                        </button>
                      )}
                      {selectedItem.originalTheory && (
                        <button
                          type="button"
                          disabled={actionBusyId === selectedItem.revisionId}
                          onClick={() => onRollbackRevision?.(selectedItem, true, rollbackReason)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-white text-indigo-700 border border-indigo-300 hover:bg-indigo-50 transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Khôi phục về bản gốc ban đầu
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

