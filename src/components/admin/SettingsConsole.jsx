import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Settings, Sparkles } from 'lucide-react';
import { aiService } from '../../services/aiService';

const STATUS_LABELS = {
  OK: 'Kết nối thành công',
  ERROR: 'Kết nối thất bại',
  MISSING_KEY: 'Chưa cấu hình khóa API',
  EXCEPTION: 'Không thể kết nối',
};

export default function SettingsConsole() {
  const [result, setResult] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);
  const inFlight = useRef(false);
  useEffect(() => () => { requestVersion.current += 1; }, []);

  const checkConnection = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const version = ++requestVersion.current;
    setIsChecking(true);
    setError('');
    setResult(null);
    try {
      const data = await aiService.pingVisionModels();
      if (!data || !Array.isArray(data.models)) throw new Error('Máy chủ trả về kết quả kiểm tra không hợp lệ.');
      if (version === requestVersion.current) setResult(data);
    } catch (err) {
      if (version === requestVersion.current) setError(err.message || 'Không thể kiểm tra kết nối AI. Vui lòng thử lại.');
    } finally {
      inFlight.current = false;
      if (version === requestVersion.current) setIsChecking(false);
    }
  };

  const models = result?.models || [];
  const connected = models.filter(model => model.status === 'OK').length;

  return (
    <div className="space-y-6 animate-fade">
      <section className="rounded-3xl border border-indigo-900/60 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-xl lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
              <Settings size={14} /> CẤU HÌNH HỆ THỐNG
            </span>
            <h1 className="text-2xl font-black sm:text-3xl">Cấu hình & Kết nối AI</h1>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
              Kiểm tra kết nối các mô hình AI dùng để nhận diện tài liệu và bóc tách nội dung OCR.
            </p>
          </div>
          <button type="button" onClick={checkConnection} disabled={isChecking}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
            <RefreshCw size={16} className={isChecking ? 'animate-spin' : ''} />
            {isChecking ? 'Đang kiểm tra kết nối…' : 'Kiểm tra kết nối AI'}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
        <h2 className="font-bold">Các thiết lập chưa hỗ trợ thay đổi trên trang này</h2>
        <p className="mt-2">Thông tin nền tảng, mô hình gia sư AI, hạn mức token, giới hạn truy vấn và chế độ bảo trì chưa có chức năng lưu trên máy chủ. Các thiết lập này cần được cập nhật qua cấu hình triển khai.</p>
      </section>

      <section aria-busy={isChecking} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-slate-900">
          <Sparkles size={18} className="text-purple-600" />
          <h2 className="font-extrabold">Kết nối mô hình OCR</h2>
        </div>
        <p className="mb-5 text-sm text-slate-500">Kiểm tra sử dụng khóa đã cấu hình trên máy chủ. Kết quả phản ánh kết nối tại thời điểm kiểm tra, không xác nhận mô hình gia sư AI đang sử dụng.</p>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <div role="status" aria-live="polite">
          {isChecking && <p className="text-sm text-blue-600">Đang kiểm tra từng mô hình, vui lòng chờ…</p>}
          {!isChecking && !error && !result && <p className="text-sm text-slate-500">Chưa kiểm tra kết nối. Bấm “Kiểm tra kết nối AI” để lấy kết quả từ máy chủ.</p>}
          {result && <p className="mb-4 text-sm font-semibold text-slate-700">{connected}/{models.length} mô hình kết nối thành công.</p>}
        </div>
        {result && models.length === 0 && <p className="text-sm text-slate-500">Máy chủ không trả về mô hình nào để kiểm tra.</p>}
        {models.length > 0 && <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500"><tr>
              <th className="px-3 py-3">Nhà cung cấp</th><th className="px-3 py-3">Mô hình</th>
              <th className="px-3 py-3">Trạng thái</th><th className="px-3 py-3">Độ trễ</th>
            </tr></thead>
            <tbody>{models.map((model, index) => <tr key={`${model.provider}-${model.model}-${index}`} className="border-b border-slate-100">
              <td className="px-3 py-4">{model.provider || '—'}</td>
              <td className="px-3 py-4 font-mono text-xs">{model.model || '—'}</td>
              <td className={`px-3 py-4 font-semibold ${model.status === 'OK' ? 'text-emerald-600' : 'text-amber-700'}`}>
                {STATUS_LABELS[model.status] || 'Trạng thái không xác định'}
                {Number(model.httpCode) > 0 && <span className="ml-2 text-xs font-normal text-slate-500">HTTP {model.httpCode}</span>}
              </td>
              <td className="px-3 py-4">{Number.isFinite(model.latencyMs) && model.status !== 'MISSING_KEY' ? `${model.latencyMs} ms` : '—'}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>
    </div>
  );
}
