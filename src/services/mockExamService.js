import apiClient from './apiClient.js';

export function createMockExamService(client = apiClient) {
  return {
    async getExams() {
      const { data } = await client.get('/api/content/exams');
      if (!Array.isArray(data)) throw new Error('Danh sách đề thi không hợp lệ.');
      return data.filter((exam) => exam.isPublished === true && exam.examCategory === 'FULL_MOCK');
    },
    async start(examId, studentId) {
      if (!studentId || !examId) throw new Error('Chưa xác định được học sinh hoặc đề thi.');
      const { data } = await client.post(`/api/practice/mock-exams/${encodeURIComponent(examId)}/start`, { studentId });
      if (data?.studentId !== studentId || !data.submissionId || !Array.isArray(data.questions) || !data.questions.length) {
        throw new Error('Phiên thi trả về không hợp lệ. Vui lòng thử lại.');
      }
      return data;
    },
    async submit(submissionId, answers) {
      const endpoint = `/api/practice/mock-exams/${encodeURIComponent(submissionId)}`;
      const isFinished = (result) => ['COMPLETED', 'UNDER_REVIEW', 'DISQUALIFIED'].includes(result?.status);
      try {
        const { data } = await client.post(`${endpoint}/submit`, { answers });
        if (!isFinished(data)) throw new Error('Máy chủ chưa xác nhận nộp bài thành công. Bài làm được giữ lại để thử gửi lại.');
        return data;
      } catch (error) {
        // A timed-out request may already have saved the result on the server.
        const existing = await client.get(endpoint).then((response) => response.data).catch(() => null);
        if (existing?.submissionId === submissionId && isFinished(existing)) return existing;
        throw error;
      }
    },
    async getResult(submissionId) {
      return (await client.get(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}`)).data;
    },
    async logTabDeparture(submissionId, reason = 'Học sinh chuyển sang tab hoặc ứng dụng khác.') {
      return (await client.post(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}/log-tab-departure`, { reason })).data;
    },
    async uploadSnapshot(submissionId, payload) {
      return (await client.post(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}/upload-snapshot`, payload)).data;
    },
    async getSnapshots(submissionId) {
      return (await client.get(`/api/practice/mock-exams/${encodeURIComponent(submissionId)}/snapshots`)).data;
    },
    async getTeacherSubmissions(classId = null, { flaggedOnly = false } = {}) {
      const params = new URLSearchParams();
      if (classId && classId !== 'ALL') params.set('classId', classId);
      if (flaggedOnly) params.set('flaggedOnly', 'true');
      const qs = params.toString() ? `?${params.toString()}` : '';
      return (await client.get(`/api/practice/mock-exams/teacher-submissions${qs}`)).data;
    }
  };
}
export const mockExamService = createMockExamService();
