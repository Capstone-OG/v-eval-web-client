import React, { useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Bot, CheckCircle2, Clock, HelpCircle, XCircle } from 'lucide-react';
import MathText from './MathText';
import DiagnosticAnswerTree from '../diagnostic/DiagnosticAnswerTree';
import { makeQuestionDragProps } from '../../utils/aiQuestionDrag';
import {
  dedupeReviewQuestions,
  extractAnswerTimeSeconds,
  isRapidClickAnswer,
} from '../../utils/mockExam';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function normalizeOptionItem(opt, idx) {
  if (typeof opt === 'string') {
    const cleaned = opt.replace(/^[A-D]\s*[.):]\s*/i, '').trim();
    return { id: OPTION_LETTERS[idx] || String(idx + 1), content: cleaned || opt };
  }
  return {
    id: String(opt?.optionId || opt?.id || OPTION_LETTERS[idx] || idx + 1).toUpperCase(),
    content: opt?.content || opt?.text || '',
  };
}

/**
 * Shared MUI Answer Review Component with 7-question range chunking ("Câu 1–7", "Câu 8–14", ...)
 * Used in:
 * - StudentHistoryPage (PLAR Practice & Mock Exam history)
 * - StudentMockExamPage & MockAssessmentPage (post-exam answer review)
 */
