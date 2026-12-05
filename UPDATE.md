# [06/12/2026]

- **Bo tròn dropdown & hoàn thiện giao diện modal Cấp Tài Khoản Mới ([AccountProvisioningView.jsx](./src/components/admin/AccountProvisioningView.jsx))**:
  - Thay thế hai dropdown `<select>` gốc (**Cơ sở công tác / phụ trách** và **Bộ môn / Chuyên môn**) bằng component `ModalRoundedSelect`: nút kích hoạt và menu nổi bo tròn `rounded-2xl`, từng mục bo `rounded-xl` có dấu tick `Check`, menu chuyên môn mở hướng lên trên tránh cắt mép footer, hỗ trợ đóng bằng click ngoài và `Escape` theo tầng, giữ trọn vẹn `validateProvisioningFields` / `fieldErrors` / `focusFieldError`.
  - Đồng bộ toàn bộ input và nút form sang `rounded-2xl` với focus ring dịu mắt; làm mới header modal với nền gradient nhẹ và icon halo `ring-4`; bỏ viền focus đen thô trên thẻ chọn vai trò và thay bằng chip icon + trạng thái active gradient xanh dương; tinh chỉnh nút `Sinh mật khẩu mạnh` dạng pill và khung thông báo `Kích hoạt trực tiếp`.
- **Kiểm thử**: `npx oxlint src/components/admin/AccountProvisioningView.jsx` **0 errors** (3 cảnh báo sẵn có); `node --test tests/*.test.js` **166/166 pass**; `npm run build` thành công (**2.44s**, 0 lỗi).

- Bỏ maxLength 12 ở ô mã liên kết phụ huynh, sửa hướng dẫn nhập đầy đủ; production build đạt. Git: dòng giới hạn được thêm bởi NguyenDuyKhoii trong cb6fe12a (19/11/2026). Chưa kiểm tra liên kết runtime.

- Đổi ví dụ mã liên kết thành VEVAL-STU-XXXXX; kiểm tra nội dung đạt.

- AccountSettingsPage dùng PIN từ API parent-link-overview và regeneratePin=true; xóa tự sinh mã và lưu localStorage. Production build đạt; chưa kiểm thử runtime/deploy.

- Sửa ReferenceError assignedTeacherDisplay khi dashboard có con đã liên kết; dùng teacherName. Build và browser no-undef đạt; chưa kiểm thử đăng nhập thực tế.

- Admin: Improve account provisioning modal, role information, rounded selectors and inline/API field validation.

- Parent: Accept full child linking codes and fix linked-child dashboard teacher name reference.

- Student: Retrieve and regenerate parent linking PIN through Identity API; remove local code generation and correct Vietnamese feedback.
