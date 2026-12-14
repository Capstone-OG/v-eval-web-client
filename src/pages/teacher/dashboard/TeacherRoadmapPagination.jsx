import { ChevronLeft, ChevronRight } from 'lucide-react';

function getPaginationTokens(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const tokens = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) tokens.push(`ellipsis-${i}`);
    tokens.push(sorted[i]);
  }
  return tokens;
}

export default function TeacherRoadmapPagination({ currentPage, totalPages, startIdx, endIdx, totalItems, unitLabel, onChange, ariaLabel }) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label={ariaLabel}
      className="shrink-0 px-5 py-3 border-t-2 border-slate-200 bg-slate-50/85 flex flex-wrap items-center justify-between gap-3"
    >
      <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
        Hiển thị <strong className="font-extrabold text-slate-950">{startIdx + 1}–{endIdx}</strong> / {totalItems} {unitLabel}
      </span>

      <div className="inline-flex max-w-full items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onChange(currentPage - 1)}
          aria-label="Trang trước"
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl border-2 border-slate-300/90 bg-white text-slate-700 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {getPaginationTokens(currentPage, totalPages).map((token) =>
          typeof token === 'string' ? (
            <span key={token} className="w-7 text-center text-xs font-bold text-slate-500 select-none">
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              aria-current={token === currentPage ? 'page' : undefined}
              onClick={() => onChange(token)}
              className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums transition-all cursor-pointer ${
                token === currentPage
                  ? 'border-blue-700 bg-blue-700 text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.45)]'
                  : 'border-slate-300/90 bg-white text-slate-700 hover:border-blue-500 hover:text-blue-700'
              }`}
            >
              {token}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onChange(currentPage + 1)}
          aria-label="Trang sau"
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl border-2 border-slate-300/90 bg-white text-slate-700 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-700 shadow-[0_3px_8px_-3px_rgba(15,23,42,0.10)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

