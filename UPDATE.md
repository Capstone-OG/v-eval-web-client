# UPDATE LOG - V-EVAL WEB CLIENT

## [04/12/2026] Bo tròn dropdown Cơ sở & hoàn thiện responsive (`AccountProvisioningView.jsx`)
- **Custom dropdown Cơ sở bo tròn ([AccountProvisioningView.jsx](./src/components/admin/AccountProvisioningView.jsx))**:
  - Thay `<select>` gốc (bị Windows render menu xổ xuống góc vuông) bằng custom `listbox` bo `rounded-2xl` cả nút bấm lẫn menu xổ xuống, từng tùy chọn bo `rounded-xl` kèm dấu tick `Check`, hỗ trợ đóng bằng click ngoài hoặc phím `Escape`.
  - Khôi phục [`AccountPagination`](./src/components/admin/AccountPagination.jsx) ở chân bảng và bỏ `<select>` lặp ở footer; giữ đầy đủ responsive cột `Thao tác` (`1280px–1366px+`, `sticky right-0` tablet, thẻ dọc `md:hidden` mobile) và `flex-wrap` pill vai trò.
- **Kiểm thử**: `npx oxlint` trên `AccountProvisioningView.jsx` **0 errors**; `node --test tests/*.test.js` **163/163 pass**; `npm run build` hoàn tất trong **2.73s** (`0` lỗi).
