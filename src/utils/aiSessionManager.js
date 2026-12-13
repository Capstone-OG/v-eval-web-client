/**
 * aiSessionManager.js
 * Quản lý phiên hội thoại Gia sư AI Socratic Tutor (Hybrid Client Storage + Cloud Sync).
 * Đảm bảo học sinh không bao giờ bị mất mạch tư duy khi tắt modal, tải lại trang,
 * hoặc chuyển đổi giữa các câu hỏi khảo thí ĐGNL.
 */

const STORAGE_PREFIX = 'veval_socratic_sessions_';

const AI_REPORT_REASON_LABELS = {
  revealed_direct_answer: 'AI vô tình tiết lộ đáp án trực tiếp (Mất tính gợi mở)',
  hallucination: 'AI cung cấp thông tin sai lệch / Ảo giác kiến thức',
  confusing_guidance: 'Gợi ý khó hiểu hoặc không bám sát đề bài',
  other: 'Lý do khác'
};

export function normalizeTutorOptionLetter(option, fallback = '') {
  const cleaned = String(option ?? '').trim().toUpperCase();
  if (!cleaned || cleaned === 'NONE' || cleaned === 'CHƯA CHỌN' || cleaned === 'CHƯA XÁC ĐỊNH') {
    return fallback;
  }
  return cleaned;
}

export function formatAiTranscriptMessage(msg) {
  if (!msg || typeof msg !== 'object') return '';
  const directText = typeof msg.text === 'string' ? msg.text.trim() : '';
  if (directText) return directText;

  const opt = normalizeTutorOptionLetter(msg.option);
  const optionText = String(msg.option_text ?? msg.optionText ?? '').trim();
  const queryText = String(msg.query ?? '').trim();

  const optionPart = opt ? `Em chọn phương án ${opt}${optionText ? `: ${optionText}` : ''}` : '';
  if (optionPart && queryText) return `${optionPart}\n${queryText}`;
  if (queryText) return queryText;
  if (optionPart) return optionPart;
  return '';
}

export function formatReportReason(rawReason, fallbackText = '') {
  const trimmed = String(rawReason ?? '').trim();
  if (!trimmed) return fallbackText;

  const colonIdx = trimmed.indexOf(':');
  const rawCode = (colonIdx >= 0 ? trimmed.slice(0, colonIdx) : trimmed).trim().toLowerCase();
  const detail = colonIdx >= 0 ? trimmed.slice(colonIdx + 1).trim() : '';
  const mappedLabel = AI_REPORT_REASON_LABELS[rawCode];

  if (!mappedLabel) {
    return trimmed.endsWith(':') && !detail ? trimmed.slice(0, -1).trim() : trimmed;
  }
  return detail ? `${mappedLabel}: ${detail}` : mappedLabel;
}

/**
 * Lấy storage key tương ứng với từng định danh học sinh
 */
export function getStorageKey(userId) {
  const cleanId = userId ? String(userId).trim() : 'guest_student';
  return `${STORAGE_PREFIX}${cleanId}`;
}

/**
 * Định dạng thời gian thân thiện cho danh sách phiên
 */
export function formatSessionTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';

  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isToday) {
    return timeStr;
  }

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return `Hôm qua ${timeStr}`;
  }

  return `${d.getDate()}/${d.getMonth() + 1} ${timeStr}`;
}

/**
 * Trích xuất tiêu đề ngắn gọn từ câu hỏi hoặc nội dung trò chuyện
 */
