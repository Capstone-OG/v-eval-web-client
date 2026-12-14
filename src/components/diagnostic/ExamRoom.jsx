import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  Layers
} from 'lucide-react';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Collapse,
  Dialog,
  Divider,
  Stack,
  Toolbar,
  Typography
} from '@mui/material';
import MathText from '../common/MathText';
import ExamRichContent from '../curriculum/ExamRichContent';
import { AnswerLetterCircle } from '../student/StationeryDoodles';
import apiClient from '../../services/apiClient';
import { resolveExamMediaUrl } from '../../utils/examParserUtils';
import { DOMAINS } from './diagnosticData';
import { cleanVietnameseDiacritics } from '../../utils/vietnameseUtils';

/**
 * Tách các bảng Markdown chuẩn (| ... |) ra khỏi nội dung câu hỏi để hiển thị gọn trong Dropdown (Zero hardcode).
 */
function splitMarkdownTables(rawText) {
  if (!rawText || typeof rawText !== 'string') return { cleanText: rawText || '', tables: [] };

  const lines = rawText.split(/\r?\n/);
  const remainingLines = [];
  const tables = [];

  let i = 0;
  while (i < lines.length) {
    const l1 = lines[i].trim();
    const l2 = i + 1 < lines.length ? lines[i + 1].trim() : '';
    if (l1.startsWith('|') && l1.endsWith('|') && /^\|[\s:|-]+\|$/.test(l2)) {
      const parseRow = (line) =>
        line
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(l1);
      const rows = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().startsWith('|') && lines[j].trim().endsWith('|')) {
        rows.push(parseRow(lines[j].trim()));
        j++;
      }
      if (headers.length >= 2 && rows.length >= 1) {
        tables.push({ headers, rows });
        i = j;
        continue;
      }
    }
    remainingLines.push(lines[i]);
    i++;
  }

  return {
    cleanText: remainingLines.join('\n').trim(),
    tables
  };
}

function SimulatedTableDropdown({ tables, questionKey }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [questionKey]);

  if (!tables || tables.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#D4CBB8] bg-[#FFFFFF] shadow-2xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-2.5 bg-[#FAF6EC] hover:bg-[#EEF6FD]/70 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
      >
        <span className="text-xs font-semibold text-[#332E28]">Bảng số liệu</span>
        <div className="flex items-center gap-1 text-[11px] font-medium text-[#6B6356] shrink-0">
          <span>{open ? 'Thu gọn' : 'Mở bảng'}</span>
          <ChevronDown className={`w-4 h-4 text-[#6B6356] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      <Collapse in={open} timeout="auto">
        <div className="border-t border-[#E3DAC9] overflow-x-auto p-3 bg-[#FFFFFF] space-y-3">
          {tables.map((tableData, tIdx) => (
            <table key={tIdx} className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="bg-[#EEF6FD] border-b border-[#C9DDF0]">
                  {tableData.headers.map((h, idx) => (
                    <th
                      key={idx}
                      className={`py-2 px-3 font-semibold text-[#264B6E] border-r last:border-r-0 border-[#D9E5F0] ${
                        idx === 0 ? 'text-left' : 'text-center'
                      }`}
                    >
                      <MathText text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC9]">
                {tableData.rows.map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-[#FAF7EE]/70' : 'bg-[#FFFFFF]'}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-2 px-3 border-r last:border-r-0 border-[#E6DEC9] ${
                          cIdx === 0 ? 'font-semibold text-[#332E28] text-left' : 'text-[#4E473E] text-center tabular-nums'
                        }`}
                      >
                        <MathText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </Collapse>
    </div>
  );
}

