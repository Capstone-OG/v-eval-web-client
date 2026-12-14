import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import {
  Database,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  CheckCircle2,
  Clock,
  FileText,
  X,
  Send,
  Calendar,
  Tag,
  AlertCircle,
  Loader2,
  Filter,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { formatSubjectLabel, formatExamDate } from '../../../utils/examParserUtils.js';

const FILTER_SUBJECTS = [
  { code: 'ALL', label: 'Tất cả môn' },
  { code: 'MATH', label: 'Toán' },
  { code: 'VIET', label: 'Tiếng Việt' },
  { code: 'ENGL', label: 'Tiếng Anh' },
  { code: 'PHYS', label: 'Vật lý' },
  { code: 'CHEM', label: 'Hóa học' },
  { code: 'BIOL', label: 'Sinh học' },
  { code: 'HIST', label: 'Lịch sử' },
  { code: 'GEO', label: 'Địa lý' },
  { code: 'LOGIC', label: 'Logic' },
  { code: 'GENERAL', label: 'Tổng hợp ĐGNL' }
];

const EXAM_TAG_FILTERS = [
  { id: 'ALL', label: 'Tất cả', match: () => true },
  { id: 'FULL_MOCK', label: 'Full Mock ĐGNL', match: (e) => String(e.examCategory || '').toUpperCase() === 'FULL_MOCK' },
  { id: 'GENERAL_DGNL', label: 'Tổng hợp ĐGNL', match: (e) => String(e.subjectCode || 'GENERAL').toUpperCase() === 'GENERAL' },
  { id: 'DIAGNOSTIC', label: 'Đầu vào (Diagnostic)', match: (e) => String(e.examCategory || '').toUpperCase() === 'DIAGNOSTIC' },
  { id: 'SUBJECT_PRACTICE', label: 'Luyện theo môn', match: (e) => String(e.examCategory || '').toUpperCase() === 'SUBJECT_PRACTICE' },
  { id: 'TOPICAL_PRACTICE', label: 'Luyện chuyên đề', match: (e) => String(e.examCategory || '').toUpperCase() === 'TOPICAL_PRACTICE' },
  { id: 'QUIZ', label: 'Quiz', match: (e) => String(e.examCategory || '').toUpperCase() === 'QUIZ' }
];

function formatCategoryBadge(category) {
  const cat = String(category || '').toUpperCase();
  if (cat === 'FULL_MOCK') return { label: 'Full Mock', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
  if (cat === 'DIAGNOSTIC') return { label: 'Đầu vào', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  if (cat === 'SUBJECT_PRACTICE') return { label: 'Theo môn', cls: 'bg-blue-50/70 text-blue-700 border-blue-200' };
  if (cat === 'TOPICAL_PRACTICE') return { label: 'Chuyên đề', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  if (cat === 'QUIZ') return { label: 'Quiz', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  return null;
}

const EXAMS_PER_PAGE = 9;

const getExamPageTokens = (current, total) => {
  if (total <= 5) return Array.from({ length: total }, (_, idx) => idx + 1);
  const tokens = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) tokens.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) tokens.push(p);
  if (end < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
};

const QUESTION_COUNT_FILTERS = [
  { id: 'all', label: 'Mọi số câu', match: () => true },
  { id: 'lte30', label: '≤ 30 câu', match: (n) => n > 0 && n <= 30 },
  { id: '31_60', label: '31 – 60 câu', match: (n) => n >= 31 && n <= 60 },
  { id: '61_119', label: '61 – 119 câu', match: (n) => n >= 61 && n <= 119 },
  { id: 'gte120', label: '≥ 120 câu', match: (n) => n >= 120 }
];

function useFilteredExams(exams, query, subjectFilter, statusFilter, tagFilter = 'ALL', countFilter = 'all') {
  return useMemo(() => {
    const q = (query || '').trim().toLowerCase();
    const activeTag = EXAM_TAG_FILTERS.find((t) => t.id === tagFilter) || EXAM_TAG_FILTERS[0];
    const activeCount = QUESTION_COUNT_FILTERS.find((c) => c.id === countFilter) || QUESTION_COUNT_FILTERS[0];
    return (exams || []).filter((e) => {
      const code = (e.subjectCode || 'GENERAL').toUpperCase();
      const totalQ = Number(e.totalQuestions || 0);
      if (subjectFilter !== 'ALL' && code !== subjectFilter) return false;
      if (statusFilter === 'published' && !e.isPublished) return false;
      if (statusFilter === 'draft' && e.isPublished) return false;
      if (!activeTag.match(e)) return false;
      if (!activeCount.match(totalQ)) return false;
      if (!q) return true;
      const titleMatch = (e.title || '').toLowerCase().includes(q);
      const subjectMatch = code.toLowerCase().includes(q) || formatSubjectLabel(code).toLowerCase().includes(q);
      const catMatch = (e.examCategory || '').toLowerCase().includes(q);
      return titleMatch || subjectMatch || catMatch;
    });
  }, [exams, query, subjectFilter, statusFilter, tagFilter, countFilter]);
}

/**
 * Inline Database Saved Exams Grid shown on Home Hub below PDF Upload Box
 */
export function ExamDatabaseCardsGrid({
  exams = [],
  loading = false,
  error = null,
  activeExamId = null,
  busyExamId = null,
  page: controlledPage,
  onPageChange,
  onRefresh,
  onSelectExam,
  onPublishExam,
  onDeleteExam
}) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('ALL');
  const [countFilter, setCountFilter] = useState('all');
  const [internalPage, setInternalPage] = useState(1);

  const page = controlledPage ?? internalPage;
  const setPage = (next) => {
    const resolved = typeof next === 'function' ? next(page) : next;
    if (onPageChange) onPageChange(resolved);
    else setInternalPage(resolved);
  };

  const canManage = Boolean(onPublishExam || onDeleteExam);

  const tagCounts = useMemo(() => {
    const map = {};
    EXAM_TAG_FILTERS.forEach((t) => {
      map[t.id] = (exams || []).filter((e) => t.match(e)).length;
    });
    return map;
  }, [exams]);

  const filtered = useFilteredExams(exams, search, subjectFilter, statusFilter, tagFilter, countFilter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / EXAMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startOffset = (safePage - 1) * EXAMS_PER_PAGE;
  const paginatedExams = filtered.slice(startOffset, startOffset + EXAMS_PER_PAGE);
  const startIdx = filtered.length === 0 ? 0 : startOffset + 1;
  const endIdx = Math.min(startOffset + EXAMS_PER_PAGE, filtered.length);

  return (
    <section className="rounded-2xl border-2 border-slate-300/90 bg-white shadow-[0_14px_36px_-8px_rgba(71,85,105,0.26),0_6px_16px_-4px_rgba(71,85,105,0.16)] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b-2 border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-[0_4px_10px_-2px_rgba(37,99,235,0.45)]">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900">
                Danh sách đề thi
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 tabular-nums">
                {filtered.length} đề
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {canManage
                ? 'Xem trực quan, chỉnh sửa, phê duyệt xuất bản hoặc xóa đề thi.'
                : 'Chọn đề thi bất kỳ để xem chi tiết câu hỏi, đáp án và ma trận.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRefresh?.(true)}
          disabled={loading}
          className="min-h-[36px] px-3.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="px-5 py-3.5 border-b-2 border-slate-200 bg-slate-50/55 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo tên đề thi, môn học..."
              className="w-full min-h-[36px] pl-9 pr-3 rounded-xl border-2 border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            <Select
              size="small"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setPage(1);
              }}
              sx={{
                height: 36,
                minWidth: 135,
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#334155',
                bgcolor: '#fff',
                borderRadius: '12px',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0', borderWidth: '2px' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1' },
                '& .MuiSelect-select': { py: 0.5, pl: 1.25, pr: '28px !important' }
              }}
            >
              {FILTER_SUBJECTS.map((s) => (
                <MenuItem key={s.code} value={s.code} sx={{ fontSize: '0.78rem' }}>
                  {s.label}
                </MenuItem>
              ))}
            </Select>

            {canManage && (
              <Select
                size="small"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                sx={{
                  height: 36,
                  minWidth: 140,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#334155',
                  bgcolor: '#fff',
                  borderRadius: '12px',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0', borderWidth: '2px' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1' },
                  '& .MuiSelect-select': { py: 0.5, pl: 1.25, pr: '28px !important' }
                }}
              >
                <MenuItem value="all" sx={{ fontSize: '0.78rem' }}>Mọi trạng thái</MenuItem>
                <MenuItem value="published" sx={{ fontSize: '0.78rem' }}>Đã xuất bản</MenuItem>
                <MenuItem value="draft" sx={{ fontSize: '0.78rem' }}>Chờ duyệt / Nháp</MenuItem>
              </Select>
            )}

            <Select
              size="small"
              value={countFilter}
              onChange={(e) => {
                setCountFilter(e.target.value);
                setPage(1);
              }}
              sx={{
                height: 36,
                minWidth: 125,
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#334155',
                bgcolor: '#fff',
                borderRadius: '12px',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0', borderWidth: '2px' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1' },
                '& .MuiSelect-select': { py: 0.5, pl: 1.25, pr: '28px !important' }
              }}
            >
              {QUESTION_COUNT_FILTERS.map((c) => (
                <MenuItem key={c.id} value={c.id} sx={{ fontSize: '0.78rem' }}>
                  {c.label}
                </MenuItem>
              ))}
            </Select>
          </div>
        </div>

        {/* Tag Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {EXAM_TAG_FILTERS.filter((t) => t.id === 'ALL' || (tagCounts[t.id] || 0) > 0).map((t) => {
            const active = tagFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTagFilter(t.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs border-2 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-[0_4px_12px_-3px_rgba(37,99,235,0.45)]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900 font-semibold'
                }`}
              >
                {t.label}{' '}
                <span className={`tabular-nums ${active ? 'text-white/85' : 'text-slate-400'}`}>
                  ({tagCounts[t.id] || 0})
                </span>
              </button>
            );
          })}
          {(tagFilter !== 'ALL' || subjectFilter !== 'ALL' || statusFilter !== 'all' || countFilter !== 'all' || search.trim()) && (
            <button
              type="button"
              onClick={() => {
                setTagFilter('ALL');
                setSubjectFilter('ALL');
                setStatusFilter('all');
                setCountFilter('all');
                setSearch('');
                setPage(1);
              }}
              className="ml-auto px-2.5 py-1 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 bg-slate-50/30">
        {loading && exams.length === 0 ? (
          <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
            <span className="text-xs font-medium">Đang tải danh sách đề thi...</span>
          </div>
        ) : error ? (
          <div className="p-5 rounded-xl border-2 border-dashed border-rose-300 bg-rose-50/70 text-rose-800 text-center space-y-2">
            <AlertCircle className="w-6 h-6 text-rose-500 mx-auto" />
            <div className="text-xs font-bold">Không thể kết nối tới Content Service</div>
            <div className="text-[11.5px] text-rose-700/90">{error}</div>
            <button
              type="button"
              onClick={() => onRefresh?.(true)}
              className="mt-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Thử kết nối lại
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 px-4 rounded-xl border-2 border-dashed border-slate-200 bg-white text-center space-y-1.5">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">
              {exams.length === 0 ? 'Chưa có đề thi nào trong kho' : 'Không tìm thấy đề thi phù hợp bộ lọc'}
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {exams.length === 0
                ? 'Chưa có đề thi nào được xuất bản trong hệ thống.'
                : 'Thử xóa từ khóa tìm kiếm hoặc chọn "Tất cả môn" để xem toàn bộ kho đề.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedExams.map((exam) => {
              const isBusy = busyExamId === exam.examId;
              const isActive = activeExamId && activeExamId === exam.examId;
              const catBadge = formatCategoryBadge(exam.examCategory);
              return (
                <div
                  key={exam.examId}
                  className={`group rounded-2xl border-2 p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                    isActive
                      ? 'border-blue-600 bg-blue-50/20 shadow-[0_10px_24px_-6px_rgba(37,99,235,0.24)]'
                      : 'border-slate-200 bg-white hover:border-blue-400 shadow-[0_8px_20px_-6px_rgba(71,85,105,0.20),0_3px_8px_-2px_rgba(71,85,105,0.12)] hover:shadow-[0_12px_28px_-6px_rgba(71,85,105,0.26)] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <h3
                        className="text-[14px] font-bold text-slate-900 group-hover:text-blue-700 line-clamp-2 leading-snug transition-colors"
                        title={exam.title}
                      >
                        {exam.title || 'Đề thi chưa đặt tên'}
                      </h3>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                          exam.isPublished
                            ? 'bg-slate-50 text-slate-700 border-slate-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {exam.isPublished ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Đã duyệt</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>Chờ duyệt</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/80">
                        <Tag className="w-3 h-3" />
                        {formatSubjectLabel(exam.subjectCode)}
                      </span>
                      {catBadge && (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border ${catBadge.cls}`}>
                          {catBadge.label}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium tabular-nums">
                      <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        {exam.totalQuestions || 0} câu
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {exam.durationMinutes || 150} phút
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {exam.createdAtVn || formatExamDate(exam.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t-2 border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onSelectExam?.(exam)}
                      className="flex-1 min-h-[36px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 border-2 border-blue-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_4px_12px_-3px_rgba(37,99,235,0.4)] transition-all cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>Xem Đề</span>
                    </button>

                    {!exam.isPublished && onPublishExam && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onPublishExam(exam)}
                        title="Phê duyệt & xuất bản đề thi"
                        className="min-h-[36px] px-3 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border-2 border-blue-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Duyệt</span>
                      </button>
                    )}

                    {onDeleteExam && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDeleteExam(exam)}
                        title="Xóa đề thi khỏi Database"
                        className="min-h-[36px] px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border-2 border-slate-200 hover:border-rose-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t-2 border-slate-200 bg-white text-xs">
          <span className="text-slate-500 tabular-nums">
            Hiển thị <strong className="font-semibold text-slate-800">{startIdx}–{endIdx}</strong> trên{' '}
            <strong className="font-semibold text-slate-800">{filtered.length}</strong> đề thi
          </span>

          {totalPages > 1 && (
            <nav aria-label="Phân trang danh sách đề thi" className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Trang trước"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {getExamPageTokens(safePage, totalPages).map((token) =>
                typeof token === 'string' ? (
                  <span key={token} className="px-1.5 text-slate-400 select-none">…</span>
                ) : (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setPage(token)}
                    aria-current={safePage === token ? 'page' : undefined}
                    className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      safePage === token
                        ? 'bg-blue-600 border-2 border-blue-600 text-white shadow-2xs'
                        : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {token}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Trang sau"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-slate-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Modal Quick-Switcher (MUI Dialog) để chọn & đổi đề thi gọn gàng, sạch sẽ
 */
export default function DirectorExamDatabaseModal({
  isOpen,
  onClose,
  exams = [],
  loading = false,
  activeExamId = null,
  busyExamId = null,
  onRefresh,
  onSelectExam,
  onPublishExam,
  onDeleteExam
}) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('ALL');
  const [countFilter, setCountFilter] = useState('all');

  const filtered = useFilteredExams(exams, search, subjectFilter, statusFilter, tagFilter, countFilter);

  return (
    <Dialog
      open={Boolean(isOpen)}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '14px',
          border: '1px solid #cbd5e1',
          maxHeight: '85vh'
        }
      }}
    >
      <DialogTitle sx={{ px: 2.5, py: 2, borderBottom: '1px solid #e2e8f0' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Stack direction="row" alignItems="center" spacing={1.25}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
              Đổi Đề Thi
            </Typography>
            <Chip
              size="small"
              label={`${filtered.length}/${exams.length} đề`}
              variant="outlined"
              sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, borderColor: '#cbd5e1' }}
            />
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <Tooltip title="Làm mới danh sách">
              <span>
                <IconButton size="small" onClick={() => onRefresh?.(true)} disabled={loading}>
                  <RefreshCw className={`w-4 h-4 text-slate-600 ${loading ? 'animate-spin' : ''}`} />
                </IconButton>
              </span>
            </Tooltip>
            <IconButton size="small" onClick={onClose} aria-label="Đóng">
              <X className="w-4 h-4 text-slate-500" />
            </IconButton>
          </Stack>
        </Stack>
      </DialogTitle>

      <Box sx={{ px: 2.5, py: 1.5, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
          <TextField
            size="small"
            fullWidth
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên đề thi, môn học..."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search className="w-4 h-4 text-slate-400" />
                </InputAdornment>
              ),
              sx: { bgcolor: '#fff', borderRadius: '10px', fontSize: '0.82rem' }
            }}
          />
          <TextField
            select
            size="small"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '10px', fontSize: '0.82rem' } }}
          >
            {FILTER_SUBJECTS.map((s) => (
              <MenuItem key={s.code} value={s.code}>{s.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            sx={{ minWidth: 155, '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '10px', fontSize: '0.82rem' } }}
          >
            {EXAM_TAG_FILTERS.map((t) => (
              <MenuItem key={t.id} value={t.id}>{t.label}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: 135, '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '10px', fontSize: '0.82rem' } }}
          >
            <MenuItem value="all">Mọi trạng thái</MenuItem>
            <MenuItem value="published">Đã duyệt</MenuItem>
            <MenuItem value="draft">Chờ duyệt</MenuItem>
          </TextField>
          <TextField
            select
            size="small"
            value={countFilter}
            onChange={(e) => setCountFilter(e.target.value)}
            sx={{ minWidth: 125, '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '10px', fontSize: '0.82rem' } }}
          >
            {QUESTION_COUNT_FILTERS.map((c) => (
              <MenuItem key={c.id} value={c.id}>{c.label}</MenuItem>
            ))}
          </TextField>
        </Stack>
      </Box>

      <DialogContent sx={{ p: 2.5 }}>
        {loading && exams.length === 0 ? (
          <Stack alignItems="center" spacing={1} sx={{ py: 6, color: 'text.secondary' }}>
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <Typography variant="caption">Đang tải danh sách đề thi...</Typography>
          </Stack>
        ) : filtered.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="body2">Không tìm thấy đề thi nào phù hợp.</Typography>
          </Box>
        ) : (
          <Stack spacing={1.25}>
            {filtered.map((exam) => {
              const isBusy = busyExamId === exam.examId;
              const isActive = Boolean(activeExamId && activeExamId === exam.examId);
              return (
                <Paper
                  key={exam.examId}
                  variant="outlined"
                  onClick={() => !isBusy && onSelectExam?.(exam)}
                  sx={{
                    p: 1.5,
                    borderRadius: '10px',
                    cursor: isBusy ? 'wait' : 'pointer',
                    borderColor: isActive ? 'primary.main' : '#cbd5e1',
                    bgcolor: isActive ? 'rgba(79,70,229,0.04)' : '#fff',
                    transition: 'all 0.15s',
                    '&:hover': { borderColor: 'primary.main', bgcolor: 'rgba(79,70,229,0.03)' }
                  }}
                >
                  <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={1.5}>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 0.4 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }} noWrap>
                          {exam.title || 'Đề thi chưa đặt tên'}
                        </Typography>
                        <Chip
                          size="small"
                          label={exam.isPublished ? 'Đã duyệt' : 'Chờ duyệt'}
                          color={exam.isPublished ? 'success' : 'warning'}
                          variant="outlined"
                          sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                        />
                        {isActive && (
                          <Chip
                            size="small"
                            label="Đang mở"
                            color="primary"
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        )}
                      </Stack>
                      <Stack direction="row" alignItems="center" spacing={1.25} flexWrap="wrap" useFlexGap sx={{ fontSize: '0.74rem', color: 'text.secondary' }}>
                        <span className="font-semibold text-indigo-700">{formatSubjectLabel(exam.subjectCode)}</span>
                        <span>•</span>
                        <span>{exam.totalQuestions || 0} câu</span>
                        <span>•</span>
                        <span>{exam.durationMinutes || 150} phút</span>
                        <span>•</span>
                        <span>{exam.createdAtVn || formatExamDate(exam.createdAt)}</span>
                      </Stack>
                    </Box>

                    <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="small"
                        variant={isActive ? 'outlined' : 'contained'}
                        color="primary"
                        disabled={isBusy}
                        startIcon={isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                        onClick={() => onSelectExam?.(exam)}
                        sx={{ height: 30, px: 1.5, fontSize: '0.75rem', borderRadius: '8px' }}
                      >
                        {isActive ? 'Đang xem' : 'Mở đề'}
                      </Button>

                      {!exam.isPublished && onPublishExam && (
                        <Tooltip title="Phê duyệt & xuất bản">
                          <span>
                            <IconButton
                              size="small"
                              color="primary"
                              disabled={isBusy}
                              onClick={() => onPublishExam(exam)}
                              sx={{ border: '1px solid #cbd5e1', borderRadius: '8px' }}
                            >
                              <Send className="w-3.5 h-3.5" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}

                      {onDeleteExam && (
                        <Tooltip title="Xóa đề thi">
                          <span>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={isBusy}
                              onClick={() => onDeleteExam(exam)}
                              sx={{ border: '1px solid #fecdd3', bgcolor: '#fff1f2', borderRadius: '8px' }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
