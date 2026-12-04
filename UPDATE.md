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
- **Giao Diện Luồng 2 — Mục Tiêu, Học Phí Cá Nhân Hóa PayOS & Duyệt Nâng Nhóm ([TuitionPaymentView.jsx](./src/components/payment/TuitionPaymentView.jsx), [PayOsCheckoutModal.jsx](./src/components/modals/PayOsCheckoutModal.jsx), [PromotionRecommendationsPanel.jsx](./src/components/classes/PromotionRecommendationsPanel.jsx), [AcademicManagerDashboardView.jsx](./src/components/dashboard/AcademicManagerDashboardView.jsx), [TeacherDashboardView.jsx](./src/components/dashboard/TeacherDashboardView.jsx), [tuitionFlow2.js](./src/utils/tuitionFlow2.js), [paymentService.js](./src/services/paymentService.js), [practiceService.js](./src/services/practiceService.js))**:
  - Thêm khối chọn mục tiêu điểm V-ACT (`400..1200`), bảng báo giá chi tiết học phí (khấu trừ buổi nắm vững `>= 85%`, cộng buổi học bù phần yếu `< 70%`, hiển thị tên lớp phù hợp), khóa đăng ký với khóa đã học vượt trần kèm nút chuyển nhanh sang khóa mới, mở rộng cấu hình khóa theo buổi/đơn giá cho Manager và màn duyệt học viên đủ điều kiện lên lớp Nâng cao (`> 80%`) cho Manager/Teacher.
  - Chuẩn hóa toàn bộ câu chữ hiển thị trên màn hình Học phí & Gợi ý lên lớp theo ngôn ngữ gần gũi với học sinh/phụ huynh (loại bỏ thuật ngữ kỹ thuật như `K-Means`, `Trần ghép ngang`, `Công thức học phí theo năng lực`), sửa lỗi badge xanh vẫn hiện `0 buổi` khi khóa chưa có buổi miễn giảm, sắp xếp các khóa còn mở trước các khóa đã qua hạn (`> 30%`) gắn nhãn `Khóa trước • Đã ngừng nhận đăng ký` và ưu tiên chọn mặc định khóa còn mở.
- **Chốt Chặn Bắt Buộc Bài Chẩn Đoán 30 Câu & Giao Diện Sảnh Đánh Giá Đầu Vào ([DiagnosticRequiredGateScreen.jsx](./src/components/activation/DiagnosticRequiredGateScreen.jsx), [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx), [studentActivation.js](./src/utils/studentActivation.js), [App.jsx](./src/App.jsx))**:
  - Thiết kế màn hình thông báo chốt chặn **tone trắng đơn giản, cân đối 2 cột** (`max-w-[960px]`, tiêu đề `1` hàng, cột trái hiển thị thời lượng `30 câu • 45 phút`, 3 gạch đầu dòng ngắn và nút **Bắt đầu làm bài kiểm tra**; cột phải hiển thị minh họa trắng [login_exam_illustration.png](./src/assets/login_exam_illustration.png)).
  - Thiết kế lại thẻ đầu trang **Đánh giá năng lực đầu vào** và các thẻ trạng thái/chưa có lịch sử trong [DiagnosticAssessmentPage.jsx](./src/components/diagnostic/DiagnosticAssessmentPage.jsx) sang **tone trắng tối giản** (`bg-white border-slate-200`, thay khung xanh đậm cũ, bỏ icon thừa và trình bày trạng thái trống rõ ràng).
  - Bổ sung helper `getDiagnosticGateState` (`'checking' | 'blocked' | 'allow'`) tránh nháy dashboard lúc đang tải trạng thái học viên mới và giữ `shouldRequireDiagnosticGate` cho các caller/test hiện có.
- **Kiểm thử**: Thêm [tuitionFlow2.test.js](./tests/tuitionFlow2.test.js) & mở rộng [studentActivation.test.js](./tests/studentActivation.test.js); `npm run build` pass 100% (`1.94s`, 0 lỗi), `npx oxlint` **0 errors**, `node --test tests/*.test.js` **164/164 pass**.
