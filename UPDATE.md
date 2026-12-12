# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [12/12/2026] - Nâng Cấp Trực Quan Hóa Dashboard Phụ Huynh & Trang Tiến Độ / Kết Quả Của Con
- **Nâng Cấp Trang Tiến Độ & Kết Quả Của Con ([ParentChildResultsView.jsx](./src/components/dashboard/ParentChildResultsView.jsx), [parentChildResults.js](./src/utils/parentChildResults.js))**:
  - Khắc phục triệt để lỗi cắt chữ nhãn đỉnh biểu đồ Radar (`...ết vấn đề – Khoa học Xã hội`, `Toán học, Tư duy Logic & Ph...`) bằng nhãn đỉnh ngắn gọn `shortLabel`, thu `outerRadius="68%"` kèm `margin`, vẫn giữ tên lĩnh vực đầy đủ khi hover Tooltip và ở cột chi tiết bên phải.
  - Nén gọn header banner & thanh tab để toàn bộ biểu đồ Radar nằm trọn trên màn hình desktop mà không phải cuộn nhiều, bổ sung pill tóm tắt nhanh (`TB 4 miền: XX%`, `Lộ trình: X/Y kỹ năng`).
  - Nâng cấp cột `Chi Tiết Từng Lĩnh Vực`: thêm vạch đen đánh dấu ngưỡng mục tiêu ngay trên thanh tiến độ, dải tô mờ phần khoảng hụt cần bù, và badge nổi bật (`Vững vàng` / `Ưu tiên bù` / `Khá nhất` / `Cần ôn thêm`).
  - Sửa tiêu đề động trên tab `Tiến Độ Lộ Trình Cá Nhân` (`Lộ Trình Học Tập Cá Nhân Hóa (${roadmapStages.length} Miền Năng Lực)`) thay cho chữ cứng `3 Chặng Trọng Tâm`, đồng thời cho phép bấm mở/thu gọn từng miền để phụ huynh xem danh sách kỹ năng con và mức độ làm chủ (Read-Only).
- **Tinh Gọn Bố Cục Dashboard Phụ Huynh ([ParentDashboardView.jsx](./src/components/dashboard/ParentDashboardView.jsx), [parentDashboardAnalytics.js](./src/utils/parentDashboardAnalytics.js))**:
  - Gỡ bỏ card `Bài Thi Gần Đây` trùng lặp với tab `Tiến độ & Kết quả của con`, cân đối 2 cột tầng dưới (`Cảnh Báo Học Tập` và `Cấu Thành Sẵn Sàng Thi` `50% / 35% / 15%` + `Gợi ý đồng hành tuần này`), làm sạch tag kỹ thuật `[TIER_3_CRITICAL...]`, sửa `0 / 1200 điểm`, bổ sung Donut Ring Gauge, dải 7 ngày chuyên cần và 2 biểu đồ `h-44` lọt gọn `above-the-fold`.
- **Kiểm Thử**: [parentChildResults.test.js](./tests/parentChildResults.test.js) & [parentDashboardAnalytics.test.js](./tests/parentDashboardAnalytics.test.js); `node --test` (`src` + `tests`) đạt **250/250 pass** (`0` fail, `0` skipped), targeted `npx oxlint --quiet` **0 errors**, `npm run build` (`vite build`) **3.25s**.
