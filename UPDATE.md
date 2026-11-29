# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [29/11/2026] - Phân Biệt Ô Heatmap Chưa Có Dữ Liệu (`—`) & Cảnh Báo Chênh Lệch Sĩ Số Nhóm Vi Mô

- **Dashboard Giảng Viên ([TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx))**:
  - Phân biệt ô chưa có dữ liệu làm bài (`—` xám trung tính) với điểm `0%` thật; bổ sung `inferDomainCodeFromText` fallback theo `currentUser?.specialty` / tên lớp để mọi tài khoản giảng viên tự lọc đúng môn.
- **Modal Chia Nhóm Vi Mô ([ClassMicroGroupsModal.jsx](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Hiển thị sĩ số lớp thực tế (`classData.totalStudents`) và banner nhắc cập nhật khi tổng thành viên sơ đồ nhóm lưu cũ khác sĩ số lớp hiện tại.
- **Kiểm thử**: `node --test tests/*.test.js` đạt **115/115 Passed**; `npm run build` đạt **0 lỗi (4.03s)**.
