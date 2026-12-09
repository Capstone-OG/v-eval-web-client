# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [09/12/2026] - Sửa Lỗi Hiển Thị `NONE`, Mất Câu Hỏi Học Sinh (`query`) & Việt Hóa Lý Do Trên Kiểm Duyệt AI

- **Định Dạng Hội Thoại & Lý Do Báo Cáo Thống Nhất ([`aiSessionManager.js`](./src/utils/aiSessionManager.js), [`AiTutorModerationView.jsx`](./src/components/dashboard/AiTutorModerationView.jsx))**:
  - Thêm `normalizeTutorOptionLetter`, `formatAiTranscriptMessage` và `formatReportReason` dùng chung cho cả lịch sử chat học sinh và màn hình Kiểm duyệt Manager/Teacher: ẩn `'NONE'` khỏi transcript, hiển thị đúng `msg.query` khi học sinh chưa chọn đáp án A/B/C/D, Việt hóa các mã `confusing_guidance` / `revealed_direct_answer` / `hallucination` / `other` và bỏ dấu `:` thừa.
  - Bổ sung `archetype_pattern_id` cho item trong `AiTutorModerationView` và chặn gửi `'NONE'`/`'Chưa xác định'` sang API `override-exemplar` / `add-trap` / `teacher-handle`.
- **Kiểm Thử ([`aiSessionManager.test.js`](./src/utils/aiSessionManager.test.js))**:
  - `node --test` (`src` & `tests`) đạt **234/234 pass** (`0` fail, `0` skipped); targeted `npx oxlint --quiet` **0 errors**; `npm run build` hoàn tất trong **2.80s**.
