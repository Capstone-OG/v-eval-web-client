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
  if (role !== 'student' || appView !== 'dashboard') return false;
  if (latestDiagnosticResult) return false;
  if (activationRoadmapActive) return false;
  if (Number(studentDashboard?.roadmapProgress?.totalMilestones ?? 0) > 0) return false;
  return activationStep === 'diagnostic';
}
