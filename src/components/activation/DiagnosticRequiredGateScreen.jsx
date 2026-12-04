import BrandLogo from '../common/BrandLogo';
import { ArrowRight, CheckCircle2, ClipboardCheck, Compass, LoaderCircle, LogOut, ShieldCheck, Target } from 'lucide-react';

/**
 * Màn hình thông báo chốt chặn bắt buộc dành cho học viên mới chưa hoàn thành bài kiểm tra đầu vào 30 câu.
 */
export default function DiagnosticRequiredGateScreen({
  checking = false,
  studentName,
  studentEmail,
  onStartDiagnostic,
  onLogout
}) {
  const trimmedName = String(studentName || '').trim();
  const accountLabel = trimmedName || String(studentEmail || '').trim() || 'Học viên mới';

  return (
    <div className="min-h-screen w-full bg-[#FDFBF7] text-slate-900 flex flex-col font-sans selection:bg-[#FACC15] selection:text-slate-950 relative overflow-x-hidden">
      {/* Ambient Background Glows */}
      <div className="fixed -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-blue-500/8 blur-[130px] pointer-events-none z-0" />
      <div className="fixed top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-[#FACC15]/12 blur-[130px] pointer-events-none z-0" />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <BrandLogo className="w-32 sm:w-36" />

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block max-w-[220px] truncate text-xs font-semibold text-slate-600">
              {accountLabel}
            </span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Đăng xuất</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Centered Onboarding Notice */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        {checking ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200/80 bg-white px-8 py-10 text-center shadow-lg shadow-slate-900/5">
            <LoaderCircle className="h-7 w-7 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-700">Đang kiểm tra trạng thái học tập của bạn...</p>
          </div>
        ) : (
          <section className="w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-slate-900/5">
            {/* Hero Header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-blue-900 px-6 py-7 text-white sm:px-10 sm:py-9">
              <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#FACC15]/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-cyan-400/20 blur-2xl" />

              <div className="relative z-10 space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-bold text-white backdrop-blur-xs">
                  <ClipboardCheck className="h-3.5 w-3.5 text-[#FACC15]" />
                  <span>Bước 1/2 • Bài kiểm tra đầu vào (30 câu)</span>
                </div>

                <h1 className="text-2xl font-extrabold leading-snug tracking-tight text-white sm:text-3xl">
                  Hoàn thành bài kiểm tra đầu vào 30 câu trước khi vào hệ thống
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
                  {trimmedName ? `Chào ${trimmedName}, để ` : 'Để '}
                  hệ thống đánh giá đúng năng lực hiện tại ở cả 4 phần thi và sắp xếp lộ trình phù hợp nhất cho riêng bạn, vui lòng hoàn thành bài khảo sát đầu vào 30 câu trước khi truy cập các trang học tập.
                </p>
              </div>
            </div>

            {/* Journey Steps & CTA */}
            <div className="space-y-7 bg-white px-6 py-7 sm:px-10 sm:py-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                      <Target className="h-4 w-4" />
                    </span>
                    <span className="text-[11px] font-black text-blue-600/80">BƯỚC 01</span>
                  </div>
                  <h2 className="text-sm font-extrabold text-slate-900">Làm 30 câu khảo sát</h2>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Kiểm tra nhanh kiến thức trọng tâm để xác định chính xác điểm xuất phát của bạn.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <span className="text-[11px] font-black text-emerald-600/80">BƯỚC 02</span>
                  </div>
                  <h2 className="text-sm font-extrabold text-slate-900">Nhận lộ trình riêng</h2>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Được miễn giảm buổi học ở những phần đã nắm vững và gợi ý lớp học phù hợp.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                      <Compass className="h-4 w-4" />
                    </span>
                    <span className="text-[11px] font-black text-indigo-600/80">BƯỚC 03</span>
                  </div>
                  <h2 className="text-sm font-extrabold text-slate-900">Mở khóa toàn trang</h2>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Tự động mở quyền truy cập Lộ trình học, Luyện tập, Thi thử và Học phí cá nhân.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Kết quả bài thi chỉ dùng để thiết kế lộ trình học tập phù hợp với bạn.</span>
                </p>

                <button
                  type="button"
                  onClick={onStartDiagnostic}
                  className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700 cursor-pointer"
                >
                  <span>Bắt đầu làm bài kiểm tra 30 câu</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

