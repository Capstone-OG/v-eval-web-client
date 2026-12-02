# [02/12/2026]

## [02/12/2026] - Đồng Bộ UI Chấm Đáp Án Trực Tiếp P-L-A-R, Chống Tràn Sổ Tay Lỗi Sai, Gỡ Sidebar AI, Viền Thời Khóa Biểu & Đồng Bộ Landing Page

- **Hiển thị đáp án trên câu hỏi & Tinh gọn nhãn ở P-L-A-R ([PlarNodeStudioPanel.jsx](./src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Áp dụng đồng bộ hiển thị đúng/sai trực tiếp trên chính các lựa chọn của câu hỏi ở cả pha **Preview**, **Remedial** và **Apply** (`(Đáp án đúng)` màu xanh lá, `(Bạn đã chọn)` màu đỏ, kèm badge `Trả lời đúng`/`Trả lời sai` và hộp `Lời giải chi tiết` ngay dưới 4 lựa chọn); bỏ hẳn các khối liệt kê tách rời `"Bạn chọn: ... • Đáp án đúng: ..."`.
  - Xóa pill `"Đã học: ... • Tiến độ: ..."` và câu hướng dẫn dư khi chưa có video ở banner pha **Learn**; rút gọn nút `"Báo lỗi & Đổi câu"` thành `"Báo lỗi"`, bỏ badge `Câu #...` ở pha **Apply**, bỏ ký hiệu Bloom `L1 •`..`L6 •` chỉ giữ nhãn tiếng Việt thuần (`Nhận biết`, `Thông hiểu`, `Vận dụng`, `Vận dụng cao`...), và rút gọn hướng dẫn đầu pha **Apply** còn điều kiện đạt `85%`.
- **Gỡ mục trùng trong điều hướng ([Sidebar.jsx](./src/components/layout/Sidebar.jsx))**:
  - Xóa mục `"Gia sư AI"` khỏi thanh Sidebar trái của học viên (desktop & `MobileSidebar`) vì Gia sư AI đã được đặt gọn ở tab bookmark mép phải trong [StudentBookmarkDrawer.jsx](./src/components/common/StudentBookmarkDrawer.jsx).
- **Tinh gọn đầu trang & Chống tràn Sổ Tay Lỗi Sai (SM-2) ([MistakeNotebookSM2View.jsx](./src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Bỏ khối icon `NotebookPen`, tiêu đề `"Sổ Tay Lỗi Sai (SM-2)"` và câu mô tả trùng lặp với Navbar; giữ thanh hành động cân đối với chip `Cần ôn` / `Đã thuộc` bên trái và nút `Ôn tập tất cả đến hạn` + `Làm mới` bên phải.
  - Sửa tràn ngang cột 2 ở lưới `"Ôn tập riêng theo từng dạng bài"` & danh sách câu sai bằng `minmax(0, 1fr)` + `minWidth: 0` + `overflow: hidden`, thu gọn mặc định 6 dạng kèm nút `Xem tất cả (N)` / `Thu gọn`, và bọc tên dạng bài qua `<MathText />` để render đúng công thức KaTeX.
- **Tinh gọn đầu trang & Tăng tương phản viền trang Thời khóa biểu ([WeeklyScheduleCalendar.jsx](./src/components/dashboard/WeeklyScheduleCalendar.jsx), [weeklySchedule.js](./src/utils/weeklySchedule.js), [App.jsx](./src/App.jsx))**:
  - Bỏ cụm tiêu đề `"Thời khóa biểu & Lớp học Offline — Theo dõi lịch chữa đề..."` và `pageSubtitle` trên Navbar; đóng khung từng chip chỉ số chuyên cần, đổi viền lưới bảng từ `border-slate-100` sang `border-slate-200`, tách nền header thứ & cột `Ca`, làm nổi cột hôm nay, và bổ sung viền 4 cạnh theo trạng thái + `border-l-4` + `shadow-xs` cho mỗi thẻ buổi học `SessionTile`.
- **Đồng Bộ Giao Diện Landing Page Mới (`origin/develop`) ([PublicLandingPage.jsx](./src/components/landing/PublicLandingPage.jsx), [PublicHeader.jsx](./src/components/landing/PublicHeader.jsx), [PublicFooter.jsx](./src/components/landing/PublicFooter.jsx), [landingData.js](./src/components/landing/landingData.js), [WaveDivider.jsx](./src/components/landing/WaveDivider.jsx))**:
  - Tách `PublicLandingPage.jsx` thành 8 section chuyên biệt trong [sections/](./src/components/landing/sections) kèm 3 ảnh `.webp` mới trong [src/assets/](./src/assets).
- **Kiểm thử mới nhất**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.65s** (`0` lỗi).

- Completed the pending merge with develop b746248; preserved local and upstream documentation history and resolved all four documentation conflicts.
- Fixed AdaptiveQuizModal hook ordering when opening/closing the quiz. Production build and lint passed with existing warnings; 167 Node tests passed. Browser/live API verification remains pending.
