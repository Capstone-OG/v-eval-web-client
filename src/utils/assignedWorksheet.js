/**
 * Pure helpers cho Phiếu bài tập vi mô (Micro-Group Worksheets) do Giảng viên giao.
 * Chuẩn hóa đề 5 câu từ Content Service (GET /api/content/exams/{id}), chấm điểm & theo dõi trạng thái làm bài.
 */

export const WORKSHEET_LEVEL_OPTIONS = [
  {
    id: 'BASIC',
    label: 'Cơ bản (Bloom 1–2)',
    shortLabel: 'Mức Cơ bản',
    minBloomLevel: 1,
    maxBloomLevel: 2
  },
  {
    id: 'MEDIUM',
    label: 'Trung bình (Bloom 1–3)',
    shortLabel: 'Mức Trung bình',
    minBloomLevel: 1,
    maxBloomLevel: 3
  },
  {
    id: 'ADVANCED',
    label: 'Vận dụng (Bloom 2–4)',
    shortLabel: 'Mức Vận dụng',
    minBloomLevel: 2,
    maxBloomLevel: 4
  }
];

export function formatCompactGroupLabel(groupName) {
  const raw = String(groupName || '').trim();
  if (!raw) return 'Nhóm học tập';
  const [head] = raw.split(/\s+-\s+/);
  return head?.trim() || raw;
}

export function formatCompactWorksheetTitle(title) {
  const raw = String(title || '').trim();
  if (!raw) return 'Phiếu bài tập củng cố';
  return raw
    .replace(/^Phiếu bài tập vi mô:\s*Củng cố\s*/i, '')
    .replace(/^Phiếu bài tập vi mô:\s*/i, '')
    .trim() || raw;
}

export function resolveWorksheetLevelOption(levelId = 'MEDIUM') {
  return WORKSHEET_LEVEL_OPTIONS.find((item) => item.id === levelId) || WORKSHEET_LEVEL_OPTIONS[1];
}

export function extractWorksheetQuestions(rawDetail) {
  const examDetail = rawDetail?.value || rawDetail?.data || rawDetail;
  if (!examDetail) return [];
  const items = [];

  const passages = Array.isArray(examDetail.passages) ? examDetail.passages : [];
  for (const passage of passages) {
    const passageContent = passage.content || '';
    const passageImageUrl = passage.imageUrl || passage.image_url || null;
    const pQuestions = Array.isArray(passage.questions) ? passage.questions : [];
    for (const q of pQuestions) {
      items.push(normalizeWorksheetQuestion(q, passageContent, passageImageUrl, items.length + 1));
    }
  }

  const singles = Array.isArray(examDetail.singleQuestions)
    ? examDetail.singleQuestions
    : Array.isArray(examDetail.single_questions)
      ? examDetail.single_questions
      : [];
  for (const q of singles) {
    items.push(normalizeWorksheetQuestion(q, '', null, items.length + 1));
  }

  // Fallback for QuizExamResponseDto shape (`questions` flat array) if ever passed directly
  if (items.length === 0 && Array.isArray(examDetail.questions)) {
    examDetail.questions.forEach((q, idx) => {
      items.push(normalizeWorksheetQuestion(q, q.passageContent || q.passage_content || '', null, idx + 1));
    });
  }

  return items.sort((a, b) => a.questionNumber - b.questionNumber);
}

function normalizeWorksheetQuestion(q, passageContent, passageImageUrl, fallbackOrder = 1) {
  const rawOptions = q.options || {};
  let optionsList = [];

  if (Array.isArray(rawOptions)) {
    optionsList = rawOptions.map((opt, idx) => {
      const key = String(opt?.key || opt?.optionId || ['A', 'B', 'C', 'D'][idx] || 'A').toUpperCase();
      return {
        key,
        text: typeof opt === 'string' ? opt : String(opt?.content ?? '')
      };
    });
  } else {
    optionsList = ['A', 'B', 'C', 'D']
      .map((key) => ({
        key,
        text: String(rawOptions[key] ?? rawOptions[key.toLowerCase()] ?? '').trim()
      }))
      .filter((opt) => opt.text.length > 0);
  }

  const correctOption = String(q.correctOption || q.correct_option || 'A').trim().toUpperCase().slice(0, 1);

  return {
    questionId: q.questionId || q.question_id || q.id || `ws_q_${fallbackOrder}`,
    questionNumber: Number(q.questionNumber || q.question_number || fallbackOrder),
    content: String(q.content || q.contentLatex || q.content_latex || ''),
    options: optionsList,
    correctOption,
    explanation: String(q.explanation || 'Chưa có lời giải chi tiết cho câu hỏi này.'),
    skillId: q.skillId || q.skill_id || null,
    skillName: q.suggestedSkillName || q.suggested_skill_name || q.skillName || q.skill_name || q.patternName || q.pattern_name || 'Chuyên đề củng cố',
    difficultyLevel: Number(q.difficultyLevel || q.difficulty_level || 2),
    passageContent,
    passageImageUrl
  };
}

export function gradeWorksheetSubmission(questions = [], answersMap = {}) {
  const totalQuestions = questions.length;
  let correctCount = 0;

  const gradedItems = questions.map((q, idx) => {
    const selectedOption = String(answersMap[q.questionId] || '').toUpperCase();
    const isCorrect = Boolean(selectedOption) && selectedOption === q.correctOption;
    if (isCorrect) correctCount += 1;

    return {
      questionId: q.questionId,
      questionNumber: q.questionNumber || idx + 1,
      selectedOption,
      correctOption: q.correctOption,
      isCorrect
    };
  });

  const scorePct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  return {
    correctCount,
    totalQuestions,
    scorePct,
    gradedItems
  };
}

const COMPLETED_STORAGE_PREFIX = 'veval_completed_worksheets_';

export function getCompletedWorksheetMap(studentId) {
  if (!studentId || typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(`${COMPLETED_STORAGE_PREFIX}${String(studentId).toLowerCase()}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function markWorksheetCompleted(studentId, worksheetId, summary) {
  if (!studentId || !worksheetId || typeof localStorage === 'undefined') return {};
  const existing = getCompletedWorksheetMap(studentId);
  const next = {
    ...existing,
    [String(worksheetId).toLowerCase()]: {
      correctCount: Number(summary?.correctCount || 0),
      totalQuestions: Number(summary?.totalQuestions || 0),
      scorePct: Number(summary?.scorePct || 0),
      completedAt: new Date().toISOString()
    }
  };
  try {
    localStorage.setItem(`${COMPLETED_STORAGE_PREFIX}${String(studentId).toLowerCase()}`, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('veval:worksheet-completed', { detail: { studentId, worksheetId } }));
    }
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

