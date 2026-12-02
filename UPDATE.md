# [02/12/2026]

## [02/12/2026] - Gỡ Mục "Gia Sư AI" Trùng Ở Sidebar Trái, Sửa Tràn & Tinh Gọn Sổ Tay Lỗi Sai & Làm Rõ Viền Thời Khóa Biểu

- **Gỡ mục trùng trong điều hướng ([Sidebar.jsx](./src/components/layout/Sidebar.jsx))**:
  - Xóa mục `"Gia sư AI"` khỏi thanh Sidebar trái của học viên (desktop & `MobileSidebar`) vì Gia sư AI đã được đặt gọn ở tab bookmark mép phải trong [StudentBookmarkDrawer.jsx](./src/components/common/StudentBookmarkDrawer.jsx).
- **Tinh gọn đầu trang & Chống tràn Sổ Tay Lỗi Sai (SM-2) ([MistakeNotebookSM2View.jsx](./src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Bỏ khối icon `NotebookPen`, tiêu đề `"Sổ Tay Lỗi Sai (SM-2)"` và câu mô tả trùng lặp với Navbar; giữ thanh hành động cân đối với chip `Cần ôn` / `Đã thuộc` bên trái và nút `Ôn tập tất cả đến hạn` + `Làm mới` bên phải.
  - Sửa tràn ngang cột 2 ở lưới `"Ôn tập riêng theo từng dạng bài"` & danh sách câu sai bằng `minmax(0, 1fr)` + `minWidth: 0` + `overflow: hidden`, thu gọn mặc định 6 dạng kèm nút `Xem tất cả (N)` / `Thu gọn`, và bọc tên dạng bài qua `<MathText />` để render đúng công thức KaTeX.
- **Tinh gọn đầu trang & Tăng tương phản viền trang Thời khóa biểu ([WeeklyScheduleCalendar.jsx](./src/components/dashboard/WeeklyScheduleCalendar.jsx), [weeklySchedule.js](./src/utils/weeklySchedule.js), [App.jsx](./src/App.jsx))**:
  - Bỏ cụm tiêu đề `"Thời khóa biểu & Lớp học Offline — Theo dõi lịch chữa đề..."` và `pageSubtitle` trên Navbar; đóng khung từng chip chỉ số chuyên cần, đổi viền lưới bảng từ `border-slate-100` sang `border-slate-200`, tách nền header thứ & cột `Ca`, làm nổi cột hôm nay, và bổ sung viền 4 cạnh theo trạng thái + `border-l-4` + `shadow-xs` cho mỗi thẻ buổi học `SessionTile`.
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.53s** (`0` lỗi).
