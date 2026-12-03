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
 * Quyết định nội dung Lý thuyết & Phương pháp hiệu lực:
 * - Bản chính thức (official): lấy từ `activeRevision` (status APPROVED & isActive) nếu có, không thì giữ `baseTheory`/`baseMethod`.
 * - Tuyệt đối KHÔNG để `myDraftRevision` (DRAFT / PENDING_REVIEW / REJECTED) đè vào bản chính thức trừ khi Teacher bật chế độ xem trước bản nháp riêng.
 */
export function resolveEffectiveRevisionContent({
  baseTheory = '',
  baseMethod = '',
  activeRevision = null,
  myDraftRevision = null,
  previewMyDraft = false
} = {}) {
  const activeIsValid = Boolean(
    activeRevision
    && String(activeRevision.status || '').toUpperCase() === 'APPROVED'
    && activeRevision.isActive !== false
  );

  const officialTheory = (activeIsValid && activeRevision.proposedTheory && activeRevision.proposedTheory.trim())
    ? activeRevision.proposedTheory
    : (baseTheory || '');

  const officialMethod = (activeIsValid && activeRevision.proposedMethod && activeRevision.proposedMethod.trim())
    ? activeRevision.proposedMethod
    : (baseMethod || '');

  const draftStatus = String(myDraftRevision?.status || '').toUpperCase();
  const hasWorkingDraft = Boolean(
    myDraftRevision
    && ['DRAFT', 'PENDING_REVIEW', 'REJECTED'].includes(draftStatus)
  );

  if (previewMyDraft && hasWorkingDraft) {
    return {
      theoryContent: myDraftRevision.proposedTheory?.trim() ? myDraftRevision.proposedTheory : officialTheory,
      methodContent: myDraftRevision.proposedMethod?.trim() ? myDraftRevision.proposedMethod : officialMethod,
      officialTheory,
      officialMethod,
      isShowingDraftPreview: true,
      activeVersionNumber: activeIsValid ? activeRevision.versionNumber : 0,
      draftStatus
    };
  }

  return {
    theoryContent: officialTheory,
    methodContent: officialMethod,
    officialTheory,
    officialMethod,
    isShowingDraftPreview: false,
    activeVersionNumber: activeIsValid ? activeRevision.versionNumber : 0,
    draftStatus: hasWorkingDraft ? draftStatus : ''
  };
}

