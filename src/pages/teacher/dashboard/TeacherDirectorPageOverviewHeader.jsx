import React from 'react';

const ACCENT_ICON_TONES = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200/90',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/90',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/90',
  teal: 'bg-teal-50 text-teal-700 border-teal-200/90'
};

const SURFACE_WASH_TONES = {
  blue: 'from-white via-white to-blue-50/50',
  sky: 'from-white via-white to-sky-50/55',
  emerald: 'from-white via-white to-emerald-50/50',
  teal: 'from-white via-white to-teal-50/50'
};

const METRIC_TONES = {
  neutral: 'text-slate-900',
  blue: 'text-blue-700',
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-orange-800'
};

/**
 * Architectural Split-Panel Overview Header shared across Academic Director pages.
 * Replaces heavy dark blue/indigo gradient hero boxes with a crisp, light-executive Operate surface
 * harmonized with V-Eval's Royal Blue & Emerald/Teal shell.
 */
export default function TeacherDirectorPageOverviewHeader({
  accent = 'blue',
  title,
  subtitle,
  statusTag = null,
  metrics = [],
  actions = null,
  aside = null
}) {
  return (
    <header
      className={`rounded-2xl bg-gradient-to-br ${
        SURFACE_WASH_TONES[accent] || SURFACE_WASH_TONES.blue
      } border border-slate-200/90 p-5 sm:p-6`}
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
        {/* Left: Title, Subtitle, Inline Metrics & Actions */}
        <div className="min-w-0 flex-1 space-y-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-slate-900 leading-snug">
                {title}
              </h1>
              {statusTag}
            </div>
            {subtitle && (
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>

          {/* Crisp Inline Metric Strip */}
          {metrics.length > 0 && (
            <div className="flex flex-wrap items-center gap-y-2 rounded-xl bg-white/90 border border-slate-200/80 divide-x divide-slate-200 w-fit max-w-full">
              {metrics.map((m, idx) => (
                <div key={m.label || idx} className="px-3.5 py-2 flex items-baseline gap-2">
                  <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                    {m.label}
                  </span>
                  <strong
                    className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                      METRIC_TONES[m.tone] || METRIC_TONES.neutral
                    }`}
                  >
                    {m.value}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          {actions && (
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              {actions}
            </div>
          )}
        </div>

        {/* Right: Structured Control / Status Dock */}
        {aside && (
          <div className="w-full lg:w-80 xl:w-[340px] shrink-0 rounded-xl bg-slate-50/90 border border-slate-200 p-4 space-y-3">
            {aside}
          </div>
        )}
      </div>
    </header>
  );
}
