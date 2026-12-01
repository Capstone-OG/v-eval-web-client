# [01/12/2026]

## [01/12/2026] - Thiết Kế Lại Trang Đăng Nhập / Đăng Ký Tone Trắng – Xanh Tối Giản Theo `img/picture_login.png`

- **Minh Họa Từ `img/picture_login.png` & Bố Cục Cố Định Chân Card Khi Báo Lỗi ([WebLoginPage.jsx](./src/components/auth/WebLoginPage.jsx), [LoginForm.jsx](./src/components/auth/LoginForm.jsx), [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx))**:
  - Xử lý [picture_login.png](../../img/picture_login.png) thành asset trong suốt [login_exam_illustration.png](./src/assets/login_exam_illustration.png) với sắc xanh dương `#2563EB` đồng bộ tone **Trắng – Xanh**, bỏ viền bìa/đinh tán/chữ tĩnh cũ và giữ nguyên màu da tự nhiên cùng nền trắng tờ đề `EXAM`.
  - Áp dụng bố cục Phương án 1 (`max-w-6xl`, khóa khung desktop `lg:h-dvh lg:overflow-hidden`): bên trái đặt tiêu đề *"TRUNG TÂM LUYỆN THI / ĐÁNH GIÁ NĂNG LỰC"* và vòng cọ sơn xanh SVG ôm hình minh họa (`max-w-[330px] xl:max-w-[390px]`); bên phải là thẻ Auth trắng nổi (`lg:max-h-[calc(100dvh-8.5rem)]`) chia 3 tầng `shrink-0` đầu + `flex-1 min-h-0 overflow-y-auto` vùng form giữa + `shrink-0` chân card để *"Đã có tài khoản? Đăng nhập"* luôn hiển thị cố định không bị cắt khi nhiều lỗi trường xuất hiện đồng thời.
  - Tinh gọn [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx) (xếp ngang Mục tiêu ĐGNL + Cơ sở Đào tạo, bỏ banner lỗi trùng trên đỉnh khi validate client, đồng bộ nút CTA xanh dương `#2563EB`).
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **127/127 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.58s** (`0` lỗi).
