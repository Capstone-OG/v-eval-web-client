import React, { useMemo } from 'react';
import { Atom, BookOpen, Calculator, Globe, Layers } from 'lucide-react';
import { DIAGNOSTIC_DOMAINS, resolveDiagnosticDomain } from '../../../utils/diagnosticDomains.js';

const DOMAIN_BADGE_MAP = {
  DOM_LANG: {
    label: 'Sử dụng ngôn ngữ',
    icon: BookOpen,
    iconBox: 'bg-blue-50 text-blue-600 border-blue-200/80',
  },
  DOM_MATH: {
    label: 'Toán học & Tư duy logic',
    icon: Calculator,
    iconBox: 'bg-violet-50 text-violet-600 border-violet-200/80',
  },
  DOM_NAT_SCI: {
    label: 'Khoa học tự nhiên',
    icon: Atom,
    iconBox: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
  },
  DOM_SOC_SCI: {
    label: 'Khoa học xã hội',
    icon: Globe,
    iconBox: 'bg-amber-50 text-amber-600 border-amber-200/80',
  },
  UNKNOWN: {
    label: 'Chưa phân miền',
    icon: Layers,
    iconBox: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

function getSubjectTone(subj, pct) {
  if (subj.isWeak || pct < 50) {
    return {
      bar: 'bg-rose-500',
      track: 'bg-rose-100',
      pctText: 'text-rose-700',
      statusBg: 'bg-rose-50 text-rose-700 border-rose-200',
      statusLabel: subj.isWeak ? 'Ưu tiên PLAR' : 'Cần củng cố',
      rowTint: 'hover:bg-rose-50/30',
    };
  }
  if (pct < 80) {
    return {
      bar: 'bg-amber-500',
      track: 'bg-amber-100',
      pctText: 'text-amber-700',
      statusBg: 'bg-amber-50 text-amber-800 border-amber-200',
      statusLabel: subj.isWeak ? 'Ưu tiên PLAR' : 'Đạt chuẩn · Cần nâng',
      rowTint: 'hover:bg-amber-50/25',
    };
  }
  return {
    bar: 'bg-emerald-500',
    track: 'bg-emerald-100',
    pctText: 'text-emerald-700',
    statusBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    statusLabel: 'Đạt chuẩn',
    rowTint: 'hover:bg-emerald-50/25',
  };
}

export default function DiagnosticSubjectMapCard({ subjectBreakdowns = [] }) {
  const sortedSubjects = useMemo(() => {
    if (!Array.isArray(subjectBreakdowns)) return [];
    return [...subjectBreakdowns].sort(
      (a, b) => Number(a.accuracyPercentage ?? 0) - Number(b.accuracyPercentage ?? 0)
    );
  }, [subjectBreakdowns]);

  if (sortedSubjects.length === 0) return null;

  const priorityCount = sortedSubjects.filter(
    (s) => s.isWeak || Math.round(Number(s.accuracyPercentage ?? 0)) < 75
  ).length;

  return (
    <section className="overflow-hidden bg-white border-[3px] border-slate-300/90 rounded-3xl shadow-[0_18px_40px_-10px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.08)] text-slate-900">
      {/* Clean Section Header */}
      <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight">
                Bản đồ năng lực chi tiết theo môn học
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-xs font-bold">
                Chuẩn GDPT 2018
              </span>
            </div>
            <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-slate-500">
              So sánh trực quan độ chính xác từng môn xuất hiện trong đề thi (sắp xếp môn cần chú ý lên đầu).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-bold">
            {sortedSubjects.length} môn đánh giá
          </span>
          {priorityCount > 0 && (
            <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              {priorityCount} môn cần chú ý
            </span>
          )}
        </div>
      </div>

      {/* Aligned Subject Rows */}
      <div className="p-5 sm:p-7">
        <div className="rounded-2xl border-[3px] border-slate-300/90 divide-y divide-slate-200/80 overflow-hidden bg-white shadow-[0_10px_24px_-6px_rgba(0,0,0,0.11),0_4px_10px_-2px_rgba(0,0,0,0.06)]">
        {sortedSubjects.map((subj) => {
          const pct = Math.max(0, Math.min(100, Math.round(Number(subj.accuracyPercentage ?? 0))));
          const domainCode =
            resolveDiagnosticDomain({
              subjectName: subj.subjectName,
              domainName: subj.domainName,
              domainCode: subj.domainCode,
            }) || 'UNKNOWN';
          const domainInfo = DOMAIN_BADGE_MAP[domainCode] || DOMAIN_BADGE_MAP.UNKNOWN;
          const domainLabel =
            DIAGNOSTIC_DOMAINS.find((d) => d.code === domainCode)?.name || domainInfo.label;
          const DomainIcon = domainInfo.icon;
          const tone = getSubjectTone(subj, pct);

          return (
            <div
              key={subj.subjectName}
              className={`px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${tone.rowTint}`}
            >
              {/* Left: Icon + Subject & Domain */}
              <div className="flex items-center gap-3 min-w-0 md:w-[38%]">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${domainInfo.iconBox}`}
                >
                  <DomainIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-sm text-slate-900 truncate">
                    {subj.subjectName}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 truncate">
                    {domainLabel}
                  </div>
                </div>
              </div>

              {/* Middle: Question Ratio + Aligned Progress Bar */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className="text-xs font-semibold text-slate-600 tabular-nums w-24 shrink-0">
                  Đúng {subj.correctCount}/{subj.totalQuestions} câu
                </span>
                <div className={`flex-1 h-2.5 rounded-full overflow-hidden ${tone.track}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
                <span className={`w-11 text-right text-sm font-black tabular-nums shrink-0 ${tone.pctText}`}>
                  {pct}%
                </span>
              </div>

              {/* Right: Status Pill */}
              <div className="flex justify-end md:w-36 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold whitespace-nowrap ${tone.statusBg}`}
                >
                  {tone.statusLabel}
                </span>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </section>
  );
}
