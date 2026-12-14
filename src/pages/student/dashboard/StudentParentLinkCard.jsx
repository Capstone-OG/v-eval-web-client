import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, Copy, Check, RefreshCw, X } from 'lucide-react';
import { userService } from '../../../services/userService';
import { toast } from '../../../context/ToastContext';
import { WashiTape } from '../../../components/student/StationeryDoodles';

export default function StudentParentLinkCard({ currentUser }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [respondingId, setRespondingId] = useState(null);

  const studentId = currentUser?.id || currentUser?.userId;

  const fetchOverview = useCallback(
    async (regeneratePin = false) => {
      if (!studentId) return;
      setLoading(true);
      try {
        const data = await userService.getStudentParentLinkOverview({
          studentId,
          regeneratePin
        });
        setOverview(data);
      } catch (err) {
        console.warn('[StudentParentLinkCard] Error loading overview:', err);
      } finally {
        setLoading(false);
      }
    },
    [studentId]
  );

  useEffect(() => {
    fetchOverview(false);
  }, [fetchOverview]);

  const handleCopy = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success('Đã sao chép vào bộ nhớ tạm.');
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleRespondRequest = async (requestId, approve) => {
    setRespondingId(requestId);
    try {
      const res = await userService.respondParentLinkRequest({
        requestId,
        approve,
        studentId
      });
      toast.success(
        res?.message ||
          (approve ? 'Đã xác nhận liên kết phụ huynh.' : 'Đã từ chối yêu cầu liên kết.')
      );
      await fetchOverview(false);
    } catch (err) {
      toast.error(err.message || 'Không thể xử lý yêu cầu liên kết.');
    } finally {
      setRespondingId(null);
    }
  };

  // Zero hardcode: only render real account code & PIN from backend
  const accountCode = overview?.studentAccountCode || '';
  const pinCode = overview?.activePinCode || '';
  const codeForShare = pinCode || accountCode;
  const shareUrl = codeForShare
    ? `${window.location.origin}/?parentLinkCode=${encodeURIComponent(codeForShare)}`
    : '';

  const pendingRequests = overview?.pendingRequests || [];
  const linkedParents = overview?.linkedParents || [];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Sticky note khi có yêu cầu liên kết chờ xác nhận */}
      {pendingRequests.length > 0 && (
        <div className="student-sticky-note p-4 space-y-3 rotate-[0.6deg] hover:rotate-0 transition-transform">
          <WashiTape tone="peach" className="w-16 h-4 absolute -top-2 right-5 rotate-3 pointer-events-none" />
          <div className="text-xs font-semibold text-[#92400E]">
            Yêu cầu liên kết phụ huynh ({pendingRequests.length})
          </div>
          <div className="divide-y-2 divide-dashed divide-[#DFD7C7]">
            {pendingRequests.map((req) => (
              <div key={req.requestId} className="py-2.5 first:pt-0 last:pb-0 space-y-2.5">
                <div>
                  <div className="text-sm font-extrabold text-[#3A352F]">{req.parentName}</div>
                  <div className="text-xs text-[#5C5449] mt-0.5">
                    {req.parentEmail}
                    {req.parentPhone ? ` · ${req.parentPhone}` : ''}
                  </div>
                  {req.verificationCode && (
                    <div className="text-xs text-[#4F483F] mt-1">
                      Mã xác nhận:{' '}
                      <strong className="font-mono text-[#456E96]">{req.verificationCode}</strong>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={respondingId === req.requestId}
                    onClick={() => handleRespondRequest(req.requestId, true)}
                    className="student-btn-primary px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    Chấp nhận
                  </button>
                  <button
                    type="button"
                    disabled={respondingId === req.requestId}
                    onClick={() => handleRespondRequest(req.requestId, false)}
                    className="student-btn-paper px-3 py-1.5 text-[#B85B54] text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Phiếu Sổ Liên Lạc Phụ Huynh */}
      <div className="student-paper p-5 flex flex-1 flex-col justify-between gap-4 rotate-[0.4deg] hover:rotate-0 transition-transform">
        <WashiTape tone="cream" className="w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-1 pointer-events-none" />

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#3A352F]">
              Sổ liên lạc phụ huynh
            </h3>
            {linkedParents.length > 0 && (
              <span className="student-stamp text-[11px] text-[#4F7562]">
                ĐÃ LIÊN KẾT ({linkedParents.length})
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#FCF9EE] border-[1.5px] border-dashed border-[#B5AA98]">
            <span className="text-xs font-bold text-[#6E665B]">Mã học sinh</span>
            <span className="font-mono text-sm font-black text-[#456E96] tracking-wider">
              {accountCode || (loading ? 'Đang tải…' : '—')}
            </span>
          </div>

          <p className="text-xs text-[#5C5449] leading-relaxed">
            Gửi mã học sinh hoặc mã PIN để phụ huynh theo dõi kết quả học tập và học phí.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2.5 pt-3 border-t-2 border-dashed border-[#E0D8C8]">
          <button
            type="button"
            disabled={!accountCode}
            onClick={() => handleCopy(accountCode, 'quickCode')}
            className="student-btn-paper px-3 py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {copiedField === 'quickCode' ? (
              <Check className="w-3.5 h-3.5 text-[#4F7562]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6E665B]" />
            )}
            <span>{copiedField === 'quickCode' ? 'Đã chép' : 'Chép mã'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsModalOpen(true);
              fetchOverview(false);
            }}
            className="student-btn-yellow px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Mã PIN &amp; Link</span>
          </button>
        </div>
      </div>

      {/* Modal Liên Kết Phụ Huynh - Landscape Horizontal Layout */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Liên kết tài khoản phụ huynh"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2A25]/45 backdrop-blur-xs"
        >
          <div className="student-paper relative w-[min(94vw,860px)] max-h-[86dvh] overflow-hidden text-[#2E2A25] flex flex-col">
            <div className="flex items-start justify-between gap-4 px-6 py-4 bg-[#FAF6EC] border-b border-dashed border-[#D8D0C0] shrink-0">
              <div>
                <h3 className="font-handwriting-bold text-xl sm:text-2xl font-bold text-[#2E2A25]">
                  Phiếu liên kết phụ huynh
                </h3>
                <p className="text-xs text-[#6E665B] mt-0.5">
                  Phụ huynh có thể nhập mã học sinh, mã PIN 6 số hoặc mở đường liên kết mời bên dưới.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setIsModalOpen(false)}
                className="student-btn-paper p-2 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Left Column: Student Code, PIN & Invite Link */}
                <div className="md:col-span-7 space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#2E2A25]">Mã học sinh &amp; PIN (hiệu lực 30 phút)</span>
                      <button
                        type="button"
                        onClick={() => fetchOverview(true)}
                        disabled={loading}
                        className="text-xs font-bold text-[#2F6FA8] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                        <span>Tạo PIN mới</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-[#FFFDF2] p-3.5 rounded-xl border-[1.5px] border-[#DEC16B]">
                        <div className="text-xs font-semibold text-[#7A5316]">Mã cố định</div>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="font-mono text-base font-black text-[#2E2A25]">
                            {accountCode || '—'}
                          </span>
                          <button
                            type="button"
                            disabled={!accountCode}
                            aria-label="Sao chép mã học sinh"
                            onClick={() => handleCopy(accountCode, 'accCode')}
                            className="p-1.5 rounded-lg hover:bg-[#FFF6CC] text-[#2E2A25] cursor-pointer disabled:opacity-40"
                          >
                            {copiedField === 'accCode' ? (
                              <Check className="w-4 h-4 text-[#357A5A]" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="bg-[#ECF6F0] p-3.5 rounded-xl border-[1.5px] border-[#B8DEC6]">
                        <div className="text-xs font-semibold text-[#357A5A]">Mã PIN 6 số</div>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="font-mono text-base font-black text-[#2E5E49] tracking-wider">
                            {pinCode || '—'}
                          </span>
                          <button
                            type="button"
                            disabled={!pinCode}
                            aria-label="Sao chép mã PIN"
                            onClick={() => handleCopy(pinCode, 'pinCode')}
                            className="p-1.5 rounded-lg hover:bg-white/70 text-[#357A5A] cursor-pointer disabled:opacity-40"
                          >
                            {copiedField === 'pinCode' ? (
                              <Check className="w-4 h-4 text-[#357A5A]" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-dashed border-[#D8D0C0]">
                    <div className="text-xs font-extrabold text-[#2E2A25]">Đường liên kết mời</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={shareUrl || 'Chưa tạo được đường liên kết'}
                        className="w-full px-3 py-2 text-xs font-mono bg-[#FAF6EC] border-[1.5px] border-[#C9BFAE] rounded-xl text-[#2E2A25] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!shareUrl}
                        onClick={() => handleCopy(shareUrl, 'shareUrl')}
                        className="student-btn-primary px-3.5 py-2 text-xs font-extrabold shrink-0 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {copiedField === 'shareUrl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Sao chép</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Linked Parents List */}
                <div className="md:col-span-5 rounded-2xl border border-[#DFD7C8] bg-[#FAF6EC]/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#2E2A25]">
                      Phụ huynh đã liên kết
                    </span>
                    <span className="rounded-full bg-[#ECF6F0] border border-[#B8DEC6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#357A5A] tabular-nums">
                      {linkedParents.length}
                    </span>
                  </div>
                  {linkedParents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#C9BFAE] bg-white/80 p-4 text-xs text-[#6E665B] leading-relaxed">
                      Chưa có tài khoản phụ huynh nào liên kết. Gửi mã cố định hoặc đường liên kết mời bên trái để kết nối.
                    </div>
                  ) : (
                    <div className="divide-y divide-dashed divide-[#DFD7C8] border border-[#DFD7C8] rounded-xl bg-white px-3.5">
                      {linkedParents.map((p) => (
                        <div key={p.parentId} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#2E2A25] truncate">{p.fullName}</div>
                            <div className="text-xs text-[#6E665B] truncate">{p.email}</div>
                          </div>
                          <span className="student-stamp text-[11px] text-[#357A5A] shrink-0">ĐÃ LIÊN KẾT</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
