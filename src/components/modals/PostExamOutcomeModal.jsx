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
    <div data-portal="student" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#332E28]/50 backdrop-blur-xs font-sans">
      <div className="relative w-[min(95vw,960px)] max-h-[90dvh] bg-[#FFFDF8] rounded-2xl shadow-2xl border-[1.5px] border-[#C9BFAE] overflow-hidden flex flex-col text-[#332E28]">
        {/* Pastel Paper Header */}
        <div className="px-6 py-4 bg-[#FAF6EC] border-b border-dashed border-[#DDD4C2] flex items-center justify-between shrink-0 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFF6CC] border border-[#E4CB7E] flex items-center justify-center text-[#9F6F1F] shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-handwriting-bold text-lg sm:text-xl font-bold text-[#2F2B25] leading-snug">
                {isEditMode
                  ? 'Chỉnh sửa điểm thi ĐGNL chính thức'
                  : 'Cập nhật điểm thi ĐGNL ĐHQG-HCM'}
              </h3>
              <p className="text-xs text-[#6B6356] font-medium">
                Ghi nhận điểm thi chính thức &amp; đối sánh tiến bộ khóa học
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 rounded-xl border border-[#DDD4C2] bg-white text-[#61594E] hover:text-[#2F2B25] hover:bg-[#FFF8DD] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wide Horizontal 2-Column Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
          <div className="flex-1 min-h-0 overflow-y-auto p-6 text-xs">
            {serverError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#FFF1EB] border border-[#E8B1A5] text-[#963F34] space-y-2">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-[#C45A4C] shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
                {duplicateRecord && (
                  <button
                    type="button"
                    onClick={() => handleSwitchToDuplicateEdit(duplicateRecord)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C45A4C] hover:bg-[#A6473B] text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Chỉnh sửa kết quả đã lưu ({duplicateRecord.officialScore} điểm)</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Exam Info & Score Inputs */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="real-exam-phase" className="block font-bold text-[#3A352F] mb-1.5">
                      Đợt thi ĐGNL chính thức <span className="text-[#C45A4C]">*</span>
                    </label>
                    <select
                      id="real-exam-phase"
                      value={examPhase}
                      onChange={(e) => setExamPhase(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFEFA] border-[1.5px] border-[#DDD4C2] font-bold text-[#2F2B25] focus:bg-white focus:outline-none focus:border-[#357A5A]"
                    >
                      <option value="PHASE_1">Đợt 1 ĐGNL ĐHQG-HCM</option>
                      <option value="PHASE_2">Đợt 2 ĐGNL ĐHQG-HCM</option>
                    </select>
                    {fieldErrors.examPhase && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C45A4C]">{fieldErrors.examPhase}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="real-exam-date" className="block font-bold text-[#3A352F] mb-1.5">
                      Ngày dự thi <span className="text-[#C45A4C]">*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#8A8174] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="real-exam-date"
                        type="date"
                        max={todayIso}
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FFFEFA] border-[1.5px] border-[#DDD4C2] font-bold text-[#2F2B25] focus:bg-white focus:outline-none focus:border-[#357A5A]"
                      />
                    </div>
                    {fieldErrors.examDate && (
                      <p className="mt-1 text-[11px] font-semibold text-[#C45A4C]">{fieldErrors.examDate}</p>
                    )}
                  </div>
                </div>

                {/* Official Score 0 - 1200 + Live Gain Preview */}
                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                    <label htmlFor="real-official-score" className="font-bold text-[#3A352F]">
                      Điểm thi chính thức (Thang 0 – 1200) <span className="text-[#C45A4C]">*</span>
                    </label>
                    {liveScoreGain !== null && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                          liveScoreGain >= 0
                            ? 'bg-[#ECF6F0] text-[#225C41] border border-[#A7D4BC]'
                            : 'bg-[#FFF6CC] text-[#7A5316] border border-[#E4CB7E]'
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
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FFFEFA] border-[1.5px] border-[#DDD4C2] text-base font-extrabold text-[#2F6FA8] tabular-nums focus:bg-white focus:outline-none focus:border-[#2F6FA8]"
                    />
                    <span className="text-xs font-bold text-[#6B6356] shrink-0">/ 1200 điểm</span>
                  </div>
                  {fieldErrors.officialScore && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C45A4C]">
                      {fieldErrors.officialScore}
                    </p>
                  )}
                </div>

                {/* Optional Proof URL */}
                <div>
                  <label htmlFor="real-proof-url" className="block font-bold text-[#3A352F] mb-1.5">
                    Liên kết ảnh Giấy báo điểm (Tùy chọn)
                  </label>
                  <div className="relative">
                    <FileCheck2 className="w-4 h-4 text-[#8A8174] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="real-proof-url"
                      type="url"
                      placeholder="https://... (đường dẫn ảnh chụp giấy báo điểm nếu có)"
                      value={proofImageUrl}
                      onChange={(e) => setProofImageUrl(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#FFFEFA] border-[1.5px] border-[#DDD4C2] font-medium text-[#2F2B25] focus:bg-white focus:outline-none focus:border-[#357A5A]"
                    />
                  </div>
                  {fieldErrors.proofImageUrl && (
                    <p className="mt-1 text-[11px] font-semibold text-[#C45A4C]">
                      {fieldErrors.proofImageUrl}
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column: Milestones Comparison + Course Feedback */}
              <div className="lg:col-span-5 space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-2xl bg-[#FAF7F0] border border-[#DDD4C2]">
                    <div className="text-[11px] text-[#6B6356] font-semibold">Đầu vào</div>
                    <div className="text-sm font-extrabold text-[#2F2B25] mt-0.5 tabular-nums">
                      {baselineScore !== null ? baselineScore : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#EEF6FD] border border-[#BFD9F2]">
                    <div className="text-[11px] text-[#225684] font-semibold">Dự báo</div>
                    <div className="text-sm font-extrabold text-[#1D4E7B] mt-0.5 tabular-nums">
                      {forecastScore !== null ? forecastScore : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#ECF6F0] border border-[#A7D4BC]">
                    <div className="text-[11px] text-[#225C41] font-semibold">Mục tiêu</div>
                    <div className="text-sm font-extrabold text-[#1D523A] mt-0.5 tabular-nums">
                      {targetScore !== null ? targetScore : '—'}
                    </div>
                  </div>
                </div>

                {/* Optional Course Rating & Feedback */}
                <div className="p-4 rounded-2xl bg-[#FFFBEB] border-[1.5px] border-[#E6D18C] space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-[#7A5316]">Cảm nhận khóa học (Tùy chọn)</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setCourseRating(courseRating === star ? 0 : star)}
                          aria-label={`${star} sao`}
                          className="p-1 rounded-lg hover:bg-[#FFF6CC] transition-colors cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= courseRating
                                ? 'text-[#C59528] fill-[#EAB308]'
                                : 'text-[#D6CEBE]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  {courseRating > 0 && (
                    <div className="text-[11px] font-bold text-[#9F6F1F]">
                      {RATING_LABELS[courseRating]}
                    </div>
                  )}
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder="Chia sẻ trải nghiệm ôn luyện của bạn tại V-Eval..."
                    value={courseFeedback}
                    onChange={(e) => setCourseFeedback(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E4CB7E] font-medium text-[#2F2B25] focus:outline-none focus:border-[#C59528] resize-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="shrink-0 px-6 py-3.5 bg-[#FAF6EC] border-t border-[#E3DAC9] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="student-btn-paper px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="student-btn-primary inline-flex items-center gap-1.5 px-5 py-2 disabled:opacity-60 text-xs font-bold cursor-pointer"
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
