# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [06/12/2026] - Chuẩn Hóa Cảnh Báo Sớm, Xem Đề Nhóm Vi Mô, Lịch Sử Phiếu & Luyện Tập Knapsack

- Submission history layout: moved radar/AI/domain accuracy and detailed skill assessment above weak skills and the subject map. Production build and section-order checks passed; deployment/browser confirmation pending.

- Detailed skill assessment: initially show six measured skills; add accessible show-more/show-less control for longer lists. Production build passed; browser interaction pending.

- Student profile: removed the official exam score/progress panel from AccountSettingsPage. Production build passed; no backend or data changes. Browser verification pending.

- Student worksheets: added a dedicated tab under the roadmap menu and removed the group worksheet listing from the timetable. Reused real worksheet API/modal with loading/empty/error/retry/refresh states. Production build and 186/186 tests passed; authenticated browser verification pending.

- History: renamed the practice category and related labels to worksheet history. Production build passed; no backend or data changes.

- Worksheet badge: changed completed wording to correct-answer wording while retaining correctCount/totalQuestions. Copy-only change verified.

- Worksheet modal: fixed responsive outer height, non-shrinking header/navigation/footer and internally scrolling question/review content. Reset scroll when changing questions. Production build passed; browser visual verification pending.

- Worksheet modal height refined to 80dvh, capped at 560px, to reduce empty space while keeping a stable scrollable frame.

- Worksheet modal: Escape now invokes the existing close action while open; listener cleans up on close. Production build passed; browser keyboard verification pending.

- Student schedule UI: refined the compact single-row summary strip (status icons, late/absent dots, right-aligned present count and slim progress bar), filter bar (width-capped selects with custom chevrons, active tint, reset button), and compact `LỊCH HỌC CỦA BẠN` header (current-week badge, session/hour icons, segmented week switcher). `oxlint` (0 errors), 11/11 schedule tests, and production build passed; browser visual verification pending.

- Web account settings: display actual linked parent names from parent-link-overview instead of only manual contact data. Build passed; authenticated browser check pending. No backend changes.

- Parent dashboard: separate add-child action and labeled child switcher above the linking form and selected child header. Production build passed; browser verification pending. No backend changes.

- Parent child switching: explicit named buttons, shared selection across history/results/warnings/tuition, child-specific remounts and cleared dashboard detail state. Build passed; two-child browser verification pending. No backend changes.

- Full web regression suite: 228/228 tests passed.

- [06/12/2026] Parent dashboard: always show named child selection buttons, including one-child families; selected child stays highlighted. Production build passed.
- **Cảnh Báo Sớm & Phân Quyền ([`EarlyWarningsMentorPanel.jsx`](./src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - Đổi nhãn badge thành `Tự học 7 ngày:` và `Điểm danh lớp:`; ẩn nút `Ghi Nhận Can Thiệp` ở Cấp 3 (`RED`) đối với Giảng viên để chỉ chuyển lên Quản lý cơ sở.
- **Tổng Quan Phụ Huynh & Học Sinh ([`ParentDashboardView.jsx`](./src/components/dashboard/ParentDashboardView.jsx), [`StudentWorksheetsSection.jsx`](./src/components/dashboard/StudentWorksheetsSection.jsx))**:
  - Xóa khối định hướng lộ trình của GV khỏi màn hình Phụ huynh; ẩn các phiếu bài tập đã hoàn thành trên trang Tổng quan học sinh.
- **Giáo Viên Xem Đề Đã Giao ([`AssignedWorksheetModal.jsx`](./src/components/modals/AssignedWorksheetModal.jsx), [`ClassMicroGroupsModal.jsx`](./src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Bổ sung chế độ `readOnly` cho `AssignedWorksheetModal` và nút **`Xem đề`** cạnh `Đổi đề` trong `ClassMicroGroupsModal`.
- **Lịch Sử Phiếu Bài Tập & Knapsack ([`PrescriptionPracticeModal.jsx`](./src/components/modals/PrescriptionPracticeModal.jsx), [`StudentHistoryPage.jsx`](./src/components/diagnostic/StudentHistoryPage.jsx), [`MockExamHistoryTab.jsx`](./src/components/diagnostic/MockExamHistoryTab.jsx))**:
  - Sửa lỗi tính thời gian câu cuối trước khi reset timer; lưu kết quả `KNAPSACK_PRACTICE` kèm đáp án đúng và lời giải chi tiết vào tab `Phiếu bài tập` (tự động nạp cho bài cũ qua `contentService.getQuestionById`); thiết kế lại header `Kết quả phiếu bài tập` với nút **`Quay lại danh sách`** nổi bật; lọc bỏ bản ghi `localStorage` đã bị xóa khỏi DB ở tab `Thi thử`.
- **Kiểm Thử**: `npm run build` (`vite build`) thành công (`3.65s`).

- Merge develop a216548 into TNhan/branch: kept both branches documentation and parent selection fixes. Production build and 228/228 tests passed. No push.


- Linked parent details are read-only: real name, phone and email with named parent selection; no edit/save actions or unsupported parent contact API calls. Build and 230/230 tests passed. No backend changes.
