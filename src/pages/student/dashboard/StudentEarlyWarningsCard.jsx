import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCheck,
  ChevronDown,
  RefreshCw
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import { toast } from '../../../context/ToastContext';
import { PencilSquiggle, WashiTape } from '../../../components/student/StationeryDoodles';

const TIER_CONFIG = {
  RED: {
    label: 'Cần chú ý ngay',
    pinCls: 'bg-[#B85B54]',
    labelCls: 'text-[#B85B54]'
  },
  YELLOW: {
    label: 'Nhắc nhở ôn bài',
    pinCls: 'bg-[#F59E0B]',
    labelCls: 'text-[#92400E]'
  },
  UNREALISTIC_GOAL: {
    label: 'Định hướng mục tiêu',
    pinCls: 'bg-[#EA580C]',
    labelCls: 'text-[#9A3412]'
  },
  GREEN: {
    label: 'Tiến độ tốt',
    pinCls: 'bg-[#4F7562]',
    labelCls: 'text-[#4F7562]'
  }
};

function cleanAlertMessage(msg) {
  return String(msg || '')
    .replace(/\s*\(BR-04[^)]*\)/gi, '')
    .replace(/\bSM-2\b/gi, 'đến hạn')
    .replace(/\bROI #\d+\b/gi, 'ưu tiên')
    .replace(/\s*\(P\(Lt\)\s*=\s*[\d.]+\)/gi, '')
    .replace(/Toa thuốc/gi, 'danh sách bài tập')
    .trim();
}

