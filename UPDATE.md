# [29/11/2026]

## [29/11/2026] - Thiết Kế Lại UI Lịch Sử Thi Thử V-ACT, Sửa Toàn Màn Hình Zero-Scroll & Mở Ngay UI Sau Vi Phạm Lần 3

- **Lịch Sử Thi Thử V-ACT & Xem Lại Đáp Án ([MockExamHistoryTab.jsx](./src/components/diagnostic/MockExamHistoryTab.jsx), [StudentHistoryPage.jsx](./src/components/diagnostic/StudentHistoryPage.jsx), [AttemptAnswerReviewList.jsx](./src/components/common/AttemptAnswerReviewList.jsx), [mockExam.js](./src/utils/mockExam.js))**:
  - Thiết kế lại toàn bộ tab *Thi thử* trong *Lịch sử làm bài*: đồng bộ cả lịch sử local và Backend (`mergeMockHistoryRecords`), thêm 4 KPI tổng quan, bộ lọc trạng thái (`Tất cả / Đã công nhận / Chờ thẩm định`), thẻ danh sách có badge điểm `/1200` + trạng thái giám sát, và Hero Summary Banner chi tiết kèm ghi chú thẩm định của Giảng viên.
  - Thêm `dedupeReviewQuestions` và `mapMockDetailAnswersToReview` để khử trùng lặp đáp án (`232` -> `116`), sửa hàng nút cụm câu `flex-wrap` không tràn ngang mép phải, tách dòng chuyên đề khỏi nút `"Hỏi Gia sư AI"` và hiển thị `passageContent` cho câu đọc hiểu.
- **Phòng Thi Thử V-ACT Toàn Màn Hình & Khóa Lần 3 ([MockAssessmentPage.jsx](./src/components/diagnostic/MockAssessmentPage.jsx), [ExamRoom.jsx](./src/components/diagnostic/ExamRoom.jsx), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Render qua `createPortal(..., document.body)`, xin quyền Camera trước `requestFullscreen()`, khóa viewport `flex-1 min-h-0` + `lg:overflow-hidden`, gắn Camera vào `sidebarFooter`, reset debounce khi quay lại toàn màn hình và mở ngay UI đã thu bài khi thoát lần 3 (`buildLockedViolationResult`).
- **Dashboard & Nhóm Vi Mô Giảng Viên + Post-Exam Outcome Tracking**:
  - Cập nhật `TeacherDashboardView.jsx` (`—` cho ô chưa dữ liệu), `ClassMicroGroupsModal.jsx` (cảnh báo lệch sĩ số) và `PostExamOutcome*`.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **127/127 Passed** (`0` lỗi); `npm run build` hoàn tất trong **2.08s** (`0` lỗi).