export function ExamRoomHeader({
  examData,
  questionCount,
  timeRemaining,
  isFullscreen,
  tabSwitchCount,
  requestFullScreenMode,
  handlePromptSubmitExam
}) {
  const formatTime = (seconds) =>
    `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

  const isCriticalTime = Number(timeRemaining) > 0 && Number(timeRemaining) <= 300;
  const isLowTime = Number(timeRemaining) > 300 && Number(timeRemaining) <= 900;

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        flexShrink: 0,
        bgcolor: '#FFFDF7',
        borderBottom: '1.5px solid #DDD3C0',
        boxShadow: '0 2px 10px rgba(74, 64, 48, 0.06)',
        zIndex: 40,
        pt: isFullscreen ? 2 : 0,
        transition: 'padding 0.2s ease'
      }}
    >
      <Toolbar
        sx={{
          minHeight: { xs: 56, sm: 60 },
          px: { xs: 2, sm: 3 },
          maxWidth: 1480,
          width: '100%',
          mx: 'auto',
          justifyContent: 'space-between',
          gap: 2
        }}
      >
        {/* Left: Clean Paper Exam Header Title & Count */}
        <Box sx={{ minWidth: 0, flex: 1, display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Typography
            variant="subtitle2"
            noWrap
            sx={{
              fontWeight: 700,
              color: '#332E28',
              fontSize: { xs: '0.85rem', sm: '0.94rem' },
              letterSpacing: '-0.01em'
            }}
          >
            {examData?.title || 'Bài Đánh Giá Năng Lực Đầu Vào'}
          </Typography>
          <Chip
            label={`${questionCount} câu`}
            size="small"
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              height: 24,
              fontSize: '0.72rem',
              fontWeight: 700,
              bgcolor: '#EEF6FD',
              color: '#265C8C',
              border: '1px solid #B9D8F4',
              '& .MuiChip-label': { px: 1 }
            }}
          />
        </Box>

        {/* Right: Calm Paper-Sheet Controls */}
        <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={requestFullScreenMode}
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              height: 32,
              px: 1.5,
              borderRadius: '10px',
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'none',
              borderColor: isFullscreen ? '#8EC2A5' : '#CFC5B2',
              bgcolor: isFullscreen ? '#ECF6F0' : '#FFFFFF',
              color: isFullscreen ? '#2B654A' : '#4E473E',
              '&:hover': {
                bgcolor: isFullscreen ? '#D7EFE0' : '#FAF6EC',
                borderColor: isFullscreen ? '#5EAD83' : '#A49A8A'
              }
            }}
          >
            {isFullscreen ? 'Toàn màn hình' : 'Mở toàn màn hình'}
          </Button>

          <Chip
            label={`Rời tab: ${tabSwitchCount}/3`}
            size="small"
            variant="outlined"
            sx={{
              height: 32,
              borderRadius: '10px',
              fontSize: '0.78rem',
              fontWeight: 600,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontVariantNumeric: 'tabular-nums',
              bgcolor: tabSwitchCount > 0 ? '#FDF1ED' : '#FAF6EC',
              borderColor: tabSwitchCount > 0 ? '#E49C8B' : '#D6CEBE',
              color: tabSwitchCount > 0 ? '#A5493D' : '#4E473E',
              '& .MuiChip-label': { px: 1.5 }
            }}
          />

          <Chip
            label={formatTime(timeRemaining)}
            size="small"
            variant="outlined"
            sx={{
              height: 32,
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: 700,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontVariantNumeric: 'tabular-nums',
              bgcolor: isCriticalTime ? '#FDF1ED' : isLowTime ? '#FFF8DD' : '#FFFFFF',
              color: isCriticalTime ? '#A5493D' : isLowTime ? '#825A18' : '#2E2924',
              borderColor: isCriticalTime ? '#E49C8B' : isLowTime ? '#E7C462' : '#CFC5B2',
              '& .MuiChip-label': { px: 1.5 }
            }}
          />

          <Divider orientation="vertical" flexItem sx={{ my: 1.5, borderColor: '#DDD3C0', display: { xs: 'none', sm: 'block' } }} />

          <Button
            variant="contained"
            size="small"
            onClick={handlePromptSubmitExam}
            sx={{
              height: 32,
              px: 2,
              borderRadius: '10px',
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'none',
              bgcolor: '#357A5A',
              color: '#FFFDF8',
              boxShadow: '0 2px 6px rgba(53, 122, 90, 0.22)',
              '&:hover': {
                bgcolor: '#2B654A',
                boxShadow: '0 3px 8px rgba(43, 101, 74, 0.28)'
              }
            }}
          >
            Nộp bài
          </Button>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}

export function ExamRoomBody({
  currentQ,
  currentIndex,
  questions,
  answers,
  flagged,
  timeSpentPerQ,
  handleSelectOption,
  handleToggleFlag,
  setCurrentIndex,
  handlePromptSubmitExam,
  sidebarFooter = null,
  onReportQuestion = null,
  reportedQuestions = {}
}) {
  const answeredCount = Object.keys(answers).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
  const resolvedPassageImg = currentQ?.passage_image_url
    ? resolveExamMediaUrl(currentQ.passage_image_url, apiClient.getBaseUrl())
    : '';

  return (
    <div className="flex-1 min-h-0 flex flex-col w-full student-exam-desk">
      <div className="flex-1 min-h-0 w-full max-w-[1480px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col lg:flex-row items-stretch gap-4">
        {/* Main Printed Paper Exam Sheet — Normal readable typography on serene white paper */}
        <div className="flex-1 min-w-0 student-exam-sheet text-[#332E28] flex flex-col overflow-hidden lg:h-full">
          {/* Zone 1: Printed Exam Paper Header Bar */}
          <div className="shrink-0 px-5 py-3 border-b border-[#E3DAC9] bg-[#FAF6EC] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 bg-[#EEF6FD] text-[#265C8C] border-[#B9D8F4]">
                {currentQ.domain_name || DOMAINS[currentQ.domain_id]?.name || 'Toán học & Tư duy định lượng'}
              </span>
              {currentQ.skill_name && (
                <span className="text-[11.5px] text-[#6B6356] font-medium truncate max-w-[260px] sm:max-w-lg">
                  Chuyên đề: <strong className="text-[#3E3932] font-semibold">{currentQ.skill_name}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onReportQuestion && (
                <button
                  type="button"
                  onClick={() => onReportQuestion(currentQ)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border cursor-pointer ${
                    reportedQuestions[currentQ.id]
                      ? 'bg-[#FDF1ED] text-[#A5493D] border-[#E49C8B]'
                      : 'bg-[#FFFFFF] text-[#61594E] border-[#D6CEBE] hover:text-[#A5493D] hover:border-[#E49C8B] hover:bg-[#FDF1ED]'
                  }`}
                >
                  {reportedQuestions[currentQ.id] ? 'Đã báo lỗi' : 'Báo lỗi'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleToggleFlag(currentQ.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors border cursor-pointer shrink-0 ${
                  flagged[currentQ.id]
                    ? 'bg-[#FFF3BF] text-[#7A5416] border-[#DFBC5B]'
                    : 'bg-[#FFFFFF] text-[#61594E] border-[#D6CEBE] hover:bg-[#FFF8DD]'
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${flagged[currentQ.id] ? 'fill-[#D6A943] text-[#9F6F1F]' : ''}`} />
                <span>{flagged[currentQ.id] ? 'Đã đánh dấu' : 'Đánh dấu phân vân'}</span>
              </button>
            </div>
          </div>

          {/* Zone 2: Scrollable Exam Paper Content (Clean normal font-sans text) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-5 bg-[#FFFFFF]">
            {currentQ.passage_content ? (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start h-full">
                {/* Left Column: Reading Passage Paper Box */}
                <div className="xl:col-span-6 bg-[#FCFBF6] border border-[#DDD4C2] rounded-xl p-4 sm:p-5 xl:max-h-full xl:overflow-y-auto space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E3DAC9] pb-2.5 sticky top-0 bg-[#FCFBF6] z-10">
                    <div className="flex items-center gap-1.5 text-[#265C8C] font-bold text-[11px] uppercase tracking-wider">
                      <BookOpen className="w-3.5 h-3.5 text-[#2F6FA8]" />
                      <span>{cleanVietnameseDiacritics(currentQ.passage_title) || 'Ngữ liệu đọc hiểu'}</span>
                    </div>
                    <span className="text-[10.5px] font-semibold text-[#265C8C] bg-[#EEF6FD] px-2 py-0.5 rounded-md border border-[#B9D8F4]">
                      Bài đọc chuyên đề
                    </span>
                  </div>
                  <div className="leading-relaxed text-[#332E28] font-sans text-[14px] sm:text-[14.5px] select-text space-y-3">
                    <ExamRichContent text={cleanVietnameseDiacritics(currentQ.passage_content)} detectCharts />
                    {resolvedPassageImg && (
                      <div className="rounded-xl border border-[#E3DAC9] bg-[#FFFFFF] p-2">
                        <img
                          src={resolvedPassageImg}
                          alt={currentQ.passage_title || 'Hình minh họa ngữ liệu'}
                          className="max-h-96 w-auto mx-auto rounded-lg object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Question Statement & OMR Bubble Options */}
                <div className="xl:col-span-6 space-y-4">
                  {/* Question Stem Block */}
                  <div className="rounded-xl bg-[#FFFDF8] border border-[#DDD4C2] border-l-[3.5px] border-l-[#3B7CB8] p-4 sm:p-5">
                    <div className="text-[14.5px] sm:text-[15.5px] font-semibold text-[#2E2924] leading-relaxed font-sans space-y-2">
                      <span className="text-[#2F6FA8] font-extrabold mr-1.5">Câu {currentIndex + 1}:</span>
                      <ExamRichContent text={currentQ?.content || ''} detectCharts />
                    </div>
                  </div>

                  {/* OMR Bubble Answer Options */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#776F63] px-0.5">
                      Chọn 1 phương án đúng
                    </div>
                    {currentQ.options.map((optText, optIdx) => {
                      const optChar = currentQ.optionIds?.[optIdx] || ['A', 'B', 'C', 'D'][optIdx];
                      const isSelected = answers[currentQ.id] === optChar;

                      return (
                        <button
                          key={optChar}
                          aria-pressed={isSelected}
                          type="button"
                          onClick={() => handleSelectOption(currentQ.id, optChar)}
                          className={`group w-full px-4 py-3 rounded-xl text-left transition-all border-[1.5px] flex items-start gap-3.5 cursor-pointer ${
                            isSelected
                              ? 'bg-[#FFF9F7] border-[#E4A495] text-[#2F2420] font-semibold shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                              : 'bg-[#FFFFFF] border-[#DDD4C2] text-[#332E28] hover:bg-[#FFFDF8] hover:border-[#CBBFA8]'
                          }`}
                        >
                          <AnswerLetterCircle
                            letter={optChar}
                            state={isSelected ? 'selected' : 'idle'}
                            size="sm"
                            className="mt-0.5"
                          />
                          <div className="flex-1 text-[14px] sm:text-[14.5px] leading-relaxed pt-0.5 font-sans">
                            <ExamRichContent text={optText} inline detectCharts={false} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Single Question Paper Sheet Layout */
              <div className="w-full max-w-4xl mx-auto space-y-5">
                {/* Question Stem Block */}
                <div className="rounded-xl bg-[#FFFDF8] border border-[#DDD4C2] border-l-[3.5px] border-l-[#3B7CB8] p-4 sm:p-5">
                  <div className="text-[15px] sm:text-[15.5px] font-semibold text-[#2E2924] leading-relaxed font-sans space-y-2">
                    <span className="text-[#2F6FA8] font-extrabold mr-1.5">Câu {currentIndex + 1}:</span>
                    <ExamRichContent text={currentQ?.content || ''} detectCharts />
                  </div>
                </div>

                {/* OMR Bubble Answer Options */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#776F63] px-0.5">
                    Chọn 1 phương án đúng
                  </div>
                  {currentQ.options.map((optText, optIdx) => {
                    const optChar = currentQ.optionIds?.[optIdx] || ['A', 'B', 'C', 'D'][optIdx];
                    const isSelected = answers[currentQ.id] === optChar;

                    return (
                      <button
                        key={optChar}
                        aria-pressed={isSelected}
                        type="button"
                        onClick={() => handleSelectOption(currentQ.id, optChar)}
                        className={`group w-full px-4 py-3 rounded-xl text-left transition-all border-[1.5px] flex items-start gap-3.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#FFF9F7] border-[#E4A495] text-[#2F2420] font-semibold shadow-[2px_2px_0_rgba(209,52,42,0.12)]'
                            : 'bg-[#FFFFFF] border-[#DDD4C2] text-[#332E28] hover:bg-[#FFFDF8] hover:border-[#CBBFA8]'
                        }`}
                      >
                        <AnswerLetterCircle
                          letter={optChar}
                          state={isSelected ? 'selected' : 'idle'}
                          size="sm"
                          className="mt-0.5"
                        />
                        <div className="flex-1 text-[14px] sm:text-[14.5px] leading-relaxed pt-0.5 font-sans">
                          <MathText text={optText} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Zone 3: Paper Bottom Step Navigator */}
          <div className="shrink-0 px-5 py-3 border-t border-[#E3DAC9] bg-[#FAF6EC] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#FFF8DD] disabled:opacity-40 text-[#3E3932] font-bold text-xs flex items-center gap-1.5 transition-colors border border-[#CFC5B2] cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Câu trước</span>
              </button>

              <div className="text-[11.5px] text-[#6B6356] font-medium hidden sm:flex items-center gap-1">
                <span>Thời gian câu này:</span>
                <span className="font-mono text-[#2F6FA8] font-bold tabular-nums">
                  {timeSpentPerQ[currentQ.id] || 0}s
                </span>
              </div>
            </div>

            <div className="px-3 py-1 rounded-lg bg-[#FFFFFF] border border-[#D6CEBE] text-xs font-bold text-[#6B6356] font-mono tabular-nums">
              <span className="text-[#2F6FA8] font-extrabold">{currentIndex + 1}</span> / {questions.length}
            </div>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))}
                className="px-4 py-2 rounded-xl bg-[#2F6FA8] hover:bg-[#265C8C] text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <span>Câu kế tiếp</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePromptSubmitExam}
                className="px-4 py-2 rounded-xl bg-[#357A5A] hover:bg-[#2B654A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <span>Hoàn tất &amp; Nộp bài</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Sidebar: Paper OMR Answer Sheet ("Phiếu trả lời") */}
        <div className="w-full lg:w-72 student-exam-sheet bg-[#FFFDF8] flex flex-col shrink-0 text-[#332E28] lg:h-full overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-[#D6E8DC] bg-[#F1F8F3] space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#2B654A] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#357A5A]" />
                <span>Phiếu trả lời ({questions.length || 30})</span>
              </div>
              <div className="text-[11px] text-[#357A5A] font-bold tabular-nums">
                {answeredCount}/{questions.length} đã tô
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#DCECE1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#357A5A] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#FFFDF8]">
            <div className="grid grid-cols-6 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!answers[q.id];
                const isFlag = !!flagged[q.id];

                let btnBg = 'bg-[#FFFFFF] text-[#5C5449] border-[#D6CEBE] hover:border-[#8ABCE6] hover:bg-[#EEF6FD]';
                if (isCurrent) {
                  btnBg = 'bg-[#2F6FA8] text-white border-[#2F6FA8] font-extrabold ring-2 ring-[#B9D8F4] z-10';
                } else if (isFlag) {
                  btnBg = 'bg-[#FFF3BF] text-[#7A5416] border-[#DFBC5B] font-bold';
                } else if (isAnswered) {
                  btnBg = 'bg-[#DFF2E6] text-[#23573E] border-[#82BE9D] font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-8 rounded-full text-xs font-bold transition-colors border-[1.5px] relative flex items-center justify-center cursor-pointer tabular-nums ${btnBg}`}
                  >
                    <span>{idx + 1}</span>
                    {isFlag && isAnswered && !isCurrent && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D6A943] absolute top-0.5 right-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Docked Sidebar Footer (e.g. Live Camera Proctoring Strip) */}
          {sidebarFooter && <div className="shrink-0">{sidebarFooter}</div>}

          {/* Clean Pastel Legend Footer */}
          <div className="shrink-0 px-4 py-3 border-t border-[#E3DAC9] bg-[#FAF6EC] grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] font-medium text-[#61594E]">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2F6FA8] shrink-0" />
              <span className="text-[#265C8C] font-semibold">Đang làm</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DFF2E6] border border-[#82BE9D] shrink-0" />
              <span className="text-[#2B654A] font-semibold">Đã tô</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFF3BF] border border-[#DFBC5B] shrink-0" />
              <span className="text-[#825A18] font-semibold">Phân vân</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFFFFF] border border-[#D6CEBE] shrink-0" />
              <span>Chưa làm</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExamSubmitConfirmation({
  answers,
  questions,
  onCancel,
  onSubmit,
  busy = false,
  title = 'Xác nhận nộp bài'
}) {
  const total = questions.length;
  const answered = Object.keys(answers).length;
  const unanswered = Math.max(0, total - answered);

  return (
    <Dialog
      open
      onClose={busy ? undefined : onCancel}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          maxWidth: 460,
          borderRadius: '16px',
          border: '1.5px solid #C9BFAE',
          boxShadow: '0 20px 42px rgba(74, 64, 48, 0.14)',
          bgcolor: '#FFFDF8',
          p: 0
        }
      }}
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: 'rgba(58, 53, 47, 0.35)',
            backdropFilter: 'blur(3px)'
          }
        }
      }}
    >
      <Box sx={{ px: 4, pt: 4, pb: 3 }}>
        <Typography
          sx={{
            fontSize: '1.12rem',
            fontWeight: 700,
            color: '#332E28',
            letterSpacing: '-0.015em',
            lineHeight: 1.35
          }}
        >
          {title}
        </Typography>

        <Typography
          sx={{
            mt: 1.5,
            fontSize: '0.92rem',
            color: '#5C5449',
            lineHeight: 1.65
          }}
        >
          Bạn đã tô{' '}
          <Box component="span" sx={{ fontWeight: 700, color: '#2F6FA8', fontVariantNumeric: 'tabular-nums' }}>
            {answered}/{total}
          </Box>{' '}
          câu hỏi.
          {unanswered > 0 && (
            <>
              {' '}Hiện còn{' '}
              <Box component="span" sx={{ fontWeight: 700, color: '#9F6F1F', fontVariantNumeric: 'tabular-nums' }}>
                {unanswered} câu
              </Box>{' '}
              chưa chọn đáp án.
            </>
          )}
        </Typography>

        <Typography
          sx={{
            mt: 1,
            fontSize: '0.84rem',
            color: '#776F63',
            lineHeight: 1.5
          }}
        >
          Sau khi nộp, bài làm sẽ được khóa và hệ thống sẽ chấm điểm ngay lập tức.
        </Typography>
      </Box>

      <Divider sx={{ borderColor: '#E8DFCF' }} />

      <Stack direction="row" spacing={1.5} sx={{ px: 4, py: 2.5, justifyContent: 'flex-end', bgcolor: '#FAF6EC' }}>
        <Button
          variant="outlined"
          onClick={onCancel}
          disabled={busy}
          sx={{
            height: 40,
            px: 2.5,
            borderRadius: '10px',
            fontSize: '0.86rem',
            fontWeight: 600,
            textTransform: 'none',
            borderColor: '#CFC5B2',
            bgcolor: '#FFFFFF',
            color: '#4E473E',
            '&:hover': {
              bgcolor: '#FFF8DD',
              borderColor: '#A49A8A'
            }
          }}
        >
          Quay lại
        </Button>

        <Button
          variant="contained"
          onClick={onSubmit}
          disabled={busy}
          sx={{
            height: 40,
            px: 3,
            borderRadius: '10px',
            fontSize: '0.86rem',
            fontWeight: 700,
            textTransform: 'none',
            bgcolor: '#357A5A',
            color: '#FFFDF8',
            '&:hover': {
              bgcolor: '#2B654A'
            }
          }}
        >
          {busy ? 'Đang nộp bài...' : 'Nộp bài'}
        </Button>
      </Stack>
    </Dialog>
  );
}
