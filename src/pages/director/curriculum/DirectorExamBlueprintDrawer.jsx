import React from 'react';
import {
  X,
  Compass,
  Sparkles,
  Layers,
  Target,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';

/**
 * Interactive Exam Blueprint Specification Matrix Modal
 * Shows real-time coverage across Competency Domains, Chapters, and Bloom levels.
 */
export default function DirectorExamBlueprintDrawer({
  isOpen,
  examTitle = '',
  blueprint,
  classifyingAi = false,
  onRunAutoMap,
  onRunAiClassify,
  onClose
}) {
  if (!isOpen || !blueprint) return null;

  const {
    totalQuestions,
    mappedCount,
    unmappedCount,
    highConfidenceCount,
    coveragePercent,
    byDomain,
    byChapter,
    byBloom
  } = blueprint;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-white border-2 border-slate-300/90 shadow-[0_24px_56px_-12px_rgba(15,23,42,0.32)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b-2 border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-[0_4px_10px_-2px_rgba(37,99,235,0.45)] shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                Ma trận đặc tả khung năng lực
              </h2>
              <p className="text-xs text-slate-500 truncate">{examTitle || 'Đề thi hiện tại'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onRunAutoMap && (
              <button
                type="button"
                disabled={classifyingAi}
                onClick={onRunAutoMap}
                className="px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                <span>Khớp nhanh lại</span>
              </button>
            )}

            {onRunAiClassify && (
              <button
                type="button"
                disabled={classifyingAi}
                onClick={onRunAiClassify}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
              >
                {classifyingAi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{classifyingAi ? 'AI đang phân loại...' : 'AI Phân Loại Sâu'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-2 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/40">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border-2 border-slate-200 bg-white shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Đã nhận diện Node</span>
              </div>
              <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">
                {mappedCount}/{totalQuestions}
                <span className="ml-1.5 text-xs font-bold text-blue-600">({coveragePercent}%)</span>
              </div>
            </div>

            <div className="rounded-xl border-2 border-slate-200 bg-white shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-blue-600" />
                <span>Miền năng lực</span>
              </div>
              <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">{byDomain.length}</div>
            </div>

            <div className="rounded-xl border-2 border-slate-200 bg-white shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Chương phủ sóng</span>
              </div>
              <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">{byChapter.length}</div>
            </div>

            <div className="rounded-xl border-2 border-slate-200 bg-white shadow-[0_4px_12px_-4px_rgba(71,85,105,0.14)] p-3.5">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                <span>Chưa gắn / Tin cậy</span>
              </div>
              <div className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums">
                {unmappedCount}
                <span className="ml-1.5 text-xs font-semibold text-slate-500">· {highConfidenceCount} chắc chắn</span>
              </div>
            </div>
          </div>

          {/* Domain & Bloom Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* By Domain */}
            <div className="rounded-2xl border-2 border-slate-200 bg-white shadow-[0_6px_16px_-4px_rgba(71,85,105,0.14)] p-4 sm:p-5 space-y-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Phân bổ theo miền năng lực
              </h3>
              {byDomain.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">Chưa có câu hỏi nào gắn Miền năng lực.</div>
              ) : (
                <div className="space-y-3">
                  {byDomain.map((d) => (
                    <div key={d.domainName} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 truncate pr-2">{d.domainName}</span>
                        <span className="font-bold text-blue-600 tabular-nums shrink-0">
                          {d.count} câu ({d.percent}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${Math.max(d.percent, 3)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* By Bloom */}
            <div className="rounded-2xl border-2 border-slate-200 bg-white shadow-[0_6px_16px_-4px_rgba(71,85,105,0.14)] p-4 sm:p-5 space-y-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Phân bổ thang nhận thức Bloom (L1 – L6)
              </h3>
              <div className="space-y-2.5">
                {byBloom.map((b) => (
                  <div key={b.level} className="flex items-center gap-2.5 text-xs">
                    <span className="w-28 font-semibold text-slate-600 shrink-0">{b.label}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${b.count > 0 ? Math.max(b.percent, 4) : 0}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-semibold text-slate-700 tabular-nums shrink-0">
                      {b.count} ({b.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
