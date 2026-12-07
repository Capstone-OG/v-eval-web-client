# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [07/12/2026] - Khắc Phục `LOG-02` & `LOG-03` Cho Luồng Gia Sư AI Socratic

- **Chặn Báo Cáo `interactionId` Giả (`LOG-02` — [`AISocraticTutorModal.jsx`](./src/components/modals/AISocraticTutorModal.jsx), [`aiSessionManager.js`](./src/utils/aiSessionManager.js), [`practiceService.js`](./src/services/practiceService.js))**:
  - Giữ `aiMsgPlaceholder.interactionId = null` (tách UUID tạm thành `fallbackQuestionId`), chỉ gắn `interactionId` khi nhận UUID hợp lệ qua SSE (`ensureGuid` + `onInteractionId`), và disable nút **Góp ý** qua `isReportableAiMessage(message)` cho tin nhắn mở đầu/đang stream/fallback.
- **Route `overrideTutorExemplar` & `addTutorNovelTrap` Qua RBAC Practice Service (`LOG-03` — [`practiceService.js`](./src/services/practiceService.js), [`AiTutorModerationView.jsx`](./src/components/dashboard/AiTutorModerationView.jsx))**:
  - Chuyển 2 hàm thao tác trực tiếp Knowledge Graph sang `/api/practice/ai-tutor/interactions/.../override-exemplar` và `/add-trap` (có kiểm tra `HasElevatedRole` ở BE), đồng thời sửa `AiTutorModerationView` truyền đúng `archetype_pattern_id` thay vì log/trap ID.
- **Kiểm Thử ([`aiSessionManager.test.js`](./tests/aiSessionManager.test.js), [`assignedWorksheet.test.js`](./tests/assignedWorksheet.test.js))**:
  - `node --test tests/*.test.js` đạt **189/189 pass** (`0` fail, `0` skipped); `npx oxlint` **0 errors** (12 cảnh báo có sẵn); `npx vite build` hoàn tất trong **1.86s**.
