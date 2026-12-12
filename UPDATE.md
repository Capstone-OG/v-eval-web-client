# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [12/12/2026] - Nâng Cấp Trực Quan Hóa Dashboard Phụ Huynh (`ParentDashboardView.jsx`)
- **Phân Tích & Chuẩn Hóa Dữ Liệu ([parentDashboardAnalytics.js](./src/utils/parentDashboardAnalytics.js))**:
  - Khắc phục lỗi `0 / 1200 điểm` và `0 - 0` khi `getMyForecast` trả về `calculationSource: 'NONE'` bằng `resolveParentForecastSummary` (fallback hợp lệ sang `currentEstimatedScore` hoặc điểm bài thi đã quy đổi, hoặc hiện trạng thái chờ dữ liệu thay cho số `0` gây hiểu nhầm).
  - Thêm `normalizeSubmissionScore1200`, `resolveDomainRadarChartData`, `resolveRecentExamsSeries`, `resolveWeeklyActivityStrip`, `getReadinessGaugeMetrics` và `getPillarStatusBadge`.
- **Cải Tiến Giao Diện Dashboard Phụ Huynh ([ParentDashboardView.jsx](./src/components/dashboard/ParentDashboardView.jsx))**:
  - Thu gọn khối chọn con bị lặp khi chỉ theo dõi 1 con (gộp `+ Liên kết thêm con` vào thanh banner, đưa dải cảnh báo Mức 3 lên `above-the-fold`).
  - Trực quan hóa cả 4 thẻ KPI: thanh tiến độ mục tiêu `900đ`, **SVG Ring Gauge** cho `Mức Độ Sẵn Sàng Thi`, **7 chấm chuyên cần `T2..CN`** trong thẻ `Thời Gian Học` và tên chặng đang học trên thẻ `Lộ Trình Cá Nhân`.
  - Bổ sung 2 biểu đồ `recharts`: **Biểu đồ Năng Lực 4 Miền Kiến Thức** (`BarChart` ngang so với mục tiêu) và **Xu Hướng Điểm Qua Các Đợt Thi** (`AreaChart` kèm mốc mục tiêu `ReferenceLine`).
  - Gắn badge mức độ (`Tốt`, `Khá ổn`, `Cần củng cố`, `Mức yếu`) và vạch mốc chuẩn `70` ở khối `Đánh Giá 3 Mặt Học Tập`, đồng thời sửa hiển thị điểm chuẩn `/1200` trong danh sách bài thi gần đây.
- **Kiểm Thử**: Thêm unit test trong [parentDashboardAnalytics.test.js](./tests/parentDashboardAnalytics.test.js); `node --test` đạt **247/247 pass** (`0` fail, `0` skipped), `npx oxlint --quiet` **0 errors**, `vite build` **1.92s**.
