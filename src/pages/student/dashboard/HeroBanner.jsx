import React, { useMemo } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { accountGreeting } from '../../../utils/accountPresentation';
import { resolveSubmissionEstimatedScore } from '../../../utils/studentScore';
import { resolveUpcomingExam } from '../../../utils/examCountdown';
import {
  NotebookBinderHoles,
  Pencil2BDoodle,
  PencilSquiggle,
  RedPenCircle,
  SpiralWireHooks
} from '../../../components/student/StationeryDoodles';

const RULER_TICKS = [0, 300, 600, 900, 1200];
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function cleanMilestoneName(raw) {
  return String(raw || '')
    .replace(/thích ứng/gi, 'trọng tâm')
    .replace(/\bDAG\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function HeroBanner({
  currentUser,
  studentDashboard,
  latestDiagnosticResult,
  academicTerms = [],
  activation = null,
  onStartMilestone,
  onOpenAdaptiveQuiz,
  onStartMockTest,
  onOpenDiagnostic
}) {
  const handleMilestoneClick = onStartMilestone || onOpenAdaptiveQuiz;
  const handleMockOrDiagnosticClick = onStartMockTest || onOpenDiagnostic;

  // Zero hardcode: only use real targetScore from backend dashboard or user profile
  const rawTarget = Number(studentDashboard?.targetScore ?? currentUser?.targetScore ?? 0);
  const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? rawTarget : null;

  const dashboardScore = Number(studentDashboard?.currentEstimatedScore ?? 0);
  const diagnosticScore = resolveSubmissionEstimatedScore(latestDiagnosticResult);
  const estimatedScore = dashboardScore > 0 ? dashboardScore : diagnosticScore;

  const hasActiveRoadmap =
    Number(studentDashboard?.roadmapProgress?.totalMilestones ?? 0) > 0 ||
    activation?.step === 'ready' ||
    Boolean(activation?.roadmapActive);
  const isOverviewLoading = studentDashboard == null && (!activation || activation.step === 'loading');

  const streakData = studentDashboard?.streakAnalytics || null;
  const currentStreak = Number(streakData?.currentStreak ?? 0);
  const weeklyActivity = Array.isArray(streakData?.weeklyActivityDays) ? streakData.weeklyActivityDays : null;

  const rawInterval = studentDashboard?.confidenceInterval;
  const validInterval =
    estimatedScore > 0 &&
    rawInterval &&
    rawInterval !== 'Chưa có dữ liệu' &&
    rawInterval !== '0 - 25'
      ? rawInterval
      : null;

  const activeMilestone = cleanMilestoneName(studentDashboard?.roadmapProgress?.currentMilestoneTitle);
  const upcomingExam = resolveUpcomingExam(academicTerms, studentDashboard, currentUser);
  const daysLeft = upcomingExam?.daysLeft ?? null;

  const todayInfo = useMemo(() => {
    const now = new Date();
    const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const days7 = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      days7.push({
        label: offset === 0 ? 'Nay' : WEEKDAY_SHORT[d.getDay()],
        dateText: `${d.getDate()}/${d.getMonth() + 1}`,
        isToday: offset === 0
      });
    }
    return { weekday, day, month, year, days7 };
  }, []);

  const estPct = estimatedScore > 0 ? Math.min(100, Math.max(0, (estimatedScore / 1200) * 100)) : null;
  const targetPct = targetScore != null ? Math.min(100, Math.max(0, (targetScore / 1200) * 100)) : null;

  const statusLine = !isOverviewLoading && estimatedScore === 0 && !hasActiveRoadmap
    ? 'Hoàn thành bài đánh giá đầu vào để xác định năng lực và mở lộ trình ôn thi riêng.'
    : activeMilestone
      ? `Chặng đang học: ${activeMilestone}`
      : validInterval
        ? `Ước lượng hiện tại ${estimatedScore}/1.200 điểm (khoảng tin cậy ${validInterval}).`
        : 'Theo dõi tiến độ ôn tập và mục tiêu kỳ thi ĐGNL ĐHQG-HCM.';

  const needsDiagnosticFirst = !isOverviewLoading && estimatedScore === 0 && !hasActiveRoadmap;

  return (
    <section aria-label="Bàn học tổng quan" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-1">
      {/* Left 8 cols: Trang vở ô ly lề đỏ + Bút chì 2B + Thước kẻ điểm số */}
      <div className="lg:col-span-8 student-notebook-page p-5 sm:pl-16 sm:pr-7 sm:py-6 flex flex-col justify-between gap-6">
        {/* 3 Binder Punch Holes on left margin */}
        <NotebookBinderHoles count={3} className="absolute left-3 top-7 bottom-7" />

        {/* Resting 2B Wooden Pencil on top-right edge */}
        <Pencil2BDoodle className="hidden md:block w-36 h-9 absolute -top-4 right-6 -rotate-3 drop-shadow-[2px_2px_0_rgba(38,34,30,0.2)] pointer-events-none" />

        <div className="space-y-3.5 relative z-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pr-0 md:pr-28">
            <div>
              <h1 className="font-handwriting-bold text-2xl sm:text-[1.85rem] font-bold tracking-tight text-[#3A352F] leading-snug">
                {accountGreeting('student', { fullName: currentUser?.fullName || studentDashboard?.fullName })}
              </h1>
              <PencilSquiggle color="#357A5A" className="w-40 h-3 -mt-0.5" />
            </div>
            <span className="text-xs font-semibold text-[#7A5416] bg-[#FFF4C2] border-[1.5px] border-[#DFBC5B] px-2.5 py-1 rounded-md -rotate-1 shadow-[1.5px_1.5px_0_rgba(200,165,70,0.22)] tabular-nums">
              {todayInfo.weekday}, {todayInfo.day}/{todayInfo.month}/{todayInfo.year}
            </span>
          </div>

          <p className="text-sm sm:text-[15px] font-medium text-[#4F483F] leading-relaxed max-w-2xl">
            {statusLine}
          </p>

          {/* Chunky Pencil-Sketch Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {needsDiagnosticFirst ? (
              <>
                <button
                  type="button"
                  onClick={handleMockOrDiagnosticClick}
                  className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold cursor-pointer"
                >
                  <span>Làm đánh giá đầu vào</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleMilestoneClick}
                  className="student-btn-paper inline-flex items-center px-4 py-2.5 text-sm font-bold cursor-pointer"
                >
                  {activation?.step === 'profile'
                    ? 'Hoàn thiện hồ sơ'
                    : activation?.step === 'payment'
                      ? 'Mở khóa lộ trình'
                      : 'Xem lộ trình học'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleMilestoneClick}
                  className="student-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold cursor-pointer"
                >
                  <span>Vào học theo lộ trình</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleMockOrDiagnosticClick}
                  className="student-btn-paper inline-flex items-center px-4 py-2.5 text-sm font-bold cursor-pointer"
                >
                  Kết quả đánh giá
                </button>
              </>
            )}
          </div>
        </div>

        {/* Thước kẻ nhựa học sinh đo điểm 0–1200 */}
        <div className="pt-4 border-t-2 border-dashed border-[#D8D0C0] space-y-2.5 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[#4F483F]">
              <span>
                Dự kiến:{' '}
                <strong className="font-bold text-[#2F6FA8] tabular-nums">
                  {estimatedScore > 0 ? `${estimatedScore}` : '—'}
                </strong>
                <span className="text-[#6E665B]"> / 1.200</span>
              </span>
              <span>
                Mục tiêu:{' '}
                <strong className="font-bold text-[#C45A4C] tabular-nums">
                  {targetScore != null ? `${targetScore}` : 'Chưa đặt'}
                </strong>
              </span>
              {validInterval && (
                <span className="text-[#6E665B]">
                  Khoảng tin cậy: <strong className="font-semibold text-[#3A352F] tabular-nums">{validInterval}</strong>
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-[#2F6FA8]">
              Thước đo ĐGNL (cm = điểm)
            </span>
          </div>

          <div className="relative pt-3 pb-1">
            {/* Plastic School Ruler Track */}
            <div className="student-ruler-body relative h-7 rounded-lg overflow-hidden">
              {estPct != null && (
                <div
                  className="student-pencil-hatch-blue h-full border-r-[1.5px] border-[#2F6FA8] transition-all duration-300 opacity-90"
                  style={{ width: `${estPct}%` }}
                />
              )}
            </div>

            {/* Target Flag Pin on Ruler */}
            {targetPct != null && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[#C95A4B] pointer-events-none"
                style={{ left: `${targetPct}%` }}
                title={`Mục tiêu: ${targetScore} điểm`}
              >
                <span className="absolute -top-1 -left-1.5 w-3.5 h-3.5 rounded-full bg-[#D46A5B] border-[1.5px] border-[#8A443B]" />
              </div>
            )}

            {/* Ruler Tick Labels */}
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-[#5C5449] tabular-nums">
              {RULER_TICKS.map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right 4 cols: Lịch xé lò xo treo bàn học (Zone 3: Pastel Terracotta/Coral Calendar) */}
      <div className="lg:col-span-4 student-paper-peach flex flex-col justify-between overflow-visible lg:rotate-[0.9deg] hover:rotate-0 transition-transform duration-200 mt-2 lg:mt-0">
        {/* Spiral Wire Binding Header — Classic Vietnamese Desk Calendar Pastel Brick-Coral */}
        <div className="bg-[#D47264] text-[#FFFDF8] px-5 pt-1 pb-3.5 rounded-t-[14px] border-b-[1.5px] border-[#BA5E51] relative">
          <SpiralWireHooks count={5} className="mb-1.5" />
          <div className="text-center text-xs font-bold tracking-tight text-[#FFF7E0] truncate" title={upcomingExam?.name || ''}>
            {upcomingExam?.name || 'Tờ lịch bàn học'}
          </div>
        </div>

        {/* Tear-off Calendar Center */}
        <div className="px-5 py-5 text-center flex-1 flex flex-col justify-center items-center bg-[#FFFFFF]">
          {upcomingExam && daysLeft !== null ? (
            <>
              <div className="relative inline-flex items-baseline justify-center gap-1.5 px-6 py-2">
                {daysLeft > 0 ? (
                  <>
                    <RedPenCircle className="absolute inset-0 w-full h-full pointer-events-none" />
                    <span className="relative text-4xl sm:text-5xl font-bold tracking-tight text-[#3A352F] tabular-nums">
                      {daysLeft}
                    </span>
                    <span className="relative text-sm font-bold text-[#C45A4C]">
                      ngày nữa
                    </span>
                  </>
                ) : (
                  <span className="student-stamp text-[#357A5A] text-sm">Đợt thi đang diễn ra</span>
                )}
              </div>
              {upcomingExam.formattedDate && (
                <p className="mt-2 text-xs font-semibold text-[#7A5E56] tabular-nums">
                  Ngày thi: {upcomingExam.formattedDate}
                </p>
              )}
            </>
          ) : (
            <>
              <div className="relative inline-block px-6 py-1.5">
                <RedPenCircle className="absolute inset-0 w-full h-full pointer-events-none" />
                <div className="relative text-4xl sm:text-5xl font-bold text-[#3A352F] tabular-nums">
                  {String(todayInfo.day).padStart(2, '0')}
                </div>
              </div>
              <p className="mt-2 text-xs font-semibold text-[#7A5E56] tabular-nums">
                Tháng {todayInfo.month} năm {todayInfo.year}
              </p>
            </>
          )}
        </div>

        {/* 7-Day Pen-Checked Grid */}
        <div className="px-4 py-3.5 bg-[#FFF6EE] border-t-2 border-dashed border-[#E8C5B8] rounded-b-[14px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#3A352F] text-xs">Gạch lịch 7 ngày</span>
            <span className="font-bold text-[#8A5F16] bg-[#FFF2B5] border border-[#DFBC5B] px-2 py-0.5 rounded-md tabular-nums">
              {currentStreak} ngày
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {todayInfo.days7.map((slot, idx) => {
              const studied = Boolean(weeklyActivity?.[idx]);
              return (
                <div
                  key={slot.dateText}
                  title={`${slot.label} (${slot.dateText})${studied ? ' — Đã học' : ''}`}
                  className={`flex flex-col items-center gap-1 py-1.5 rounded-lg border-[1.5px] text-[11px] ${
                    studied
                      ? 'bg-[#E3F5EA] border-[#82BE9D] text-[#285E45] shadow-[1.5px_1.5px_0_rgba(110,165,134,0.2)]'
                      : slot.isToday
                        ? 'bg-[#EEF6FD] border-[#5E9AD0] text-[#2F6FA8]'
                        : 'bg-[#FFFFFF] border-[#E4D4C6] text-[#786D62]'
                  }`}
                >
                  <span className="font-bold leading-none">{slot.label}</span>
                  <span
                    className={`w-4 h-4 rounded-sm flex items-center justify-center ${
                      studied
                        ? 'bg-[#357A5A] text-[#FFFDF8]'
                        : 'border border-dashed border-[#D2C2B4]'
                    }`}
                  >
                    {studied && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
