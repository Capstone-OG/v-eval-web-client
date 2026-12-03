# [03/12/2026]

- Gỡ bỏ hoàn toàn **thẻ chân trang Sidebar** (Role-Specific Footer Card, cả chế độ mở rộng lẫn thu gọn) trong `src/components/layout/Sidebar.jsx` trên tất cả các vai trò (`student`, `parent`, `teacher`, `manager`, `director`, `admin`) và dọn sạch biến tính toán thừa.
- Kiểm thử: `oxlint src/components/layout/Sidebar.jsx` 0 lỗi (8 cảnh báo sẵn có), `npm run build` thành công (`2.35s`). Không sửa Backend.

- PLAR: lock practice navigation and hide normal theory advancement during required rescue. Show resume only after server-confirmed 3/3; preserve result screen until explicit resume. Gate test and production build passed; lint has existing warnings. Browser/API acceptance pending.
