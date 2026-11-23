import apiClient from './apiClient';

/**
 * Practice & Adaptive Learning Roadmap Service
 * Routed through V-Eval API Gateway (:5212) -> Practice Service (:5261)
 */
export const practiceService = {
  // =========================================================================
  // Core Flow 1: Khảo Thí & Chẩn Đoán Ban Đầu (IRT 2PL)
  // =========================================================================

  /**
   * Nộp bài thi chẩn đoán để Practice Service chấm bằng đáp án máy chủ, lưu bài nộp
   * và trả kết quả điểm, kỹ năng yếu, IRT/BKT, phân lớp cùng chi tiết từng câu.
   * @param {Object} submission - { examId, studentId, startedAt, answers: [{ questionId, selectedOption, timeSpentSeconds }] }
   */
  async submitDiagnosticTest(submission) {
    return (await apiClient.post('/api/v1/practice/diagnostic-submissions', submission)).data;
  },

  // =========================================================================
  // Core Flow 2: Quy Hoạch Lộ Trình & Máy Trạng Thái FSM (APIs 1 - 7)
  // =========================================================================

  /**
   * API 1: Khởi tạo lộ trình học tập thích ứng cá nhân hóa từ kết quả khảo thí
   * @param {Object} data - { studentId, targetScore, availableWeeklyHours }
   */
  async generateRoadmap(data) {
    return (await apiClient.post('/api/v1/practice/roadmaps/generate', data)).data;
  },

  /**
   * API 2: Lấy toàn bộ lộ trình học tập cá nhân hóa hiện tại của học sinh
   */
  async getMyRoadmap() {
    return (await apiClient.get('/api/v1/practice/roadmaps/my-roadmap')).data;
  },

  /**
   * API 3: Lấy chi tiết thông tin và điều kiện tiên quyết của một chặng học
   * @param {string} nodeId - GUID của chặng học (Roadmap Node)
   */
  async getRoadmapNodeDetail(nodeId) {
    return (await apiClient.get(`/api/v1/practice/roadmaps/nodes/${nodeId}`)).data;
  },

  /**
   * API 4: Ghi nhận thời gian xem video bài giảng lý thuyết (>= 80% để mở khóa Quiz)
   * @param {string} nodeId - GUID của chặng học
   * @param {number} watchSeconds - Thời gian xem thực tế (giây)
   */
  async trackVideoProgress(nodeId, watchSeconds) {
    return (await apiClient.post(`/api/v1/practice/roadmaps/nodes/${nodeId}/track-video`, { watchSeconds })).data;
  },

  /**
   * API 5: Lấy đề thi Quiz kiểm tra năng lực cuối chặng (Milestone Quiz)
   * @param {string} nodeId
   */
  async getMilestoneQuiz(nodeId) {
    return (await apiClient.get(`/api/v1/practice/roadmaps/nodes/${nodeId}/quiz`)).data;
  },

  /**
   * API 6: Nộp bài thi Quiz chặng học & Chấm điểm tự động (FSM Chuyển trạng thái)
   * @param {string} nodeId
   * @param {Object} answers - { responses: [{ questionId, selectedOptionId, timeSpentSeconds }] }
   */
  async submitMilestoneQuiz(nodeId, answers) {
    return (await apiClient.post(`/api/v1/practice/roadmaps/nodes/${nodeId}/submit-quiz`, answers)).data;
  },

  /**
   * API 7: Nộp bài Quiz bù dành riêng cho học sinh vắng mặt buổi học Live Q&A
   * @param {string} nodeId
   * @param {Object} answers
   */
  async submitMakeupQuiz(nodeId, answers) {
    return (await apiClient.post(`/api/v1/practice/roadmaps/nodes/${nodeId}/submit-makeup-quiz`, answers)).data;
  },

  // =========================================================================
  // Core Flow 2: Quản Lý Phân Công Lớp Học (API 9)
  // =========================================================================

  /**
   * API 9: Phân công hoặc điều chuyển giáo viên phụ trách lớp học cơ sở (Academic Manager)
   * @param {string} classId
   * @param {string} teacherId
   */
  async assignTeacher(classId, teacherId) {
    return (await apiClient.put(`/api/v1/practice/classes/${classId}/assign-teacher`, { teacherId })).data;
  },

  // =========================================================================
  // Phân Cụm Học Sinh & Nhóm Học Tập Vi Mô (Micro Study Groups: 3 - 5 bạn)
  // =========================================================================

  /**
   * Tự động phân cụm K-Means tạo các Lớp Chuyên Đề theo lỗ hổng kiến thức
   * @param {string} campusId
   * @param {number} maxK
   */
  async autoClusterClasses(campusId, maxK = 6) {
    return (await apiClient.post('/api/v1/practice/classes/auto-cluster', { campusId, maxK })).data;
  },

  /**
   * Tự động phân chia học sinh trong lớp thành các nhóm vi mô (3 - 5 bạn/nhóm)
   * @param {string} classId
   * @param {number} preferredGroupSize - Mặc định 4 (chấp nhận 3 - 5)
   */
  async autoPartitionMicroGroups(classId, preferredGroupSize = 4) {
    return (await apiClient.post(`/api/v1/practice/classes/${classId}/micro-groups/auto-partition`, { preferredGroupSize })).data;
  },

  /**
   * Lấy danh sách các nhóm học tập vi mô của lớp học (phục vụ dashboard giáo viên)
   * @param {string} classId
   */
  async getClassMicroGroups(classId) {
    return (await apiClient.get(`/api/v1/practice/classes/${classId}/micro-groups`)).data;
  },

  /**
   * Phân phối đề luyện tập / phiếu bài tập vi mô thích ứng cho nhóm học tập
   * @param {string} classId
   * @param {string} groupId
   * @param {string} worksheetId
   * @param {string} worksheetTitle
   */
  async assignGroupWorksheet(classId, groupId, worksheetId, worksheetTitle) {
    return (await apiClient.post(`/api/v1/practice/classes/${classId}/micro-groups/${groupId}/assign-worksheet`, { worksheetId, worksheetTitle })).data;
  }
};

export default practiceService;
