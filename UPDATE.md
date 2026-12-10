# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [10/12/2026] - Kết Nối Toa Bù Điểm `0/1 Knapsack` Vào Chặng Học `P-L-A-R` Trên Lộ Trình Cá Nhân Hóa

- **API & Chuẩn Hóa Dữ Liệu ([`practiceService.js`](./src/services/practiceService.js))**:
  - Mở rộng `normalizePrescriptionItem` ánh xạ thêm `roadmapNodeId`, `prescriptionStatus`, `isInRoadmap`, `isReopened` và bổ sung hàm `startPrescriptionStage` gọi `POST /api/practice/predictions/prescriptions/start-stage` (kèm phát sự kiện `veval:flow6-updated`).
- **Điều Hướng Từ Toa Bù Điểm Sang Không Gian `P-L-A-R` ([`ScorePredictionPanel.jsx`](./src/components/dashboard/ScorePredictionPanel.jsx), [`LearningAnalyticsView.jsx`](./src/components/dashboard/LearningAnalyticsView.jsx), [`App.jsx`](./src/App.jsx))**:
  - Thêm `handleStartPrescriptionPlar` kích hoạt đưa chuyên đề Knapsack vào chặng ưu tiên trên Lộ trình, thông báo kiến thức nền cần ôn kèm (nếu có) và chuyển thẳng vào tab `adaptive-practice` đúng `nodeId`; cập nhật nhãn nút theo trạng thái (`Học chặng P-L-A-R`, `Tiếp tục học chặng P-L-A-R`, `Đã khắc phục • Mở lại ôn P-L-A-R`).
- **Nhận Diện Chặng Bổ Sung & Đồng Bộ Sau Pha `Reflect` ([`PlarNodeStudioPanel.jsx`](./src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Hiển thị nhãn `Chặng bổ sung từ Toa bù điểm` (kèm `Lượt ôn #...` khi mở lại, bỏ ký hiệu tia sét) trên header chặng học và phát sự kiện `veval:flow6-updated` sau khi hoàn thành `Reflect`.
- **Kiểm Thử**: `npm run build` (`vite build`) thành công trong **2.79s** (`0` lỗi).
