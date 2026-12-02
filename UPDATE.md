# [02/12/2026]

## [02/12/2026] - Gỡ Mục "Gia Sư AI" Thừa Ở Sidebar Trái & Tách Khối / Làm Rõ Viền Trang Thời Khóa Biểu

- **Gỡ mục trùng trong điều hướng ([Sidebar.jsx](./src/components/layout/Sidebar.jsx))**:
  - Xóa mục `"Gia sư AI"` khỏi thanh Sidebar trái của học viên (desktop & `MobileSidebar`) vì Gia sư AI đã được đặt gọn ở tab bookmark mép phải trong [StudentBookmarkDrawer.jsx](./src/components/common/StudentBookmarkDrawer.jsx).
- **Tinh gọn đầu trang & Tăng tương phản viền trang Thời khóa biểu ([WeeklyScheduleCalendar.jsx](./src/components/dashboard/WeeklyScheduleCalendar.jsx), [weeklySchedule.js](./src/utils/weeklySchedule.js), [App.jsx](./src/App.jsx))**:
  - Bỏ cụm tiêu đề `"Thời khóa biểu & Lớp học Offline — Theo dõi lịch chữa đề..."` và `pageSubtitle` trên Navbar; đóng khung từng chip chỉ số chuyên cần, đổi viền lưới bảng từ `border-slate-100` sang `border-slate-200`, tách nền header thứ & cột `Ca`, làm nổi cột hôm nay, và bổ sung viền 4 cạnh theo trạng thái + `border-l-4` + `shadow-xs` cho mỗi thẻ buổi học `SessionTile`.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **3.31s** (`0` lỗi).
