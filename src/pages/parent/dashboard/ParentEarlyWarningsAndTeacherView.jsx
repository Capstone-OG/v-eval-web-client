import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Phone,
  Send,
  ShieldAlert,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import practiceService from '../../../services/practiceService.js';
import { toast } from '../../../context/ToastContext.jsx';
import { parentTeacherMessagingStore } from '../../../utils/parentTeacherMessagingStore.js';
import { parseParentAlertBreakdown } from '../../../utils/parentDashboardAnalytics.js';

const QUICK_MESSAGE_TEMPLATES = [
  'Nhờ Thầy/Cô chia sẻ thêm tình hình học gần đây của cháu.',
  'Gia đình muốn hẹn lịch trao đổi nhanh cùng Thầy/Cô trong tuần này.',
  'Nhờ Thầy/Cô gợi ý bài tập để gia đình nhắc cháu ôn ở nhà.'
];

export default function ParentEarlyWarningsAndTeacherView({
  currentUser,
  activeChild,
  activeChildId,
  childrenList = [],
  onSelectChildId
}) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [alertFilter, setAlertFilter] = useState('all'); // 'all' | 'unread' | 'critical'
  const [selectedAlertForMessage, setSelectedAlertForMessage] = useState(null);
  const [teacherMessage, setTeacherMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [counselingModalAlert, setCounselingModalAlert] = useState(null);
  const [counselingNotes, setCounselingNotes] = useState('');
  const [conversationMessages, setConversationMessages] = useState([]);

  useEffect(() => {
    if (!activeChildId) return;
    setConversationMessages(parentTeacherMessagingStore.getMessagesForStudent(activeChildId));

    const unsubscribe = parentTeacherMessagingStore.subscribe(() => {
      setConversationMessages(parentTeacherMessagingStore.getMessagesForStudent(activeChildId));
    });
    return () => unsubscribe();
  }, [activeChildId]);

  const childName = activeChild?.studentName || activeChild?.fullName || 'Học sinh';
  const teacherName = activeChild?.assignedTeacherName && activeChild.assignedTeacherName !== 'Chưa có giáo viên phụ trách'
    ? activeChild.assignedTeacherName
    : 'Cố vấn Học thuật V-Eval';
  const teacherPhone = activeChild?.teacherContactPhone && activeChild.teacherContactPhone !== 'Chưa có'
    ? activeChild.teacherContactPhone
    : '1900 8889';

  // Tải danh sách cảnh báo từ Backend API
  const fetchAlerts = async (isRefresh = false) => {
    if (!activeChildId) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await practiceService.getMyAlerts({
        studentId: activeChildId,
        unreadOnly: false
      });
      if (res && Array.isArray(res.alerts)) {
        // Chỉ hiển thị cảnh báo Mức 2 (Lưu ý / YELLOW) và Mức 3 (Nghiêm trọng / RED / UNREALISTIC_GOAL)
        const filtered = res.alerts.filter((a) => {
          const type = String(a.alertType || '').toUpperCase();
          return type === 'RED' || type === 'YELLOW' || type === 'UNREALISTIC_GOAL';
        });
        setAlerts(filtered);
      }
    } catch (err) {
      console.warn('[ParentEarlyWarningsAndTeacherView] fetchAlerts error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts(false);
  }, [activeChildId]);

  const alertStats = useMemo(() => {
    const unread = alerts.filter((a) => !a.isRead).length;
    const critical = alerts.filter((a) => {
      const t = String(a.alertType || '').toUpperCase();
      return t === 'RED' || t === 'UNREALISTIC_GOAL';
    }).length;
    return { total: alerts.length, unread, critical };
  }, [alerts]);

  const visibleAlerts = useMemo(() => {
    if (alertFilter === 'unread') return alerts.filter((a) => !a.isRead);
    if (alertFilter === 'critical') {
      return alerts.filter((a) => {
        const t = String(a.alertType || '').toUpperCase();
        return t === 'RED' || t === 'UNREALISTIC_GOAL';
      });
    }
    return alerts;
  }, [alerts, alertFilter]);

  // Đánh dấu đã nắm thông tin (Acknowledge)
  const handleMarkAsRead = async (alertId) => {
    try {
      await practiceService.markAlertAsRead(alertId, activeChildId);
      setAlerts((prev) =>
        prev.map((a) => (a.alertId === alertId ? { ...a, isRead: true } : a))
      );
      toast.success('Đã xác nhận nắm thông tin cảnh báo.');
    } catch {
      toast.error('Không thể cập nhật trạng thái cảnh báo.');
    }
  };

  // Xác nhận tham gia họp 3 bên
  const handleConfirmCounseling = async () => {
    if (!counselingModalAlert) return;
    try {
      await practiceService.confirmAlertCounseling(counselingModalAlert.alertId, {
        studentId: activeChildId,
        parentNotes: counselingNotes || 'Phụ huynh đã xác nhận tham gia buổi họp tư vấn 3 bên.'
      });
      toast.success('Đã xác nhận lịch họp 3 bên thành công!');
      setCounselingModalAlert(null);
      setCounselingNotes('');
      await fetchAlerts(true);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || err?.message || 'Không thể xác nhận lịch họp 3 bên lúc này.');
    }
  };

  // Gửi tin nhắn / ghi chú tới giáo viên phụ trách (Đồng bộ 2 chiều qua parentTeacherMessagingStore - TCH-04)
  const handleSendMessageToTeacher = (e) => {
    e.preventDefault();
    if (!teacherMessage.trim()) {
      toast.error('Vui lòng nhập nội dung cần trao đổi.');
      return;
    }
    setSendingMessage(true);
    try {
      parentTeacherMessagingStore.sendMessage({
        studentId: activeChildId,
        studentName: childName,
        parentName: currentUser?.fullName || `Phụ huynh em ${childName}`,
        parentId: currentUser?.id || currentUser?.userId,
        teacherId: activeChild?.teacherId || null,
        teacherName: teacherName,
        alertId: selectedAlertForMessage?.alertId || null,
        alertTitle: selectedAlertForMessage?.title || null,
        content: teacherMessage.trim()
      });
      toast.success(`Đã gửi tin nhắn trao đổi tới Thầy/Cô ${teacherName}!`);
      setTeacherMessage('');
      setSelectedAlertForMessage(null);
      setConversationMessages(parentTeacherMessagingStore.getMessagesForStudent(activeChildId));
    } catch {
      toast.error('Không thể gửi tin nhắn.');
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade pb-8">
      {/* ===================================================================== */}
      {/* THANH TIÊU ĐỀ MỞ SIÊU GỌN (ĐỒNG BỘ STYLE TỔNG QUAN PHỤ HUYNH)         */}
      {/* ===================================================================== */}
      <div className="pb-3.5 border-b border-slate-200/80 space-y-2.5">
        {childrenList.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 pb-2.5 border-b border-slate-200/60">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Học sinh:</span>
            {childrenList.map((c) => {
              const isSelected = c.studentId === activeChildId;
              return (
                <button
                  key={c.studentId}
                  type="button"
                  onClick={() => onSelectChildId?.(c.studentId)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  {c.studentName}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
              Cảnh báo &amp; Trao đổi — {childName}
            </h1>
            {alertStats.total > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                <ShieldAlert className="w-3 h-3" />
                <span>
                  {alertStats.unread > 0
                    ? `${alertStats.unread} chưa xem`
                    : `${alertStats.total} cảnh báo`}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                <span>Tiến độ ổn định</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => fetchAlerts(true)}
            disabled={refreshing}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-center shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* BỐ CỤC 2 CỘT: PHÂN TÍCH CẢNH BÁO (7) | TRAO ĐỔI GIÁO VIÊN (5)        */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CỘT TRÁI (7/12): DANH SÁCH CẢNH BÁO PHÂN TÍCH TỪNG PHẦN */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Cảnh báo cần chú ý</span>
            </h2>

            {alerts.length > 1 && (
              <div className="flex items-center gap-1 bg-slate-100/90 p-0.5 rounded-xl border border-slate-200/80 text-[11px] font-bold">
                {[
                  { id: 'all', label: `Tất cả (${alertStats.total})` },
                  { id: 'critical', label: `Mức 3 (${alertStats.critical})` },
                  { id: 'unread', label: `Chưa xem (${alertStats.unread})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAlertFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      alertFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center text-xs text-slate-500">
              Đang tải cảnh báo học tập...
            </div>
          ) : visibleAlerts.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-emerald-200/80 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <h3 className="text-sm font-extrabold text-slate-900">
                {alerts.length === 0 ? 'Không có cảnh báo học tập nào' : 'Không có cảnh báo phù hợp bộ lọc'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {alerts.length === 0
                  ? `${childName} đang duy trì tiến độ học tập và chuyên cần ổn định.`
                  : 'Chọn "Tất cả" để xem toàn bộ thông báo.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {visibleAlerts.map((alert) => {
                const parsed = parseParentAlertBreakdown(alert);
                const isRed = parsed.isRed;

                return (
                  <div
                    key={alert.alertId}
                    className={`rounded-2xl bg-white border shadow-xs overflow-hidden ${
                      isRed ? 'border-rose-200/90' : 'border-amber-200/90'
                    }`}
                  >
                    {/* Phần 1: Tiêu đề, Mức độ & Ngày ghi nhận */}
                    <div
                      className={`px-4 sm:px-5 py-3.5 border-b flex items-start justify-between gap-3 ${
                        isRed
                          ? 'bg-rose-50/55 border-rose-100'
                          : 'bg-amber-50/55 border-amber-100'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isRed ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          <AlertCircle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                isRed ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {parsed.severityLabel}
                            </span>
                            {!alert.isRead && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                Chưa xem
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                            {parsed.headline}
                          </h3>
                        </div>
                      </div>

                      <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
                        {alert.createdAt ? new Date(alert.createdAt).toLocaleDateString('vi-VN') : 'Gần đây'}
                      </span>
                    </div>

                    {/* Phần 2: Phân tích từng nguyên nhân / chỉ số */}
                    <div className="p-4 sm:p-5 space-y-3.5">
                      {parsed.reasons.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                            Nguyên nhân ghi nhận
                          </span>
                          <div className="space-y-2">
                            {parsed.reasons.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/85 border border-slate-200/70 text-xs"
                              >
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 mt-0.5 ${item.badgeCls}`}
                                >
                                  {item.category}
                                </span>
                                <p className="text-slate-700 leading-relaxed font-medium">
                                  {item.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Phần 3: Đề xuất xử lý & Ghi chú trung tâm */}
                      {(parsed.recommendedAction || alert.escalationNotes || alert.resolutionNotes) && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                            Hướng xử lý đề xuất
                          </span>

                          {parsed.recommendedAction && (
                            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-slate-700">
                              <ArrowRight className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                              <span className="font-medium leading-relaxed">{parsed.recommendedAction}</span>
                            </div>
                          )}

                          {(alert.escalationNotes || alert.resolutionNotes) && (
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-700 space-y-1">
                              {alert.escalationNotes && (
                                <div>
                                  <strong className="text-purple-700">Giảng viên:</strong> {alert.escalationNotes}
                                </div>
                              )}
                              {alert.resolutionNotes && (
                                <div>
                                  <strong className="text-indigo-700">Trung tâm:</strong> {alert.resolutionNotes}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Phần 4: Lịch họp 3 bên (nếu có) */}
                      {alert.counselingDate && (
                        <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200 text-xs text-indigo-950 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-indigo-900">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                              <span>
                                Họp 3 bên ({alert.counselingFormat === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'}):{' '}
                                {new Date(alert.counselingDate).toLocaleString('vi-VN')}
                              </span>
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                alert.counselingStatus === 'PARENT_CONFIRMED'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-100 text-amber-800 border-amber-200'
                              }`}
                            >
                              {alert.counselingStatus === 'PARENT_CONFIRMED' ? 'Đã xác nhận' : 'Chờ xác nhận'}
                            </span>
                          </div>
                          <div className="text-[11px] text-indigo-800">
                            Địa điểm: <strong>{alert.counselingLocation || 'Cơ sở chính'}</strong>
                            {alert.proposedTargetScore ? ` · Mục tiêu đề xuất: ${alert.proposedTargetScore}đ` : ''}
                          </div>
                          {alert.parentNotes && (
                            <div className="text-[11px] text-emerald-800 pt-0.5">
                              <strong>Ghi chú gia đình:</strong> {alert.parentNotes}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Phần 5: Hành động của Phụ huynh */}
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2.5 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAlertForMessage(alert);
                            setTeacherMessage(
                              `Kính gửi Thầy/Cô ${teacherName}, tôi muốn trao đổi về "${parsed.headline}" của cháu ${childName}.`
                            );
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                          <span>Nhắn Thầy/Cô</span>
                        </button>

                        {alert.counselingDate && alert.counselingStatus !== 'PARENT_CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => setCounselingModalAlert(alert)}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Xác nhận họp 3 bên</span>
                          </button>
                        )}

                        {!alert.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(alert.alertId)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                          >
                            Đã xem
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CỘT PHẢI (5/12): KHUNG TRAO ĐỔI VỚI GIÁO VIÊN GỌN KIỂU CHAT */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
            {/* Header Giáo Viên Gọn 1 Hàng */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-extrabold flex items-center justify-center text-xs shrink-0 shadow-2xs">
                  {teacherName
                    .split(/\s+/)
                    .slice(0, 1)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase() || 'GV'}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 truncate">{teacherName}</h3>
                  <p className="text-[11px] text-slate-500 font-medium truncate">
                    Giáo viên / Cố vấn phụ trách
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-700 shrink-0">
                <Phone className="w-3 h-3 text-blue-600" />
                <span>{teacherPhone}</span>
              </span>
            </div>

            {/* Khu vực Lịch sử trao đổi */}
            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-500 uppercase tracking-wider">
                  Trao đổi ({conversationMessages.length})
                </span>
                <span className="text-slate-400">Đồng bộ 2 chiều</span>
              </div>

              {conversationMessages.length === 0 ? (
                <div className="rounded-xl bg-slate-50/80 border border-slate-200/70 p-3.5 space-y-2.5">
                  <p className="text-xs text-slate-500">
                    Chưa có tin nhắn nào. Chọn nhanh mẫu bên dưới hoặc nhập lời nhắn cho Thầy/Cô:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_MESSAGE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setTeacherMessage(tpl)}
                        className="text-left px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-[11px] font-medium text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {conversationMessages.map((msg) => (
                    <div key={msg.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-blue-700">Phụ huynh</span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {new Date(msg.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      {msg.alertTitle && (
                        <div className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 w-fit">
                          Kèm cảnh báo: <strong>{msg.alertTitle}</strong>
                        </div>
                      )}
                      <p className="text-xs text-slate-800 leading-relaxed">{msg.content}</p>

                      {msg.reply ? (
                        <div className="mt-1.5 p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-xs space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-bold text-blue-900">
                            <span>Thầy/Cô {msg.reply.teacherName || 'Giáo viên'}</span>
                            <span className="text-[10px] text-blue-400 font-normal tabular-nums">
                              {new Date(msg.reply.repliedAt).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          <p className="text-slate-800 leading-relaxed">{msg.reply.text}</p>
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5 pt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          <span>Đang chờ phản hồi</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Form Nhập Tin Nhắn */}
              <form onSubmit={handleSendMessageToTeacher} className="space-y-2.5 pt-2 border-t border-slate-100">
                {selectedAlertForMessage && (
                  <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                    <span className="truncate">
                      Đính kèm: <strong>{selectedAlertForMessage.title}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedAlertForMessage(null)}
                      className="text-[11px] text-slate-500 hover:text-slate-800 font-bold shrink-0 cursor-pointer"
                    >
                      Bỏ
                    </button>
                  </div>
                )}

                <textarea
                  rows={3}
                  value={teacherMessage}
                  onChange={(e) => setTeacherMessage(e.target.value)}
                  placeholder={`Nhắn cho ${teacherName}...`}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50/50 resize-none"
                />

                <button
                  type="submit"
                  disabled={sendingMessage || !teacherMessage.trim()}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingMessage ? 'Đang gửi...' : 'Gửi tin nhắn'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL XÁC NHẬN THAM GIA HỌP 3 BÊN */}
      {counselingModalAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Xác nhận họp 3 bên</h3>
                <p className="text-xs text-slate-500">Phụ huynh, Học sinh và Giáo viên phụ trách</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 space-y-1.5">
              <strong>Thông tin buổi họp:</strong>
              <p>{counselingModalAlert.title || counselingModalAlert.message}</p>
              {counselingModalAlert.counselingDate && (
                <div className="pt-1 border-t border-rose-200/70 text-[11px] space-y-0.5 text-rose-900">
                  <div>
                    Thời gian: <strong>{new Date(counselingModalAlert.counselingDate).toLocaleString('vi-VN')}</strong> (
                    {counselingModalAlert.counselingFormat === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'})
                  </div>
                  <div>
                    Địa điểm: <strong>{counselingModalAlert.counselingLocation || 'Cơ sở chính'}</strong>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ghi chú hoặc khung giờ thuận tiện:
              </label>
              <textarea
                rows={3}
                value={counselingNotes}
                onChange={(e) => setCounselingNotes(e.target.value)}
                placeholder="Ví dụ: Gia đình thuận tiện chiều Thứ Bảy hoặc sáng Chủ Nhật..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 bg-slate-50"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCounselingModalAlert(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmCounseling}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Xác nhận tham gia
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
