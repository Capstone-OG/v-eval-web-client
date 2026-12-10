# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [10/12/2026] - Đồng Bộ Phần Trăm Hiển Thị Tab `Phân tích năng lực` Khớp Với Tab `Tổng quan`
- **Thay đổi giao diện thuần FE** (không sửa Backend `pL0`):
  - Bổ sung `resolveProfileSkillMetrics` và `resolveProfileGroupAveragePct` trong [diagnosticDisplay.js](./src/utils/diagnosticDisplay.js) để tính % từng kỹ năng đo từ đề theo `accuracyPercentage` (`correctCount / totalQuestions`, hiển thị `0%` / `100%` thay vì giá trị BKT bị kẹp `[5%, 98%]`) và tính trung bình nhóm kỹ năng theo tỷ lệ đúng tổng thể (`18/24 = 75%` thay vì trung bình cộng đều 21 kỹ năng `74%`).
  - Cập nhật [DiagnosticSkillProfile.jsx](./src/components/diagnostic/DiagnosticSkillProfile.jsx) (`SkillEstimateRow`, sắp xếp kỹ năng cần ôn, `avgMastery`, `focusCount`, thanh tiến độ `0%` không vẽ vạch tối thiểu 4%).
- **Kiểm thử & Build**:
  - Thêm regression test case kịch bản `18/24 = 75%` trong [diagnosticDisplay.test.js](./tests/diagnosticDisplay.test.js).
  - `node --test`: **241/241 pass** (`0` fail, `0` skipped); `npx oxlint --quiet` trên 3 file chỉnh sửa: **0 errors**; `npm run build` (`vite build`): **thành công trong 3.12s**.
