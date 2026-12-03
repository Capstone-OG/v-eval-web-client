/**
 * Pure helpers cho quy trình Bản nháp chỉnh sửa SGK (Teacher) & Phê duyệt / Lịch sử phiên bản (Academic Director).
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Chuẩn hóa khóa định danh mục tiêu khớp 100% với Backend TextbookRevisionMapper.BuildTargetKey:
 * `${clean(chapterTitle)}||${clean(lessonTitle)}||${clean(patternName)}`
 */
export function buildTextbookTargetKey(chapterTitle = '', lessonTitle = '', patternName = '', explicitKey = '') {
  if (explicitKey && String(explicitKey).trim()) {
    return String(explicitKey).trim().toLowerCase();
  }
  const clean = (input) => {
    if (!input) return '';
    return String(input).trim().replace(/\s+/g, ' ').toLowerCase();
  };
  return `${clean(chapterTitle)}||${clean(lessonTitle)}||${clean(patternName)}`;
}

/**
 * Chuẩn hóa sourceId dùng cho bản ghi revision khi SGK đã nạp DB hoặc fallback theo tên file.
 */
export function resolveRevisionSourceId(selectedSourceId = '', fileName = '') {
  const sid = (selectedSourceId || '').trim();
  if (sid) return sid;
  const fname = (fileName || '').trim();
  return fname ? `file:${fname.toLowerCase()}` : 'default';
}

/**
 * Chuyển đổi string/empty thành Guid nullable hợp lệ cho ASP.NET Core JSON model binding.
 */
export function normalizeNullableGuid(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * Nhãn trạng thái & màu hiển thị cho từng trạng thái phiên bản chỉnh sửa SGK.
 */
export const REVISION_STATUS_META = {
  DRAFT: {
    label: 'Bản nháp riêng',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    description: 'Chỉ mình bạn thấy; chưa gửi Giám đốc Học thuật duyệt.'
  },
  PENDING_REVIEW: {
    label: 'Chờ GĐ Học thuật duyệt',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    description: 'Đã gửi lên Giám đốc Học thuật; bản SGK chính thức hiện tại vẫn giữ nguyên.'
  },
  APPROVED: {
    label: 'Đang hiệu lực (Official)',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300',
    description: 'Đã được Giám đốc Học thuật phê duyệt và hiển thị cho toàn hệ thống.'
  },
  ARCHIVED: {
    label: 'Bản cũ đã lưu trữ',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'Phiên bản trước đây được giữ nguyên để đối chiếu và khôi phục khi cần.'
  },
  REJECTED: {
    label: 'Cần chỉnh sửa lại',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-300',
    description: 'Giám đốc Học thuật đã từ chối; xem ghi chú góp ý và gửi lại bản mới.'
  }
};

export function getRevisionStatusMeta(status) {
  const key = String(status || 'DRAFT').toUpperCase();
  return REVISION_STATUS_META[key] || REVISION_STATUS_META.DRAFT;
}

export function getRevisionSectionLabel(section) {
  const key = String(section || 'THEORY').toUpperCase();
  switch (key) {
    case 'METHOD':
      return 'Ví dụ & Phương pháp';
    case 'EXERCISES':
    case 'QUESTIONS':
      return 'Câu hỏi & Bài tập';
    case 'BOTH':
      return 'Lý thuyết + Phương pháp';
    case 'ALL':
      return 'Cả 3 phần (Lý thuyết, Ví dụ, Bài tập)';
    default:
      return 'Lý thuyết & Công thức';
  }
}

/**
 * Chuẩn hóa 1 câu hỏi bài tập về cấu trúc thống nhất dùng chung cho cả TextbookStandardView, CurriculumStudioEditor & Diff Modal.
 */
export function normalizeRevisionExercise(ex, idx = 0) {
  if (!ex || typeof ex !== 'object') return null;
  const stem = String(ex.stem ?? ex.contentLatex ?? ex.content ?? '').trim();
  if (!stem) return null;

  const stripPrefix = (val) => String(val ?? '').replace(/^[A-D]\.\s*/i, '').trim();
  const rawOptions = Array.isArray(ex.options) && ex.options.length > 0
    ? ex.options.slice(0, 4).map((o) => stripPrefix(typeof o === 'string' ? o : (o?.content ?? '')))
    : [
        stripPrefix(ex.optionA ?? ''),
        stripPrefix(ex.optionB ?? ''),
        stripPrefix(ex.optionC ?? ''),
        stripPrefix(ex.optionD ?? '')
      ];
  while (rawOptions.length < 4) rawOptions.push('');

  let correctIndex = 0;
  if (typeof ex.correctIndex === 'number' && !Number.isNaN(ex.correctIndex)) {
    correctIndex = Math.max(0, Math.min(3, ex.correctIndex));
  } else if (typeof ex.correct === 'number' && !Number.isNaN(ex.correct)) {
    correctIndex = Math.max(0, Math.min(3, ex.correct));
  } else if (typeof ex.correctOption === 'string' && ex.correctOption.trim()) {
    const letter = ex.correctOption.trim().toUpperCase().slice(0, 1);
    correctIndex = Math.max(0, ['A', 'B', 'C', 'D'].indexOf(letter));
  }

  const bloomLevel = Math.max(1, Math.min(6, Number(ex.bloomLevel || ex.difficultyLevel || 2) || 2));

  return {
    id: String(ex.id || ex.questionId || `rev-ex-${idx + 1}`),
    stem,
    options: rawOptions,
    correctIndex,
    solution: String(ex.solution ?? ex.explanation ?? '').trim(),
    bloomLevel,
    ...(ex.patternName ? { patternName: String(ex.patternName) } : {}),
    ...(ex.sourcePage ? { sourcePage: ex.sourcePage } : {})
  };
}

/**
 * Parse danh sách câu hỏi từ JSON string (hoặc mảng) lưu trong TextbookRevisionDraft.
 */
export function parseRevisionExercises(raw) {
  if (!raw) return [];
  let arr = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '[]') return [];
    try {
      arr = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  return arr.map((item, idx) => normalizeRevisionExercise(item, idx)).filter(Boolean);
}

/**
 * Serialize danh sách câu hỏi chuẩn hóa thành JSON string gửi lên Backend.
 */
export function serializeRevisionExercises(list = []) {
  if (!Array.isArray(list) || list.length === 0) return '[]';
  const normalized = list.map((item, idx) => normalizeRevisionExercise(item, idx)).filter(Boolean);
  return JSON.stringify(normalized);
}

/**
 * Kiểm tra xem 1 bản revision có chứa đề xuất chỉnh sửa phần Câu hỏi & Bài tập hay không.
 */
export function hasExerciseRevisionPayload(rev) {
  if (!rev) return false;
  const section = String(rev.targetSection || '').toUpperCase();
  const parsed = parseRevisionExercises(rev.proposedExercisesJson);
  if (parsed.length > 0) return true;
  return section === 'EXERCISES' || section === 'ALL';
}

/**
 * Lập chỉ mục danh sách revision theo targetKey (giữ item mới nhất nếu có nhiều bản).
 */
export function indexRevisionsByTarget(revisions = []) {
  const map = new Map();
  if (!Array.isArray(revisions)) return map;

  for (const rev of revisions) {
    if (!rev) continue;
    const key = rev.targetKey || buildTextbookTargetKey(rev.chapterTitle, rev.lessonTitle, rev.patternName);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, rev);
      continue;
    }
    const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
    const candidateTime = new Date(rev.updatedAt || rev.createdAt || 0).getTime();
    if (candidateTime >= existingTime) {
      map.set(key, rev);
    }
  }
  return map;
}

