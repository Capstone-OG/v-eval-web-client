import React, { useEffect, useState, useCallback } from 'react';
import { FileText, Layers, Play, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { practiceService } from '../../../services/practiceService.js';
import {
  formatCompactGroupLabel,
  formatCompactWorksheetTitle,
  getCompletedWorksheetMap
} from '../../../utils/assignedWorksheet.js';
import AssignedWorksheetModal from '../../../components/modals/AssignedWorksheetModal.jsx';

export default function StudentWorksheetsSection({
  studentId,
  onOpenAiTutorWithContext,
  compact = false,
  standalone = false
}) {
  const [worksheets, setWorksheets] = useState([]);
  const [loading, setLoading] = useState(Boolean(studentId));
  const [error, setError] = useState('');
  const [completedMap, setCompletedMap] = useState(() => getCompletedWorksheetMap(studentId));
  const [activeWorksheet, setActiveWorksheet] = useState(null);

  const loadWorksheets = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError('');
    try {
      const items = await practiceService.getStudentMicroWorksheets(studentId);
      setWorksheets(Array.isArray(items) ? items : []);
    } catch {
      setError('Không tải được phiếu bài tập. Vui lòng thử lại.');
      setWorksheets([]);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadWorksheets();
    setCompletedMap(getCompletedWorksheetMap(studentId));
  }, [loadWorksheets, studentId]);

  useEffect(() => {
    const syncCompleted = () => setCompletedMap(getCompletedWorksheetMap(studentId));
    window.addEventListener('veval:worksheet-completed', syncCompleted);
    window.addEventListener('storage', syncCompleted);
    return () => {
      window.removeEventListener('veval:worksheet-completed', syncCompleted);
      window.removeEventListener('storage', syncCompleted);
    };
  }, [studentId]);

  const visibleWorksheets = !standalone
    ? worksheets.filter((ws) => !completedMap[String(ws.assignedWorksheetId || '').toLowerCase()])
    : worksheets;

  if (!standalone && visibleWorksheets.length === 0) return null;

  return (
    <>
      <section className={`rounded-2xl border border-indigo-200/80 bg-white shadow-xs ${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/70 text-indigo-600 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                Phiếu Bài Tập Nhóm Từ Giảng Viên ({visibleWorksheets.length})
              </h3>
              <p className="text-xs text-slate-500">
                Đồng bộ trực tiếp theo nhóm học tập K-Means của bạn trên lớp
              </p>
            </div>
          </div>
          {standalone && (
            <button
              type="button"
              onClick={loadWorksheets}
              disabled={loading}
              aria-label="Làm mới phiếu bài tập"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          )}
        </div>

        {loading && worksheets.length === 0 ? (
          <p role="status" className="rounded-xl bg-indigo-50 px-4 py-6 text-sm text-indigo-700">Đang tải phiếu bài tập...</p>
        ) : error ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <p>{error}</p>
            <button type="button" onClick={loadWorksheets} className="mt-2 font-bold underline cursor-pointer">Thử lại</button>
          </div>
        ) : worksheets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
            <p className="text-sm font-bold text-slate-700">Chưa có phiếu bài tập được giao</p>
            <p className="mt-1 text-xs text-slate-500">Phiếu sẽ xuất hiện tại đây khi giảng viên giao bài cho nhóm của bạn.</p>
          </div>
        ) : (<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleWorksheets.map((ws) => {
            const done = completedMap[String(ws.assignedWorksheetId || '').toLowerCase()];
            const weakTags = (ws.commonWeakSkillNames && ws.commonWeakSkillNames.length > 0)
              ? ws.commonWeakSkillNames
              : (ws.focusArea ? [ws.focusArea] : []);

            return (
              <div
                key={`${ws.groupId}-${ws.assignedWorksheetId}`}
                className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-indigo-300 transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      title={ws.groupName}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded-full"
                    >
                      <Layers className="w-3 h-3" />
                      {formatCompactGroupLabel(ws.groupName)}
                    </span>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" />
                        Đã đúng ({done.correctCount}/{done.totalQuestions})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" />
                        Mới giao
                      </span>
                    )}
                  </div>

                  <h4
                    title={ws.assignedWorksheetTitle}
                    className="text-sm font-extrabold text-slate-900 leading-snug line-clamp-2"
                  >
                    {formatCompactWorksheetTitle(ws.assignedWorksheetTitle)}
                  </h4>

                  <p className="text-xs text-slate-500">
                    Lớp: <strong className="text-slate-700">{ws.className}</strong>
                  </p>

                  {weakTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {weakTags.slice(0, 2).map((tag, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700 truncate max-w-[220px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveWorksheet(ws)}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>{done ? 'Xem lại & làm lại phiếu' : 'Làm phiếu bài tập ngay'}</span>
                </button>
              </div>
            );
          })}
        </div>)}
      </section>

      <AssignedWorksheetModal
        isOpen={Boolean(activeWorksheet)}
        worksheet={activeWorksheet}
        studentId={studentId}
        onClose={() => setActiveWorksheet(null)}
        onCompleted={() => setCompletedMap(getCompletedWorksheetMap(studentId))}
        onOpenAiTutorWithContext={(ctx) => {
          setActiveWorksheet(null);
          onOpenAiTutorWithContext?.(ctx);
        }}
      />
    </>
  );
}
