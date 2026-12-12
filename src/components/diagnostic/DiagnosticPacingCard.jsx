import React from 'react';
import { AlertTriangle, CheckSquare, Clock, Gauge, Zap } from 'lucide-react';

function formatClock(secs = 0) {
  const safe = Math.max(0, Math.round(Number(secs) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DiagnosticPacingCard({ pacing = {} }) {
  const totalTimeSpent = Number(pacing?.totalTimeSpent || 0);
  const avgTimePerQ = Number(pacing?.avgTimePerQ || 0);
  const fastCount = Number(pacing?.fastCount || 0);
  const normalCount = Number(pacing?.normalCount || 0);
  const slowCount = Number(pacing?.slowCount || 0);
  const totalEvaluated = Math.max(1, fastCount + normalCount + slowCount);
  const budgetPct = Math.min(100, Math.round((totalTimeSpent / (45 * 60)) * 100));

  const cards = [
    {
      label: 'Thời gian trung bình',
      value: avgTimePerQ,
      unit: 's / câu',
      note: 'Chuẩn V-ACT: 90s / câu',
      icon: Clock,
      iconBox: 'bg-slate-100 text-slate-700',
      bar: 'bg-slate-800',
      barPct: Math.min(100, Math.round((avgTimePerQ / 90) * 100)),
    },
    {
      label: 'Phản xạ nhanh (<25s)',
      value: fastCount,
      unit: 'câu',
      note: 'Xử lý gọn các câu quen thuộc',
      icon: Zap,
      iconBox: 'bg-emerald-50 text-emerald-600',
      bar: 'bg-emerald-500',
      barPct: Math.round((fastCount / totalEvaluated) * 100),
    },
    {
      label: 'Chuẩn nhịp độ (25–90s)',
      value: normalCount,
      unit: 'câu',
      note: 'Tốc độ ổn định, đọc kỹ đề',
      icon: CheckSquare,
      iconBox: 'bg-indigo-50 text-indigo-600',
      bar: 'bg-indigo-500',
      barPct: Math.round((normalCount / totalEvaluated) * 100),
    },
    {
      label: 'Tốn thời gian (>90s)',
      value: slowCount,
      unit: 'câu',
      note: slowCount > 4 ? 'Cần cải thiện tốc độ câu khó' : 'Phân bổ thời gian an toàn',
      icon: AlertTriangle,
      iconBox: 'bg-amber-50 text-amber-600',
      bar: 'bg-amber-500',
      barPct: Math.round((slowCount / totalEvaluated) * 100),
    },
  ];

  return (
    <section className="overflow-hidden rounded-3xl border-[3px] border-slate-300/90 bg-white shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] text-slate-900">
      {/* Clean Header */}
      <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight">
              Phân tích tốc độ & chiến thuật làm bài
            </h3>
            <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-slate-500">
              Đối chiếu nhịp độ làm bài thực tế với quỹ thời gian chuẩn 45 phút (90 giây / câu).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-slate-50 border-[3px] border-slate-300/85 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.08)] shrink-0">
          <div className="text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tổng thời gian
            </span>
            <span className="text-sm font-black font-mono text-slate-900 tabular-nums">
              {formatClock(totalTimeSpent)}{' '}
              <span className="text-xs font-semibold text-slate-400">/ 45:00</span>
            </span>
          </div>
          <div className="w-14 h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-slate-800 transition-all"
              style={{ width: `${Math.max(4, budgetPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4 Elevated Metric Cards */}
      <div className="p-5 sm:p-7">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map(({ label, value, unit, note, icon: Icon, iconBox, bar, barPct }) => (
            <div
              key={label}
              className="rounded-2xl border-[3px] border-slate-300/90 bg-white p-4 shadow-[0_12px_28px_-5px_rgba(0,0,0,0.13),0_4px_10px_-2px_rgba(0,0,0,0.07)] hover:shadow-[0_16px_32px_-5px_rgba(0,0,0,0.18)] hover:border-slate-400/90 transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 leading-snug">{label}</span>
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconBox}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>

              <div className="text-2xl font-black text-slate-900 tabular-nums leading-none">
                {value}
                <span className="ml-1 text-xs font-semibold text-slate-500">{unit}</span>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar}`}
                    style={{ width: `${value > 0 ? Math.max(5, barPct) : 0}%` }}
                  />
                </div>
                <p className="text-[11px] font-medium text-slate-500">{note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
