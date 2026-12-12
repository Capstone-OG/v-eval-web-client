import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { practiceService } from '../../services/practiceService';
import { toast } from '../../context/ToastContext';
import { normalizePromotionList } from '../../utils/tuitionFlow2';

/**
 * Bảng theo dõi & phê duyệt đề xuất chuyển học sinh lên nhóm/lớp Nâng cao
 * khi các bài kiểm tra định kỳ đạt mức làm chủ > 80%.
 */
export default function PromotionRecommendationsPanel({
  campusId = null,
  teacherId = null,
  availableClasses = [],
  onPromoted,
  onCountChange,
  compact = false
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [selectedTargets, setSelectedTargets] = useState({});
  const [busyId, setBusyId] = useState('');

  const loadRecommendations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await practiceService.getPromotionRecommendations({
        campusId,
        teacherId,
        status: statusFilter
      });
      const list = normalizePromotionList(res);
      setItems(list);
      if (statusFilter === 'PENDING') {
        onCountChange?.(list.length);
      }
    } catch (err) {
      console.warn('[PromotionRecommendationsPanel] Không tải được danh sách đề xuất:', err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [campusId, teacherId, statusFilter, onCountChange]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const advancedClassOptions = useMemo(() => {
    return (availableClasses || []).filter((cl) => {
      const nameUpper = String(cl?.name || cl?.className || '').toUpperCase();
      return nameUpper.includes('NÂNG CAO') || nameUpper.includes('ADVANCED');
    });
  }, [availableClasses]);

  const handleReview = async (rec, decision) => {
    if (!rec?.recommendationId) return;
    const chosenTarget = selectedTargets[rec.recommendationId] || rec.targetClassId || '';
    if (decision === 'APPROVED' && !chosenTarget) {
      toast.error('Vui lòng chọn lớp Nâng cao đích trước khi phê duyệt điều chuyển.');
      return;
    }

    setBusyId(rec.recommendationId);
    try {
      await practiceService.reviewPromotionRecommendation(rec.recommendationId, {
        decision,
        targetClassId: decision === 'APPROVED' ? chosenTarget : null,
        reviewNotes: decision === 'APPROVED'
          ? `Đã duyệt chuyển lên nhóm Nâng cao (làm chủ ${Math.round((rec.masteryScore || 0) * 100)}%).`
          : 'Tạm giữ ở lớp hiện tại theo kế hoạch giảng dạy.'
      });
      toast.success(
        decision === 'APPROVED'
          ? `Đã chuyển học sinh ${rec.studentName} lên lớp Nâng cao thành công!`
          : `Đã bỏ qua đề xuất chuyển lớp cho ${rec.studentName}.`
      );
      await loadRecommendations();
      if (decision === 'APPROVED') {
        await onPromoted?.();
      }
    } catch (err) {
      toast.error(err?.data?.error?.description || err?.message || 'Không thể xử lý đề xuất nâng nhóm.');
    } finally {
      setBusyId('');
    }
  };

  const formatDomainLabel = (code) => {
    switch (code) {
      case 'DOM_LANG':
        return 'Ngôn ngữ';
      case 'DOM_MATH':
        return 'Toán & Logic';
      case 'DOM_NAT_SCI':
        return 'KH Tự nhiên';
      case 'DOM_SOC_SCI':
        return 'KH Xã hội';
      default:
        return code || '';
    }
  };

  return (
    <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-950 flex items-center gap-2">
            <span>Học viên đủ điều kiện lên lớp Nâng cao</span>
            {statusFilter === 'PENDING' && items.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold tabular-nums">
                {items.length} chờ duyệt
              </span>
            )}
          </h2>
          <p className="text-xs text-zinc-600 mt-0.5">
            Đề xuất học viên đạt trên 80% ở bài kiểm tra gần nhất để chuyển lên lớp Nâng cao.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-zinc-100 p-1 text-xs font-medium">
            {[
              { id: 'PENDING', label: 'Chờ duyệt' },
              { id: 'APPROVED', label: 'Đã chuyển' },
              { id: 'DISMISSED', label: 'Đã bỏ qua' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === tab.id ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadRecommendations}
            disabled={loading}
            className="h-8 w-8 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 inline-flex items-center justify-center cursor-pointer transition-colors"
            title="Tải lại đề xuất"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-10 px-5 text-center space-y-1.5">
          <Sparkles className="w-6 h-6 text-zinc-300 mx-auto" />
          <div className="text-sm font-medium text-zinc-700">
            {statusFilter === 'PENDING'
              ? 'Hiện chưa có học viên nào vượt ngưỡng 80% đang chờ duyệt nâng lớp.'
              : 'Không có bản ghi nào trong trạng thái này.'}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200">
          {items.map((rec) => {
            const masteryPct = Math.round((rec.masteryScore || 0) * 100);
            const chosenTarget = selectedTargets[rec.recommendationId] ?? (rec.targetClassId || '');
            const isBusy = busyId === rec.recommendationId;
            return (
              <div
                key={rec.recommendationId}
                className="px-5 py-4 hover:bg-zinc-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-sm text-zinc-950">
                      <UserCheck className="w-4 h-4 text-blue-600" />
                      {rec.studentName}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-xs tabular-nums">
                      Đạt {masteryPct}%
                    </span>
                    {rec.domainCode && (
                      <span className="text-xs font-medium text-zinc-600">
                        · {formatDomainLabel(rec.domainCode)}
                      </span>
                    )}
                  </div>
                  <div className="text-zinc-600 flex items-center gap-1.5 flex-wrap">
                    <span>
                      Từ <strong className="font-medium text-zinc-900">{rec.currentClassName}</strong>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                    <span>
                      Sang <strong className="font-medium text-blue-700">{rec.targetClassName || 'Chọn lớp Nâng cao'}</strong>
                    </span>
                  </div>
                </div>

                {rec.status === 'PENDING' ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={chosenTarget}
                      onChange={(e) => setSelectedTargets((prev) => ({ ...prev, [rec.recommendationId]: e.target.value }))}
                      className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 max-w-xs focus:outline-none focus:border-zinc-400"
                    >
                      <option value="">-- Chọn lớp Nâng cao đích --</option>
                      {rec.targetClassId && !advancedClassOptions.some((c) => (c.classId || c.id) === rec.targetClassId) && (
                        <option value={rec.targetClassId}>{rec.targetClassName || 'Lớp Nâng cao gợi ý'}</option>
                      )}
                      {advancedClassOptions.map((c) => {
                        const cid = c.classId || c.id;
                        return (
                          <option key={cid} value={cid}>
                            {c.name || c.className}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleReview(rec, 'DISMISSED')}
                      className="h-9 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Bỏ qua</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleReview(rec, 'APPROVED')}
                      className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Duyệt lên Nâng cao</span>
                    </button>
                  </div>
                ) : (
                  <span
                    className={`px-2.5 py-1 rounded-md font-medium text-xs shrink-0 ${
                      rec.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {rec.status === 'APPROVED' ? 'Đã duyệt chuyển lớp' : 'Đã bỏ qua'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
