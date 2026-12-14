import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService.js';
import { buildClassDetailAnalytics } from '../../../utils/managerClassDetail.js';

const SHORT_DOMAIN_LABELS = {
  DOM_LANG: 'Ngôn ngữ',
  DOM_MATH: 'Toán & Logic',
  DOM_NAT_SCI: 'KH Tự nhiên',
  DOM_SOC_SCI: 'KH Xã hội'
};

function formatVnDate(isoDate) {
  if (!isoDate) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(isoDate);
}

function getInitials(name, fallback = 'HS') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .slice(0, 1)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export default function ManagerClassDetailDrawer({
  cls,
  domainMeta,
  conflicts = [],
  studentsDirectory = [],
  weeklyGroups = [],
  refreshTick = 0,
  onClose,
  onOpenEnroll,
  onOpenSchedule,
  onOpenAssignTeacher
}) {
  const [activeTab, setActiveTab] = useState('students');
  const [loading, setLoading] = useState(false);
  const [heatmap, setHeatmap] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');

  const classId = cls?.classId || null;

  const fetchDetailData = useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const [hmRes, sessRes] = await Promise.all([
        practiceService.getClassHeatmap(classId).catch(() => null),
        practiceService.getClassSessions(classId).catch(() => [])
      ]);
      setHeatmap(hmRes && !hmRes._fallback ? hmRes : hmRes || null);
      setSessions(Array.isArray(sessRes) ? sessRes : []);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    if (!classId) return;
    setActiveTab('students');
    setStudentQuery('');
    setRiskFilter('ALL');
    setSessionFilter('ALL');
  }, [classId]);

  useEffect(() => {
    if (!classId) return;
    fetchDetailData();
  }, [classId, refreshTick, fetchDetailData]);

  useEffect(() => {
    if (!classId) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [classId, onClose]);

  const analytics = useMemo(
    () =>
      buildClassDetailAnalytics({
        cls,
        heatmap,
        sessions,
        studentsDirectory,
        conflicts
      }),
    [cls, heatmap, sessions, studentsDirectory, conflicts]
  );

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return analytics.students.filter((st) => {
      if (riskFilter !== 'ALL' && st.riskCode !== riskFilter) return false;
      if (!q) return true;
      return (
        st.studentName.toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q)
      );
    });
  }, [analytics.students, studentQuery, riskFilter]);

  const filteredSessions = useMemo(() => {
    return analytics.sessions.filter((s) => {
      if (sessionFilter === 'ALL') return true;
      if (sessionFilter === 'UPCOMING') {
        return s.statusCode === 'SCHEDULED' || s.statusCode === 'RESCHEDULED';
      }
      return s.statusCode === sessionFilter;
    });
  }, [analytics.sessions, sessionFilter]);

  if (!cls) return null;

  const isFull = analytics.enrolledCount >= analytics.maxCapacity;
  const cleanClassName = String(cls.name || '').replace(/—/g, '·');
  const compactScheduleText =
    weeklyGroups.length > 0
      ? weeklyGroups
          .map((g) => [g.daysText, g.time, g.room].filter(Boolean).join(' '))
          .join(' · ')
      : '';

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/45 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết lớp ${cleanClassName}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[760px] h-full bg-white border-l-2 border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div className="px-6 pt-5 pb-3.5 border-b border-slate-200 bg-white space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                {domainMeta && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-300 bg-slate-50 text-[11px] font-bold text-slate-700">
                    <span className="font-mono text-[10px] font-black text-blue-700">{domainMeta.tag}</span>
                    <span>{domainMeta.label}</span>
                  </span>
                )}
                {cls.termName && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
                    {cls.termName}
                  </span>
                )}
              </div>

              <h2 className="text-base sm:text-lg font-extrabold text-slate-950 leading-snug break-words">
                {cleanClassName}
              </h2>

              {/* Single-line Operational Summary */}
              <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-xs text-slate-600">
                <span>
                  GV: <strong className="text-slate-900">{cls.teacherName || 'Chưa phân công'}</strong>
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  Sĩ số:{' '}
                  <strong className={`font-mono tabular-nums ${isFull ? 'text-[#8C1922]' : 'text-slate-900'}`}>
                    {analytics.enrolledCount}/{analytics.maxCapacity}
                  </strong>
                </span>
                {analytics.classAvgMasteryPct !== null && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>
                      Thành thạo TB:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {analytics.classAvgMasteryPct}%
                      </strong>
                    </span>
                  </>
                )}
                <span className="text-slate-300">·</span>
                {compactScheduleText ? (
                  <span className="font-medium text-slate-700">{compactScheduleText}</span>
                ) : (
                  <span className="text-[#8C1922] font-semibold">Chưa xếp lịch</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={fetchDetailData}
                disabled={loading}
                title="Làm mới dữ liệu lớp"
                aria-label="Làm mới dữ liệu lớp"
                className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng chi tiết lớp"
                className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Actions + 2 Tabs on clean compact bar */}
          <div className="flex items-center justify-between gap-2.5 flex-wrap pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'students', label: 'Học sinh', count: analytics.enrolledCount, icon: Users },
                { id: 'sessions', label: 'Lịch & Buổi học', count: analytics.sessionStats.total, icon: Calendar }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-8 px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-700 border-blue-700 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-mono text-[10.5px] tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenEnroll?.(cls)}
                className="h-8 px-2.5 rounded-xl border border-slate-300 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Xếp HS</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSchedule?.(cls)}
                className="h-8 px-2.5 rounded-xl border border-slate-300 bg-white hover:border-blue-700 hover:bg-blue-700 hover:text-white text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Lịch học</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAssignTeacher?.(cls)}
                className="h-8 px-2.5 rounded-xl border border-blue-600/80 bg-blue-50 hover:bg-blue-700 hover:border-blue-700 hover:text-white text-blue-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Phân công GV</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-slate-50/45">
          {analytics.conflicts.length > 0 && (
            <div className="p-3 rounded-xl bg-[#FCE3E1] border border-[#EEACA8] text-xs text-[#8C1922] space-y-1">
              <div className="flex items-center gap-1.5 font-extrabold">
                <AlertTriangle className="w-4 h-4 text-[#C83E3B] shrink-0" />
                <span>Xung đột lịch học ({analytics.conflicts.length})</span>
              </div>
              <ul className="pl-5 list-disc space-y-0.5 font-medium">
                {analytics.conflicts.map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          {activeTab === 'students' && (
            <>
              {/* Compact 1-row 4-domain mastery strip */}
              {analytics.domainBreakdown.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {analytics.domainBreakdown.map((dom) => {
                    const shortName = SHORT_DOMAIN_LABELS[dom.domainCode] || dom.label;
                    const barTone =
                      dom.avgPct < 50
                        ? 'bg-[#C83E3B]'
                        : dom.avgPct < 75
                          ? 'bg-[#D49A2A]'
                          : 'bg-emerald-600';
                    return (
                      <div
                        key={dom.domainCode || dom.label}
                        className="px-3 py-2 rounded-xl bg-white border border-slate-200 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1.5 text-xs">
                          <span className="font-semibold text-slate-600 truncate">{shortName}</span>
                          <span className="font-mono font-black text-slate-900 tabular-nums shrink-0">
                            {dom.avgPct}%
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barTone}`}
                            style={{ width: `${Math.min(100, dom.avgPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Student Roster (immediately visible above the fold) */}
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <div className="p-3.5 border-b border-slate-200 flex items-center gap-2 flex-wrap">
                  <div className="relative flex-1 min-w-[190px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Tìm theo tên hoặc email học sinh..."
                      className="w-full h-8 pl-8 pr-3 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {[
                      { id: 'ALL', label: `Tất cả (${analytics.students.length})` },
                      { id: 'HIGH_RISK', label: `Nguy cơ cao (${analytics.riskCounts.high})` },
                      { id: 'MEDIUM_RISK', label: `Theo dõi (${analytics.riskCounts.medium})` },
                      { id: 'SAFE', label: `Ổn định (${analytics.riskCounts.safe})` }
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setRiskFilter(chip.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          riskFilter === chip.id
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loading && analytics.students.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Đang tải danh sách học sinh...
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="py-10 px-4 text-center text-xs text-slate-500">
                    {analytics.students.length === 0
                      ? 'Lớp hiện chưa có học sinh ghi danh.'
                      : 'Không tìm thấy học sinh phù hợp bộ lọc hiện tại.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredStudents.map((st) => (
                      <div
                        key={st.studentId}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-blue-600 border border-blue-600 font-mono text-[11px] font-black text-white flex items-center justify-center shrink-0">
                            {getInitials(st.studentName)}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-slate-900 truncate">
                              {st.studentName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {st.email || (st.hasSkillData ? 'Đã có dữ liệu học tập' : 'Chưa làm bài đánh giá')}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right min-w-[54px]">
                            {st.hasSkillData && st.avgMasteryPct !== null ? (
                              <span className="font-mono text-xs font-black text-slate-900 tabular-nums">
                                {st.avgMasteryPct}%
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium text-slate-400">—</span>
                            )}
                          </div>

                          <span
                            className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold whitespace-nowrap ${st.riskTone}`}
                          >
                            {st.riskLabel}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'sessions' && (
            <>
              {/* Weekly Fixed Schedule */}
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ca cố định tuần:</span>
                  </span>
                  {weeklyGroups.length > 0 ? (
                    weeklyGroups.map((g, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                      >
                        {g.daysText && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-700 text-white font-mono text-[10.5px] font-extrabold">
                            {g.daysText}
                          </span>
                        )}
                        <span className="font-mono font-bold text-slate-800 tabular-nums">{g.time || '—'}</span>
                        {g.room && (
                          <span className="font-mono text-[11px] font-bold text-slate-600">· {g.room}</span>
                        )}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs font-semibold text-[#8C1922]">Chưa thiết lập</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSchedule?.(cls)}
                  className="text-xs font-bold text-blue-700 hover:underline cursor-pointer shrink-0"
                >
                  Chỉnh lịch
                </button>
              </div>

              {/* Actual Sessions List */}
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <div className="p-3.5 border-b border-slate-200 flex items-center justify-between gap-2.5 flex-wrap">
                  <div className="text-xs font-bold text-slate-700">
                    Đã dạy <strong className="text-slate-950">{analytics.sessionStats.completed}</strong>
                    {' · '}Sắp diễn ra <strong className="text-slate-950">{analytics.sessionStats.scheduled}</strong>
                    {analytics.sessionStats.cancelled > 0 && (
                      <>
                        {' · '}Đã hủy <strong className="text-[#8C1922]">{analytics.sessionStats.cancelled}</strong>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    {[
                      { id: 'ALL', label: 'Tất cả' },
                      { id: 'UPCOMING', label: 'Sắp diễn ra' },
                      { id: 'COMPLETED', label: 'Đã hoàn thành' },
                      { id: 'CANCELLED', label: 'Đã hủy' }
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setSessionFilter(chip.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          sessionFilter === chip.id
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loading && analytics.sessions.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    Đang tải danh sách buổi học...
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2.5">
                    <p className="text-xs text-slate-500">
                      {analytics.sessions.length === 0
                        ? 'Lớp chưa có buổi học thực tế nào được sinh.'
                        : 'Không có buổi học nào thuộc trạng thái đang chọn.'}
                    </p>
                    {analytics.sessions.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenSchedule?.(cls)}
                        className="h-8 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Thiết lập lịch &amp; sinh buổi</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredSessions.map((sess) => (
                      <div
                        key={sess.sessionId}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] font-black text-slate-700 flex items-center justify-center shrink-0 tabular-nums">
                            #{sess.sessionNo || '—'}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                                {formatVnDate(sess.sessionDate)}
                              </span>
                              {sess.dayOfWeekLabel && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[10px] font-bold">
                                  {sess.dayOfWeekLabel}
                                </span>
                              )}
                              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                                {sess.startTime}–{sess.endTime}
                              </span>
                              {sess.room && (
                                <span className="px-1.5 py-0.5 rounded border border-slate-200 bg-white font-mono text-[10px] font-bold text-slate-700">
                                  {sess.room}
                                </span>
                              )}
                              {sess.isSubstituteTeacher && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                                  GV dạy thay
                                </span>
                              )}
                            </div>
                            {sess.topicTitle && (
                              <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                                {sess.topicTitle}
                              </div>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold whitespace-nowrap shrink-0 ${sess.statusTone}`}
                        >
                          {sess.statusLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
