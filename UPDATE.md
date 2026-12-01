# [01/12/2026]

## [01/12/2026] - Đồng Bộ Dữ Liệu Thật Tổng Quan Học Sinh & Hoàn Thiện UI Đăng Nhập Trắng – Xanh

- **Đồng Bộ Điểm ĐGNL, Mục Tiêu & Đếm Ngược Ngày Đợt Thi Từ API ([examCountdown.js](./src/utils/examCountdown.js), [studentScore.js](./src/utils/studentScore.js), [practiceService.js](./src/services/practiceService.js), [App.jsx](./src/App.jsx), [HeroBanner.jsx](./src/components/dashboard/HeroBanner.jsx), [AccountNavbar.jsx](./src/components/layout/AccountNavbar.jsx), [StudentSummaryCards.jsx](./src/components/dashboard/StudentSummaryCards.jsx))**:
  - Loại bỏ đếm ngược giả `29/03` (`118 ngày`) trong `HeroBanner.jsx`; dùng chung `resolveUpcomingExam` đọc từ `AcademicTerms` thật trên Backend (khớp `Còn 14 ngày` như Header) hoặc `activeCourseEndDate`, ẩn badge đếm ngược nếu CSDL chưa có lịch.
  - Tải song song `getStudentDashboard`, `getDiagnosticHistory`, `getMyForecast`, `getMyOutcome` và `getAcademicTerms` để đồng bộ điểm dự báo + `scoreRange` + mục tiêu thật, xóa fallback hardcode `320` / `'275 - 365'` trong `practiceService.js`.
- **Trang Đăng Nhập / Đăng Ký Tone Trắng – Xanh ([WebLoginPage.jsx](./src/components/auth/WebLoginPage.jsx), [LoginForm.jsx](./src/components/auth/LoginForm.jsx), [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx))**:
  - Sử dụng ảnh [picture_login.png](../../img/picture_login.png) ➔ [login_exam_illustration.png](./src/assets/login_exam_illustration.png), khóa cuộn trang, tối ưu 2 cột form Đăng ký và ghim cố định liên kết chân card khi hiện lỗi validate.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.62s** (`0` lỗi).