/**
 * Quyết định nội dung Lý thuyết, Phương pháp & Câu hỏi/Bài tập hiệu lực:
 * - Bản chính thức (official): lấy từ `activeRevision` (status APPROVED & isActive) nếu có, không thì giữ bản gốc.
 * - Tuyệt đối KHÔNG để `myDraftRevision` (DRAFT / PENDING_REVIEW / REJECTED) đè vào bản chính thức trừ khi Teacher bật chế độ xem trước bản nháp riêng.
 */
export function resolveEffectiveRevisionContent({
  baseTheory = '',
  baseMethod = '',
  baseExercises = [],
  activeRevision = null,
  myDraftRevision = null,
  previewMyDraft = false
} = {}) {
  const activeIsValid = Boolean(
    activeRevision
    && String(activeRevision.status || '').toUpperCase() === 'APPROVED'
    && activeRevision.isActive !== false
  );

  const normalizedBaseExercises = Array.isArray(baseExercises)
    ? baseExercises.map((ex, idx) => normalizeRevisionExercise(ex, idx)).filter(Boolean)
    : [];

  const officialTheory = (activeIsValid && activeRevision.proposedTheory && activeRevision.proposedTheory.trim())
    ? activeRevision.proposedTheory
    : (baseTheory || '');

  const officialMethod = (activeIsValid && activeRevision.proposedMethod && activeRevision.proposedMethod.trim())
    ? activeRevision.proposedMethod
    : (baseMethod || '');

  const activeParsedExercises = activeIsValid ? parseRevisionExercises(activeRevision.proposedExercisesJson) : [];
  const activeHasExercises = activeIsValid && hasExerciseRevisionPayload(activeRevision);
  const officialExercises = activeHasExercises
    ? activeParsedExercises
    : normalizedBaseExercises;

  const draftStatus = String(myDraftRevision?.status || '').toUpperCase();
  const hasWorkingDraft = Boolean(
    myDraftRevision
    && ['DRAFT', 'PENDING_REVIEW', 'REJECTED'].includes(draftStatus)
  );

  const draftParsedExercises = hasWorkingDraft ? parseRevisionExercises(myDraftRevision.proposedExercisesJson) : [];
  const draftHasExercises = hasWorkingDraft && hasExerciseRevisionPayload(myDraftRevision);

  if (previewMyDraft && hasWorkingDraft) {
    return {
      theoryContent: myDraftRevision.proposedTheory?.trim() ? myDraftRevision.proposedTheory : officialTheory,
      methodContent: myDraftRevision.proposedMethod?.trim() ? myDraftRevision.proposedMethod : officialMethod,
      exercises: draftHasExercises ? draftParsedExercises : officialExercises,
      officialTheory,
      officialMethod,
      officialExercises,
      isShowingDraftPreview: true,
      activeVersionNumber: activeIsValid ? activeRevision.versionNumber : 0,
      draftStatus
    };
  }

  return {
    theoryContent: officialTheory,
    methodContent: officialMethod,
    exercises: officialExercises,
    officialTheory,
    officialMethod,
    officialExercises,
    isShowingDraftPreview: false,
    activeVersionNumber: activeIsValid ? activeRevision.versionNumber : 0,
    draftStatus: hasWorkingDraft ? draftStatus : ''
  };
}

