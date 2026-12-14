import React, { useEffect, useState, useCallback } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import {
  formatCompactGroupLabel,
  formatCompactWorksheetTitle,
  getCompletedWorksheetMap
} from '../../../utils/assignedWorksheet';
import AssignedWorksheetModal from '../../../components/modals/AssignedWorksheetModal';
import { PaperclipDoodle, PencilSquiggle } from '../../../components/student/StationeryDoodles';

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
      <section className={`student-paper ${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#E0D8C8]">
          <div>
            <h3 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#3A352F]">
              Xấp phiếu bài tập giảng viên giao{' '}
              <span className="student-highlighter font-sans font-bold text-sm tabular-nums">({visibleWorksheets.length})</span>
            </h3>
            <PencilSquiggle color="#B85B54" className="w-28 h-2.5 mt-0.5" />
          </div>
          {standalone && (
            <button
              type="button"
              onClick={loadWorksheets}
              disabled={loading}
              aria-label="Làm mới phiếu bài tập"
              className="student-btn-paper inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          )}
        </div>

        {loading && worksheets.length === 0 ? (
          <div role="status" className="rounded-xl border-[1.5px] border-dashed border-[#B5AA98]/30 bg-[#FBF4DF] px-4 py-6 text-center text-xs font-bold text-[#6E665B]">
            Đang tải phiếu bài tập…
          </div>
        ) : error ? (
          <div role="alert" className="rounded-xl border-2 border-[#B85B54] bg-[#FEF2F2] p-4 text-sm font-semibold text-[#991B1B]">
            <p>{error}</p>
            <button type="button" onClick={loadWorksheets} className="mt-2 font-extrabold underline cursor-pointer">
              Thử lại
            </button>
          </div>
        ) : worksheets.length === 0 ? (
          <div className="rounded-xl border-[1.5px] border-dashed border-[#B5AA98]/30 bg-[#FBF4DF] px-4 py-8 text-center">
            <p className="text-sm font-semibold text-[#3A352F]">
              Chưa có phiếu bài tập được giao
            </p>
            <p className="mt-1 text-xs text-[#6E665B]">
              Phiếu sẽ xuất hiện tại đây khi giảng viên giao bài cho nhóm học của bạn.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            {visibleWorksheets.map((ws, idx) => {
              const done = completedMap[String(ws.assignedWorksheetId || '').toLowerCase()];
              const weakTags =
                ws.commonWeakSkillNames && ws.commonWeakSkillNames.length > 0
                  ? ws.commonWeakSkillNames
                  : ws.focusArea
                    ? [ws.focusArea]
                    : [];

              return (
                <article
                  key={`${ws.groupId}-${ws.assignedWorksheetId}`}
                  className={`${done ? 'student-paper-mint' : 'student-paper-soft bg-[#FFFEFA]'} pt-7 px-4 pb-4 flex flex-col justify-between gap-3.5 transition-transform duration-150 hover:rotate-0 ${
                    idx % 2 === 0 ? '-rotate-[0.4deg]' : 'rotate-[0.4deg]'
                  }`}
                >
                  {/* Real Paperclip hanging on top-left */}
                  <PaperclipDoodle className="w-6 h-11 absolute -top-3.5 left-4 pointer-events-none" />

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pl-6">
                      <span
                        title={ws.groupName}
                        className="font-semibold text-[#2F6FA8] bg-[#EEF6FD] border-[1.5px] border-[#8DBCE4] px-2 py-0.5 rounded-md"
                      >
                        {formatCompactGroupLabel(ws.groupName)}
                      </span>
                      {done ? (
                        <span className="student-stamp text-[11px] tabular-nums text-[#357A5A] bg-[#FFFFFF]/80">
                          ĐÚNG {done.correctCount}/{done.totalQuestions}
                        </span>
                      ) : (
                        <span className="student-stamp text-[11px] text-[#C45A4C] bg-[#FFF1EB]">
                          CHƯA LÀM
                        </span>
                      )}
                    </div>

                    <h4
                      title={ws.assignedWorksheetTitle}
                      className="text-sm sm:text-[15px] font-extrabold text-[#3A352F] leading-snug line-clamp-2"
                    >
                      {formatCompactWorksheetTitle(ws.assignedWorksheetTitle)}
                    </h4>

                    {ws.className && (
                      <p className="text-xs text-[#6E665B]">
                        Lớp: <strong className="text-[#3A352F]">{ws.className}</strong>
                      </p>
                    )}

                    {weakTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {weakTags.slice(0, 2).map((tag, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-[#FBF4DF] border border-[#C0B6A4] text-xs font-semibold text-[#4F483F] truncate max-w-[230px]"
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
                    className={`w-full py-2.5 px-4 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      done ? 'student-btn-paper' : 'student-btn-primary'
                    }`}
                  >
                    <span>{done ? 'Xem lại & làm lại phiếu' : 'Mở phiếu làm bài'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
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
