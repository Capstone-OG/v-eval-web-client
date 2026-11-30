# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [30/11/2026] - Gỡ Hardcode Fallback Lý Thuyết Pha Learn Trong `PlarNodeStudioPanel.jsx`

- **Gỡ bỏ hoàn toàn dữ liệu fallback hardcode ở 3 tab học tập (Pha Learn)**:
  - Cập nhật [PlarNodeStudioPanel.jsx](./src/components/roadmap/PlarNodeStudioPanel.jsx): loại bỏ `getDefaultLessonTheory`, `GDPT_PRESETS`, `getSavedTextbookData` và state `sgkTheoryContent`; 3 tab `1. Lý Thuyết & Công Thức`, `2. Ví Dụ Mẫu & Lời Giải`, `3. Bẫy Đề Thi V-ACT & Lưu Ý` hiện đọc **100% dữ liệu thật từ PostgreSQL (`v_eval_content."Materials"`)**.
- **Kiểm thử**:
  - `npm run build` hoàn tất sau 2.99s với `0` lỗi.
