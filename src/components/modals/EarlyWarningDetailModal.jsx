import React, { useEffect, useRef } from 'react';

const date = (value) => value ? new Date(value).toLocaleString('vi-VN') : 'Chưa có';
const value = (input, unit = '') => input === null || input === undefined ? 'Chưa có dữ liệu' : `${input}${unit}`;

export default function EarlyWarningDetailModal({ alert, onClose }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  const rows = [
    ['Mức cảnh báo', { RED: 'Nguy cơ cao', YELLOW: 'Nhắc nhở', UNREALISTIC_GOAL: 'Lệch mục tiêu' }[alert.alertType] || alert.alertType],
    ['Trạng thái', alert.resolvedAt ? 'Đã xử lý' : 'Chờ can thiệp'],
    ['Ngày ghi nhận', date(alert.createdAt)],
    ['Điểm dự kiến', value(alert.currentPredictedScore, ' điểm')],
    ['Điểm mục tiêu', value(alert.targetScore, ' điểm')],
    ['Điểm còn thiếu', value(alert.deficitScore, ' điểm')],
    ['Tự học trong 7 ngày', value(alert.weeklyStudyHours, ' giờ')],
    ['Giờ tự học cam kết', value(alert.committedStudyHours, ' giờ')],
    ['Hoàn thành cam kết', value(alert.studyCommitmentPct, '%')],
    ['Tỷ lệ điểm danh', value(alert.attendanceRate, '%')],
    ['Bài làm bị đánh dấu', value(alert.flaggedSubmissionsCount)],
  ];

  return (
    <dialog ref={dialogRef} onCancel={onClose} onClose={onClose}
      aria-labelledby="early-warning-detail-title"
      className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90vh] rounded-3xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/65">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
        <div>
          <h2 id="early-warning-detail-title" className="text-lg font-extrabold text-slate-900">Chi tiết cảnh báo</h2>
          <p className="mt-1 text-sm text-indigo-700 font-bold">{alert.studentName}</p>
        </div>
        <button type="button" autoFocus onClick={onClose} className="rounded-xl px-3 py-2 text-sm font-bold hover:bg-slate-100">Đóng</button>
      </div>
      <div className="space-y-5 p-5 text-sm text-slate-700">
        <section><h3 className="font-bold text-slate-900">Lý do cảnh báo</h3><p className="mt-2 whitespace-pre-wrap">{alert.message || 'Chưa có nội dung.'}</p></section>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {rows.map(([label, content]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 font-semibold">{content}</dd></div>)}
        </dl>
        <section className="space-y-2"><h3 className="font-bold text-slate-900">Chuyển cấp xử lý</h3>
          <p>{alert.escalatedAt ? `Đã chuyển cấp: ${date(alert.escalatedAt)}` : 'Chưa chuyển cấp.'}</p>
          {alert.escalationNotes && <p className="whitespace-pre-wrap">{alert.escalationNotes}</p>}
        </section>
        <section className="space-y-2"><h3 className="font-bold text-slate-900">Lịch tư vấn và phản hồi phụ huynh</h3>
          {alert.counselingDate ? <>
            <p>{date(alert.counselingDate)} · {alert.counselingFormat === 'ONLINE' ? 'Trực tuyến' : 'Trực tiếp'}</p>
            <p>Địa điểm: {alert.counselingLocation || 'Chưa có'}</p>
            <p>Trạng thái: {({ PENDING_PARENT_CONFIRM: 'Chờ phụ huynh xác nhận', PARENT_CONFIRMED: 'Phụ huynh đã xác nhận', COMPLETED: 'Đã hoàn tất' })[alert.counselingStatus] || alert.counselingStatus || 'Chưa có'}</p>
            <p>Mục tiêu đề xuất: {value(alert.proposedTargetScore, ' điểm')}</p>
            {alert.parentConfirmedAt && <p>Xác nhận lúc: {date(alert.parentConfirmedAt)}</p>}
            {alert.parentNotes && <p className="whitespace-pre-wrap">Phụ huynh: {alert.parentNotes}</p>}
          </> : <p>Chưa có lịch tư vấn.</p>}
        </section>
        <section className="space-y-2"><h3 className="font-bold text-slate-900">Kết quả can thiệp</h3>
          <p>{alert.resolvedAt ? `Đã xử lý: ${date(alert.resolvedAt)}` : 'Chưa hoàn tất xử lý.'}</p>
          <p className="whitespace-pre-wrap">{alert.resolutionNotes || 'Chưa có biên bản xử lý.'}</p>
        </section>
      </div>
    </dialog>
  );
}
