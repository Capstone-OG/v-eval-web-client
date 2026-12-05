import React, { useState, useEffect } from 'react';
import { Flag, X, AlertCircle, RefreshCw, Check } from 'lucide-react';
import { FLAG_REASONS } from '../../utils/questionFlagStore';

export default function FlagQuestionModal({
  isOpen,
  onClose,
  onConfirm,
  questionPreview = '',
  busy = false,
  reportOnly = false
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
    <div className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0 mt-0.5">
              <Flag className="w-4 h-4 text-rose-600" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 leading-tight">
                {reportOnly ? 'Báo Lỗi Câu Hỏi' : 'Báo Lỗi Câu Hỏi & Đổi Câu Khác'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Phản hồi sẽ được chuyển trực tiếp tới Giảng viên / Bộ phận Học thuật để rà soát và hiệu đính.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer shrink-0"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[72vh]">
          {questionPreview && (
            <div className="pl-3 pr-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 border-l-3 border-l-slate-400">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                Câu hỏi đang báo lỗi
              </div>
              <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                {questionPreview}
              </p>
            </div>
          )}

          {/* Reason Grid (2 columns on desktop) */}
          <div className="space-y-2">
            <label className="text-xs font-extrabold text-slate-800 block">
              Chọn loại vấn đề bạn gặp phải
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FLAG_REASONS.map((r) => {
                const active = reasonCode === r.code;
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => setReasonCode(r.code)}
                    className={`p-3 rounded-lg border text-left text-xs font-bold flex items-start gap-2.5 cursor-pointer transition-all ${
                      active
                        ? 'bg-rose-50/80 border-rose-500 text-rose-950 ring-1 ring-rose-500/20'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 ${
                        active
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-white border-slate-300'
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

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-800 block">
              Mô tả chi tiết thêm <span className="font-normal text-slate-400">(không bắt buộc)</span>
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Đáp án đúng phải là B thay vì A, hoặc công thức ở câu dẫn bị lỗi hiển thị..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 leading-relaxed outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10 resize-none"
            />
          </div>

          {/* Info Note */}
          <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11.5px] text-slate-600 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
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

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm({ reasonCode, note })}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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
