import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  FileArchive,
  Printer,
  Maximize2,
  X,
  RotateCw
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

  const safeSnapshots = Array.isArray(snapshots) ? snapshots : [];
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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-indigo-600 shrink-0" />
          <h3 className="text-sm font-extrabold text-slate-900">
            Ảnh Minh Chứng Webcam ({safeSnapshots.length} ảnh)
          </h3>
          {alertSnapshotsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black border border-rose-200">
              {alertSnapshotsCount} ảnh vắng mặt
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {alertSnapshotsCount > 0 && (
            <button
              type="button"
              onClick={() => setFilterMode((prev) => (prev === 'all' ? 'alerts' : 'all'))}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                filterMode === 'alerts'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {filterMode === 'alerts' ? 'Hiện tất cả ảnh' : `Lọc ảnh vắng mặt (${alertSnapshotsCount})`}
            </button>
          )}

          <button
            type="button"
            disabled={zipping || safeSnapshots.length === 0}
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition-colors disabled:opacity-45 cursor-pointer"
          >
            {zipping ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <FileArchive className="w-3.5 h-3.5" />}
            <span>Trích xuất .zip</span>
          </button>

          <button
            type="button"
            onClick={handlePrintReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Xuất biên bản PDF</span>
          </button>
        </div>
      </div>

      {displayedSnapshots.length === 0 ? (
        <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-xs text-slate-500">
          {safeSnapshots.length === 0
            ? 'Chưa ghi nhận ảnh chụp webcam nào trong phiên làm bài này (có thể thí sinh chưa cấp quyền camera hoặc thoát trước khi hệ thống kịp chụp).'
            : 'Không có ảnh nào khớp bộ lọc đã chọn.'}
        </div>
      ) : (
        <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 overflow-y-auto p-2 bg-slate-50/60 rounded-2xl border border-slate-200/80 ${compact ? 'max-h-56' : 'max-h-72'}`}>
          {displayedSnapshots.map((snap, idx) => (
            <div
              key={snap.id || idx}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:border-indigo-400 transition-all flex flex-col group"
            >
              <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                {snap.snapshotUrl ? (
                  <img
                    src={snap.snapshotUrl}
                    alt={`Snapshot ${idx + 1}`}
                    onClick={() => setZoomed({ snap, index: idx })}
                    className="w-full h-full object-cover cursor-zoom-in"
                  />
                ) : (
                  <div className="text-slate-400 text-[10px] text-center p-2">
                    Không có dữ liệu ảnh #{idx + 1}
                  </div>
                )}

                <div className="absolute top-1 right-1 flex items-center gap-1">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                    snap.faceDetected !== false
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}>
                    {snap.faceDetected !== false ? 'Khuôn mặt OK' : 'Vắng mặt'}
                  </span>
                </div>

                {snap.snapshotUrl && (
                  <div className="absolute bottom-1 right-1 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      title="Phóng to"
                      onClick={() => setZoomed({ snap, index: idx })}
                      className="p-1 rounded-md bg-slate-900/80 text-white hover:bg-slate-900 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Tải ảnh này"
                      onClick={() => handleDownloadOne(snap, idx)}
                      className="p-1 rounded-md bg-indigo-600/90 text-white hover:bg-indigo-600 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <div className="p-2 text-[10px] text-slate-600 flex items-center justify-between gap-1">
                <span className="font-bold">Ảnh #{idx + 1}</span>
                <span>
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
          ))}
        </div>
      )}

      {zoomed?.snap && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="text-xs font-extrabold text-slate-900">
                Ảnh #{zoomed.index + 1} —{' '}
                {zoomed.snap.capturedAt
                  ? new Date(zoomed.snap.capturedAt).toLocaleString('vi-VN')
                  : 'Chưa rõ thời gian'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadOne(zoomed.snap, zoomed.index)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomed(null)}
                  className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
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

