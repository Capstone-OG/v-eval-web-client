# [01/12/2026]

## [01/12/2026] - Thiết Kế Lại Trang Đăng Nhập / Đăng Ký Tone Trắng – Xanh Tối Giản Theo `img/picture_login.png`

- **Minh Họa Từ `img/picture_login.png` & Bố Cục Không Cuộn Cho Cả Login / Register ([WebLoginPage.jsx](./src/components/auth/WebLoginPage.jsx), [LoginForm.jsx](./src/components/auth/LoginForm.jsx), [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx))**:
  - Xử lý [picture_login.png](../../img/picture_login.png) thành asset trong suốt [login_exam_illustration.png](./src/assets/login_exam_illustration.png) với sắc xanh dương `#2563EB` đồng bộ tone **Trắng – Xanh**, bỏ viền bìa/đinh tán/chữ tĩnh cũ và giữ nguyên màu da tự nhiên cùng nền trắng tờ đề `EXAM`.
  - Áp dụng bố cục Phương án 1 (`max-w-6xl`, khóa khung desktop `lg:h-dvh lg:overflow-hidden`): bên trái đặt tiêu đề *"TRUNG TÂM LUYỆN THI / ĐÁNH GIÁ NĂNG LỰC"* và vòng cọ sơn xanh SVG ôm hình minh họa (`max-w-[330px] xl:max-w-[390px]`); bên phải là thẻ Auth trắng nổi viền rõ, bóng sâu ánh xanh.
  - Tinh gọn [RegisterForm.jsx](./src/components/auth/RegisterForm.jsx): xếp ngang **Mục tiêu ĐGNL** + **Cơ sở Đào tạo** cùng 1 hàng 2 cột, bỏ `BrandLogo` lặp và dòng nhãn thừa trong card đăng ký, gom rule mật khẩu gọn 1 dòng và đồng bộ nút CTA xanh dương `#2563EB` để cả trang Đăng nhập lẫn Đăng ký hiển thị trọn vẹn trong 1 khung hình mà không cần cuộn.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **127/127 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.67s** (`0` lỗi).
