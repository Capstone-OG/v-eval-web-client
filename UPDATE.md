# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [05/12/2026] - Sổ Tay Lỗi Sai Phong Cách Quyển Vở Kẻ Dòng & Chữ Viết Tay, Popup Ôn Tập 2 Cột Rộng & Thiết Kế Lại Modal Báo Lỗi

- **Trang Chi Tiết Sổ Tay Phong Cách Quyển Vở Mở ([`MistakeNotebookSM2View.jsx`](./src/components/dashboard/MistakeNotebookSM2View.jsx), [`index.html`](./index.html), [`index.css`](./src/index.css))**:
  - Tích hợp font chữ viết tay tiếng Việt **`Patrick Hand`** (`.font-handwriting`) và giấy vở kẻ dòng có lề đỏ (`.notebook-paper-left`, `.notebook-paper-right`), bìa sổ màu kem ấm cùng **gáy lò xo ở giữa 2 trang**.
  - Hiển thị phần **`1. Sai chỗ nào?`** và **`3. Ghi chú cá nhân`** bằng **nét chữ viết tay mực xanh (`#1E3A8A`) trên giấy kẻ dòng** (`.notebook-lined-note`), bổ sung nút **`Báo lỗi`** ngay trên thanh công cụ trang sổ.
- **Popup Ôn Tập Lỗi Sai 2 Cột Rộng (`max-w-6xl`) & Tối Ưu Tải Lịch Ôn ([`MistakeNotebookSM2View.jsx`](./src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Mở rộng popup ôn tập sang bố cục 2 cột (cột trái làm bài + ngữ liệu `ExamRichContent` + lời giải; cột phải thống kê tiến độ phiên, bảng chuyển câu `1..N`, hồ sơ SM-2 `0/3 → 3/3` và thẻ ghi chú chữ viết tay).
  - Truyền đúng `reviewQuestionId`, thêm nút **`Thu gọn`** cạnh `Xem thêm`, cache `DAILY_REVIEW_CACHE` và spinner `Đang tải...`.
- **Thiết Kế Lại Giao Diện Báo Lỗi Câu Hỏi ([`FlagQuestionModal.jsx`](./src/components/common/FlagQuestionModal.jsx))**:
  - Chuyển sang layout editorial sắc gọn (`rounded-xl`, `max-w-xl`), thẻ lý do 2 cột dạng checkbox card, khung xem trước câu hỏi viền nhấn trái và ghi chú rõ ràng.
- **Kiểm Thử**: `npm run build` hoàn tất trong **2.61s** (`0` lỗi).
