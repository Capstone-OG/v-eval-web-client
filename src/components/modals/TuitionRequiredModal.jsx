import React from 'react';
import {
  Lock,
  CreditCard,
  ArrowRight,
  ShieldCheck,
  X,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';

export default function TuitionRequiredModal({
  isOpen = true,
  onClose,
  pattern = null,
  chapterName = '',
  lessonName = '',
  onNavigateTuition,
  onPreviewOverview,
}) {
  if (!isOpen) return null;

  const patternName = pattern?.name || 'Bài học chuyên đề';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2A25]/45 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tuition-modal-title"
    >
      <div className="student-paper relative w-[min(94vw,880px)] max-h-[88dvh] overflow-hidden text-[#2E2A25] flex flex-col">
        {/* Pastel Notebook Header */}
        <div className="px-6 py-4 sm:px-7 bg-[#FAF6EC] border-b border-dashed border-[#D8D0C0] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF6CC] border border-[#E5CF85] text-[#7A5316] text-xs font-bold">
              <Lock className="w-3.5 h-3.5 text-[#9A6A16]" />
              <span>Chế độ xem lộ trình tổng quát</span>
            </div>
            <h2
              id="tuition-modal-title"
              className="font-handwriting-bold text-xl sm:text-2xl font-bold text-[#2E2A25] leading-snug"
            >
              Khóa học chưa được kích hoạt
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="student-btn-paper p-2 text-[#5E574D] hover:text-[#2E2A25] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Horizontal 2-Column Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Left Column: Pattern Info & Benefits */}
            <div className="md:col-span-7 space-y-4">
              <p className="text-xs sm:text-sm text-[#5E574D] leading-relaxed">
                Bạn đã hoàn thành bài khảo sát năng lực và có thể xem toàn bộ khung lộ trình tổng quát. Để mở khóa bài giảng và bắt đầu học, vui lòng hoàn tất học phí.
              </p>

              {/* Target Pattern Card */}
              <div className="p-4 rounded-xl bg-[#EEF6FD]/80 border border-[#BED9F2] space-y-1.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F6FA8] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Dạng bài bạn muốn truy cập</span>
                </div>
                <div className="text-sm sm:text-base font-extrabold text-[#2E2A25]">
                  {patternName}
                </div>
                {(chapterName || lessonName) && (
                  <div className="text-xs text-[#4C6278] font-medium">
                    {chapterName} {lessonName ? `• ${lessonName}` : ''}
                  </div>
                )}
              </div>

              {/* Benefits when paid */}
              <div className="space-y-2.5 pt-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#357A5A]">
                  Quyền lợi khi kích hoạt khóa học
                </div>
                <ul className="text-xs text-[#4A443C] space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#357A5A] shrink-0 mt-0.5" />
                    <span>
                      Toàn quyền học chi tiết tất cả bài giảng của <strong>Lớp học chung</strong> &amp; <strong>Lộ trình cá nhân</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#357A5A] shrink-0 mt-0.5" />
                    <span>Xem bài giảng, phương pháp giải và hệ thống công thức trọng tâm.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#357A5A] shrink-0 mt-0.5" />
                    <span>Luyện bài tập thích ứng theo trình độ và hỏi Gia sư AI bất cứ lúc nào.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Right Column: Pastel Butter Activation Card */}
            <div className="md:col-span-5 rounded-2xl border-[1.5px] border-[#DEC16B] bg-[#FFFDF2] p-5 space-y-4">
              <div className="space-y-1">
                <span className="inline-flex items-center rounded-full bg-[#ECF6F0] border border-[#B8DEC6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#357A5A]">
                  Kích hoạt tức thì
                </span>
                <p className="text-sm font-extrabold text-[#2E2A25]">
                  Mở khóa toàn bộ lộ trình học tập
                </p>
                <p className="text-xs text-[#6E665B] leading-relaxed">
                  Hệ thống tự động mở quyền truy cập ngay sau khi giao dịch học phí được xác nhận.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onNavigateTuition}
                  className="student-btn-primary w-full py-3 px-4 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Đóng học phí &amp; Mở khóa</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {onPreviewOverview && (
                  <button
                    type="button"
                    onClick={onPreviewOverview}
                    className="student-btn-paper w-full py-2.5 px-4 text-xs font-bold text-[#4A443C] cursor-pointer"
                  >
                    Xem thông tin tổng quát dạng bài này
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-dashed border-[#E5CF85] flex items-start gap-2 text-[11px] text-[#6E665B] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#357A5A] shrink-0 mt-0.5" />
                <span>Thanh toán bảo mật chuẩn VietQR / PayOS • Tự động kích hoạt ngay lập tức.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
