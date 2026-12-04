# CẬP NHẬT TIẾN ĐỘ (UPDATE) - V-EVAL WEB CLIENT

## [05/12/2026] - Thiết Kế Lại Trang Luyện Tập Quiz Full-Width, Phòng Làm Đề Có Sẵn, Bộ Lọc Kho Đề & Sửa Lỗi Ảnh Studio

- **Trang Luyện Tập Quiz & Kho Đề Có Sẵn ([`AdaptiveQuizModal.jsx`](./src/components/modals/AdaptiveQuizModal.jsx))**:
  - Thiết kế lại toàn bộ trang `Luyện tập Quiz` full-width (`w-full`, đồng bộ 1 màu nhấn xanh V-Eval `blue-600`, bỏ khoảng trống thừa hai bên), tách 2 chế độ: `Tạo đề ngẫu nhiên` và `Kho đề có sẵn`.
  - Bổ sung thanh lọc trái sticky ở `Kho đề có sẵn` (lọc theo phân loại đề, môn học, số lượng câu, tìm kiếm, sắp xếp) và lưới 3 cột trên màn hình rộng.
  - Tích hợp làm `Đề luyện có sẵn` bằng đúng giao diện phòng thi thử (`ExamRoomBody`) nhưng **không full màn hình, không khóa tab, không camera/chống gian lận**; hỗ trợ đọc chuẩn dữ liệu `snake_case` từ `GET /api/content/exams/{id}`, chấm điểm tức thì và xem lại bằng `AttemptAnswerReviewList`.
- **Bộ lọc chi tiết cho Kho Đề Thi ([`ExamDatabaseModal.jsx`](./src/components/curriculum/ExamDatabaseModal.jsx))**:
  - Bổ sung thanh lọc theo tag (`Full Mock ĐGNL`, `Tổng hợp ĐGNL`, `Đầu vào (Diagnostic)`, `Luyện theo môn`, `Luyện chuyên đề`, `Quiz`), lọc theo **Số lượng câu** (`≤ 30`, `31–60`, `61–119`, `≥ 120`) cạnh lọc môn/trạng thái, và gắn badge loại đề trên từng thẻ đề.
- **Sửa lỗi ảnh trong Studio Biên Soạn Đề ([`ExamStudioView.jsx`](./src/components/curriculum/ExamStudioView.jsx), [`MathText.jsx`](./src/components/common/MathText.jsx), [`WordStyleFormulaCanvas.jsx`](./src/components/curriculum/WordStyleFormulaCanvas.jsx), [`useExamWorkspaceController.js`](./src/components/curriculum/useExamWorkspaceController.js))**:
  - Tự ghép ảnh cắt `imageUrl` / `images[]` của câu hỏi khi mở `CurriculumStudioEditor` và đồng bộ sạch khi lưu.
  - Bảo vệ thẻ ảnh Markdown `!\[...\]\(...\)` trong `MathText` không bị chèn `$` vào chuỗi `data:image/...;base64,...` ở Bản xem thử học sinh.
  - Ngăn sự kiện `Ctrl+V` dán trùng 2 ảnh bằng `e.stopPropagation()` trên `WordStyleFormulaCanvas` và guard `e.defaultPrevented` trên global paste listener.
- **Kiểm thử**: `npm run build` hoàn tất trong **1.68s** (`0` lỗi).
