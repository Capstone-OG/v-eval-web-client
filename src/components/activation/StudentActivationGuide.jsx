import { useEffect, useId, useRef } from 'react';
import { ArrowRight, Check, ClipboardCheck, CreditCard, LoaderCircle, UserRound, X } from 'lucide-react';

export function ActivationChecklist({ activation, onAction }) {
  const headingId = useId();
  const { step, missing = [] } = activation;
  const loading = step === 'loading';
  const error = step === 'error';
  const ready = step === 'ready';
  const labels = {
    diagnostic: 'Làm bài đánh giá đầu vào',
    profile: 'Cập nhật hồ sơ ngay',
    payment: 'Chọn gói học & Thanh toán',
    ready: 'Mở lộ trình học',
    error: 'Kiểm tra lại'
  };

  return (
    <div className="space-y-5">
      <div>
        <span className="student-stamp text-xs text-[#4F7562]">LỘ TRÌNH CÁ NHÂN</span>
        <h2 id={headingId} className="mt-2 font-handwriting-bold text-xl font-bold text-[#3A352F]">
          {ready ? 'Bạn đã sẵn sàng bắt đầu' : 'Hoàn tất các bước để mở lộ trình'}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5C5449]">
          {error
            ? 'Chưa xác minh được thông tin. Hãy thử lại để xem đúng bước tiếp theo.'
            : 'Kết quả đầu vào được giữ lại. Hoàn thiện hồ sơ và học phí để mở toàn bộ lộ trình học.'}
        </p>
      </div>

      <ol className="space-y-2.5">
        {[
          { id: 'diagnostic', name: 'Đánh giá đầu vào', detail: 'Xác định năng lực hiện tại', icon: ClipboardCheck, done: activation.diagnosticComplete },
          { id: 'profile', name: 'Hoàn thiện hồ sơ', detail: 'Trường THPT và mục tiêu thi cử', icon: UserRound, done: ['payment', 'ready'].includes(step) },
          { id: 'payment', name: 'Thanh toán học phí', detail: 'Chọn gói học tại Học phí & Gói học', icon: CreditCard, done: ready }
        ].map(({ id, name, detail, icon: Icon, done }, index) => (
          <li
            key={id}
            className={`flex items-center gap-3 rounded-xl border-2 p-3 ${
              step === id
                ? 'border-[#9A9081] bg-[#FDF8DF] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                : done
                  ? 'border-[#C9C0AE] bg-[#EEF5F0]'
                  : 'border-[#D8D0C0] bg-[#FAF6E8]'
            }`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#8A8174] ${
                done
                  ? 'bg-[#4F7562] text-[#FAF6EA]'
                  : step === id
                    ? 'bg-[#FBF1B8] text-[#3A352F]'
                    : 'bg-[#FFFFFF] text-[#6E665B]'
              }`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
            </span>
            <div>
              <p className="text-xs font-extrabold text-[#3A352F]">
                {index + 1}. {name}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6E665B]">{detail}</p>
            </div>
          </li>
        ))}
      </ol>

      {step === 'profile' && (
        <div className="student-sticky-note p-4 text-xs text-[#3A352F]">
          <p className="font-extrabold">Còn thiếu: {missing.join(', ')}.</p>
          <p className="mt-1.5 leading-relaxed text-[#5C5449]">
            Vào <strong>Cài đặt tài khoản → Thông tin cá nhân → Học tập &amp; Mục tiêu thi cử</strong>, bổ sung thông tin rồi bấm <strong>Lưu thay đổi hồ sơ</strong>.
          </p>
        </div>
      )}

      {step === 'payment' && (
        <p className="student-sticky-mint p-3.5 text-xs leading-relaxed text-[#4F7562] font-semibold">
          Hồ sơ đã đầy đủ. Mở <strong>Học phí &amp; Gói học</strong> để chọn gói và hoàn tất thanh toán.
        </p>
      )}

      <button
        type="button"
        onClick={onAction}
        disabled={loading}
        className="student-btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-extrabold disabled:opacity-60 cursor-pointer disabled:cursor-wait"
      >
        {loading ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            <span>Đang kiểm tra thông tin…</span>
          </>
        ) : (
          <>
            <span>{labels[step]}</span>
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </div>
  );
}

export default function StudentActivationGuide({ open, onClose, activation, onAction }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    else if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-label="Hướng dẫn hoàn thiện hồ sơ và mở lộ trình"
      className="student-paper fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto p-6 text-[#3A352F] backdrop:bg-[#3A352F]/40 backdrop:backdrop-blur-xs sm:p-7"
    >
      <button
        type="button"
        aria-label="Đóng hướng dẫn"
        onClick={onClose}
        className="student-btn-paper absolute right-4 top-4 p-1.5 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
      <ActivationChecklist activation={activation} onAction={onAction} />
    </dialog>
  );
}
