import { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  RefreshCw,
  RotateCcw,
  UserCheck
} from 'lucide-react';
import { serializeCalendarDate, parseCalendarDate } from '../../utils/calendarDate';
import { scheduleDate, scheduleRows, scheduleTimeKey, sessionsForCell, sessionPresentation, shiftWeek, weekDays } from '../../utils/weeklySchedule';
import ScheduleSessionDialog from './ScheduleSessionDialog';

const DAY_LABELS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const dateLabel = (value) => parseCalendarDate(value)?.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) || value;

function SessionTile({ session, onSelect, slotNumber }) {
  const appearance = sessionPresentation(session);
  const StatusIcon = session.attendanceStatus === 'PRESENT' ? CheckCircle2 : Clock;
  return (
    <button type="button" onClick={() => onSelect(session)}
      aria-label={`${session.topicTitle || session.skillName || `Buổi ${session.sessionNo}`}, lớp ${session.className || 'chưa cập nhật'}, ${session.startTime} đến ${session.endTime}, ${appearance.label}. Xem chi tiết buổi học.`}
      className={`flex w-full min-w-0 flex-col gap-1.5 rounded-xl border-[1.5px] border-[#8A8174] border-l-[5px] p-2.5 text-left shadow-[2px_2px_0_rgba(138,129,116,0.2)] transition-all hover:-translate-y-0.5 hover:shadow-[2.5px_2.5px_0_rgba(138,129,116,0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7562] cursor-pointer ${appearance.tone}`}>
      <p className="text-xs font-extrabold leading-relaxed text-[#3A352F] break-words">{session.topicTitle || session.skillName || `Buổi ${session.sessionNo}`}</p>
      <p className="text-[10.5px] font-bold text-[#4F7562]">{session.isRemedial ? 'Phụ đạo nhóm nhỏ' : 'Chữa đề & sửa lỗi'}</p>
      <p className="text-[11px] text-[#5C5449]">Phòng: {session.room || 'Chưa xếp phòng'}</p>
      <p className="text-[11px] text-[#5C5449]">GV: {session.teacherName || 'Chưa cập nhật'}</p>
      <p className="flex items-start gap-1 text-[11px] font-semibold leading-relaxed text-[#5C5449]"><GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span className="break-words">{session.className || 'Chưa cập nhật lớp'}</span></p>
      <p className="flex flex-wrap items-center gap-1 text-[11px] font-mono text-[#6E665B]"><Clock className="h-3 w-3" />{slotNumber ? `Ca ${slotNumber} · ` : ''}{session.startTime}–{session.endTime}</p>
      <p className={`flex items-center gap-1 text-[11px] font-extrabold ${appearance.text}`}><StatusIcon className="h-3 w-3 shrink-0" />{appearance.label}</p>
      {(session.isMakeupSession || session.isSubstituteTeacher) && <p className="text-[10px] font-bold text-[#92400E]">{[session.isMakeupSession && 'Học bù', session.isSubstituteTeacher && 'Dạy thay'].filter(Boolean).join(' · ')}</p>}
    </button>
  );
}

