# [29/11/2026]

## [29/11/2026] - Phân Biệt Ô Heatmap Chưa Có Dữ Liệu (`—`), Cảnh Báo Sĩ Số Nhóm Vi Mô & Post-Exam Outcome Tracking UI

- **Dashboard Giảng Viên ([TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx))**:
  - Phân biệt ô chưa có dữ liệu làm bài (`—` xám trung tính) với điểm `0%` thật; bổ sung `inferDomainCodeFromText` fallback theo `currentUser?.specialty` / tên lớp để mọi tài khoản giảng viên tự lọc đúng môn.
- **Modal Chia Nhóm Vi Mô ([ClassMicroGroupsModal.jsx](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Hiển thị sĩ số lớp thực tế (`classData.totalStudents`) và banner nhắc cập nhật khi tổng thành viên sơ đồ nhóm lưu cũ khác sĩ số lớp hiện tại.
- **Post-Exam Outcome Tracking & Cross-Role UI Refinement (`V-Eval-Web_Client`)**:
  - Added `outcomeValidation.js`, `outcomeService.js`, `StudentExamOutcomeCard.jsx`, `PostExamOutcomeModal.jsx`, and `PostExamOutcomeReportPanel.jsx` across Student, Academic Manager, and Academic Director portals.
  - Redesigned Outcome views with 0–1200 visual trajectory bars, executive KPI cards, interactive course drill-down, searchable/filterable individual student outcome table, and Student Outcome Detail Modal with 1-click proof verification.
  - Normalized course display names (`Học phí ...` -> `Khóa ...`), scoped Manager sidebar metrics to their assigned campus, removed CS1 binding from Director navbar term pill, cleaned internal spec labels, and optimized Public Landing Page hero/footer layout.
- **Kiểm thử**: `node --test tests/*.test.js` đạt **115/115 Passed** cho luồng hiện hành (Outcome suite: 121/121); `npm run build` đạt **0 lỗi (4.03s)**.
