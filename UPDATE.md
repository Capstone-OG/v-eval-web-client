# UPDATE LOG - V-EVAL WEB CLIENT

## [03/12/2026] Tích hợp Studio Trực Quan cho Đề xuất Chỉnh sửa SGK 3 phần (Vai trò Giáo viên / Giảng viên)
- **Studio Đề xuất Chỉnh sửa SGK (`CurriculumStudioEditor.jsx`)**:
  - Bổ sung chế độ `revisionDraftConfig` + `initialSection` dành riêng cho Giáo viên/Giảng viên: cho phép soạn thảo trực quan cả 3 phần (**1. Lý thuyết & Công thức**, **2. Ví dụ & Phương pháp**, **3. Câu hỏi & Bài tập**) bằng `WordStyleFormulaCanvas`, `HierarchicalMathPalette`, `InteractiveFormulaBuilderModal` và `InteractiveMathWorkbenchModal` (đồ thị 2D/3D, bảng biến thiên, mô hình STEM).
  - Hỗ trợ thêm, sửa trực tiếp, sinh AI và gỡ câu hỏi hoàn toàn trên bản nháp (`draftOnly`), tuyệt đối không ghi đè hoặc xóa câu hỏi chính thức trong DB.
  - Tách biệt rõ 2 nút **Lưu bản nháp** (`DRAFT`) và **Gửi GĐ duyệt** (`PENDING_REVIEW`) kèm ô nhập tóm tắt thay đổi.
- **Tích hợp vào SGK Chuẩn (`TextbookStandardView.jsx`)**:
  - Thay thế ô nhập KaTeX thuần cho vai trò Giáo viên bằng nút mở **Studio Đề Xuất (3 Phần)** trên thanh tiêu đề và trên cả 3 tab (Lý thuyết, Ví dụ & Phương pháp, Câu hỏi & Bài tập).
  - Hiển thị banner trạng thái bản nháp và chế độ xem thử trên cả 3 tab (bao gồm danh sách câu hỏi đề xuất) đồng thời overlay câu hỏi đã duyệt lên bản chính thức.
- **Đối chiếu 3 phần (`TextbookRevisionModal.jsx` & `textbookRevisions.js`)**:
  - Bổ sung tab đối chiếu **3. Câu hỏi & Bài tập** song song (bản gốc vs bản đề xuất) kèm render KaTeX, đáp án đúng và lời giải; nút **Mở sửa tiếp trong Studio** mở thẳng đúng tab tương ứng.
- **Kiểm thử**: `npm run build` sạch 100% (0 lỗi) và `node --test tests/*.test.js` đạt 157/157 pass (bao gồm 10/10 test cho `textbookRevisions.test.js`).
