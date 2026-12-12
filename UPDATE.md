# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [12/12/2026] - Tối Giản Mật Độ KPI & Bố Cục Above-the-Fold Dashboard Phụ Huynh (`ParentDashboardView.jsx`)
- **Tối Giản Chiều Cao Để Hiển Thị Trọn Khung Biểu Đồ Trên 1 Màn Hình ([ParentDashboardView.jsx](./src/components/dashboard/ParentDashboardView.jsx), [parentDashboardAnalytics.js](./src/utils/parentDashboardAnalytics.js))**:
  - Ép gọn chiều cao banner đầu trang (`py-3`), dải cảnh báo Mức 3 (`py-2`), và 4 thẻ KPI (`p-3.5 sm:p-4 space-y-2`, bỏ ô icon vuông góc trên thay bằng icon inline nhỏ, đưa Ring Gauge `w-11 h-11` & 7 chấm chuyên cần `CN..T7` cùng hàng).
  - Điều chỉnh chiều cao 2 biểu đồ `recharts` (`h-56` → `h-44`) để toàn bộ Banner + Cảnh báo + 4 thẻ KPI + trọn vẹn **Biểu đồ Năng Lực 4 Miền** & **Xu Hướng Điểm** hiển thị đầy đủ trên 1 khung hình laptop, đồng thời thêm padding `XAxis` sửa cắt chữ nhãn ngày phải (`9/11 (#2)`).
- **Kiểm Thử**: [parentDashboardAnalytics.test.js](./tests/parentDashboardAnalytics.test.js); `node --test` đạt **248/248 pass** (`0` fail, `0` skipped), `npx oxlint --quiet` **0 errors**, `vite build` **1.77s**.
