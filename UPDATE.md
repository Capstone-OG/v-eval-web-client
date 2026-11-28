# CẬP NHẬT TIẾN ĐỘ - V-EVAL WEB CLIENT

## [28/11/2026] - Hoàn Thiện Kéo-Thả Câu Hỏi Vào Gia Sư AI Trên Toàn Bộ Màn Hình Học Sinh

- **Helper Dùng Chung (`src/utils/aiQuestionDrag.js`)**: Chuẩn hóa `makeQuestionDragProps()` đóng gói ngữ cảnh câu hỏi (`questionId`, `skill`, `question`, `options`, `selectedWrong`, `correctOption`) cho kéo-thả HTML5.
- **Mở Rộng Toàn Bộ Màn Học & Xem Lại Của Học Sinh**: Gắn kéo-thả câu hỏi sang Gia sư AI cho `PlarNodeStudioPanel.jsx` (Pha P & A), `DiagnosticAssessmentPage.jsx`, `SubmissionHistoryView.jsx`, `AttemptAnswerReviewList.jsx`, `MistakeNotebookSM2View.jsx` (danh sách & trang sổ), `PrescriptionPracticeModal.jsx`, `StudentFoundationKnowledgeView.jsx`, `StudentCurriculumView.jsx`, `RoadmapLearningPage.jsx` và `CurriculumExplorerView.jsx` (giữ khóa phòng thi đang làm bài `ExamRoom.jsx`).
- **Thả Trực Tiếp Vào Nút Nổi & Chống Nhấp Nháy (`src/App.jsx`, `src/components/modals/AISocraticTutorModal.jsx`)**: Cho phép thả câu hỏi thẳng vào nút nổi **Hỏi Gia sư AI** góc dưới phải để tự mở khung chat và ghim đề bài; sửa `onDragLeave` tránh nhấp nháy overlay thả.
- **Kiểm thử**: `node --test tests/*.test.js` pass 100%; `npm run build` đạt 0 lỗi (`3.19s`).
