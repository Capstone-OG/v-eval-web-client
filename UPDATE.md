# [03/12/2026]

## [03/12/2026] - Chụp Ảnh Webcam Thi Thử Tức Thì & Trích Xuất Minh Chứng Cho Giáo Viên (`MockAssessmentPage`, `TeacherDashboardView`, `ProctoringSnapshotsGallery`)

- **Chụp ảnh webcam ngay lúc vào thi, lúc vi phạm & khi nộp bài ([MockAssessmentPage.jsx](./src/components/diagnostic/MockAssessmentPage.jsx))**:
  - Bỏ độ trễ 30s ban đầu; chụp check-in ngay khi `<video>` sẵn sàng (`readyState >= 2`), chụp định kỳ mỗi 3 phút, chụp tức thì khi rời tab / thoát fullscreen (`warn`), chụp trước khi nộp (`submit`) và tự xin lại camera khi tiếp tục phiên từ `resumePrompt`.
  - Ở lần vi phạm thứ 3 (`count >= 3`), đợi gửi `captureFrameDataUrl` + `logTabDeparture` xong rồi mới `submit()` để BE lưu đủ ảnh & đếm vi phạm trước khi chuyển `UNDER_REVIEW`.
- **Role Giáo viên xem mọi bài thi lớp phụ trách & Trích xuất minh chứng ([TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx), [TeacherSubmissionHistoryView.jsx](./src/components/dashboard/TeacherSubmissionHistoryView.jsx), [TeacherProctoringReviewModal.jsx](./src/components/modals/TeacherProctoringReviewModal.jsx), [ProctoringSnapshotsGallery.jsx](./src/components/common/ProctoringSnapshotsGallery.jsx), [proctoringEvidence.js](./src/utils/proctoringEvidence.js), [mockExamService.js](./src/services/mockExamService.js), [practiceService.js](./src/services/practiceService.js))**:
  - Kết nối `getTeacherMockSubmissions` & `getMockExamSnapshots`: tab **Giám Sát & Ảnh Thi Thử** hỗ trợ xem *Tất cả bài thi* hoặc *Bài có cảnh báo*, hiện cột **Ảnh webcam (`snapshotsCount ảnh`)**, và hiển thị lưới ảnh cả trong màn **Lịch sử làm bài** của từng học sinh (gỡ fallback giả `850`).
  - Đồng bộ ngưỡng cảnh báo `>= 3` (`isProctoringFlagged`) và hỗ trợ Giáo viên **phóng to, lọc ảnh vắng mặt, tải từng ảnh `.jpg`, tải gói `.zip` minh chứng kèm `bien-ban-giam-sat.json` và xuất biên bản PDF/In**.
- **Cập nhật khác trong ngày (`origin/develop` #63)**:
  - Gỡ bỏ thẻ chân trang Sidebar ([Sidebar.jsx](./src/components/layout/Sidebar.jsx)) trên tất cả các vai trò và khóa chuyển pha P-L-A-R khi cần làm bài phục hồi remedial ([PlarNodeStudioPanel.jsx](./src/components/roadmap/PlarNodeStudioPanel.jsx)).
- **Kiểm thử**: `node --test tests/*.test.js` đạt **100%** sau merge; `npm run build` thành công (`0` lỗi).
