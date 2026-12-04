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
