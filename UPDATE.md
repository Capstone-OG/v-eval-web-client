# [01/12/2026]

## [01/12/2026] - Đồng Bộ Trạng Thái Lộ Trình & Dữ Liệu Thật Tổng Quan Học Sinh + UI Đăng Nhập Trắng – Xanh

- **Sửa Trạng Thái Lộ Trình Giả ("Cần kích hoạt") & Lệch Chặng #1 ([useStudentActivation.js](./src/hooks/useStudentActivation.js), [DiagnosticOnboardingCard.jsx](./src/components/dashboard/DiagnosticOnboardingCard.jsx), [ConnectedRoadmapPage.jsx](./src/components/roadmap/ConnectedRoadmapPage.jsx), [HeroBanner.jsx](./src/components/dashboard/HeroBanner.jsx), [App.jsx](./src/App.jsx))**:
  - Kiểm tra song song `getMyRoadmap` và `getStudentTuitionStatus` trong `useStudentActivation`: khi học sinh đã có lộ trình mở khóa/được duyệt (`totalMilestones > 0`), xác nhận ngay `step: 'ready'`, không chặn mở lộ trình và không hiển thị giả *"Lộ trình học (Cần kích hoạt)"* hay *"Chặng 1 (0/15)"*.
  - Sửa `ConnectedRoadmapPage.jsx` bỏ qua node `_assessmentStatus === 'MASTERED'` khi tìm `firstActiveNode` (tránh báo *"Học ngay Chặng #1"* dù đã xong `19/20`).
- **Đồng Bộ Điểm, Mục Tiêu & Đếm Ngược Ngày Thi Từ CSDL ([examCountdown.js](./src/utils/examCountdown.js), [studentScore.js](./src/utils/studentScore.js), [AccountNavbar.jsx](./src/components/layout/AccountNavbar.jsx), [StudentSummaryCards.jsx](./src/components/dashboard/StudentSummaryCards.jsx))**:
  - Đọc số ngày còn lại từ `AcademicTerms` / `activeCourseEndDate` thay thế `29/03` (`118 ngày`) hardcode; đồng bộ điểm dự báo & mục tiêu thật từ `getMyForecast` + `getMyOutcome` + `getDiagnosticHistory`.
- **Trang Đăng Nhập / Đăng Ký Tone Trắng – Xanh ([WebLoginPage.jsx](./src/components/auth/WebLoginPage.jsx), [LoginForm.jsx](./src/components/auth/LoginForm.jsx), [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx))**: Hoàn thiện với [picture_login.png](../../img/picture_login.png), không thanh cuộn và giữ cố định chân card.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.84s** (`0` lỗi).
