# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [06/12/2026] - Tái Thiết Kế Học Phí, Render KaTeX / Mẫu 1 Nhóm Vi Mô, Persistence Đổi Bàn & Hợp Nhất Cảnh Báo / Knapsack / Phụ Huynh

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
- **Lưu Thật Đổi Bàn, Lịch Phụ Đạo & Đồng Bộ TKB (`ClassMicroGroupsModal.jsx`, `practiceService.js`, `TeacherScheduleView.jsx`, `StudentScheduleView.jsx`)**:
  - Kết nối `moveMicroGroupMember`, `scheduleMicroGroupRemedial`, `getTeacherRemedialSessions` & `getStudentRemedialSessions` (`practiceService.js`) vào modal chia nhóm và TKB Giáo viên/Học sinh để chuyển bàn & lịch phụ đạo được lưu xuống PostgreSQL.
  - Tự động lưu nhóm tạm (`GRP-...`) thành UUID thật trước khi giao phiếu/lên lịch (`ensurePersistedGroup`), bỏ GUID fallback giả `'22222222-...'` trong `assignGroupWorksheet`.
- **Render Công Thức KaTeX, Mẫu 1 Gọn Chiều Cao & KPI Heatmap ([`ClassMicroGroupsModal.jsx`](./src/components/modals/ClassMicroGroupsModal.jsx), [`TeacherDashboardView.jsx`](./src/components/dashboard/TeacherDashboardView.jsx))**:
  - Tích hợp `<MathText />` cho tiêu đề cột Heatmap, nhóm, `focusArea`, tag chuyên đề yếu, `recommendedWorksheetTitle` & alert modal; nâng cấp UI **Mẫu 1 gọn chiều cao** (`max-w-6xl`, bỏ lặp 3 lần tiêu đề dài, `md:grid-cols-2` cho lớp 2 bàn, đồng bộ toàn bộ chuyên đề con & `TB XX%` dưới tên HS theo trạng thái mở rộng `+N chuyên đề khác ▾`, nút **`TB XX% ▾`/`▲`** trên từng HS mặc định thu gọn 1 dòng và bấm để bung/đóng điểm thành phần, nút đổi bàn `w-11` & `leading-normal` cho KaTeX), badge `TB` nhóm trên thẻ `⚠️`, `hasInvalidGroupSize`, ưu tiên `CRITICAL_RED` trong `focusColumns` & đồng bộ KPI `Cần hỗ trợ` / `Cần củng cố`.
- **Tái Thiết Kế Giao Diện & Công Thức Học Phí ([`tuitionFlow2.js`](./src/utils/tuitionFlow2.js), [`TuitionPaymentView.jsx`](./src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](./src/components/modals/PayOsCheckoutModal.jsx))**:
  - Bỏ hoàn toàn miễn giảm `>= 85%` & phí `video record` `20%`, căn đều 3 card, hiển thị giá trừ thẳng trên cả khóa `> 30%` bị đóng nút.
- **Hợp Nhất Cảnh Báo Sớm, Xem Đề Nhóm Vi Mô, Lịch Sử Phiếu/Knapsack & Cổng Phụ Huynh/Học Sinh (`PR #86–#92`)**:
  - Giữ đầy đủ cập nhật từ `origin/develop` (`8e30513`): nút **`Xem đề`** (`readOnly` `AssignedWorksheetModal`) cạnh `Đổi đề`, cảnh báo sớm phân quyền Giảng viên/Quản lý (`EarlyWarningsMentorPanel.jsx`), lịch sử `KNAPSACK_PRACTICE` kèm đáp án & lời giải (`PrescriptionPracticeModal.jsx`, `StudentHistoryPage.jsx`), tab Phiếu bài tập (`StudentWorksheetsSection.jsx`), TKB gọn (`WeeklyScheduleCalendar.jsx`), đồng bộ chọn con & tên phụ huynh liên kết (`ParentDashboardView.jsx`, `AccountSettingsPage.jsx`).
- **Kiểm Thử**: Sau merge `origin/develop` (`8e30513`), `node --test tests/*.test.js` đạt **187/187 pass** (`0` fail, `0` skipped); `npx oxlint src/components/modals/ClassMicroGroupsModal.jsx` **0 errors** (7 pre-existing warnings); `npx vite build` hoàn tất trong **1.85s**.

- Merge develop 4fd39f8: resolved three documentation conflicts, preserving read-only linked parent details and child switching. Production build and 231/231 tests passed. No push.
- **Tách Riêng Tab Thi Đầu Vào & Thi Thử V-ACT Trên Giao Diện Giảng Viên ([`TeacherSubmissionHistoryView.jsx`](./src/components/dashboard/TeacherSubmissionHistoryView.jsx))**:
  - Lọc bỏ `examType === 'MOCK_EXAM'` khỏi `diagPromise` để Tab `1. Thi Đầu Vào (30 câu)` chỉ hiển thị bài `DIAGNOSTIC`, không đếm trùng sang Tab `3. Thi Thử V-ACT (120 câu)`.
- **Kiểm Thử**: `npm run build` (`vite build`) thành công trong **3.73s** (`0` lỗi).
