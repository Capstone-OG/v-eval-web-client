# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [07/12/2026] - Sửa Lỗi Reload Sau Khi Chuyển Cấp Cảnh Báo Lên Quản Lý Cơ Sở

- **Sửa Callback Reload Cảnh Báo Sớm ([`EarlyWarningsMentorPanel.jsx`](./src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - Sửa lời gọi `await loadDashboard();` (không tồn tại, gây `ReferenceError: loadDashboard is not defined` sau khi API chuyển cấp đã lưu thành công) thành `await loadAlertsDashboard(true);` trong `handleConfirmEscalate`.
- **Kiểm Thử**: `npm run build` (`vite build`) thành công trong **4.76s** (`0` lỗi).
