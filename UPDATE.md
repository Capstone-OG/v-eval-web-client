# UPDATE LOG - V-EVAL WEB CLIENT

## [05/12/2026] Hiển Thị Chính Xác Dữ Liệu Thật Kết Quả Chẩn Đoán (Không Hardcode `5%/98%`, `5 Lĩnh Vực`, `900+`, `**FOUNDATION**`)

- **Đồng Bộ Số Liệu Thật Trên Thẻ Kỹ Năng ([diagnosticDisplay.js](./src/utils/diagnosticDisplay.js), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx), [DiagnosticSkillOverviewCard.jsx](./src/components/diagnostic/DiagnosticSkillOverviewCard.jsx))**:
  - `normalizeSkillPriors` ánh xạ đầy đủ `accuracyPercentage`, `correctCount`, `totalQuestions`, `subjectName` từ `skillBreakdowns` & `questions` thật của bài thi; `SkillCard` hiển thị đúng tỷ lệ làm bài thực tế (`0%` khi sai/bỏ qua, `100%` khi đúng, kèm `correctCount/totalQuestions câu đúng` và thanh tiến độ sát `0%`), chỉ dùng `p_l0` cho các kỹ năng suy luận không có câu hỏi trực tiếp.
- **Gỡ Nhãn Cứng Radar & Chuẩn Markdown/Tiếng Việt Cho Cố Vấn AI ([diagnosticDisplay.js](./src/utils/diagnosticDisplay.js), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Đổi tiêu đề Radar thành động theo số lượng miền thực tế (`Biểu Đồ Radar Năng Lực (N Miền)` từ `radar_chart.length`), đổi chú giải mục tiêu sang lấy `benchmark_pct` thật (`Mục tiêu chuẩn (X%)`) thay cho nhãn cứng `Chuẩn đầu vào 900+`.
  - Bổ sung `formatAiCommentarySegments`: parse dấu `**bold**` thành thẻ `<strong>` sạch sẽ và Việt hóa mã `FOUNDATION`/`ACCELERATION`/`BREAKTHROUGH` ngay trên giao diện (tương thích cả lịch sử cũ đã lưu DB).
- **Kiểm Thử**: Thêm [diagnosticDisplay.test.js](./tests/diagnosticDisplay.test.js); `node --test tests/*.test.js` đạt **167/167 pass** (`0` fail); `npx oxlint` đạt **0 errors**; `npm run build` hoàn tất trong **7.42s**.