export default function WeeklyScheduleCalendar({ timetable, terms, courses, sessions, isLoading, error,
  selectedTermId, onTermChange, selectedCourseCode, onCourseChange, statusFilter, onStatusChange,
  onRefresh, selectedSession, onSelectSession, onPractice, onAiTutor, onOpenWorksheet }) {
  const [weekAnchor, setWeekAnchor] = useState(() => serializeCalendarDate(new Date()));
  const today = serializeCalendarDate(new Date());
  const fullWeekDates = weekDays(weekAnchor);
  const dates = fullWeekDates.slice(0, 6);
  const classes = timetable?.enrolledClasses || [];
  const rows = useMemo(() => scheduleRows(sessions, timetable?.enrolledClasses || []), [sessions, timetable]);
  const visibleSessions = sessions.filter((session) => dates.includes(scheduleDate(session.sessionDate)));
  const hours = visibleSessions.reduce((total, session) => {
    const minutes = (time) => Number(time?.slice(0, 2)) * 60 + Number(time?.slice(3, 5));
    const duration = minutes(session.endTime) - minutes(session.startTime);
    return total + (Number.isFinite(duration) && duration > 0 ? duration / 60 : 0);
  }, 0);
  const chronological = sessions.filter((session) => scheduleDate(session.sessionDate)).sort((a, b) => `${a.sessionDate}${a.startTime}`.localeCompare(`${b.sessionDate}${b.startTime}`));
  const nearestSession = chronological.find((session) => scheduleDate(session.sessionDate) >= today && session.status !== 'CANCELLED') || chronological.at(-1);
  const selectedRow = selectedSession && rows.find((row) => row.key === scheduleTimeKey(selectedSession));
  const emptyMessage = sessions.length ? 'Tuần này không có buổi học phù hợp bộ lọc.'
    : timetable?.sessions?.length ? 'Không có buổi học phù hợp bộ lọc đã chọn.'
    : classes.length ? 'Bạn đã có lớp nhưng chưa có buổi học được xếp lịch. Lộ trình tự học được xem riêng tại Lộ trình của tôi.'
    : 'Chưa có lớp được xếp cho tài khoản trong học kỳ đang chọn. Lộ trình cá nhân không tự tạo buổi học trên thời khóa biểu.';
  const selectClass = (active) =>
    `w-full sm:w-auto sm:max-w-[210px] appearance-none truncate rounded-xl border-[1.5px] border-[#8A8174] py-2 pl-3 pr-8 text-xs font-bold shadow-[2px_2px_0_rgba(138,129,116,0.2)] transition-colors focus:outline-none cursor-pointer ${
      active
        ? 'bg-[#FDF8DF] text-[#3A352F]'
        : 'bg-[#FFFFFF] text-[#3A352F] hover:bg-[#FAF6E8]'
    }`;

  const attendanceRate = Number(timetable?.attendanceRatePct ?? 0);
  const completedSessions = Number(timetable?.completedSessions ?? 0);
  const totalSessions = Number(timetable?.totalSessions ?? 0);
  const lateCount = Number(timetable?.lateCount ?? 0);
  const absentCount = Number(timetable?.absentCount ?? 0);
  const presentCount = Number(timetable?.presentCount ?? 0);
  const completionPct = totalSessions > 0 ? Math.min(100, Math.round((completedSessions / totalSessions) * 100)) : 0;
  const isCurrentWeek = fullWeekDates.includes(today);
  const hasActiveFilters = selectedTermId !== 'ALL' || selectedCourseCode !== 'ALL' || statusFilter !== 'ALL';
  const handleResetFilters = () => {
    onTermChange('ALL');
    onCourseChange('ALL');
    onStatusChange('ALL');
  };

  return (
    <div className="space-y-4 pb-10 text-[#3A352F] max-w-[1380px] mx-auto">
      {/* Compact summary strip */}
      <div className="student-paper-soft flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 text-xs text-[#5C5449]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#8A8174] bg-[#EEF5F0] px-2.5 py-1 font-bold text-[#4F7562] tabular-nums">
            <UserCheck className="h-3.5 w-3.5 text-[#4F7562]" />
            Chuyên cần <strong className="font-mono font-black">{attendanceRate}%</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#8A8174]/35 bg-[#FAF6E8] px-2.5 py-1 tabular-nums">
            <BookOpenCheck className="h-3.5 w-3.5 text-[#456E96]" />
            Đã học <strong className="font-mono font-extrabold text-[#3A352F]">{completedSessions}/{totalSessions} buổi</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#8A8174]/35 bg-[#FAF6E8] px-2.5 py-1 tabular-nums">
            <GraduationCap className="h-3.5 w-3.5 text-[#4F7562]" />
            <strong className="font-mono font-extrabold text-[#3A352F]">{classes.length}</strong> lớp đang học
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#8A8174]/35 bg-[#FAF6E8] px-2.5 py-1 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full border border-[#9A9081] ${lateCount > 0 ? 'bg-[#F59E0B]' : 'bg-[#D6CFC0]'}`} />
              Đi muộn <strong className="font-mono font-extrabold text-[#3A352F]">{lateCount}</strong>
            </span>
            <span className="text-[#8C8272]">·</span>
            <span className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full border border-[#9A9081] ${absentCount > 0 ? 'bg-[#B85B54]' : 'bg-[#D6CFC0]'}`} />
              Vắng <strong className="font-mono font-extrabold text-[#3A352F]">{absentCount}</strong>
            </span>
          </span>
        </div>

        <div className="hidden items-center gap-3 text-[11px] font-bold text-[#6E665B] xl:flex">
          <span className="inline-flex items-center gap-1 text-[#3A352F] tabular-nums">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#4F7562]" />
            Có mặt <strong className="font-mono font-extrabold">{presentCount}</strong> buổi
          </span>
          <span className="h-3.5 w-0.5 bg-[#C9C0AE]" />
          <div className="flex items-center gap-2">
            <span>Tiến độ</span>
            <div className="h-2.5 w-20 overflow-hidden rounded-md border-[1.5px] border-[#8A8174] bg-[#FAF6E8]">
              <div
                className="student-pencil-hatch h-full transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <strong className="font-mono font-extrabold text-[#4F7562] tabular-nums">{completionPct}%</strong>
          </div>
        </div>
      </div>

      {/* Compact filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <select
            aria-label="Chọn học kỳ"
            className={selectClass(selectedTermId !== 'ALL')}
            value={selectedTermId}
            onChange={(event) => onTermChange(event.target.value)}
          >
            <option value="ALL">Tất cả học kỳ</option>
            {terms.map((term) => (
              <option key={term.termId} value={term.termId}>
                {term.code} — {term.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <select
            aria-label="Chọn khóa học"
            className={selectClass(selectedCourseCode !== 'ALL')}
            value={selectedCourseCode}
            onChange={(event) => onCourseChange(event.target.value)}
          >
            <option value="ALL">Tất cả khóa học</option>
            {courses.map((course) => (
              <option key={course.courseId || course.code} value={course.code}>
                {course.name || course.code}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <select
            aria-label="Lọc trạng thái buổi học"
            className={selectClass(statusFilter !== 'ALL')}
            value={statusFilter}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="SCHEDULED">Sắp diễn ra</option>
            <option value="COMPLETED">Đã hoàn thành</option>
            <option value="MAKEUP_SUB">Học bù & Dạy thay</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 text-xs font-semibold text-slate-500 shadow-2xs transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Xóa lọc</span>
          </button>
        )}

        <button
          type="button"
          disabled={isLoading}
          onClick={onRefresh}
          className="student-btn-paper ml-auto inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#4F7562] ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Đang tải…' : 'Làm mới'}</span>
        </button>
      </div>

      {/* Main weekly calendar notebook sheet */}
      <section className="student-paper overflow-hidden" aria-label="Thời khóa biểu theo tuần">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-[#D8D0C0] bg-[#FAF6E8] px-5 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-handwriting-bold text-xl font-bold tracking-tight text-[#3A352F] tabular-nums">
                Thời khóa biểu · {dateLabel(dates[0])} – {dateLabel(dates[5])} / {dates[5]?.slice(0, 4)}
              </h2>
              {isCurrentWeek && (
                <span className="student-stamp text-[11px] text-[#4F7562]">
                  TUẦN NÀY
                </span>
              )}
            </div>
            <p aria-live="polite" className="mt-1 flex flex-wrap items-center gap-3 text-xs font-bold text-[#6E665B] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-[#4F7562]" />
                <strong className="font-mono text-[#3A352F]">{visibleSessions.length}</strong> buổi học
              </span>
              <span className="text-[#8C8272]">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#6E665B]" />
                <strong className="font-mono text-[#3A352F]">{hours.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</strong> giờ học
              </span>
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border-[1.5px] border-[#8A8174] bg-[#FFFFFF] p-1 shadow-[2px_2px_0_rgba(138,129,116,0.2)]">
            <button
              type="button"
              aria-label="Tuần trước"
              onClick={() => setWeekAnchor((date) => shiftWeek(date, -1))}
              className="rounded-lg p-1.5 text-[#3A352F] transition-colors hover:bg-[#FAF6E8] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor(today)}
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                isCurrentWeek
                  ? 'bg-[#4F7562] text-[#FAF6EA]'
                  : 'text-[#4F483F] hover:bg-[#FDF8DF]'
              }`}
            >
              Tuần này
            </button>
            <button
              type="button"
              aria-label="Tuần sau"
              onClick={() => setWeekAnchor((date) => shiftWeek(date, 1))}
              className="rounded-lg p-1.5 text-[#3A352F] transition-colors hover:bg-[#FAF6E8] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        {isLoading ? <div role="status" className="flex items-center justify-center gap-2 p-16 text-sm font-bold text-[#6E665B]"><RefreshCw className="h-4 w-4 animate-spin text-[#4F7562]" />Đang tải thời khóa biểu…</div>
          : error ? <div role="alert" className="p-10 text-center text-sm font-bold text-[#B85B54]">{error}</div>
          : <>
            {!visibleSessions.length && <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#E0D8C8] bg-[#FCF9EE] px-5 py-3 text-xs font-semibold text-[#5C5449]"><span>{emptyMessage}</span>{nearestSession && <button type="button" onClick={() => setWeekAnchor(scheduleDate(nearestSession.sessionDate))} className="font-extrabold text-[#456E96] hover:underline cursor-pointer">Đến buổi học gần nhất →</button>}</div>}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] table-fixed border-collapse text-left" aria-label="Bảng lịch học từ thứ hai đến thứ bảy">
                <colgroup><col className="w-24" />{dates.map((date) => <col key={date} />)}</colgroup>
                <thead><tr className="bg-[#FAF6E8]"><th scope="col" className="border-b-[1.5px] border-[#B5AA98] px-3 py-3.5 text-xs font-extrabold text-[#5C5449]">Ca học</th>{dates.map((date, index) => <th key={date} scope="col" className={`border-b-2 border-l border-[#D8D0C0] py-3 text-center ${date === today ? 'bg-[#FDF8DF]' : ''}`}><span className={`block text-[11px] font-extrabold ${date === today ? 'text-[#3A352F]' : 'text-[#6E665B]'}`}>{DAY_LABELS[index]}</span><span className={`mx-auto mt-1 block w-fit rounded-lg px-2.5 py-0.5 text-sm font-mono font-black ${date === today ? 'bg-[#4F7562] text-[#FAF6EA] border border-[#9A9081]' : 'text-[#3A352F]'}`}>{dateLabel(date)}</span></th>)}</tr></thead>
                <tbody>{rows.map((row) => <tr key={row.key}><th scope="row" className="border-t border-[#E0D8C8] bg-[#FCF9EE] px-3 py-4 align-top"><p className="text-xs font-semibold text-[#3A352F]">Ca {row.number}</p><p className="mt-1 text-[11px] font-medium leading-relaxed text-[#6E665B] tabular-nums">{row.start}<br />– {row.end}</p></th>{dates.map((date) => <td key={date} className={`h-32 border-l border-t border-[#E0D8C8] p-1.5 align-top transition-colors ${date === today ? 'bg-[#FDF8DF]/45' : 'bg-[#FFFFFF] hover:bg-[#FCF9EE]/70'}`}><div className="space-y-2">{sessionsForCell(visibleSessions, date, row.key).map((session) => <SessionTile key={session.sessionId} session={session} slotNumber={rows.find((item) => item.key === scheduleTimeKey(session))?.number} onSelect={onSelectSession} />)}</div></td>)}</tr>)}</tbody>
              </table>
            </div>
            <div className="px-4 pb-4 md:hidden">{dates.map((date, index) => {
              const daySessions = visibleSessions.filter((session) => scheduleDate(session.sessionDate) === date).sort((a, b) => a.startTime.localeCompare(b.startTime));
              return <div key={date} className="space-y-2 border-t-2 border-dashed border-[#E0D8C8] py-3 first:border-t-0"><h3 className={`text-sm font-semibold ${date === today ? 'text-[#4F7562]' : 'text-[#3A352F]'}`}>{DAY_LABELS[index]} · {dateLabel(date)}{date === today ? ' · Hôm nay' : ''}</h3>{daySessions.length ? daySessions.map((session) => <SessionTile key={session.sessionId} session={session} slotNumber={rows.find((item) => item.key === scheduleTimeKey(session))?.number} onSelect={onSelectSession} />) : <p className="text-xs text-[#6E665B]">Không có lịch học</p>}</div>;
            })}</div>
          </>}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#E0D8C8] bg-[#FAF6E8] px-5 py-3 text-[11px] font-bold text-[#5C5449]"><div className="flex flex-wrap gap-4"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-[#9A9081] bg-[#456E96]" />Sắp học</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-[#9A9081] bg-[#4F7562]" />Có mặt</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-[#9A9081] bg-[#F59E0B]" />Đi muộn</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-[#9A9081] bg-[#B85B54]" />Vắng mặt</span></div><span>Chọn một buổi để xem chi tiết</span></footer>
      </section>
      <ScheduleSessionDialog session={selectedSession} slotNumber={selectedRow?.number} onClose={() => onSelectSession(null)} onPractice={onPractice} onAiTutor={onAiTutor} onOpenWorksheet={onOpenWorksheet} />
    </div>
  );
}
