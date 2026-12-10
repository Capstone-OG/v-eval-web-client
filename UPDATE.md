# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [10/12/2026] - Chuẩn Hóa Sơ Đồ DAG & Tách Bạch Trạng Thái Tab `Ưu tiên` (`Đã nắm vững` vs `Đã hoàn thành`)

- **Sơ đồ DAG ([RoadmapDagSkillTree.jsx](./src/components/roadmap/RoadmapDagSkillTree.jsx))**:
  - Làm rõ nhãn nhánh ưu tiên mở rộng ±1 (`Nền tảng trước · Ưu tiên`, `Kế tiếp sau · Ưu tiên`) và hỗ trợ hiển thị badge nhận diện `⚡ Bù điểm` / `⚡ Toa bù điểm` ngay trên cả DAG Chương (`Toàn bộ`) lẫn DAG Kỹ năng (`Cá nhân`).
- **Tab `Ưu tiên` ([ConnectedRoadmapPage.jsx](./src/components/roadmap/ConnectedRoadmapPage.jsx))**:
  - Tách bạch rõ ràng hai trạng thái trong bộ lọc và thẻ kỹ năng: **`★ Đã nắm vững (qua bài thi)`** (đạt ≥ 70% qua bài kiểm tra, chưa hoàn thành chặng P-L-A-R) và **`✓ Đã hoàn thành P-L-A-R`** (đã hoàn tất đủ 4 bước học), đồng thời ưu tiên đẩy các chặng nổi bật lên đầu danh sách.
- **Kiểm thử**: `npm run build` (`vite build`) thành công trong **3.23s** (`0` lỗi).
