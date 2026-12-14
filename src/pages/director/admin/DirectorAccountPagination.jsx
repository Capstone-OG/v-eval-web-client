import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function DirectorAccountPagination({ page, pageCount, disabled, onChange }) {
  const numbers = pageCount <= 7
    ? Array.from({ length: pageCount }, (_, index) => index + 1)
    : [...new Set([1, page - 1, page, page + 1, pageCount])]
      .filter(number => number >= 1 && number <= pageCount).sort((a, b) => a - b);
  const items = numbers.flatMap((number, index) => {
    const previous = numbers[index - 1];
    if (!previous || number - previous === 1) return [number];
    return number - previous === 2 ? [previous + 1, number] : [`gap-${number}`, number];
  });
  const arrowClass = 'inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-30';
  return (
    <nav aria-label="Phân trang tài khoản" className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
      <button type="button" aria-label="Trang trước" title="Trang trước" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)} className={arrowClass}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      {items.map(item => typeof item === 'string' ? (
        <span key={item} aria-hidden="true" className="flex h-10 w-7 items-center justify-center text-slate-400">…</span>
      ) : (
        <button key={item} type="button" aria-label={`Trang ${item}`} aria-current={item === page ? 'page' : undefined} disabled={disabled} onClick={() => onChange(item)} className={`inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-2 text-sm font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-40 ${item === page ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25' : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'}`}>
          {item}
        </button>
      ))}
      <button type="button" aria-label="Trang sau" title="Trang sau" disabled={disabled || page >= pageCount} onClick={() => onChange(page + 1)} className={arrowClass}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
