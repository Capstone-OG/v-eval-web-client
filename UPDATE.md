# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [09/12/2026] - Sơ Đồ DAG Toàn Màn Hình, Overlay Nhánh Ưu Tiên ±1, KaTeX & Tinh Gọn Màn Học 4 Bước

- **Sơ đồ lộ trình DAG & Floating Inspector ([RoadmapDagSkillTree.jsx](./src/components/roadmap/RoadmapDagSkillTree.jsx), [ConnectedRoadmapPage.jsx](./src/components/roadmap/ConnectedRoadmapPage.jsx), [App.jsx](./src/App.jsx))**:
  - Đưa `Sơ đồ lộ trình` thành tab mặc định, tự đóng Sidebar trái, zoom theo con trỏ + kéo chuột phải + chọn chuột trái; gỡ toàn bộ thuật ngữ `BKT`/`PLAR`/`ZPD`.
  - Hiển thị nhãn **`Ưu tiên`** (chỉ cho kỹ năng chưa hoàn thành `< 85%`), **`Đã đạt`**, **`Nền tảng trước`**, **`Kế tiếp sau`**, dòng lý do mở khóa thực tế (bao gồm *Mở đặc cách* theo đánh giá), chặn vòng DFS ở cả tầng Chương & Kỹ năng và render KaTeX inline (`InlineMathLabel`).
- **Tái thiết kế tinh gọn màn học 4 bước ([PlarNodeStudioPanel.jsx](./src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Gộp 5 dải header/banner thừa thành **1 thanh tiêu đề gọn** (tích hợp nút `← Sơ đồ`, breadcrumb không lặp môn, thanh `Thành thạo % / 85%` + chuỗi `0/2` inline, `Bảng nháp`, `Gia sư AI`, khử lặp tên bài học trong tiêu đề và hỗ trợ KaTeX).
  - Thay 4 hộp bước cồng kềnh bằng **stepper gạch chân 4 cột mảnh (`1. Khởi động · 2. Lý thuyết · 3. Luyện tập · 4. Tổng kết`)**, bỏ banner hộp màu thừa ở từng pha, nâng cấp thẻ câu hỏi & đáp án `A/B/C/D` dạng badge vuông tinh tế và hỗ trợ học trực tiếp mọi kỹ năng đã mở trên khung chuẩn bằng chính giao diện gốc.
  - Kiểm thử `npm run build` sạch (**1.76s**, `0` lỗi).
