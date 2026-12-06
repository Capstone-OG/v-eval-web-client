# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [06/12/2026] - Tái Thiết Kế Học Phí, Render KaTeX Heatmap & Persistence Đổi Bàn / Lịch Phụ Đạo Nhóm Vi Mô

- **Lưu Thật Đổi Bàn, Lịch Phụ Đạo & Đồng Bộ TKB (`ClassMicroGroupsModal.jsx`, `practiceService.js`, `TeacherScheduleView.jsx`, `StudentScheduleView.jsx`)**:
  - Kết nối `moveMicroGroupMember`, `scheduleMicroGroupRemedial`, `getTeacherRemedialSessions` & `getStudentRemedialSessions` (`practiceService.js`) vào modal chia nhóm và TKB Giáo viên/Học sinh để chuyển bàn & lịch phụ đạo được lưu xuống PostgreSQL.
  - Tự động lưu nhóm tạm (`GRP-...`) thành UUID thật trước khi giao phiếu/lên lịch (`ensurePersistedGroup`), bỏ GUID fallback giả `'22222222-...'` trong `assignGroupWorksheet`.
- **Render Công Thức KaTeX, Ngưỡng Màu & KPI Heatmap ([`ClassMicroGroupsModal.jsx`](./src/components/modals/ClassMicroGroupsModal.jsx), [`TeacherDashboardView.jsx`](./src/components/dashboard/TeacherDashboardView.jsx))**:
  - Tích hợp `<MathText />` cho tiêu đề cột Heatmap, nhóm, `focusArea`, tag chuyên đề yếu, `recommendedWorksheetTitle` & alert modal; nâng cấp UI **Mẫu 1 gọn chiều cao** (`max-w-6xl`, bỏ lặp 3 lần tiêu đề dài, `md:grid-cols-2` cho lớp 2 bàn, đồng bộ toàn bộ chuyên đề con & `TB XX%` dưới tên HS theo trạng thái mở rộng `+N chuyên đề khác ▾`, nút **`TB XX% ▾`/`▲`** trên từng HS mặc định thu gọn 1 dòng và bấm để bung/đóng điểm thành phần, nút đổi bàn `w-11` & `leading-normal` cho KaTeX), badge `TB` nhóm trên thẻ `⚠️`, `hasInvalidGroupSize`, ưu tiên `CRITICAL_RED` trong `focusColumns` & đồng bộ KPI `Cần hỗ trợ` / `Cần củng cố`.
- **Tái Thiết Kế Giao Diện & Công Thức Học Phí ([`tuitionFlow2.js`](./src/utils/tuitionFlow2.js), [`TuitionPaymentView.jsx`](./src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](./src/components/modals/PayOsCheckoutModal.jsx))**:
  - Bỏ hoàn toàn miễn giảm `>= 85%` & phí `video record` `20%`, căn đều 3 card, hiển thị giá trừ thẳng trên cả khóa `> 30%` bị đóng nút.
- **Admin, Parent & Student (Đồng bộ `origin/develop` `259ba32`)**: Giữ các cập nhật `SettingsConsole`, `AdminDashboard`, `AccountSettingsPage` từ `PR #83`.
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **186/186 pass** (`0` fail, `0` skipped); `npx oxlint src/components/modals/ClassMicroGroupsModal.jsx` **0 errors** (7 pre-existing warnings); `npx vite build` hoàn tất trong **1.73s**.
