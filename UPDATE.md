# UPDATE LOG - V-EVAL WEB CLIENT

## [04/12/2026] Tối ưu tốc độ Khung chương trình, Kiến thức nền, Sổ tay, SGK, Nộp thi thử 120 câu chạy nền & Studio Giáo viên
- **Gỡ bỏ hoàn toàn fallback `GDPT_PRESETS` mock khi đang tải (`StudentFoundationKnowledgeView.jsx`, `TextbookStandardView.jsx`)**:
  - Chỉ hiển thị dữ liệu thật từ API hoặc cache dữ liệu thật của phiên trước (tuyệt đối không hiển thị dữ liệu preset giả trong lúc đang tải).
- **Tối ưu Khung chương trình (`CurriculumExplorerView.jsx`)**:
  - Cache bộ nhớ 5 phút + `localStorage` cho dữ liệu thật từ `getCurriculum()` và `getIngestedTextbooks()`; bỏ gọi thừa `getMyRoadmap()` cho Giáo viên / Giám đốc Học thuật.
  - Tự động mở Chương 1 → Bài 1 và chọn sẵn Dạng bài mẫu đầu tiên trên khung chi tiết cho cả Giáo viên và Giám đốc Học thuật.
- **Tối ưu Kiến thức nền (`StudentFoundationKnowledgeView.jsx`)**:
  - Tách `getCurriculum()` khỏi luồng tải sách, cache dữ liệu thật 5 phút + `localStorage` và lazy-load câu hỏi ở Tab 3.
- **Tối ưu Sổ tay lỗi sai (`MistakeNotebookSM2View.jsx` & `mistakeNotebook.js`)**:
  - Progressive first-load hiển thị ngay 25 lỗi sai đầu tiên; nạp song song các trang còn lại, lộ trình, lịch ôn và chi tiết câu hỏi (`QUESTION_DETAIL_CACHE`) chạy nền.
- **Nộp đề thi thử 120 câu chạy nền (`backgroundMockSubmit.js`, `MockAssessmentPage.jsx`, `App.jsx`)**:
  - Thoát phòng thi ngay lập tức sau khi nộp; chấm 120 câu chạy ngầm với thông báo thân thiện học sinh và thanh trạng thái nổi có nút **Xem kết quả**.
- **Studio Đề xuất SGK (`CurriculumStudioEditor.jsx`, `TextbookStandardView.jsx`, `TextbookStudioView.jsx`)**:
  - Giãn dài trang tự nhiên + cuộn toàn trang, gỡ banner Maker thừa, chuyển Lý do đề xuất sang Tab 4 tự giãn chiều cao không placeholder và nháy `*` khi chưa điền.
- **Sửa Z-Index Menu Đăng Xuất ([AccountNavbar.jsx](./src/components/layout/AccountNavbar.jsx), [TextbookStandardView.jsx](./src/components/curriculum/TextbookStandardView.jsx))**:
  - Nâng `<header>` của `AccountNavbar` từ `z-30` lên `z-40` và hạ header dính của `TextbookStandardView` từ `z-30` xuống `z-20` để dropdown tài khoản / **Đăng xuất** luôn hiển thị trên cùng.
- **Giao Diện Luồng 2 — Mục Tiêu, Học Phí Cá Nhân Hóa PayOS & Duyệt Nâng Nhóm K-Means ([TuitionPaymentView.jsx](./src/components/payment/TuitionPaymentView.jsx), [PayOsCheckoutModal.jsx](./src/components/modals/PayOsCheckoutModal.jsx), [PromotionRecommendationsPanel.jsx](./src/components/classes/PromotionRecommendationsPanel.jsx), [AcademicManagerDashboardView.jsx](./src/components/dashboard/AcademicManagerDashboardView.jsx), [TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx), [tuitionFlow2.js](./src/utils/tuitionFlow2.js), [paymentService.js](./src/services/paymentService.js), [practiceService.js](./src/services/practiceService.js))**:
  - Thêm khối chọn mục tiêu điểm V-ACT (`400..1200`), bảng báo giá học phí theo năng lực (khấu trừ buổi vững `>= 85%`, cộng buổi bù `< 70%`, dự kiến lớp K-Means), chặn khóa `> 30%` kèm nút chuyển nhanh sang khóa mới, mở rộng cấu hình khóa theo buổi/đơn giá cho Manager và màn duyệt đề xuất nâng lên nhóm Nâng cao `> 80%` cho Manager/Teacher.
- **Kiểm thử**: Thêm [tuitionFlow2.test.js](./tests/tuitionFlow2.test.js); `npm run build` pass 100% (`3.13s`, 0 lỗi), `npx oxlint` **0 errors**, `node --test tests/*.test.js` **162/162 pass**.
