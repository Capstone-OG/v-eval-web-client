# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [28/11/2026] - Đồng Bộ Tự Động Xếp Nhóm Vi Mô & Ma Trận Lớp Đúng Môn Phụ Trách Của Giáo Viên

- **Dashboard Giảng Viên (`src/components/dashboard/TeacherDashboardView.jsx`)**: Tự động đồng bộ `domainFilter` theo `focusDomain` của lớp đang chọn; truyền `domainCode`, `focusDomain` và họ tên giảng viên thật sang modal xếp nhóm học tập.
- **Modal Chia Nhóm Vi Mô (`src/components/modals/ClassMicroGroupsModal.jsx`, `src/services/practiceService.js`)**: Truyền `domainCode` khi gọi `autoPartitionMicroGroups` và `getClassHeatmap`; bổ sung `skillDomainMap` lọc danh sách chuyên đề yếu đúng môn/miền phụ trách của lớp.
- **Kiểm thử**: `node --test tests/*.test.js` pass **115/115**; `npm run build` đạt 0 lỗi (`3.67s`).
