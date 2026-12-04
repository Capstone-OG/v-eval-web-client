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
      return nameUpper.includes('NÂNG CAO') || nameUpper.includes('ADVANCED') || Number(cl?.classType) === 1;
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

  return (
    <div className={`bg-white rounded-3xl border border-indigo-200/80 shadow-xs space-y-4 ${compact ? 'p-5' : 'p-6'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span>Đề Xuất Chuyển Lên Nhóm Nâng Cao (Test &gt; 80%)</span>
              {statusFilter === 'PENDING' && items.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black">
                  {items.length} chờ duyệt
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500">
              Hệ thống K-Means tự động phát hiện học sinh đạt mức làm chủ trên 80% ở các bài test định kỳ để đề xuất lên nhóm Nâng cao.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
            {[
              { id: 'PENDING', label: 'Chờ duyệt' },
              { id: 'APPROVED', label: 'Đã chuyển' },
              { id: 'DISMISSED', label: 'Đã bỏ qua' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  statusFilter === tab.id ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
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
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Tải lại đề xuất"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 space-y-1.5">
          <Sparkles className="w-7 h-7 text-slate-300 mx-auto" />
          <div className="font-bold text-slate-700">
            {statusFilter === 'PENDING'
              ? 'Hiện chưa có học sinh nào vượt ngưỡng 80% đang chờ duyệt nâng nhóm.'
              : 'Không có bản ghi nào trong trạng thái này.'}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((rec) => {
            const masteryPct = Math.round((rec.masteryScore || 0) * 100);
            const chosenTarget = selectedTargets[rec.recommendationId] ?? (rec.targetClassId || '');
            const isBusy = busyId === rec.recommendationId;
            return (
              <div
                key={rec.recommendationId}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-extrabold text-sm text-slate-900">
                      <UserCheck className="w-4 h-4 text-indigo-600" />
                      {rec.studentName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[11px]">
                      Làm chủ {masteryPct}% (&gt; 80%)
                    </span>
                    {rec.domainCode && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[10px]">
                        {rec.domainCode}
                      </span>
                    )}
                  </div>
                  <div className="text-slate-600 flex items-center gap-1.5 flex-wrap">
                    <span>Lớp hiện tại: <strong className="text-slate-800">{rec.currentClassName}</strong></span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Đề xuất sang: <strong className="text-indigo-700">{rec.targetClassName || 'Chọn lớp Nâng cao'}</strong></span>
                  </div>
                  <p className="text-[11px] text-slate-500">{rec.reason}</p>
                </div>

                {rec.status === 'PENDING' ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={chosenTarget}
                      onChange={(e) => setSelectedTargets((prev) => ({ ...prev, [rec.recommendationId]: e.target.value }))}
                      className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 max-w-xs"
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
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Bỏ qua
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleReview(rec, 'APPROVED')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Duyệt lên Nâng cao
                    </button>
                  </div>
                ) : (
                  <span className={`px-3 py-1 rounded-full font-extrabold text-[11px] shrink-0 ${
                    rec.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {rec.status === 'APPROVED' ? 'Đã duyệt chuyển lớp' : 'Đã bỏ qua'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

