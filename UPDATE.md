# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [06/12/2026] - Chuẩn Hóa Cảnh Báo Sớm, Xem Đề Nhóm Vi Mô, Lịch Sử Phiếu & Luyện Tập Knapsack

- **Cảnh Báo Sớm & Phân Quyền ([`EarlyWarningsMentorPanel.jsx`](./src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - Đổi nhãn badge thành `Tự học 7 ngày:` và `Điểm danh lớp:`; ẩn nút `Ghi Nhận Can Thiệp` ở Cấp 3 (`RED`) đối với Giảng viên để chỉ chuyển lên Quản lý cơ sở.
- **Tổng Quan Phụ Huynh & Học Sinh ([`ParentDashboardView.jsx`](./src/components/dashboard/ParentDashboardView.jsx), [`StudentWorksheetsSection.jsx`](./src/components/dashboard/StudentWorksheetsSection.jsx))**:
  - Xóa khối định hướng lộ trình của GV khỏi màn hình Phụ huynh; ẩn các phiếu bài tập đã hoàn thành trên trang Tổng quan học sinh.
- **Giáo Viên Xem Đề Đã Giao ([`AssignedWorksheetModal.jsx`](./src/components/modals/AssignedWorksheetModal.jsx), [`ClassMicroGroupsModal.jsx`](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Bổ sung chế độ `readOnly` cho `AssignedWorksheetModal` và nút **`Xem đề`** cạnh `Đổi đề` trong `ClassMicroGroupsModal`.
- **Lịch Sử Phiếu Bài Tập & Knapsack ([`PrescriptionPracticeModal.jsx`](./src/components/modals/PrescriptionPracticeModal.jsx), [`StudentHistoryPage.jsx`](./src/components/diagnostic/StudentHistoryPage.jsx), [`MockExamHistoryTab.jsx`](./src/components/diagnostic/MockExamHistoryTab.jsx))**:
  - Sửa lỗi tính thời gian câu cuối trước khi reset timer; lưu kết quả `KNAPSACK_PRACTICE` kèm đáp án đúng và lời giải chi tiết vào tab `Phiếu bài tập` (tự động nạp cho bài cũ qua `contentService.getQuestionById`); thiết kế lại header `Kết quả phiếu bài tập` với nút **`Quay lại danh sách`** nổi bật; lọc bỏ bản ghi `localStorage` đã bị xóa khỏi DB ở tab `Thi thử`.
- **Kiểm Thử**: `npm run build` (`vite build`) thành công (`3.65s`).
