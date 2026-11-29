# [29/11/2026]

## [29/11/2026] - Sửa Lỗi Không Giữ Toàn Màn Hình Khi Vào Thi Thử V-ACT, Heatmap Giảng Viên & Post-Exam Outcome UI

- **Phòng Thi Thử V-ACT ([MockAssessmentPage.jsx](./src/components/diagnostic/MockAssessmentPage.jsx), [mockExam.js](./src/utils/mockExam.js), [mockExam.test.js](./tests/mockExam.test.js))**:
  - Render phòng thi thử (`takingExam`) qua `createPortal(..., document.body)` (`fixed inset-0 z-[200] h-screen w-screen overflow-y-auto`) và khóa cuộn nền `document.body.style.overflow = 'hidden'` để tách khỏi stacking context `z-10` của `App.jsx`, tránh nút nổi Gia sư AI/Navbar/Sidebar đè lên phòng thi.
  - Bổ sung `shouldPromptCameraBeforeFullscreen` và `isDocumentFullscreen`: xin quyền Camera trước khi vào toàn màn hình nếu trình duyệt cần bật popup `prompt`, lắng nghe liên tục `fullscreenchange`/`webkitfullscreenchange`, và hiển thị cổng vào toàn màn hình 1 chạm không tính vi phạm (`z-[210]`) nếu trình duyệt thoát fullscreen trong lúc tải đề.
- **Dashboard & Nhóm Vi Mô Giảng Viên ([TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx), [ClassMicroGroupsModal.jsx](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Phân biệt ô chưa có dữ liệu làm bài (`—`) với điểm `0%` thật; bổ sung `inferDomainCodeFromText` fallback theo `currentUser?.specialty`/tên lớp và cảnh báo khi sĩ số nhóm lưu cũ lệch sĩ số lớp hiện tại.
- **Post-Exam Outcome Tracking & UI Polish**:
  - Hoàn thiện `outcomeValidation.js`, `outcomeService.js`, `StudentExamOutcomeCard.jsx`, `PostExamOutcomeModal.jsx`, `PostExamOutcomeReportPanel.jsx` và chuẩn hóa nhãn khóa học/Public Landing Page.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **123/123 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.63s** (`0` lỗi).
