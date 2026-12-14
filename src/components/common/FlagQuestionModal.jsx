import React, { useState, useEffect } from 'react';
import { Flag, X, AlertCircle, RefreshCw, Check } from 'lucide-react';
import { FLAG_REASONS } from '../../utils/questionFlagStore';

export default function FlagQuestionModal({
  isOpen,
  onClose,
  onConfirm,
  questionPreview = '',
  busy = false,
  reportOnly = false,
}) {
  const [reasonCode, setReasonCode] = useState(reportOnly ? 'RENDER_BUG' : 'WRONG_DOMAIN');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReasonCode(reportOnly ? 'RENDER_BUG' : 'WRONG_DOMAIN');
      setNote('');
    }
  }, [isOpen, reportOnly]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[220] bg-[#2E2A25]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-[#FFFDF8] rounded-[22px] border-[1.5px] border-[#C9BFAE] shadow-2xl w-[min(94vw,860px)] max-h-[86dvh] overflow-hidden flex flex-col text-[#2E2A25]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-dashed border-[#D8D0C0] bg-[#FAF6EC] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFF1EB] border border-[#F0C2B5] flex items-center justify-center shrink-0 mt-0.5">
              <Flag className="w-4 h-4 text-[#C45A4C]" />
            </div>
            <div>
              <h3 className="font-handwriting-bold text-xl font-bold text-[#2E2A25] leading-tight">
                {reportOnly ? 'Báo lỗi câu hỏi' : 'Báo lỗi câu hỏi & Đổi câu khác'}
              </h3>
              <p className="text-xs text-[#6E665B] mt-0.5">
                Phản hồi sẽ được chuyển trực tiếp tới Giảng viên / Bộ phận Học thuật để rà soát và hiệu đính.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-[#C9BFAE] bg-white text-[#5E574D] hover:text-[#2E2A25] hover:bg-[#FAF6EC] cursor-pointer shrink-0"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Horizontal 2-Column Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Left Column: Question Preview + Reason Selector */}
            <div className="md:col-span-7 space-y-4">
              {questionPreview && (
                <div className="pl-3.5 pr-4 py-2.5 rounded-xl bg-[#FAF6EC] border border-[#DFD7C8] border-l-[3px] border-l-[#C45A4C]">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E665B] mb-0.5">
                    Câu hỏi đang báo lỗi
                  </div>
                  <p className="text-xs text-[#3A352F] line-clamp-2 leading-relaxed">
                    {questionPreview}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[#2E2A25] block">
                  Chọn loại vấn đề bạn gặp phải
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FLAG_REASONS.map((r) => {
                    const active = reasonCode === r.code;
                    return (
                      <button
                        key={r.code}
                        type="button"
                        onClick={() => setReasonCode(r.code)}
                        className={`p-3 rounded-xl border text-left text-xs font-bold flex items-start gap-2.5 cursor-pointer transition-all ${
                          active
                            ? 'bg-[#FFF1EB] border-[#D47264] text-[#7D2F26]'
                            : 'bg-white border-[#DFD7C8] text-[#4A443C] hover:border-[#C9BFAE] hover:bg-[#FAF6EC]/60'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 ${
                            active
                              ? 'bg-[#C45A4C] border-[#C45A4C] text-white'
                              : 'bg-white border-[#C9BFAE]'
                          }`}
                        >
                          {active && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="leading-snug">{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Note + Info Notice */}
            <div className="md:col-span-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-[#2E2A25] block">
                  Mô tả chi tiết thêm <span className="font-normal text-[#6E665B]">(không bắt buộc)</span>
                </label>
                <textarea
                  rows={5}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Đáp án đúng phải là B thay vì A, hoặc công thức ở câu dẫn bị lỗi hiển thị..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#C9BFAE] bg-white text-xs text-[#2E2A25] leading-relaxed outline-none focus:border-[#C45A4C] focus:ring-2 focus:ring-[#C45A4C]/15 resize-none"
                />
              </div>

              <div className="px-3.5 py-3 rounded-xl bg-[#EEF6FD] border border-[#BED9F2] text-xs text-[#294C70] flex items-start gap-2 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-[#2F6FA8] shrink-0 mt-0.5" />
                <span>
                  {reportOnly ? (
                    <>
                      Hệ thống chỉ ghi nhận báo lỗi và <strong>không làm gián đoạn</strong> phiên làm bài / ôn tập hiện tại của bạn.
                    </>
                  ) : (
                    <>
                      Sau khi gửi, câu hỏi sẽ được gửi tới Giảng viên rà soát và hệ thống sẽ <strong>tự động đổi sang câu hỏi mới</strong> cho bạn.
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-dashed border-[#D8D0C0] bg-[#FAF6EC]/80 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#C9BFAE] bg-white hover:bg-[#FAF6EC] text-xs font-bold text-[#4A443C] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm({ reasonCode, note })}
            className="px-4 py-2 rounded-xl bg-[#C45A4C] hover:bg-[#AD4B3E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
          >
            {busy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Flag className="w-3.5 h-3.5" />}
            <span>
              {busy
                ? (reportOnly ? 'Đang gửi...' : 'Đang đổi câu mới...')
                : (reportOnly ? 'Gửi báo lỗi' : 'Gửi báo lỗi & Đổi câu mới')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
