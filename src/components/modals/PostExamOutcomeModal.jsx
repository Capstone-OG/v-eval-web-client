import React, { useEffect, useState } from 'react';
import {
  X,
  Star,
  Calendar,
  Award,
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Edit3,
  TrendingUp
} from 'lucide-react';
import { outcomeService } from '../../services/outcomeService';
import {
  formatExamPhaseLabel,
  getLocalTodayIso,
  normalizeExamPhase,
  validateRealExamForm
} from '../../utils/outcomeValidation';
import { formatApiError } from '../../utils/apiErrorHandler';
import { toast } from '../../context/ToastContext';

const RATING_LABELS = {
  1: 'Cần cải thiện',
  2: 'Tạm ổn',
  3: 'Khá tốt',
  4: 'Hài lòng',
  5: 'Rất hài lòng'
};

export default function PostExamOutcomeModal({
  isOpen,
  onClose,
  editingRecord = null,
  existingResults = [],
  immutableSnapshots = {},
  onSaved
}) {
  const todayIso = getLocalTodayIso();

  const [examPhase, setExamPhase] = useState('PHASE_1');
  const [examDate, setExamDate] = useState(todayIso);
  const [officialScore, setOfficialScore] = useState('');
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [courseRating, setCourseRating] = useState(0);
  const [courseFeedback, setCourseFeedback] = useState('');
  const [activeEditId, setActiveEditId] = useState(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [duplicateRecord, setDuplicateRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    setDuplicateRecord(null);
    setServerError('');

    if (editingRecord) {
      setActiveEditId(editingRecord.examResultId);
      setExamPhase(normalizeExamPhase(editingRecord.examPhase) || 'PHASE_1');
      setExamDate(editingRecord.examDate || todayIso);
      setOfficialScore(
        editingRecord.officialScore !== null && editingRecord.officialScore !== undefined
          ? String(editingRecord.officialScore)
          : ''
      );
      setProofImageUrl(editingRecord.proofImageUrl || '');
      setCourseRating(editingRecord.courseRating || 0);
      setCourseFeedback(editingRecord.courseFeedback || '');
    } else {
      setActiveEditId(null);
      const hasPhase1 = Array.isArray(existingResults) &&
        existingResults.some((r) => normalizeExamPhase(r.examPhase) === 'PHASE_1');
      setExamPhase(hasPhase1 ? 'PHASE_2' : 'PHASE_1');
      setExamDate(todayIso);
      setOfficialScore('');
      setProofImageUrl('');
      setCourseRating(0);
      setCourseFeedback('');
    }
  }, [isOpen, editingRecord, existingResults, todayIso]);

  if (!isOpen) return null;

  const isEditMode = Boolean(activeEditId);

  const baselineScore = immutableSnapshots?.baselineScore ?? null;
  const forecastScore = immutableSnapshots?.courseEndScore ?? null;
  const targetScore = immutableSnapshots?.targetScore ?? null;

  const parsedScore = officialScore !== '' ? Number(officialScore) : null;
  const isValidPreviewScore =
    parsedScore !== null && Number.isInteger(parsedScore) && parsedScore >= 0 && parsedScore <= 1200;
  const liveScoreGain =
    isValidPreviewScore && baselineScore !== null ? parsedScore - baselineScore : null;

  const handleSwitchToDuplicateEdit = (matched) => {
    if (!matched) return;
    setDuplicateRecord(null);
    setServerError('');
    setActiveEditId(matched.examResultId);
    setExamPhase(normalizeExamPhase(matched.examPhase) || 'PHASE_1');
    setExamDate(matched.examDate || examDate);
    setOfficialScore(String(matched.officialScore ?? officialScore));
    setProofImageUrl(matched.proofImageUrl || proofImageUrl);
    setCourseRating(matched.courseRating || courseRating);
    setCourseFeedback(matched.courseFeedback || courseFeedback);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setDuplicateRecord(null);

    const formPayload = {
      examPhase,
      examDate,
      officialScore: officialScore === '' ? '' : Number(officialScore),
      proofImageUrl,
      courseRating: courseRating > 0 ? courseRating : null,
      courseFeedback
    };

    const validation = validateRealExamForm(formPayload, todayIso);
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});

    const targetYear = Number(String(examDate).slice(0, 4));
    const normalizedPhase = normalizeExamPhase(examPhase);
    if (!isEditMode && Array.isArray(existingResults)) {
      const matched = existingResults.find(
        (r) =>
          Number(r.examYear) === targetYear &&
          normalizeExamPhase(r.examPhase) === normalizedPhase
      );
      if (matched) {
        setDuplicateRecord(matched);
        setServerError(
          `Bạn đã lưu điểm thi cho ${formatExamPhaseLabel(normalizedPhase)} năm ${targetYear}. Bạn có thể chuyển sang cập nhật bản ghi đã lưu.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const saved = isEditMode
        ? await outcomeService.updateMyRealExam(activeEditId, formPayload)
        : await outcomeService.submitMyRealExam(formPayload);

      toast.success(
        isEditMode
          ? 'Đã cập nhật điểm thi ĐGNL chính thức thành công.'
          : 'Đã lưu điểm thi ĐGNL chính thức thành công.'
      );
      if (onSaved) await onSaved(saved);
      onClose();
    } catch (err) {
      if (err?.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      const status = err?.status ?? err?.response?.status;
      if (status === 409 && Array.isArray(existingResults)) {
        const matched = existingResults.find(
          (r) =>
            Number(r.examYear) === targetYear &&
            normalizeExamPhase(r.examPhase) === normalizedPhase
        );
        if (matched) setDuplicateRecord(matched);
      }
      setServerError(formatApiError(err, 'Không thể lưu điểm thi ĐGNL chính thức. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-amber-300">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                {isEditMode
                  ? 'Chỉnh sửa điểm thi ĐGNL chính thức'
                  : 'Cập nhật điểm thi ĐGNL ĐHQG-HCM'}
              </h3>
              <p className="text-xs text-blue-200/90">
                Ghi nhận điểm thi chính thức &amp; đối sánh tiến bộ khóa học
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
          {/* Compact Milestone Strip */}
          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/90">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200/70">
              <div className="text-[11px] text-slate-500 font-semibold">Điểm đầu vào</div>
              <div className="text-sm font-black text-slate-900 mt-0.5">
                {baselineScore !== null ? `${baselineScore} / 1200` : 'Chưa có'}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200/70">
              <div className="text-[11px] text-slate-500 font-semibold">Dự báo trước thi</div>
              <div className="text-sm font-black text-blue-700 mt-0.5">
                {forecastScore !== null ? `${forecastScore} / 1200` : 'Chưa có'}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200/70">
              <div className="text-[11px] text-slate-500 font-semibold">Mục tiêu cá nhân</div>
              <div className="text-sm font-black text-emerald-700 mt-0.5">
                {targetScore !== null ? `${targetScore} / 1200` : 'Chưa đặt'}
              </div>
            </div>
          </div>

          {serverError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-2">
              <div className="flex items-start gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
              {duplicateRecord && (
                <button
                  type="button"
                  onClick={() => handleSwitchToDuplicateEdit(duplicateRecord)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa kết quả đã lưu ({duplicateRecord.officialScore} điểm)</span>
                </button>
              )}
            </div>
          )}

          {/* Exam Phase & Exam Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="real-exam-phase" className="block font-bold text-slate-700 mb-1.5">
                Đợt thi ĐGNL chính thức <span className="text-rose-500">*</span>
              </label>
              <select
                id="real-exam-phase"
                value={examPhase}
                onChange={(e) => setExamPhase(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              >
                <option value="PHASE_1">Đợt 1 ĐGNL ĐHQG-HCM</option>
                <option value="PHASE_2">Đợt 2 ĐGNL ĐHQG-HCM</option>
              </select>
              {fieldErrors.examPhase && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">{fieldErrors.examPhase}</p>
              )}
            </div>

            <div>
              <label htmlFor="real-exam-date" className="block font-bold text-slate-700 mb-1.5">
                Ngày dự thi <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="real-exam-date"
                  type="date"
                  max={todayIso}
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
              {fieldErrors.examDate && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">{fieldErrors.examDate}</p>
              )}
            </div>
          </div>

          {/* Official Score 0 - 1200 + Live Gain Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="real-official-score" className="font-bold text-slate-700">
                Điểm thi chính thức (Thang 0 – 1200) <span className="text-rose-500">*</span>
              </label>
              {liveScoreGain !== null && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    liveScoreGain >= 0
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  <TrendingUp className="w-3 h-3" />
                  <span>{liveScoreGain >= 0 ? `+${liveScoreGain}` : liveScoreGain} điểm so với đầu vào</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <input
                id="real-official-score"
                type="number"
                min="0"
                max="1200"
                step="1"
                placeholder="Nhập tổng điểm trên giấy báo điểm (VD: 925)"
                value={officialScore}
                onChange={(e) => setOfficialScore(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base font-black text-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
              <span className="text-xs font-bold text-slate-500 shrink-0">/ 1200 điểm</span>
            </div>
            {fieldErrors.officialScore && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600">
                {fieldErrors.officialScore}
              </p>
            )}
          </div>

          {/* Optional Proof URL */}
          <div>
            <label htmlFor="real-proof-url" className="block font-bold text-slate-700 mb-1.5">
              Liên kết ảnh Giấy báo điểm (Tùy chọn)
            </label>
            <div className="relative">
              <FileCheck2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="real-proof-url"
                type="url"
                placeholder="https://... (đường dẫn ảnh chụp giấy báo điểm nếu có)"
                value={proofImageUrl}
                onChange={(e) => setProofImageUrl(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
            {fieldErrors.proofImageUrl && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600">
                {fieldErrors.proofImageUrl}
              </p>
            )}
          </div>

          {/* Optional Course Rating & Feedback */}
          <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Cảm nhận về khóa học (Tùy chọn)</span>
              <div className="flex items-center gap-1.5">
                {courseRating > 0 && (
                  <span className="text-[11px] font-bold text-amber-700 mr-1">
                    {RATING_LABELS[courseRating]}
                  </span>
                )}
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setCourseRating(courseRating === star ? 0 : star)}
                    aria-label={`${star} sao`}
                    className="p-1 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= courseRating
                          ? 'text-amber-500 fill-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              maxLength={500}
              placeholder="Chia sẻ trải nghiệm ôn luyện của bạn tại V-Eval..."
              value={courseFeedback}
              onChange={(e) => setCourseFeedback(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold shadow-sm transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Đang lưu...'
                  : isEditMode
                    ? 'Lưu thay đổi'
                    : 'Lưu điểm thi thật'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
