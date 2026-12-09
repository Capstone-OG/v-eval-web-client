# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [09/12/2026] - Sơ Đồ DAG Toàn Màn Hình (Toán Học · 100%), Overlay Nhánh Ưu Tiên ±1, KaTeX, Tinh Gọn Màn Học 4 Bước & Đồng Bộ `origin/develop`

- **Sơ đồ lộ trình DAG & Floating Inspector ([`RoadmapDagSkillTree.jsx`](./src/components/roadmap/RoadmapDagSkillTree.jsx), [`ConnectedRoadmapPage.jsx`](./src/components/roadmap/ConnectedRoadmapPage.jsx), [`App.jsx`](./src/App.jsx), [`practiceService.js`](./src/services/practiceService.js))**:
  - Nối trực tiếp `GET /api/practice/roadmaps/my-roadmap/dag` (cache client `60s`), mặc định miền **`Toán học (MATH)`** và tỷ lệ thu phóng **`100%`**, tự đóng Sidebar trái, zoom theo con trỏ + kéo chuột phải + chọn chuột trái; gỡ bỏ `BKT`/`PLAR`/`ZPD`.
  - Hiển thị nhãn **`Ưu tiên`** (`< 85%`), **`Đã đạt`**, **`Nền tảng trước`**, **`Kế tiếp sau`**, dòng lý do mở khóa thực tế (*Mở đặc cách* / tiên quyết), chặn vòng DFS 2 tầng và render KaTeX inline (`InlineMathLabel`).
- **Tái thiết kế tinh gọn màn học 4 bước ([`PlarNodeStudioPanel.jsx`](./src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Gộp header/banner thừa thành **1 thanh tiêu đề gọn** (tích hợp `← Sơ đồ`, breadcrumb không lặp môn, thanh `Thành thạo % / 85%` + chuỗi `0/2` inline, `Bảng nháp`, `Gia sư AI`, khử lặp tên bài học & KaTeX), stepper gạch chân 4 cột mảnh, ô đáp án vuông `A/B/C/D` và dùng chung 1 giao diện gốc cho cả lộ trình cá nhân & khung chuẩn.
- **Đồng bộ `origin/develop` (`f3d9a09`)**: giữ trọn bộ giao diện `item_discrimination_a` (`DiscriminationControl.jsx`, Exam Studio, Moderation).
- **Kiểm thử**: `npm run build` sạch (**0** lỗi).
