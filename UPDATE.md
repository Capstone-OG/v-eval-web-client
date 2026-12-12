# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [12/12/2026] - Nâng Cấp Trực Quan Hóa Dashboard Phụ Huynh & Tinh Gọn Banner Đầu Trang (`ParentDashboardView.jsx`)
- **Tinh Gọn Tầng Đầu & Dải Cảnh Báo ([ParentDashboardView.jsx](./src/components/dashboard/ParentDashboardView.jsx), [parentDashboardAnalytics.js](./src/utils/parentDashboardAnalytics.js))**:
  - Tinh chỉnh Profile Header đầu trang: gắn trực tiếp ngữ cảnh học tập của con (`Lớp · Mục tiêu .../1200đ · Trường`) dưới tên con để nối mạch với biểu đồ bên dưới, đồng thời phân cấp rõ nút chính (`Nhắn Tin Giáo Viên`) và nút phụ (`Thêm con`).
  - Thêm `formatParentAlertSummary` loại bỏ tiền tố lặp (`Cảnh báo học tập Mức 3: Cảnh báo nguy cơ cao...`), đổi dải cảnh báo sang thẻ viền nhấn trái dịu mắt (`border-l-4 border-l-rose-500`) và bỏ `truncate` cắt ngang chữ.
- **Trực Quan Hóa Dữ Liệu & Chống Hiển Thị `0 / 1200`**:
  - Chuẩn hóa điểm dự báo & bài thi `/1200`, thêm SVG Ring Gauge, thanh tiến độ mục tiêu, **7 chấm chuyên cần `T2..CN`**, chặng lộ trình đang học, cùng **Biểu đồ Năng Lực 4 Miền** & **Xu Hướng Điểm Qua Các Đợt Thi** (`recharts`), và badge mức độ + mốc chuẩn `70` cho khối `Đánh Giá 3 Mặt Học Tập`.
- **Kiểm Thử**: Cập nhật [parentDashboardAnalytics.test.js](./tests/parentDashboardAnalytics.test.js); `node --test` đạt **248/248 pass** (`0` fail, `0` skipped), `npx oxlint --quiet` **0 errors**, `vite build` **1.77s**.
