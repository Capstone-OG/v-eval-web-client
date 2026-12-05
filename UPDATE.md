# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [05/12/2026] - Hiển Thị Phương Án Đã Chọn / Bỏ Trống & Fallback Lời Giải Trong Sổ Tay Lỗi Sai (SM-2)

- **Sổ Tay Lỗi Sai SM-2 ([`MistakeNotebookSM2View.jsx`](./src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Hiển thị rõ trạng thái chọn đáp án ngay tiêu đề khối `Các phương án trả lời`: nhãn đỏ `Bạn đã chọn: X` (kèm highlight phương án sai) hoặc nhãn vàng `Bạn chưa chọn đáp án (bỏ trống)` khi học sinh bỏ qua câu đó.
  - Bổ sung khối fallback khi câu hỏi chưa có lời giải chi tiết kèm nút 1-chạm `Hỏi Gia sư AI giải thích →` nối thẳng `onOpenAiTutorWithContext`.
- **Kiểm Thử**: `npm run build` hoàn tất trong **3.19s** (`0` lỗi).
