# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [29/11/2026] - Tinh Gọn Trang Học Phí & Biên Lai Điện Tử, Thiết Kế Lại UI Lịch Sử Thi Thử V-ACT & Toàn Màn Hình Zero-Scroll

- **Trang Học Phí & Biên Lai Điện Tử ([TuitionPaymentView.jsx](./src/components/payment/TuitionPaymentView.jsx))**:
  - Loại bỏ tên cổng `PayOS`, mã nội bộ và thuật ngữ kỹ thuật (*P-L-A-R, Socratic, SM-2, K-Means, Standard Adaptive*) khỏi giao diện người dùng; cân đối thẻ đợt học đang kích hoạt, tinh gọn khối quyền lợi và bung full-width cho thanh lịch 2 đợt + lưới 2 thẻ học phí.
  - Thiết kế lại modal biên lai dạng tờ giấy nền ngà (`#FFFDF9`) có đường cắt nét đứt khoét nửa vòng cung trong suốt thật hai bên, phần đầu gọn với tên khóa học & trạng thái, khung chi tiết bên trong đặt dòng số tiền màu hồng nổi bật ở cuối.
- **Lịch Sử Thi Thử V-ACT & Xem Lại Đáp Án ([MockExamHistoryTab.jsx](./src/components/diagnostic/MockExamHistoryTab.jsx), [StudentHistoryPage.jsx](./src/components/diagnostic/StudentHistoryPage.jsx), [AttemptAnswerReviewList.jsx](./src/components/common/AttemptAnswerReviewList.jsx), [mockExam.js](./src/utils/mockExam.js))**:
  - Thiết kế lại toàn bộ tab *Thi thử* trong *Lịch sử làm bài*, khử trùng lặp đáp án (`232` -> `116`), sửa tràn ngang cụm câu hỏi và hiển thị `passageContent`.
- **Phòng Thi Thử V-ACT Toàn Màn Hình & Khóa Lần 3 ([MockAssessmentPage.jsx](./src/components/diagnostic/MockAssessmentPage.jsx), [ExamRoom.jsx](./src/components/diagnostic/ExamRoom.jsx), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Render qua `createPortal`, khóa viewport zero-scroll, gắn Camera vào `sidebarFooter` và mở ngay UI đã thu bài khi vi phạm lần 3.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **127/127 Passed** (`0` lỗi); `npm run build` hoàn tất `0` lỗi.
