# [29/11/2026]

## [29/11/2026] - Sửa Toàn Màn Hình, Khóa Viewport Không Scroll & Mở Ngay UI Khi Thoát Lần 3 Phòng Thi V-ACT

- **Phòng Thi Thử V-ACT ([MockAssessmentPage.jsx](./src/components/diagnostic/MockAssessmentPage.jsx), [ExamRoom.jsx](./src/components/diagnostic/ExamRoom.jsx), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx), [mockExam.js](./src/utils/mockExam.js))**:
  - **Thoát lần 3 hiện ngay UI, nộp BE chạy ngầm**: Bổ sung `buildLockedViolationResult` để khi chạm `tabSwitchCount >= 3`, hệ thống tự thoát fullscreen, tắt camera và mở ngay màn hình xác nhận khóa/thu bài (nút **"Hoàn tất & Quay lại"** khả dụng tức thì) thay vì kẹt ở popup chờ BE; request `mockExamService.submit` chạy ngầm và tự cập nhật điểm/đáp án khi hoàn tất (hoặc cho phép **"Thử gửi lại"** nếu lỗi mạng).
  - **Toàn màn hình & Zero-Scroll Layout**: Render phòng thi qua `createPortal(..., document.body)` (`z-[200]`, `lg:overflow-hidden`), xử lý quyền Camera trước `requestFullscreen()` khi cần bật `prompt`, thay `lg:h-[calc(100vh-61px)]` trong `ExamRoomBody` bằng `flex-1 min-h-0`, và gắn Camera giám sát vào `sidebarFooter` cột phải để không che chú thích.
- **Dashboard & Nhóm Vi Mô Giảng Viên ([TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx), [ClassMicroGroupsModal.jsx](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Phân biệt ô chưa có dữ liệu (`—`) với điểm `0%` thật, fallback suy luận miền từ `specialty`/tên lớp và cảnh báo lệch sĩ số nhóm lưu cũ.
- **Post-Exam Outcome Tracking & UI Polish**:
  - Hoàn thiện `outcomeValidation.js`, `outcomeService.js`, `StudentExamOutcomeCard.jsx`, `PostExamOutcomeModal.jsx`, `PostExamOutcomeReportPanel.jsx` và Public Landing Page.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **124/124 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.61s** (`0` lỗi).
