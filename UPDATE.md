# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [09/12/2026] - Giao Diện Giám Đốc & Kiểm Duyệt Gán Hệ Số Phân Biệt IRT (`0.65 / 1.20 / 1.55 / 1.85`, Chỉnh Tay `[0.35, 2.50]`)

- **Chuẩn Hóa Utils & Component Dùng Chung ([`examParserUtils.js`](./src/utils/examParserUtils.js), [`examOrganizerUtils.js`](./src/utils/examOrganizerUtils.js), [`contentService.js`](./src/services/contentService.js), [`DiscriminationControl.jsx`](./src/components/curriculum/DiscriminationControl.jsx))**:
  - Bổ sung `DISCRIMINATION_TIERS` (`0.65 / 1.20 / 1.55 / 1.85`), `normalizeDiscriminationA`, `resolveDiscriminationTier` và `getDiscriminationTierMeta`, đồng bộ truyền `itemDiscriminationA`, `discriminationTier`, `discriminationReason` qua `normalizeQuestionItem`, `convertDraftToExamQuestion`, `buildImportExamPayload` và `contentService.importExam`.
  - Tạo component `DiscriminationControl` dùng chung cho phép chọn nhanh 4 mốc Baker, nhập tay số tự do trong `[0.35, 2.50]` và sửa lý do phân hóa.
- **Tích Hợp Toàn Bộ Màn Hình Soạn Đề & Duyệt Câu Hỏi ([`ExamItemCards.jsx`](./src/components/curriculum/ExamItemCards.jsx), [`ExamQuestionStudioTab.jsx`](./src/components/curriculum/ExamQuestionStudioTab.jsx), [`ExamBloomAiGeneratorTab.jsx`](./src/components/curriculum/ExamBloomAiGeneratorTab.jsx), [`CurriculumStudioEditor.jsx`](./src/components/curriculum/CurriculumStudioEditor.jsx), [`FlaggedQuestionsReviewPanel.jsx`](./src/components/dashboard/FlaggedQuestionsReviewPanel.jsx))**:
  - Hiển thị huy hiệu `a = X.XX` (kèm tooltip `discriminationReason`) và nhúng `<DiscriminationControl />` vào chế độ chỉnh sửa của cả 5 màn hình.
- **Kiểm Thử ([`examParserUtils.test.js`](./src/utils/examParserUtils.test.js))**:
  - `node --test` (`src` & `tests`) đạt **235/235 pass** (`0` fail, `0` skipped); targeted `npx oxlint --quiet` **0 errors**; `npm run build` hoàn tất trong **1.63s**.