export function generateSessionTitle(questionText, skillName) {
  if (questionText && typeof questionText === 'string') {
    // Xóa bớt ký tự markdown/latex đặc biệt để tiêu đề gọn gàng
    const clean = questionText
      .replace(/[\$\*\#\_\[\]\(\)]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (clean.length > 0) {
      return clean.length > 42 ? `${clean.substring(0, 42)}...` : clean;
    }
  }
  if (skillName && typeof skillName === 'string' && skillName.trim()) {
    return `Ôn tập: ${skillName.trim()}`;
  }
  return 'Phiên hỏi đáp Socratic';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Chỉ cho phép báo cáo những tin nhắn AI thực sự có interactionId UUID hợp lệ từ máy chủ AI
 * (chặn tin nhắn mở đầu, placeholder đang stream và phản hồi dự phòng offline).
 */
export function isReportableAiMessage(message) {
  if (!message || message.sender !== 'ai') return false;
  const id = String(message.interactionId || '').trim();
  return UUID_RE.test(id);
}

/**
 * Khử sạch lỗi lặp từ do React StrictMode/SSE double concatenation
 */
export function cleanDoubledWords(text) {
  if (!text || typeof text !== 'string') return text;
  const tokens = text.split(/\s+/);
  if (tokens.length < 6) return text;

  let dupCount = 0;
  for (let i = 0; i < tokens.length - 1; i += 2) {
    if (tokens[i] === tokens[i + 1]) {
      dupCount++;
    }
  }

  const pairCount = Math.floor(tokens.length / 2);
  if (pairCount > 0 && dupCount / pairCount > 0.6) {
    const deduped = [];
    for (let i = 0; i < tokens.length; i++) {
      if (i > 0 && tokens[i] === tokens[i - 1] && (i % 2 === 1)) {
        continue;
      }
      deduped.push(tokens[i]);
    }
    return deduped.join(' ');
  }
  return text;
}

/**
 * Đọc toàn bộ danh sách phiên từ LocalStorage của học sinh
 */
export function getSessions(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(s => ({
      ...s,
      messages: (s.messages || []).map(m => ({
        ...m,
        text: cleanDoubledWords(m.text)
      }))
    })).sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
  } catch {
    return [];
  }
}

/**
 * Lưu danh sách phiên vào LocalStorage
 */
export function saveSessions(userId, sessions) {
  try {
    if (!Array.isArray(sessions)) return;
    localStorage.setItem(getStorageKey(userId), JSON.stringify(sessions));
  } catch {
    // Bỏ qua lỗi QuotaExceeded hoặc Private mode
  }
}

/**
 * Tìm kiếm phiên hỏi đáp theo ID câu hỏi
 */
export function findSessionByQuestionId(userId, questionId) {
  if (!questionId) return null;
  const sessions = getSessions(userId);
  return sessions.find(s => s.questionId === questionId) || null;
}

/**
 * Khởi tạo một phiên hỏi đáp Socratic mới
 */
export function createSession(userId, {
  questionId = null,
  questionLatex = null,
  skill = null,
  selectedWrong = null,
  correctOption = null,
  options = null,
  initialMessages = [],
  title = null
} = {}) {
  const sessions = getSessions(userId);
  const now = new Date().toISOString();

  const resolvedTitle = title || generateSessionTitle(questionLatex, skill);
  const newId = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `sess_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  const newSession = {
    id: newId,
    title: resolvedTitle,
    skill: skill || null,
    questionId: questionId ? String(questionId) : null,
    questionLatex: questionLatex || null,
    selectedWrong: selectedWrong || null,
    correctOption: correctOption || null,
    options: options || null,
    messages: Array.isArray(initialMessages) ? initialMessages : [],
    createdAt: now,
    updatedAt: now,
    isSynced: false
  };

  const updatedSessions = [newSession, ...sessions];
  saveSessions(userId, updatedSessions);
  return newSession;
}

/**
 * Cập nhật tin nhắn và thời điểm hoạt động cho một phiên
 */
export function updateSessionMessages(userId, sessionId, messages) {
  if (!sessionId) return null;
  const sessions = getSessions(userId);
  const targetIdx = sessions.findIndex(s => s.id === sessionId);
  if (targetIdx === -1) return null;

  const now = new Date().toISOString();
  const existing = sessions[targetIdx];

  // Tự động cập nhật tiêu đề nếu phiên trước đó là tiêu đề mặc định và tin nhắn mới có nội dung câu hỏi
  let updatedTitle = existing.title;
  if (
    (!existing.title || existing.title === 'Phiên hỏi đáp Socratic' || existing.title.startsWith('Ôn tập:')) &&
    messages.length > 1
  ) {
    const firstUserMsg = messages.find(m => m.sender === 'user');
    if (firstUserMsg?.text) {
      updatedTitle = generateSessionTitle(firstUserMsg.text, existing.skill);
    }
  }

  const updatedSession = {
    ...existing,
    title: updatedTitle,
    messages: Array.isArray(messages) ? messages : existing.messages,
    updatedAt: now
  };

  sessions[targetIdx] = updatedSession;
  saveSessions(userId, sessions);
  return updatedSession;
}

/**
 * Khóa lưu danh sách ID phiên đã bị xóa vĩnh viễn (Tombstone)
 */
export function getDeletedStorageKey(userId) {
  const safeId = userId && String(userId).trim() ? String(userId).trim() : 'guest_student';
  return `veval_deleted_socratic_sessions_${safeId}`;
}

/**
 * Đọc danh sách các ID phiên đã bị học sinh chủ động xóa
 */
export function getDeletedSessionIds(userId) {
  try {
    const raw = localStorage.getItem(getDeletedStorageKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

/**
 * Đánh dấu các ID đã bị xóa vĩnh viễn để ngăn mọi hành vi hồi sinh dữ liệu
 */
export function markSessionDeleted(userId, sessionId, extraIds = []) {
  try {
    const set = getDeletedSessionIds(userId);
    if (sessionId) set.add(String(sessionId));
    extraIds.forEach(id => {
      if (id) set.add(String(id));
    });
    localStorage.setItem(getDeletedStorageKey(userId), JSON.stringify(Array.from(set)));
  } catch {
    // Silently ignore storage quota issues
  }
}

/**
 * Kiểm tra xem một ID hoặc QuestionId đã bị xóa hay chưa
 */
export function isSessionDeleted(userId, sessionId) {
  if (!sessionId) return false;
  const set = getDeletedSessionIds(userId);
  return set.has(String(sessionId));
}

/**
 * Xóa một phiên hỏi đáp và ghi nhận Tombstone vĩnh viễn
 */
export function deleteSession(userId, sessionId) {
  if (!sessionId) return false;
  const sessions = getSessions(userId);
  const target = sessions.find(s => s.id === sessionId);
  const extraIds = [];
  if (target?.questionId) {
    extraIds.push(String(target.questionId));
    extraIds.push(`q_${target.questionId}`);
  }
  if (Array.isArray(target?.messages)) {
    target.messages.forEach(m => {
      if (m.interactionId) {
        extraIds.push(String(m.interactionId));
        extraIds.push(`cloud_${m.interactionId}`);
      }
    });
  }
  markSessionDeleted(userId, sessionId, extraIds);
  const filtered = sessions.filter(s => s.id !== sessionId);
  saveSessions(userId, filtered);
  return true;
}

/**
 * Xóa toàn bộ lịch sử phiên của học sinh
 */
export function clearAllSessions(userId) {
  try {
    const sessions = getSessions(userId);
    sessions.forEach(s => deleteSession(userId, s.id));
    localStorage.removeItem(getStorageKey(userId));
    return true;
  } catch {
    return false;
  }
}

export function extractApprovedCorrection(item) {
  if (!item || typeof item !== 'object') return null;
  const wf = String(item.workflow_status || item.workflowStatus || '').trim().toUpperCase();
  if (wf !== 'APPROVED_BY_MANAGER') return null;

  const prop = item.teacher_proposal || item.teacherProposal || {};
  const rawSteps = prop.socratic_steps || prop.socraticSteps || [];
  const socraticSteps = Array.isArray(rawSteps)
    ? rawSteps.map((s) => String(s || '').trim()).filter(Boolean)
    : typeof rawSteps === 'string'
      ? rawSteps.split('\n').map((s) => s.trim()).filter(Boolean)
      : [];

  const goldenSolution = String(prop.golden_solution || prop.goldenSolution || '').trim();
  const teacherNotes = String(item.teacher_notes || item.teacherNotes || prop.teacher_notes || '').trim();
  const trapName = String(prop.trap_name || prop.trapName || '').trim();
  const trapExplanation = String(prop.trap_explanation || prop.trapExplanation || '').trim();
  const trapSocraticHint = String(prop.trap_socratic_hint || prop.trapSocraticHint || '').trim();

  if (!goldenSolution && socraticSteps.length === 0 && !teacherNotes && !trapName && !trapExplanation) {
    return null;
  }

  return {
    interactionId: String(item.id || item.interaction_id || item.interactionId || ''),
    actionType: String(item.teacher_action_type || item.teacherActionType || prop.action_type || 'PEDAGOGICAL_FIX').toUpperCase(),
    teacherName: item.teacher_name || item.teacherName || prop.teacher_name || 'Giảng viên phụ trách',
    teacherNotes,
    goldenSolution,
    socraticSteps,
    trapName,
    trapExplanation,
    trapSocraticHint,
    managerNotes: String(item.manager_notes || item.managerNotes || '').trim(),
    approvedAt: item.manager_reviewed_at || item.managerReviewedAt || item.teacher_handled_at || item.created_at || null
  };
}

/**
 * Đồng bộ hóa và gộp các tương tác từ Supabase Cloud API vào bộ lưu trữ cục bộ
 */
export function mergeCloudInteractions(userId, cloudInteractions = []) {
  if (!Array.isArray(cloudInteractions) || cloudInteractions.length === 0) {
    return getSessions(userId);
  }

  const deletedIds = getDeletedSessionIds(userId);
  const localSessions = getSessions(userId);

  const cloudById = new Map();
  cloudInteractions.forEach((item) => {
    const id = item?.id ? String(item.id) : null;
    if (id) cloudById.set(id, item);
  });

  // 1. Hydrate existing local sessions' AI messages with server workflow status & approved corrections
  let didHydrateExisting = false;
  const updatedLocalSessions = localSessions.map((session) => {
    let sessionChanged = false;
    const nextMessages = (session.messages || []).map((m) => {
      if (m.sender !== 'ai' || !m.interactionId) return m;
      const cloudItem = cloudById.get(String(m.interactionId));
      if (!cloudItem) return m;

      const serverReported = Boolean(cloudItem.student_reported ?? cloudItem.studentReported);
      const nextWf = cloudItem.workflow_status || cloudItem.workflowStatus || m.workflowStatus || null;
      const nextApproved = extractApprovedCorrection(cloudItem);
      const prevApprovedJson = JSON.stringify(m.approvedCorrection || null);
      const nextApprovedJson = JSON.stringify(nextApproved || null);

      if (
        Boolean(m.isReported) !== serverReported ||
        m.workflowStatus !== nextWf ||
        prevApprovedJson !== nextApprovedJson
      ) {
        sessionChanged = true;
        didHydrateExisting = true;
        return {
          ...m,
          isReported: Boolean(m.isReported || serverReported),
          workflowStatus: nextWf,
          approvedCorrection: nextApproved
        };
      }
      return m;
    });
    return sessionChanged ? { ...session, messages: nextMessages } : session;
  });

  const existingIds = new Set(updatedLocalSessions.map((s) => s.id));
  const existingQuestionIds = new Set(
    updatedLocalSessions.map((s) => s.questionId).filter(Boolean)
  );

  const convertedSessions = [];

  for (const item of cloudInteractions) {
    const interactionId = item.id ? String(item.id) : null;
    const questionId = item.question_id ? String(item.question_id) : null;

    // Bỏ qua nếu phiên này đã bị người dùng chủ động xóa (Tombstone)
    if (interactionId && (deletedIds.has(interactionId) || deletedIds.has(`cloud_${interactionId}`))) continue;
    if (questionId && (deletedIds.has(questionId) || deletedIds.has(`q_${questionId}`))) continue;

    // Bỏ qua nếu đã tồn tại session tương ứng
    if (interactionId && existingIds.has(interactionId)) continue;
    if (interactionId && existingIds.has(`cloud_${interactionId}`)) continue;
    if (questionId && existingQuestionIds.has(questionId)) continue;

    // Chuyển đổi bảng ghi Cloud sang Session
    const rawTranscript = Array.isArray(item.ai_guidance_transcript)
      ? item.ai_guidance_transcript
      : [];

    const approvedCorrection = extractApprovedCorrection(item);
    const serverReported = Boolean(item.student_reported ?? item.studentReported);
    const wfStatus = item.workflow_status || item.workflowStatus || null;

    const messages = rawTranscript.map((t, idx, arr) => {
      const isAi = !(t.role === 'user' || t.role === 'student');
      const isLastAi = isAi && !arr.slice(idx + 1).some((x) => x.role !== 'user' && x.role !== 'student');
      return {
        sender: isAi ? 'ai' : 'user',
        text: formatAiTranscriptMessage(t),
        timestamp: formatSessionTime(item.created_at || new Date()),
        topicLabel: item.pattern_name || null,
        interactionId: interactionId,
        ...(isLastAi ? {
          isReported: serverReported,
          workflowStatus: wfStatus,
          approvedCorrection
        } : {})
      };
    });

    const validSelectedOpt = normalizeTutorOptionLetter(item.student_selected_option);
    if (messages.length === 0 && validSelectedOpt) {
      messages.push({
        sender: 'user',
        text: `Em làm bài tập câu ${questionId || ''} và chọn phương án ${validSelectedOpt}.`,
        timestamp: formatSessionTime(item.created_at || new Date()),
        interactionId: interactionId
      });
      messages.push({
        sender: 'ai',
        text: item.misconception_explanation || 'Thầy đã ghi nhận phản hồi và đang hỗ trợ em giải quyết câu hỏi này.',
        timestamp: formatSessionTime(item.created_at || new Date()),
        topicLabel: item.pattern_name || null,
        interactionId: interactionId,
        isReported: serverReported,
        workflowStatus: wfStatus,
        approvedCorrection
      });
    }

    const title = item.pattern_name || generateSessionTitle(item.core_theory_latex, 'Ôn tập ĐGNL');

    convertedSessions.push({
      id: interactionId ? `cloud_${interactionId}` : `cloud_q_${questionId}_${Date.now()}`,
      title: title,
      skill: item.pattern_name || 'Ôn tập ĐGNL',
      questionId: questionId,
      questionLatex: item.core_theory_latex || null,
      selectedWrong: item.student_selected_option || null,
      correctOption: item.correct_option || null,
      options: null,
      messages: messages,
      createdAt: item.created_at || new Date().toISOString(),
      updatedAt: item.created_at || new Date().toISOString(),
      isSynced: true
    });
  }

  if (convertedSessions.length > 0 || didHydrateExisting) {
    const merged = [...updatedLocalSessions, ...convertedSessions].sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
    saveSessions(userId, merged);
    return merged;
  }

  return localSessions;
}

export const aiSessionManager = {
  getStorageKey,
  getDeletedStorageKey,
  getDeletedSessionIds,
  markSessionDeleted,
  isSessionDeleted,
  formatSessionTime,
  generateSessionTitle,
  getSessions,
  saveSessions,
  findSessionByQuestionId,
  createSession,
  updateSessionMessages,
  deleteSession,
  clearAllSessions,
  mergeCloudInteractions,
  extractApprovedCorrection,
  cleanDoubledWords,
  isReportableAiMessage
};

export default aiSessionManager;