export default function AttemptAnswerReviewList({
  questions = [],
  chunkSize = 7,
  groupByDomain = false,
  onAskAiTutor,
  allowAiTutor = true,
  actorLabel = 'Bạn',
}) {
  const reviewRef = useRef(null);
  const [filterMinHeight, setFilterMinHeight] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [chunkIndex, setChunkIndex] = useState(0);

  const normalizedQuestions = useMemo(
    () =>
      dedupeReviewQuestions(questions).map((q, idx) => {
        const chosen = String(q.studentChoice || q.selectedOption || q.chosen || '').trim().toUpperCase();
        const correct = String(q.correctChoice || q.correctOption || q.correct || '').trim().toUpperCase();
        const isCorrect =
          typeof q.isCorrect === 'boolean'
            ? q.isCorrect
            : Boolean(chosen && correct && chosen === correct);
        const isUnanswered = !chosen;
        const options = Array.isArray(q.options) ? q.options.map(normalizeOptionItem) : [];
        const timeSpentSeconds = extractAnswerTimeSeconds(q);
        const isRapidClick = !isUnanswered && isRapidClickAnswer({ studentChoice: chosen, timeSpentSeconds });
        return {
          ...q,
          key: q.id || q.questionId || idx,
          number: q.question_number || q.questionOrder || q.number || idx + 1,
          content: q.content || q.question || 'Chưa có nội dung câu hỏi.',
          skillName: q.skillName || q.skill_name || '',
          passageTitle: q.passageTitle || q.passage_title || '',
          passageContent: q.passageContent || q.passage_content || '',
          options,
          chosen,
          correct,
          isCorrect,
          isUnanswered,
          timeSpentSeconds,
          isRapidClick,
          explanation: q.explanation || '',
        };
      }),
    [questions]
  );

  const counts = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let missing = 0;
    let rapid = 0;
    normalizedQuestions.forEach((q) => {
      if (q.hasRecordedAnswer === false) missing += 1;
      else if (q.isUnanswered) unanswered += 1;
      else if (q.isCorrect) correct += 1;
      else wrong += 1;
      if (q.isRapidClick) rapid += 1;
    });
    return { all: normalizedQuestions.length, correct, wrong, unanswered, missing, rapid };
  }, [normalizedQuestions]);

  const filtered = useMemo(() => {
    if (statusFilter === 'CORRECT') return normalizedQuestions.filter((q) => q.isCorrect);
    if (statusFilter === 'WRONG') return normalizedQuestions.filter((q) => !q.isCorrect && !q.isUnanswered);
    if (statusFilter === 'UNANSWERED') return normalizedQuestions.filter((q) => q.isUnanswered && q.hasRecordedAnswer !== false);
    if (statusFilter === 'MISSING') return normalizedQuestions.filter((q) => q.hasRecordedAnswer === false);
    if (statusFilter === 'RAPID') return normalizedQuestions.filter((q) => q.isRapidClick);
    return normalizedQuestions;
  }, [normalizedQuestions, statusFilter]);

  const chunks = useMemo(() => {
    const result = [];
    for (let i = 0; i < filtered.length; i += chunkSize) {
      const slice = filtered.slice(i, i + chunkSize);
      const firstNum = slice[0]?.number ?? i + 1;
      const lastNum = slice[slice.length - 1]?.number ?? i + slice.length;
      result.push({
        index: result.length,
        label: firstNum === lastNum ? `Câu ${firstNum}` : `Câu ${firstNum}–${lastNum}`,
        items: slice,
      });
    }
    return result;
  }, [filtered, chunkSize]);

  const safeChunkIndex = Math.min(chunkIndex, Math.max(0, chunks.length - 1));
  const currentChunk = chunks[safeChunkIndex] || { items: [] };

  const handleFilterChange = (nextFilter) => {
    const root = reviewRef.current;
    if (root) {
      let container = root.parentElement;
      while (container && container !== document.body) {
        if (/auto|scroll/.test(window.getComputedStyle(container).overflowY) && container.scrollHeight > container.clientHeight) break;
        container = container.parentElement;
      }
      const viewportBottom = container && container !== document.body
        ? Math.min(window.innerHeight, container.getBoundingClientRect().bottom)
        : window.innerHeight;
      // Keep enough space below the filters so a short/empty result cannot clamp scrollTop.
      setFilterMinHeight(Math.max(0, Math.ceil(viewportBottom - root.getBoundingClientRect().top)));
    }
    setStatusFilter(nextFilter);
    setChunkIndex(0);
  };

  if (normalizedQuestions.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          p: 3,
          borderRadius: 3,
          textAlign: 'center',
          border: '3px solid rgba(148, 163, 184, 0.65)',
          boxShadow: '0 10px 24px -6px rgba(0, 0, 0, 0.12)',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Chưa có dữ liệu chi tiết từng câu hỏi cho bài làm này.
        </Typography>
      </Paper>
    );
  }

  const ReviewLayout = groupByDomain ? DiagnosticAnswerTree : Stack;

  return (
    <Stack ref={reviewRef} spacing={2.25} sx={{ minHeight: filterMinHeight, overflowAnchor: 'none' }}>
      {/* Filter Bar */}
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" justifyContent="space-between">
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
          {[
            { key: 'ALL', label: `Tất cả (${counts.all})`, color: 'primary' },
            { key: 'CORRECT', label: `Đúng (${counts.correct})`, color: 'success' },
            { key: 'WRONG', label: `Sai (${counts.wrong})`, color: 'error' },
            { key: 'UNANSWERED', label: `Bỏ trống (${counts.unanswered})`, color: 'default' },
            ...(counts.missing > 0 ? [{ key: 'MISSING', label: `Không có dữ liệu (${counts.missing})`, color: 'warning' }] : []),
            ...(counts.rapid > 0 ? [{ key: 'RAPID', label: `Nhanh < 5s (${counts.rapid})`, color: 'warning' }] : []),
          ].map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              color={statusFilter === f.key ? f.color : 'default'}
              variant={statusFilter === f.key ? 'filled' : 'outlined'}
              onClick={() => handleFilterChange(f.key)}
              sx={{ cursor: 'pointer', fontWeight: 700 }}
            />
          ))}
        </Stack>
      </Stack>

      {/* 7-Question Range Chunk Switcher */}
      {!groupByDomain && chunks.length > 1 && (
        <div className="w-full min-w-0 rounded-2xl border-[3px] border-slate-300/90 bg-slate-50/90 p-3.5 space-y-2.5 shadow-[0_6px_16px_-4px_rgba(0,0,0,0.09)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600">
              Chọn cụm câu hỏi để xem nhanh (mỗi cụm {chunkSize} câu):
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Cụm {safeChunkIndex + 1}/{chunks.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 w-full min-w-0">
            {chunks.map((c) => {
              const active = safeChunkIndex === c.index;
              return (
                <button
                  key={c.index}
                  type="button"
                  onClick={() => setChunkIndex(c.index)}
                  className={`whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Question Cards for Current Chunk */}
      <ReviewLayout {...(groupByDomain ? { questions: filtered.map(q => ({ ...q, question_number: q.number, studentChoice: q.chosen })) } : { spacing: 2 })}>
        {(groupByDomain ? filtered : currentChunk.items).map((q) => (
          <Paper
            key={q.key}
            variant="outlined"
            {...(allowAiTutor
              ? makeQuestionDragProps({
                  questionId: q.key,
                  question: q.content,
                  skill: q.skillName,
                  options: q.options.map((o) => `${o.id}. ${o.content}`),
                  selectedWrong: !q.isCorrect ? q.chosen : undefined,
                  correctOption: q.correct,
                })
              : {})}
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: 3,
              cursor: allowAiTutor ? 'grab' : 'default',
              '&:active': allowAiTutor ? { cursor: 'grabbing' } : undefined,
              border: '3px solid',
              borderColor: q.isCorrect ? 'success.main' : q.isUnanswered ? 'rgba(148, 163, 184, 0.65)' : 'error.main',
              boxShadow: '0 10px 24px -6px rgba(0, 0, 0, 0.13), 0 4px 10px -2px rgba(0, 0, 0, 0.06)',
              bgcolor: q.isCorrect
                ? 'rgba(16,185,129,0.03)'
                : q.isUnanswered
                ? 'background.paper'
                : 'rgba(239,68,68,0.03)',
            }}
          >
            <Stack spacing={1.5}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Chip
                      size="small"
                      label={`Câu ${q.number}`}
                      color={q.isCorrect ? 'success' : q.isUnanswered ? 'default' : 'error'}
                      sx={{ fontWeight: 800 }}
                    />
                    {q.isCorrect ? (
                      <Chip icon={<CheckCircle2 size={14} />} size="small" label="Trả lời đúng" color="success" variant="outlined" />
                    ) : q.isUnanswered ? (
                      <Chip icon={<HelpCircle size={14} />} size="small" label={q.hasRecordedAnswer === false ? 'Không có dữ liệu trả lời đã lưu' : 'Chưa chọn đáp án'} variant="outlined" />
                    ) : (
                      <Chip icon={<XCircle size={14} />} size="small" label="Trả lời sai" color="error" variant="outlined" />
                    )}
                    {q.timeSpentSeconds !== null && (
                      <Tooltip
                        arrow
                        placement="top"
                        title={
                          q.isRapidClick
                            ? `Nghi ngờ đánh lụi: trả lời trong ${q.timeSpentSeconds}s (< 5s)`
                            : `Thời gian làm câu này: ${q.timeSpentSeconds}s`
                        }
                      >
                        <span
                          className={`inline-flex items-center justify-center gap-1 ml-1 cursor-help ${
                            q.isRapidClick ? 'text-amber-500' : 'text-slate-400'
                          }`}
                          aria-label={
                            q.isRapidClick
                              ? `Nghi ngờ đánh lụi: ${q.timeSpentSeconds} giây`
                              : `Thời gian làm bài ${q.timeSpentSeconds} giây`
                          }
                        >
                          <Clock size={16} />
                          {q.isRapidClick && <span className="text-xs font-semibold">Nghi ngờ đánh lụi</span>}
                        </span>
                      </Tooltip>
                    )}
                  </div>
                  {q.skillName && (
                    <p className="text-xs font-semibold text-slate-500 leading-snug break-words">
                      Chuyên đề: <span className="text-slate-700">{q.skillName}</span>
                    </p>
                  )}
                </div>

                {allowAiTutor && onAskAiTutor && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="secondary"
                    startIcon={<Bot size={14} />}
                    sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', sm: 'center' }, whiteSpace: 'nowrap' }}
                    onClick={() =>
                      onAskAiTutor({
                        question: q.content,
                        skill: q.skillName,
                        options: q.options.map((o) => `${o.id}. ${o.content}`),
                        selectedWrong: !q.isCorrect ? q.chosen : undefined,
                        correctOption: q.correct,
                      })
                    }
                  >
                    Hỏi Gia sư AI
                  </Button>
                )}
              </div>

              {q.passageContent && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    maxHeight: 190,
                    overflowY: 'auto',
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    {q.passageTitle || 'Ngữ liệu đọc hiểu'}
                  </Typography>
                  <Box sx={{ fontSize: '0.82rem', color: 'text.secondary', lineHeight: 1.6 }}>
                    <MathText text={q.passageContent} />
                  </Box>
                </Box>
              )}

              <Box sx={{ fontSize: '0.92rem', fontWeight: 600, color: 'text.primary', lineHeight: 1.65 }}>
                <MathText text={q.content} />
              </Box>

              {q.options.length > 0 ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 1 }}>
                  {q.options.map((opt) => {
                    const isRightOpt = q.correct && opt.id === q.correct;
                    const isChosenOpt = q.chosen && opt.id === q.chosen;
                    const isWrongChosen = isChosenOpt && !q.isCorrect;

                    return (
                      <Box
                        key={opt.id}
                        sx={{
                          p: 1.25,
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: isRightOpt
                            ? 'success.main'
                            : isWrongChosen
                            ? 'error.main'
                            : 'divider',
                          bgcolor: isRightOpt
                            ? 'rgba(16,185,129,0.1)'
                            : isWrongChosen
                            ? 'rgba(239,68,68,0.09)'
                            : 'background.paper',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 1,
                        }}
                      >
                        <Chip
                          label={opt.id}
                          size="small"
                          color={isRightOpt ? 'success' : isWrongChosen ? 'error' : 'default'}
                          sx={{ height: 22, minWidth: 26, fontWeight: 800, fontSize: '0.72rem' }}
                        />
                        <Box sx={{ flex: 1, fontSize: '0.84rem', lineHeight: 1.5 }}>
                          <MathText text={opt.content} />
                          {isRightOpt && (
                            <Typography component="span" variant="caption" sx={{ ml: 1, fontWeight: 800, color: 'success.dark' }}>
                              (Đáp án đúng)
                            </Typography>
                          )}
                          {isWrongChosen && (
                            <Typography component="span" variant="caption" sx={{ ml: 1, fontWeight: 800, color: 'error.dark' }}>
                              ({actorLabel} đã chọn)
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              ) : (
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={q.isCorrect ? 'success' : 'error'}
                    label={`${actorLabel} chọn: ${q.chosen || 'Bỏ trống'}`}
                  />
                  {q.correct && (
                    <Chip size="small" color="success" label={`Đáp án đúng: ${q.correct}`} />
                  )}
                </Stack>
              )}

              {q.explanation && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'rgba(79,70,229,0.05)',
                    border: '1px solid',
                    borderColor: 'rgba(79,70,229,0.18)',
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', display: 'block', mb: 0.5 }}>
                    Lời giải chi tiết:
                  </Typography>
                  <Box sx={{ fontSize: '0.82rem', color: 'text.secondary', lineHeight: 1.6 }}>
                    <MathText text={q.explanation} />
                  </Box>
                </Box>
              )}
            </Stack>
          </Paper>
        ))}
      </ReviewLayout>

      {/* Bottom Prev / Next Chunk Navigation */}
      {!groupByDomain && chunks.length > 1 && (
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Button
            size="small"
            variant="outlined"
            disabled={safeChunkIndex <= 0}
            onClick={() => setChunkIndex((i) => Math.max(0, i - 1))}
          >
            ← Cụm trước
          </Button>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
            Đang xem {currentChunk.label} ({safeChunkIndex + 1}/{chunks.length})
          </Typography>
          <Button
            size="small"
            variant="outlined"
            disabled={safeChunkIndex >= chunks.length - 1}
            onClick={() => setChunkIndex((i) => Math.min(chunks.length - 1, i + 1))}
          >
            Cụm tiếp theo →
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
