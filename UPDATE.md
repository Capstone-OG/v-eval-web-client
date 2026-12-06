# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [06/12/2026] - Tái Thiết Kế Học Phí Thanh Toán, Render Công Thức & Hiển Thị Ngưỡng Đỏ Nhóm Vi Mô & Đồng Bộ Admin / Parent-Student

- **Render Công Thức KaTeX, Ngưỡng Màu Nhóm Vi Mô & KPI Heatmap ([`ClassMicroGroupsModal.jsx`](./src/components/modals/ClassMicroGroupsModal.jsx), [`TeacherDashboardView.jsx`](./src/components/dashboard/TeacherDashboardView.jsx))**:
  - Tích hợp `<MathText />` cho tên nhóm (`groupName`), chuyên đề trọng tâm (`focusArea`), danh sách thẻ chuyên đề yếu, tiêu đề trong modal lên lịch phụ đạo, `recommendedWorksheetTitle`, tiêu đề cột bảng Heatmap và tiêu đề cảnh báo chuyên đề (chấm dứt hiển thị thô `` `$\Delta U = A + Q$` ``).
  - Hiển thị `%` theo đúng chuyên đề trọng tâm của bàn học qua `getDisplayMastery(member, group)` (`FocusMastery` / cell Heatmap theo `CommonWeakSkillIds`, giữ `Mastery` chung trong tooltip và cho bàn nâng cao), sắp xếp thành viên từng bàn yếu -> khá, và đồng bộ KPI `Cần hỗ trợ` / `Cần củng cố` với banner cảnh báo `< 50%`.
- **Tái Thiết Kế Giao Diện & Công Thức Học Phí ([`tuitionFlow2.js`](./src/utils/tuitionFlow2.js), [`TuitionPaymentView.jsx`](./src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](./src/components/modals/PayOsCheckoutModal.jsx))**:
  - Bỏ hoàn toàn miễn giảm `>= 85%`, nút xem kỹ năng miễn và phí `video record` `20%`; hiển thị rõ `Đơn giá buổi học`, `Học phí gốc`, `Buổi đã qua`, `Số buổi cần đóng`/`Số buổi còn lại` trên cả 3 card (giữ khóa nút đăng ký trên thẻ `> 30%`), căn đều chiều cao 3 card, tiêu đề 1 dòng, giá căn giữa, làm nổi bật `Thời gian: ...` kèm icon lịch và bỏ nút `Chuyển sang ...`.
- **Admin, Parent & Student (Đồng bộ `origin/develop` `259ba32`)**:
  - Giữ các cập nhật `SettingsConsole`, `AdminDashboard`, `AccountSettingsPage` từ `PR #83`.
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **185/185 pass** (`0` fail, `0` skipped); `npx oxlint src/components/dashboard/TeacherDashboardView.jsx src/components/modals/ClassMicroGroupsModal.jsx` **0 errors**; `npx vite build` hoàn tất trong **2.15s**.
