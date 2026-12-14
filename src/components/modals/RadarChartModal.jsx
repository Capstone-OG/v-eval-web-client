import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts';
import { X, Award, GitFork, Sparkles, ArrowRight } from 'lucide-react';

const SHORT_DOMAIN_LABELS = {
  DOM_LANG: 'Ngôn ngữ',
  DOM_MATH: 'Toán & Logic',
  DOM_NAT_SCI: 'KH Tự nhiên',
  DOM_SOC_SCI: 'KH Xã hội'
};

export default function RadarChartModal({ isOpen, onClose, studentDashboard, onOpenFullAnalytics }) {
  if (!isOpen) return null;

  const radarData =
    studentDashboard?.radarCompetency?.length > 0
      ? studentDashboard.radarCompetency.map((item) => ({
          subject: SHORT_DOMAIN_LABELS[item.domainCode] || item.domainName,
          score: Number(item.studentScore || 0),
          target: Number(item.targetScore || 80)
        }))
      : [
          { subject: 'Ngôn ngữ', score: 0, target: 80 },
          { subject: 'Toán & Logic', score: 0, target: 80 },
          { subject: 'KH Tự nhiên', score: 0, target: 80 },
          { subject: 'KH Xã hội', score: 0, target: 80 }
        ];

  const roadmap = studentDashboard?.roadmapProgress || {
    completedMilestones: 0,
    totalMilestones: 0,
    progressPercentage: 0,
    currentMilestoneTitle: 'Chưa khởi tạo lộ trình'
  };

  const domainPastels = [
    'bg-[#EEF6FD] border-[#BFD9F2] text-[#225684]',
    'bg-[#FFF2EB] border-[#F0C8BA] text-[#9A3F34]',
    'bg-[#ECF6F0] border-[#A7D4BC] text-[#225C41]',
    'bg-[#FFF8DD] border-[#E6D292] text-[#7A5316]'
  ];

  return (
    <div data-portal="student" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#332E28]/50 backdrop-blur-xs animate-fade-in font-sans">
      <div className="relative w-[min(95vw,980px)] max-h-[88dvh] bg-[#FFFDF8] rounded-2xl shadow-2xl border-[1.5px] border-[#C9BFAE] overflow-hidden flex flex-col text-[#332E28]">
        {/* Pastel Paper Header */}
        <div className="shrink-0 px-6 py-4 border-b border-dashed border-[#DDD4C2] bg-[#FAF6EC] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF6FD] border border-[#BFD9F2] flex items-center justify-center text-[#2F6FA8] shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#2F2B25] leading-snug">
                Biểu đồ năng lực 4 miền &amp; Tiến độ lộ trình
              </h2>
              <p className="text-xs text-[#6B6356] font-medium">
                Đối sánh năng lực hiện tại với chuẩn mục tiêu ĐGNL ĐHQG TP.HCM
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu đồ"
            className="p-2 rounded-xl border border-[#DDD4C2] bg-white text-[#61594E] hover:text-[#2F2B25] hover:bg-[#FFF8DD] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wide Horizontal 2-Column Content */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto bg-white items-center">
          {/* Left: Radar Chart */}
          <div className="lg:col-span-7 bg-[#FFFEFA] p-4 rounded-2xl border-[1.5px] border-[#DDD4C2]">
            <div className="text-xs font-bold text-[#2F2B25] mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#2F6FA8]" />
                <span>So sánh 4 miền (Hiện tại vs Mục tiêu)</span>
              </span>
              {studentDashboard?.currentEstimatedScore && (
                <span className="px-2.5 py-0.5 rounded-lg bg-[#EEF6FD] border border-[#BFD9F2] text-[#225684] text-xs font-bold tabular-nums">
                  Dự kiến: {studentDashboard.currentEstimatedScore} / {studentDashboard.targetScore}đ
                </span>
              )}
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="78%" data={radarData}>
                  <PolarGrid stroke="#DDD4C2" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#3A352F', fontSize: 12, fontWeight: 700 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#7A7164' }} />
                  <Radar
                    name="Năng lực hiện tại (%)"
                    dataKey="score"
                    stroke="#2F6FA8"
                    strokeWidth={2.5}
                    fill="#3B7CB8"
                    fillOpacity={0.28}
                  />
                  <Radar
                    name="Chuẩn mục tiêu (%)"
                    dataKey="target"
                    stroke="#D47264"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="#F2A999"
                    fillOpacity={0.12}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right: 4 Pastel Domain Cards + Roadmap Progress */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {radarData.map((item, idx) => (
                <div
                  key={item.subject}
                  className={`p-3.5 rounded-2xl border-[1.5px] space-y-1 ${domainPastels[idx % domainPastels.length]}`}
                >
                  <div className="text-xs font-bold truncate">{item.subject}</div>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-xl font-extrabold">{item.score}%</span>
                    <span className="text-[11px] opacity-75">/ {item.target}%</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-[#ECF6F0] border-[1.5px] border-[#A7D4BC] space-y-2.5">
              <div className="text-xs font-bold text-[#1D523A] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <GitFork className="w-4 h-4 text-[#357A5A]" />
                  <span>Tiến độ lộ trình</span>
                </span>
                <span className="font-extrabold tabular-nums">
                  {roadmap.completedMilestones}/{roadmap.totalMilestones} chặng ({roadmap.progressPercentage}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-[#A7D4BC]">
                <div
                  className="student-pencil-hatch h-full rounded-full"
                  style={{ width: `${Math.min(100, roadmap.progressPercentage || 0)}%` }}
                />
              </div>
              <div className="text-xs font-semibold text-[#225C41]">
                Chặng đang học: <strong className="text-[#1D523A]">{roadmap.currentMilestoneTitle}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-3.5 border-t border-[#E3DAC9] bg-[#FAF6EC] flex items-center justify-between gap-3">
          {onOpenFullAnalytics ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullAnalytics();
              }}
              className="student-btn-paper px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Mở trang Học bạ &amp; Dự báo đầy đủ</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#357A5A]" />
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="student-btn-primary px-5 py-2 text-xs font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
