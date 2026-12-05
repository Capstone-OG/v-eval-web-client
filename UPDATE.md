# [05/12/2026]

- **Đồng bộ & hoàn thiện giao diện Tổng quan Admin & Quản lý tài khoản ([AdminDashboard.jsx](./src/components/admin/AdminDashboard.jsx), [AccountProvisioningView.jsx](./src/components/admin/AccountProvisioningView.jsx))**:
  - Đồng bộ 4 thẻ thống kê/KPI ở cả hai trang (`rounded-3xl p-4 sm:p-5`, thanh màu `h-1`, quầng sáng mờ, watermark `72px`, hộp icon gradient `w-11 h-11 rounded-2xl` có halo `ring-4`, thanh tỷ lệ phát sáng `h-1.5` và chân thẻ dạng pill), đồng thời bỏ các nhãn chữ nhỏ cạnh số liệu tại `AdminDashboard.jsx` mà vẫn giữ nguyên nội dung và điều hướng click.
  - Hoàn thiện banner `Tổng quan hệ thống` với họa tiết dot-grid, biểu tượng kính mờ, thanh thao tác kính mờ (`Quản lý tài khoản`, `Xem cơ sở đào tạo`) và thay `Cập nhật lúc` bằng đồng hồ thời gian thực tích hợp nút Refresh ngay trong pill; bổ sung quầng sáng nền đồng bộ cho banner `AccountProvisioningView.jsx`.
- **Phạm vi cấp tài khoản & tra cứu vai trò (`App.jsx`, `Sidebar.jsx`, `AdminWorkspace.jsx`, `RoleInformationModal.jsx`, `roles.js`)**:
  - Form cấp tài khoản giữ 3 vai trò `TEACHER`, `ACADEMIC_MANAGER`, `ACADEMIC_DIRECTOR` cùng danh mục 10 chuyên môn từ API; chuyển mô tả 6 vai trò sang popup `RoleInformationModal` và bỏ trang `user_roles` độc lập; điều hướng từ các thẻ và biểu đồ Tổng quan mở đúng bộ lọc tương ứng tại Quản lý tài khoản.
- **Kiểm thử**: `npx oxlint` trên `AdminDashboard.jsx` và `AccountProvisioningView.jsx` **0 errors**; `node --test tests/*.test.js` **163/163 pass**; `npm run build` thành công (**2.53s**, 0 lỗi).
