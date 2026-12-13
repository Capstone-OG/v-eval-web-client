import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  FileArchive,
  Printer,
  Maximize2,
  X,
  RotateCw,
  Clock
} from 'lucide-react';
import {
  downloadProctoringEvidenceZip,
  downloadSnapshotImage,
  openPrintableProctoringReport
} from '../../utils/proctoringEvidence';
import { toast } from '../../context/ToastContext';

export default function ProctoringSnapshotsGallery({
  snapshots = [],
  detail = null,
  studentName = '',
  examTitle = '',
  compact = false
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'alerts'
  const [zipping, setZipping] = useState(false);
  const [zoomed, setZoomed] = useState(null);

  const safeSnapshots = useMemo(
    () => (Array.isArray(snapshots) ? snapshots : []),
    [snapshots]
  );
  const alertSnapshotsCount = useMemo(
    () => safeSnapshots.filter((s) => s?.faceDetected === false).length,
    [safeSnapshots]
  );

  const displayedSnapshots = useMemo(() => {
    if (filterMode === 'alerts') {
      return safeSnapshots.filter((s) => s?.faceDetected === false);
    }
    return safeSnapshots;
  }, [safeSnapshots, filterMode]);

  const handleDownloadZip = async () => {
    if (zipping) return;
    setZipping(true);
    try {
      await downloadProctoringEvidenceZip({
        detail,
        snapshots: safeSnapshots,
        studentName,
        examTitle
      });
      toast.success('Đã xuất gói minh chứng giám sát (.zip).');
    } catch (err) {
      toast.error(err?.message || 'Không thể đóng gói ảnh minh chứng.');
    } finally {
      setZipping(false);
    }
  };

  const handleDownloadOne = async (snap, index) => {
    try {
      const ok = await downloadSnapshotImage(snap, index, studentName || detail?.studentName || '');
      if (!ok) {
        toast.warning('Không đọc được dữ liệu ảnh để tải xuống.');
      }
    } catch {
      toast.error('Tải ảnh thất bại.');
    }
  };

  const handlePrintReport = () => {
    const opened = openPrintableProctoringReport({
      detail,
      snapshots: safeSnapshots,
      studentName,
      examTitle
    });
    if (!opened) {
      toast.warning('Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép pop-up để xuất PDF/In biên bản.');
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-blue-50 border-2 border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0 shadow-[0_2px_6px_-2px_rgba(71,85,105,0.16)]">
            <Camera className="w-4 h-4" aria-hidden="true" />
          </span>
          <h3 className="text-sm font-bold text-slate-900">
            Ảnh minh chứng Webcam
          </h3>
          <span className="px-2.5 py-0.5 rounded-full bg-white border-2 border-slate-200 text-slate-700 text-[11px] font-semibold tabular-nums shadow-[0_2px_6px_-2px_rgba(71,85,105,0.14)]">
            {safeSnapshots.length} ảnh
          </span>
          {alertSnapshotsCount > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-semibold border-2 border-rose-200 tabular-nums">
              {alertSnapshotsCount} ảnh vắng mặt
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {alertSnapshotsCount > 0 && (
            <button
              type="button"
              onClick={() => setFilterMode((prev) => (prev === 'all' ? 'alerts' : 'all'))}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-xl text-xs font-semibold border-2 transition-all cursor-pointer shadow-[0_3px_10px_-3px_rgba(71,85,105,0.2)] ${
                filterMode === 'alerts'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {filterMode === 'alerts' ? 'Hiện tất cả ảnh' : `Lọc vắng mặt (${alertSnapshotsCount})`}
            </button>
          )}

          <button
            type="button"
            disabled={zipping || safeSnapshots.length === 0}
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 hover:border-blue-700 text-white text-xs font-semibold shadow-[0_4px_12px_-3px_rgba(71,85,105,0.28)] transition-all disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
          >
            {zipping ? <RotateCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <FileArchive className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>Trích xuất .zip</span>
          </button>

          <button
            type="button"
            onClick={handlePrintReport}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-semibold shadow-[0_3px_10px_-3px_rgba(71,85,105,0.2)] transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span>Xuất biên bản PDF</span>
          </button>
        </div>
      </div>

      {/* Snapshots Grid */}
      {displayedSnapshots.length === 0 ? (
        <div className="p-6 text-center bg-white rounded-2xl border-2 border-dashed border-slate-300 text-xs text-slate-500 shadow-[0_4px_12px_-4px_rgba(71,85,105,0.12)]">
          {safeSnapshots.length === 0
            ? 'Chưa ghi nhận ảnh chụp webcam nào trong phiên làm bài này (có thể thí sinh chưa cấp quyền camera hoặc thoát trước khi hệ thống kịp chụp).'
            : 'Không có ảnh nào khớp bộ lọc đã chọn.'}
        </div>
      ) : (
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 overflow-y-auto p-3.5 bg-slate-100/65 rounded-2xl border-2 border-slate-200 shadow-[0_6px_18px_-6px_rgba(71,85,105,0.18),0_2px_6px_-2px_rgba(71,85,105,0.10)] ${
            compact ? 'max-h-64' : 'max-h-80'
          }`}
        >
          {displayedSnapshots.map((snap, idx) => {
            const isFaceOk = snap.faceDetected !== false;
            return (
              <div
                key={snap.id || idx}
                className="bg-white rounded-xl border-2 border-slate-200 hover:border-blue-400 overflow-hidden shadow-[0_4px_12px_-3px_rgba(71,85,105,0.18),0_2px_4px_-2px_rgba(71,85,105,0.10)] hover:shadow-[0_10px_22px_-5px_rgba(71,85,105,0.26)] transition-all flex flex-col group"
              >
                <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                  {snap.snapshotUrl ? (
                    <img
                      src={snap.snapshotUrl}
                      alt={`Snapshot ${idx + 1}`}
                      onClick={() => setZoomed({ snap, index: idx })}
                      className="w-full h-full object-cover cursor-zoom-in group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  ) : (
                    <div className="text-slate-400 text-[11px] text-center p-2">
                      Không có dữ liệu ảnh #{idx + 1}
                    </div>
                  )}

                  <div className="absolute top-2 right-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold shadow-sm ${
                        isFaceOk ? 'bg-emerald-600/95 text-white' : 'bg-rose-600/95 text-white'
                      }`}
                    >
                      {isFaceOk ? 'Khuôn mặt OK' : 'Vắng mặt'}
                    </span>
                  </div>

                  {snap.snapshotUrl && (
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        title="Phóng to"
                        aria-label={`Phóng to ảnh #${idx + 1}`}
                        onClick={() => setZoomed({ snap, index: idx })}
                        className="p-1.5 rounded-lg bg-slate-900/85 text-white hover:bg-slate-900 shadow-sm cursor-pointer transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        title="Tải ảnh này"
                        aria-label={`Tải ảnh #${idx + 1}`}
                        onClick={() => handleDownloadOne(snap, idx)}
                        className="p-1.5 rounded-lg bg-blue-600/95 text-white hover:bg-blue-700 shadow-sm cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="px-3 py-2 border-t-2 border-slate-200/80 bg-white text-[11px] text-slate-600 flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">Ảnh #{idx + 1}</span>
                  <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                    <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                    {snap.capturedAt
                      ? new Date(snap.capturedAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })
                      : '--:--'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {zoomed?.snap && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border-2 border-slate-200 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b-2 border-slate-200 flex items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-900 tabular-nums">
                Ảnh #{zoomed.index + 1} —{' '}
                {zoomed.snap.capturedAt
                  ? new Date(zoomed.snap.capturedAt).toLocaleString('vi-VN')
                  : 'Chưa rõ thời gian'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadOne(zoomed.snap, zoomed.index)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tải ảnh</span>
                </button>
                <button
                  type="button"
                  aria-label="Đóng xem ảnh"
                  onClick={() => setZoomed(null)}
                  className="p-1.5 rounded-xl border-2 border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={zoomed.snap.snapshotUrl}
                alt={`Snapshot ${zoomed.index + 1}`}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
