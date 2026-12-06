import { parseCalendarDate } from './calendarDate.js';

export function getStudentActivation({ diagnosticComplete, user = {}, profile = {}, paid }) {
  const missing = [];
  if (!user.fullName?.trim()) missing.push('Họ và tên');
  if (!/^(0|\+84)[35789][0-9]{8}$/.test((user.phone || '').replace(/[\s.-]/g, ''))) missing.push('Số điện thoại');
  if (!profile.schoolName?.trim()) missing.push('Trường THPT');
  if (!(Number(profile.targetScore) >= 300 && Number(profile.targetScore) <= 1200)) missing.push('Điểm mục tiêu');
  if (!parseCalendarDate(profile.examDate)) missing.push('Ngày thi dự kiến');
  if (!(Number(profile.studyHoursDay) >= 0.5 && Number(profile.studyHoursDay) <= 8)) missing.push('Thời lượng tự học mỗi ngày');
  return { missing, diagnosticComplete, paid: paid === true,
    step: !diagnosticComplete ? 'diagnostic' : missing.length ? 'profile' : paid === true ? 'ready' : 'payment' };
}

/**
 * Xác định trạng thái màn hình chốt chặn chẩn đoán 30 câu cho học viên mới:
 * - 'blocked': học viên mới chưa thi đầu vào 30 câu và chưa ở tab diagnostic -> hiện màn hình thông báo toàn trang
 * - 'checking': đang kiểm tra lần đầu khi chưa có kết quả hoặc lộ trình -> tránh nháy dashboard
 * - 'allow': cho phép truy cập không gian học tập bình thường
 */
export function getDiagnosticGateState({
  role,
  appView,
  activeTab,
  activationStep,
  activationRoadmapActive = false,
  latestDiagnosticResult = null,
  studentDashboard = null
} = {}) {
  if (role !== 'student' || appView !== 'dashboard' || activeTab === 'diagnostic') {
    return 'allow';
  }
  if (
    latestDiagnosticResult ||
    activationRoadmapActive ||
    Number(studentDashboard?.roadmapProgress?.totalMilestones ?? 0) > 0
  ) {
    return 'allow';
  }
  if (activationStep === 'diagnostic') return 'blocked';
  if (activationStep === 'loading') return 'checking';
  return 'allow';
}

export const PAID_STUDENT_TABS = new Set([
  'roadmap',
  'adaptive-practice',
  'foundation-knowledge',
  'mistake-notebook',
  'worksheets',
  'quiz-practice',
  'mock-exam',
  'mock',
  'schedule',
  'analytics',
  'outcomes'
]);

const FREE_STUDENT_TABS = new Set(['dashboard', 'diagnostic', 'history', 'settings']);

/**
 * Xác định học sinh đã đủ quyền mở các tính năng trả phí (Gia sư AI, Quiz modal...) chưa.
 */
export function canStudentOpenPaidModal({ role, activationStep } = {}) {
  return role !== 'student' || activationStep === 'ready';
}

/**
 * Xác định quyền truy cập từng tab của học sinh theo 2 tầng:
 * - Thiếu hồ sơ ('profile') hoặc chưa đầu vào ('diagnostic'): chặn cả tab 'tuition' để bắt cập nhật thông tin trước.
 * - Chưa thanh toán (step !== 'ready'): khóa toàn bộ tab học tập/luyện tập/thi thử/lịch học/báo cáo trong PAID_STUDENT_TABS.
 */
export function getStudentTabGate({ role, activeTab, activationStep } = {}) {
  if (role !== 'student' || !activeTab || FREE_STUDENT_TABS.has(activeTab)) {
    return 'allow';
  }
  if (activeTab === 'tuition') {
    if (activationStep === 'diagnostic' || activationStep === 'profile') {
      return 'blocked';
    }
    return 'allow';
  }
  if (PAID_STUDENT_TABS.has(activeTab)) {
    return activationStep === 'ready' ? 'allow' : 'blocked';
  }
  return 'allow';
}

/**
 * Trạng thái hiển thị ổ khóa trên Sidebar cho học sinh chưa hoàn thiện hồ sơ / chưa đóng học phí.
 */
export function isStudentTabLocked({ role, tabId, activationStep } = {}) {
  if (role !== 'student' || !tabId || activationStep === 'ready') return false;
  if (tabId === 'tuition') {
    return activationStep === 'diagnostic' || activationStep === 'profile';
  }
  return PAID_STUDENT_TABS.has(tabId);
}

/**
 * Xác định học viên mới chưa làm bài chẩn đoán năng lực 30 câu có cần bật chốt chặn bắt buộc hay không.
 */
export function shouldRequireDiagnosticGate({
  role,
  appView,
  activationStep,
  activationRoadmapActive = false,
  latestDiagnosticResult = null,
  studentDashboard = null
} = {}) {
  return (
    getDiagnosticGateState({
      role,
      appView,
      activationStep,
      activationRoadmapActive,
      latestDiagnosticResult,
      studentDashboard
    }) === 'blocked'
  );
}
