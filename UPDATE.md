# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [06/12/2026] - Tái Thiết Kế Học Phí Thanh Toán (Bỏ 85% & Video Record) & Đồng Bộ Admin / Parent-Student

- **Tái Thiết Kế Giao Diện & Công Thức Học Phí ([`tuitionFlow2.js`](./src/utils/tuitionFlow2.js), [`TuitionPaymentView.jsx`](./src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](./src/components/modals/PayOsCheckoutModal.jsx))**:
  - Đơn giản hóa `mergeCourseWithQuote` và `computeCoursePriceBreakdown`: bỏ hoàn toàn miễn giảm `>= 85%`, nút xem kỹ năng miễn và phí `video record` `20%`.
  - Hiển thị rõ 4 thông số trên cả 3 card (kể cả khóa đã đóng `> 30%`): `Đơn giá buổi học`, `Học phí gốc (N buổi)`, `Buổi đã qua` *(khi `PassedSessions > 0`)* và `Số buổi cần đóng` / `Số buổi còn lại`, kèm giá căn giữa (`items-center`) và badge `Trừ X buổi đã qua (−Y ₫)`; khóa mới (`0%`) hiển thị nguyên giá, thẻ đã đóng giữ nguyên khóa nút `Đã ngừng nhận đăng ký`.
  - Căn đều chiều cao & các mốc hàng ngang cho cả 3 card khóa học (bỏ `justify-between` gây lệch, giữ tiêu đề 1 dòng `whitespace-nowrap`, bỏ `• Tối đa X HS/lớp`, làm nổi bật `Thời gian: ...` kèm icon lịch), và bỏ hẳn nút `Chuyển sang ...` trên thẻ bị đóng.
  - Rút gọn `formatPayableSessionsSummary` cho `PayOsCheckoutModal.jsx` thành `X / N buổi (đã trừ Y buổi qua)` hoặc `N buổi`.
- **Admin, Parent & Student (Đồng bộ `origin/develop` `259ba32`)**:
  - Admin: bỏ nút cấp tài khoản ở danh mục cơ sở, gỡ nhãn thời gian đồng bộ ở header, nối `aiService.pingVisionModels` vào Cấu hình hệ thống (`SettingsConsole`), chuyển nút làm mới giám sát sang icon.
  - Parent & Student: giữ mã liên kết gia đình từ server, sửa lỗi dashboard phụ huynh, hiển thị `Đang tải mã…` khi tải/tạo lại mã liên kết (`AccountSettingsPage`).
- **Kiểm Thử ([`tuitionFlow2.test.js`](./tests/tuitionFlow2.test.js))**:
  - `node --test tests/*.test.js` & `npx vite build` kiểm chứng toàn bộ sau hợp nhất `origin/develop` (`259ba32`).
