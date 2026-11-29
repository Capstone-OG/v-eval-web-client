# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [29/11/2026] - Tinh Gọn Giao Diện Trang Học Phí & Thiết Kế Lại Biên Lai Điện Tử

- **Trang Học Phí Theo Đợt (`src/components/payment/TuitionPaymentView.jsx`)**:
  - Loại bỏ tên cổng `PayOS`, mã nội bộ (`DGNL-DOT1-TD`) và các thuật ngữ kỹ thuật (*P-L-A-R, Socratic, SM-2, K-Means, Standard Adaptive*) khỏi giao diện người dùng, thay bằng ngôn ngữ thân thiện cho học sinh & phụ huynh.
  - Cân đối lại thẻ đợt học đang kích hoạt (tiêu đề + nút `Vào lộ trình học` hàng trên, 2 ô thông tin chia đều 50/50 hàng dưới, viền nhấn xanh nhẹ bên trái), tinh gọn khối 6 quyền lợi, chuyển thanh lịch đợt học sang dạng lưới 2 cột bung đầy chiều ngang thẳng hàng với 2 thẻ học phí.
  - Thiết kế lại modal biên lai dạng tờ giấy biên lai điện tử (`#FFFDF9`) có đường cắt nét đứt khoét nửa vòng cung trong suốt thật hai bên, phần đầu hiển thị tên khóa học & trạng thái, khung chi tiết bên trong đặt dòng số tiền màu hồng nổi bật ở cuối.
- **Kiểm thử**: `node --test tests/*.test.js` pass **121/121**; `npm run build` đạt 0 lỗi (`1.79s`).
