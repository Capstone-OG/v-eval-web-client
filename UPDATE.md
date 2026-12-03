# [03/12/2026]

- Đồng bộ cỡ chữ các mục nhóm trên **Sidebar** (`src/components/layout/Sidebar.jsx`):
  - Nâng nhãn các mục có menu con (`Kiểm tra & Thi thử`, `Lộ trình của tôi`, `Sách giáo khoa (SGK)`, `Kho Đề Thi`) từ `text-xs` lên **`text-xs sm:text-sm`** khớp 100% với các mục điều hướng cùng cấp, đồng thời thêm phụ đề `Đầu vào, Thi thử & Quiz` cho `Kiểm tra & Thi thử`.
- Kiểm thử: `oxlint src/components/layout/Sidebar.jsx` 0 lỗi (8 cảnh báo sẵn có), `npm run build` thành công (`2.33s`). Không sửa Backend.
