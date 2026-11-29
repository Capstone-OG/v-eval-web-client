# [29/11/2026]

## [29/11/2026] - Sửa Toàn Màn Hình & Khóa Viewport Không Scroll Phòng Thi V-ACT, Heatmap Giảng Viên & Post-Exam Outcome UI

- **Phòng Thi Thử V-ACT & Khung Phòng Thi ([MockAssessmentPage.jsx](./src/components/diagnostic/MockAssessmentPage.jsx), [ExamRoom.jsx](./src/components/diagnostic/ExamRoom.jsx), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx), [mockExam.js](./src/utils/mockExam.js))**:
  - Render phòng thi thử (`takingExam`) qua `createPortal(..., document.body)` (`z-[200]`, khóa scroll nền, `lg:overflow-hidden`) để tách khỏi stacking context `z-10` của `App.jsx`.
  - Thay chiều cao cứng `lg:h-[calc(100vh-61px)]` trong `ExamRoomBody` bằng `flex-1 min-h-0` để phần thân tự khớp phần chiều cao còn lại khi `ExamRoomHeader` có padding toàn màn hình, loại bỏ hoàn toàn thanh cuộn dọc ngoài màn hình và đưa khung Camera giám sát vào `sidebarFooter` cột phải để không che chú thích trạng thái.
  - Bổ sung `shouldPromptCameraBeforeFullscreen`, `isDocumentFullscreen` và cổng 1 chạm không tính vi phạm (`z-[210]`) để giữ chế độ toàn màn hình xuyên suốt lúc xin quyền Camera và nạp đề.
- **Dashboard & Nhóm Vi Mô Giảng Viên ([TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx), [ClassMicroGroupsModal.jsx](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Phân biệt ô chưa có dữ liệu làm bài (`—`) với điểm `0%` thật; fallback nhận diện miền từ `currentUser?.specialty`/tên lớp và cảnh báo khi sĩ số nhóm lưu cũ lệch sĩ số lớp.
- **Post-Exam Outcome Tracking & UI Polish**:
  - Hoàn thiện `outcomeValidation.js`, `outcomeService.js`, `StudentExamOutcomeCard.jsx`, `PostExamOutcomeModal.jsx`, `PostExamOutcomeReportPanel.jsx` và chuẩn hóa Public Landing Page.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **123/123 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.57s** (`0` lỗi).
