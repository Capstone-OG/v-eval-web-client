import BrandLogo from '../common/BrandLogo';
import examIllustration from '../../assets/login_exam_illustration.png';
import { ArrowRight, Check, ClipboardCheck, Clock, FileText, LoaderCircle, LogOut } from 'lucide-react';

/**
 * Màn hình thông báo chốt chặn tone trắng đơn giản, cân đối cho học viên mới chưa làm bài kiểm tra 30 câu.
 */
export default function DiagnosticRequiredGateScreen({
  checking = false,
  studentName,
  studentEmail,
  onStartDiagnostic,
  onLogout
}) {
  const trimmedName = String(studentName || '').trim();
  const accountLabel = trimmedName || String(studentEmail || '').trim() || 'Học viên';

  return (
    <div className="h-screen w-full overflow-y-auto bg-slate-50/70 text-slate-900 flex flex-col font-sans">
      {/* Top Bar */}
      <header className="shrink-0 w-full border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <BrandLogo className="w-28 sm:w-32" />

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block max-w-[220px] truncate text-xs font-medium text-slate-500">
              {accountLabel}
            </span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Đăng xuất</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8">
        {checking ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-8 py-8 text-center shadow-xs">
            <LoaderCircle className="h-6 w-6 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">Đang kiểm tra thông tin tài khoản...</p>
          </div>
        ) : (
          <section className="w-full max-w-[960px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Column: Essential Notice & Action */}
              <div className="flex flex-col justify-center p-7 sm:px-9 sm:py-10 md:col-span-7">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50/70 px-3 py-1 text-xs font-semibold text-blue-700">
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>Kiểm tra đầu vào • Bắt buộc</span>
                </div>

                <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 sm:text-[22px] md:whitespace-nowrap">
                  Hoàn thành bài kiểm tra đầu vào 30 câu
                </h1>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {trimmedName ? `Chào ${trimmedName}, trước ` : 'Trước '}
                  khi vào học, bạn cần hoàn thành bài kiểm tra 30 câu để hệ thống đánh giá năng lực ban đầu và mở khóa các trang học tập.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    30 câu trắc nghiệm
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                    <Clock className="h-3.5 w-3.5 text-blue-600" />
                    45 phút làm bài
                  </span>
                </div>

                <ul className="my-6 space-y-2.5 border-y border-slate-100 py-4 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    <span>Đánh giá nhanh năng lực kiến thức ở các phần thi</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    <span>Sắp xếp lộ trình và lớp học phù hợp với trình độ</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    <span>Mở khóa toàn bộ hệ thống ngay sau khi nộp bài</span>
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={onStartDiagnostic}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 sm:w-auto sm:self-start cursor-pointer"
                >
                  <span>Bắt đầu làm bài kiểm tra</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Right Column: Clean White Visual Balance */}
              <div className="hidden md:flex md:col-span-5 flex-col items-center justify-center border-l border-slate-100 bg-white p-9">
                <img
                  src={examIllustration}
                  alt="Minh họa làm bài kiểm tra đầu vào"
                  className="w-full max-w-[295px] object-contain"
                />
                <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
                  Kết quả giúp thiết kế đúng lộ trình ôn tập cho bạn.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
