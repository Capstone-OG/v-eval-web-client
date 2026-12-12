# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [12/12/2026] - Tinh Gọn Tầng Dưới Dashboard Phụ Huynh (Khử Trùng Lặp & Sạch Tag Kỹ Thuật) (`ParentDashboardView.jsx`)
- **Loại Bỏ Chồng Chéo & Làm Sạch Dữ Liệu ([ParentDashboardView.jsx](./src/components/dashboard/ParentDashboardView.jsx), [parentDashboardAnalytics.js](./src/utils/parentDashboardAnalytics.js))**:
  - Gỡ bỏ card `Hồ sơ học tập của con` bị lặp với Banner đầu trang; chuyển nút `Hủy liên kết tài khoản con` xuống chân trang tinh tế.
  - Nâng cấp `formatParentAlertSummary` gỡ bỏ triệt để tag kỹ thuật thô (`[TIER_3_CRITICAL - ...]`) và tiền tố lặp; gom `Cảnh báo học tập` thành danh sách compact sạch sẽ (1 nút `Xử Lý & Họp 3 Bên` ở header thay vì lặp 3 nút đỏ) và rút gọn `Bài thi gần đây` thành bảng 1 dòng/bài.
  - Cải tiến cột phải thành **Cấu Thành Sẵn Sàng Thi (`50% / 35% / 15%`)** kèm vạch chuẩn `70`, badge trạng thái và hộp **Gợi ý đồng hành tuần này** (`buildWeeklyCompanionTip`).
- **Kiểm Thử**: [parentDashboardAnalytics.test.js](./tests/parentDashboardAnalytics.test.js); `node --test` đạt **248/248 pass** (`0` fail, `0` skipped), `npx oxlint --quiet` **0 errors**, `vite build` **1.82s**.
