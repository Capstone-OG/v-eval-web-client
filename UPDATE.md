# [01/12/2026]

## [01/12/2026] - Thiết Kế Lại Trang Đăng Nhập Tone Trắng – Xanh Tối Giản Theo `img/picture_login.png`

- **Minh Họa Từ `img/picture_login.png` & Bố Cục Thẻ Nổi Không Cuộn ([WebLoginPage.jsx](./src/components/auth/WebLoginPage.jsx), [LoginForm.jsx](./src/components/auth/LoginForm.jsx))**:
  - Xử lý [picture_login.png](../../img/picture_login.png) thành asset trong suốt [login_exam_illustration.png](./src/assets/login_exam_illustration.png) với sắc xanh dương `#2563EB` đồng bộ tone **Trắng – Xanh**, bỏ viền bìa/đinh tán/chữ tĩnh cũ và giữ nguyên màu da tự nhiên cùng nền trắng tờ đề `EXAM`.
  - Áp dụng bố cục Phương án 1 (`max-w-6xl`, khóa khung desktop `lg:h-dvh lg:overflow-hidden` không còn thanh cuộn trang): bên trái đặt tiêu đề *"TRUNG TÂM LUYỆN THI / ĐÁNH GIÁ NĂNG LỰC"* và vòng cọ sơn xanh SVG ôm hình minh họa (`max-w-[330px] xl:max-w-[390px]`); bên phải đặt thẻ đăng nhập trắng nổi có viền rõ, đổ bóng sâu ánh xanh, ô nhập `rounded-2xl` và nút CTA gradient xanh.
  - Gỡ bỏ toàn bộ thành phần không liên quan đến đăng nhập (Hotline, banner lớp học, 3 thẻ KPI, dải lộ trình 3 bước, 4 thẻ tính năng, ticker hoạt động và footer 4 vai trò), giữ nguyên luồng Đăng nhập, Đăng ký và Quên mật khẩu.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **127/127 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.83s** (`0` lỗi).
