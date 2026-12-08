# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [09/12/2026] - Tab Đồ Thị DAG Tương Tác (Skill Tree + Node Inspector) Chia Theo 4 Khối Môn Trong Lộ Trình Cá Nhân Hóa

- **Component mới [RoadmapDagSkillTree.jsx](./src/components/roadmap/RoadmapDagSkillTree.jsx)**:
  - Chia trực quan theo 4 khối môn ĐGNL (**Toán & Tư duy Logic**, **Sử dụng Ngôn ngữ**, **Khoa học Tự nhiên**, **Khoa học Xã hội**) kèm tiến độ `%`.
  - Đồ thị DAG phân nhánh theo tầng Topological (trái → phải) với cạnh cong Bezier có hướng, kéo thả tự do (`drag-to-pan`), Zoom `50–140%`, `Fit-to-View`, và highlight chuỗi tiên quyết (ancestors/descendants) khi bấm/hover node.
  - Bảng **Node Detail Inspector** bên phải hiển thị độ thành thạo BKT (kèm mốc `85%`), lý do đạt được / lý do đang khóa, chi tiết nội dung học + 4 bước P-L-A-R, danh sách node tiên quyết & node mở khóa kế tiếp và nút vào học ngay.
- **Tích hợp vào [ConnectedRoadmapPage.jsx](./src/components/roadmap/ConnectedRoadmapPage.jsx)**:
  - Thêm tab **`Sơ đồ DAG`** ngay cạnh tab **`Tất cả`**; `npm run build` sạch (**1.75s**, `0` lỗi).
