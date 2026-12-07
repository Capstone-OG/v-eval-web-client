# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [07/12/2026] - Chặn Báo Cáo `interactionId` Giả Trên Tin Nhắn Fallback Gia Sư AI (`LOG-02`)

- **Đồng Bộ `interaction_id` Thật & Ràng Buộc Nút Góp Ý ([`AISocraticTutorModal.jsx`](./src/components/modals/AISocraticTutorModal.jsx), [`aiSessionManager.js`](./src/utils/aiSessionManager.js), [`practiceService.js`](./src/services/practiceService.js))**:
  - Gỡ bỏ `newInteractionId` giả khỏi `aiMsgPlaceholder.interactionId` (giữ `null` mặc định, chỉ dùng UUID tạm làm `fallbackQuestionId` cho `questionId`); chỉ gắn `interactionId` khi `askAiTutorStream` nhận UUID hợp lệ từ server (`ensureGuid` + `onInteractionId`) và giữ `interactionId: null` khi stream gặp lỗi.
  - Bổ sung `isReportableAiMessage(message)` và disable nút **Góp ý** trên tin nhắn mở đầu, tin đang stream hoặc phản hồi dự phòng chưa có mã phiên trên DB, tránh lỗi `404` khi học sinh bấm báo cáo.
- **Kiểm Thử ([`aiSessionManager.test.js`](./tests/aiSessionManager.test.js))**:
  - `node --test tests/*.test.js` đạt **188/188 pass** (`0` fail, `0` skipped); `npx oxlint` **0 errors** (18 pre-existing warnings); `npx vite build` hoàn tất trong **3.45s**.
