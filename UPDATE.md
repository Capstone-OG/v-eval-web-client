# [01/12/2026]

## [01/12/2026] - Đồng Bộ Dữ Liệu Thật Tổng Quan Học Sinh & Hoàn Thiện UI Đăng Nhập Trắng – Xanh

- **Đồng Bộ Điểm ĐGNL Ước Tính & Mục Tiêu Thực Từ API ([studentScore.js](./src/utils/studentScore.js), [practiceService.js](./src/services/practiceService.js), [App.jsx](./src/App.jsx), [HeroBanner.jsx](./src/components/dashboard/HeroBanner.jsx), [StudentSummaryCards.jsx](./src/components/dashboard/StudentSummaryCards.jsx))**:
  - Tải song song `getStudentDashboard`, `getDiagnosticHistory`, `getMyForecast` và `getMyOutcome` để đồng bộ điểm dự báo (`predictedScore` + `scoreRange` thật từ API) và mục tiêu (`currentTargetScore` từ Identity) giữa **Tổng quan Học tập** và **Kết quả thi thật ĐGNL** (tránh lệch `1120/950` vs `1135/940` hay `0 / 0 - 25`).
  - Xóa fallback hardcode `320` / `'275 - 365'` trong `practiceService.js`, không tự suy khoảng SEM giả ở client và làm mới `getStudentDashboard` ngay sau `onCompleteDiagnostic`.
- **Trang Đăng Nhập / Đăng Ký Tone Trắng – Xanh ([WebLoginPage.jsx](./src/components/auth/WebLoginPage.jsx), [LoginForm.jsx](./src/components/auth/LoginForm.jsx), [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx))**:
  - Sử dụng ảnh [picture_login.png](../../img/picture_login.png) ➔ [login_exam_illustration.png](./src/assets/login_exam_illustration.png), khóa cuộn trang, tối ưu 2 cột form Đăng ký và ghim cố định liên kết chân card khi hiện lỗi validate.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **130/130 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.61s** (`0` lỗi).
