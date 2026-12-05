# [06/12/2026]

- Merge incoming commit `7e77bdf` into `TNhan/branch`; reconcile four documentation conflicts while preserving both progress histories in docs/daily.md, docs/process.md and docs/architecture_acceptance.md.
- Admin: retain account provisioning UI, role information and inline/API field validation.
- Parent and Student: retain full linking-code input, linked-child dashboard fix and server-issued linking PINs.
- Integrate incoming diagnostic/tuition activation gates, assigned worksheets, scheduling, mistake notebook, remedial practice and three-tier AI tutor report workflow.
- Validation: merged-tree production build passed (2.27s); 185/185 tests passed. Runtime integration remains unverified.


- Admin: gỡ nút Cấp tài khoản cơ sở khỏi danh mục cơ sở. Identity hiện chỉ có GET /api/v1/campuses, chưa có API tạo/sửa/xóa cơ sở. Production build đạt.

- Admin: bỏ nhãn Lần đồng bộ và Lần kiểm tra ở header các trang; giữ chức năng làm mới. Production build đạt.

- Admin Cấu hình hệ thống: nối aiService.pingVisionModels vào API OCR có sẵn, hiển thị trạng thái/HTTP/độ trễ từng model và trạng thái tải/lỗi; bỏ lưu sessionStorage và số liệu cấu hình mặc định gây hiểu nhầm. Chưa có API lưu cấu hình/quota/rate limit/bảo trì. Không sửa BE. Hai build và lint không lỗi; 185/185 tests Web_Client đạt. Gọi API local thực tế: 4/4 models HTTP 200.

- Admin Giám sát: đổi nút Kiểm tra sức khỏe ngay thành icon làm mới, title/aria-label Làm mới; giữ trạng thái xoay và khóa nút khi tải. Production build đạt.

- Student: hiển thị Đang tải mã… khi tải/tạo lại mã liên kết ở cả thẻ và phần tóm tắt. Production build đạt.
