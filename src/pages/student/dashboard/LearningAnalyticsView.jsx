import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import {
  RefreshCw,
  ArrowRight,
  Check
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import ScorePredictionPanel from './ScorePredictionPanel';
import StudentSummaryCards from './StudentSummaryCards';
import StudentEarlyWarningsCard from './StudentEarlyWarningsCard';
import {
  NotebookBinderHoles,
  PaperclipDoodle,
  Pencil2BDoodle,
  PencilSquiggle,
  WashiTape
} from '../../../components/student/StationeryDoodles';

const SHORT_DOMAIN_LABELS = {
  DOM_LANG: 'Ngôn ngữ (Việt - Anh)',
  DOM_MATH: 'Toán & Tư duy Logic',
  DOM_NAT_SCI: 'Khoa học Tự nhiên',
  DOM_SOC_SCI: 'Khoa học Xã hội'
};

const WEEKDAY_VN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function formatFriendlyExamTitle(rawTitle) {
  const title = String(rawTitle || '').trim();
  if (!title) return 'Bài luyện tập ĐGNL';
  if (/ZPD\s*&\s*BKT|Phiếu Luyện Tập Thích Ứng/i.test(title)) {
    return 'Bài luyện tập chuyên đề';
  }
  return title
    .replace(/\s*\(Flow\s*\d+\)/gi, '')
    .replace(/\s*\(Core Flow\s*\d+\)/gi, '')
    .replace(/\bIRT\s*2PL\b/gi, '')
    .replace(/\bZPD\b/gi, '')
    .replace(/\bBKT\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function LearningAnalyticsView({
  currentUser,
  activeRole = 'student',
  initialData = null,
  onStartDiagnostic,
  onOpenRoadmap,
  onOpenPrescriptionInDag,
  onOpenPlarNode,
  onOpenZPD,
  onOpenHistory,
  onOpenMistakesSM2,
  onOpenAiTutor,
  onNavigateRoleDashboard
}) {
  const [dashboard, setDashboard] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [analyticsSubTab, setAnalyticsSubTab] = useState('flow5');

  const loadAnalytics = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading((prev) => prev && !dashboard);
      try {
        const res = await practiceService.getStudentDashboard(currentUser?.id);
        setDashboard(res);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentUser?.id]
  );

  useEffect(() => {
    loadAnalytics(false);
  }, [loadAnalytics]);

  useEffect(() => {
    if (initialData) {
      setDashboard(initialData);
      setLoading(false);
    }
  }, [initialData]);

  useEffect(() => {
    const handleSubmissionUpdated = () => {
      loadAnalytics(true);
    };
    window.addEventListener('veval:submission-updated', handleSubmissionUpdated);
    return () => window.removeEventListener('veval:submission-updated', handleSubmissionUpdated);
  }, [loadAnalytics]);

  const rollingDaySlots = useMemo(() => {
    const today = new Date();
    const slots = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      slots.push({
        shortLabel: offset === 0 ? 'Nay' : WEEKDAY_VN[d.getDay()],
        dateLabel: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        isToday: offset === 0
      });
    }
    return slots;
  }, []);

  if (loading && !dashboard) {
    return (
      <div role="status" className="student-paper p-10 text-center">
        <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#3A352F]">
          <RefreshCw className="w-4 h-4 animate-spin text-[#4F7562]" />
          <span>Đang mở học bạ &amp; kết quả ôn luyện…</span>
        </div>
      </div>
    );
  }

  const data = dashboard || {};
  const hasHistory =
    (Array.isArray(data.recentMockExams) && data.recentMockExams.length > 0) ||
    Number(data.currentEstimatedScore || 0) > 0 ||
    practiceService.getRealUserSubmissions(currentUser?.id).length > 0;
  const isOnboarding = hasHistory ? false : Boolean(data.needsOnboarding);
  const studentDisplayName =
    currentUser?.fullName ||
    (data.fullName && data.fullName !== 'Học sinh V-Eval' ? data.fullName : '');

  const radarItems = (data.radarCompetency || []).map((item) => {
    const studentScore = Number(item.studentScore ?? 0);
    const rawTarget = item.targetScore ?? item.targetPercentage ?? null;
    const parsedTarget =
      rawTarget != null && Number.isFinite(Number(rawTarget)) && Number(rawTarget) > 0
        ? Number(rawTarget)
        : null;
    const gap = parsedTarget != null ? Number((parsedTarget - studentScore).toFixed(1)) : null;

    return {
      domainCode: item.domainCode,
      subject: SHORT_DOMAIN_LABELS[item.domainCode] || item.domainName,
      fullName: item.domainName,
      studentScore,
      targetScore: parsedTarget,
      gap
    };
  });

  const hasRadarTargets = radarItems.some((item) => item.targetScore != null);

  const streak = data.streakAnalytics || {
    currentStreak: 0,
    longestStreak: 0,
    hasStreakFreeze: false,
    isTodayCompleted: false,
    weeklyActivityDays: [false, false, false, false, false, false, false]
  };

  const mockExams = data.recentMockExams || [];

  const subTabs = [
    { id: 'flow5', label: 'Năng lực & Tiến độ' },
    { id: 'flow6', label: 'Dự báo & Bù điểm' },
    { id: 'alerts', label: 'Nhắc nhở' }
  ];

  return (
    <div className="space-y-6 max-w-[1380px] mx-auto pt-1">
      {/* Ruled Notebook Cover Header */}
      <header className="student-notebook-page p-5 sm:py-6 sm:pl-16 sm:pr-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <NotebookBinderHoles count={2} className="absolute left-3 top-5 bottom-5" />
        <Pencil2BDoodle className="hidden lg:block w-32 h-8 absolute -top-4 right-36 -rotate-2 pointer-events-none" />

        <div className="min-w-0">
          <h1 className="font-handwriting-bold text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#3A352F]">
            Học bạ &amp; Báo cáo học tập
          </h1>
          <PencilSquiggle color="#4F7562" className="w-36 h-2.5 mt-0.5" />
          <p className="mt-1.5 text-sm text-[#5C5449]">
            {studentDisplayName
              ? `Tổng hợp năng lực 4 lĩnh vực ĐGNL, dự báo điểm thi và bài làm gần đây của ${studentDisplayName}.`
              : 'Tổng hợp năng lực 4 lĩnh vực ĐGNL, dự báo điểm thi và bài làm gần đây.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {activeRole !== 'student' && onNavigateRoleDashboard && (
            <button
              type="button"
              onClick={onNavigateRoleDashboard}
              className="student-btn-yellow px-3.5 py-2 text-xs font-extrabold cursor-pointer"
            >
              Về bảng theo dõi lớp
            </button>
          )}

          <button
            type="button"
            onClick={() => loadAnalytics(true)}
            disabled={refreshing}
            className="student-btn-paper inline-flex items-center gap-1.5 px-3.5 py-2 disabled:opacity-60 text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#4F7562] ${refreshing ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      {/* Onboarding Empty State */}
      {isOnboarding ? (
        <section className="student-sticky-note p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 -rotate-[0.4deg]">
          <WashiTape tone="peach" className="w-24 h-5 absolute -top-2.5 left-10 -rotate-2 pointer-events-none" />
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-handwriting-bold text-xl font-bold text-[#3A352F]">
              Chưa có bài kiểm tra đánh giá đầu vào
            </h2>
            <p className="text-sm text-[#4F483F] leading-relaxed">
              Hoàn thành bài kiểm tra đầu vào để đo năng lực 4 lĩnh vực ĐGNL và mở lộ trình ôn luyện riêng.
            </p>
          </div>
          {onStartDiagnostic && (
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold shrink-0 cursor-pointer"
            >
              <span>Làm bài đầu vào</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </section>
      ) : (
        <>
          {/* Tactile Folder Tab Strip */}
          <nav
            aria-label="Các mục báo cáo"
            className="student-paper-soft px-3 py-2.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 bg-[#FAF6E8]"
          >
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Phân mục học bạ">
              {subTabs.map((tab) => {
                const isActive = analyticsSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-pressed={isActive}
                    onClick={() => setAnalyticsSubTab(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-[13px] font-extrabold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7562] ${
                      isActive
                        ? 'bg-[#4F7562] text-[#FAF6EA] border-[1.5px] border-[#8A8174] shadow-[2.5px_2.5px_0_rgba(138,129,116,0.24)] -translate-y-0.5'
                        : 'bg-[#FFFDF5] text-[#4F483F] border-[1.5px] border-[#8A8174]/35 hover:border-[#9A9081] hover:bg-[#FFF3B0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {onOpenMistakesSM2 && (
              <button
                type="button"
                onClick={onOpenMistakesSM2}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold text-[#456E96] hover:bg-[#FFFDF5] transition-colors cursor-pointer"
              >
                <span>Mở sổ tay lỗi sai</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </nav>

          {analyticsSubTab === 'flow6' && (
            <ScorePredictionPanel
              studentId={currentUser?.id || currentUser?.userId}
              mode="full"
              onOpenPrescriptionInDag={onOpenPrescriptionInDag}
              onOpenPlarNode={onOpenPlarNode}
              onOpenAiTutorWithContext={onOpenAiTutor}
            />
          )}

          {analyticsSubTab === 'alerts' && (
            <StudentEarlyWarningsCard studentId={currentUser?.id || currentUser?.userId} />
          )}

          {analyticsSubTab === 'flow5' && (
            <div className="space-y-6">
              <StudentSummaryCards data={data} currentUser={currentUser} />

              {/* 2-Column Stationery Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 cols: Graph-Paper Radar Sheet */}
                <section className="lg:col-span-7 student-paper-grid p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-dashed border-[#E0D8C8]">
                      <div>
                        <h2 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#3A352F]">
                          Đồ thị năng lực 4 lĩnh vực ĐGNL
                        </h2>
                        <p className="text-xs text-[#6E665B] mt-0.5">
                          Vẽ trên giấy kẻ ô từ kết quả làm bài thực tế.
                        </p>
                      </div>
                      {onOpenRoadmap && (
                        <button
                          type="button"
                          onClick={onOpenRoadmap}
                          className="student-btn-paper inline-flex items-center gap-1 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                        >
                          <span>Xem lộ trình</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {radarItems.length === 0 ? (
                      <div className="py-12 text-center text-sm font-semibold text-[#6E665B]">
                        Chưa có dữ liệu điểm thành phần 4 lĩnh vực.
                      </div>
                    ) : (
                      <div className="h-72 sm:h-80 w-full mt-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarItems}>
                            <PolarGrid stroke="#8A8174" strokeOpacity={0.32} />
                            <PolarAngleAxis
                              dataKey="subject"
                              tick={{ fill: '#3A352F', fontSize: 11, fontWeight: 700 }}
                            />
                            <PolarRadiusAxis
                              angle={30}
                              domain={[0, 100]}
                              tick={{ fill: '#6E665B', fontSize: 10 }}
                            />
                            <Radar
                              name="Hiện tại (%)"
                              dataKey="studentScore"
                              stroke="#456E96"
                              strokeWidth={2.2}
                              fill="#456E96"
                              fillOpacity={0.2}
                            />
                            {hasRadarTargets && (
                              <Radar
                                name="Mục tiêu (%)"
                                dataKey="targetScore"
                                stroke="#B85B54"
                                strokeWidth={2}
                                strokeDasharray="5 4"
                                fill="#D8C276"
                                fillOpacity={0.1}
                              />
                            )}
                            <Tooltip
                              formatter={(val, name) => [`${val}%`, name]}
                              contentStyle={{
                                backgroundColor: '#FFFFFF',
                                borderRadius: '12px',
                                border: '1.5px solid #8A8174',
                                boxShadow: '2.5px 2.5px 0px rgba(138,129,116,0.22)',
                                fontSize: '12px',
                                fontWeight: 700,
                                color: '#3A352F'
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 800 }} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  {/* Dashed Ledger Breakdown */}
                  {radarItems.length > 0 && (
                    <div className="mt-4 pt-4 border-t-2 border-dashed border-[#E0D8C8] divide-y-2 divide-dashed divide-[#E6DFD0]">
                      {radarItems.map((dom) => {
                        const needsBoost = dom.gap != null && dom.gap > 5;
                        const isMet = dom.gap != null && dom.gap <= 5;
                        return (
                          <div
                            key={dom.domainCode}
                            className="py-2.5 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-extrabold text-[#3A352F] truncate">
                                {dom.subject}
                              </div>
                              <div className="text-xs text-[#6E665B] tabular-nums">
                                Hiện tại <strong className="text-[#456E96] font-semibold tabular-nums">{dom.studentScore}%</strong>
                                {dom.targetScore != null && (
                                  <> · Mục tiêu <strong className="text-[#3A352F] font-semibold tabular-nums">{dom.targetScore}%</strong></>
                                )}
                              </div>
                            </div>

                            {needsBoost && onOpenZPD ? (
                              <button
                                type="button"
                                onClick={onOpenZPD}
                                className="student-btn-yellow px-3 py-1 text-xs font-extrabold tabular-nums shrink-0 cursor-pointer"
                              >
                                Ôn thêm +{dom.gap}%
                              </button>
                            ) : isMet ? (
                              <span className="student-stamp text-[11px] text-[#4F7562] shrink-0">
                                ĐẠT MỤC TIÊU
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Right 5 cols: 7-Day Pen-Checked Sheet + Paperclipped Recent Exams */}
                <div className="lg:col-span-5 space-y-6">
                  {/* 7-Day Study Habit Sheet */}
                  <section className="student-paper p-5 space-y-4 rotate-[0.4deg] hover:rotate-0 transition-transform">
                    <WashiTape tone="cream" className="w-20 h-5 absolute -top-2.5 right-6 rotate-2 pointer-events-none" />

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#3A352F]">
                          Chuyên cần 7 ngày qua
                        </h3>
                        <p className="text-xs text-[#6E665B] mt-0.5">
                          Ghi nhận mỗi ngày hoàn thành bài tập hoặc kiểm tra.
                        </p>
                      </div>
                      <span
                        className={`student-stamp text-[11px] shrink-0 ${
                          streak.isTodayCompleted ? 'text-[#4F7562]' : 'text-[#B45309]'
                        }`}
                      >
                        {streak.isTodayCompleted ? 'ĐÃ HỌC HÔM NAY' : 'CHƯA HỌC'}
                      </span>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {rollingDaySlots.map((slot, idx) => {
                        const active = Boolean(streak.weeklyActivityDays?.[idx]);
                        return (
                          <div
                            key={slot.dateLabel}
                            title={`${slot.shortLabel} (${slot.dateLabel})`}
                            className={`py-2 px-1 rounded-xl border-2 text-center flex flex-col items-center gap-1.5 ${
                              active
                                ? 'border-[#9A9081] bg-[#F8EDA8] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                                : slot.isToday
                                  ? 'border-[#456E96] bg-[#EFF4F9]'
                                  : 'border-[#D2C9B8] bg-[#FCF9EE]'
                            }`}
                          >
                            <span className="text-[11px] font-extrabold text-[#3A352F]">
                              {slot.shortLabel}
                            </span>
                            <span
                              className={`w-6 h-6 rounded-md flex items-center justify-center ${
                                active
                                  ? 'bg-[#4F7562] text-[#FAF6EA]'
                                  : 'border border-dashed border-[#C0B6A4] bg-[#FFFDF5] text-transparent'
                              }`}
                              aria-label={active ? 'Đã học' : 'Chưa học'}
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            </span>
                            <span className="text-[11px] font-semibold text-[#5C5449] tabular-nums">
                              {slot.dateLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-3 border-t-2 border-dashed border-[#E0D8C8] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="text-[#5C5449] font-medium">
                        {streak.hasStreakFreeze
                          ? 'Có 1 lượt bảo vệ chuỗi ngày học.'
                          : 'Học đều 7 ngày liên tiếp để nhận lượt giữ chuỗi.'}
                      </span>
                      {onOpenZPD && (
                        <button
                          type="button"
                          onClick={onOpenZPD}
                          className="student-btn-primary px-3.5 py-1.5 font-extrabold text-xs shrink-0 cursor-pointer"
                        >
                          Luyện tập ngay
                        </button>
                      )}
                    </div>
                  </section>

                  {/* Recent Exams Sheet with Paperclip */}
                  <section className="student-paper p-5 pt-6 space-y-4">
                    <PaperclipDoodle className="w-6 h-11 absolute -top-3.5 left-5 pointer-events-none" />

                    <div className="flex items-center justify-between gap-2 pb-3 pl-7 border-b-2 border-dashed border-[#E0D8C8]">
                      <h3 className="text-sm font-semibold text-[#3A352F]">
                        Bài làm gần đây
                      </h3>
                      {onOpenHistory && (
                        <button
                          type="button"
                          onClick={onOpenHistory}
                          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#456E96] hover:underline cursor-pointer"
                        >
                          <span>Xem tất cả</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {mockExams.length === 0 ? (
                      <div className="py-6 text-center space-y-3">
                        <p className="text-xs font-semibold text-[#6E665B]">
                          Chưa có bài kiểm tra hay luyện tập nào.
                        </p>
                        {onStartDiagnostic && (
                          <button
                            type="button"
                            onClick={onStartDiagnostic}
                            className="student-btn-primary px-4 py-2 text-xs font-extrabold cursor-pointer"
                          >
                            Làm bài kiểm tra ngay
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y-2 divide-dashed divide-[#E6DFD0]">
                        {mockExams.map((exam) => {
                          const accPct =
                            exam.totalQuestions > 0
                              ? Math.round((exam.totalCorrect / exam.totalQuestions) * 100)
                              : 0;
                          const completedDate = exam.completedAt
                            ? new Date(exam.completedAt).toLocaleDateString('vi-VN')
                            : '';

                          return (
                            <div
                              key={exam.submissionId}
                              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-extrabold text-[#3A352F] truncate">
                                  {formatFriendlyExamTitle(exam.examTitle)}
                                </div>
                                <div className="text-xs text-[#6E665B] mt-0.5 tabular-nums">
                                  Đúng {exam.totalCorrect}/{exam.totalQuestions} câu ({accPct}%)
                                  {completedDate ? ` · ${completedDate}` : ''}
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="text-sm font-bold text-[#456E96] tabular-nums">
                                  {exam.score} điểm
                                </div>
                                {onOpenHistory && (
                                  <button
                                    type="button"
                                    onClick={onOpenHistory}
                                    className="text-xs font-extrabold text-[#4F7562] hover:underline cursor-pointer"
                                  >
                                    Xem đáp án
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {onOpenAiTutor && (
                      <div className="pt-3 border-t-2 border-dashed border-[#E0D8C8]">
                        <button
                          type="button"
                          onClick={() => onOpenAiTutor(null)}
                          className="student-btn-yellow w-full py-2.5 px-4 text-xs font-extrabold cursor-pointer"
                        >
                          Hỏi Gia sư AI các câu hay sai
                        </button>
                      </div>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
