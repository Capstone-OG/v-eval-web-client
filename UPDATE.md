# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [06/12/2026] - Tái Thiết Kế Giao Diện & Công Thức Học Phí: Bỏ Đánh Giá 85% & Video Record, Trừ Thẳng Buổi Đã Qua

- **Helper & Hiển Thị Bảng Giá Khóa Học ([`tuitionFlow2.js`](./src/utils/tuitionFlow2.js), [`TuitionPaymentView.jsx`](./src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](./src/components/modals/PayOsCheckoutModal.jsx))**:
  - Đơn giản hóa `mergeCourseWithQuote` và `computeCoursePriceBreakdown`: bỏ hoàn toàn miễn giảm `>= 85%`, nút xem kỹ năng miễn và phí `video record` `20%`.
  - Hiển thị rõ 4 thông số trên cả 3 card (kể cả khóa đã đóng `> 30%`): `Đơn giá buổi học`, `Học phí gốc (N buổi)`, `Buổi đã qua` *(khi `PassedSessions > 0`)* và `Số buổi cần đóng` / `Số buổi còn lại`, kèm giá căn giữa (`items-center`) và badge `Trừ X buổi đã qua (−Y ₫)`; khóa mới (`0%`) hiển thị nguyên giá, thẻ đã đóng giữ nguyên khóa nút `Đã ngừng nhận đăng ký`.
  - Căn đều chiều cao & các mốc hàng ngang cho cả 3 card khóa học (bỏ `justify-between` gây lệch, giữ tiêu đề 1 dòng `whitespace-nowrap`, bỏ `• Tối đa X HS/lớp`, làm nổi bật `Thời gian: ...` kèm icon lịch), và bỏ hẳn nút `Chuyển sang ...` trên thẻ bị đóng.
  - Rút gọn `formatPayableSessionsSummary` cho `PayOsCheckoutModal.jsx` thành `X / N buổi (đã trừ Y buổi qua)` hoặc `N buổi`.
- **Kiểm Thử ([`tuitionFlow2.test.js`](./tests/tuitionFlow2.test.js))**:
  - `node --test tests/*.test.js` đạt **176/176 pass** (`0` fail, `0` skipped); `npx oxlint` trên 3 file chỉnh sửa đạt **0 errors**; `npx vite build` hoàn tất trong **1.64s** (`0` errors).
