import { useEffect, useId, useRef } from 'react';
import {
  CalendarDays,
  Clock,
  FileText,
  GraduationCap,
  Info,
  Play,
  X,
  MapPin,
  User,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Layers,
  BookOpen,
} from 'lucide-react';
import { ATTENDANCE_LABELS } from '../../utils/weeklySchedule';
import { parseCalendarDate } from '../../utils/calendarDate';

export default function ScheduleSessionDialog({ session, slotNumber, onClose, onPractice, onAiTutor, onOpenWorksheet }) {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (session && !dialog.current?.open) dialog.current?.showModal();
    if (!session && dialog.current?.open) dialog.current?.close();
  }, [session]);

  const date = parseCalendarDate(String(session?.sessionDate || '').slice(0, 10));
  const close = () => {
    dialog.current?.close();
    onClose();
  };

  const checkIn = session?.checkInAt ? new Date(session.checkInAt) : null;
  const checkInLabel =
    checkIn && !Number.isNaN(checkIn.getTime())
      ? checkIn.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      : 'Chưa ghi nhận';

  const weekday = date
    ? ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][date.getDay()]
    : '';

  const attendanceStatus = session?.attendanceStatus || 'UNRECORDED';
  const isPresent = attendanceStatus === 'PRESENT';
  const isLate = attendanceStatus === 'LATE';
  const isAbsent = attendanceStatus === 'ABSENT';

  return (
    <dialog
      ref={dialog}
      data-portal="student"
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="fixed inset-0 m-auto max-h-[88dvh] w-[min(95vw,940px)] overflow-hidden rounded-[22px] border-[1.5px] border-[#C9BFAE] bg-[#FFFDF8] p-0 text-[#2E2A25] shadow-2xl backdrop:bg-[#2E2A25]/45 backdrop:backdrop-blur-xs outline-none"
    >
      {session && (
        <div className="flex flex-col max-h-[88dvh]">
          {/* Header - Pastel Notebook Strip */}
          <header className="relative bg-[#FAF6EC] border-b border-dashed border-[#D8D0C0] px-6 py-4 sm:px-7 flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[#ECF6F0] border border-[#B8DEC6] px-2.5 py-0.5 text-xs font-extrabold text-[#357A5A] tabular-nums">
                  Buổi {session.sessionNo}
                </span>
                <span className="inline-flex items-center rounded-full bg-[#EEF6FD] border border-[#BED9F2] px-2.5 py-0.5 text-xs font-bold text-[#2F6FA8]">
                  Chữa đề &amp; Phụ đạo
                </span>
                {session.room && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF6CC] border border-[#E5CF85] px-2.5 py-0.5 text-xs font-bold text-[#7A5316] font-mono">
                    {session.room}
                  </span>
                )}
              </div>
              <h2
                id={titleId}
                className="font-handwriting-bold text-xl sm:text-2xl font-bold leading-snug text-[#2E2A25]"
              >
                {session.hasTeacherPlan === false
                  ? 'Chữa đề & phụ đạo tại lớp'
                  : session.topicTitle || 'Chữa đề & phụ đạo tại lớp'}
              </h2>
            </div>

            <button
              type="button"
              aria-label="Đóng chi tiết buổi học"
              onClick={close}
              className="student-btn-paper p-2 text-[#5E574D] hover:text-[#2E2A25] shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {/* Horizontal 2-Column Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Session Info, Room/Teacher, Attendance */}
              <div className="lg:col-span-7 space-y-4">
                {/* Date & Time Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 rounded-xl border border-[#DFD7C8] bg-[#FAF6EC]/70 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF6FD] text-[#2F6FA8] border border-[#BED9F2]">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E665B]">Ngày học</p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#2E2A25] truncate">
                        {date ? `${weekday}, ${date.toLocaleDateString('vi-VN')}` : 'Chưa cập nhật'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-[#DFD7C8] bg-[#FAF6EC]/70 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF6CC] text-[#7A5316] border border-[#E5CF85]">
                      <Clock className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E665B]">
                        {slotNumber ? `Ca ${slotNumber} · Khung giờ` : 'Khung giờ học'}
                      </p>
                      <p className="mt-0.5 text-sm font-mono font-extrabold text-[#2E2A25] tabular-nums truncate">
                        {session.startTime} – {session.endTime}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Class & Campus Pastel Sky Card */}
                <div className="rounded-xl border border-[#BED9F2] bg-[#EEF6FD]/75 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2F6FA8] text-white">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F6FA8]">
                          Lớp học của bạn
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/85 border border-[#BED9F2] px-2.5 py-0.5 text-[11px] font-bold text-[#294C70]">
                          <MapPin className="h-3 w-3" /> Trực tiếp tại cơ sở
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-extrabold text-[#2E2A25] leading-snug break-words">
                        {session.className || 'Chưa cập nhật lớp'}
                      </p>
                      {session.courseName && (
                        <p className="mt-0.5 text-xs text-[#4C6278] font-medium">
                          Khóa: {session.courseName}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Room & Teacher Mini Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#DFD7C8] bg-white p-3.5 flex flex-col justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E665B]">
                      Phòng học
                    </span>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-mono font-extrabold text-[#2E2A25] bg-[#FAF6EC] px-2.5 py-1 rounded-lg border border-[#D8D0C0]">
                        {session.room || 'P.---'}
                      </span>
                      <span className="text-[11px] font-bold text-[#357A5A] bg-[#ECF6F0] px-2 py-0.5 rounded-full border border-[#B8DEC6]">
                        Sẵn sàng
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#DFD7C8] bg-white p-3.5 flex flex-col justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E665B]">
                      Giảng viên phụ trách
                    </span>
                    <div className="mt-2 flex items-center gap-2 min-w-0">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF6EC] border border-[#D8D0C0] text-[#5E574D] shrink-0">
                        <User className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-extrabold text-[#2E2A25] truncate">
                        {session.teacherName || 'Chưa cập nhật'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Attendance & Check-in Card */}
                <div className="rounded-xl border border-[#DFD7C8] bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#5E574D]" />
                      <span className="text-xs font-extrabold text-[#2E2A25]">Điểm danh buổi học</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                        isPresent
                          ? 'bg-[#ECF6F0] text-[#357A5A] border-[#B8DEC6]'
                          : isLate
                          ? 'bg-[#FFF6CC] text-[#7A5316] border-[#E5CF85]'
                          : isAbsent
                          ? 'bg-[#FFF1EB] text-[#C45A4C] border-[#F0C2B5]'
                          : 'bg-[#EEF6FD] text-[#2F6FA8] border-[#BED9F2]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isPresent
                            ? 'bg-[#357A5A]'
                            : isLate
                            ? 'bg-[#C98A1A]'
                            : isAbsent
                            ? 'bg-[#C45A4C]'
                            : 'bg-[#2F6FA8]'
                        }`}
                      />
                      {ATTENDANCE_LABELS[session.attendanceStatus] || 'Chưa điểm danh'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#E6DFD0] text-xs">
                    <span className="text-[#6E665B]">Giờ điểm danh tại lớp:</span>
                    <span className="font-mono font-bold text-[#2E2A25] bg-[#FAF6EC] px-2.5 py-0.5 rounded-md border border-[#DFD7C8] tabular-nums">
                      {checkInLabel}
                    </span>
                  </div>

                  {session.attendanceNote && (
                    <p className="text-xs text-[#6E665B] italic pt-1">{session.attendanceNote}</p>
                  )}
                </div>

                {/* Preparation / Special Alerts */}
                {session.hasTeacherPlan === false && (
                  <div className="rounded-xl border border-[#DFD7C8] bg-[#FAF6EC] px-3.5 py-2.5 text-xs text-[#5E574D] flex items-center gap-2">
                    <Info className="h-4 w-4 text-[#6E665B] shrink-0" />
                    <span>Giảng viên chưa giao chuyên đề chữa đề / sửa lỗi cụ thể cho buổi này.</span>
                  </div>
                )}

                {session.preparationNote && (
                  <div className="rounded-xl border border-[#BED9F2] bg-[#EEF6FD]/70 px-3.5 py-2.5 text-xs text-[#294C70] flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#2F6FA8] shrink-0" />
                    <span><strong>Chuẩn bị:</strong> {session.preparationNote}</span>
                  </div>
                )}

                {(session.isMakeupSession || session.isSubstituteTeacher || session.status === 'RESCHEDULED' || session.status === 'CANCELLED') && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#E5CF85] bg-[#FFF6CC]/80 p-3.5 text-xs leading-relaxed text-[#7A5316]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6A16]" />
                    <p>
                      {session.status === 'CANCELLED' ? 'Buổi học tạm hoãn. ' : ''}
                      {session.isMakeupSession ? 'Đây là buổi học bù. ' : ''}
                      {session.isSubstituteTeacher ? 'Buổi học có giảng viên dạy thay. ' : ''}
                      {session.status === 'RESCHEDULED' ? 'Buổi học đã được dời lịch.' : ''}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column: Linked Worksheet & Study Actions */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border-[1.5px] border-[#DEC16B] bg-[#FFFDF2] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF6CC] border border-[#E5CF85] text-[#7A5316] shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <h3 className="text-xs font-extrabold text-[#2E2A25] truncate">
                        Phiếu bài tập · Buổi {session.sessionNo}
                      </h3>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                        session.assignedWorksheetId
                          ? 'text-[#357A5A] bg-[#ECF6F0] border-[#B8DEC6]'
                          : 'text-[#6E665B] bg-white border-[#DFD7C8]'
                      }`}
                    >
                      {session.assignedWorksheetId ? 'Đã giao' : 'Tài liệu lớp'}
                    </span>
                  </div>

                  <p className="text-sm font-extrabold text-[#2E2A25] leading-snug">
                    {session.assignedWorksheetTitle || 'Phiếu bài tập củng cố trọng tâm buổi học'}
                  </p>

                  {session.microGroupName && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF6FD] border border-[#BED9F2] px-3 py-1.5 text-xs font-bold text-[#2F6FA8]">
                      <Layers className="h-3.5 w-3.5 text-[#2F6FA8] shrink-0" />
                      <span>{session.microGroupName}</span>
                    </div>
                  )}

                  {session.groupFocus && (
                    <p className="text-xs text-[#5E574D] leading-relaxed">
                      <strong>Trọng tâm phụ đạo:</strong> {session.groupFocus}
                    </p>
                  )}

                  {onOpenWorksheet && session.assignedWorksheetId && (
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        onOpenWorksheet({
                          groupId: session.classId,
                          classId: session.classId,
                          className: session.className,
                          groupName: session.microGroupName,
                          focusArea: session.groupFocus,
                          assignedWorksheetId: session.assignedWorksheetId,
                          assignedWorksheetTitle: session.assignedWorksheetTitle,
                          worksheetAssignedAt: session.worksheetAssignedAt,
                        });
                      }}
                      className="student-btn-primary w-full py-2.5 px-4 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Làm phiếu bài tập ngay
                    </button>
                  )}
                </div>

                {/* Action Buttons Stack */}
                <div className="rounded-2xl border border-[#DFD7C8] bg-[#FAF6EC]/70 p-4 space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E665B]">
                    Ôn tập nhanh cho buổi học
                  </p>

                  {onPractice && session.skillId && session.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        onPractice({ id: session.skillId, name: session.skillName, status: 'ACTIVE' });
                      }}
                      className="student-btn-primary w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-extrabold cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Ôn chuyên đề buổi {session.sessionNo}
                    </button>
                  )}

                  {onAiTutor && (
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        onAiTutor();
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#BED9F2] bg-[#EEF6FD] hover:bg-[#E1F0FB] px-4 py-3 text-xs font-extrabold text-[#294C70] transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 text-[#2F6FA8]" />
                      Hỏi Gia sư AI
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
