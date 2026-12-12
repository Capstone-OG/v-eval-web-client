## [12/12/2026]

- **Teacher Dashboard (`src/components/dashboard/TeacherDashboardView.jsx`) & Layout (`src/App.jsx`)**:
  - Tinh giản màn hình **Lớp học & Tiến độ**: thay KPI `Dữ liệu lúc` thành `Điểm TB lớp`, gộp chọn lớp vào tiêu đề (badge xanh dương), gom thanh lọc xuống 2 hàng với Segmented Control trung tính, chuẩn hóa tách tiền tố cột chuyên đề (`splitSkillColumnTitle`), bỏ khung xám ô trống `—`, chuyển sang click cả dòng mở chi tiết và đưa chú thích màu xuống chân bảng.
  - Bổ sung tìm kiếm, lọc và phân trang cho danh sách kiểm tra bất thường (`PROCTORING_PER_PAGE = 6`, `formatProctoringTimestamp`, silent refresh không nhấp nháy khung tải) và giữ vị trí cuộn khi chuyển tab/chế độ xem (`findScrollableParent`, `handleSwitchView`).
  - Thêm `[scrollbar-gutter:stable]` cho cột nội dung chính trong `src/App.jsx` để tránh giật ngang khi thay đổi chiều cao danh sách.
- **Early Warnings (`src/components/dashboard/EarlyWarningsMentorPanel.jsx`, `src/components/modals/EarlyWarningDetailModal.jsx`)**:
  - Nạp toàn bộ loại/trạng thái cảnh báo theo lớp và memo hóa từng tổ hợp bộ lọc cục bộ để đổi bộ lọc tức thì không gọi lại API; bổ sung hộp thoại `EarlyWarningDetailModal` ("Xem chi tiết") hiển thị đầy đủ lý do cảnh báo, chỉ số học tập, lịch tư vấn và biên bản xử lý từ dữ liệu đã nạp.
- **Kiểm thử**: `npx oxlint` trên 4 file thay đổi đạt `0` errors (`11` warnings có sẵn); `npm run build` (`vite build`) thành công trong `3.74s`.
