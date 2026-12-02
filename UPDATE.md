# [02/12/2026]

## [02/12/2026] - Gỡ Mục "Gia Sư AI" Thừa Ở Sidebar Bên Trái Học Viên

- **Gỡ mục trùng trong điều hướng ([Sidebar.jsx](./src/components/layout/Sidebar.jsx))**:
  - Xóa mục `"Gia sư AI"` khỏi thanh Sidebar trái của học viên (desktop & `MobileSidebar`) vì Gia sư AI đã được đặt gọn ở tab bookmark mép phải trong [StudentBookmarkDrawer.jsx](./src/components/common/StudentBookmarkDrawer.jsx).
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **2.40s** (`0` lỗi).
