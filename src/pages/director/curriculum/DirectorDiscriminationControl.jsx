import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  DISCRIMINATION_TIERS,
  DISCRIMINATION_BOUNDS,
  normalizeDiscriminationA,
  resolveDiscriminationTier,
  getDiscriminationTierMeta
} from '../../../utils/examParserUtils.js';

/**
 * Bộ chọn Hệ số phân biệt IRT (a) dùng chung:
 * - 4 mốc mặc định: 0.65 (Thấp) / 1.20 (Chuẩn) / 1.55 (Cao) / 1.85 (Rất cao)
 * - Ô nhập số tay tự do trong [0.35, 2.50]
 * - Tùy chọn hiển thị/chỉnh sửa lý do phân biệt (discriminationReason)
 */
export default function DirectorDiscriminationControl({
  value,
  tier,
  reason = '',
  disabled = false,
  compact = false,
  showReasonInput = true,
  onChange
}) {
  const numericA = normalizeDiscriminationA(value, tier);
  const currentTier = resolveDiscriminationTier(numericA, tier);
  const meta = getDiscriminationTierMeta(numericA, currentTier);

  const emitChange = (nextVal, nextTier, nextReason = reason) => {
    onChange?.({
      itemDiscriminationA: nextVal,
      discriminationTier: nextTier,
      discriminationReason: nextReason
    });
  };

  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-slate-50/70 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span className="text-[11px] font-bold text-slate-700">
            Hệ số phân biệt IRT (a)
          </span>
          <span
            title={meta.desc}
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}
          >
            {meta.shortLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[10.5px] font-semibold text-slate-500">Chỉnh tay:</span>
          <input
            type="number"
            min={DISCRIMINATION_BOUNDS.min}
            max={DISCRIMINATION_BOUNDS.max}
            step="0.05"
            disabled={disabled}
            value={numericA}
            onChange={(e) => {
              const raw = parseFloat(e.target.value);
              if (Number.isNaN(raw)) return;
              const nextVal = Math.max(
                DISCRIMINATION_BOUNDS.min,
                Math.min(DISCRIMINATION_BOUNDS.max, Math.round(raw * 100) / 100)
              );
              emitChange(nextVal, resolveDiscriminationTier(nextVal));
            }}
            onBlur={(e) => {
              const nextVal = normalizeDiscriminationA(e.target.value, currentTier);
              emitChange(nextVal, resolveDiscriminationTier(nextVal));
            }}
            aria-label="Hệ số phân biệt IRT thủ công"
            className="w-20 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-extrabold text-slate-800 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
          />
          <span className="text-[10px] text-slate-400 font-mono">
            [{DISCRIMINATION_BOUNDS.min}–{DISCRIMINATION_BOUNDS.max.toFixed(2)}]
          </span>
        </div>
      </div>

      {/* 4 Mốc chuẩn Baker */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {DISCRIMINATION_TIERS.map((t) => {
          const isSelected =
            currentTier === t.tier && Math.abs(numericA - t.value) < 0.08;
          return (
            <button
              key={t.tier}
              type="button"
              disabled={disabled}
              title={t.desc}
              onClick={() => emitChange(t.value, t.tier)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-60 ${
                isSelected
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {showReasonInput && (
        <input
          type="text"
          disabled={disabled}
          value={reason || ''}
          onChange={(e) => emitChange(numericA, currentTier, e.target.value)}
          placeholder="Lý do phân hóa / bẫy nhiễu (AI tự điền hoặc Giám đốc ghi chú)..."
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
        />
      )}
    </div>
  );
}
