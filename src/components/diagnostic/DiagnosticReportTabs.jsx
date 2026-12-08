import { BarChart3, BookOpenCheck, Brain } from 'lucide-react';

const tabs = [
  {
    id: 'overview',
    label: 'Tổng quan',
    icon: BarChart3,
    activeBg: 'from-blue-600 to-indigo-600 shadow-blue-500/30',
    idleIcon: 'text-blue-600 bg-blue-50',
  },
  {
    id: 'answers',
    label: 'Bài làm của tôi',
    icon: BookOpenCheck,
    activeBg: 'from-indigo-600 to-violet-600 shadow-indigo-500/30',
    idleIcon: 'text-emerald-600 bg-emerald-50',
  },
  {
    id: 'analysis',
    label: 'Phân tích năng lực',
    icon: Brain,
    activeBg: 'from-violet-600 to-purple-600 shadow-violet-500/30',
    idleIcon: 'text-violet-600 bg-violet-50',
  },
];

export default function DiagnosticReportTabs({ value, onChange }) {
  return (
    <div className="sticky top-1.5 z-20 flex justify-center">
      <div className="w-full max-w-3xl rounded-2xl border border-indigo-200/90 bg-white/95 p-1.5 shadow-[0_12px_32px_-12px_rgba(79,70,229,0.28),0_2px_8px_-2px_rgba(15,23,42,0.08)] backdrop-blur-xl">
        <div
          role="tablist"
          aria-label="Báo cáo kiểm tra đầu vào"
          className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100/85 p-1"
        >
          {tabs.map(({ id, label, icon: Icon, activeBg, idleIcon }, index) => {
            const isSelected = value === id;
            return (
              <button
                key={id}
                id={`report-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`report-panel-${id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onChange(id)}
                onKeyDown={(event) => {
                  let next;
                  if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
                  if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
                  if (event.key === 'Home') next = 0;
                  if (event.key === 'End') next = tabs.length - 1;
                  if (next === undefined) return;
                  event.preventDefault();
                  onChange(tabs[next].id);
                  document.getElementById(`report-tab-${tabs[next].id}`)?.focus();
                }}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold transition-all sm:text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                  isSelected
                    ? `bg-gradient-to-r ${activeBg} text-white shadow-md`
                    : 'bg-white/75 text-slate-700 hover:bg-white hover:text-slate-950 hover:shadow-xs'
                }`}
              >
                <span
                  className={`hidden h-6 w-6 shrink-0 items-center justify-center rounded-lg min-[440px]:flex ${
                    isSelected ? 'bg-white/20 text-white' : idleIcon
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function DiagnosticReportPanel({ id, active, children }) {
  if (id !== active) return null;
  return (
    <section
      role="tabpanel"
      id={`report-panel-${id}`}
      aria-labelledby={`report-tab-${id}`}
      tabIndex={0}
      className="space-y-5 outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 rounded-2xl"
    >
      {children}
    </section>
  );
}
