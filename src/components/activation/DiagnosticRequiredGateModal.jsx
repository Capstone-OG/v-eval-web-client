import { useEffect, useId, useRef } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, LogOut, Sparkles } from 'lucide-react';

/**
 * Chốt chặn bắt buộc cho học viên mới chưa hoàn thành bài kiểm tra chẩn đoán năng lực 30 câu.
 */
export default function DiagnosticRequiredGateModal({ open, studentName, onStartDiagnostic, onLogout }) {
  const dialogRef = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.showModal !== 'function') return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onCancel={(e) => {
        e.preventDefault();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-3xl border border-blue-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-md sm:p-8"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-extrabold text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            Bước đầu tiên cho học viên mới
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            30 câu • Bắt buộc
          </span>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 id={headingId} className="text-xl font-extrabold leading-snug text-slate-900">
              Bạn cần làm bài kiểm tra đầu vào 30 câu trước khi vào học
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {studentName ? `Chào ${studentName}, để ` : 'Để '}
              hệ thống nắm đúng năng lực hiện tại của bạn ở cả 4 phần thi và mở khóa đúng lộ trình học, bạn vui lòng hoàn thành bài kiểm tra đầu vào 30 câu trước khi truy cập các trang khác.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-xs text-slate-700">
          <p className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">
            Sau khi hoàn thành bài kiểm tra 30 câu:
          </p>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Biết ngay điểm số hiện tại, phần nào đã vững và phần nào cần ưu tiên ôn tập.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Hệ thống tự động miễn giảm buổi học cho những phần bạn đã nắm vững từ 85% trở lên.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Mở khóa toàn bộ trang Lộ trình học, Luyện tập, Báo cáo và Học phí &amp; Gói học.</span>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-500/25 transition hover:from-blue-700 hover:to-indigo-700 cursor-pointer"
          >
            <span>Làm bài kiểm tra 30 câu ngay</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Đăng xuất tài khoản</span>
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