export default function StudentEarlyWarningsCard({ studentId }) {
  const [alertsRes, setAlertsRes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [markingId, setMarkingId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(5);

  const loadMyAlerts = useCallback(
    async (_silent = false) => {
      setLoading(true);
      try {
        const res = await practiceService.getMyAlerts({
          unreadOnly,
          alertType: typeFilter === 'ALL' ? null : typeFilter,
          studentId
        });
        setAlertsRes(res);
      } finally {
        setLoading(false);
      }
    },
    [studentId, unreadOnly, typeFilter]
  );

  useEffect(() => {
    loadMyAlerts(false);
  }, [loadMyAlerts]);

  useEffect(() => {
    const handleSync = () => loadMyAlerts(true);
    window.addEventListener('veval:flow6-updated', handleSync);
    return () => window.removeEventListener('veval:flow6-updated', handleSync);
  }, [loadMyAlerts]);

  const handleMarkRead = async (alertId) => {
    if (markingId) return;
    setMarkingId(alertId);
    try {
      await practiceService.markAlertAsRead(alertId, studentId);
      toast.success('Đã đánh dấu đã xem nhắc nhở.');
      await loadMyAlerts(true);
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái thông báo.');
    } finally {
      setMarkingId(null);
    }
  };

  const alerts = [...(alertsRes?.alerts || [])].sort(
    (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
  );

  useEffect(() => {
    setVisibleCount(5);
  }, [studentId, unreadOnly, typeFilter]);

  const formatDate = (value) => {
    const date = new Date(value);
    return value && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('vi-VN') : '';
  };

  return (
    <section
      className="student-paper overflow-visible"
      aria-label="Nhắc nhở học tập"
    >
      <WashiTape tone="cream" className="w-24 h-5 absolute -top-2.5 left-10 -rotate-1 pointer-events-none" />

      <header className="border-b-2 border-dashed border-[#D8D0C0] bg-[#FAF6E8] rounded-t-[14px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-handwriting-bold text-xl font-bold text-[#3A352F]">
              Bảng tin nhắc nhở học tập
            </h2>
            <PencilSquiggle color="#4F7562" className="w-32 h-2.5 mt-0.5" />
            <p className="mt-1.5 text-xs sm:text-sm text-[#5C5449]">
              Mở từng mục để xem chi tiết và ghi chú hỗ trợ từ giảng viên.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadMyAlerts(true)}
            className="student-btn-paper inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#4F7562] ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t-2 border-dashed border-[#E0D8C8]">
          <button
            type="button"
            aria-pressed={unreadOnly}
            onClick={() => setUnreadOnly((value) => !value)}
            className={`rounded-xl border-[1.5px] border-[#8A8174] px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
              unreadOnly
                ? 'bg-[#F8EDA8] text-[#3A352F] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                : 'bg-[#FFFDF5] text-[#4F483F] hover:bg-[#FFF3B0]'
            }`}
          >
            Chưa xem{!loading && alertsRes && !alertsRes.error ? ` · ${alertsRes.unreadCount ?? 0}` : ''}
          </button>

          <span className="mx-1 hidden h-4 w-0.5 bg-[#C9C0AE] sm:block" aria-hidden="true" />

          {[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'RED', label: 'Cần chú ý' },
            { id: 'YELLOW', label: 'Ôn bài' },
            { id: 'UNREALISTIC_GOAL', label: 'Mục tiêu' }
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={typeFilter === item.id}
              onClick={() => setTypeFilter(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                typeFilter === item.id
                  ? 'bg-[#4F7562] text-[#FAF6EA] border-[1.5px] border-[#8A8174] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                  : 'border-2 border-transparent text-[#4F483F] hover:border-[#C9C0AE] hover:bg-[#FFFDF5]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 p-10 text-sm font-bold text-[#6E665B]"
        >
          <RefreshCw className="h-4 w-4 animate-spin text-[#4F7562]" />
          <span>Đang tải nhắc nhở…</span>
        </div>
      ) : alertsRes?.error ? (
        <div role="alert" className="p-8 text-center text-sm font-bold text-[#B85B54]">
          Chưa tải được nhắc nhở. Hãy thử làm mới lại.
        </div>
      ) : alerts.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-1">
          <h3 className="text-sm font-semibold text-[#3A352F]">
            Không có nhắc nhở nào
          </h3>
          <p className="text-xs text-[#6E665B]">
            Thử đổi bộ lọc hoặc quay lại sau khi hoàn thành bài làm mới.
          </p>
        </div>
      ) : (
        <div className="p-4 sm:p-5">
          <p aria-live="polite" className="mb-3 text-xs font-bold text-[#6E665B] tabular-nums">
            Mới nhất trước · {alerts.length} nhắc nhở
          </p>

          <div className="divide-y-2 divide-dashed divide-[#E6DFD0] border-y-2 border-dashed border-[#E0D8C8]">
            {alerts.slice(0, visibleCount).map((alert) => {
              const cfg = TIER_CONFIG[alert.alertType];
              const label = cfg?.label || 'Nhắc nhở học tập';
              const createdLabel = formatDate(alert.createdAt);
              const resolvedLabel = formatDate(alert.resolvedAt);

              return (
                <details
                  key={alert.alertId}
                  className="group transition-colors open:bg-[#FCF9EE]/85"
                >
                  <summary className="flex cursor-pointer list-none items-start gap-3 py-3.5 px-2 marker:content-none [&::-webkit-details-marker]:hidden">
                    {/* Hand-drawn Pushpin Dot */}
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-[#8A8174] shadow-[1px_1px_0_rgba(138,129,116,0.22)] ${cfg?.pinCls || 'bg-[#6E665B]'}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className={`text-sm font-extrabold ${cfg?.labelCls || 'text-[#3A352F]'}`}>
                          {label}
                        </h3>
                        {!alert.isRead && (
                          <span className="rounded-md bg-[#F8EDA8] border border-[#9A9081] px-2 py-0.5 text-[11px] font-extrabold text-[#3A352F]">
                            Mới
                          </span>
                        )}
                        {createdLabel && (
                          <span className="text-xs font-mono font-bold text-[#6E665B] tabular-nums ml-auto">
                            {createdLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C5449] group-open:hidden">
                        {cleanAlertMessage(alert.message) || 'Chưa có nội dung chi tiết.'}
                      </p>
                    </div>
                    <ChevronDown
                      aria-hidden="true"
                      className="mt-1 h-4 w-4 shrink-0 text-[#3A352F] transition-transform group-open:rotate-180"
                    />
                  </summary>

                  <div className="pb-4 pt-1 pl-8 pr-2 space-y-3">
                    <p className="text-sm leading-relaxed text-[#3A352F]">
                      {cleanAlertMessage(alert.message) || 'Chưa có nội dung chi tiết.'}
                    </p>

                    {alert.resolutionNotes && (
                      <div className="student-sticky-mint px-4 py-3">
                        <p className="text-xs font-semibold text-[#4F7562]">
                          Ghi chú hỗ trợ của giảng viên
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#3A352F]">
                          {alert.resolutionNotes}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {alert.isRead ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E665B]">
                          <CheckCheck className="h-3.5 w-3.5 text-[#4F7562]" />
                          Đã xem
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(markingId)}
                          onClick={() => handleMarkRead(alert.alertId)}
                          className="student-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>{markingId === alert.alertId ? 'Đang lưu…' : 'Đánh dấu đã xem'}</span>
                        </button>
                      )}

                      {resolvedLabel && (
                        <span className="student-stamp text-[11px] text-[#4F7562] tabular-nums">
                          ĐÃ HỖ TRỢ · {resolvedLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </details>
              );
            })}
          </div>

          {visibleCount < alerts.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((value) => value + 5)}
              className="student-btn-paper mt-4 w-full py-2.5 text-xs font-extrabold cursor-pointer"
            >
              Xem thêm ({alerts.length - visibleCount})
            </button>
          )}
        </div>
      )}
    </section>
  );
}
