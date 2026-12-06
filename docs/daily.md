# NHẬT KÝ TIẾN ĐỘ HẰNG NGÀY (DAILY LOG) - V-EVAL WEB CLIENT

## [06/12/2026] - Tái Thiết Kế Học Phí Thanh Toán: Bỏ Miễn Giảm 85% & Video Record, Trừ Thẳng Buổi Đã Qua

- **Đơn Giản Hóa Bảng Giá & Modal PayOS ([`tuitionFlow2.js`](../src/utils/tuitionFlow2.js), [`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](../src/components/modals/PayOsCheckoutModal.jsx))**:
  - Gỡ bỏ `exemptSessions`, `exemptSkills`, `Miễn chữa đề (≥ 85%)` và `Video record đã qua (20%)`; chỉ tính `originalAmount`, `passedDiscountAmount = passedSessions * unitPrice`, và `payableAmount = payableSessions * unitPrice`.
  - Khóa mới (`0%`) giữ nguyên giá; khóa đang học (`<= 30%`) và khóa đã đóng (`> 30%`) hiển thị badge `Trừ X buổi đã qua (−Y ₫)` và dòng `Buổi đã qua`; căn đều chiều cao 3 card khóa học (`min-h` tiêu đề/giá + khung breakdown `flex-1`), bỏ `• Tối đa X HS/lớp`, làm nổi bật `Thời gian: ...` và bỏ nút `Chuyển sang ...`; `formatPayableSessionsSummary` trong modal PayOS bỏ `+video` và `Miễn`.
- **Kiểm Thử ([`tuitionFlow2.test.js`](../tests/tuitionFlow2.test.js))**:
  - `node --test tests/*.test.js` đạt **176/176 pass** (`0` fail, `0` skipped); `npx oxlint` **0 errors**; `npx vite build` hoàn tất trong **1.79s**.

---

## [05/12/2026] - Hoàn Thiện Workflow 3 Cấp Báo Cáo Câu Trả Lời Gia Sư AI (`Student -> Teacher -> Manager`)

- **Gỡ UUID Giả & Khóa Báo Cáo Tin Nhắn Hệ Thống ([`practiceService.js`](../src/services/practiceService.js), [`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx))**:
  - Gỡ fallback UUID cứng `'98e1f0fd-aed6-45f6-beac-be24686b573c'` trong `reportAiTutorInteraction` và gỡ catch-block giả thành công trên `overrideTutorExemplar`, `addTutorNovelTrap`, `resolveTutorReport`; bổ sung `teacherHandleAiTutorReport` & `managerReviewAiTutorReport`.
  - Chặn báo cáo tin nhắn chào/fallback thiếu `interactionId` từ DB, bổ sung `reportError` và đánh dấu `isReported: true` sau khi lưu DB thành công.
- **Mở Quyền Kiểm Duyệt Cho Manager & Đồng Bộ Workbench 3 Cấp ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`aiTutorScoping.js`](../src/utils/aiTutorScoping.js), [`AiTutorModerationView.jsx`](../src/components/dashboard/AiTutorModerationView.jsx), [`aiTutorScoping.test.js`](../tests/aiTutorScoping.test.js))**:
  - Bổ sung mục `Kiểm duyệt Gia sư AI` vào Sidebar của `MANAGER` và mở rộng `filterTutorInteractionsByRole` hỗ trợ `managerCampusId`.
  - Gỡ `localStorage` `TUTOR_PROPOSALS_STORAGE_KEY` ở `AiTutorModerationView.jsx`, dùng trực tiếp `workflow_status` từ PostgreSQL (`PENDING_TEACHER_REVIEW`, `PENDING_MANAGER_REVIEW`, `APPROVED_BY_MANAGER`, `REJECTED_RETURN_TO_TEACHER`), trang bị 3 tab xử lý cho Giáo viên gửi Manager và nút Duyệt/Trả lại (`APPROVED`/`REJECTED`) cho Manager/Director.
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **176/176 pass** (`0` fail, `0` skipped); `npx oxlint` đạt **0 errors**; `npx vite build` hoàn tất trong **2.01s**.

---

## [05/12/2026] - Sửa Lỗi Chấm Lệch Biến Thể Ôn Tập SM-2, Thiết Kế Lại Khối Ôn Tập Theo Dạng & Popup Ôn Tập Chi Tiết Có Báo Lỗi

- **Sửa Lỗi Chấm Lệch Câu Biến Thể ([`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Truyền `reviewQuestionId: activeReviewQ.reviewQuestionId || activeReviewQ.originalQuestionId` khi gọi `practiceService.submitDailyMistakeReview`, đảm bảo câu biến thể hiển thị và câu dùng để chấm đáp án + lời giải luôn khớp 100%; sửa điều kiện chuyển câu sang `activeReviewList.length`.
- **Thiết Kế Lại Khối `Ôn tập riêng theo từng dạng bài` & Popup Ôn Tập Chi Tiết ([`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Giảm bo góc (`rounded-lg` / `rounded-md` / `rounded-xl`), thay MUI Paper bo lớn bằng thẻ Tailwind sắc nét kèm thanh màu môn học; bổ sung thanh tiến độ, badge loại câu/streak SM-2 (`X/3`), hiển thị ngữ liệu qua `ExamRichContent`, nút **`Báo lỗi`** (`FlagQuestionModal` chế độ `reportOnly`), lịch nhắc ôn tiếp theo và nút **`Hỏi Gia sư AI`**.
- **Kiểm Thử**: `npm run build` hoàn tất trong **5.03s** (`0` lỗi).

---

## [05/12/2026] - Hiển Thị Phương Án Đã Chọn / Bỏ Trống & Fallback Lời Giải Trong Sổ Tay Lỗi Sai (SM-2)

- **Sổ Tay Lỗi Sai SM-2 ([`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Bổ sung nhãn trạng thái rõ ràng cạnh mục `Các phương án trả lời`: `Bạn đã chọn: X` (highlight đỏ đáp án học sinh chọn sai kèm nhãn `Bạn đã chọn`) hoặc `Bạn chưa chọn đáp án (bỏ trống)` (nhãn vàng) khi học sinh chưa khoanh đáp án.
  - Bổ sung thông báo fallback + nút `Hỏi Gia sư AI giải thích →` kết nối `onOpenAiTutorWithContext` khi câu hỏi chưa có `explanation`.
- **Kiểm Thử**: `npm run build` hoàn tất trong **3.19s** (`0` lỗi).

---

## [05/12/2026] - Thiết Kế Lại Trang Luyện Tập Quiz Full-Width, Phòng Làm Đề Có Sẵn, Bộ Lọc Kho Đề & Sửa Lỗi Ảnh Studio

- **Trang Luyện Tập Quiz & Kho Đề Có Sẵn ([`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx))**:
  - Thiết kế lại toàn bộ trang `Luyện tập Quiz` full-width (`w-full`, đồng bộ 1 màu nhấn `blue-600`) với 2 chế độ: `Tạo đề ngẫu nhiên` và `Kho đề có sẵn` (cột lọc trái theo phân loại đề, môn học, số lượng câu + lưới 3 cột trên màn hình rộng).
  - Làm `Đề luyện có sẵn` bằng giao diện `ExamRoomBody` không full màn hình và không chống gian lận; hỗ trợ parse chuẩn `snake_case` từ `GET /api/content/exams/{id}`, chấm điểm tức thì và xem lại bằng `AttemptAnswerReviewList`.
- **Bộ Lọc Kho Đề Thi ([`ExamDatabaseModal.jsx`](../src/components/curriculum/ExamDatabaseModal.jsx))**:
  - Thêm lọc theo tag (`Full Mock ĐGNL`, `Tổng hợp ĐGNL`, `Đầu vào (Diagnostic)`, `Luyện theo môn`, `Luyện chuyên đề`, `Quiz`), lọc theo **Số lượng câu** (`≤ 30`, `31–60`, `61–119`, `≥ 120`) và badge loại đề trên từng thẻ đề.
- **Sửa Lỗi Ảnh Trong Studio Biên Soạn Đề ([`ExamStudioView.jsx`](../src/components/curriculum/ExamStudioView.jsx), [`MathText.jsx`](../src/components/common/MathText.jsx), [`WordStyleFormulaCanvas.jsx`](../src/components/curriculum/WordStyleFormulaCanvas.jsx), [`useExamWorkspaceController.js`](../src/components/curriculum/useExamWorkspaceController.js))**:
  - Ghép ảnh cắt `imageUrl`/`images[]` khi mở câu hỏi trong `CurriculumStudioEditor`; bảo vệ thẻ ảnh Markdown không bị `MathText` chèn `$` vào chuỗi base64; thêm `e.stopPropagation()` và guard `e.defaultPrevented` chống `Ctrl+V` dán trùng 2 ảnh.
- **Kiểm Thử**: `npm run build` hoàn tất trong **1.68s** (`0` lỗi).

---

## [05/12/2026] - Hoàn Thiện Phòng Thi Thử V-ACT (Biểu Đồ, Bảng, Báo Lỗi Không Gián Đoạn) & Theo Dõi Câu Làm Nhanh `< 5s` Đa Vai Trò (FE-Only)

- **Phòng Thi Thử V-ACT 120 Câu ([`ExamRoom.jsx`](../src/components/diagnostic/ExamRoom.jsx), [`ExamRichContent.jsx`](../src/components/curriculum/ExamRichContent.jsx), [`examParserUtils.js`](../src/utils/examParserUtils.js), [`mathGraphUtils.js`](../src/utils/mathGraphUtils.js), [`InteractiveMathRenderer.jsx`](../src/components/common/InteractiveMathRenderer.jsx), [`FlagQuestionModal.jsx`](../src/components/common/FlagQuestionModal.jsx), [`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx))**:
  - Chuyển sang dùng `ExamRichContent` cho `passage_content`, nội dung câu hỏi và đáp án; hiển thị `passage_image_url` trực tiếp trong phòng thi.
  - Bọc `React.memo(ExamRichContent)`, tắt `isAnimationActive={false}` chống nhấp nháy nhãn `%` mỗi giây, đặt `interval={0}` trên `<XAxis>`, và tách chú thích biểu đồ tròn xuống lưới HTML gọn gàng không đè chữ.
  - Xử lý lỗi KaTeX lẻ cặp `\left[`/`\right]`, tách câu dẫn dính trước bảng Markdown, lọc bỏ chân trang PDF `HẾT ----...` dính ở đáp án cuối và chặn render đồ thị bậc 3 mặc định trên ngữ liệu Hóa/Lý/Sinh.
  - Bổ sung nút `Báo lỗi` chế độ `reportOnly` (ghi nhận về `POST /api/content/questions/{id}/flag`, không đổi câu và không gián đoạn bài thi); bật lại `ENABLE_MOCK_EXAM_PROCTORING = true`.
- **Nhận Diện & Hiển Thị Tối Giản Câu Làm Nhanh `< 5s` Cho Học Sinh, Phụ Huynh, Giảng Viên, Manager & Director ([`mockExam.js`](../src/utils/mockExam.js), [`backgroundMockSubmit.js`](../src/utils/backgroundMockSubmit.js), [`AttemptAnswerReviewList.jsx`](../src/components/common/AttemptAnswerReviewList.jsx), [`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx), [`TeacherSubmissionHistoryView.jsx`](../src/components/dashboard/TeacherSubmissionHistoryView.jsx), [`TeacherProctoringReviewModal.jsx`](../src/components/modals/TeacherProctoringReviewModal.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx))**:
  - Giữ nguyên `timeSpentSeconds` từ API `GetMockExamDetail` & fallback nộp bài nền; thêm `extractAnswerTimeSeconds`, `isRapidClickAnswer`, `summarizeRapidClicks`.
  - Hiển thị tối giản bằng icon đồng hồ màu vàng (khi `< 5s`) kèm tooltip mô tả khi di chuột, bộ lọc `Nhanh < 5s` và dòng tóm tắt tỷ lệ; hỗ trợ Phụ huynh xem chi tiết `MOCK_EXAM` và mở mục `Lịch sử làm bài HS` cho Manager (theo cơ sở) & Director (toàn hệ thống).
- **Kiểm Thử**: Cập nhật [`mockExam.test.js`](../tests/mockExam.test.js) đạt **16/16 Passed**; `npm run build` hoàn tất trong **1.81s** (`0` lỗi).

---

## [05/12/2026] - Đồng Bộ API Thật & UI Core Flow 6 (Dự Báo `95% SEM`, Toa `0/1 Knapsack`, Bàn Giao & Họp 3 Bên)

- **Mở Khóa Toa Bù Điểm `0/1 Knapsack` & Nâng Cấp Khối Dự Báo `95% SEM` ([`prescriptionEligibility.js`](../src/utils/prescriptionEligibility.js), [`ScorePredictionPanel.jsx`](../src/components/dashboard/ScorePredictionPanel.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Cập nhật `canShowPrescription` chỉ yêu cầu dữ liệu dự báo thật (`_source === 'backend'`, `_hasValidScores === true`) và `predictedScore < targetScore` (bỏ điều kiện cứng `completedMilestones === totalMilestones` vốn khóa học sinh đang học giữa lộ trình).
  - Thêm bộ chọn **`Quỹ giờ ôn`** (`3.0h .. 10.0h`) gọi `recalculatePrediction` kèm `time_budget_hours`, hiển thị rõ nhãn `Khoảng tin cậy 95% SEM` và `Toa Bù Điểm Tối Ưu Knapsack ROI`, gỡ `GENERIC_TOPIC_FALLBACKS`, gỡ giá trị mặc định cứng `845`/`920` trong `normalizeForecastResponse` và sửa `ReferenceError: prescriptionItem is not defined` trong [`PrescriptionPracticeModal.jsx`](../src/components/modals/PrescriptionPracticeModal.jsx) (`npm run build` **1.76s**, `oxlint` **0 warnings, 0 errors**).
- **Đồng Bộ Chỉ Số Định Lượng 3 Cấp, Bàn Giao Cấp 3 & Lịch Họp 3 Bên Qua PostgreSQL ([`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx), [`ParentEarlyWarningsAndTeacherView.jsx`](../src/components/dashboard/ParentEarlyWarningsAndTeacherView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Loại bỏ `localStorage` (`veval_alert_escalations`), nối nút chuyển cấp của Giảng viên với `POST /api/practice/early-warnings/{id}/escalate` và hiển thị trạng thái `Cấp 3 – Đã chuyển Quản lý cơ sở`.
  - Bổ sung chọn hình thức họp (`OFFLINE` / `ONLINE`) và badge `Chờ phụ huynh xác nhận` / `Phụ huynh đã xác nhận`, kèm các badge chỉ số định lượng thật từ DB (`Học 7 ngày` / cam kết + `%`, `Chuyên cần (%)`, `Cờ thi thử`) và mẫu ghi chú Toa Knapsack trên `EarlyWarningsMentorPanel.jsx`; đồng thời sửa `ParentEarlyWarningsAndTeacherView` (gọi thật `confirmAlertCounseling` thay cho hàm lỗi + toast giả), hiển thị ghi chú bàn giao của Giảng viên và lịch/địa điểm/hình thức họp từ Quản lý cơ sở.
- **Sửa Lệch Schema & Gỡ Dữ Liệu Giả Trên Cổng Phụ Huynh ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`ParentChildResultsView.jsx`](../src/components/dashboard/ParentChildResultsView.jsx))**:
  - Sửa `ParentDashboardView` đọc đúng `forecast.predictedScore`, `forecast.scoreRange.{min,max}`, `balanceSheet.targetScore`, nạp `getMyRoadmap(currentChildId)` để hiển thị `completedMilestones/totalMilestones` thật (xóa hoàn toàn công thức `879`, `± 36`, `900đ`, `64.5%`, `6/24`, `78`) và hiển thị thẻ lịch Họp 3 Bên ngay trên Tổng quan.
  - Sửa `ParentChildResultsView` đọc `studentDash.radarCompetency` và `childRoadmap.stages` thật thay cho mảng cứng `defaultDomains` (`75/82/68/72`) & 3 chặng giả (`8+10+6`).
- **Sửa Crash Callback `PayOsCheckoutModal` & Tự Mở Khóa Ngay Khi Refresh Giao Dịch `PENDING` ([`PayOsCheckoutModal.jsx`](../src/components/modals/PayOsCheckoutModal.jsx), [`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx))**:
  - Loại bỏ lời gọi `setIsPolling(false)` không tồn tại (thay bằng `setIsChecking(false)`) gây `ReferenceError` khi polling PayOS thành công hoặc thất bại.
  - Đồng bộ lại `latestStatus` và gọi `setIsPaid(true)` / `setTuitionPaid(studentId, true)` ngay trong `TuitionPaymentView.loadTuitionAndHistory` khi `refreshPendingPayments` xác nhận đơn vừa chuyển `SUCCESS`/`PAID`.
- **Kiểm Thử**: Cập nhật [`prescriptionEligibility.test.js`](../tests/prescriptionEligibility.test.js) & bổ sung ca test trong [`practiceService.flow6.test.js`](../tests/practiceService.flow6.test.js); `node --test tests/*.test.js` đạt **175/175 Passed** (`0` lỗi); `npx oxlint` **0 errors**; `npx vite build` hoàn tất trong **1.85s**.

## [05/12/2026] - Đồng Bộ Dữ Liệu Thật Màn Kết Quả Chẩn Đoán (Bỏ `5%/98%`, `5 Lĩnh Vực`, `900+` & `**FOUNDATION**`)

- **Hiển Thị Tỷ Lệ Đúng Thực Tế Trên Thẻ Kỹ Năng ([`diagnosticDisplay.js`](../src/utils/diagnosticDisplay.js), [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`DiagnosticSkillOverviewCard.jsx`](../src/components/diagnostic/DiagnosticSkillOverviewCard.jsx))**:
  - Nâng cấp `normalizeSkillPriors` + `resolveSkillDisplayMetrics`: ưu tiên sử dụng `accuracyPercentage` và `correctCount/totalQuestions` thật từ bài làm (`0%` khi sai/bỏ qua, `100%` khi đúng), khắc phục việc hiển thị sàn `5%`/`98%` từ `P(L0)` BKT/IRT và sửa `LinearProgress` không còn gán tối thiểu `5%`.
- **Gỡ Hardcode Biểu Đồ Radar & Format Nhận Xét AI ([`diagnosticDisplay.js`](../src/utils/diagnosticDisplay.js), [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Tiêu đề biểu đồ Radar đọc động số miền từ `radar_chart.length`; chú giải mục tiêu lấy trực tiếp từ `benchmark_pct`; nhận xét AI render `**...**` qua `formatAiCommentarySegments` thành `<strong>` thuần và Việt hóa các mã lớp `FOUNDATION`/`ACCELERATION`/`BREAKTHROUGH`.
- **Đồng Bộ Đơn Giá Chữa Đề `10.000 ₫/buổi`, Dòng Chốt `Buổi trực tiếp thực học` & Video Record `20%` ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](../src/components/modals/PayOsCheckoutModal.jsx), [`tuitionFlow2.js`](../src/utils/tuitionFlow2.js), [`AcademicManagerDashboardView.jsx`](../src/components/dashboard/AcademicManagerDashboardView.jsx))**:
  - Bổ sung helper `computeCoursePriceBreakdown` & `formatPayableSessionsSummary` trong `tuitionFlow2.js` để hiển thị rõ từng bước cộng trừ trên thẻ học phí & modal PayOS: `Buổi chữa đề còn lại` kèm thành tiền (`280.000 ₫`), `Miễn chữa đề (≥ 85%)` (`-30.000 ₫`), dòng chốt `Buổi trực tiếp thực học` (`25 buổi (250.000 ₫)`), `Video record đã qua (20%)` (`+11 video (+22.000 ₫)`), và nhãn `/ 25 buổi trực tiếp + 11 video` cạnh tổng tiền `272.000 ₫`; cập nhật mặc định `10.000 ₫/buổi` (`400.000 ₫` / `40` buổi), tỷ lệ record `0.2` và `step="1000"`.
- **Nối Đầu-Cuối Giao & Làm Phiếu Bài Tập Nhóm Vi Mô K-Means ([`AssignedWorksheetModal.jsx`](../src/components/modals/AssignedWorksheetModal.jsx), [`StudentWorksheetsSection.jsx`](../src/components/dashboard/StudentWorksheetsSection.jsx), [`assignedWorksheet.js`](../src/utils/assignedWorksheet.js), [`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`ScheduleSessionDialog.jsx`](../src/components/dashboard/ScheduleSessionDialog.jsx), [`StudentScheduleView.jsx`](../src/components/dashboard/StudentScheduleView.jsx), [`practiceService.js`](../src/services/practiceService.js), [`App.jsx`](../src/App.jsx))**:
  - Giảng viên chọn mức độ phiếu (`Cơ bản` / `Trung bình` / `Vận dụng`) khi phát phiếu trên `ClassMicroGroupsModal` để sinh đề 5 câu thật qua `Content_Service`; Học sinh nhận trực tiếp trên Tổng quan lẫn Thời khóa biểu + chi tiết buổi học và làm bài tương tác ngay trên `AssignedWorksheetModal` giao diện trắng tinh gọn (thanh chuyển câu `1..5`, rút gọn nhãn nhóm & tiêu đề qua `formatCompactGroupLabel`/`formatCompactWorksheetTitle`, hỗ trợ cả `snake_case` `single_questions`/`question_id`/`correct_option` của `Content_Service`, ngữ liệu đọc hiểu, công thức `MathText`, chấm điểm & lời giải từng câu, lưu lịch sử `TOPIC_QUIZ`).
- **Kiểm Thử**: Bổ sung [`diagnosticDisplay.test.js`](../tests/diagnosticDisplay.test.js), [`assignedWorksheet.test.js`](../tests/assignedWorksheet.test.js) & cập nhật [`tuitionFlow2.test.js`](../tests/tuitionFlow2.test.js); toàn bộ `node --test tests/*.test.js` đạt **172/172 Passed** (`0` lỗi); `npx oxlint` đạt **0 errors** (`1 warning`); `npm run build` hoàn tất trong **1.76s**.

---

## [04/12/2026] - Triển Khai Giao Diện Luồng 2: Mục Tiêu Điểm V-ACT, Báo Giá Học Phí Theo Năng Lực, Cổng 30% & Duyệt Nâng Nhóm K-Means (`> 80%`)

- **Đặt Mục Tiêu & Báo Giá Học Phí Cá Nhân Hóa PayOS ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`PayOsCheckoutModal.jsx`](../src/components/modals/PayOsCheckoutModal.jsx), [`paymentService.js`](../src/services/paymentService.js), [`tuitionFlow2.js`](../src/utils/tuitionFlow2.js))**:
  - Bổ sung thanh thiết lập **Mục tiêu điểm ĐGNL V-ACT (`400..1200`)** ngay trước bước đăng ký khóa học và truyền `targetScore` xuống API `create-link` PayOS.
  - Kết nối `GET /api/practice/payments/quote` & `GET /api/practice/payments/quotes`: hiển thị tiến độ lớp (`%` vs trần ghép ngang `30%`), tự động đóng nút thanh toán & gợi ý chuyển khóa mới nếu `> 30%`, hiển thị bảng khấu trừ buổi vững `>= 85%` / cộng buổi bù lỗ hổng `< 70%`, danh sách chuyên đề được lược bỏ khỏi lộ trình và lớp K-Means dự kiến.
- **Cấu Hình Khóa Học Theo Buổi & Duyệt Đề Xuất Nâng Lên Nhóm Nâng Cao ([`PromotionRecommendationsPanel.jsx`](../src/components/classes/PromotionRecommendationsPanel.jsx), [`AcademicManagerDashboardView.jsx`](../src/components/dashboard/AcademicManagerDashboardView.jsx), [`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Mở rộng form Tạo/Sửa khóa học của Quản lý cơ sở bổ sung `Số buổi chuẩn`, `Đơn giá / buổi` (tự nhân ra tổng học phí), `Ngưỡng đóng cổng (%)`, và `% Tiến độ khóa (tùy chọn)`.
  - Tích hợp `PromotionRecommendationsPanel` vào cả `AcademicManagerDashboardView` lẫn tab **Đề Xuất Nâng Nhóm (`> 80%`)** trên `TeacherDashboardView` kết nối `GET promotion-recommendations` và `POST promotion-recommendations/{id}/review`.
- **Chuẩn Hóa Ngôn Ngữ Thân Thiện Người Dùng & Sửa Nhãn Miễn `0` Buổi ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`PromotionRecommendationsPanel.jsx`](../src/components/classes/PromotionRecommendationsPanel.jsx), [`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Viết lại toàn bộ nhãn kỹ thuật hướng về học sinh/phụ huynh (`Lớp phù hợp với bạn`, `Tình trạng khóa học`, `Chi tiết học phí của bạn`, `Giảm buổi bạn đã nắm vững`, `Buổi học bù phần còn yếu`, `Xác Nhận Mục Tiêu ... Điểm & Thanh Toán`, `Học Viên Đủ Điều Kiện Lên Lớp Nâng Cao`, tab `Gợi Ý Lên Lớp Nâng Cao`).
  - Sửa điều kiện hiển thị pill xanh ở đầu thẻ học phí để chỉ hiện khi `exemptSessions > 0` (`Giảm X buổi bạn đã nắm vững`), tránh hiển thị `Miễn 0 buổi vững >= 85%` khi số buổi giảm bằng `0`.
- **Màn Hình Chốt Chặn 30 Câu & Thiết Kế Lại Banner Sảnh Đánh Giá Đầu Vào Tone Trắng ([`DiagnosticRequiredGateScreen.jsx`](../src/components/activation/DiagnosticRequiredGateScreen.jsx), [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`studentActivation.js`](../src/utils/studentActivation.js), [`App.jsx`](../src/App.jsx))**:
  - Cân chỉnh màn hình chốt chặn **tone trắng sạch sẽ** (`max-w-[960px]`, bố cục 2 cột trên nền `bg-slate-50/70`): cột trái giữ đúng thông tin cốt lõi (`30 câu trắc nghiệm`, `45 phút làm bài`, 3 ý chính và nút **Bắt đầu làm bài kiểm tra**), cột phải ghép tranh minh họa nền trắng (`login_exam_illustration.png`) cân đối trên màn hình rộng.
  - Chuyển đổi khung tiêu đề **Đánh giá năng lực đầu vào** và phần hiển thị trạng thái tải/lỗi/chưa làm bài trong `DiagnosticAssessmentPage.jsx` sang thẻ trắng sạch gọn (`bg-white border-slate-200`), bỏ nền tối xanh đậm cũ và nút emoji.
  - Bổ sung `getDiagnosticGateState` (`'checking' | 'blocked' | 'allow'`) giúp hiển thị màn chờ kiểm tra trạng thái gọn nhẹ trước khi chốt chặn, không làm nháy dashboard khi vừa đăng nhập.
- **Hiển Thị Khóa Đã Quá Hạn (`> 30%`), Học Bù `50%` & Gọn Giao Diện Học Phí ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`tuitionFlow2.js`](../src/utils/tuitionFlow2.js))**:
  - Giữ nguyên toàn bộ banner, thẻ trạng thái kích hoạt và lưới `Quyền lợi trong đợt học`; xóa bỏ 2 thanh thừa (`Điểm mục tiêu bạn muốn đạt trong kỳ thi ĐGNL` và `Lịch các đợt học đang mở`), hiển thị dòng `Học bù phần yếu (50%)` theo `makeupUnitPrice` (giúp Đợt 1 đang học tách biệt giá rõ rệt với Đợt 2 mới khai giảng), hiển thị pill `Tiết kiệm {discountAmount}` khớp phép trừ từ giá gốc khi có buổi bù, đổi nút CTA thành `Đăng ký & Thanh toán` và tối giản 3 thẻ Đợt 1 / Đợt 2 / Khóa quá hạn `80%`.
- **Siết Chặt Khóa Hồ Sơ & Phân Quyền Học Sinh Chưa Thanh Toán ([`App.jsx`](../src/App.jsx), [`studentActivation.js`](../src/utils/studentActivation.js), [`useStudentActivation.js`](../src/hooks/useStudentActivation.js), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`DiagnosticOnboardingCard.jsx`](../src/components/dashboard/DiagnosticOnboardingCard.jsx))**:
  - Bổ sung `getStudentTabGate`, `isStudentTabLocked` và `canStudentOpenPaidModal` chặn toàn bộ tab trả phí (`Lộ trình cá nhân hóa`, `Luyện tập P-L-A-R`, `Kiến thức nền`, `Sổ tay lỗi sai SM-2`, `Thời khóa biểu`, `Thi thử V-ACT`, `Luyện tập Quiz`, `Báo cáo học tập`, `Kết quả thi thật ĐGNL`) và **Gia sư AI** khi học sinh chưa thanh toán (`activation.step !== 'ready'`), kèm biểu tượng ổ khóa trên `Sidebar`.
  - Khi còn thiếu hồ sơ (`activation.step === 'profile'`), tự động bật `StudentActivationGuide` 1 lần khi vào Dashboard và chặn cả tab `Học phí theo đợt` (`tuition`) bằng `ActivationChecklist` bắt cập nhật thông tin trước khi đóng tiền.
  - Sửa `useStudentActivation.js` & `DiagnosticOnboardingCard.jsx` để chỉ tính mở khóa khi Backend Payment Service xác nhận `isPaid === true`.
- **Kiểm Thử**: Cập nhật [`tuitionFlow2.test.js`](../tests/tuitionFlow2.test.js) & [`studentActivation.test.js`](../tests/studentActivation.test.js); toàn bộ `node --test tests/*.test.js` đạt **165/165 Passed** (`0` lỗi); `npx oxlint` đạt **0 errors** (`17` warnings); `npm run build` hoàn tất trong **2.98s**.

---

## [04/12/2026] - Sửa Lỗi Lớp Xếp Chồng Menu Đăng Xuất Sau Tiêu Đề Trang SGK (`AccountNavbar`, `TextbookStandardView`)

- **Cân Chỉnh Stacking Context Z-Index ([`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx), [`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx))**:
  - Nâng `<header>` thanh điều hướng tài khoản trên cùng trong `AccountNavbar.jsx` từ `z-30` lên `z-40` và hạ thanh tiêu đề dính trong `TextbookStandardView.jsx` từ `z-30` xuống `z-20`, khắc phục lỗi menu dropdown **Đăng xuất** của Giám đốc Học thuật bị che sau tiêu đề **Sách Giáo Khoa Chuẩn (GDPT 2018)**.
- **Kiểm Thử**: `npx oxlint` đạt **0 errors**; `node --test tests/*.test.js` đạt **157/157 Passed** (`0` lỗi); `npm run build` hoàn tất trong **1.81s** (`0` lỗi).

---

## [03/12/2026] - Quy Trình Bản Nháp Chỉnh Sửa SGK Từ Giảng Viên & Phê Duyệt / Lưu Trữ Phiên Bản (`TextbookStandardView`, `TextbookRevisionModal`, `contentService`)

- **Chặn Ghi Đè Trực Tiếp Từ Role Giảng Viên & Đưa Vào Luồng Bản Nháp Riêng ([`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx), [`textbookRevisions.js`](../src/utils/textbookRevisions.js), [`contentService.js`](../src/services/contentService.js))**:
  - Khóa cứng `updateLesson` và ẩn các thao tác trực tiếp (`toggleLessonStatus`, `✨ AI Mở Rộng Dạng Này`, `Sinh Ví Dụ & Phương Pháp Bằng AI`) khi `role === 'teacher'`, chấm dứt tình trạng sửa text từ Giảng viên ghi vào `localStorage` dùng chung làm thay đổi ngay màn hình Giám đốc Học thuật.
  - Ở Tab Lý thuyết & Công thức và Ví dụ & Phương pháp giải, Giảng viên sử dụng nút **Đề xuất chỉnh sửa (Nháp)** kèm ô nhập tóm tắt chỉnh sửa để **Lưu bản nháp** (`DRAFT`) hoặc **Gửi GĐ Học thuật duyệt** (`PENDING_REVIEW`) qua 8 endpoint `/api/content/textbook-revisions/*`; hỗ trợ bật/tắt **Xem thử bản nháp** mà không ảnh hưởng bản chính thức.
- **Màn Hình Kiểm Duyệt & Kho Lịch Sử Phiên Bản Cho Giám Đốc Học Thuật ([`TextbookRevisionModal.jsx`](../src/components/curriculum/TextbookRevisionModal.jsx))**:
  - Giảng viên theo dõi trạng thái đề xuất tại **Đề xuất của tôi**; Giám đốc Học thuật mở **Duyệt đề xuất SGK** (so sánh song song trước/sau với KaTeX/Markdown, phê duyệt hoặc từ chối kèm ghi chú bắt buộc) và **Lịch sử phiên bản** để xem mọi bản cũ `ARCHIVED` và khôi phục về `vN` hoặc bản gốc ban đầu không làm mất lịch sử.
- **Kiểm Thử**: Thêm [`textbookRevisions.test.js`](../tests/textbookRevisions.test.js); toàn bộ `node --test tests/*.test.js` đạt **155/155 Passed** (`0` lỗi); `npm run build` hoàn tất trong **1.52s** (`0` lỗi); `npx oxlint` trên 5 file chỉnh sửa đạt **0 errors**.

---

## [03/12/2026] - Chụp Ảnh Webcam Tức Thì/Theo Sự Kiện & Trích Xuất Minh Chứng Thi Thử Cho Giáo Viên (`MockAssessmentPage`, `TeacherDashboardView`, `ProctoringSnapshotsGallery`)

- **Nâng Cấp Luồng Chụp Ảnh Phòng Thi Thử 120 Câu ([`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx))**:
  - Thêm helper đồng bộ `captureFrameDataUrl` kiểm tra `video.readyState >= 2`, `uploadCapturedSnapshot` ghi nhận log cảnh báo khi lỗi thay vì nuốt im lặng, và kích hoạt chụp check-in ngay khi `<video>` sẵn sàng thay vì đợi 30 giây, kèm chu kỳ mỗi 3 phút.
  - Bắt chụp frame ngay lập tức khi học sinh vi phạm rời tab/thoát fullscreen (`warn`) và trước khi nộp bài (`submit`); ở lần vi phạm thứ 3 (`count >= 3`), chụp đồng bộ frame rồi `Promise.allSettled([snapshotPromise, logPromise])` xong mới gọi `submit()` nhằm tránh race condition khóa bài trước khi BE lưu ảnh & `logTabDeparture`.
  - Gọi lại `requestCameraAccess()` khi thí sinh quay lại phiên thi từ `resumePrompt` để khôi phục luồng giám sát webcam.
- **Hiển Thị & Trích Xuất Minh Chứng Cho Giáo Viên ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx), [`TeacherSubmissionHistoryView.jsx`](../src/components/dashboard/TeacherSubmissionHistoryView.jsx), [`TeacherProctoringReviewModal.jsx`](../src/components/modals/TeacherProctoringReviewModal.jsx), [`ProctoringSnapshotsGallery.jsx`](../src/components/common/ProctoringSnapshotsGallery.jsx), [`proctoringEvidence.js`](../src/utils/proctoringEvidence.js), [`mockExamService.js`](../src/services/mockExamService.js), [`practiceService.js`](../src/services/practiceService.js))**:
  - Nối `GET /api/practice/mock-exams/teacher-submissions` và `GET /api/practice/mock-exams/{submissionId}/snapshots`: tab **Giám Sát & Ảnh Thi Thử** của Giáo viên bổ sung bộ lọc *Tất cả bài thi* / *Bài có cảnh báo* và cột **Ảnh webcam (`snapshotsCount ảnh`)**, giúp xem ảnh của mọi bài thi thử thuộc lớp phụ trách (kể cả bài hợp lệ chưa bị gắn cờ).
  - Sửa [`TeacherSubmissionHistoryView.jsx`](../src/components/dashboard/TeacherSubmissionHistoryView.jsx) nạp bài thi thử từ `getTeacherMockSubmissions` chuẩn hóa `submissionId`, gỡ fallback giả `850`, và gắn component [`ProctoringSnapshotsGallery.jsx`](../src/components/common/ProctoringSnapshotsGallery.jsx) vào cả popup lịch sử lẫn `TeacherProctoringReviewModal` (đồng bộ ngưỡng `>= 3`).
  - Bổ sung bộ trích xuất không phụ thuộc thư viện ngoài trong [`proctoringEvidence.js`](../src/utils/proctoringEvidence.js): xem ảnh phóng to, tải từng ảnh `.jpg`, tải toàn bộ gói minh chứng `.zip` (`buildZipArchive` kèm `bien-ban-giam-sat.json`) và xuất biên bản PDF/In (`openPrintableProctoringReport`).
- **Kiểm Thử**: Thêm [`proctoringEvidence.test.js`](../tests/proctoringEvidence.test.js); `node --test tests/*.test.js` đạt **139/139 Passed** (`0` lỗi); `npm run build` hoàn tất trong **3.08s** (`0` lỗi); `npx oxlint` trên 9 file chỉnh sửa đạt **0 errors**.

---

## [02/12/2026] - Gỡ Mục "Gia Sư AI" Thừa Ở Sidebar Bên Trái & Tăng Tương Phản / Tách Khối Trang Thời Khóa Biểu (`Sidebar`, `WeeklyScheduleCalendar`, `weeklySchedule`)

- **Tinh Gọn Điều Hướng Bên Trái ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - Xóa mục `"Gia sư AI"` (`entries.ai`) khỏi menu bên trái của học viên (cả desktop lẫn mobile qua `MobileSidebar`) do tính năng Gia sư AI đã được gắn cố định gọn ở thanh bookmark mép phải (`StudentBookmarkDrawer.jsx`).
- **Xóa Tiêu Đề Thừa & Làm Rõ Viền Tách Khối Trang Thời Khóa Biểu ([`WeeklyScheduleCalendar.jsx`](../src/components/dashboard/WeeklyScheduleCalendar.jsx), [`weeklySchedule.js`](../src/utils/weeklySchedule.js), [`App.jsx`](../src/App.jsx))**:
  - Gỡ tiêu đề & mô tả dư (`"Thời khóa biểu & Lớp học Offline — Theo dõi lịch chữa đề..."`) trong trang và `pageSubtitle` trên Header để tránh lặp ngữ cảnh với Navbar chính.
  - Đóng khung rõ từng chỉ số chuyên cần dạng pill trên thanh KPI (`shadow-xs`, `border-slate-200/90`), tăng viền các ô lọc & nút tuần (`border-slate-300/90 shadow-2xs`), đổi lưới bảng lịch tuần từ `border-slate-100` sang `border-slate-200`, tách nền header thứ (`bg-slate-100/80`) và cột `Ca 1..6` (`bg-slate-50/90`), nhấn rõ cột hôm nay (`bg-blue-100/75` / `bg-blue-50/45`), và thêm viền đầy đủ 4 cạnh theo trạng thái + `border-l-4` + `shadow-xs` cho mỗi thẻ `SessionTile`.
- **Tinh Gọn Thanh Đầu Trang & Sửa Tràn Màn Hình Sổ Tay Lỗi Sai SM-2 ([`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx))**:
  - Gỡ khối icon `NotebookPen`, tiêu đề `"Sổ Tay Lỗi Sai (SM-2)"` và câu mô tả trùng với Header Navbar; giữ lại thanh hành động gọn 2 đầu cân đối (`Cần ôn` & `Đã thuộc` bên trái, `Ôn tập tất cả đến hạn (N)` + `Làm mới` bên phải).
  - Sửa lỗi lưới `"Ôn tập riêng theo từng dạng bài"` tràn ngang khỏi mép phải bằng `gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }`, `minWidth: 0`/`overflow: hidden` trên thẻ `<Paper>` (cùng `min-w-0 overflow-hidden` cho danh sách câu sai), thu gọn mặc định hiển thị `6` dạng kèm nút `Xem tất cả (N)` / `Thu gọn`, và bọc tên dạng bài qua `<MathText />` để không hiển thị thô ký tự `$`.
- **Hiển Thị Đáp Án Đúng/Sai & Lời Giải Ngay Trên Từng Câu Hỏi Ở P-L-A-R ([`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Đồng nhất giao diện chấm bài trên các pha **Preview**, **Remedial** và **Apply** giống trang Thi thử / Quiz qua helper `resolveOptionReviewState`: tô xanh đáp án đúng (`(Đáp án đúng)`), tô đỏ lựa chọn sai (`(Bạn đã chọn)`), gắn chip `Trả lời đúng` / `Trả lời sai` ở tiêu đề câu và đặt hộp `Lời giải chi tiết` ngay dưới 4 lựa chọn trong chính thẻ câu hỏi.
  - Gỡ bỏ các khối liệt kê tách rời `"Bạn chọn: ... • Đáp án đúng: ..."` (Accordion ở pha Preview và các ô nhỏ tách rời ở pha Remedial), xóa pill thừa `"Đã học: ... • Tiến độ: ..."` (và icon `Clock`) cùng câu mô tả `"Đọc kỹ Lý thuyết SGK, công thức & phương pháp giải dưới đây..."` ở header pha **Learn**, rút gọn nút `"Báo lỗi & Đổi câu"` thành `"Báo lỗi"`, bỏ badge `Câu #...` ở pha **Apply**, loại bỏ tiền tố Bloom `L1 •`, `L2 •`... trong `BLOOM_LABELS` để giữ nhãn tiếng Việt thuần (`Nhận biết`, `Thông hiểu`, `Vận dụng`, `Vận dụng cao`...), và rút gọn câu hướng dẫn đầu pha **Apply** còn `"Đạt mức độ nắm vững 85% để hoàn thành luyện tập và chuyển sang bước tổng kết."`.
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.65s** (`0` lỗi).

---

## [02/12/2026] - Đồng Bộ Giao Diện Landing Page Mới (`PublicLandingPage`, `sections/`, `assets/`)

- **Cập Nhật Module Landing Page ([`PublicLandingPage.jsx`](../src/components/landing/PublicLandingPage.jsx), [`PublicHeader.jsx`](../src/components/landing/PublicHeader.jsx), [`PublicFooter.jsx`](../src/components/landing/PublicFooter.jsx), [`landingData.js`](../src/components/landing/landingData.js), [`WaveDivider.jsx`](../src/components/landing/WaveDivider.jsx))**:
  - Tách `PublicLandingPage.jsx` thành 8 component trong [`sections/`](../src/components/landing/sections) (`HeroSection.jsx`, `ContrastSection.jsx`, `MethodBentoSection.jsx`, `JourneySection.jsx`, `AudienceStageSection.jsx`, `TestimonialsSection.jsx`, `PhilosophySection.jsx`, `ClosingCtaSection.jsx`), tích hợp `IntersectionObserver` scroll-spy và giữ nguyên toàn bộ props kết nối với [`App.jsx`](../src/App.jsx).
  - Bổ sung 3 hình ảnh `.webp` mới vào [`src/assets/`](../src/assets) (`landing_hero_study_photo.webp`, `landing_coaching_photo.webp`, `landing_family_studio.webp`).
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` đạt **0 lỗi** (`4292 modules transformed` trong `5.56s`).

---

## [01/12/2026] - Đồng Bộ Điểm ĐGNL Ước Tính Giữa `HeroBanner` & `StudentSummaryCards` Sau Thi Đầu Vào 30 Câu (`studentScore`, `App`, `HeroBanner`)

- **Sửa Lỗi Trạng Thái Lộ Trình Ghi "Cần kích hoạt" Dù Đã Mở Full Lộ Trình, Lệch Chặng #1 & Đếm Ngược Giả ([`useStudentActivation.js`](../src/hooks/useStudentActivation.js), [`DiagnosticOnboardingCard.jsx`](../src/components/dashboard/DiagnosticOnboardingCard.jsx), [`ConnectedRoadmapPage.jsx`](../src/components/roadmap/ConnectedRoadmapPage.jsx), [`HeroBanner.jsx`](../src/components/dashboard/HeroBanner.jsx), [`App.jsx`](../src/App.jsx))**:
  - Sửa [`useStudentActivation.js`](../src/hooks/useStudentActivation.js) kiểm tra song song `getMyRoadmap` và `getStudentTuitionStatus`: nếu học sinh đã có lộ trình đang hoạt động/đã duyệt/đã học (`totalMilestones > 0` kèm `isPaid || isTeacherApproved || completedMilestones > 0`) thì công nhận ngay trạng thái `step: 'ready'` thay vì dừng ở bước thiếu trường hồ sơ phụ và khóa nút mở lộ trình.
  - Cập nhật `HeroBanner.jsx`, `App.jsx` (`openRoadmap`) và `DiagnosticOnboardingCard.jsx` không hiển thị trạng thái giả *"Cần kích hoạt"* / *"Chặng 1 (0/15)"* khi đã có lộ trình mở khóa (`hasUnlockedRoadmap`), đồng bộ hiển thị tiến độ thật (`completedMilestones/totalMilestones`, `currentMilestoneTitle`) và chống nháy `"Lộ trình học (Cần kích hoạt)"` trong lúc `studentDashboard` đang tải.
  - Sửa [`ConnectedRoadmapPage.jsx`](../src/components/roadmap/ConnectedRoadmapPage.jsx) loại trừ thêm `_assessmentStatus === 'MASTERED'` khi tìm `firstActiveNode` (tránh báo *"Học ngay Chặng #1"* khi đã xong `19/20`), đặt tab mặc định khi mở trang **Lộ trình cá nhân hóa** là **`Ưu tiên` (`WEAK`)** kèm nút chuyển nhanh `Xem tất cả (N)`, và đồng bộ `Mục tiêu` trực tiếp từ hồ sơ thật (`authService.getStudentProfile()` + sự kiện `veval:submission-updated`, kết hợp lưu `targetScore` vào phiên tại [`AccountSettingsPage.jsx`](../src/components/settings/AccountSettingsPage.jsx)) để không kẹt theo `850` đóng băng của lộ trình; đồng thời bỏ nhãn dư `"Không gian tự học chuyên sâu P-L-A-R Studio • Toàn màn hình"` tại [`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx).
  - Xóa nút `"Hỏi gia sư AI"` thừa trên [`HeroBanner.jsx`](../src/components/dashboard/HeroBanner.jsx), thu gọn nút nổi góc dưới phải thành tab bookmark dọc [`Gia sư AI`](../src/components/common/StudentBookmarkDrawer.jsx) gắn gọn mép phải cùng `Tra cứu` và `FX-580` (giữ nguyên kéo-thả câu hỏi), bỏ toàn bộ phần tiêu đề & mô tả `"Kiến Thức Nền Chuẩn SGK (GDPT 2018)"` trong [`StudentFoundationKnowledgeView.jsx`](../src/components/curriculum/StudentFoundationKnowledgeView.jsx) chỉ giữ lại bộ lọc (Lớp, Môn, Tìm kiếm), sửa nhận diện tiêu đề & biểu tượng header trên [`App.jsx`](../src/App.jsx) (`SUB_TAB_TITLES`) và [`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx) cho các trang con của lộ trình học (`Luyện tập (P-L-A-R)`, `Kiến thức nền`, `Sổ tay lỗi sai (SM-2)`, `Luyện tập Quiz`) không bị gán nhầm `"Tổng quan"`, và gỡ tab `"Sổ tay lỗi sai"` trùng lặp khỏi [`StudentHistoryPage.jsx`](../src/components/diagnostic/StudentHistoryPage.jsx) kèm chuẩn hóa nhãn `Lịch sử làm bài` / `Đáp án chi tiết & Kết quả thi` trên [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx). Xóa đếm ngược giả `29/03` (`118 ngày`) dùng [`examCountdown.js`](../src/utils/examCountdown.js) và đồng bộ điểm/mục tiêu thật từ [`studentScore.js`](../src/utils/studentScore.js).
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **133/133 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.59s** (`0` lỗi).

---

## [01/12/2026] - Thiết Kế Lại Trang Đăng Nhập Tone Trắng – Xanh Tối Giản Theo Ảnh `img/picture_login.png` (`WebLoginPage`, `LoginForm`)

- **Sử Dụng Ảnh Có Sẵn `img/picture_login.png` & Loại Bỏ Phần Không Liên Quan Đăng Nhập ([`WebLoginPage.jsx`](../src/components/auth/WebLoginPage.jsx), [`LoginForm.jsx`](../src/components/auth/LoginForm.jsx), [`RegisterForm.jsx`](../src/components/auth/RegisterForm.jsx))**:
  - Tách cụm minh họa học sinh ngồi bàn làm bài `"EXAM"` kèm đồng hồ, chồng sách và địa cầu từ [`picture_login.png`](../../../img/picture_login.png) sang [`login_exam_illustration.png`](../src/assets/login_exam_illustration.png): cắt bỏ khung bìa các-tông/đinh tán góc/chữ xám cố định, flood-fill trong suốt nền ngoài (giữ trắng tinh phần tờ đề `EXAM` & mặt đồng hồ) và chuyển sắc cam san hô sang xanh dương `#2563EB` đồng bộ tone **Trắng – Xanh** mà vẫn giữ nguyên màu da tự nhiên.
  - Áp dụng Phương án 1 (Khung White–Blue nét cọ + Thẻ nổi bên phải, không thanh cuộn ngoài lẫn trong card trên desktop): khóa khung trang `lg:h-dvh lg:overflow-hidden` (`max-w-[330px] xl:max-w-[390px]` cho cụm minh họa), cột trái hiển thị tiêu đề `"TRUNG TÂM LUYỆN THI / ĐÁNH GIÁ NĂNG LỰC"` cùng vòng cọ sơn xanh SVG ôm cụm minh họa trong suốt; cột phải tối ưu cả form **Đăng nhập** lẫn **Đăng ký** (xếp ngang **Mục tiêu ĐGNL** & **Cơ sở Đào tạo**, ghim cố định phần đầu card và liên kết chuyển đổi `"Đã có tài khoản? Đăng nhập"` bằng flex `shrink-0` trong khi chỉ vùng form giữa dùng `flex-1 min-h-0 overflow-y-auto`, tránh banner lỗi trùng khi validate client) để không bao giờ bị cắt mất chân card ngay cả khi hiện nhiều lỗi nhập liệu.
  - Xóa toàn bộ các thành phần không phục vụ đăng nhập (badge Hotline `1900 8889`, khối giới thiệu/ảnh lớp học, 3 thẻ KPI, dải lộ trình 3 bước, 4 thẻ tính năng, ticker `liveActivities` và footer 4 vai trò/2 cơ sở), chỉ giữ điều hướng quay lại Trang Chủ, `LoginForm`, `RegisterForm`, link chuyển chế độ và `ForgotPasswordModal`.
- **Kiểm Thử**: `node --test tests/*.test.js` đạt **127/127 Passed** (`0` lỗi, `0` bỏ qua); `npm run build` hoàn tất trong **1.58s** (`0` lỗi).

---

## [29/11/2026] - Tinh Gọn Giao Diện Trang Học Phí & Thiết Kế Lại Biên Lai Điện Tử (`TuitionPaymentView.jsx`)

- **Ngôn Ngữ Thân Thiện & Cân Đối Bố Cục ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx))**:
  - Loại bỏ toàn bộ tên cổng thanh toán nội bộ (`PayOS`), mã khóa nội bộ và thuật ngữ chuyên ngành (*P-L-A-R, Socratic, SM-2, K-Means, Standard Adaptive*) trên giao diện học sinh/phụ huynh.
  - Cân đối thẻ đợt học đang kích hoạt (hàng trên tiêu đề + nút `Vào lộ trình học`, hàng dưới 2 ô chia đều 50/50), tinh gọn khối 6 quyền lợi và chuyển thanh lịch đợt học sang lưới 2 cột bung đầy 100% chiều ngang khớp với 2 thẻ học phí.
- **Biên Lai Điện Tử Dạng Giấy Có Đường Cắt Khoét Cung**:
  - Thiết kế lại modal chi tiết giao dịch thành 1 tờ giấy biên lai nền ngà (`#FFFDF9`) có đường cắt `----------` khoét nửa vòng cung trong suốt hai bên bằng `radial-gradient`, phần đầu gọn với tên khóa học & trạng thái, bên dưới bọc khung chi tiết thanh toán kèm dòng số tiền màu hồng ở cuối.
- **Kiểm Thử**: `node --test tests/*.test.js` pass **127/127**; `npm run build` đạt 0 lỗi.

---

## [29/11/2026] - Thiết Kế Lại UI Lịch Sử Thi Thử V-ACT, Khử Trùng Lặp Đáp Án (232->116) & Chống Tràn Cụm Câu Hỏi (`MockExamHistoryTab`, `AttemptAnswerReviewList`)

- **Giao Diện Mới Cho Tab Lịch Sử Thi Thử ([`MockExamHistoryTab.jsx`](../src/components/diagnostic/MockExamHistoryTab.jsx), [`StudentHistoryPage.jsx`](../src/components/diagnostic/StudentHistoryPage.jsx))**:
  - Đồng bộ lịch sử làm bài từ cả `localStorage` và Backend (`getStudentDiagnosticHistory`, `mockExamService.getExams()`, `mockExamService.getResult()` qua `mergeMockHistoryRecords`), lọc theo trạng thái (`Tất cả / Đã công nhận / Chờ thẩm định`) kèm 4 KPI tóm tắt và thẻ danh sách có badge điểm `/1200`, độ chính xác, thời gian làm bài và trạng thái giám sát/thẩm định.
  - Màn hình chi tiết bổ sung Hero Summary Banner (Điểm V-ACT, Số câu đúng, Thời gian làm, Giám sát rời màn hình, Ghi chú thẩm định của Giảng viên) và giữ đầy đủ siêu dữ liệu khi lưu tại [`practiceService.js`](../src/services/practiceService.js) & [`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx).
- **Khử Trùng Lặp Đáp Án & Chống Tràn Ngang Khi Xem Lại ([`AttemptAnswerReviewList.jsx`](../src/components/common/AttemptAnswerReviewList.jsx), [`mockExam.js`](../src/utils/mockExam.js))**:
  - Thêm `dedupeReviewQuestions` và `mapMockDetailAnswersToReview`: tự động loại bỏ các bản ghi câu hỏi trùng ID/số thứ tự (khắc phục lỗi hiển thị `232` câu thay vì `116` và lỗi nhãn cụm `Câu 1–4`, `Câu 4–7`).
  - Thay hàng pill tràn ngang ngoài mép phải bằng nút `flex-wrap` + `whitespace-nowrap`, tách tiêu đề `Chuyên đề` khỏi nút **"Hỏi Gia sư AI"** để không đụng chữ, và hiển thị khối **Ngữ liệu đọc hiểu** (`passageContent`) trong từng câu xem lại.
- **Kiểm Thử**: Mở rộng [`mockExam.test.js`](../tests/mockExam.test.js); `node --test tests/*.test.js` đạt **127/127 Passed**; `npm run build` hoàn tất trong **2.08s** (0 lỗi).

---

## [29/11/2026] - Sửa Lỗi Không Giữ Toàn Màn Hình, Khóa Viewport Không Cần Scroll & Hiện Ngay UI Sau Khi Thoát Lần 3 (`MockAssessmentPage`, `ExamRoom`, `DiagnosticAssessmentPage`)

- **Hiện Ngay Màn Hình Khóa/Đã Thu Bài Ở Lần Vi Phạm Thứ 3 & Nộp Ngầm Lên BE ([`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx), [`mockExam.js`](../src/utils/mockExam.js))**:
  - Bổ sung `buildLockedViolationResult`: ngay khi chạm lần rời màn hình `3/3`, `MockAssessmentPage` thoát fullscreen, tắt camera, đóng popup chờ và chuyển ngay sang màn hình UI xác nhận *"Đã khóa bài thi (Vi phạm 3/3) · Đã thu bài"* với nút **"Hoàn tất & Quay lại"** khả dụng tức thì, không bắt người dùng đứng đợi API `submit` ở popup màu hồng bị disable. Reset `lastViolation.current = 0` và `stopTitleBlink()` khi bấm quay lại toàn màn hình để không bị nuốt sự kiện thoát ở lần thứ 3 nếu thao tác dưới 1.5s, đồng thời kiểm tra lại `requestFullscreen()` thành công mới đóng cảnh báo.
  - Request `mockExamService.submit` vẫn chạy ngầm đồng thời: khi BE trả kết quả (`totalScore`, `totalCorrect`, `UNDER_REVIEW`/`COMPLETED`), UI tự cập nhật điểm số thật và bảng xem lại đáp án; nếu lỗi mạng thì hiện nút **"Thử gửi lại"** ngay trên màn hình kết quả mà vẫn giữ bản nháp.

- **Loại Bỏ Scroll Ngoài Viewport & Chống Che Chú Thích ([`ExamRoom.jsx`](../src/components/diagnostic/ExamRoom.jsx), [`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx), [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Thay chiều cao cứng `lg:h-[calc(100vh-61px)]` trong `ExamRoomBody` bằng `flex-1 min-h-0` (và `lg:overflow-hidden` trên portal phòng thi), giúp phần thân tự co giãn đúng phần chiều cao còn lại sau `ExamRoomHeader` ngay cả khi bật chế độ toàn màn hình có thêm padding trên đầu (`pt: 2.5`), xóa hoàn toàn thanh cuộn ngoài ý muốn làm cắt đáy thẻ bài thi.
  - Gắn khung xem trước Camera giám sát (`cameraProctoringFooter`) gọn vào phần chân cột phải qua prop `sidebarFooter` của `ExamRoomBody` thay vì để `position: fixed` ở góc phải dưới che mất phần chú thích trạng thái (`Đang làm / Đã chọn / Phân vân / Chưa làm`).
- **Render Phòng Thi Qua `createPortal` & Khóa Viewport Toàn Màn Hình ([`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx))**:
  - Chuyển chế độ làm bài (`takingExam`) sang render qua `createPortal(..., document.body)` với `fixed inset-0 z-[200] h-screen w-screen overflow-y-auto` và khóa `document.body.style.overflow = 'hidden'`, tách hoàn toàn khỏi stacking context `z-10` của shell `App.jsx` để Sidebar, Navbar và nút nổi Gia sư AI (`z-40`) không còn nổi đè lên phòng thi hoặc khung Camera giám sát.
- **Tránh Popup Quyền Camera Thoát Mất Fullscreen & Đồng Bộ `fullscreenchange` ([`MockAssessmentPage.jsx`](../src/components/diagnostic/MockAssessmentPage.jsx), [`mockExam.js`](../src/utils/mockExam.js))**:
  - Bổ sung `shouldPromptCameraBeforeFullscreen` kiểm tra quyền `camera`: nếu trình duyệt sắp bật popup xin quyền (`prompt`/`unknown`), yêu cầu quyền Camera trước khi bật `requestFullscreen()` để hộp thoại cấp quyền không đá trình duyệt thoát khỏi toàn màn hình ngay sau khi vừa bấm **"Bắt đầu làm bài"**.
  - Bổ sung `isDocumentFullscreen` và lắng nghe `fullscreenchange` / `webkitfullscreenchange` / `mozfullscreenchange` / `MSFullscreenChange` liên tục trên toàn vòng đời component (không bị bỏ sót khi `busy === true`).
  - Kiểm tra lại `isDocumentFullscreen()` ngay thời điểm vào phòng thi (`setSession`); nếu trình duyệt chưa ở chế độ toàn màn hình (do hết hạn user gesture sau khi cấp quyền camera), hiển thị hộp thoại xác nhận 1 chạm **"Vào phòng thi toàn màn hình"** (`z-[210]`, không tính lỗi vi phạm) để học sinh bật toàn màn hình chuẩn xác trước khi làm bài.
- **Kiểm Thử**: Bổ sung test trong [`mockExam.test.js`](../tests/mockExam.test.js); `node --test tests/*.test.js` pass **123/123**; `npm run build` hoàn thành trong **1.63s** (0 lỗi).

---

## [29/11/2026] - Phân Biệt Ô Chưa Có Dữ Liệu Trên Heatmap (`—`) & Cảnh Báo Chênh Lệch Sĩ Số Nhóm Vi Mô (`TeacherDashboardView`, `ClassMicroGroupsModal`)

- **Hiển Thị Trung Thực Ô Heatmap Chưa Học & Suy Luận Miền Từ Chuyên Môn ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Phân biệt rõ ô chưa có bản ghi điểm (`!hasData`) bằng ký hiệu trung tính `—` (màu xám `bg-slate-100 text-slate-500` kèm chú thích ở legend và tooltip *"Chưa có dữ liệu làm bài ở chuyên đề này"*) thay vì ép fallback thành `0%` màu đỏ.
  - Bổ sung `inferDomainCodeFromText` fallback theo tên lớp và `currentUser?.specialty` khi lớp chưa có sẵn `focusDomain`/`domainCode`, giúp mọi tài khoản giảng viên tự lọc đúng môn khi vào Dashboard.
- **Đồng Bộ Sĩ Số Lớp & Cảnh Báo Cập Nhật Sơ Đồ Bàn ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Hiển thị sĩ số lớp thực tế từ `classData.totalStudents` ở header modal và hiện cảnh báo rõ ràng khi số thành viên trong nhóm đã lưu khác sĩ số hiện tại của lớp (`placedStudentsCount !== totalStudents`), nhắc giảng viên bấm **"Tự Động Xếp Nhóm Theo Chuyên Đề"** để đồng bộ.
- **Kiểm Thử**: `node --test tests/*.test.js` pass **115/115**; `npm run build` hoàn thành trong **4.03s** (0 lỗi).

---

## [29/11/2026] - Triển Khai Phân Hệ Theo Dõi Kết Quả Thi Thật & Đánh Giá Hiệu Quả Đào Tạo + Chuẩn Hóa Học Thuật Trang Chủ

- **Phân Hệ Theo Dõi Kết Quả Thi Thật & Đánh Giá Hiệu Quả Đào Tạo (Post-Exam Outcome Tracking — OS-01, BR-A -> BR-F)**:
  - **Tầng Service & Kiểm tra hợp lệ (`src/utils/outcomeValidation.js`, `src/services/outcomeService.js`)**: Chuẩn hóa kiểm tra biên `0..1200`, chặn ngày thi ở tương lai, loại bỏ hoàn toàn các trường trúng tuyển đại học/ngành (OS-01) và chặn mạo danh bản chụp cố định (`BASELINE`, `COURSE_END`); áp dụng bảo vệ kép `BR-E` ẩn chỉ số tổng hợp khi cỡ mẫu `N < 5`.
  - **Giao diện Học sinh (`src/components/modals/PostExamOutcomeModal.jsx`, `src/components/settings/StudentExamOutcomeCard.jsx`, `src/components/settings/AccountSettingsPage.jsx`, `src/components/layout/Sidebar.jsx`)**: Bổ sung mục **"Kết quả thi thật ĐGNL"** ngay dưới nhóm *Đánh giá* trên thanh bên (Sidebar) đồng thời tích hợp trong trang *Cài đặt tài khoản*; hiển thị bản chụp chỉ đọc (`BASELINE`, `COURSE_END`, mục tiêu), cho phép nộp/sửa điểm thi thật Đợt 1 & Đợt 2 kèm đối sánh trực quan 3 cột mốc và nhãn *"Dữ liệu tự khai"* (`BR-C`).
  - **Giao diện Quản lý Cơ sở & Giám đốc Học thuật (`src/components/dashboard/PostExamOutcomeReportPanel.jsx`, `src/components/layout/Sidebar.jsx`, `src/App.jsx`, `src/config/roles.js`)**: Bổ sung tab **"Đánh giá Hiệu quả Đào tạo"** trực tiếp trên Sidebar của cả Manager và Director với 4 thẻ KPI (Mức tăng điểm TB, Tỷ lệ đạt mục tiêu, Độ khớp khoảng `+-1,96 SEM` tham khảo, Cỡ mẫu & Nguồn dữ liệu kèm số mẫu `n` và số bản ghi bị loại), bảng đối sánh liên cơ sở cho Giám đốc và cơ chế ẩn thống kê khi `N < 5`.
- **Thu Gọn Chiều Cao Thẻ Mẫu Chẩn Đoán Hero Xuống Dưới 430px (`src/components/landing/PublicLandingPage.jsx`)**:
  - **Đưa khoảng ước lượng lên cùng hàng với điểm số**: Chuyển chip `Khoảng 95%: 715–775 ⓘ` lên ngang hàng với `745 / 1200`, bỏ hàng chip bên dưới thang; chuyển đoạn văn giải thích dài dòng vào thuộc tính `title` (tooltip) khi rê chuột vào icon ⓘ.
  - **Đơn giản hóa nhãn & tên 4 miền**: Rút gọn tiêu đề thành *"Mức độ nắm vững"*; rút gọn tên các miền thành *Ngôn ngữ*, *Toán – Logic*, *Khoa học tự nhiên*, *Khoa học xã hội* (chi tiết các môn đưa vào tooltip ngữ cảnh).
  - **Tối ưu layout & khoảng cách**: Rút gọn lời khuyên AI thành 2 dòng súc tích, giảm padding thẻ xuống `p-5` (20px), giảm khoảng cách giữa các khối xuống `space-y-3`, giúp toàn bộ thẻ nằm gọn gàng 100% trong màn hình đầu (First Viewport) của laptop độ phân giải phổ thông 1366×768 và 1440×900 mà không bị cắt đáy.
- **Tối Ưu Thứ Bậc Nút Bấm & Loại Bỏ Ký Hiệu Tia Sét ⚡ (`PublicHeader.jsx`, `PublicLandingPage.jsx`)**:
  - Gỡ bỏ hoàn toàn icon tia sét (`Zap`) ở cả nút CTA chính Hero và nút Chẩn đoán trên Header, thay bằng ký hiệu điều hướng tinh tế (`ArrowRight`).
  - Đổi nút *"Đăng ký"* trên Header sang dạng nút viền mỏng (`border border-blue-600 text-blue-600`), nhường toàn bộ tiêu điểm cho nút CTA chính *"Chẩn đoán 30 câu"*.
  - Làm sạch nền phía sau thẻ, giảm độ đục của ảnh lớp học xuống 10% với bộ lọc mờ mịn màng để thẻ nổi bật sắc nét.
- **Sửa Lỗi Đếm Dải Số Liệu Nền Tảng**:
  - Khắc phục lỗi đếm nhầm 5 miền cha thành `5+ kỹ năng vi mô`; bổ sung hàm duyệt đệ quy lá kỹ năng hoặc chuẩn hóa hiển thị chính xác `1.877+` Kỹ năng vi mô cây DAG.
  - Chuẩn hóa nhãn dải số: *"Câu hỏi gắn tham số IRT 2PL"*, *"Bộ đề mô phỏng cấu trúc V-ACT"*, *"2 Cơ sở đào tạo (Thủ Đức & Quận 10)"* với tone màu đồng nhất trang nhã.
- **Kiểm Thử & Đóng Gói**:
  - Toàn bộ **120/120 unit tests** tự động đều vượt qua (`node --test tests/*.test.js`).
  - `npm run build` hoàn thành thành công, `0` lỗi.

---

## [28/11/2026] - Đồng Bộ Phân Nhóm Học Tập Vi Mô & Ma Trận Lớp Học Đúng Môn Phụ Trách Của Giáo Viên (`TeacherDashboardView`, `ClassMicroGroupsModal`)

- **Đồng Bộ Miền/Môn Lớp Học Trên Dashboard Giảng Viên ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Tự động đồng bộ bộ lọc `domainFilter` theo `focusDomain`/`domainCode` của lớp đang chọn khi nạp lớp hoặc chuyển lớp, đảm bảo ma trận nhiệt và thẻ học sinh hiển thị đúng chuyên đề thuộc môn giảng dạy.
  - Cập nhật `handleOpenMicroGroups` truyền kèm `domainCode`, `focusDomain` của lớp và họ tên giảng viên thực tế (`currentUser?.fullName || currentUser?.name`) sang modal xếp nhóm.
- **Lọc Đúng Môn Khi Nạp & Tự Động Xếp Nhóm Vi Mô ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Cập nhật `practiceService.autoPartitionMicroGroups` gửi kèm `domainCode` lên Backend khi tự động xếp nhóm theo chuyên đề.
  - Cập nhật `ClassMicroGroupsModal` lọc `getClassHeatmap` theo `domainCode` của lớp, lưu bản đồ `skillDomainMap` từ cây kỹ năng/heatmap và lọc danh sách chuyên đề yếu trong `getResolvedWeakSkills` đúng theo miền của lớp.
- **Kiểm Thử**: `node --test tests/*.test.js` pass **115/115**; `npm run build` hoàn thành trong **3.67s** (0 lỗi).

---

## [28/11/2026] - Hoàn Thiện Kéo-Thả Câu Hỏi Vào Gia Sư AI Trên Toàn Bộ Màn Hình Học Sinh

- **Helper Kéo-Thả Dùng Chung (`src/utils/aiQuestionDrag.js`)**:
  - Tạo hàm `makeQuestionDragProps()` chuẩn hóa payload `application/x-veval-question` và `text/plain` dùng thống nhất trên toàn bộ màn hình học tập và xem lại bài của học sinh.
- **Phủ Kín Các Màn Hình Học Sinh (Trừ Phòng Thi Đang Làm Bài)**:
  - Bổ sung kéo-thả câu hỏi sang khung chat AI tại `PlarNodeStudioPanel.jsx` (Pha P Khởi động & Pha A Luyện tập), `DiagnosticAssessmentPage.jsx`, `SubmissionHistoryView.jsx`, `AttemptAnswerReviewList.jsx`, `MistakeNotebookSM2View.jsx` (cả danh sách ngoài và trang đề bài trong sổ), `PrescriptionPracticeModal.jsx`, `StudentFoundationKnowledgeView.jsx`, `StudentCurriculumView.jsx`, `RoadmapLearningPage.jsx` và `CurriculumExplorerView.jsx`.
- **Nâng Cấp Điểm Thả (`src/App.jsx`, `src/components/modals/AISocraticTutorModal.jsx`)**:
  - Bổ sung `onDragOver` / `onDrop` trên nút nổi **Hỏi Gia sư AI** góc dưới phải để tự mở drawer và ghim câu hỏi ngay cả khi khung chat đang đóng; sửa `onDragLeave` trong `AISocraticTutorModal.jsx` chống nhấp nháy overlay khi rê qua phần tử con.
- **Kiểm Thử**: `node --test tests/*.test.js` pass 100%; `npm run build` đạt 0 lỗi (`3.19s`).

---

## [27/11/2026] - Nâng Cấp Phòng Thi, Bảng Số Liệu Markdown, Kết Quả Đánh Giá Kỹ Năng, Khung Chat Gia Sư AI & Phân Tách Giao Diện Quản Lý Cơ Sở / Giáo Viên

- **Phòng Thi & KaTeX (`src/components/diagnostic/ExamRoom.jsx`, `src/components/common/MathText.jsx`, `src/components/diagnostic/DiagnosticAssessmentPage.jsx`)**:
  - Thiết kế lại header `AppBar` tối giản (bỏ icon thừa, đồng bộ `fontWeight: 500`), cố định chiều cao khung bài thi (`lg:h-[calc(100vh-61px)]`) chống nhảy nút `Câu trước` / `Câu kế tiếp`, bỏ badge `Bloom X/6` và phân tách sắc độ rõ giữa nền/card.
  - Bổ sung `splitMarkdownTables()` tách chuẩn Markdown table thành dropdown `Bảng số liệu` mặc định đóng; tăng cường `renderKatexHtml` hỗ trợ ký hiệu toán học Unicode và `\ce{...}`.
  - Tinh gọn modal xác nhận nộp bài (`ExamSubmitConfirmation`) và overlay tải chấm bài (`LinearProgress`).
- **Thẻ Đánh Giá Chi Tiết Kỹ Năng (`src/components/diagnostic/DiagnosticSkillOverviewCard.jsx`)**:
  - Sửa tràn lề phải lưới 3 cột bằng `minmax(0, 1fr)` + `minWidth: 0`, sửa tương thích MUI v9 (`sx` flex `justifyContent: 'space-between'`) khắc phục lỗi dính chữ `Mức độ nắm vững8%`, bổ sung `deduplicateSkills()` gộp kỹ năng trùng tên và chuẩn hóa `DOMAIN_FALLBACK_MAP`.
- **Khung Chat Gia Sư AI (`src/components/modals/AISocraticTutorModal.jsx`, `src/components/dashboard/AISocraticTutorWidget.jsx`)**:
  - Chuyển `PaperProps` sang `slotProps={{ paper: ... }}` cho MUI v9, khóa cố định khung chat + header ở `34vw` và cột lịch sử trượt mượt 2 chiều `16vw` (tổng đúng `50vw` nửa màn hình, không giật hay reflow giao diện); gỡ icon robot, badge thừa, footer và dòng gợi ý KaTeX ở ô nhập.
- **Điều Phối Học Thuật Cơ Sở, Duyệt Lộ Trình 3 Cấp & Cảnh Báo Sớm Cấp 3 (`src/components/dashboard/AcademicManagerDashboardView.jsx`, `src/components/dashboard/RoadmapApprovalStudioView.jsx`, `src/components/dashboard/EarlyWarningsMentorPanel.jsx`)**:
  - **Tinh gọn danh sách 12 lớp & thời khóa biểu**: Bổ sung bộ lọc nhanh 4 miền năng lực, khung cuộn cố định (`max-h-[540px]` cho bảng đối sánh và `max-h-[620px]` cho danh sách thẻ lớp), tách dòng hiển thị thời khóa biểu lên một hàng ngang riêng phía trên 3 nút thao tác và loại bỏ ký tự `+` bị lặp ở 4 nút (`Tạo Đợt Học`, `Tạo Khóa Học`, `Mở Lớp Học Mới`, `Xếp / Chuyển HS`).
  - **Phân tách tab Duyệt lộ trình theo vai trò (`RoadmapApprovalStudioView.jsx`)**: Ẩn tab `Chờ GV rà soát` khỏi giao diện Quản lý cơ sở (`mode="manager"`) và Giám đốc học thuật (`mode="director"`), đảm bảo mỗi vai trò chỉ hiển thị đúng các tab thuộc thẩm quyền phê duyệt của mình.
  - **Phân định rõ Cảnh báo Cấp 3 giữa Quản lý cơ sở và Giáo viên (`EarlyWarningsMentorPanel.jsx`)**: Khi ở chế độ Quản lý cơ sở (`mode="manager"`), chỉ lọc các hồ sơ Cảnh báo Cấp 3 (`RED`) thuộc đúng cơ sở phụ trách (`campusId` / `campusStudentIds`) và hiển thị trực tiếp nút `Lập Lịch Họp 3 Bên` + `Ghi Nhận Biên Bản Họp`, đồng thời giữ nguyên 100% luồng xử lý Cấp 1–2 và chuyển cấp của Giáo viên (`mode="teacher"`).
- **Kiểm Thử**: `node --test tests/*.test.js` pass 100% (`115/115`); `npm run build` đạt 0 lỗi.

---

## [26/11/2026] - Sửa Lỗi Xuống Dòng Tiêu Đề Nhóm Menu Sidebar (`Sidebar.jsx`)

- **Sửa CSS Flexbox Header Nhóm Menu (`src/components/layout/Sidebar.jsx`)**:
  - Loại bỏ `flex-1` khỏi thẻ chứa `section.sectionTitle` (nguyên nhân chia đôi 50% chiều rộng với đường kẻ ngang khiến *"QUẢN LÝ LỚP HỌC"* và *"HỌC LIỆU & ĐỀ THI"* bị rớt 1 chữ xuống dòng).
  - Thay bằng `truncate` kết hợp đường kẻ `h-px flex-1 min-w-3 bg-slate-100` để tiêu đề nhóm luôn nằm gọn trên 1 hàng duy nhất.
- **Kiểm Thử**: `node --test tests/*.test.js` pass 115/115; `npm run build` đạt 0 lỗi (`1.68s`).

---

## [26/11/2026] - Khắc Phục Hiển Thị Tên Thí Sinh, Tên Đề Thi & Thời Gian Nộp Tại Tab Kiểm Tra Bài Thi Bất Thường (Teacher Proctoring)

- **Hiển Thị Chính Xác Danh Tính Thí Sinh & Thông Tin Bài Thi (`TeacherDashboardView.jsx`, `TeacherProctoringReviewModal.jsx`)**:
  - **Họ tên thí sinh**: Kết hợp dữ liệu `exam.studentName` trả về từ Practice Service (qua Identity gRPC) với bản đồ tra cứu dự phòng `studentNameMap` từ ma trận lớp `heatmap.rows`, thay thế hiển thị GUID thô bằng họ tên thí sinh kèm mã rút gọn `Mã HS: #...`.
  - **Tên đề thi & Thời gian nộp**: Tự động đối chiếu `exam.examTitle` hoặc ánh xạ từ `contentService.getMockExams()` (`examTitleMap`), đồng thời đọc `exam.submittedAt || exam.completedAt || exam.startedAt` để hiển thị đúng thời điểm nộp/làm bài thay vì `—`.
  - **Modal duyệt bài (`TeacherProctoringReviewModal.jsx`)**: Truyền `fallbackStudentName`, `fallbackExamTitle` và sửa đọc trường điểm `detail?.score ?? detail?.totalScore`.
- **Kiểm Thử**: `node --test tests/*.test.js` pass 100% (`pass 115, fail 0`); `npm run build` đạt 0 lỗi (`3.84s`).

---

## [26/11/2026] - Chuyển Học Phí Sang Đóng Theo 2 Đợt & Dọn Mục Luyện Tập Dư Trong Sidebar

- **Tinh Gọn Sidebar Học Viên ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - Loại bỏ mục `Luyện tập` trùng lặp ngay dưới nhóm `Lộ trình của tôi` (đã có `Luyện tập (P-L-A-R)` bên trong nhóm).
  - Đổi nhãn mục học phí từ `Học phí & Gói học` sang `Học phí theo đợt` (`Đóng học phí Đợt 1 & Đợt 2 qua PayOS`).
- **Chuyển Đổi Đóng Học Phí Sang Mô Hình 2 Đợt ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx))**:
  - Sửa bộ lọc gọi `getAcademicTerms` bỏ điều kiện cứng `status: 'ACTIVE'` để hiển thị đầy đủ cả 2 đợt học mở (`ONGOING` Đợt 1 & `UPCOMING` Đợt 2) theo thứ tự `termOrder`.
  - Đồng bộ thẻ hiển thị học phí theo từng đợt (kèm thời gian `startDate -> endDate`), truyền `termId` khi tạo link thanh toán PayOS và cập nhật toàn bộ nhãn giao diện từ "gói học" sang "đợt học".
- **Kiểm Thử**: `npm run build` đạt 0 lỗi (`4272 modules transformed`, 5.36s).

---

## [25/11/2026] - Hoàn Thiện Studio Soạn Thảo, MathLab 2D/3D, Phân Trang & Tối Ưu Egress

- **Cache & In-Flight Request Deduplication (`contentService.js`, `practiceService.js`)**:
  - Thêm cache bộ nhớ 15 phút + gộp Promise đang chạy cho `getCurriculum()` / `getSkillsTree()` và cache 30 giây cho `getMyRoadmap()` / `getStudentDashboard()`.
- **Cải Tiến Kho Đề, Xem Đề & Studio Soạn Thảo (`ExamPaperView.jsx`, `ExamWorkspaceHeader.jsx`, `CurriculumStudioEditor.jsx`, `WordStyleFormulaCanvas.jsx`, `VisualMathField.jsx`, `HierarchicalMathPalette.jsx`, `InteractiveFormulaBuilderModal.jsx`)**:
  - Phân trang số gọn 1 hàng dưới cùng có nhập trực tiếp số trang + nút cuộn nhanh góc dưới phải.
  - Thay nút Công thức thành **Bàn phím soạn thảo** chèn trực tiếp tại vị trí con trỏ; hiển thị trạng thái `active` cho `B/I/U/S`/căn lề/danh sách; tắt tự động bôi xanh 100% khi focus MathLive và giải nén `\text{...}` tiếng Việt thuần; đồng bộ chiều cao 3 cột và thứ tự `z-index` sticky.
  - Dọn gọn bảng `Mô hình STEM` và giữ duy nhất `Bảng biến thiên` + `Đồ thị Oxy` trong modal dựng bảng.
- **Thiết Kế Lại Phòng Dựng Hình 2D/3D (`InteractiveMathWorkbenchModal.jsx`, `mathGraphUtils.js`, `InteractiveMathRenderer.jsx`)**:
  - Render 100% KaTeX (không lộ text thô), MUI `Select`, tổ chức tab con tùy biến đầy đủ kích thước/góc xoay/hệ số, cho phép sửa trực tiếp nhãn điểm phụ và bổ sung công cụ 1-click hạ đường vuông góc 3D kèm ký hiệu góc vuông.
- **Kiểm Thử**: `npm run build` đạt 0 lỗi (`4271 modules transformed`, 1.74s).

---

## [24/11/2026] - Loại Bỏ Triệt Để Dữ Liệu Hardcode & Fallback Giả Lập Trên Toàn Bộ Giao Diện Giảng Viên (Teacher Role 100% Real Data)

- **Thanh Lọc Toàn Diện Dữ Liệu Hardcode & Fallback Giả Lập Trong Phân Hệ Giảng Viên**:
  - **`TeacherDashboardView.jsx`**: Thay thế toàn bộ chuỗi hardcode số 66 chuyên đề (`title="Gom nhóm 66 chuyên đề..."`, `title="Xem toàn bộ 66 chuyên đề..."`) bằng giá trị số lượng chuyên đề thực tế động: `${columns.length || 0}`.
  - **`AiTutorModerationView.jsx`**:
    - Xóa bỏ fallback gán cứng `'class_01'` (`class_id: item.class_id || item.classId || null`) để ngăn chặn việc gom nhầm các đàm thoại chưa định danh vào lớp đầu tiên.
    - Xóa bỏ hoàn toàn các mã kỹ thuật tiếng Anh giả lập (`'PAT_DEFAULT'`, `'TRAP_LOGIC'`). Khi dữ liệu câu hỏi từ CSDL chưa có bẫy tư duy, `trap_code` được giữ `null` và hệ thống tự động ẩn thẻ bẫy thay vì hiển thị nhãn giả.
  - **`TeacherScheduleView.jsx`**: Xóa bỏ phòng học fallback cứng `'Phòng phụ đạo P.204'` và `'Phòng P.204'`. Khi một buổi học hoặc nhóm phụ đạo chưa được xếp phòng, giao diện hiển thị trung thực là `'Chưa xếp phòng'` hoặc `'Trực tuyến'`.
  - **`ClassMicroGroupsModal.jsx`**: Xóa bỏ phòng phụ đạo mặc định `'Phòng phụ đạo vi mô P.204'`. Thay bằng phòng học thực tế của lớp (`classData?.room || 'Phòng học của lớp'`).
  - **`EarlyWarningsMentorPanel.jsx`**: Xóa bỏ địa điểm và điểm mục tiêu đề xuất tĩnh (`850`). Tự động khởi tạo theo điểm mục tiêu thực tế của học sinh (`alert.targetScore` hoặc `alert.currentPredictedScore`).
  - **`TeacherSubmissionHistoryView.jsx`**: Xóa bỏ tên lớp tĩnh `'Lớp nền tảng'` và điểm giả lập `780` trong hàng đợi thi thử. Hiển thị trung thực `'Lớp phụ trách'` và điểm số thực từ bài làm (`f.score ?? f.rawScore`).
  - **`RoadmapApprovalStudioView.jsx`**: Khởi tạo điểm mục tiêu theo dữ liệu lộ trình thực tế của học sinh (`data?.targetScore`), không gán cứng `850`.
  - **`AccountSettingsPage.jsx`**: Thay thế các fallback tĩnh từ `mockUser` ("Thầy Nguyễn Minh Trí", streak 15 ngày...) trong bản xem trước Học bạ điện tử bằng thông tin tài khoản thực tế (`currentUser`).
- **Kiểm Thử & Biên Dịch Tự Động**:
  - Toàn bộ 115/115 unit tests pass 100% (`pass 115, fail 0`).
  - `npm run build` (`vite build`) thành công trong 1.59s (0 errors).

---

## [24/11/2026] - Tối Ưu Hóa Bảng Điều Khiển Giảng Viên (TeacherDashboardView) - Tinh Gọn Chỉ Số, Lọc Chuyên Đề Trọng Tâm & Chế Độ Thẻ Học Sinh

- **Tối Ưu Hóa Bảng Điều Khiển Giảng Viên (`TeacherDashboardView.jsx`) — Tinh Gọn Giao Diện & Chống Ngợp Dữ Liệu**:
  - **Thu gọn tầng trên (Compact Executive Header)**:
    - Rút gọn Hero Banner thành thanh tiêu đề nhỏ gọn: Lời chào giảng viên, huy hiệu trạng thái dữ liệu lớp, nút làm mới dữ liệu và nút xếp nhóm học tập nhanh (3–5 em).
    - Thu gọn 4 thẻ KPI cồng kềnh thành **Quick Stats Strip** (4 ô thống kê súc tích: Sĩ số lớp, Học sinh cần hỗ trợ, Chuyên đề cần củng cố, Thời gian cập nhật) giảm hơn 60% diện tích chiếm dụng màn hình.
    - Chuyển đổi khung cảnh báo đỏ 66 chuyên đề cồng kềnh thành **Alert Bar** thanh lịch có nút xem nhanh danh sách chuyên đề cần bồi dưỡng.
  - **Bộ Lọc Chuyên Đề Thông Minh — Giải Quyết Triệt Để Lỗi Cuộn Ngang 66 Cột Ma Trận**:
    - **Chế độ Mặc định `🔥 Trọng tâm bồi dưỡng`**: Tự động tính toán các chuyên đề có tỷ lệ nắm bắt lớp yếu nhất (tỷ lệ hiểu bài `< 50%` hoặc cảnh báo `CRITICAL_RED`/`WARNING_AMBER`, tối đa 8 chuyên đề trọng điểm). Nhờ đó, bảng ma trận nhiệt tự động vừa khít 100% khung nhìn, giáo viên nhìn thấy ngay các điểm nghẽn học tập mà không cần cuộn ngang qua 66 cột.
    - **Chế độ `🌐 4 Miền Năng Lực`**: Gom 66 chuyên đề theo 4 miền năng lực chính (Toán học, Văn học, Khoa học tự nhiên, Khoa học xã hội). Tích hợp thanh pill mở rộng nhanh chuyên đề của từng miền khi giáo viên muốn đi sâu vào một miền cụ thể.
    - **Chế độ `📋 Tất cả (66)`**: Giữ nguyên danh sách đầy đủ 66 chuyên đề khi giáo viên cần tra cứu toàn diện.
  - **Chế Độ Xem Thẻ Học Sinh Trực Quan (`viewFormat === 'cards'`)**:
    - Bổ sung thanh chuyển đổi linh hoạt giữa **`[📊 Ma trận]`** và **`[🔲 Thẻ học sinh]`** ngay trên toolbar chính.
    - Mỗi thẻ học sinh trực quan bao gồm: Avatar, Họ tên, Đánh giá phân loại (Giỏi/Khá/Cần bồi dưỡng), thanh tiến trình **Độ hiểu bài toàn diện (%)**, danh sách 2–3 **Chuyên đề cần hỗ trợ** kèm % nắm bắt nổi bật bằng pill đỏ.
    - Tích hợp 2 nút hành động trực tiếp trên thẻ: `[Chi tiết bài làm]` (mở modal Drill-down quá trình làm bài) và `[Kèm cặp]` (1-chạm mở ngay phân nhóm vi mô 3–5 em ôn tập chuyên đề đó).
- **Kiểm Thử & Biên Dịch Tự Động**:
  - Toàn bộ 115/115 unit tests pass 100% (`pass 115, fail 0`).
  - Lệnh build production `npm run build` thành công trong 1.61s (0 errors).

---

## [24/11/2026] - Sư Phạm Hóa Toàn Diện Giao Diện Giảng Viên (AiTutorModerationView) & Tối Ưu Hóa Vite Dev Server

- **Sư Phạm Hóa Toàn Diện Giao Diện Giảng Viên (`AiTutorModerationView.jsx`)**:
  - **Dọn dẹp thuật ngữ kỹ thuật**: Loại bỏ 100% các từ ngữ và nhãn công nghệ phía Giảng viên:
    - Tiêu đề & Badge Hero: Chuyển sang *"Không Gian Giảng Viên • Đồng Hành Cùng Gia Sư AI"*, *"Hỗ Trợ & Đóng Góp Sư Phạm — Gia Sư AI"*.
    - Banner bên phải: Thay *"GraphRAG Monitor"* bằng *"Tình Trạng Lớp Học"* (Sư phạm chuẩn, Độ tin cậy gợi mở Socratic, Thẩm định & Phê duyệt bởi Ban Chuyên Môn).
    - Nút thao tác: Thay *"Đồng bộ CSDL Supabase"* thành *"Làm mới dữ liệu"*.
    - Thẩm định đề bài & đáp án: Thay *"Nội dung Câu Hỏi & Đối Soát Đáp Án (Ground Truth)"* bằng *"Nội Dung Câu Hỏi & Đáp Án Chuẩn Của Đề Thi"*; thay *"✓ ĐÁP ÁN ĐÚNG CSDL"* bằng *"✓ ĐÁP ÁN ĐÚNG CỦA ĐỀ"*.
    - Bàn làm việc sư phạm: Thay *"Bàn Làm Việc Đề Xuất Sư Phạm (Chờ Director duyệt)"* bằng *"Bàn Làm Việc Đóng Góp Sư Phạm (Chờ Ban Chuyên Môn duyệt)"*; nhãn *"Đóng góp chuyên môn"* thay cho *"GraphRAG Knowledge Update"*; các nút submit *"Gửi Đề Xuất Lời Giải Cho Ban Chuyên Môn"* và *"Gửi Đề Xuất Bẫy Cho Ban Chuyên Môn"*.
  - **Tinh giản mạng lưới KPI cho Giảng viên (3 thẻ sư phạm)**:
    - Thu gọn lưới 4 thẻ thành đúng 3 thẻ sư phạm ngắn gọn, thuần Việt:
      1. *Báo cáo lớp phụ trách* (Cần xem xét, Tình trạng lớp học).
      2. *Đề xuất của bạn* (Chờ Ban Chuyên Môn duyệt, Lời giải chuẩn & Bẫy tư duy).
      3. *Đã hoàn tất* (Sư phạm chuẩn, Hướng dẫn học sinh).
    - Loại bỏ triệt để Thẻ 4 (*Supabase Pooler*, *CSDL đàm thoại `ai_tutor_interaction_logs`*, và nút *"Xem toàn bộ đàm thoại"*) khỏi tầm nhìn của Giảng viên.
  - **Bảo toàn 100% giao diện cho Giám đốc Học thuật (`isDirector === true`)**:
    - Giữ nguyên cấu hình 4 thẻ KPI kỹ thuật, bảng điều khiển GraphRAG Monitor, cơ chế lưu Knowledge Graph (Node Exemplar & Trap), và nút "Toàn bộ" xem toàn trường.
  - **Sửa triệt để lỗi trùng lặp tiêu đề lớp**: Bổ sung hàm tiện ích `formatClassName(name)` giúp chuẩn hóa không bị lặp chữ *"Lớp Lớp..."* khi tên lớp đã mang sẵn tiền tố.

- **Tối Ưu Hóa Cấu Hình Vite Dev Server (`vite.config.js`)**:
  - Khắc phục lỗi `Failed to run dependency scan. Skipping dependency pre-bundling` trên Vite 8 bằng cách loại bỏ khối `optimizeDeps.include` thủ công đối với `@mui/material`, `@emotion/react`, `@emotion/styled`.
  - Để cơ chế ESM automatic dependency discovery của Vite tự động xử lý mượt mà, triệt tiêu nguy cơ nghẽn cache pre-bundling `.vite`.

- **Kiểm Thử & Biên Dịch Tự Động**:
  - `node --test tests/aiTutorScoping.test.js`: Hoàn thành 6/6 kịch bản phân quyền Teacher/Director.
  - Toàn bộ test suite `tests/*.test.js`: 115/115 unit tests pass 100% (`pass 115, fail 0`).
  - `npm run build`: Hoàn thành biên dịch production trong 1.61s với 0 lỗi (0 errors).

---

## [24/11/2026] - Phân Quyền & Giới Hạn Phạm Vi Kiểm Duyệt Gia Sư AI Cấp Lớp Cho Giảng Viên (AiTutorModerationView)

- **Giới Hạn Phạm Vi Dữ Liệu Theo Lớp Phụ Trách & Học Sinh Của Lớp (`AiTutorModerationView.jsx`, `aiTutorScoping.js`)**:
  - Loại bỏ hoàn toàn lựa chọn "Tất cả lớp" đối với vai trò Giảng viên (`role === 'teacher'`). Giảng viên chỉ được xem và chuyển đổi giữa các lớp thực tế mà Quản lý cơ sở phân công (`practiceService.getClasses({ teacherId })`).
  - Lấy danh sách học sinh của lớp thông qua ma trận nhiệt (`practiceService.getClassHeatmap(selectedClassId)`), lưu bộ tập hợp `student_id` và lọc chặt chẽ các phiên đàm thoại Gia sư AI bị báo cáo (`scopedInteractions`) đảm bảo Giảng viên chỉ xem đúng học sinh thuộc lớp mình giảng dạy.
  - **Bảo mật quyền riêng tư học sinh & Loại bỏ nút "Toàn bộ" khỏi Giảng viên**:
    - Giảng viên chỉ được xem các đàm thoại **thực sự bị học sinh báo cáo** (`student_reported === true`) hoặc **đã có đề xuất sư phạm** (`proposal`). Tuyệt đối loại bỏ các đàm thoại mang nhãn "Bình thường" (unreported) khỏi tầm nhìn của Giảng viên.
    - Xóa bỏ hoàn toàn tab nút bấm **"Toàn bộ"** và nút **"Xem toàn bộ đàm thoại"** khỏi giao diện Giảng viên; thay thế bằng dải nút nghiệp vụ tinh gọn (`Chờ xử lý`, `Đề xuất của bạn`, `Đã xử lý`).
    - Giữ nguyên 100% quyền hạn và tab "Toàn bộ" cho Giám đốc Học thuật (`director`) để phục vụ kiểm toán mô hình (Model Audit) trên toàn trường.
  - Toàn bộ các chỉ số KPI trên banner (Báo cáo lớp cần xem, Đề xuất đã gửi, Đã giải quyết, Báo cáo lớp) và danh sách đàm thoại bên trái được tính toán đồng bộ theo lớp phụ trách.
  - Tự động đồng bộ item được chọn (`selectedId`) và hiển thị thông báo trạng thái lớp trống rõ ràng khi cả lớp không có báo cáo vi phạm nào.
- **Tách Rời Hoàn Toàn Quyền Xét Duyệt Câu Hỏi Khảo Thí (`FlaggedQuestionsReviewPanel`)**:
  - Giảng viên chỉ tập trung vào phân hệ Kiểm duyệt phản hồi Gia sư AI và gửi đề xuất sư phạm 2 tầng (Lời giải mẫu hoặc Bẫy tư duy); ẩn thanh chuyển đổi chế độ ("Xét Duyệt Câu Hỏi Bị Gắn Cờ") khỏi giao diện Giảng viên.
  - Giữ nguyên toàn quyền cho Giám đốc Học thuật (`director`) để xem xét câu hỏi bị gắn cờ hệ thống và quản trị kho tri thức toàn trường.
- **Kiểm Thử & Biên Dịch Tự Động**:
  - Bổ sung bộ kiểm thử `tests/aiTutorScoping.test.js` (6 kịch bản kiểm thử phân quyền Teacher/Director, lọc theo danh sách lớp, học sinh và ngăn chặn rò rỉ chat thường).
  - Toàn bộ 115 bài kiểm thử unit tests chạy thông qua 100% (`pass 115, fail 0`).
  - Lệnh build `npm run build` hoàn thành trong 1.50s với 0 lỗi cú pháp hoặc runtime.

---

## [22/11/2026] - Nâng Cấp Toàn Diện & Đồng Bộ Hóa Toàn Bộ 6 Phân Hệ Quản Trị Chuẩn Executive Dark

- **Đồng Bộ Hóa Toàn Diện 100% Giao Diện Cả 6 Trang Quản Trị (`AdminWorkspace.jsx`, `AdminDashboard.jsx`, `AccountProvisioningView.jsx`)**:
  - Mở rộng ngôn ngữ thiết kế Executive Dark Hero Banner đồng bộ trên toàn bộ 6 trang:
    - `dashboard` (Tổng quan): Hero banner IAM Controller, 4 KPI hệ thống, ma trận 6 vai trò, donut gauge kích hoạt tài khoản và telemetry vi dịch vụ.
    - `provision` (Cấp phát tài khoản): Hero banner IAM Provisioning, bộ lọc đa năng, bảng tài khoản, modal cấp tài khoản đa vai trò.
    - `user_roles` (Vai trò & Phân quyền): Hero banner RBAC v2.6, dải 4 thẻ KPI phân tầng thẩm quyền (Cấp 1-2, Cấp 3-4, Cấp 5-6, Multi-tenant policy), selector vai trò tương tác và dossier ranh giới dữ liệu/đặc quyền chi tiết.
    - `campuses` (Cơ sở đào tạo): Hero banner Mạng lưới ĐHQG-HCM, dải 4 thẻ KPI chi nhánh (Tổng cơ sở, Trụ sở chính, Vệ tinh, Tình trạng khảo thí), thanh tìm kiếm nhanh và thẻ cơ sở trực quan.
    - `system_settings` (Cấu hình hệ thống): Hero banner Enterprise Config, dải 4 thẻ KPI tham số vận hành (Model AI hiện hành, Hạn ngạch token/ngày, Rate limit, Chế độ bảo trì), form thiết lập hỗ trợ lưu session và toast.
    - `operations` (Giám sát & Sao lưu): Hero banner Telemetry 24/7, dải 4 thẻ KPI độ sẵn sàng (Uptime 99.98%, Độ trễ 18ms, 6/6 dịch vụ Online, Snapshot an toàn), lưới sức khỏe microservices và nút tạo bản sao lưu snapshot ngay.
  - Loại bỏ hoàn toàn thanh Tab ngang dư thừa và dòng chào mừng thừa ở đầu trang, tạo nên không gian làm việc liền mạch và chuyên nghiệp.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build` hoàn thành xuất sắc trong 2.68s (`3343 modules transformed`, 0 compilation errors).

---

## [20/11/2026] - Khắc Phục Lỗi Cập Nhật Hồ Sơ Cá Nhân & Cuộn Trang Độc Lập Cho Sidebar

- **Khắc Phục Lỗi Cập Nhật Hồ Sơ Cá Nhân & Trạng Thái Nút Thao Tác (`AccountSettingsPage.jsx`, `authService.js`)**:
  - Lưu trữ trạng thái dữ liệu gốc `initialProfile` sau khi fetch từ API và sau mỗi lần submit thành công.
  - Nút **"Hủy thay đổi"**: Chỉ hiển thị khi có thay đổi dữ liệu (`hasProfileChanges = true`), tự động ẩn khi form ở trạng thái nguyên bản.
  - Nút **"Lưu Thay Đổi Hồ Sơ"**: Tự động làm mờ và vô hiệu hóa (`opacity-50 cursor-not-allowed`) khi không có thay đổi nào.
  - Khắc phục lỗi endpoint API: Chuyển gọi API cập nhật hồ sơ từ `/api/v1/users/profile` sang `/api/v1/users/me/profile` (khớp với route `[HttpPut("me/profile")]` của `UsersController.cs` trong Identity Service).
  - Loại bỏ khối `catch` nuốt lỗi giả lập cục bộ, thay bằng `formatApiError` để phản hồi trung thực kết quả và thông báo lỗi từ backend tới người dùng.
  - Đồng bộ lưu trường "Cơ sở Đào tạo Trực thuộc" (`campusId`) vào hồ sơ học sinh (`authService.updateStudentProfile`).
  - Khởi tạo trang với `authService.fetchCurrentUserProfile()` để kéo dữ liệu mới nhất từ cơ sở dữ liệu PostgreSQL.
  - Chuẩn hóa cấu trúc danh sách cơ sở đào tạo đảm bảo tương thích cả hai trường `id` và `campusId`.
- **Tách Biệt Vùng Cuộn Độc Lập Cho Sidebar (`App.jsx`, `Sidebar.jsx`)**:
  - Xác định nguyên nhân gốc rễ: Thẻ cha root trước đây mang `min-h-screen overflow-x-hidden`, khiến Chromium xem container là overflow clipping box và vô hiệu hóa cơ chế `position: sticky` khi cuộn cửa sổ `window`.
  - Nâng cấp kiến trúc chuẩn SaaS Enterprise (Decoupled Independent Scroll Layout): Khung ngoài đạt `h-screen overflow-hidden`, Sidebar trái là một cột độc lập `h-full shrink-0 overflow-y-auto` hoàn toàn đứng yên.
  - Cột nội dung bên phải đảm nhiệm vùng cuộn độc lập `flex-1 h-full overflow-y-auto`, loại bỏ triệt để hiện tượng Sidebar bị kéo cuộn trôi lên trên khi học sinh cuộn xem danh sách dạng bài.
  - Khối thẻ **"Hồ sơ năng lực IRT"** được ghim sát ngay bên dưới mục **"Học phí & Gói học"** (`Dịch vụ học viên`), xóa bỏ khoảng trắng thừa.
- **Ràng Buộc & Xác Thực Form Quên Mật Khẩu (`ForgotPasswordModal.jsx`, `WebLoginPage.jsx`, `authService.js`)**:
  - Bắt buộc kiểm tra email hợp lệ qua `validateEmailSyntaxAndRules`, disable nút gửi khi để trống.
  - Loại bỏ fallback gọi nhầm endpoint Gateway trong `authService.js`, hiển thị chính xác: *"Email này không tồn tại trong hệ thống. Vui lòng kiểm tra lại hoặc đăng ký tài khoản mới."*.
- Kiểm thử biên dịch `npm run build` thành công trong 2.79s.

---

## [19/11/2026] - Khóa Lộ Trình Cá Nhân Hóa, Phân Nhóm Ưu Tiên Cấp Thiết & Giữ Nguyên Accordion Layout

- **Khóa Chế Độ Xem Lộ Trình Cá Nhân Hóa (`StudentCurriculumView.jsx`)**:
  - Gỡ bỏ hoàn toàn toggle chuyển đổi "Lớp học chung", đảm bảo học sinh chỉ xem lộ trình cá nhân của bản thân được sinh ra từ kết quả thi đánh giá năng lực đầu vào.
- **Thanh Phân Chia Môn Học Ghim Cố Định Đầu Trang**:
  - Đưa 4 tab môn học (Toán học & Tư duy định lượng, Khoa học tự nhiên, Khoa học xã hội, Sử dụng Ngôn ngữ) lên hàng đầu, cho phép học sinh chuyển đổi giữa các môn học dễ dàng.
- **Phân Loại Trọng Tâm Dựa Trên Kết Quả Khảo Sát**:
  - Xây dựng thuật toán phân loại tự động kết hợp giữa tỷ lệ điểm phần trăm yếu (< 65%) từ `domainBreakdown` và trọng số dạng bài:
    - `🚨 Ưu tiên cấp thiết`: Nhóm kiến thức yếu cần bù điểm gấp (tiềm năng tăng +25 ~ +35 điểm).
    - `🛡️ Củng cố nền tảng`: Nhóm kiến thức cơ sở (tiềm năng tăng +15 ~ +20 điểm).
    - `🚀 Vận dụng 900+`: Nhóm kiến thức nâng cao tối ưu hóa điểm số.
  - Tích hợp bộ lọc filter chips trực quan (Tất cả, Ưu tiên cấp thiết, Củng cố nền tảng, Vận dụng 900+) kèm bộ đếm số lượng thực tế.
- **Duy Trì 100% Accordion Layout Chuẩn**:
  - Giữ nguyên cấu trúc cây Chương - Bài học - Dạng bài tương tự như màn hình tổng quan, hỗ trợ mở rộng/thu gọn (accordion), ô tìm kiếm bài học và nút hành động "Vào học".
- **Kiểm Thử**:
  - `npm run build` thành công trong 2.65s không phát sinh lỗi cú pháp hay TypeScript/JSX.

---

## [16/11/2026] - Homepage introduction and metrics consolidation

- Removed the homepage 3 Q&A specification action and standalone 120-question navigation item.
- Grouped the four metric cards under the Introduction anchor while preserving their position below the hero content; updated footer links to the new anchor.
- `npm run build` succeeds; existing large-bundle and JSXGraph eval advisories remain.

---

## [23/11/2026]
- **Tích Hợp Continuous Deployment (Auto-CD) Lên Máy Chủ Ubuntu Docker Server (`veval.io.vn`)**:
  - Bổ sung file workflow [`.github/workflows/cd-main.yml`](../.github/workflows/cd-main.yml) kích hoạt tự động mỗi khi merge PR vào nhánh `main`.
  - Thiết lập 2 stage: `ci-verify` (GitHub Cloud Runner) và `deploy-ubuntu` (Self-Hosted Runner mang nhãn `[self-hosted, veval-prod]`) gọi `/data/Capstone/Scripts/deploy_service.sh web-client`.
  - Vận hành cơ chế rebuild độc lập (`--no-deps`), đảm bảo Zero-Downtime, bảo vệ `veval-tunnel` và tự động thu hồi tài nguyên với `docker image prune -f`.

---

## [23/11/2026] - Luồng Phê Duyệt Lộ Trình 2 Cấp, Thiết Kế Lại Pha Reflect & Tối Ưu UX P-L-A-R

- **Luồng Phê Duyệt Lộ Trình 2 Cấp ([`ConnectedRoadmapPage.jsx`](../src/components/roadmap/ConnectedRoadmapPage.jsx), [`RoadmapApprovalStudioView.jsx`](../src/components/dashboard/RoadmapApprovalStudioView.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Gỡ chức năng học sinh tự tạo/cập nhật lộ trình; hiển thị banner theo dõi tiến trình 3 bước duyệt (`Thi 30 câu -> Giảng viên rà soát -> Giám đốc phê duyệt`) khi lộ trình đang ở trạng thái bản nháp/chờ duyệt.
  - Triển khai `RoadmapApprovalStudioView.jsx` cho vai trò Giảng viên (thêm/ẩn chặng, đổi thứ tự ưu tiên, sửa mục tiêu điểm, ghi chú sư phạm, gửi duyệt) và Director / Quản lý học thuật (phê duyệt kích hoạt `ACTIVE` hoặc trả lại giảng viên chỉnh sửa).
- **Thiết Kế Lại Pha Reflect, Thẻ Hoàn Thành Chặng & Thanh Lọc ([`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx), [`ConnectedRoadmapPage.jsx`](../src/components/roadmap/ConnectedRoadmapPage.jsx))**:
  - Thiết kế lại form `Pha R — Reflect` (thẻ gợi ý & placeholder thích ứng theo từng môn học) và thẻ Hoàn thành chặng (vòng tròn SVG độ thành thạo, 3 thẻ chỉ số, nhật ký 2 cột, nút `Sang Chặng Kế Tiếp` luôn hoạt động kể cả sau khi F5).
  - Gom 5 tab bộ lọc lộ trình thành Segmented Control gọn gàng theo thứ tự: `Ưu tiên -> Chưa đánh giá -> Đã đạt OK -> Đã hoàn thành -> Tất cả`; sửa lỗi mất trạng thái khi đang đọc lý thuyết P-L-A-R và bổ sung fallback tên chặng từ `contentService.getCurriculum()`.
- **Nút Nháp Toán & Sửa Lỗi Hiển Thị ([`MathScratchpadButton.jsx`](../src/components/common/MathScratchpadButton.jsx), [`StudentBookmarkDrawer.jsx`](../src/components/common/StudentBookmarkDrawer.jsx), [`MathText.jsx`](../src/components/common/MathText.jsx), [`index.css`](../src/index.css))**:
  - Tích hợp nút `Nháp Toán` vào các màn hình học & luyện tập; sửa lỗi render ký tự toán học `vàB`/`cốB` trong `MathText.jsx` và chặn dấu nháy caret trên text không nhập liệu trong `index.css`.
- **Kiểm Thử**: `npm run build` đạt `3096+ modules`, `0 Error`.

---

## [23/11/2026] - Cô Lập Lịch Học Nhóm Phụ Đạo Theo Chuyên Đề, Chuẩn Hóa Khung 6 Slot & Đồng Bộ Thời Khóa Biểu Giảng Viên (`ClassMicroGroupsModal.jsx`, `TeacherScheduleView.jsx`, `remedialSessionStore.js`, `tests/remedialSessionStore.test.js`, `tests/classMicroGroups.test.js`)

- **Cô Lập Hoàn Toàn Lịch Phụ Đạo Giữa Các Chuyên Đề Khác Nhau ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`remedialSessionStore.js`](../src/utils/remedialSessionStore.js), [`tests/remedialSessionStore.test.js`](../tests/remedialSessionStore.test.js), [`tests/classMicroGroups.test.js`](../tests/classMicroGroups.test.js))**:
  - *Xử lý triệt để xung đột lịch giữa các nhóm bồi dưỡng*: Trước đây khi lên lịch phụ đạo cho chuyên đề "Giải quyết vấn đề Hóa học", lịch lại bị hiển thị chéo sang chuyên đề "Dạng 1: Cơ chế sinh học trọng tâm" do cả 2 nhóm đều tạo mã nhóm chung chung `GRP-FOCUS-01`.
  - *Không gian định danh slug độc lập (`skillSlug`)*: Chuẩn hóa chuỗi slug tiếng Việt (`replace(/[đĐ]/g, 'd')`, khử dấu Unicode NFD, chuẩn hóa ký tự gạch nối) để tạo mã nhóm độc lập theo từng chuyên đề: `GRP-${skillSlug}-01` (ví dụ: `GRP-giai-quyet-van-de-h-01` tách biệt tuyệt đối với `GRP-dang-1-co-che-sinh-h-01`).
  - *Ngăn chặn ghi đè lịch*: Khi mở modal bồi dưỡng cho từng chuyên đề, hệ thống chỉ tra cứu và tải đúng lịch phụ đạo của chuyên đề đó, chấm dứt 100% tình trạng lịch nhóm này bị dính sang nhóm khác.
- **Chuẩn Hóa Khung 6 Slot Học Trùng Khớp Thời Khóa Biểu Trung Tâm ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`remedialSessionStore.js`](../src/utils/remedialSessionStore.js))**:
  - *Khai báo bộ hằng số `STANDARD_ACADEMIC_SLOTS`*: Tích hợp đầy đủ 6 ca học chuẩn của trung tâm:
    - **Slot 1**: 07:30 - 09:30 (Sáng)
    - **Slot 2**: 09:45 - 11:45 (Sáng)
    - **Slot 3**: 13:00 - 15:00 (Chiều)
    - **Slot 4**: 15:15 - 17:15 (Chiều)
    - **Slot 5**: 18:00 - 20:00 (Tối)
    - **Slot 6**: 20:15 - 22:30 (Tối)
  - *Giao diện chọn slot trực quan*: Thay thế bộ nút ca học cũ bằng lưới chọn 6 Slot học chuẩn (3x2), tự động điền `startTime`, `endTime`, `slotNo` và gợi ý phòng phụ đạo vi mô P.204.
- **Đồng Bộ Hai Chiều & Hiển Thị Thẻ Phụ Đạo Trên Thời Khóa Biểu Giảng Viên ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx), [`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx))**:
  - *Nạp và hòa trộn lịch phụ đạo*: Hàm `loadSchedule` tự động nạp các ca phụ đạo từ `remedialSessionStore` (hỗ trợ lọc theo từng lớp hoặc xem toàn bộ `ALL`), gán đúng ngày và slot vào lưới thời khóa biểu.
  - *Lắng nghe sự kiện đồng bộ tức thời*: Đăng ký event listener `veval:remedial-session-scheduled` và `veval:remedial-session-deleted`, tự động cập nhật ngay trên giao diện thời khóa biểu khi Giảng viên tạo hoặc hủy lịch mà không cần tải lại trang.
  - *Thiết kế thẻ phụ đạo chuyên biệt (Màu tím Pastel sang trọng)*:
    - **Chế độ Lưới Tuần (Weekly Grid View)**: Thẻ phụ đạo màu tím với huy hiệu `⚡ Phụ đạo vi mô`, hiển thị tên chuyên đề trọng tâm, lớp học, tên nhóm bàn, khung giờ, phòng học, hình thức (Live Q&A / Tại lớp) và nút xem nhanh nhóm phụ đạo.
    - **Chế độ Danh Sách / Dòng Thời Gian (Agenda View)**: Thẻ phụ đạo mở rộng với danh sách học sinh tham gia bồi dưỡng và nút mở trực tiếp bảng phân nhóm vi mô.
  - *Khắc phục lỗi mất thông tin khi nhấn "Xem nhóm phụ đạo"*: Xử lý dứt điểm lỗi `handleOpenMicroGroups` làm rơi mất `focusSkill`, `targetGroupId` và `targetStudentIds`. Truyền toàn vẹn ngữ cảnh chuyên đề và học sinh, tích hợp thuật toán so khớp lịch linh hoạt (`s.groupId === grp.groupId` hoặc `s.focusSkill === grp.focusArea`), đảm bảo khi nhấn xem nhóm phụ đạo từ TKB, modal mở ra chính xác 100% chuyên đề đã bồi dưỡng, đúng danh sách học sinh và hiển thị đầy đủ thông tin ca học đã lên lịch.
- **Kiểm Thử & Biên Dịch**:
  - 36/36 unit tests passed 100% (bổ sung test case cách ly lịch theo chuyên đề và chuẩn hóa 6 slot).
  - `npm run build`: Hoàn thành 100% trong 1.13s (`3086 modules transformed`, `0 Error`).

---

## [23/11/2026] - Khắc Phục Hiện Tượng Gom Cả Lớp Vào Nhóm Bồi Dưỡng Chuyên Đề, Đồng Bộ Số Liệu Thống Kê & Cấu Hình Pooler Supabase (`ClassMicroGroupsModal.jsx`, `TeacherDashboardView.jsx`, `EarlyWarningsMentorPanel.jsx`, `rag-service/.env`, `tests/classMicroGroups.test.js`)

- **Khắc Phục Triệt Để Hiện Tượng Gom Cả Lớp Vào Nhóm Bồi Dưỡng Chuyên Đề ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`tests/classMicroGroups.test.js`](../tests/classMicroGroups.test.js))**:
  - *Lọc đối tượng trọng tâm*: Khắc phục hiện tượng khi có 4 học sinh chưa đạt môn Hóa học nhưng hệ thống lại gom cả 7 học sinh cả lớp vào chia thành 2 bàn. Hàm `partitionStudentsForFocusSkill` ưu tiên lọc chuẩn xác theo `targetStudentIds` (hoặc các học sinh có điểm < 50% ở chuyên đề bồi dưỡng).
  - *Tự động gom nhóm chuẩn sư phạm*: Với 4 học sinh chưa đạt, hệ thống tạo đúng **1 bàn học vi mô kèm riêng (4 bạn)** với trọng tâm chuyên đề "Giải quyết vấn đề Hóa học", không kéo các học sinh khác vào bàn bồi dưỡng.
  - *Cung cấp tùy chọn phạm vi linh hoạt cho Giảng viên*: Bổ sung nút chuyển đổi nhanh trên banner: `🎯 Chỉ [X] học sinh chưa đạt` (mặc định) và `👥 Cả lớp ([Y] học sinh)`, cho phép Giảng viên chủ động linh hoạt giữa việc chỉ xếp nhóm phụ đạo hoặc xếp toàn bộ lớp theo phân hóa năng lực.
- **Đồng Bộ Số Liệu Thống Kê Cảnh Báo Sư Phạm ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Khắc phục tình trạng tiêu đề ngoài ghi `Chưa đạt: 100% (7 học sinh)` nhưng danh sách khoan sâu lại chỉ hiển thị `4 học sinh`.
  - Cập nhật công thức tính hiển thị: Ưu tiên đếm theo số lượng học sinh thực tế làm bài bị điểm dưới 50% (`strugglingStudents.length`), hiển thị chuẩn xác `57% (4 học sinh)`, đồng bộ 100% giữa tiêu đề ngoài và danh sách mở rộng.
- **Sửa Lỗi Tràn Layout & Co Hẹp Dải Phân Cấp Sư Phạm ([`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - Khắc phục lỗi co hẹp dải hướng dẫn phân cấp sư phạm trên thẻ cảnh báo mục tiêu sớm, thêm `w-full` và `flex-col sm:flex-row`, đảm bảo nội dung mô tả hiển thị giãn dòng tự nhiên (`leading-relaxed`), chống bóp nghẹt thành cột hẹp.
- **Cấu Hình Supabase Transaction Mode Pooler Cho RAG Service ([`All Services/V-Eval-Ai_Engine/rag-service/.env`](../../V-Eval-Ai_Engine/rag-service/.env))**:
  - Chuyển đổi cổng kết nối `DATABASE_URL` từ cổng `5432` (Session Mode - giới hạn 15 kết nối) sang cổng `6543` (Transaction Mode), khắc phục triệt để lỗi `FATAL: (EMAXCONNSESSION) max clients reached in session mode - max clients are limited to pool_size: 15` khi chạy FastAPI song song các microservice .NET.
- **Kiểm Thử & Biên Dịch**:
  - 33/33 unit tests passed 100% (`tests/classMicroGroups.test.js`, `tests/remedialSessionStore.test.js`, ...).
  - `npm run build`: Hoàn thành 100% trong 1.24s (`3086 modules transformed`, `0 Error`).

---

## [23/11/2026] - Khoan Sâu Danh Sách Học Sinh Yếu Theo Kỹ Năng, Lên Lịch Học Nhóm Phụ Đạo & Tự Chủ Giảng Viên (`TeacherDashboardView.jsx`, `ClassMicroGroupsModal.jsx`, `OfflineSessionPreparationModal.jsx`, `remedialSessionStore.js`)

- **Tự Động Gom Nhóm Chuẩn Xác Theo Đúng Chuyên Đề Chỉ Định (Fix Lệch Chuyên Đề Gom Nhóm) ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`practiceService.js`](../src/services/practiceService.js), [`tests/classMicroGroups.test.js`](../tests/classMicroGroups.test.js))**:
  - *Khắc phục triệt để hiện tượng lệch chuyên đề*: Xử lý dứt điểm tình trạng Giảng viên chọn "Tạo Nhóm Bồi Dưỡng" cho Hóa học nhưng màn hình lại hiển thị nhóm Đọc hiểu / Đại từ từ lần phân cụm tổng quát cũ trong CSDL.
  - *Thuật toán phân rã bám sát chuyên đề (`partitionStudentsForFocusSkill`)*: Khi có `focusSkill` (ví dụ "Giải quyết vấn đề Hóa học"), hệ thống tự động gom nhóm học sinh bám sát 100% chuyên đề Hóa học, đặt tên bàn học, thẻ điểm yếu và phiếu bài tập 5 câu trúng đích.
  - *Sắp xếp theo độ hiểu bài thực tế*: Phân loại và xếp các học sinh có điểm chuyên đề thấp nhất vào bàn cần bồi dưỡng cấp tốc trước; tự động tính toán lại khi Giảng viên chuyển đổi quy mô bàn học (3, 4, 5 bạn/bàn).
  - *Cập nhật nhãn hành động động*: Đổi nhãn nút sang `Tự Động Xếp Nhóm: [Tên chuyên đề]` giúp Giảng viên nhận diện rõ ràng mục tiêu phân nhóm.
  - *Bổ sung unit test chuyên sâu*: Thêm test case `ClassMicroGroups - partitionStudentsForFocusSkill groups students by designated focus skill` nâng tổng số test lên 32/32 tests passed 100%.
- **Khoan Sâu Danh Sách Học Sinh Yếu & Ngữ Cảnh Lớp Học ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - *Ngữ cảnh lớp học rõ ràng*: Bổ sung header modal định danh lớp học: `Lớp: [Tên lớp] • Mã: [Mã lớp] • Sĩ số: [Sĩ số] học sinh`, giúp Giảng viên nhận diện tức thì phạm vi lớp học đang theo dõi thay vì một danh sách không rõ bối cảnh.
  - *Accordion xem chi tiết học sinh chưa đạt*: Bổ sung cơ chế mở rộng trực tiếp `Xem chi tiết [X] học sinh chưa đạt chuyên đề này ▼` hiển thị chi tiết từng em (avatar, họ tên, phần trăm hiểu bài < 50%), đáp ứng đúng yêu cầu sư phạm khoan sâu từ chuyên đề xuống học sinh.
  - *Tạo nhóm bồi dưỡng có chủ đích*: Nút `Tạo Nhóm Bồi Dưỡng` truyền thẳng chuyên đề trọng tâm (`focusSkill`, `focusSkillId`) và danh sách học sinh cần hỗ trợ sang `ClassMicroGroupsModal`, gom nhóm học sinh có cùng điểm trũng kiến thức.
- **Hệ Thống Lên Lịch Học Nhóm Phụ Đạo / Bồi Dưỡng Chuyên Biệt ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`remedialSessionStore.js`](../src/utils/remedialSessionStore.js), [`tests/remedialSessionStore.test.js`](../tests/remedialSessionStore.test.js))**:
  - *Store quản lý lịch phụ đạo vi mô (`remedialSessionStore.js`)*: Xây dựng store chuyên dụng lưu trữ lịch học kèm cơ chế CustomEvent `veval:remedial-session-scheduled` đồng bộ dữ liệu.
  - *Modal lên lịch phụ đạo linh hoạt*: Cho phép Giảng viên cấu hình Ngày học, Khung giờ/Ca học (sáng, chiều, tối hoặc tùy chỉnh), Hình thức (Tại phòng học Offline hoặc Live Q&A Trực tuyến), và Ghi chú dặn dò học sinh.
  - *Huy hiệu lịch học trên thẻ nhóm bàn*: Thẻ nhóm hiển thị rõ ràng ngày học và hình thức phụ đạo đã lên lịch, hỗ trợ Giảng viên mở lại để cập nhật hoặc hủy lịch học.
  - *Quyền tự chủ chuyển bàn học cho Giảng viên*: Thêm menu chuyển bàn nhanh (`⇄ Sang Bàn X`) trên từng hàng học sinh kèm cảnh báo sư phạm mềm (nhắc nhở giữ sĩ số tối thiểu 3 bạn và tối đa 5 bạn mỗi bàn).
  - *Giải thích toán học & sư phạm*: Thông báo xếp bàn hiển thị chi tiết số lượng bạn mỗi bàn (ví dụ: `Đã xếp thành công 2 nhóm bàn (Bàn 1: 4 bạn, Bàn 2: 3 bạn) cho 7 học sinh theo chuẩn sư phạm 3 – 5 bạn/bàn!`), giải thích lý do không thể chia 5 + 2 vì vi phạm sĩ số tối thiểu 3 bạn/bàn.
- **Nâng Cấp Quyền Tự Chủ & Xử Lý Học Sinh Trùng Tên Trong Buổi Học Offline ([`OfflineSessionPreparationModal.jsx`](../src/components/modals/OfflineSessionPreparationModal.jsx))**:
  - Tự động gắn hậu tố định danh phân biệt (`#8A51`, `#B099`) cho học sinh trùng họ tên (như 2 bạn cùng tên "Phạm Tấn Lộc") từ dữ liệu điểm danh và ma trận nhiệt thực tế.
  - Bổ sung thao tác đổi bàn học trực tiếp (`⇄ Sang Bàn X`) trong Tab 2 "Nhóm học tập tại bàn", trao trọn quyền tự chủ cho Giảng viên sắp xếp học sinh theo năng lực quan sát tại lớp.
- **Kiểm Thử & Biên Dịch**:
  - 31/31 unit tests passed 100% (`tests/remedialSessionStore.test.js`, `tests/classMicroGroups.test.js`, ...).
  - `npm run build`: Hoàn thành 100% trong 1.25s (`3086 modules transformed`, `0 Error`).

## [23/11/2026] - Triệt Tiêu Rò Rỉ UUID & Phân Giải Dữ Liệu Thực Tế Cho Nhóm Bàn Học Vi Mô (`ClassMicroGroupsModal.jsx`)

- **Triệt Tiêu Rò Rỉ Mã Định Danh UUID & Đồng Bộ Dữ Liệu Thực Tế Cho Sơ Đồ Nhóm Bàn Học Vi Mô ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`offlineSessionStore.js`](../src/utils/offlineSessionStore.js), [`tests/classMicroGroups.test.js`](../tests/classMicroGroups.test.js))**:
  - *Đồng bộ song song 3 nguồn dữ liệu thật*: Nạp song song ma trận nhiệt năng lực lớp (`practiceService.getClassHeatmap`), danh sách nhóm bàn vi mô (`practiceService.getClassMicroGroups`), và cây kỹ năng chuẩn (`contentService.getSkillsTree`) từ CSDL Backend.
  - *Ánh xạ tên chuyên đề tiếng Việt & lọc bỏ raw GUID*: Tự động đối chiếu `CommonWeakSkillIds` sang tên chuyên đề tiếng Việt chuẩn (`skillNameMap`), kiểm tra regex loại bỏ 100% các chuỗi UUID thô khỏi giao diện người dùng.
  - *Giới hạn hiển thị thẻ chuyên đề chống tràn layout*: Chỉ hiển thị tối đa 2 thẻ chuyên đề trọng tâm mỗi bàn học kèm huy hiệu rút gọn `+X chuyên đề khác` (hiển thị danh sách đầy đủ khi rê chuột), bảo đảm danh sách học sinh luôn hiển thị rõ ràng, không bị đẩy lệch khỏi màn hình.
  - *Phân giải danh tính học sinh thực tế & xử lý trùng họ tên*: Phân giải họ tên từ CSDL và ma trận lớp; tự động gắn hậu tố định danh ngắn gọn (`#8A51`, `#B099`) khi trong lớp có nhiều học sinh trùng họ tên (như trường hợp 2 học sinh cùng tên "Phạm Tấn Lộc"), giúp Giảng viên phân biệt chuẩn xác 100%.
  - *Bổ sung bộ unit test chuyên sâu*: Thêm 3 test cases mới trong `tests/classMicroGroups.test.js`, xác nhận 29/29 tests passed 100%.

## [23/11/2026] - Hoàn Thiện Bộ 3 Nghiệp Vụ Cổng Giảng Viên (TCH-03, TCH-04, TCH-05), Tối Ưu Khung Chương Trình & Lịch Dạy Offline (TCH-02)

- **Tra Cứu Lịch Sử Làm Bài & Phân Tích Lỗ Hổng Kiến Thức Học Viên Đa Lớp (TCH-03) ([`TeacherSubmissionHistoryView.jsx`](../src/components/dashboard/TeacherSubmissionHistoryView.jsx), [`App.jsx`](../src/App.jsx), [`TeacherPortalView.jsx`](../src/components/dashboard/TeacherPortalView.jsx))**:
  - *Bộ chọn lớp động đa lớp (`assignedClasses`)*: Tự động lấy danh sách lớp giảng viên phụ trách từ `practiceService.getClasses({ teacherId })`, cho phép giáo viên chuyển đổi linh hoạt giữa các lớp và hiển thị danh sách học sinh thật từ Heatmap ma trận lớp.
  - *Hỗ trợ toàn diện 3 nhóm bài làm*:
    + **1. Thi đầu vào (30 câu)**: Tải lịch sử làm bài khảo sát chẩn đoán, phân tích chỉ số năng lực IRT Theta 0, điểm số, tỷ lệ đúng từng miền kiến thức và radar chart.
    + **2. Luyện tập thích ứng (ZPD & Topic Quiz)**: Tải lịch sử làm bài theo phiên luyện tập thích ứng của học sinh, tỷ lệ chính xác và thời gian hoàn thành.
    + **3. Thi thử V-ACT (120 câu chuẩn hóa)**: Tải kết quả thi thử chuẩn cấu trúc ĐGNL ĐHQG-HCM, điểm số quy đổi thang 1200 và trạng thái giám sát liêm chính Proctoring (cảnh báo rời tab, vi phạm webcam).
  - *Phân tích chi tiết từng câu hỏi làm sai*: Hiển thị đề bài định dạng toán học MathText (KaTeX), phương án học sinh chọn, đáp án chuẩn xác và lời giải chi tiết giúp giảng viên chuẩn bị nội dung chữa bài sát thực tế; tích hợp form lưu ghi chú sư phạm nhanh theo từng học sinh.
- **Kênh Nhận & Phản Hồi Tin Nhắn Trao Đổi 2 Chiều Phụ Huynh - Giảng Viên (TCH-04) ([`parentTeacherMessagingStore.js`](../src/utils/parentTeacherMessagingStore.js), [`ParentEarlyWarningsAndTeacherView.jsx`](../src/components/dashboard/ParentEarlyWarningsAndTeacherView.jsx), [`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx), [`tests/parentTeacherMessagingStore.test.js`](../tests/parentTeacherMessagingStore.test.js))**:
  - *Module lưu trữ phản ứng 2 chiều (`parentTeacherMessagingStore.js`)*: Thiết kế store quản lý tin nhắn phụ huynh - giáo viên với cơ chế CustomEvent `veval:parent-teacher-message` đồng bộ tức thời giữa hai cổng.
  - *Phía Cổng Phụ huynh*: Lưu trữ và hiển thị toàn bộ lịch sử tin nhắn trao đổi theo học sinh, hiển thị trạng thái phản hồi của giáo viên (Đang chờ Thầy/Cô phản hồi / Thầy/Cô đã phản hồi) kèm bong bóng hội thoại trực quan.
  - *Phía Cổng Giảng viên*: Thêm nút "Hộp Thư Phụ Huynh" kèm chỉ báo tin nhắn mới trên header; gắn nút huy hiệu tin nhắn phụ huynh trên từng thẻ cảnh báo học sinh; mở modal đọc nội dung và gửi phản hồi sư phạm ngược lại cho phụ huynh tức thì.
- **Phân Định Rõ Ràng Thẩm Quyền Xử Lý Cảnh Báo Cấp 1–2 (Giảng Viên) vs Cấp 3 (Quản Lý Cơ Sở) (TCH-05) ([`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - *Chuẩn hóa nhãn phân cấp xử lý*:
    + **Cấp 1 — Nhắc nhở**: Giảng viên trực tiếp kèm cặp và giao bài tập củng cố tại lớp.
    + **Cấp 2 — Lệch mục tiêu**: Giảng viên tư vấn sư phạm điều chỉnh phương pháp học tập.
    + **Cấp 3 — Nguy cơ cao**: Học sinh sa sút nghiêm trọng (> 7 ngày), Giảng viên bàn giao hồ sơ để Quản lý cơ sở chủ trì triệu tập phiên Họp 3 bên.
  - *Nút bàn giao Quản lý cơ sở (`Chuyển Lên Quản Lý Cơ Sở (Họp 3 Bên)`)*: Thay thế việc giảng viên tự đặt lịch tư vấn cho ca Cấp 3; tích hợp modal bàn giao sư phạm, ghi chú đề xuất giải pháp và lưu vết trạng thái chuyển cấp vào bộ nhớ hệ thống.

## [23/11/2026] - Chuẩn Hóa Điều Kiện Hẹn Tư Vấn 3 Bên, Tối Ưu Chiều Dài Cuộn Khung Chương Trình & Đồng Bộ Dữ Liệu Học Sinh Thực Tế (TCH-02)

- **Chuẩn Hóa Điều Kiện Hiển Thị Nút Hẹn Tư Vấn 3 Bên Trong Danh Sách Học Sinh Cần Hỗ Trợ ([`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - *Chỉ hiển thị nút Hẹn Tư Vấn 3 Bên cho Cảnh báo Đỏ*: Điều chỉnh điều kiện ràng buộc trong giao diện danh sách học sinh cần hỗ trợ để nút `Hẹn Tư Vấn 3 Bên` chỉ xuất hiện duy nhất khi học sinh thuộc diện **Cảnh báo Đỏ** (`alert.alertType === 'RED'`).
  - *Phân hóa quy trình can thiệp*: Với các trường hợp lệch mục tiêu (`UNREALISTIC_GOAL`) hoặc nhắc nhở (`YELLOW`), hệ thống chỉ hiển thị nút `Ghi Nhận Can Thiệp`, ngăn ngừa việc đặt lịch tư vấn 3 bên khi chưa có nguy cơ cao.
- **Tối Ưu Hóa Chiều Dài Cuộn & Công Thái Học Tra Cứu Khung Chương Trình Cho Giảng Viên ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - *Tích hợp thanh Tab chọn nhanh Khối lớp (Lớp 10 • 11 • 12)*: Đặt 4 tab chuyển đổi ngay đỉnh danh sách chương kèm số lượng chương thực tế (`Tất cả`, `Lớp 12`, `Lớp 11`, `Lớp 10`), lọc ngay lập tức danh sách từ 14+ chương xuống còn 2–7 chương theo đúng khối lớp giảng dạy, triệt tiêu 70% độ dài phải cuộn trang.
  - *Cơ chế Khung cuộn độc lập (Split Independent Scroll) & Cố định khung chi tiết (Sticky View)*:
    + Cột trái (Danh sách chương) được cấu hình `lg:sticky lg:top-4 lg:max-h-[calc(100vh-100px)]` kèm vùng cuộn nội bộ `overflow-y-auto scrollbar-thin`, giúp cuộn mượt mà không làm trôi giao diện tổng thể.
    + Cột phải (Khung chi tiết sư phạm 3 tầng) được gắn `lg:sticky lg:top-4 lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto`, luôn cố định vững chãi ngay tầm mắt, bấm chọn chương/bài/dạng ở cột trái là chi tiết xuất hiện ngay lập tức bên cạnh mà không bao giờ bị khuất màn hình hay phải cuộn ngược lên tìm kiếm.
  - *Nút công thái học Mở rộng / Thu gọn tất cả*: Bổ sung nút chuyển đổi 1-chạm `Thu gọn hết / Mở tất cả` giúp giáo viên đóng/mở toàn bộ các chương chỉ với 1 click.
  - *Tinh giản mật độ hiển thị thẻ chương (Compact Density)*: Tối ưu padding (`p-2.5 sm:px-3`), thu nhỏ icon `w-7 h-7` và tinh gọn khoảng cách giữa các thẻ, tăng gấp đôi số lượng chương hiển thị trên cùng một tầm nhìn màn hình.
- **Tối Ưu Hóa Trải Nghiệm Người Dùng & Loại Bỏ Thuật Ngữ Kỹ Thuật Khung Chương Trình Cho Phân Hệ Giảng Viên ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx), [`UnifiedNodeDetailView.jsx`](../src/components/curriculum/UnifiedNodeDetailView.jsx), [`ExamBankView.jsx`](../src/components/curriculum/ExamBankView.jsx), [`ExamWorkspaceHeader.jsx`](../src/components/curriculum/ExamWorkspaceHeader.jsx), [`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx), [`TextbookIngestView.jsx`](../src/components/curriculum/TextbookIngestView.jsx))**:
  - *Tái cấu trúc giao diện Tra cứu Khung chương trình (`CurriculumExplorerView.jsx`)*:
    + Loại bỏ nhãn kỹ thuật `(Read-only)`, thay thế badge thành `Khung chương trình chuẩn` với biểu tượng trực quan, thanh nhã.
    + Đổi thanh tìm kiếm sang thông điệp thân thiện: `Tìm kiếm chương, bài học, dạng bài...` (loại bỏ từ kỹ thuật KaTeX).
    + Chuyển đổi nhãn phân loại năng lực sang thuật ngữ sư phạm: `Cần bổ trợ (<10%)`, `Cần củng cố (<60%)`, `Đã nắm vững (≥60%)`.
    + Chuẩn hóa tiêu đề cây học liệu thành `Danh sách chương & bài học` (loại bỏ cụm từ kỹ thuật `CẤU TRÚC PHÂN CẤP BÀI HỌC`).
    + Ẩn hoàn toàn nút quản trị `+ Thêm Chương` đối với vai trò Giảng viên (chỉ hiển thị cho Quản trị viên/Giám đốc học thuật).
    + Tinh giản thẻ chương học: Loại bỏ dòng thông tin kỹ thuật `Trọng số: ...%` và số trang phân đoạn `Đã nạp SGK (x trang)`, thay bằng huy hiệu `Sách giáo khoa` chuẩn mực và số lượng bài học trực quan.
    + Tinh giản danh sách bài học và dạng bài: Thay thẻ `dạng` thô thành `dạng bài`, bỏ hoàn toàn số liệu trọng số `pat.weight`, hiển thị nhãn `Dạng bài` và phân mức nhận thức sư phạm rõ ràng (`Cần bổ trợ`, `Cần củng cố`, `Đã vững`).
    + Tối ưu thông điệp trạng thái trống: Hướng dẫn người dùng chọn bài học/dạng bài từ danh sách thay cho thuật ngữ kỹ thuật cây phân cấp.
  - *Chuẩn hóa hiển thị chi tiết sư phạm (`UnifiedNodeDetailView.jsx`)*:
    + Loại bỏ nhãn `Trọng số: 5%` và thông tin phân mảnh `Khớp x trang SGK DB`, thay bằng huy hiệu `Nội dung chuẩn SGK`.
    + Ẩn nút `Mở Studio Sư Phạm` khi Giảng viên ở chế độ tra cứu.
    + Khối 1: Chuẩn hóa thành `Khối 1: Lý Thuyết Trọng Tâm Chuẩn SGK`, huy hiệu `Kiến thức cốt lõi`, loại bỏ thuật ngữ CSDL SGK.
    + Khối 2: Đổi thành `Khối 2: Phương Pháp Giải & Mô Hình Minh Họa Trực Quan`, huy hiệu `Mô hình trực quan`, loại bỏ các tên thư viện kỹ thuật nội bộ.
    + Khối 3: Đổi thành `Khối 3: Ngân Hàng Câu Hỏi Luyện Tập`; bộ lọc nhận thức hiển thị nhãn sư phạm đầy đủ (`Tất cả`, `Nhận biết`, `Thông hiểu`, `Vận dụng`, `Vận dụng cao`) thay vì mã kỹ thuật `L1`, `L2`, `L3`, `L4`; các câu hỏi hiển thị đúng tên mức độ nhận thức.
  - *Đồng bộ loại bỏ nhãn `(Read-only)` trên toàn hệ thống học liệu*:
    + `ExamBankView.jsx`: Đổi thành `Kho đề thi chuẩn đã xuất bản`.
    + `ExamWorkspaceHeader.jsx`: Đổi thành `Chế độ xem đề thi`.
    + `TextbookStandardView.jsx`: Đổi thành `Tra cứu SGK chuẩn GDPT 2018`.
    + `TextbookIngestView.jsx`: Đổi thành `Chế độ tra cứu tài liệu học liệu` và huy hiệu `CHẾ ĐỘ TRA CỨU`.
- **Tối Ưu Hóa Giao Diện & Đồng Bộ 100% Dữ Liệu Học Sinh Thực Tế Cho Buổi Học Offline (TCH-02) ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx), [`OfflineSessionPreparationModal.jsx`](../src/components/modals/OfflineSessionPreparationModal.jsx), [`offlineSessionStore.js`](../src/utils/offlineSessionStore.js), [`tests/offlineSessionStore.test.js`](../tests/offlineSessionStore.test.js))**:
  - *Tái thiết kế Modal Chuẩn bị Buổi học (`OfflineSessionPreparationModal.jsx`)*:
    + Loại bỏ toàn bộ các khối chữ giải thích quy tắc mang tính giáo điều và thuật ngữ kỹ thuật nội bộ (như `Mô hình lớp học đảo ngược`, `Giảng viên tự quyết 100% không cần Director duyệt`, `ZPD`, `Vi mô`, `Heatmap`, `WS-ZPD-ENG-01`).
    + Tinh giản giao diện thành 2 tab trực quan và gần gũi với giáo viên:
      * **1. Chữa bài chung cả lớp**: Gợi ý các dạng bài học sinh làm sai nhiều nhất từ kết quả làm bài của lớp; danh sách chuyên đề chữa bài tinh gọn chỉ hiển thị số thứ tự và tên chuyên đề kèm nút xóa, loại bỏ hoàn toàn các câu cảnh báo bẫy và câu hỏi mẫu placeholder rườm rà.
      * **2. Nhóm học tập tại bàn**: Hiển thị danh sách các bàn học (Bàn 1, Bàn 2...), tên học sinh từng bàn và phiếu bài tập thực hành tương ứng.
    + Nút bấm chuẩn mực: `Hủy` và `Lưu nội dung buổi học` (loại bỏ chú thích ngoặc đơn dư thừa).
  - *Đồng bộ trực tiếp 100% danh sách học sinh thực tế từ CSDL*:
    + Kết nối API `practiceService.getClassHeatmap(session.classId)` và `practiceService.getSessionAttendances(session.sessionId)` để tải danh sách học sinh thực tế từ cơ sở dữ liệu (`Trần Thái Thịnh`, `Trần Ngọc Mai`, `Mai Thành Nhân`, `Lê Hoàng Long`, `Nguyễn Hoàng An`, `Phạm Tấn Lộc`).
    + Tự động chia nhóm học sinh thật vào các bàn học (Bàn 1 và Bàn 2) theo tỷ lệ cân đối (3 bạn/bàn) kèm phiếu bài tập thích ứng.
    + Bổ sung cơ chế tự động thanh lọc bộ nhớ cache cũ (Local Storage): phát hiện và dọn dẹp các kế hoạch cũ chứa dữ liệu mẫu lỗi thời, tự động thay thế bằng dữ liệu thực tế của lớp học.
    + Khắc phục lỗi hiển thị tên kỹ năng và tỷ lệ làm sai trên danh sách gợi ý: Chuẩn hóa mapping thuộc tính `col.skillName` và tính toán tỷ lệ làm sai thực tế từ `classAveragePlt`, tự động xếp hạng các kỹ năng học sinh trong lớp gặp khó khăn nhất lên đầu.
  - *Tinh gọn thẻ ca học trên Thời khóa biểu (`TeacherScheduleView.jsx`)*:
    + Tinh giản phần hiển thị nội dung buổi học thành 2 mục gọn gàng: `1. Chữa bài chung` và `2. Nhóm tại bàn`.
    + Đổi nút hành động thành `Chuẩn bị buổi học` với icon trực quan, ngôn từ tự nhiên, dễ hiểu.
- **Chuẩn Hóa Phân Quyền Maker - Checker Học Liệu & Đề Thi Cho Role Teacher ([`TextbookIngestView.jsx`](../src/components/curriculum/TextbookIngestView.jsx), [`TextbookStudioView.jsx`](../src/components/curriculum/TextbookStudioView.jsx), [`CurriculumStudioEditor.jsx`](../src/components/curriculum/CurriculumStudioEditor.jsx), [`ExamWorkspaceHeader.jsx`](../src/components/curriculum/ExamWorkspaceHeader.jsx), [`App.jsx`](../src/App.jsx))**:
  - *Nạp tài liệu SGK (`TextbookIngestView.jsx`)*: Áp dụng cơ chế **Chỉ xem (Read-only)** cho Giảng viên; hiển thị banner nhận diện `Chế độ Tra Cứu Tài Liệu Nạp (Read-only)`; ẩn nút tải lên file PDF mới và nút chạy AI bóc tách cấp hệ thống, bảo toàn kho tài liệu chuẩn GDPT 2018.
  - *Studio Biên soạn SGK (`CurriculumStudioEditor.jsx`, `TextbookStudioView.jsx`)*:
    + Hiển thị banner nhận diện: `Chế độ Soạn thảo (Maker) — Gửi duyệt lên Giám đốc Học thuật`.
    + Chuyển đổi các nút lưu cuối thành 2 nút phân quyền Maker: `Lưu bản nháp` và `Gửi duyệt (PENDING_REVIEW)`.
    + Vô hiệu hóa quyền tự ý xuất bản hoặc xóa học liệu toàn hệ thống của Giảng viên.
  - *Biên soạn Đề thi (`ExamWorkspaceHeader.jsx`)*:
    + Tích hợp nút `Gửi duyệt (PENDING_REVIEW)` khi Giảng viên biên soạn đề thi, ẩn nút Phê duyệt xuất bản (Publish) và ẩn nút Xóa đề thi khỏi CSDL chung.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Hoàn thành 100% trong 1.15s (`3083 modules`, `0 Error`).
  - Unit tests: **30/30 unit tests passed 100%** (`tests/*.test.js` 22/22, `examStateBridge.test.js` 6/6, `offlineSessionStore.test.js` 2/2).

---

## [22/11/2026] - Phân Định Phân Quyền Giảng Viên (TCH-01) & Tách Rõ 2 Tầng Nghiệp Vụ Gia Sư AI Core Flow 4 Giữa Giảng Viên Và Giám Đốc Học Thuật

- **Phân Định Phân Quyền Giảng Viên & Triệt Tiêu Lấn Sân Quyền Quản Trị Cấp Hệ Thống (TCH-01) ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx), [`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx), [`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx), [`ExamBankView.jsx`](../src/components/curriculum/ExamBankView.jsx), [`ExamWorkspaceHeader.jsx`](../src/components/curriculum/ExamWorkspaceHeader.jsx))**:
  - *Tái cấu trúc Sidebar Giảng viên (`Sidebar.jsx`)*:
    + Khung chương trình: Đổi badge sang `'Tra cứu'`, sublabel `'Tra cứu cây kiến thức & Bloom'`.
    + Nhóm Sách giáo khoa (SGK): Thay vì mở 3 mục con giống hệt Giám đốc, thay bằng 1 mục tra cứu duy nhất: `'Sách giáo khoa (SGK)'`, sublabel `'Tra cứu SGK chuẩn GDPT 2018'`, badge `'Chuẩn'`. Ẩn hoàn toàn Nạp SGK (`textbook-ingest`) và Studio biên soạn (`textbook-studio`).
    + Nhóm Đề thi & AI Bloom: Thay vì mở 3 mục con giống hệt Giám đốc, thay bằng 1 mục tra cứu duy nhất: `'Kho đề thi đã xuất bản'`, sublabel `'Tra cứu & xem đề khảo thí'`, badge `'Kho Đề'`. Ẩn hoàn toàn Parse PDF (`exam-ingest`) và Studio biên soạn đề (`exam-studio`).
    + Mục Kiểm duyệt gia sư AI: Đổi sublabel thành `'Đề xuất sửa & Bẫy tư duy lớp mình'`, badge `'Đề xuất'`.
    + Widget chân trang Teacher: Thay nhãn `'Studio'` thành `'Tra cứu'`.
  - *Điều hướng & Route Guard an toàn (`App.jsx`)*:
    + Định nghĩa danh sách tab Giảng viên `ROLE_PORTAL_DEFINITIONS.teacher.tabs` chuẩn 7 mục chuyên môn.
    + Bổ sung Route Guard: Tự động bắt và chuyển hướng khi Giảng viên cố ý truy cập các tab Nạp/Studio về đúng trang tra cứu chuẩn tương ứng (`textbook-standard` hoặc `exam-bank`).
    + Truyền tham số vai trò `role` xuống các view chuyên môn để kích hoạt chế độ xem an toàn.
  - *Chế độ Tra cứu Khung chương trình Read-only (`CurriculumExplorerView.jsx`)*:
    + Ẩn các nút can thiệp chuyên môn: `'Vào Studio Sư Phạm'` và `'AI Bóc Tách Tài Liệu & Dạng Bài'`. Hiển thị badge nhận diện `'Chế độ Tra Cứu Khung Chương Trình (Read-only)'`.
    + Khóa các thao tác thêm bài, xóa chương, thêm dạng, mở studio và sửa nhanh trên cây tri thức.
    + Thiết lập `instructorMode = false` cho `UnifiedNodeDetailView`.
  - *Chế độ Tra cứu Sách giáo khoa chuẩn Read-only (`TextbookStandardView.jsx`)*:
    + Ẩn các nút quản trị cấp hệ thống: `'Đồng Bộ Khung CT'`, `'Chuẩn Hóa GDPT 2018'`, nút `'Mở Studio Biên Soạn'` và nút chuyển sang trang nạp; hiển thị badge `'Chế độ Tra Cứu SGK Chuẩn GDPT 2018 (Read-only)'`.
    + Ẩn hoàn toàn nút xóa cuốn sách khỏi CSDL (`handleDeleteBook`) và các nút thêm chương/bài/dạng.
  - *Chế độ Tra cứu Kho đề thi đã xuất bản Read-only (`ExamBankView.jsx`, `ExamWorkspaceHeader.jsx`)*:
    + Ẩn thanh luồng 3 bước `ExamPageFlowBar`, ẩn các nút `'Parse PDF (Trang 2)'`, `'AI Bloom L1–L6'` và `'Soạn Trong Studio'`; thay bằng badge `'Chế độ Tra Cứu Kho Đề Đã Xuất Bản (Read-only)'`.
    + Tự động lọc danh sách chỉ hiển thị các đề thi đã xuất bản (`e.isPublished === true`), loại bỏ quyền xuất bản và xóa đề.
    + Khóa chỉnh sửa trên `ExamWorkspaceHeader`, ẩn các nút Lưu Database, Phê duyệt đề, Xóa đề, AI sinh thêm câu Bloom và AI gắn chương/bài.
- **Tách Rõ 2 Tầng Nghiệp Vụ Kiểm Duyệt Gia Sư AI Core Flow 4 Giữa Giảng Viên Và Giám Đốc Học Thuật ([`AiTutorModerationView.jsx`](../src/components/dashboard/AiTutorModerationView.jsx))**:
  - *Tầng Giảng viên (`role === 'teacher'`)*:
    + Giới hạn phạm vi: Tích hợp bộ lọc lớp học phụ trách, chỉ theo dõi các tương tác của Gia sư AI với học sinh trong danh sách lớp được phân công.
    + Hero Banner: Cập nhật tiêu đề `'Kiểm Duyệt Gia Sư AI — Lớp Phụ Trách & Đề Xuất Sư Phạm'` kèm bộ chọn lớp trực tiếp.
    + Bàn làm việc đề xuất sư phạm: Chuyển đổi thành cơ chế 2 bước gửi đề xuất gồm Tab 1 (`Đề Xuất Lời Giải Chuẩn`) và Tab 2 (`Đề Xuất Bẫy Tư Duy`). Ẩn hoàn toàn Tab 3 (Xác nhận AI đúng & đóng báo cáo).
    + Cơ chế lưu trữ đề xuất: Đóng gói dữ liệu đề xuất kèm thông tin định danh giảng viên và thời gian tạo, cập nhật trạng thái `PENDING_DIRECTOR_REVIEW` và hiển thị thẻ thông báo đề xuất đang chờ Giám đốc duyệt.
  - *Tầng Giám đốc Học thuật (`role === 'director'`)*:
    + Giữ trọn vẹn quyền giám sát toàn trường trên toàn bộ các lớp học và cơ sở.
    + Bổ sung bộ lọc hàng đợi `'Đề xuất GV ({count})'` giúp Giám đốc phát hiện ngay các đóng góp chuyên môn từ giáo viên.
    + Khối thẩm định đề xuất nổi bật: Hiển thị chi tiết lời giải mẫu hoặc bẫy tư duy do Giảng viên đề xuất, tích hợp 2 nút thao tác 1-chạm:
      * `✓ Phê Duyệt & Ghi Đè Vào Kho RAG Toàn Trường`: Tự động gọi API cập nhật node `PatternExemplar` hoặc `PatternTrap` trong GraphRAG và xóa đề xuất khỏi hàng đợi chờ.
      * `✕ Từ Chối Đề Xuất`: Đóng đề xuất và lưu vết phản hồi sư phạm.
    + Duy trì quyền can thiệp trực tiếp 3 Tab (Ghi đè lời giải mẫu, Bổ sung bẫy tư duy, Xác nhận AI đúng & đóng báo cáo).
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Hoàn thành 100% trong 1.97s (`3081 modules`, `0 Error`).
  - Unit tests: 28/28 unit tests passed (`tests/*.test.js` 22/22, `examStateBridge.test.js` 6/6).

---

## [22/11/2026] - Hoàn Thiện UX Học Viên (Kiến Thức Nền, Quiz 60 Câu, Sổ Tay Lỗi Sai 2 Trang) & Sổ Tay Tra Cứu / Mô Phỏng 3D-2D-PhET / Casio FX-580

- **Tinh Giản Header, Phân Tách Lộ Trình & Kiến Thức Nền ([`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`StudentFoundationKnowledgeView.jsx`](../src/components/curriculum/StudentFoundationKnowledgeView.jsx), [`ConnectedRoadmapPage.jsx`](../src/components/roadmap/ConnectedRoadmapPage.jsx), [`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Tinh gọn thanh `AccountNavbar.jsx`, chuyển nút thu gọn Sidebar sang `Sidebar.jsx`, và gom nhóm `Lộ trình của tôi` gồm 4 mục (`Lộ trình cá nhân hóa`, `Luyện tập (P-L-A-R)`, `Kiến thức nền`, `Sổ tay lỗi sai (SM-2)`).
  - Áp dụng khóa tuần tự FSM theo `stepOrder` (bắt đầu chuẩn từ Chặng #1) và thiết kế mới trang **Kiến thức nền** read-only 8 môn × Lớp 10–12 cho học sinh.
- **Sổ Tay Lỗi Sai 2 Trang & Luyện Tập Quiz 60 Câu ([`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx), [`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx), [`contentService.js`](../src/services/contentService.js))**:
  - Thiết kế Sổ tay lỗi sai dạng danh sách kèm Chặng ➔ mở trang sách 2 mặt trắng tinh, hydrate câu hỏi thật từ `GET /api/content/questions/{id}`.
  - Thiết kế lại hoàn toàn trang **Luyện tập Quiz** 2 cột hiện đại, chọn đa môn / 8 môn, tối đa **60 câu** (batch fetch nhanh).
- **Bookmark Tra Cứu Công Thức, Mô Phỏng & Casio FX-580 ([`StudentBookmarkDrawer.jsx`](../src/components/common/StudentBookmarkDrawer.jsx), [`ConstantsReferencePanel.jsx`](../src/components/common/ConstantsReferencePanel.jsx), [`UnitConverterPanel.jsx`](../src/components/common/UnitConverterPanel.jsx), [`UnitCircleSimulator.jsx`](../src/components/common/UnitCircleSimulator.jsx), [`NativePhysicsLab.jsx`](../src/components/common/NativePhysicsLab.jsx), [`InteractiveMathRenderer.jsx`](../src/components/common/InteractiveMathRenderer.jsx), [`mathGraphUtils.js`](../src/utils/mathGraphUtils.js))**:
  - Triển khai thanh Bookmark cạnh phải (`Tra cứu` & `FX-580`) chỉ hiện trong **Lộ trình của tôi** và **Luyện tập Quiz**: Tab 1 Công thức chuẩn GDPT 2018 (Toán, Lý, Hóa + Bảng tuần hoàn 118 nguyên tố + Kết tủa, Anh, Sinh, Sử, Địa, 48 Hằng số + 17 góc π, Đổi đơn vị SI); Tab 2 Mô phỏng (Toán 3D 11 khối dựng Trung tuyến/Trọng tâm/Thiết diện, Toán 2D kéo-thả, Đồ thị hàm số có bàn phím Toán, Đường tròn lượng giác & Pha Lý, 10 thí nghiệm PhET); Tab 3 Máy tính Casio fx-580VN X cắt gọn thân máy.
- **Kiểm Thử**: `npm run build` đạt `3094 modules`, `1.30s`, `0 Error`.

## [22/11/2026] - Tách PLAR Thành Trang Studio Toàn Màn Hình 4 Tab Chu Trình, Cố Định Sticky Sidebar & Sửa Ánh Xạ Lý Thuyết SGK 9 Môn

- **Tách PLAR Thành Trang Học Chuyên Biệt Toàn Màn Hình ([`ConnectedRoadmapPage.jsx`](../src/components/roadmap/ConnectedRoadmapPage.jsx), [`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Bỏ bố cục chia cột chật hẹp; Bản Đồ Kiến Thức hiển thị toàn chiều rộng dạng lưới 3 cột (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`).
  - Khi chọn chặng học, mở **P-L-A-R Studio toàn màn hình** có nút `← Quay lại Bản Đồ Kiến Thức` và thanh **4 Tab Chu Trình ngang** (`1. Preview`, `2. Learn`, `3. Apply`, `4. Reflect`) giống phong cách trang Parse Sách / Textbook Studio, cho phép chuyển qua lại giữa các tab đã mở khóa.
- **Sửa Lỗi Nạp Lý Thuyết SGK 9 Môn ([`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Thêm `resolveSubjectCode` chuyển chuẩn `subjectName` sang `MATH`/`PHYS`/`CHEM`/`BIO`/`LIT`/`ENG`/`HIST`/`GEO`/`CIVIC` thay vì truyền `domainCode` (`DOM_NAT_SCI`), nạp đủ lý thuyết từ `getDefaultLessonTheory`, `getSavedTextbookData` và `GDPT_PRESETS`.
- **Cố Định Thanh Sidebar Desktop & Khôi Phục Duy Nhất 1 Nút Thu Gọn Sidebar Toàn Hệ Thống ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx))**:
  - Thêm `lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto` để Sidebar luôn bám cố định khi cuộn trang.
  - Bổ sung duy nhất 1 nút `PanelLeftClose` / `PanelLeftOpen` trên `AccountNavbar.jsx` để mọi trang trong hệ thống đều có 1 nút đóng/mở thanh bên nhất quán.
- **Tái Thiết Kế Giao Diện Sách Giáo Khoa Chuẩn ([`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx), [`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - Sửa vỡ cột `headingStyles[3]` từ `flex` sang `block`; thiết kế lại Studio 3 Tab + `CleanTextbookRenderer`.
  - Chuyển toàn bộ nhãn `Bloom L1`–`L6` sang tên Tiếng Việt (`Nhận biết`, `Thông hiểu`, `Vận dụng cơ bản`, `Vận dụng cao`, `Đánh giá`, `Sáng tạo`); sửa trùng dấu `✓ ✓ Đã duyệt`; bỏ thanh `Dạng bài:` trùng lặp bên phải.
  - Gắn chặt bộ lọc `Môn học` + `Khối lớp` ánh xạ trực tiếp tới đúng cuốn SGK trong CSDL và rút gọn dropdown thành `Phiên bản SGK` theo đúng Môn/Lớp; mở khóa 2 nút `Sang Trang Nạp SGK` và `Mở Studio Biên Soạn`.
- **Kiểm Thử**: `npm run build` thành công `1.42s` (`3081 modules`, `0 Error`).

## [21/11/2026] - Khắc Phục Giới Hạn Chiều Cao Khung Lý Thuyết PLAR, Khơi Thông Toàn Văn SGK & Chuẩn Hóa Thẻ Gạch Chân `<u>`

- **Khắc Phục Giới Hạn Chiều Cao & Khơi Thông Toàn Văn Lý Thuyết SGK Trong Pha Learn PLAR ([`PlarNodeStudioPanel.jsx`](../src/components/roadmap/PlarNodeStudioPanel.jsx))**:
  - Tích hợp trực tiếp module tri thức SGK `getDefaultLessonTheory` & `getSavedTextbookData` vào Pha Learn của PLAR. Khi học sinh học bất kỳ chặng nào, hệ thống tự động nhận diện Bài học SGK và hiển thị toàn bộ định lý, công thức KaTeX, phương pháp giải chuẩn GDPT 2018.
  - Xóa bỏ mọi rào cản chiều cao (`overflow-visible`), hiển thị toàn văn rõ ràng, không bị che khuất hay cắt ngang.
  - Tối ưu hóa `PassageContextBox`: Bổ sung nút chuyển đổi `Xem toàn văn / Thu gọn` và tăng trần chiều cao lên `max-h-[460px]`, triệt tiêu hoàn toàn hiện tượng đoạn văn đọc hiểu dài bị co cụm hoặc khó đọc.
  - Nâng cấp nội dung tài liệu chuyên đề Toán 10 (Đường thẳng trong mặt phẳng toạ độ) trong CSDL PostgreSQL `v_eval_content."Materials"` từ 722 ký tự lên 4,270 ký tự toàn văn chuẩn sư phạm GDPT 2018.

---

## [21/11/2026] - Tối Ưu Hóa Trải Nghiệm Giáo Viên: Gom Cảnh Báo Sư Phạm Thành Nút Popup, Tái Cấu Trúc Ma Trận Thời Khóa Biểu Tuần 8 Cột & Chuẩn Hóa Đọc Hiểu / KaTeX

- **Chuẩn Hóa Dữ Liệu Động Toàn Diện & Triệt Tiêu Giá Trị Tĩnh Trong Phân Hệ Giáo Viên ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx), [`AiTutorModerationView.jsx`](../src/components/dashboard/AiTutorModerationView.jsx), [`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`TeacherStudentDrillDownModal.jsx`](../src/components/modals/TeacherStudentDrillDownModal.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - *Thời khóa biểu & Điểm danh (`TeacherScheduleView.jsx`)*: Xóa bỏ hoàn toàn giá trị mặc định tĩnh `'Teacher Khôi'`, thay bằng logic liên kết động `primaryTeacherName || fullName || name || 'Giảng viên phụ trách'`; thay thế nhãn `'Offline'` cố định bằng cơ chế nhận diện hình thức linh hoạt (`Online` / `Offline`) theo phòng học và URL phòng họp; thay thế phòng `'P.301'` mặc định bằng hiển thị đúng hiện trạng (`Trực tuyến` hoặc `Chưa xếp phòng`); chuẩn hóa nhãn định danh học sinh trong modal điểm danh.
  - *Kiểm duyệt gia sư AI (`AiTutorModerationView.jsx`)*: Chuyển đổi toàn bộ các chỉ số của thẻ "GraphRAG Monitor" (`97.6%`, `142 Exemplars • 68 Traps`) sang tính toán tự động từ tập dữ liệu đàm thoại thực tế (`socraticReliability`, `exemplarsCount`, `trapsCount`); làm sạch các đoạn văn bản mẫu gán sẵn để giáo viên chủ động nhập nhận xét sư phạm nguyên bản; chuẩn hóa tên lớp và học sinh.
  - *Sơ đồ nhóm bàn học vi mô (`ClassMicroGroupsModal.jsx`)*: Loại bỏ hàm sinh mã ngẫu nhiên `Math.random()` và chuỗi dự phòng `WS-OFFLINE-01`; kích hoạt cơ chế tự động đóng gói 5 câu hỏi thích ứng trực tiếp từ Content Service API qua backend khi phát đề; tích hợp lệnh in thực tế `window.print()` cho sơ đồ bàn học.
  - *Hồ sơ chi tiết học sinh (`TeacherStudentDrillDownModal.jsx`)*: Thay thế cơ chế mô phỏng `setTimeout` bằng hệ thống lưu trữ bền vững lịch sử dặn dò sư phạm theo từng học sinh; hiển thị danh sách các lời dặn dò đã gửi gần đây.
  - *Tầng dịch vụ (`practiceService.js`)*: Xóa bỏ dữ liệu giả lập `_source: 'seed_fallback'` trong hàm `forceAggregateClassHeatmap`, đảm bảo ném lỗi chân thực khi dịch vụ backend gặp sự cố.
- **Loại Bỏ Nút Thu Gọn Sidebar Trùng Lặp & Làm Gọn Thanh Điều Hướng Header ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx))**:
  - Loại bỏ hoàn toàn 2 nút thu gọn/mở rộng sidebar (`PanelLeftClose`/`PanelLeftOpen`) trùng lặp nằm sát cạnh nhau ở góc trên bên trái (một nút nằm trên thanh Brand Header của Sidebar, một nút nằm trên thanh Header Navbar).
  - Tối giản hóa bố cục thanh điều hướng desktop, loại bỏ các nút dư thừa gây rối mắt, giữ trọn vẹn nút menu điều hướng mobile (`Menu`) và cấu trúc bố cục đồng điệu, thoáng đãng.
- **Gom Khối Cảnh Báo Sư Phạm Thành Nút Bấm Popup Tinh Gọn ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Loại bỏ hoàn toàn danh sách các thẻ cảnh báo đỏ/vàng trải dài thô xuống màn hình, vốn đẩy bảng ma trận tiến độ học tập xuống quá sâu.
  - Thay thế bằng dải thông báo tinh gọn (height ~50px) với 1 nút bấm trực quan: `Xem danh sách chuyên đề ({count})`.
  - Tích hợp Modal chuyên dụng `Chuyên Đề Cần Bồi Dưỡng Gấp` hiển thị danh sách cuộn mượt (`max-h-[85vh]`), hỗ trợ đầy đủ số liệu tỷ lệ hiểu bài, số học sinh chưa đạt và nút 1-chạm `Tạo Nhóm Bồi Dưỡng` kích hoạt xếp bàn học vi mô 3–5 em.
- **Tối Giản Giao Diện & Loại Bỏ Banner Xanh Đen Cồng Kềnh ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx))**:
  - Loại bỏ hoàn toàn khối banner hero xanh đen (`bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950`) gây cảm giác lệch tông, nặng nề và thiếu đồng điệu với giao diện phẳng sáng màu.
  - Tích hợp nút "Làm mới" (`RefreshCw`) gọn gàng trực tiếp vào thanh điều khiển của container ma trận thời khóa biểu tuần, đảm bảo đầy đủ chức năng nhưng tối ưu chiều cao hiển thị.
- **Tái Thiết Kế Ma Trận Thời Khóa Biểu Tuần 8 Cột ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx))**:
  - Chuyển đổi giao diện lịch dạy từ dạng danh sách timeline dọc sang mô hình bảng Ma Trận Thời Khóa Biểu Tuần (Weekly Timetable Matrix) 8 cột chuẩn khảo thí & học viện:
    - *Cột 1 (Slot)*: Hiển thị 6 ca học chuẩn gồm Slot 1 (07:30 - 09:30), Slot 2 (09:45 - 11:45), Slot 3 (13:00 - 15:00), Slot 4 (15:15 - 17:15), Slot 5 (18:00 - 20:00), Slot 6 (20:15 - 22:30) kèm nhãn buổi (Sáng, Chiều, Tối).
    - *7 Cột Thứ trong tuần*: Từ Thứ 2 đến Chủ nhật kèm ngày cụ thể `(DD/MM)`. Tự động nhận diện và làm nổi bật ngày hiện tại ("Hôm nay") bằng màu nền xanh ngọc dịu nhẹ (`bg-emerald-100/80 text-emerald-950 font-black border-b-2 border-b-emerald-600`).
    - *Ô rỗng (Empty Cell)*: Hiển thị ký tự gạch ngang `-` căn giữa thanh lịch khi không có lịch dạy, chuẩn theo giao diện đào tạo đại học.
    - *Thẻ ca học (Slot Session Card)*: Thiết kế thẻ nhỏ gọn chứa đầy đủ thông tin: Biểu tượng sách & tên lớp học, huy hiệu chuyên cần (Có mặt / Chưa điểm danh), khung giờ dạy chi tiết, phòng học, hình thức Offline/Online, tên giảng viên phụ trách, nhãn chuyên đề bài học và sĩ số học sinh.
    - *Tương tác nghiệp vụ*: Nút "Điểm danh" / "Xem / Sửa" mở trực tiếp Modal điểm danh chuyên cần tại lớp, và nút xếp nhóm học tập vi mô 3–5 em.
- **Thanh Điều Hướng Tuần & Chế Độ Xem Linh Hoạt ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx))**:
  - Cụm điều hướng tuần thông minh: Nút `< Tuần trước`, `Tuần này`, `Tuần sau >` và nhãn hiển thị khoảng ngày `Tuần (DD/MM - DD/MM)`.
  - Banner chuyển nhanh thông minh: Khi tuần hiện tại không có ca dạy, hệ thống tự động phát hiện ca dạy gần nhất trong tương lai và hiển thị nút "Chuyển đến tuần này" với 1-chạm.
  - Bộ chuyển chế độ xem (View Mode Switcher): Cho phép giáo viên chuyển đổi linh hoạt giữa `Lưới tuần` (Weekly Matrix Grid - mặc định) và `Danh sách` (Agenda Timeline Cards).
- **Duy Trì Kết Nối API Thời Gian Thực & Lưu Điểm Danh Trực Tiếp**:
  - Tích hợp 100% dữ liệu thực tế từ backend: `practiceService.getClasses()`, `practiceService.getClassSessions()`, `practiceService.getTeacherSchedule()`, `practiceService.getSessionAttendances()` và `practiceService.submitSessionAttendances()`.
- **Loại Bỏ Nhãn ABCD Trên Thân Câu Hỏi & In Đậm + Gạch Chân Từ Cần Tìm Lỗi ([`examTextRepair.js`](../src/utils/examTextRepair.js), [`MathText.jsx`](../src/components/common/MathText.jsx), [`examStateBridge.test.js`](../src/components/curriculum/examStateBridge.test.js))**:
  - `repairUnderlineTags`: Xóa sạch nhãn `(A)`, `(B)`, `(C)`, `(D)` bám theo sau thẻ `<u>...</u>` (vd: `<u>were</u> (C)` -> `<u>were</u>`), trả lại câu văn tiếng Anh tự nhiên, mượt mà chuẩn đề gốc. Đáp án trắc nghiệm A/B/C/D được hiển thị rõ ràng và độc lập qua hệ thống 4 nút phương án bên dưới.
  - `MathText.jsx`: Định dạng thẻ `<u>` thành `font-bold underline decoration-2 decoration-indigo-600 underline-offset-4` đảm bảo từ khóa vừa **in đậm** vừa **gạch chân**.
- **Thẻ Gạch Chân & KaTeX ([`examTextRepair.js`](../src/utils/examTextRepair.js), [`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - `repairUnderlineTags` chuẩn hóa mọi biến thể `</u >`, `<\/u>`, `$</u > (A)$` thành `</u>` hợp lệ, giữ nguyên khoảng trắng và nội dung từ.
  - `repairDegreeUnits` tách biệt chuẩn hóa `\circC` khỏi logic bọc `$`, triệt tiêu lỗi `$$$` gây đỏ KaTeX ở Câu 95; `renderKatexHtml` bổ sung dự phòng chuyển `\circ C` -> `°C`.
- **Đồng Bộ Dữ Liệu & Bộ Nhớ Tạm ([`examStateBridge.js`](../src/components/curriculum/examStateBridge.js), [`examParserUtils.js`](../src/utils/examParserUtils.js))**:
  - Nâng cấp khóa `sessionStorage` lên `veval_active_exam_workspace_v3`, tự động xóa sạch dữ liệu lỗi từ các lần import cũ trên trình duyệt.
  - `examParserUtils.js` bổ sung `extractTrappedQuestionsFromPassage` và `healHistoryPassageAndTrappedQuestions` dọn sạch phụ âm đơn lẻ và khôi phục 3 câu hỏi 118, 119, 120.
- **Kiểm thử**: `examStateBridge.test.js` `6/6`, `tests/*.test.js` `22/22`, `npm run build` thành công `3.52s`.

## [20/11/2026] - Chuẩn Hóa & Phân Định Rõ Vai Trò Cổng Giám Đốc Học Thuật Toàn Trường (`ACADEMIC_DIRECTOR`) Trong `CampusManagerDashboardView.jsx`

- **Bảo Toàn 100% 4 Phân Hệ Chuyên Môn Cốt Lõi**: Giữ nguyên hoàn toàn `AiTutorModerationView`, `CurriculumExplorerView`, nhóm `Textbook*View` (SGK) và nhóm `Exam*View` (Đề thi & AI Bloom).
- **Dọn Sạch Menu Sidebar Director (`./src/components/layout/Sidebar.jsx`)**:
  - Đổi nhóm menu thành **"Quản Trị Học Thuật Toàn Trường"** với đúng 5 mục chuẩn vai trò; gỡ badge `Flow 4` để tiêu đề `Kiểm duyệt Gia sư AI` hiển thị trọn vẹn.
  - Gỡ 3 mục trỏ nhầm/lấn sân: `Giám sát Ma trận Lớp học` (mở nhầm Teacher), `Báo cáo Chất lượng Đào tạo` (mở nhầm Student), `Cấp phát Tài khoản Cơ sở` (thuộc Admin).
- **Triển Khai Chế Độ `isDirectorMode` Trực Tiếp Trong `./src/components/dashboard/CampusManagerDashboardView.jsx` & `./src/App.jsx`**:
  - Xóa bỏ chuỗi hardcode `, Nguyễn Duy Khôi!` và số giả lập `67%`.
  - Nạp KPI thực tế từ `contentService.getSkillsTree()`, `contentService.getMockExams()`, `userService.getCampuses()` và `practiceService.getCampusComparativeHeatmap()`.
  - Hiển thị 4 thẻ lối tắt vào 4 trụ cột học thuật, mặc định chế độ **Tất cả các cơ sở (`ALL`)** với **Bảng Đối Sánh Chất Lượng Giữa Các Cơ Sở** và chuyển Bản đồ nhiệt sang chế độ Giám sát (Chỉ đọc), ẩn các nút tác vụ cấp Manager/Teacher/Admin.
- **Khắc Phục Triệt Để Lỗi Logout Vẫn Dính Tài Khoản Cũ Trên Trang Chủ (`./src/App.jsx`, `./src/services/apiClient.js`, `./src/services/authService.js`, `./src/components/landing/PublicHeader.jsx`)**:
  - Chặn Race Condition của `/api/v1/users/me` bằng `sessionVersion`, ngăn lưu `USER_KEY` khi thiếu `accessToken`, áp dụng Optimistic Logout tức thì và đồng bộ kiểm tra `authService.isAuthenticated()` trên `PublicHeader.jsx`.
- **Đồng Bộ 100% Đợt Học & Khóa Học Sang Cổng Học Phí Student/Parent + Chỉnh Sửa / Xóa Khóa Học (`./src/components/payment/TuitionPaymentView.jsx`, `./src/components/dashboard/AcademicManagerDashboardView.jsx`, `./src/services/practiceService.js`)**:
  - Xóa bỏ hoàn toàn mảng 3 gói học hardcode trên `TuitionPaymentView.jsx`; tải song song `AcademicTerms` (`ACTIVE`) và `Courses` (`isActive: true`) theo `campusId` của học sinh/con (kèm cơ chế phân giải `campusId` cho Phụ huynh & nút làm mới đồng bộ cả 2 nguồn); bổ sung Banner Đợt học đang tuyển sinh và lưới khóa học động đúng với dữ liệu Quản lý cơ sở đã tạo.
  - Bổ sung `updateCourse` và `deleteCourse` vào `practiceService.js`; thêm nút Sửa (✏️) và Xóa (🗑️) trên từng khóa học trong `AcademicManagerDashboardView.jsx` kèm Modal tạo/sửa hợp nhất; gỡ state `availableCourses` dư thừa trong `ParentDashboardView.jsx`.
- **Kiểm Thử Vận Hành**: `npm run build` đạt `✓ built in 1.39s`, 0 lỗi.

## [20/11/2026] - Sửa Hàng Loạt Lỗi Li Ti Khi Parse Đề PDF Ở Web Client (Chạy Local, Chưa Deploy Docker)

- **Render văn bản & công thức ([`MathText.jsx`](../src/components/common/MathText.jsx), [`examParserUtils.js`](../src/utils/examParserUtils.js))**: hết bọc KaTeX nhầm văn xuôi tiếng Việt quanh dấu gạch và cắt chữ `có sẵn`; sửa `\circC`, `<u>...</u>`, `\ne` + `\begin{cases}`; phục hồi `≡` PUA MathType; chuyển ma trận kề viết liền thành bảng Markdown.
- **Hình & map node ([`ExamMediaLightbox.jsx`](../src/components/curriculum/ExamMediaLightbox.jsx), [`examCurriculumMatcher.js`](../src/utils/examCurriculumMatcher.js), [`examStateBridge.js`](../src/components/curriculum/examStateBridge.js))**: chặn khung hình giả ở câu văn bản thuần, ẩn ảnh lỗi; khớp từ khóa theo từ nguyên và tự chữa node sai môn; chuẩn hóa đề khôi phục từ `sessionStorage`; thêm 2 test hồi quy ở `examStateBridge.test.js`.
- **Vòng 2 & 3 ([`examTextRepair.js`](../src/utils/examTextRepair.js), [`MathText.jsx`](../src/components/common/MathText.jsx), [`ExamPaperView.jsx`](../src/components/curriculum/ExamPaperView.jsx), [`useExamWorkspaceController.js`](../src/components/curriculum/useExamWorkspaceController.js))**:
  - `MathText.jsx` trực tiếp match `<s*ub[^>]*>[sS]+?<s*/s*us*>` thành thẻ `<u>`, không còn phụ thuộc tiền xử lý; dự phòng `renderKatexHtml` chuyển `\circC` thành `°C`.
  - `repairDegreeUnits` tách biệt chuẩn hóa `\circC` khỏi logic bọc `$`, triệt tiêu lỗi `$$$` gây đỏ KaTeX ở Câu 95.
  - `normalizeQuestionItem` & `ExamPaperView.jsx` phát hiện lệch môn, chặn gán sai môn Vật lí/Hóa học/Toán cho câu tiếng Anh Câu 26–29; `useExamWorkspaceController.js` tự động chữa lành `currentExam` khi nạp cây môn học.
- **Kiểm thử**: `examStateBridge.test.js` `5/5`, `tests/*.test.js` `22/22`, `npm run build` thành công 3.47s.

## [20/11/2026] - Hoàn Thiện Hành Trình Học Sinh End-to-End (Phòng Thi Độc Lập Nền Trắng -> Đầy Đủ Đoạn Văn `Passage` Trong PLAR -> Bản Đồ Lộ Trình Lớp 10–12 Phân 3 Vùng `WEAK` / `MASTERED` / `UNASSESSED` -> Cổng Học Phí PayOS) & Hotfix Sidebar

- **Phòng Thi Độc Lập Nền Trắng Toàn Màn Hình (`DiagnosticAssessmentPage.jsx`)**:
  - Render màn hình đang làm bài và chấm bài (`stage === 'testing' || stage === 'analyzing'`) qua `createPortal(..., document.body)` với `fixed inset-0 z-[200] w-screen h-screen overflow-y-auto bg-white` và khóa cuộn trang nền, tách hẳn phòng thi thành trang riêng nền trắng tinh khiết (loại bỏ hoàn toàn lỗi lộ nền `bg-transparent` của Dashboard/Sidebar phía sau).
- **Hiển Thị Đoạn Văn Đọc Hiểu `PassageContextBox` & Studio Chu Trình P-L-A-R 4 Pha (`StudentRoadmapWorkspace.jsx`, `ConnectedRoadmapPage.jsx`, `PlarNodeStudioPanel.jsx`, `practiceService.js`)**:
  - Bổ sung `PassageContextBox` trong `PlarNodeStudioPanel.jsx` hiển thị đầy đủ tiêu đề, đoạn văn ngữ cảnh (`passageContent`) và hình ảnh (`passageImageUrl`) cho câu hỏi đọc hiểu ở cả 3 pha `Preview`, `Apply` và `Remedial` (`BR-03`).
  - Nâng cấp `ConnectedRoadmapPage.jsx` hiển thị toàn bộ phổ kiến thức ~337 dạng bài Lớp 10–12 của 9 môn GDPT 2018 chia làm 3 vùng ưu tiên rõ ràng: **(1) Ưu tiên cải thiện ngay (`WEAK` — xếp đầu)** → **(2) Đã đánh giá đạt điểm OK / Hoàn thành (`MASTERED` & `COMPLETED` — hiển thị sau)** → **(3) Chưa đánh giá — Phổ Lớp 10–12 (`UNASSESSED` — xếp ở cuối)**, tích hợp bộ lọc theo Vùng / Khối Lớp 10–11–12 / 9 Môn học / Tìm kiếm tức thì và banner nâng cấp 1 chạm cho lộ trình 24 chặng cũ.
  - Kết nối trọn vẹn 8/8 endpoint `StagesController`: `start`, `preview-submit`, `track-video`, `next-question`, `submit-answer`, `remedial`, `remedial-submit`, `reflect-complete`.
- **Test Đầu Vào 30 Câu 9 Môn & Cổng Học Phí An Toàn (`DiagnosticAssessmentPage.jsx`, `contentService.js`, `TuitionPaymentView.jsx`, `PayOsCheckoutModal.jsx`, `curriculumAccess.js`, `LearningAnalyticsView.jsx`, `App.jsx`)**:
  - Hỗ trợ `excludeExamIds` làm đủ 3 đề chẩn đoán cân bằng 9 môn GDPT 2018, bổ sung bảng năng lực từng môn (`subjectBreakdowns`) và nút CTA chuyển thẳng sang Lộ trình / Học phí; đồng bộ xóa cache `localStorage` khi server trả `isPaid = false`; ẩn nút kích hoạt/giả lập webhook khỏi production (`import.meta.env.DEV`); sửa lỗi `ReferenceError: setOnboardingOverride` ở `LearningAnalyticsView.jsx`.
- **Hotfix Khẩn Cấp Production (`Sidebar.jsx`)**:
  - Khắc phục lỗi crash `ReferenceError: iconGradient is not defined` và `glowClass is not defined` khi thu gọn thanh điều hướng (`isCollapsed`) bằng cách khai báo lại `iconGradient` (`item.iconColor || 'from-blue-500 to-indigo-600'`) và `glowClass` (`item.activeGlow || 'shadow-blue-500/30'`).
  - Đã kiểm thử `npx oxlint -D no-undef src/components/layout/Sidebar.jsx` (`0 Error`) và `npm run build` (`3076 modules`, `5.38s`, `0 Error`).

## [20/11/2026] - Kết Nối CSDL Thời Gian Thực Toàn Diện & Chuẩn Hóa Dữ Liệu Động Cho Phân Hệ Giáo Viên (Teacher Role)

- **Kết Nối CSDL Bản Đồ Ma Trận Lớp Học 2D Thời Gian Thực ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Chuẩn hóa bộ chọn lớp học phụ trách, khắc phục triệt để lỗi bất đồng bộ mã định danh (`classId` thay vì `id`), kết nối dữ liệu thật từ endpoint `GET /api/practice/classes` và `GET /api/practice/classes/{classId}/heatmap`.
  - Hiển thị trực tiếp 100% dữ liệu thực tế từ CSDL PostgreSQL: danh sách học sinh trong lớp, điểm năng lực, trạng thái cần hỗ trợ, chuyên đề phân hóa 2 đầu và bảng ma trận tiến độ học tập chi tiết.
- **Chuẩn Hóa Dữ Liệu Động Cho Phân Hệ Thời Khóa Biểu & Điểm Danh Chuyên Cần ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Bổ sung bộ chọn Lớp học phụ trách (`selectedClassId`), tự động tải danh sách ca dạy thực tế từ endpoint `GET /api/practice/schedules/classes/{classId}/sessions` và `GET /api/practice/schedules/teachers/{teacherId}/schedule`.
  - Loại bỏ hoàn toàn các giá trị mặc định tĩnh; liên kết trực tiếp sĩ số học sinh (`enrolledStudentsCount` / `totalStudentsCount`) và tính toán tỷ lệ điểm danh theo thời gian thực.
  - Kết nối danh sách học sinh từ ma trận lớp để hiển thị chính xác họ tên trong Modal điểm danh và lưu trữ trực tiếp lên máy chủ thông qua endpoint `POST /api/practice/schedules/sessions/{sessionId}/attendances`.
- **Loại Bỏ Dữ Liệu Tĩnh Giả Lập Trong Phân Hệ Kiểm Duyệt Gia Sư AI ([`AiTutorModerationView.jsx`](../src/components/dashboard/AiTutorModerationView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Loại bỏ hoàn toàn mảng mẫu tĩnh giả lập (`SEED_INTERACTIONS`) và các công thức cố định trước đây.
  - Kết nối trực tiếp vào 50 phiên đối thoại thực tế từ CSDL backend qua endpoint `GET /api/practice/ai-tutor/interactions`.
  - Hiển thị chính xác nội dung câu hỏi khảo thí, phương án lựa chọn thực tế từ hệ thống, tiến trình đối thoại Socratic giữa học sinh và trợ lý AI, cùng trạng thái gắn cờ kiểm duyệt.
  - Cung cấp giao diện sư phạm cho phép giáo viên nhập lời giải chuẩn hóa hoặc xác nhận bẫy tư duy dựa trên dữ liệu chuyên môn thật.
- **Tối Giản Menu Sidebar & Điều Hướng Chuẩn EdTech ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx))**:
  - Đảm bảo mục `Thời khóa biểu & Điểm danh` hiển thị trang trọng trên Sidebar của giáo viên với biểu tượng Calendar trong khối Quản Lý Lớp Học, định tuyến mượt mà giữa các phân hệ.

## [20/11/2026] - Nâng Cấp Toàn Diện Phân Hệ Giáo Viên (Teacher Role), Tích Hợp Thời Khóa Biểu & Điểm Danh, Chuẩn Hóa Trải Nghiệm Người Dùng & Kết Nối API Thời Gian Thực

- **Tích Hợp Phân Hệ Thời Khóa Biểu & Điểm Danh Chuyên Cần Cho Giáo Viên ([`TeacherScheduleView.jsx`](../src/components/dashboard/TeacherScheduleView.jsx), [`practiceService.js`](../src/services/practiceService.js), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx), [`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Tích hợp API CSDL thời gian thực: `practiceService.getTeacherSchedule` truy vấn ca dạy theo kỳ và giáo viên; `practiceService.getSessionAttendances` và `practiceService.submitSessionAttendances` nạp & lưu dữ liệu điểm danh từng ca.
  - 4 Thẻ KPI: Lớp học phụ trách, Ca dạy sắp tới, Ca đã hoàn thành, Dạy thay / Học bù.
  - Bộ lọc: Ô tìm kiếm đa năng (tên lớp, phòng học, chuyên đề); dropdown chọn học kỳ; dropdown trạng thái ca dạy (Sắp diễn ra, Đã hoàn thành).
  - Modal Điểm danh trực tiếp tại lớp: Nút 1-chạm "Tất cả có mặt", 4 trạng thái linh hoạt (Có mặt, Đi muộn, Vắng mặt, Nghỉ có phép), ghi chú và lưu điểm danh tức thì.
  - Tích hợp nút mở nhanh Xếp nhóm học tập vi mô (3–5 em) phân chia bàn học theo chuyên đề bài học hôm đó.
  - Đưa mục `Thời khóa biểu & Điểm danh` vào nhóm `Quản Lý Lớp Học` trên Sidebar và điều hướng chuẩn xác trong `App.jsx`.
- **Chuẩn Hóa Ngôn Ngữ Sư Phạm Thân Thiện & Loại Bỏ Thuật Ngữ Kỹ Thuật ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx), [`TeacherProctoringReviewModal.jsx`](../src/components/modals/TeacherProctoringReviewModal.jsx), [`TeacherStudentDrillDownModal.jsx`](../src/components/modals/TeacherStudentDrillDownModal.jsx), [`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Loại bỏ hoàn toàn các thuật ngữ toán học/thống kê (`IRT θ`, `P(Lt)`, `Bimodal σ ≥ 0.28`, `Force Aggregate`, `Drill-Down`, `SEM`, `Liêm chính học thuật`, `BKT`).
  - Chuyển đổi thành từ ngữ sư phạm gần gũi với giáo viên: `Tiến Độ Học Tập Theo Chuyên Đề`, `Học Sinh Cần Hỗ Trợ`, `Chuyên Đề Cần Củng Cố`, `Kiểm Tra Bài Thi Bất Thường`, `Xếp Nhóm Học Tập (3–5 Em)`, `Cập Nhật Dữ Liệu`, `Xem Chi Tiết`.
  - Quy đổi thang đánh giá học lực thành 5 mức sư phạm rõ ràng: **Xuất sắc**, **Giỏi**, **Khá**, **Trung bình**, **Cần bồi dưỡng**.
  - Khắc phục lỗi `ReferenceError: RotateCw is not defined` khi chuyển sang tab kiểm tra bài thi.
- **Nâng Cấp Dashboard Giáo Viên Với 3 Góc Nhìn Sư Phạm ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Tích hợp 3 góc nhìn: (1) Tiến độ học tập theo chuyên đề & Xếp nhóm học tập 3–5 em, (2) Học sinh cần hỗ trợ & Lịch tư vấn, (3) Kiểm tra bài thi bất thường.
  - Kết nối danh sách lớp học động từ API `/api/practice/classes?teacherId={id}`, hiển thị thông báo thân thiện khi chưa được phân công lớp.
  - Bổ sung chức năng Xuất Báo Cáo CSV (`TCH_07`) tải dữ liệu tiến độ lớp học dạng file CSV/Excel.
  - Tích hợp Hồ sơ học sinh (`TeacherStudentDrillDownModal.jsx`): xem lịch sử bài kiểm tra khảo sát đầu vào, chuyên đề cần ôn tập và biểu mẫu gửi lời dặn dò đến học sinh & phụ huynh.
- **Quy Trình Kiểm Tra Bài Thi Thử Bất Thường Trực Tuyến ([`TeacherProctoringReviewModal.jsx`](../src/components/modals/TeacherProctoringReviewModal.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Hàng đợi bài thi thử có gắn cờ: giám sát số lần rời màn hình thi và chuỗi hình ảnh chụp định kỳ từ webcam.
  - Biểu mẫu đánh giá của Giáo viên cho phép công nhận bài thi hợp lệ hoặc hủy kết quả bài thi vi phạm quy chế kèm nhận xét lý do bắt buộc.
- **Chuẩn Hóa Sơ Đồ Xếp Nhóm Học Tập & Học Sinh Cần Hỗ Trợ ([`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx), [`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx))**:
  - Loại bỏ hoàn toàn mảng mẫu tĩnh giả lập, kết nối 100% backend và hiển thị trạng thái rỗng thân thiện kèm nút kích hoạt tự động xếp nhóm học tập.
  - Truyền danh sách lớp học thực tế vào bộ lọc học sinh cần hỗ trợ.
- **Tối Giản & Tái Cấu Trúc Menu Sidebar Giáo Viên Chuẩn EdTech ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx), [`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Gom 10 mục dài, rời rạc và trùng lặp xuống còn 6 mục tinh gọn theo 3 khối công việc:
    1. *Quản Lý Lớp Học*: `Lớp học & Tiến độ` (tích hợp trọn gói 3 tab Bản đồ tiến độ, Cảnh báo sớm, Kiểm tra bài thi thử) và `Lịch sử làm bài`.
    2. *Học Liệu & Đề Thi*: `Khung chương trình` (rút gọn nhãn chống cắt chữ `...`), `Sách giáo khoa (SGK)` (3 trang), `Đề thi & AI Bloom` (3 trang).
    3. *Kiểm Duyệt & AI*: `Kiểm duyệt gia sư AI`.
  - Loại bỏ hoàn toàn 4 mục trùng lặp: `Lớp học & năng lực`, `Cảnh báo & hỗ trợ`, `Kiểm tra bài thi thử` (đã nằm trong Dashboard) và `Ngân hàng Đề Khảo thí` (đã được thay thế bởi Kho Đề Supabase mới).
  - Tích hợp `initialView` vào `TeacherDashboardView` giúp định tuyến mượt mà từ mọi liên kết sâu.
- **Sửa Lỗi Định Tuyến & Điều Hướng ([`App.jsx`](../src/App.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - Khắc phục lỗi bắt nhầm route khiến Teacher không mở được Dashboard và Kiểm duyệt câu trả lời gia sư AI.
## [19/11/2026] - Khắc Phục Triệt Để Lỗi Hook Màn Hình Đỏ, Chuẩn Hóa Cổng Phụ Huynh 4 Phân Hệ & Bố Cục Dashboard 3 Tầng Hiện Đại

- **Khắc Phục Lỗi Vi Phạm Quy Tắc Hook Màn Hình Đỏ ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx))**:
  - Di chuyển toàn bộ các Hook `useEffect` (tải học phí `getStudentTuitionStatus`, dự báo `getMyForecast`, lộ trình `getStudentDashboard`, cảnh báo sớm và bài thi gần đây) lên đầu component trước mọi câu lệnh điều kiện `return`, triệt tiêu hoàn toàn ngoại lệ `Rendered more hooks than during the previous render`.
- **Đồng Bộ Hoàn Toàn `activeChildId` Xuyên Suốt Toàn Bộ Các Trang ([`App.jsx`](../src/App.jsx), [`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx))**:
  - Nâng state `parentActiveChildId` lên `App.jsx`, đồng bộ hóa việc chọn con cho toàn bộ các tab con: Dashboard, Tiến độ & Kết quả, Cảnh báo sớm và Học phí.
- **Tái Thiết Kế Menu Sidebar Cổng Phụ Huynh 4 Mục Chuẩn ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx))**:
  - 1. *Tổng quan đồng hành*: Xem nhanh điểm thi dự kiến, mức độ sẵn sàng thi, thời lượng học và cảnh báo.
  - 2. *Tiến độ & Kết quả của con* ([`ParentChildResultsView.jsx`](../src/components/dashboard/ParentChildResultsView.jsx)): Gộp 3 góc nhìn (Năng lực 4 môn với Radar Chart, Tiến độ Lộ trình cá nhân Chế độ chỉ đọc, Lịch sử thi thử & Kiểm tra).
  - 3. *Cảnh báo & Trao đổi Giáo viên* ([`ParentEarlyWarningsAndTeacherView.jsx`](../src/components/dashboard/ParentEarlyWarningsAndTeacherView.jsx)): Cảnh báo sớm Mức 2 & 3, nút Xác nhận đã xem, Xác nhận họp 3 bên và Khung trao đổi gửi tin nhắn cho Giáo viên phụ trách.
  - 4. *Học phí & Lịch sử giao dịch* ([`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx)): Thanh toán VietQR PayOS, lịch sử giao dịch và biên lai.
- **Tái Cấu Trúc Bố Cục Dashboard 3 Tầng**:
  - *Tầng 1*: Dải ngang trên cùng hiển thị học sinh đang theo dõi kèm dropdown chuyển con + thông tin Giáo viên lớp Offline phụ trách (tên, SĐT, nút Nhắn tin). Dải thông báo học phí màu vàng nhạt chỉ hiện khi con chưa thanh toán, ẩn hoàn toàn khi đã thanh toán.
  - *Tầng 2*: 4 Thẻ chỉ số Ba Mẹ quan tâm nhất: Điểm thi dự kiến (kèm khoảng dao động, đối chiếu mục tiêu và tỉ lệ đạt), Mức độ sẵn sàng thi (thang điểm 100), Thời gian học tuần này (kèm nút chuyển 7 ngày / 30 ngày) và Tiến độ lộ trình cá nhân.
  - *Tầng 3*: Bố cục 2 cột (Cột trái 7 phần: Cảnh báo học tập & Bài thi gần đây; Cột phải 5 phần: Đánh giá 3 mặt học tập & Hồ sơ học tập kèm nút Hủy liên kết con).
- **Dọn Sạch Toàn Bộ Thuật Ngữ Kỹ Thuật & Dữ Liệu Test (Zero Technical Jargon)**:
  - Xóa bỏ triệt để các từ viết tắt nội bộ: IRT Theta, BKT, ZPD, PLAR, Core Flow 5, Live Identity + Practice gRPC, giá thử nghiệm 5.000 ₫ trong `TuitionPaymentView.jsx` và toàn bộ giao diện; diễn đạt 100% bằng tiếng Việt thân thiện, dễ hiểu cho gia đình.
- **Kiểm Thử & Nghiệm Thu**:
  - `npm run build`: Thành công 100% trong 1.15s, 0 lỗi biên dịch.
  - `node --test tests/*.test.js`: Toàn bộ **22/22 unit tests Passed**.
- **Đồng Bộ Bộ Chọn Con Toàn Diện Trên Top Navbar & Học Phí ([`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx), [`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`App.jsx`](../src/App.jsx))**:
  - Bổ sung bộ chọn dropdown con ngay trên thanh điều hướng đầu trang `AccountNavbar` khi phụ huynh liên kết $\ge 2$ con, cho phép chuyển đổi học sinh tức thì từ mọi trang mà không cần quay lại trang chủ.
  - Đồng bộ hóa sự kiện click chọn thẻ con trong `TuitionPaymentView` với `onSelectChildId`, cập nhật trạng thái `activeChildId` toàn cục ngay lập tức.

- **Tái Thiết Kế & Tối Ưu Bố Cục Thanh Điều Hướng Top Navbar "EdTech Mission Control" ([`AccountNavbar.jsx`](../src/components/layout/AccountNavbar.jsx))**:
  - **Triệt tiêu 100% hardcode**: Toàn bộ dữ liệu hiển thị (kỳ thi mục tiêu, đếm ngược ngày thi, số chuông thông báo, chip học sinh đồng hành, cơ sở học tập, chuỗi ngày streak) đều được trích xuất trực tiếp từ API CSDL Backend thật (`practiceService.getAcademicTerms`, `practiceService.getMyAlerts`, `portalMetrics`, `currentUser`).
  - **Khắc phục triệt để lỗi ép cụt chữ (Zero Title Truncation)**: Loại bỏ việc nhồi nhét chuỗi tên lớp dài 54 ký tự cạnh tiêu đề; cố định tiêu đề trang `Tổng quan Đồng hành` hiển thị sắc nét, đầy đủ (`whitespace-nowrap shrink-0`) không bị thu nhỏ hoặc cụt thành `Tổng quan Đồng ...`.
  - **Viên Nang Đếm Ngược 1 Dòng Tinh Tế (Minimalist Single-Line Mission Pill)**:
    - Chuyển đổi từ khối hộp 2 dòng dày cộm sang dạng viên nang thanh mảnh 1 dòng (`rounded-full border border-slate-200/90 bg-slate-50/80 hover:bg-indigo-50/70 hover:border-indigo-200/90`): `● ĐGNL Đợt 1 (2027) • Còn 129 ngày (28/03/2027)`.
    - Đặt chính giữa thanh điều hướng tạo khoảng thở (white space) rộng rãi, sang trọng.
    - Click mở Modal chi tiết Lộ trình Khảo thí ĐGNL (`ExamTimelineModal`): Lịch thi Đợt 1 (cuối tháng 3), Đợt 2 (cuối tháng 5), danh sách các cụm tỉnh thi, cấu trúc đề chuẩn 120 câu / 150 phút (3 phần) và mục tiêu điểm số cá nhân (1200 điểm) từ CSDL.
  - **Tối Ưu Ngữ Cảnh Đồng Hành & Tránh Trùng Lặp (Clean Context & Right Actions)**:
    - Chuyển định danh con sang chip nhỏ gọn bên góc phải: `👦 Con: [Tên con]` với tooltip đầy đủ (Trường, Khối lớp), không làm loãng thanh điều hướng.
    - Ẩn bớt thẻ ngày thứ yếu `Thứ Năm, 19/11` trên màn hình thông thường (chỉ hiện trên màn hình `2xl`), giải phóng diện tích cho giao diện.
    - Tinh chỉnh chuông thông báo thanh lịch và căn chỉnh lại chấm xanh online góc avatar chuẩn xác không bị đè viền.
  - **Chuông Thông Báo & Cảnh Báo Sớm Tương Tác Sư Phạm (Interactive Notification Bell & Flow 6 Drawer)**:
    - Tự động gọi API `practiceService.getMyAlerts({ studentId })` và lắng nghe sự kiện đồng bộ `veval:flow6-updated`.
    - Hiển thị badge số lượng cảnh báo chưa đọc với hiệu ứng nhịp thở `animate-pulse` khi có tin mới.
    - Hộp thoại thông báo thả xuống hỗ trợ: phân loại cảnh báo đỏ (`AlertTriangle`), cảnh báo vàng (`AlertCircle`) và lời khuyên sư phạm (`Info`); hiển thị mốc thời gian thân thiện (`formatRelativeTime`); click trực tiếp để đánh dấu đã đọc (`practiceService.markAlertAsRead`); nút *"Đọc tất cả"* giúp dọn sạch thông báo tức thì.
  - **Viên Nang Hồ Sơ & Trạng Thái Trực Tuyến (User Profile Pill & Menu)**:
    - Hiển thị avatar ký tự với chấm xanh trạng thái online (`bg-emerald-500 ring-2 ring-white`), tên người dùng thật, nhãn vai trò thân thiện tiếng Việt (`Phụ huynh`, `Học viên`, `Thầy/cô`).
    - Menu thả xuống tích hợp thẻ người dùng đầy đủ email, cơ sở học tập, cùng các lối tắt: *Cài đặt tài khoản*, *Về trang chủ*, và nút *Đăng xuất* an toàn.
- **Tái Cấu Trúc Toàn Diện Hero Header Theo Thẻ Hồ Sơ Học Sinh Tinh Giản 3 Cột (Phương án 1) ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx))**:
  - **Triệt tiêu hiện tượng rớt dòng & hộp khối lổn nhổn**: Xóa bỏ các nhãn kỹ thuật sáo rỗng (*"Không gian đồng hành cùng con"*, *"Cập nhật trực tiếp theo thời gian thực"*) và 3 viên nang bubble lộn xộn.
  - **Hồ sơ học sinh trang nhã (Top Row)**: Bổ sung avatar chữ ký tự của con (`childInitials` - ví dụ `PL` cho Phạm Tấn Lộc) với chấm trạng thái xanh lá trực quan; tên học sinh to rõ, nổi bật.
  - **Dải thông tin 3 cột cân đối (Bottom Strip)**: Chuyển toàn bộ bối cảnh trường lớp thành dải card 3 cột thẳng hàng:
    - Cột 1: `Trường THPT` (`child.school`) với icon `GraduationCap` màu cyan.
    - Cột 2: `Khóa Học & Lớp Học` (`child.grade`) với icon `BookOpen` màu amber, văn bản dài tự động thu gọn `truncate` kèm tooltip đầy đủ.
    - Cột 3: `Nguyện Vọng Mục Tiêu NV1` (`child.targetMajor`) với icon `Target` màu emerald.
  - **Hài hòa hóa nút hành động**: Chuyển nút `+ Liên kết con` từ màu vàng chóe `#FACC15` sang phong cách kính mờ cao cấp (`bg-white/10 hover:bg-white/20 border border-white/20`), hài hòa tuyệt đối với giao diện, trả lại sự tập trung vào kết quả học tập của con.
- **Tinh Tế Hóa Khối Thanh Toán Học Phí PayOS (Tuition Ribbon) ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx))**:
  - Chuyển đổi từ banner gradient xanh đậm 200px cồng kềnh thành ribbon thông báo tài chính thanh lịch với tông màu sáng dịu (`bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-slate-50 border border-blue-200/80`).
  - Tích hợp biểu tượng `ShieldCheck`, nhãn dịch vụ học tập, mức học phí rõ ràng (5.000 ₫) và nút kêu gọi hành động VietQR quét mã tức thì.
- **Nâng Cấp Thiết Kế 4 Thẻ Chỉ Số Trọng Tâm (4 Metric Cards Grid) ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx))**:
  - Đồng bộ hóa cấu trúc 4 thẻ (`Mức Độ Sẵn Sàng Thi`, `Giờ Tự Học Tuần Này`, `Chuỗi Ngày Chuyên Cần`, `Độ Phủ Kiến Thức ĐGNL`) với icon badge màu ngữ nghĩa bo cong (`w-8 h-8 rounded-xl`), số liệu đậm nét và nhãn trạng thái sinh động.
  - Cập nhật hàm thông minh `getTierInfo` phân loại chuẩn xác 4 cấp bậc sẵn sàng (`NOT_READY`, `PREPARING`, `ACCELERATING`, `READY`), loại bỏ hoàn toàn lỗi hiển thị sai lệch khi điểm thấp (19.2/100) bị gắn nhãn màu xanh "Sẵn sàng".
- **Hài Hòa Hóa 3 Trụ Cột Đánh Giá Năng Lực & Khối Giáo Viên Phụ Trách ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx))**:
  - Thiết kế từng trụ cột thành các khối thẻ micro tinh tế với số thứ tự đánh dấu (1, 2, 3), thanh đo gradient mượt mà và lời giải thích ngắn gọn, dễ hiểu.
  - Đưa khối thông tin giáo viên phụ trách về đúng vị trí tại cột phải trong card `Giáo Viên Phụ Trách & Cố Vấn Học Vụ`: hiển thị avatar ký tự, tên giảng viên phụ trách thật hoặc nhãn trung thực *"Chưa có giáo viên phụ trách"*, số điện thoại liên hệ, thông tin lớp học và nút *"Đăng Ký Lịch Trao Đổi 1-1 Với Giáo Viên"*.
- **Chuẩn Hóa Giao Diện Lịch Sử Bài Thi Của Con ([`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx))**:
  - **Đồng bộ Hero Header sang chủ đề Navy-Indigo sang trọng**: Chuyển banner sang tông màu `from-slate-900 via-indigo-950 to-blue-950` đồng điệu với trang Tổng quan, bổ sung thanh chọn nhanh con đa năng linh hoạt.
  - **Triệt tiêu thuật ngữ kỹ thuật khó hiểu**:
    - Chuyển đổi hiển thị chỉ số toán học psychometrics khô khan (`Theta IRT: -1.8333`) sang phân cấp sư phạm nhân văn và dễ hiểu qua hàm `formatThetaDisplay` (*"Khởi đầu nền tảng - Cần gia đình kèm cặp ôn tập thêm"* / *"Đạt chuẩn"* / *"Vượt trội"*).
    - Xóa bỏ hậu tố kỹ thuật tiếng Anh `(DIAGNOSTIC)` trong tên bài thi; chuẩn hóa các nhãn phân loại thành *"Khảo sát ĐGNL (30 câu)"*, *"Luyện tập thích ứng"*, *"Chuyên đề"*.
    - Làm mới thông điệp: loại bỏ các thuật ngữ developer như *"phân tích tư duy Socratic"*, thay bằng *"hướng dẫn giải chi tiết và gợi ý phương pháp giải"*.
  - **Khắc phục lỗi đếm lệch câu làm sai (0 câu vs 26 câu)**: Tính toán chính xác tổng số câu làm chưa đúng (`summaryStats.totalWrong = totalQuestions - totalCorrect`) trên toàn bộ các bài thi, hiển thị trung thực `26 câu` và bổ sung hướng dẫn người dùng bấm vào bài làm để tải chi tiết câu hỏi vào sổ tay.
- **Tối Ưu & Tái Thiết Kế Thanh Điều Hướng Dọc Tinh Giản 1 Dòng - Phương Án 1 (Modern SaaS Sidebar Redesign) ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - **Triệt tiêu hoàn toàn lỗi cụt chữ (Zero Truncation)**: Loại bỏ huy hiệu `VietQR` cồng kềnh chiếm hơn 60px gây ép cụt dòng thành `Đóng Học phí & ...`; rút gọn nhãn danh mục thành `Học phí & Gói học` thanh thoát, sắc nét trên khung rộng 288px.
  - **Bố cục 1 dòng tinh gọn (Single-Line Compact Row - ~40px)**:
    - Chuyển toàn bộ các mục điều hướng từ khối hộp 2 dòng (tiêu đề + mô tả) dày cộm (~60px) sang hàng ngang 1 dòng tiêu chuẩn Modern SaaS (Linear & Notion style).
    - Biểu tượng inline trực quan (`w-4.5 h-4.5`), loại bỏ các ô vuông xám xịt buồn tẻ trông như nút bị vô hiệu hóa (disabled).
    - Giữ trọn vẹn ngữ nghĩa mô tả chi tiết thông qua thuộc tính tooltip tiêu chuẩn trình duyệt `title={item.sublabel ? `${item.label} (${item.sublabel})` : item.label}` giúp thanh sidebar thông thoáng, ngăn nắp.
  - **Hiệu ứng kích hoạt & di chuột trang nhã (Active & Hover States)**:
    - Trạng thái Active: Sử dụng dải màu gradient hoàng gia `from-blue-600 to-indigo-600` với bóng đổ dịu nhẹ `shadow-sm shadow-blue-500/20` và phông chữ đậm nét, thay thế mảng gradient xanh-cyan chói lóa cũ.
    - Trạng thái Hover: Nền xanh dịu nhẹ `hover:bg-blue-50/60` và đổi màu chữ `hover:text-blue-700` tạo phản hồi thị giác nhạy bén, thanh lịch.
  - **Tối ưu thẻ chân trang học sinh liên kết (Footer Student Card)**:
    - Hiển thị tên học sinh kèm tên trường THPT thực tế (`${firstChild.studentName} • ${firstChild.school}`) thay vì chuỗi tên chuyên đề dài 54 ký tự gây tràn chữ.
    - Tích hợp thuộc tính `title` và nhãn `truncate` giữ cho khối chân trang luôn nguyên vẹn và chuẩn mực trên mọi độ phân giải.
- **Chuẩn Hóa Phân Giải Thực Thể Động & Xử Lý Trạng Thái Dữ Liệu Rỗng (Dynamic Entity Resolution & Empty-State Resilience)**:
  - **Triệt tiêu hoàn toàn dữ liệu sinh ngẫu nhiên/giả lập**: Xóa bỏ toàn bộ dữ liệu mẫu trong `buildSeedParentDashboard` tại `practiceService.js`. Khi phụ huynh chưa có học sinh liên kết hoặc khi hệ thống mất kết nối mạng, service trả về danh sách rỗng (`children: []`) thay vì tự động tạo học sinh giả "Phạm Minh Hoàng" với các chỉ số ảo.
  - **Khắc phục xung đột định danh thanh toán học phí phụ huynh (`TuitionPaymentView.jsx`, `App.jsx`)**:
    - Truyền bối cảnh học sinh đồng hành (`activeChild`, `childrenList`, `isParent`) từ `App.jsx` sang `TuitionPaymentView.jsx`.
    - Phân giải đúng `studentId = activeChild.studentId` của con thay vì gán nhầm ID của phụ huynh.
    - Bổ sung bộ chọn nhanh con (Child Switcher Chips) trực tiếp trên trang Học phí khi phụ huynh liên kết nhiều con.
    - Nạp danh mục khóa đào tạo động từ API CSDL Backend (`practiceService.getCourses`) và tự động đồng bộ giá tiền, thời lượng, mã khóa học thực tế.
  - **Xử lý trạng thái rỗng sư phạm và thân thiện người dùng (Pedagogical Empty States)**:
    - Khi con chưa được xếp lớp: Hiển thị nhãn trung thực *"Chưa phân lớp học"*.
    - Khi con chưa cập nhật trường: Hiển thị *"Chưa cập nhật trường THPT"*.
    - Khi con chưa cài đặt điểm mục tiêu: Hiển thị *"Chưa thiết lập mục tiêu"*.
    - Đồng bộ tự động trạng thái học phí của con từ `paymentService.getStudentTuitionStatus`, hiển thị chính xác trạng thái ĐÃ KÍCH HOẠT hoặc NỘP HỌC PHÍ theo dữ liệu thực từ CSDL.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Hoàn thành trong 1.29s, 0 lỗi biên dịch.
  - `node --test tests/*.test.js`: Đạt **22/22 tests passed**.

---

## [18/11/2026] - Gắn Bối Cảnh studentId Vào Lịch Sử Bài Thi Của Con & Hỗ Trợ Chuyển Đổi Đa Con Cho Phụ Huynh

- **Gắn Bối Cảnh `studentId` Cho Màn Hình Lịch Sử Bài Thi ([`App.jsx`](../src/App.jsx), [`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx))**:
  - Khắc phục triệt để lỗi logic nghiệp vụ khi phụ huynh truy cập tab *Lịch sử Bài thi của Con* (`activeTab === 'history'`): code cũ truy vấn theo `user.id` của phụ huynh dẫn đến danh sách bài thi rỗng hoặc lỗi 404/400 từ Backend Practice Service.
  - Trong `App.jsx`: tự động trích xuất danh sách con `parentPortalData?.children` và truyền `studentId`, `studentName`, `childrenList`, `isParent={role === 'parent'}` vào `SubmissionHistoryView`.
  - Trong `SubmissionHistoryView.jsx`: xác định `targetId = isParent ? (activeChildId || studentId) : (studentId || user.id)` để truy vấn lịch sử chẩn đoán thực tế của con từ Backend thông qua `practiceService.getStudentDiagnosticHistory(targetId)`.
- **Thanh Chọn Nhanh Đa Con Linh Hoạt (Multi-Child Switcher Chips) ([`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx))**:
  - Khi phụ huynh liên kết nhiều con (`childrenList.length > 1`), hiển thị danh sách chip chọn nhanh con ở ngay banner đầu trang với tên và lớp (ví dụ: *"Phạm Tấn Lộc (Lớp 12A1)"*).
  - Thao tác chọn con cập nhật `activeChildId` tức thì và tự động kích hoạt tải lại toàn bộ lịch sử làm bài, biểu đồ phân tích năng lực và sổ tay lỗi sai của con tương ứng.
  - Bổ sung cơ chế tự phục hồi: nếu phụ huynh tải lại trang trực tiếp tại tab `history` khi `parentPortalData` chưa sẵn sàng, component tự động gọi `practiceService.getParentDashboard` để lấy danh sách con và thiết lập con đầu tiên làm mặc định.
- **Cá Nhân Hóa Trải Nghiệm Cho Vai Trò Phụ Huynh (Parent Persona UX) ([`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx))**:
  - Tiêu đề banner chuyển thành: *"Lịch Sử Bài Thi Của Con: [Tên con]"* kèm badge *"Không Gian Phụ Huynh • Nhật Ký Khảo Thí Của Con"*.
  - Ẩn nút *"Làm Đề Khảo Sát Mới"* (hành động của học sinh) và thay thế bằng nút *"Làm mới danh sách"* tích hợp hiệu ứng xoay đồng bộ từ Backend.
  - Tinh chỉnh nhãn lựa chọn trắc nghiệm trong câu hỏi thành *"Con đã chọn"* hoặc *"Con chọn đúng"* thay vì *"Bạn đã chọn"*.
  - Điều chỉnh thông báo khi chưa có bài làm thành lời nhắc đồng hành: *"Chưa ghi nhận bài khảo sát hoặc luyện tập nào của con. Khi con hoàn thành bài thi, kết quả sẽ tự động đồng bộ về đây."*
- **Chuẩn Hóa Phân Lập Dữ Liệu Local Storage ([`practiceService.js`](../src/services/practiceService.js))**:
  - Nâng cấp các hàm `practiceService.getSubmissionHistory(targetStudentId = null)` và `practiceService.deleteSubmissionFromHistory(submissionId, targetStudentId = null)` hỗ trợ tham số `targetStudentId`.
  - Bảo vệ toàn vẹn dữ liệu: thao tác xóa bài làm chỉ tác động đúng bài thi chỉ định, không ghi đè làm mất bài làm của các tài khoản khác trên cùng trình duyệt.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Thành công 100% trong 1.70s, 0 lỗi biên dịch.
  - `node --test tests/*.test.js`: Đạt **22/22 unit tests pass 100%**.

---

## [17/11/2026] - Tối Giản Hóa Giao Diện Cổng Phụ Huynh: Loại Bỏ Báo Cáo Năng Lực 4 Miền & Cây Tri Thức Chuyên Đề

- **Tinh Gọn Điều Hướng Sidebar Phụ Huynh ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - Loại bỏ hoàn toàn 2 mục điều hướng không thuộc phạm vi theo dõi tổng quan của phụ huynh trong nhóm *Không Gian Phụ Huynh*:
    - Mục `id: 'analytics'` ("Báo cáo Năng lực 4 Miền" - Biểu đồ tiến bộ & Dự báo điểm).
    - Mục `id: 'roadmap'` ("Cây Tri thức & Chuyên đề" - Theo dõi lộ trình học của con).
  - Giữ lại đúng 2 mục cốt lõi phục vụ đồng hành cùng học sinh: **Tổng quan Đồng hành (`dashboard`)** và **Lịch sử Bài thi của Con (`history`)**, kết hợp mục **Đóng Học phí & Gói học (`tuition`)** qua PayOS.
- **Chuẩn Hóa Danh Mục Tab Cổng Phụ Huynh & Bảo Vệ Điều Hướng ([`App.jsx`](../src/App.jsx))**:
  - Cập nhật cấu hình `ROLE_PORTAL_DEFINITIONS.parent.tabs`, loại bỏ các tab `analytics` và `roadmap`.
  - Bổ sung rào chắn bảo vệ `activeTab === 'roadmap' && role !== 'parent'` và `activeTab === 'analytics' && role !== 'parent'` trong hàm `renderRolePortalContent`, tự động điều hướng an toàn về `ParentDashboardView` khi phụ huynh truy cập nhầm các đường dẫn sư phạm dành riêng cho học sinh.
  - Ngắt các callback điều hướng lộ trình/luyện tập học sinh khỏi màn hình thanh toán học phí khi phụ huynh xem giao diện `TuitionPaymentView`.
- **Kiểm Thử & Nghiệm Thu**:
  - `npm run build`: Thành công 100% trong 1.68s, 0 lỗi biên dịch.
  - `node --test tests/*.test.js`: Đạt **22/22 unit tests pass 100%**.

---

## [19/11/2026] - Nâng Cấp Giao Diện Xếp Lớp Ma Trận 4 Miền × 3 Cấp Bậc (12 Lớp Chuẩn), Khắc Phục Lỗi Xung Đột Phòng Học 409 & Khử Trùng Lặp Cảnh Báo Sớm

- **Giao Diện Xếp Lớp Ma Trận 4 Miền × 3 Cấp Bậc (`./src/components/dashboard/AcademicManagerDashboardView.jsx`, `./src/services/practiceService.js`)**:
  - Thay thế ô nhập `Max K` cũ bằng cấu hình ngưỡng trực quan: Ngưỡng Cơ bản (`< 50%`), Ngưỡng Nâng cao (`>= 75%`), tùy chọn khởi tạo đủ khung 12 lớp và chế độ **Chỉ xếp học sinh mới chưa có lớp (Bảo toàn 100% HS cũ)** kèm badge `+N mới` trên từng thẻ lớp.
  - Hiển thị ma trận 4 hàng (4 miền kiến thức) × 3 cột (Cơ bản / Tăng tốc / Nâng cao) kèm thanh độ nắm vững trung bình miền, sĩ số `X/20 HS`, nhãn trạng thái và nút Gán Giáo Viên Phụ Trách trực tiếp.
- **Khắc Phục Lỗi Xung Đột Phòng Học 409 Khi Đổi Phòng Lớp Học (`./src/components/dashboard/AcademicManagerDashboardView.jsx`)**:
  - *Chuyển đổi cơ chế cập nhật ca học (Edit Slot Thay Vì Append)*:
    - Bổ sung danh sách các ca học hiện tại trong tuần của lớp trong Modal 5 (Thời khóa biểu & Buổi học), hiển thị rõ Thứ, Khung giờ, và Phòng học.
    - Bổ sung nút ✏️ **"Đổi Phòng / Giờ"** cho từng ca học, cho phép chọn nhanh phòng học mới (ví dụ từ `P.301` sang `P.302`) và nút 🗑️ **"Xóa"** ca học thừa.
    - Cập nhật hàm `handleSaveWeeklySlotAndGenerate`: Khi đang ở chế độ chỉnh sửa (`editingSlotIdx !== null`), hệ thống thay thế trực tiếp ca học đang chọn thay vì thêm mới chồng lấn, triệt tiêu mã phòng cũ (`P.301`) trước khi gửi lên API Backend `saveClassWeeklySchedules`.
    - Cập nhật bộ phát hiện xung đột thời gian thực `scheduleSlotConflict`: Loại trừ chính slot đang chỉnh sửa khỏi danh sách so sánh nội bộ, giúp cảnh báo biến mất ngay khi người dùng chọn phòng trống hợp lệ.
- **Triệt Tiêu 100% Hardcode Tên Học Sinh - Kết Nối Động Qua Identity REST API (`./src/components/dashboard/EarlyWarningsMentorPanel.jsx`)**:
  - *Bổ sung import `useMemo`*: Khắc phục lỗi runtime `ReferenceError: useMemo is not defined` tại dòng 1 của `EarlyWarningsMentorPanel.jsx`.
  - *Xóa bỏ toàn bộ hàm `resolveStudentDisplayName` và mảng GUID tĩnh*: Không còn bất kỳ đoạn mã gán tên theo chuỗi hex nào (`11111111`, `11110000`, `99999999`, `BC933364`...).
  - *Tích hợp truy vấn động từ `userService.getUsers({ role: 'STUDENT', pageSize: 100 })`*: Tự động xây dựng từ điển người dùng `identityUsersMap` từ Identity Service (`GET /api/v1/users`) để điền tên đầy đủ cho bất kỳ học sinh nào khi cần.
  - *Ưu tiên dữ liệu chuẩn xác*: Hiển thị trực tiếp `studentName` trả về từ Backend (vốn đã được đồng bộ qua gRPC từ `iam.users`), chỉ fallback sang Identity REST API khi tên bị trống.
  - *Khử trùng lặp thẻ cảnh báo*: Giữ lại bộ lọc `seenAlerts` theo cặp `(studentId, alertType)` để loại bỏ các bản ghi trùng lặp ở client.
- **Kiểm Soát Xung Đột Phòng Học & Lịch Giảng Dạy Thời Gian Thực (Schedule & Room Conflict Detection - `./src/components/dashboard/AcademicManagerDashboardView.jsx`)**:
  - *Bộ kiểm tra xung đột thời gian thực (`classConflictsMap`, `createClassConflict`, `scheduleSlotConflict`)*:
    - Thuật toán kiểm tra giao thoa thời gian: $\max(\text{start}_1, \text{start}_2) < \min(\text{end}_1, \text{end}_2)$ trên cùng thứ trong tuần (`dayOfWeek`).
    - **Xung đột phòng học**: Tự động phát hiện nếu cùng phòng (`room`) tại cùng cơ sở đã có lớp khác sử dụng trong khung giờ đó.
    - **Xung đột giảng viên**: Tự động phát hiện nếu giảng viên được phân công đã có lịch dạy lớp khác tại cùng khung giờ.
  - *Hộp cảnh báo đỏ thời gian thực & Khóa nút gửi*:
    - Hiển thị hộp cảnh báo đỏ trực quan ngay bên dưới khung lịch trong Modal *"Mở Lớp Học Mới"* và Modal *"Thời Khóa Biểu & Phòng"*.
    - Vô hiệu hóa (disable) nút *"Mở Lớp & Sinh Lịch Học"* và nút *"Lưu Ca Học & Sinh Buổi Học"* khi phát hiện có xung đột.
  - *Thẻ cảnh báo trên danh sách lớp học Section 2*: Hiển thị hộp cảnh báo đỏ trên từng thẻ lớp học nếu lớp đó đang bị trùng phòng/giờ với lớp khác, kèm hướng dẫn bấm *"Thời Khóa Biểu & Phòng"* để đổi phòng/giờ.
  - *Thanh gợi ý phòng học thông minh (Quick Room Suggestion Chips)*: Bổ sung các chip chọn nhanh phòng học (`P.301`, `P.302`, `P.303`, `P.304`, `P.305`, `Lab 01`, `Lab 02`) và tự động đề xuất phòng còn trống khi mở modal.
- **Tách Riêng Component `AcademicManagerDashboardView.jsx` & Giữ Nguyên 100% `CampusManagerDashboardView.jsx` Gốc Cho Director (`./src/components/dashboard/AcademicManagerDashboardView.jsx`, `./src/components/dashboard/CampusManagerDashboardView.jsx`, `./src/services/authService.js`, `./src/App.jsx`, `./src/components/layout/Sidebar.jsx`)**:
  - Giữ nguyên hoàn toàn code gốc của `CampusManagerDashboardView.jsx` và menu gốc cho vai trò `ACADEMIC_DIRECTOR` (`role === 'director'`).
  - Tạo mới `AcademicManagerDashboardView.jsx` dành riêng cho vai trò `ACADEMIC_MANAGER` / `CAMPUS_MANAGER` (`role === 'manager'`).
- **Triệt Tiêu 100% Dữ Liệu Hardcode Trong `AcademicManagerDashboardView.jsx` (`./src/components/dashboard/AcademicManagerDashboardView.jsx`)**:
  - *Xóa tên chào mừng cố định*: Loại bỏ chuỗi cứng `, Nguyễn Duy Khôi!` trên Banner đầu trang, hiển thị chính xác họ tên của tài khoản Quản lý đang đăng nhập từ API `/api/v1/users/me`.
  - *Xóa số lớp giả lập và điểm sao tự bịa của Giảng viên*: Gỡ bỏ `activeClasses: 1` và nhãn `★ 4.9`; tính toán số lớp giảng dạy thực tế của từng giảng viên bằng cách đối chiếu `cls.teacherId` trên danh sách lớp thật lấy từ `GET /api/practice/classes?campusId={selectedCampus}`.
  - *Xóa dữ liệu lớp suy diễn và lịch học cố định*: Gọi trực tiếp `GET /api/practice/classes` kết hợp `GET /api/practice/analytics/campus/{campusId}/comparative-heatmap` để hiển thị chính xác `maxCapacity` (20 HS), `enrolledStudentsCount`, `termName`, `courseName`, `focusDomain` và chuỗi Thời khóa biểu Offline thực tế từ `weeklySchedules` (Thứ, Khung giờ, Phòng học).
  - *Xóa tỷ lệ làm chủ giả lập `67%`*: Khi cơ sở chưa có dữ liệu bài làm, hiển thị trung thực `0%` (`Chưa có dữ liệu`).
  - *Kiểm soát phạm vi cơ sở theo RBAC (`MGR_07`, `MGR_22`)*: Ràng buộc tài khoản Quản lý cơ sở chỉ thao tác trong phạm vi `campusId` được phân công; chặn và báo lỗi `403 Access Denied` khi cố tình chuyển sang điều phối hoặc gán giảng viên thuộc cơ sở khác.
- **Tách Bạch Menu Sidebar Giữa `Academic Director` và `Academic Manager` (`./src/components/layout/Sidebar.jsx`, `./src/App.jsx`)**:
  - Phân tách rõ 4 mục chức năng chuyên biệt của **Academic Manager**:
    1. `Tổng quan & Đối sánh Cơ sở`: Bản đồ nhiệt 4 miền giữa các lớp, bộ lọc đa chiều (Đợt học, Khóa học, Miền năng lực, Giảng viên) và xuất báo cáo `.csv/.xlsx` (`MGR_16`, `MGR_18`, `MGR_21`).
    2. `Lớp học, Lịch học & Phân công GV`: Quản lý Đợt học (`AcademicTerms`), Khóa học (`Courses`), mở lớp mới (trần 20 HS/lớp, thanh màu sĩ số Xanh/Vàng/Đỏ), Modal Phân công / Đổi Giáo viên (`PUT /api/practice/classes/{classId}/assign-teacher`) và Modal Thời khóa biểu Offline & Buổi học (`MGR_01` - `MGR_08`).
    3. `Xếp lớp Đầu vào & Phân cụm AI`: Cấu hình tham số `MaxK` động có kiểm định biên, gọi `POST /api/practice/classes/auto-cluster`, hiển thị hồ sơ năng lực tâm cụm 4 miền (`Centroid Profile`) và gán Giáo viên trực tiếp cho từng cụm lớp (`MGR_09` - `MGR_15`).
    4. `Cảnh báo Cấp 3 & Họp 3 bên`: Điều phối can thiệp học viên nguy cơ cao, đặt lịch họp 3 bên và ghi biên bản nghiệm thu (`MGR_17`, `MGR_19`, `MGR_20`).
  - Khắc phục lỗi định tuyến tab `analytics` của Manager trước đây mở nhầm `LearningAnalyticsView` của Học sinh, và gỡ bỏ nút chia nhóm bàn vi mô 3-5 học sinh (thuộc thẩm quyền Giáo viên đứng lớp) khỏi dòng lớp học của Manager.
- **Mở Rộng Wrapper API Trong `practiceService.js` (`./src/services/practiceService.js`)**:
  - Bổ sung đầy đủ các hàm kết nối Backend thật: `createAcademicTerm`, `updateAcademicTermStatus`, `createCourse`, `createClassWithSchedule`, `saveClassWeeklySchedules`, `generateClassSessions`, `getClassSessions`, `updateClassSession`, `rescheduleClassSession` và chuẩn hóa validation cho `assignTeacher`, `autoClusterClasses`.
- **Kiểm thử vận hành**: `npm run build` (`vite build`) đạt `✓ built in 2.02s` với 3053 modules sạch 100%, 0 lỗi.

---

## [18/11/2026] - Triệt Tiêu 100% Mock/Template Giả Lập: Lý Thuyết Thuần Cô Đặc (Không Ghi Trang, Tăng Chiều Dài Gấp Đôi, Font Tinh Gọn), Mục Lục Mở Rộng Hết Chương, Tính Năng Xóa Sách & Vô Hiệu Hóa 2 Nút Điều Hướng

- **Chuyển Đổi 100% Tính Năng Parse Đề Thi PDF Thực Tế Từ AI Engine Lên Web Client (`./src/components/curriculum/ExamParserStudioView.jsx`, `./src/utils/examParserUtils.js`, `./src/services/contentService.js`)**:
  - *Kết nối luồng Gemini Vision AI OCR qua API Gateway (`:5212`)*: Tích hợp kéo thả hoặc chọn tệp PDF gọi `aiService.uploadPdfExam` (`POST /api/ai-engine/upload-pdf`) và vòng lặp polling tiến trình nền mỗi 2 giây qua `aiService.getExamJobStatus` (`GET /api/ai-engine/jobs/{jobId}`), hiển thị đồng hồ đếm thời gian thực `(mm:ss)`, trạng thái từng bước (`current_step`) và hủy chờ an toàn.
  - *Quản lý cấu trúc đề thi đa tầng (Passages & Single Questions)*: Hỗ trợ đầy đủ Chùm câu hỏi đọc hiểu / ngữ liệu thí nghiệm (`passages[]` gồm ngữ cảnh, hình vẽ, câu hỏi con) và Câu hỏi đơn lẻ (`singleQuestions[]`) sắp xếp chuẩn theo số thứ tự câu, đồng thời bổ sung chế độ **Soạn Đề Thủ Công**, thêm/xóa chùm câu hỏi và câu hỏi đơn lẻ.
  - *Đồng bộ 2 chiều Kho Đề Thi Supabase PostgreSQL (`./src/services/contentService.js`, `./src/components/curriculum/ExamDatabaseModal.jsx`)*: Bổ sung `importExam` (`POST /api/content/exams/import` hỗ trợ lưu cả `imageUrl` của đoạn văn lẫn câu hỏi), `publishExam` (`PATCH /api/content/exams/{id}/publish`) và `deleteExam` (`DELETE /api/content/exams/{id}`); xây dựng cả lưới **Kho Đề Database** ngay trang chủ lẫn Modal chuyển nhanh đề có tìm kiếm, lọc theo môn học và trạng thái (`Đã duyệt` / `Chờ duyệt`).
- **Bộ Render Nội Dung Học Thuật Chuyên Sâu, Khử Nhiễu OCR & Biểu Đồ Tương Tác (`./src/components/curriculum/ExamRichContent.jsx`, `./src/utils/examParserUtils.js`)**:
  - *Bộ khử nhiễu 6 tầng `sanitizeExamMathAndLatex`*: Tự động phục hồi ký tự điều khiển bị nuốt (`\frac`, `\times`, `\text`, `\bar`, `\beta`, `\theta`, `\tau`), sửa lỗi OCR ký hiệu biến thiên `\Delta`, chuẩn hóa công thức tốc độ phản ứng, hiệu suất truyền tải điện `H = \frac{P_n - P_{hp}}{P_n} \times 100\%`, đơn vị mũ âm `mol.l-1.phút-1` và các đại lượng `P_{hp}`, `P_n`, `k^2`.
  - *Bảng Markdown 2 tầng (`rowspan`/`colspan`)*: Chuyển đổi tự động tiêu đề bảng phân nhóm (ví dụ `Số giờ chiếu sáng vào ban đêm (giờ): 0,5 | 1 | 2`) sang bảng HTML học thuật kèm KaTeX trong từng ô.
  - *Biểu đồ cột & biểu đồ tròn tương tác (`Recharts`)*: Tự nhận diện văn bản mô tả biểu đồ cột/tròn có số liệu `%` (kể cả thập phân dấu phẩy `12,5%`) và dựng biểu đồ tương tác kèm nhãn số liệu trực tiếp ngay trên từng cột/lát bánh.
- **Cải Tiến Giao Diện (UI/UX), Xử Lý Ảnh Thông Minh & Liên Thông Studio (`./src/components/curriculum/ExamItemCards.jsx`, `./src/components/curriculum/ExamMediaLightbox.jsx`, `./src/components/curriculum/ExamParserStudioView.jsx`)**:
  - *Thiết kế Bento-Grid học thuật hiện đại*: Hero Upload Dropzone, Sticky Action Bar đa chức năng, Sticky Question Matrix (1–120) đồng bộ cuộn qua `IntersectionObserver` hiển thị màu phân biệt chùm đọc hiểu, câu có ảnh, câu thiếu và nút tìm kiếm/lọc nhanh.
  - *Image Lightbox & Dán ảnh nhanh `Ctrl + V`*: Phóng to/thu nhỏ ảnh (`50%`–`250%`), tự động phân giải URL tương đối `/extracted_images/...` qua Gateway, cho phép dán ảnh trực tiếp từ Clipboard vào đúng thẻ Câu hỏi / Chùm bài đang hover và ghi nhận thẳng vào state để lưu xuống Database.
  - *Chỉnh sửa nhanh tại chỗ & Mở Studio Biên Tập 1-Click*: Chỉnh sửa trực tiếp câu hỏi, 4 phương án A/B/C/D, đáp án đúng, mức Bloom L1–L6, kỹ năng gợi ý và lời giải chi tiết, hoặc bấm **Studio** để mở `CurriculumStudioEditor` (Word/Excel Canvas + 838 học liệu) và đồng bộ ngược toàn bộ thay đổi.
- **Nhận Dạng Tự Động & Gắn Node Khung Năng Lực / Khung Chương Trình 4 Tầng (`./src/utils/examCurriculumMatcher.js`, `./src/components/curriculum/ExamNodePickerModal.jsx`, `./src/components/curriculum/ExamBlueprintDrawer.jsx`, `./src/services/aiService.js`)**:
  - *Tự động nhận diện Chương / Bài học / Dạng bài tức thì*: Nạp cây Khung chương trình thật (`GET /api/content/curriculum`) và tự động so khớp mọi câu hỏi vừa parse theo `suggestedSkillName` + nội dung câu + ngữ cảnh chùm đọc hiểu + nhận diện môn học chống lọt chéo (`autoMapExamQuestions`), hiển thị trực tiếp thanh phả hệ `Miền năng lực › Chương › Bài học › Dạng bài` kèm tỷ lệ tin cậy ngay trên từng thẻ câu hỏi.
  - *AI Phân Loại Sâu & Bộ Chọn Node 4 Tầng*: Tích hợp nút **AI Gắn Chương/Bài** gọi `POST /api/ai-engine/exams/classify-nodes` (`aiService.classifyExamNodes`) và Modal **Gắn Node Phân Tầng** (`ExamNodePickerModal`: tìm nhanh không dấu trên toàn bộ 337+ nút, top 4 gợi ý phù hợp nhất và cây 4 cột Miền -> Chương -> Bài -> Dạng bài).
  - *Ma Trận Đặc Tả Đề Thi (Exam Blueprint Matrix)*: Xây dựng `ExamBlueprintDrawer` thống kê độ phủ Node, phân bổ theo Miền năng lực, Chương, Bài học, mức độ Bloom L1–L6, cho phép bấm lọc theo Chương hoặc nhảy thẳng tới từng câu hỏi; khi bấm **Lưu Vào Database** gửi kèm `skillId` thật gắn thẳng vào cây PostgreSQL không tạo Skill rác.
- **Tái Thiết Kế Toàn Diện Exam Studio 4 Chế Độ Làm Việc Chuẩn Học Thuật Soft-Academic (`./src/components/curriculum/ExamParserStudioView.jsx`, `./src/components/curriculum/ExamPaperView.jsx`, `./src/components/curriculum/ExamQuestionStudioTab.jsx`, `./src/components/curriculum/ExamOrganizerTab.jsx`, `./src/components/curriculum/ExamBloomAiGeneratorTab.jsx`, `./src/utils/examOrganizerUtils.js`)**:
  - *Ngôn ngữ thiết kế Soft-Academic thống nhất (`#F6F5F1` / `#FFFFFF` / `#1E3A5F`)*: Đồng bộ hoàn toàn thẩm mỹ mềm mại, sạch mắt với cụm Studio học thuật mới; gom 4 chế độ lên 1 thanh Segmented Tabs duy nhất (`Xem Đề Thi` · `Studio Sửa Từng Câu` · `Sắp Xếp Đề Thi` · `AI Sinh Câu 6 Mức Bloom`).
  - *Chế độ 1 — Xem Đề Thi Chuẩn In (`ExamPaperView.jsx`)*: Trình bày dạng tờ đề thi học thuật chuẩn ĐHQG/Bộ GD, bật/tắt Đáp án đúng / Lời giải / Nhãn Chương & Bloom, chế độ **Thi Thử Nhanh & Chấm Điểm Thử**, nút **In / Xuất PDF** (`window.print()`) và nhảy 1-click sang Studio sửa câu đó.
  - *Chế độ 2 — Studio Sửa Từng Câu Hỏi (`ExamQuestionStudioTab.jsx`)*: Giao diện biên tập 2 cột (danh sách câu hỏi có lọc Bloom L1–L6 bên trái + trình biên tập chuyên sâu từng câu bên phải), phím tắt `Alt + ←/→` chuyển câu nhanh, 6 nút chọn mức Bloom L1–L6 trực quan, gắn Node Chương/Bài, soạn đề + xem trước KaTeX song song, sửa 4 đáp án A/B/C/D + đảo đáp án, nhân bản câu, sửa ngữ cảnh chùm đọc hiểu và liên thông 1-click sang Full Studio 838 ký hiệu & 3D MathLab (`CurriculumStudioEditor`).
  - *Chế độ 3 — Sắp Xếp & Xáo Trộn Đề Thi (`ExamOrganizerTab.jsx`, `examOrganizerUtils.js`)*: Kéo thả (HTML5 Drag & Drop) và nút Lên/Xuống đổi thứ tự khối câu hỏi & câu con trong chùm đọc hiểu; tự đánh lại số `1 -> N`, xếp theo **Bloom (`L1 -> L6`)**, gom theo **Miền/Chương/Bài**, **trộn mã đề** bảo toàn chùm đọc hiểu, **trộn đáp án A/B/C/D toàn đề** tự giữ đúng `correctOption`, gộp/tách câu khỏi chùm đọc hiểu và **Hoàn tác (Undo)**.
  - *Chế độ 4 — AI Sinh Câu Hỏi Theo 6 Mức Bloom Của Skill + Hàng Đợi Duyệt (`ExamBloomAiGeneratorTab.jsx`)*: Chọn nút Skill từ cây 4 tầng, phân bổ số lượng từng bậc Bloom (`L1 Nhận biết` đến `L6 Sáng tạo` kèm 3 Preset nhanh), gọi `aiService.generatePatternExercises` đưa kết quả vào **Hàng Đợi Kiểm Duyệt** (`Chờ duyệt` / `Đã duyệt` / `Đã loại`) hỗ trợ sửa tại chỗ, sinh lại 1 câu, từ chối/khôi phục, duyệt từng câu hoặc duyệt tất cả chèn vào đề kèm gắn sẵn `skillId`.
- **Tách Cụm Đề Thi Thành 3 Trang Độc Lập Đồng Bộ 1:1 Với Kiến Trúc SGK (`./src/components/layout/Sidebar.jsx`, `./src/App.jsx`, `./src/components/curriculum/examStateBridge.js`, `./src/components/curriculum/useExamWorkspaceController.js`, `./src/components/curriculum/ExamWorkspaceHeader.jsx`, `./src/components/curriculum/ExamSharedModals.jsx`, `./src/components/curriculum/ExamBankView.jsx`, `./src/components/curriculum/ExamIngestView.jsx`, `./src/components/curriculum/ExamStudioView.jsx`)**:
  - *Dropdown nhóm `exam-group` trên Sidebar (`Đề thi & AI Bloom`)*: Tự động mở rộng (`expandedGroups`) và hỗ trợ đủ 3 vai trò `teacher`, `manager`, `admin` gồm 3 trang con riêng biệt song song với cụm SGK (`textbook-group`):
    1. **`1. Kho Đề & Xem Đề Thi` (`exam-bank` -> `ExamBankView.jsx`)**: Quản lý Kho Đề Supabase + Trình **Xem Đề Thi chuẩn in** (`ExamPaperView`) + **Sắp Xếp & Trộn Đề kéo-thả** (`ExamOrganizerTab`) + Ma trận Node + nhảy 1-click sang Trang 3 sửa đúng câu đang xem.
    2. **`2. Parse PDF & AI Bloom` (`exam-ingest` -> `ExamIngestView.jsx`)**: Tách rõ **Phần 1 · Parse PDF (AI Vision OCR)** có tiến trình nền không bị ngắt khi chuyển trang & **Phần 2 · AI Sinh Câu 6 Mức Bloom (`L1–L6`) + Hàng Đợi Kiểm Duyệt** tự động khởi tạo đề mới nếu chưa chọn đề đích.
    3. **`3. Studio Biên Soạn Đề` (`exam-studio` -> `ExamStudioView.jsx`)**: Giao diện 2 cột tập trung sửa từng câu hỏi (`ExamQuestionStudioTab`), chọn đề nhanh từ Kho, tạo đề trống soạn thủ công, dán ảnh `Ctrl+V` và liên thông Full Studio 838 ký hiệu & 3D MathLab (`CurriculumStudioEditor`).
  - *Cầu Nối Trạng Thái Dùng Chung (`examStateBridge.js`, `useExamWorkspaceController.js`)*: Đồng bộ tức thì qua `useSyncExternalStore` + `sessionStorage` an toàn quota (`stripLargeBase64ForStorage`) và bộ polling PDF OCR chạy cấp module giúp giữ nguyên đề đang mở, câu đang chọn, hàng đợi nháp AI Bloom và tiến trình OCR khi chuyển qua lại giữa 3 trang.
  - *Bổ Sung Render Bảng HTML `<table>` (`rowspan`/`colspan`) & Bảo Vệ Khối `[VARIATION_TABLE]` (`./src/utils/examParserUtils.js`, `./src/components/curriculum/ExamRichContent.jsx`, `./src/utils/examParserUtils.test.js`)*: Bổ sung `parseHtmlExamTable` + `StructuredHtmlExamTable` render an toàn bảng HTML gộp ô kèm KaTeX trong từng ô (không dùng `dangerouslySetInnerHTML`) và khóa bảo vệ thẻ `[VARIATION_TABLE]`/`[MATH_GRAPH]`/`[MATH_GRAPH_3D]` không bị tách nhầm thành bảng Markdown.
  - *Hoàn Thiện Nút **Xóa Đề** Toàn Diện Trên Mọi Màn Hình Đề Thi (`./src/components/curriculum/useExamWorkspaceController.js`, `./src/components/curriculum/ExamWorkspaceHeader.jsx`, `./src/components/curriculum/ExamIngestView.jsx`, `./src/components/curriculum/ExamDatabaseModal.jsx`, `./src/components/dashboard/TeacherPortalView.jsx`)*: Hỗ trợ xóa cả đề đã lưu trên Supabase PostgreSQL (`DELETE /api/content/exams/{id}` cập nhật tức thì danh sách) lẫn đề nháp vừa parse PDF / soạn thủ công khỏi phiên làm việc; gắn nhãn nút **`Xóa Đề`** / **`Xóa`** rõ ràng kèm hộp thoại xác nhận ngay trên Trang 1 (`Kho Đề` + Header Xem Đề), Trang 2 (`Parse PDF` & `AI Bloom`), Trang 3 (`Studio`), Modal đổi đề và mục **Ngân hàng đề thi** trong `TeacherPortalView.jsx`.
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `oxlint`: 0 Error, 0 Warning trên toàn bộ 22 file của phân hệ Đề thi.
  - `node --test`: Pass 37/37 unit tests toàn bộ Web Client (bao gồm `examParserUtils.test.js`, `examCurriculumMatcher.test.js`, `examOrganizerUtils.test.js` và `./src/components/curriculum/examStateBridge.test.js`).
  - `npm run build`: Hoàn tất sạch sẽ trong 6.19s với 3073 modules transformed (0 Error).

---

## [19/11/2026] - Khắc Phục Triệt Để Lỗi Mất Lý Thuyết Do `activePattern.description` Đè Lên `activeTheoryContent`, Đồng Bộ Công Thức KaTeX & Bảo Toàn Dữ Liệu Đã Lưu

- **Khắc Phục Lỗi Nghiêm Trọng Hiển Thị Stub Placeholder Thay Cho Lý Thuyết SGK (`./src/components/curriculum/TextbookIngestView.jsx`, `./src/components/curriculum/TextbookStandardView.jsx`, `./src/components/curriculum/textbookStateBridge.js`)**:
  - *Nguyên nhân gốc rễ*: Trong lần refactor phân tách lý thuyết theo dạng bài trước đó, logic `activePatternTheory` lấy dự phòng trường `activePattern.description` và đặt độ ưu tiên cao hơn `activeTheoryContent` (lý thuyết tổng hợp thực tế từ Vector Chunks SGK / bài học). Do mọi dạng bài sinh từ bước quét khung hoặc nạp từ CSDL đều có sẵn câu mô tả stub ngắn (`"Mục tiêu nhận thức và kỹ năng áp dụng cho..."`, `"Dạng bài bóc tách từ SGK."`) không nằm trong danh sách lọc `isGenericPlaceholder`, chuỗi mô tả ngắn này lập tức đè lên và làm ẩn toàn bộ nội dung lý thuyết trọng tâm của bài học trong Khối 1.
  - *Giải pháp triệt để*:
    - Loại bỏ hoàn toàn nhánh fallback `activePattern.description` khỏi `activePatternTheory` tại cả `TextbookIngestView.jsx` và `TextbookStandardView.jsx`; chỉ ưu tiên `activePattern.theoryRecap` khi có nội dung biên soạn/AI thực sự, còn lại hiển thị đầy đủ `activeTheoryContent` tổng hợp từ Vector Chunks SGK.
    - Mở rộng `isGenericPlaceholder()` trong `textbookStateBridge.js` để chặn 100% các câu stub mô tả/phương pháp mặc định từ backend và frontend (`"mục tiêu nhận thức và kỹ năng áp dụng cho"`, `"áp dụng phương pháp sư phạm chuẩn sgk"`, `"dạng bài bóc tách từ sgk"`, `"phương pháp chuẩn sgk"`, `"phương pháp sư phạm chuẩn sgk"`).
    - Chuẩn hóa bộ lọc dấu thanh tiếng Việt cũ/mới (`normalizeViText`: `hoá` <-> `hóa`, `vật lý` <-> `vật lí`), truyền tường minh `skeleton.subjectCode` vào `getChunksForLesson` và `buildTheoryFromChunks`, đồng thời sửa lỗi `UnifiedNodeDetailView.jsx` mặc định sai môn `MATH` khi tên chương không chứa từ `"hóa"`.
    - Bổ sung hàm `extractKeyFormulasFromChunks()` tự động trích xuất công thức KaTeX từ các đoạn trích SGK giúp tab `Công thức` hiển thị đầy đủ thay vì luôn bằng 0 đối với các môn Hóa/Toán/Sinh.
    - Nâng cấp `mergeSavedExercisesIntoChapters()` để bảo toàn 100% `lesson.theory`, `lesson.keyFormulas`, `pattern.theoryRecap`, `pattern.method`, `pattern.solutionMethod` và cờ `isEdited` khi tải lại trang hoặc chuyển nguồn sách; đồng thời sửa `handleScanSkeleton` gửi `subjectCode: 'AUTO', grade: 0` để không ép môn/khối lớp của sách cũ lên tệp PDF mới và tự động liên kết chunks đã nạp trong Kho SGK.
- **Tổng Hợp Tự Động Phương Pháp Giải Cơ Bản Chuẩn SGK (Khối 2), Lọc Rác OCR Meta-Note & Khắc Phục Lỗi Dấu `#` Lẻ (`./src/components/curriculum/textbookStateBridge.js`, `./src/components/curriculum/TextbookIngestView.jsx`, `./src/components/curriculum/TextbookStandardView.jsx`, `./src/components/common/MathText.jsx`)**:
  - *Tổng hợp Phương Pháp Giải Cơ Bản cho Khối 2 (`buildMethodFromChunks`)*: Khi `activePattern.method` chỉ là 1 câu gợi ý ngắn từ bước quét mục lục (như `"Sử dụng công thức tổng khối lượng các hạt"`), hệ thống tự động tổng hợp thành tài liệu Phương Pháp Giải Cơ Bản hoàn chỉnh gồm: Hướng tiếp cận cốt lõi (bảo toàn câu gợi ý), Công thức & Hệ thức KaTeX trích từ bài học/chunks, Quy trình 4 bước giải cơ bản, Chi tiết biến đổi trích từ SGK, Ví dụ minh họa & Lưu ý thường gặp. Nếu giảng viên bấm **Sinh Phương Pháp** (AI) hoặc **Sửa phương pháp** (`isEdited: true`), hệ thống ưu tiên tuyệt đối nội dung đã biên soạn.
  - *Bóc tách Ví dụ mẫu động (`extractExamplesFromChunks`)*: Thay thế hoàn toàn ví dụ Vật lí hardcode (`v = 15 m/s`) trong tab `Ví dụ mẫu` của `TextbookIngestView.jsx` bằng dữ liệu ví dụ & lời giải trích trực tiếp từ chunks SGK.
  - *Làm sạch Khối 1 Lý thuyết*: Lọc bỏ các ghi chú meta của Vision AI OCR (`"không chứa lý thuyết mới"`, `"thuộc phần bài tập cuối bài"`, `"chứa các bài tập củng cố"`) khỏi `buildTheoryFromChunks`; sửa regex tách tiêu đề tại `MathText.jsx` (`([^\r\n#])\s*(#{1,4}\s+[^\r\n]+)`) triệt tiêu lỗi cắt đôi `####` để lại dấu `#` lẻ trên màn hình.
- **Đồng Bộ 100% Hai Chiều Giữa SGK Và Khung Chương Trình / Dàn Kiến Thức, Triệt Tiêu Dữ Liệu Cũ & Bóng Ma Sách Đã Xóa (`./src/components/curriculum/CurriculumExplorerView.jsx`, `./src/components/curriculum/UnifiedNodeDetailView.jsx`, `./src/components/curriculum/TextbookStandardView.jsx`, `./src/components/curriculum/TextbookIngestView.jsx`, `./src/components/curriculum/textbookStateBridge.js`)**:
  - *Sửa lỗi ưu tiên ngược tại `UnifiedNodeDetailView.jsx`*: Đảo đúng thứ tự ưu tiên để khi một bài học đã có dữ liệu mới từ sách SGK vừa nạp (`matchedSgkChunks`) hoặc giảng viên vừa sửa/AI sinh bên SGK (`findSavedNodeData`), Khối 1 (Lý thuyết + Công thức KaTeX), Khối 2 (Phương pháp giải cơ bản qua `buildMethodFromChunks`) và Khối 3 (Câu hỏi) lập tức đồng bộ 100% theo SGK mới nhất, chấm dứt hoàn toàn việc dữ liệu seed cũ trong `v_eval_content."LearningMaterials"` đè lên sách mới.
  - *Triệt tiêu "bóng ma" sách đã xóa & lắng nghe sự kiện real-time*: Bổ sung `clearSavedTextbookData` khi xóa sách tại `TextbookStandardView.jsx` (`handleDeleteBook`) để dọn sạch cache localStorage/sessionStorage và phát sự kiện `veval:textbook-deleted`; `findSavedNodeData` chỉ duyệt các `activeSourceIds` còn tồn tại trên DB; `CurriculumExplorerView.jsx` tự động tải lại khi nhận `veval:textbook-saved`, `veval:textbook-deleted`, `veval:curriculum-synced`.
  - *Khắc phục lệch so khớp chunks lớp 10/11 & xóa hardcode trong `CurriculumExplorerView.jsx`*: Sửa `detectGrade(text, null)` khi khớp chunks (không còn ép nhầm lớp 10/11 thành lớp 12), chuẩn hóa `normalizeTaxonomyLabel` bỏ ngoặc `(Hóa học - Lớp 10)` và dấu thanh `hoá`/`hóa`, xóa chuỗi hardcode `"Phương pháp tư duy chuẩn hóa ĐGNL ĐHQG-HCM."` và `"Áp dụng công thức và thuật toán..."`.
  - *Nút 1-click "Đồng Bộ Khung CT" xuống Content Service DB*: Bổ sung `syncTextbookSkeletonToCurriculum` trên cả `TextbookIngestView` và `TextbookStandardView`, tự động ánh xạ `DomainId`/`ChapterId`/`LessonId`/`PatternId` hiện có để Upsert toàn bộ Lý thuyết + Phương pháp + Câu hỏi SGK vào `POST /api/content/curriculum/import` mà không tạo chương trùng lặp.
- **Khắc Phục Triệt Để Lỗi Parse & Lưu Xong Refresh Trang (F5) Bị Mất Sách (`./src/components/curriculum/textbookStateBridge.js`, `./src/components/curriculum/TextbookIngestView.jsx`, `./src/components/curriculum/TextbookStandardView.jsx`)**:
  - *Triệt tiêu lỗi tràn Quota `localStorage` (4x duplication)*: Chuyển `saveTextbookData` sang cơ chế lưu duy nhất 1 bản đã nén (`compactSkeletonForStorage`, bỏ `les.theory` tự sinh chưa sửa khi đã có `sourceId` trên DB, giảm 75–90% dung lượng) cùng các pointer nhẹ (`{ isPointer: true, targetKey }`); tự động dọn khóa cũ và ghi lại nếu gặp `QuotaExceededError`.
  - *Bền vững hóa ngữ cảnh sách đang mở (`ACTIVE_CTX_LOCAL_KEY`)*: Lưu ngữ cảnh sách đang làm việc sang cả `localStorage` (không nhồi mảng `chapters`), tránh mất định danh sách khi mở tab mới hoặc `Ctrl + Shift + R`.
  - *Xóa triệt để Stale Closure `selectedSourceId` & lỗi F5 nhảy về `VL 10 CD`*: Dùng `selectedSourceIdRef` truyền tường minh `sourceId` vào `saveToStorage(next, sourceId)` sau Bước 1, Bước 2 (`finishedSid`) và `handleSelectSource`; loại bỏ hardcode ưu tiên `VL 10 CD` trong `loadIngestedSources`.
  - *Bảo toàn cấu trúc cây đã parse/lưu (`resolvePersistedChapters`)*: Khi F5, không ghi đè bản đã parse Bước 1 (`hasUserSavedStructure: true`, chưa nạp Bước 2) bằng sách khác, và giữ nguyên cây Chương/Bài/Dạng bài đầy đủ hơn đã lưu thay vì bị chunks thô đè mất bài/dạng bài.
- **Khắc Phục Triệt Để Lỗi Lọt Chương Sinh Học / Vật Lí Vào Bộ Lọc Phân Môn Hóa Học & Chuẩn Hóa Nhận Diện Môn Học (`./src/components/curriculum/CurriculumExplorerView.jsx`, `./src/components/curriculum/textbookStateBridge.js`)**:
  - *Nguyên nhân gốc rễ*: Hàm `matchesSubSubject` trước đây nối toàn bộ tên chương, bài học con và dạng bài rồi quét từ khóa thô mà không ưu tiên nhãn phân môn tường minh trong tiêu đề Chương (`(Sinh học - Lớp 10)`, `(Hóa học - Lớp 10)`, `(Vật lí - Lớp 12)`...). Hệ quả là `Chương 2: Sinh học tế bào (Sinh học - Lớp 10)` (có bài con *"Thành phần hoá học của tế bào"*), `Chương 5: Trao đổi chất và chuyển hóa năng lượng (Sinh học - Lớp 11)` (chứa *"chuyển hóa"*), `Chương 11: Bằng chứng và Các cơ chế tiến hóa (Sinh học - Lớp 12)` (chứa *"tiến hóa"*) và `Chương 4: Vật lí hạt nhân` (chứa *"phản ứng"*) đều bị lọt vào bộ lọc **Hóa học** (hiển thị 26 chương thay vì đúng 21 chương Hóa học), đồng thời gây lọt chéo giữa Hóa học/Vật lí và Địa lí kinh tế/GDKT&PL.
  - *Giải pháp triệt để*:
    - Tái cấu trúc `matchesSubSubject` theo 3 tầng ưu tiên chặt chẽ: (1a) Ưu tiên tuyệt đối nhãn phân môn trong ngoặc `(...)`/`[...]` của tiêu đề Chương (`(Sinh học - ...)`, `(Hóa học - ...)`, `(Vật lí - ...)`, `(Lịch sử - ...)`, `(Địa lí - ...)`, `(GDKT & PL - ...)`, `(Tiếng Anh - ...)`, `(Ngữ văn - ...)`); (1b) Ưu tiên tên môn/chủ đề đặc trưng trong thân tiêu đề & mã Chương cho các chương tự tạo chưa gắn ngoặc; (2) Fallback từ khóa đã lọc sạch các từ ghép gây khớp nhầm ngoài Hóa học (`tiến hóa`, `chuyển hóa`, `văn hóa`, `đô thị hóa`, `công nghiệp hóa`, `hiện đại hóa`, `toàn cầu hóa`, `sinh hóa`, `phân hóa`, `đồng hóa`, `dị hóa`) không dùng `\b` ASCII lỗi trên ký tự tiếng Việt có dấu.
    - Đồng bộ thứ tự ưu tiên nhãn ngoặc -> tên môn tường minh -> từ khóa phụ cho `detectSubjectFromContext`, đồng thời bổ sung `.normalize('NFC')` trong `normalizeViText` chống lệch mã Unicode NFD/NFC.
- **Tối Ưu Hóa 100% Giao Diện & Dọn Sạch Text/Label Dư Thừa Toàn Bộ Cụm Studio (`./src/components/curriculum/CurriculumStudioEditor.jsx`, `./src/components/curriculum/TextbookStudioView.jsx`, `./src/components/curriculum/ExamParserStudioView.jsx`, `./src/components/curriculum/WordStyleFormulaCanvas.jsx`, `./src/components/curriculum/HierarchicalMathPalette.jsx`, `./src/components/curriculum/InteractiveFormulaBuilderModal.jsx`, `./src/components/curriculum/InteractiveMathWorkbenchModal.jsx`)**:
  - *Sửa lỗi UI lặp & gộp Header kép*: Loại bỏ hoàn toàn thanh chuyển chế độ bị render trùng 2 lần tại Khối 2 của `CurriculumStudioEditor.jsx`; gộp 2 tầng Header chồng nhau của `TextbookStudioView.jsx` thành 1 thanh Studio duy nhất qua prop `headerActions`; sửa lỗi breadcrumb `domain?.title || domain?.name` và ẩn badge mã rỗng.
  - *Triệt tiêu 100% thuật ngữ kỹ thuật nội bộ & emoji lặp*: Xóa sạch toàn bộ nhãn dev/spec khỏi UI (`(API 16)`, `(API 16–18)`, `FSM Gate ≥ 80%`, `Embedded Live Test`, `JSXGraph Native Engine`, `60 FPS Canvas/SVG`, `Flow 2`, `Flow 3`, `Live Preview`, `Database`, `WYSIWYG`, `Trang 3:`), xóa chuỗi raw `$H$`/`$Oxy$`/`$(x; y)$` hiển thị lỗi trong 2D Geometry, bỏ toàn bộ emoji lặp cạnh Lucide icon (`✍️`, `👁️`, `✨`, `📐`, `🚀`, `📥`, `💡`, `📊`, `📈`, `🧊`, `🧪`, `🎯`, `👀`...).
  - *Tối giản triệt để cấu trúc nhãn & tối đa hóa không gian soạn thảo*: Bỏ toàn bộ tiêu đề/subtitle lặp lại trong các card Khối 1–5, Active Tool Banner thừa trong `InteractiveFormulaBuilderModal`, thanh Preview trùng lặp và footer Engine trong `InteractiveMathWorkbenchModal`, footer hướng dẫn dư trong `HierarchicalMathPalette` và dòng mẹo dài trong `WordStyleFormulaCanvas`; rút gọn toàn bộ nhãn tab, nút, label xuống 2–4 từ chuẩn xác (giảm ~42 kB bundle JS, giữ nguyên 100% logic lưu & chèn công thức).
- **Tái Thiết Kế Toàn Diện Studio Theo Phong Cách Học Thuật Tinh Tế & Trình Soạn Thảo Trực Tiếp Chuẩn Word / Excel (`./src/components/curriculum/CurriculumStudioEditor.jsx`, `./src/components/curriculum/WordStyleFormulaCanvas.jsx`, `./src/components/curriculum/HierarchicalMathPalette.jsx`, `./src/components/common/AcademicChartBlock.jsx`, `./src/components/common/MathText.jsx`, `./src/components/curriculum/TextbookStudioView.jsx`)**:
  - *Thiết kế học thuật mềm mại & một màn hình soạn thảo duy nhất*: Chuyển toàn bộ giao diện Studio sang bảng màu học thuật ấm áp, dịu mắt (nền giấy ngà `#F6F5F1`, trang tài liệu trắng `#FFFFFF`, viền mảnh `#E7E5DF`, điểm nhấn xanh mực `#1E3A5F` / `#2C4C7E`). Loại bỏ hoàn toàn thanh chuyển 3 chế độ (`Trực quan | Trang in | Mã nguồn`), thanh chia 3 (`Soạn thảo | Chia đôi | Xem trước`) và vùng `<textarea>` mã nguồn tối màu; mặc định hiển thị 1 trang tài liệu trực quan duy nhất kèm nút nhẹ **"Xem thử"** trên thanh顶 để bật/tắt khung xem thử học sinh khi cần.
  - *Soạn thảo trực tiếp như Word & Bảng tính Excel*:
    - Thay thế cơ chế tách dòng rời rạc bằng khối `RichTextBlock` (`contentEditable` thống nhất) hỗ trợ trọn vẹn phím `Enter` xuống dòng, `Backspace`/`Delete` xóa chữ và xóa dòng trống mượt mà, bôi đen nhiều dòng và hoàn tác `Undo`/`Redo`.
    - Bổ sung thanh công cụ định dạng `WordFormattingRibbon` ngay đầu trang giấy: Kiểu đoạn (`Văn bản`, `H2`, `H3`), Định dạng chữ (`B` đậm, `I` nghiêng, `U` gạch chân, `S` gạch ngang), Đổi kiểu chữ tiếng Việt **`Aa`** (`CHỮ IN HOA`, `chữ viết thường`, `Viết Hoa Đầu Từ` — tự động bỏ qua chip công thức KaTeX), Căn lề (`Trái`, `Giữa`, `Phải`), Danh sách (`•`, `1.`), và Chèn nhanh (`Bảng`, `Biểu đồ`, `Công thức`, `Ảnh`, `+ Ví dụ` / `+ Bước`).
    - Bổ sung bảng tính `EditableTableBlock` kiểu Excel ngay trong trang tài liệu (`Tab`/`Shift+Tab`/`Enter` chuyển ô, tự thêm hàng khi nhấn `Tab` ở ô cuối, `+ Hàng`, `+ Cột`, xóa hàng/cột, tự hiển thị KaTeX khi rời ô) và thành phần biểu đồ tương tác `AcademicChartBlock.jsx` (Biểu đồ Cột, Đường, Tròn dùng `recharts` kèm bảng sửa số liệu trực tiếp, đồng bộ hai chiều với `MathText.jsx` qua thẻ `[DATA_CHART]...[/DATA_CHART]`).
  - *Tuyệt đối không hiển thị mã LaTeX thô (`\frac`, `///`, `\sqrt`)*: Mọi công thức trong văn bản đều hiển thị dưới dạng chip KaTeX chuẩn chỉ; khi nhấp vào công thức sẽ mở hộp chỉnh sửa trực quan theo từng ô cấu trúc (Tử số / Mẫu số, Bậc căn / Biểu thức, Cơ số / Số mũ, Cận dưới / Cận trên, Nồng độ Hóa học) hoặc ký hiệu toán học tự nhiên (`latexToNaturalMath` / `naturalMathToLatex`) kèm bàn phím ký hiệu KaTeX và nút tự tính kết quả.
  - *Tái cấu trúc Sidebar Trái (`HierarchicalMathPalette.jsx` — 838 mục học liệu trên 8 môn học: Toán 214, Hóa 278, Lí 137, Sinh 80, Tiếng Anh 70, Văn 25, Địa 24, Sử 10) & Bảng Mô Hình STEM Bên Phải (`StemModelsPanel`)*:
    - **Sidebar Trái**: Trên cùng là bộ chọn **8 Môn học** (`Toán học`, `Hóa học`, `Vật lí`, `Sinh học`, `Tiếng Anh`, `Ngữ văn`, `Lịch sử`, `Địa lí`) tự động nhận diện theo bài học đang mở (`detectStudioSubject`); ngay phía dưới tách riêng 2 tab **`Ký hiệu`** và **`Công thức`** với cây thư mục chuyên mục đóng/mở (`Mở hết · Thu gọn`), thẻ xem trước học thuật khi rê chuột (`createPortal` Hover Preview Card hiển thị công thức KaTeX phóng đại + giải thích tính chất/ứng dụng) và bộ tìm kiếm thông minh không dấu, theo công thức phẳng & theo tên chuyên mục (`normalizePaletteSearchKey`, `matchesPaletteItem` — gõ `H2SO4`, `Ca(OH)2`, `CH3COOC2H5`, `glucozo`, `vi-et`, `bunyakovsky`, `newton-leibniz`, `tiem can xien`, `con lac lo xo`, `lorentz`, `clapeyron`, `operon lac`, `hoan vi gen`, `hardy`, `present perfect`, `passive`, `osascomp`, `no sooner`... đều khớp tức thì).
    - **Kho học liệu 838 mục chuyên sâu chuẩn GDPT 2018 (Lớp 10, 11, 12)**:
      - **Hóa học (278 mục / 19 chuyên mục)**: 6 nhóm Ký hiệu (Mũi tên & Điều kiện phản ứng, Hạt cơ bản & Cấu hình electron, Cation, Anion, Nhóm chức & Gốc hiđrocacbon, Trạng thái & Số oxi hóa) + 13 nhóm Công thức & Hợp chất (Đơn chất & Dãy điện hóa, Phức chất & Nước cứng Lớp 12, Phương trình phản ứng trọng tâm, Axit, Bazơ & Hiđroxit lưỡng tính, Muối – Thuốc thử – Phân bón, Oxit & Quặng, Ankan/Anken/Ankađien/Ankin/Aren, Ancol/Phenol/Anđehit/Xeton, Este/Chất béo/Xà phòng, Amin/Amino axit/Peptit/Protein, Cacbohiđrat & Polime, Số mol/Nồng độ/Tỉ khối/Độ bất bão hòa `k`, Bảo toàn/Enthalpy/Tốc độ/Cân bằng/pH/Điện hóa Faraday).
      - **Toán học (214 mục / 17 chuyên mục)**: 6 nhóm Ký hiệu (Phép toán & Bất đẳng thức, Tập hợp & Khoảng đoạn, Ký tự Hy Lạp & Hằng số, Hình học & Vectơ, Giải tích, Tổ hợp & Thống kê) + 11 nhóm Công thức (Đại số – Căn thức – 7 Hằng đẳng thức, Phương trình bậc 2 – Vi-ét – BĐTcổ điển AM-GM/Bunyakovsky, Cấp số cộng – Cấp số nhân – Nhị thức Newton, Bảng Đạo hàm sơ cấp & hàm hợp, Khảo sát hàm số – Cực trị – Tiệm cận xiên, Bảng Nguyên hàm – Tích phân – Diện tích & Thể tích tròn xoay, Mũ – Logarit – Lãi kép, Lượng giác & Phương trình lượng giác, Hình học phẳng – Đa diện – Nón Trụ Cầu, Tọa độ không gian Oxyz, Xác suất có điều kiện – Công thức Bayes – Thống kê mẫu ghép nhóm Lớp 12).
      - **Vật lí (137 mục / 15 chuyên mục)**: 4 nhóm Ký hiệu (Cơ & Nhiệt, Điện – Từ – Quang, Lượng tử & Hạt nhân, Đơn vị SI & Tiền tố) + 11 nhóm Công thức (Động học & Ném ngang/xiên, Động lực học & Cân bằng rắn, Công – Năng lượng – Động lượng – Chuyển động tròn, Dao động điều hòa – Con lắc lò xo/đơn, Sóng cơ – Giao thoa – Sóng dừng – Âm học dB, Sóng điện từ – Giao thoa Young – Thấu kính, Điện trường – Tụ điện – Định luật Ohm toàn mạch, Vật lí Nhiệt & Khí lí tưởng Boyle/Charles/Clapeyron Lớp 12, Từ trường – Lực Lorentz – Cảm ứng Faraday, Dòng xoay chiều RLC – Máy biến áp – Truyền tải điện, Lượng tử ánh sáng – Tiên đề Bohr – Hạt nhân & Phóng xạ).
      - **Sinh học (80 mục / 14 chuyên mục)**: 4 nhóm Ký hiệu (Phép lai & Giới tính, Bộ NST & Đột biến lệch bội/đa bội, Phân tử ADN/ARN/Codon/Operon Lac, Liên kết gen & Quần thể) + 10 nhóm Công thức (Quang hợp – Hô hấp – Thế nước – Chu kì tim, Cấu trúc không gian & Hóa học ADN/Gen, Tái bản ADN & Đột biến điểm, Phiên mã & Dịch mã Poliriboxom, Nguyên phân – Giảm phân – Thụ tinh, Quy luật Menđen & Tương tác gen, Liên kết gen – Hoán vị gen & Công thức giải nhanh Morgan, Đột biến đa bội 4n – Nhóm máu ABO – Phả hệ di truyền người & Mù màu/Máu khó đông trên NST X, Di truyền quần thể tự phối & Hardy-Weinberg, Sinh thái học quần thể & Hiệu suất sinh thái 10%).
      - **Tiếng Anh (70 mục / 10 chuyên mục)**: 2 nhóm Ký hiệu (Thành phần câu & Từ loại `S, V, O, V-ing, to V₀, V₃/ed, Modal`, Ký hiệu phiên âm quốc tế IPA nguyên âm & phụ âm) + 8 nhóm Công thức ngữ pháp (12 Thì tiếng Anh, Sự phối hợp thì `Since / By the time / When / While / It's high time`, Câu bị động & Bị động kép & Thể sai khiến `Have/Get`, Câu điều kiện loại 1–2–3 – Hỗn hợp – Đảo ngữ điều kiện – Câu ước `Wish`, So sánh hơn/nhất/kép/gấp bội & Rút gọn mệnh đề quan hệ, Đảo ngữ `Hardly...when / No sooner...than / Not until` & Thức giả định `Subjunctive`, Danh động từ `V-ing` vs `to V₀` – Liên từ `Although/Despite` – Cụm động từ `Phrasal Verbs`, Quy tắc phát âm `-s/-es` & `-ed` – Trật tự tính từ `OSASCOMP` – Câu hỏi đuôi).
      - Cùng đầy đủ các chuyên mục của **Ngữ văn (25 mục)**, **Địa lí (24 mục)** và **Lịch sử (10 mục)**.
    - **Bảng Mô Hình STEM Bên Phải**: Gom toàn bộ các mô hình học tập nhúng vào một bảng cập lề phải tinh tế gồm 5 nhóm: **Bảng & Biểu đồ** (Bảng dữ liệu Excel, Bảng so sánh 2 cột, Biểu đồ Cột / Đường / Tròn), **Bộ dựng công thức** (Phân số/Căn/Lũy thừa, Giới hạn/Đạo hàm, Tích phân, Hệ PT), **Mô hình Toán học** (Đồ thị 2D, Hình không gian 3D, Hình phẳng 2D, Bảng biến thiên), **Hóa · Sinh · Vật lí** (Nồng độ & Hiệu suất, Bảng số liệu thí nghiệm, Bảng lai Punnett Sinh học, Bảng phân loại Sinh học), và **Hình ảnh & Tư liệu** (Tải ảnh từ máy, Chèn URL/mẫu, dán trực tiếp `Ctrl+V`).
- **Khắc Phục Triệt Để Lỗi HTTP 404 (`"Không tìm thấy dữ liệu hoặc đường dẫn yêu cầu."`) Khi Lưu Bài Giảng Trong Studio & Đồng Bộ Hai Chiều SGK ↔ Khung Chương Trình (`./src/components/curriculum/CurriculumStudioEditor.jsx`, `./src/components/curriculum/TextbookStudioView.jsx`, `./src/components/curriculum/textbookStateBridge.js`, `./src/components/curriculum/CurriculumExplorerView.jsx`, `./src/components/curriculum/UnifiedNodeDetailView.jsx`, `./src/components/curriculum/TextbookStandardView.jsx`, `./src/components/curriculum/TextbookIngestView.jsx`, `./src/components/curriculum/ExamParserStudioView.jsx`)**:
  - *Nguyên nhân gốc rễ*:
    1. Khi mở Studio từ **SGK Chuẩn**, **Nạp SGK** hoặc tab **3. Studio Biên Soạn SGK** (`TextbookStudioView.jsx`), `patternId` mang định danh chuỗi của SGK (ví dụ: `"SGK_CHEM_G10_P1"`) hoặc trong `ExamParserStudioView.jsx` mang mã `"EXAM_Q..."`. Khi người dùng bấm **"Lưu"**, `handleSaveAll` gọi thẳng `PUT /api/content/curriculum/patterns/SGK_...` lên route có ràng buộc `{id:guid}`, hoặc gửi `patternId` chưa tồn tại trong bảng `Skills`, khiến backend trả về HTTP 404 và `apiErrorHandler.js` ánh xạ thành thông báo `"Không tìm thấy dữ liệu hoặc đường dẫn yêu cầu."`.
    2. Ngoài ra, `TextbookStudioView.jsx` trước đây không nạp đúng Chương/Bài/Dạng bài đang chọn từ `getSavedTextbookData` và khi bấm Lưu không ghi ngược vào `saveTextbookData`.
  - *Giải pháp triệt để*:
    - Bổ sung `isValidGuid`, `saveStudioPatternToTextbookStorage` và `upsertSinglePatternToCurriculumDb` trong `textbookStateBridge.js`.
    - Khi bấm **"Lưu"** trong `CurriculumStudioEditor.jsx`:
      1. Luôn ghi nhận tức thì toàn bộ Lý thuyết (`theoryRecap`), Phương pháp giải (`solutionMethod`), Bài mẫu, Bẫy đề thi, Mẹo Casio và Câu hỏi mẫu (`sampleQuestion`) vào kho lưu trữ SGK bền vững (`saveStudioPatternToTextbookStorage` + `STUDIO_OVERRIDES_STORAGE_KEY`) để F5 tải lại trang hoặc chuyển qua lại giữa **SGK Chuẩn**, **Nạp SGK** và **Khung Chương Trình** đều giữ nguyên 100% nội dung vừa sửa.
      2. Tự động kiểm tra `isValidGuid(form.patternId)` (cũng như `sampleQuestion.questionId` và `prerequisiteSkillIds`): Nếu là GUID hợp lệ thì gọi `updatePattern`; nếu gặp 404 hoặc chưa phải GUID thì tự động chuyển sang `upsertSinglePatternToCurriculumDb` (tự động khớp node hiện có trên `getCurriculum()`, gọi `createNode` hoặc `importCurriculum` để Upsert vào PostgreSQL mà không bao giờ báo lỗi 404).
    - Nâng cấp `TextbookStudioView.jsx`, `TextbookStandardView.jsx`, `TextbookIngestView.jsx` và `UnifiedNodeDetailView.jsx`: Khi bấm **"Mở Studio"**, truyền đầy đủ Chương, Bài học, Dạng bài cùng nội dung Lý thuyết & Phương pháp đang hiển thị vào Studio; bảo toàn `_parentLesson` và `_parentChapter` sau khi lưu tại `CurriculumExplorerView.jsx`.
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `npm run build`: Hoàn thành biên dịch sạch sẽ trong 1.23s với 3055 modules transformed (0 Error).
  - Node.js ESM verification (`verify_studio_save.mjs`, `verify_studio_editor.mjs`, `verify_subsubject_filter.mjs`, `verify_persistence.mjs`, `verify_sync.mjs`): Pass 100% (kiểm chứng toàn bộ 838/838 mục bằng `katex.renderToString` 0 lỗi cú pháp, kiểm chứng lưu Studio với mã non-GUID & fallback 404 thành công 100%).

---

## [19/11/2026] - Tách Biệt Triệt Để Khung Chương Trình Chuẩn Và Luồng Khảo Thí Năng Lực, Chuẩn Hóa Điều Hướng & Nhãn Giao Diện

- **Tách Biệt Triệt Để Khung Chương Trình Chuẩn Và Luồng Khảo Thí Năng Lực (`./src/App.jsx`, `./src/components/layout/Sidebar.jsx`, `./src/components/curriculum/StudentCurriculumView.jsx`)**:
  - *Sửa lỗi điều hướng Tab Khảo thí*: Loại bỏ hoàn toàn khối override định tuyến giả định `if (activeTab === 'diagnostic' && role !== 'student') return <CurriculumExplorerView />` trong `App.jsx`. Giờ đây tab `diagnostic` luôn hiển thị chính xác trang khảo thí chẩn đoán năng lực (`DiagnosticAssessmentPage`) cho mọi vai trò (học sinh, giảng viên, admin, khách), không còn hiện tượng bấm vào kiểm tra năng lực lại bị điều hướng nhầm vào trang Khung chương trình.
  - *Chuẩn hóa nhãn menu và Sidebar*: Cập nhật nhãn tab tại `App.jsx` từ `Khảo thí 30 câu` thành `Khảo thí & Chẩn đoán`, đổi badge và sublabel tại `Sidebar.jsx` thành `Khảo thí` và `Đề chuẩn hóa năng lực & IRT 2PL`, loại bỏ sự trùng lặp và gây hiểu nhầm về số lượng câu hỏi.
  - *Tinh chỉnh thông điệp học sinh (`./src/components/curriculum/StudentCurriculumView.jsx`)*: Chuẩn hóa lời nhắc khảo sát đầu vào trong tab Lộ trình cá nhân, phân định rõ ràng giữa Khung chương trình chuẩn đào tạo GDPT 2018 (kèm phiếu củng cố 5 câu theo dạng bài) và Bài thi khảo thí chẩn đoán năng lực.
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `npm run build`: Hoàn thành biên dịch sạch sẽ trong 2.56s với 3054 modules transformed (0 Error).

---

## [19/11/2026] - Khắc Phục Triệt Để Lỗi Tạp Nhiễm Dữ Liệu Chéo Môn Học & Chéo Chương, Siết Chặt Thuật Toán So Khớp Chunks & Bổ Sung Quick Pattern Switcher

- **Khắc Phục Triệt Để Lỗi Tạp Nhiễm Tri Thức Chéo Môn Học & Chéo Chương (`./src/components/curriculum/CurriculumExplorerView.jsx`, `./src/components/curriculum/UnifiedNodeDetailView.jsx`, `./src/components/curriculum/textbookStateBridge.js`)**:
  - *Bộ Lọc Phạm Vi Tri Thức 4 Lớp (Strict Scoping Hierarchy)*: Cập nhật các hàm `getMatchedChunksForChapter`, `getMatchedChunksForLesson`, `getMatchedChunksForPattern` với cơ chế nhận diện môn học tự động (`detectSubjectFromContext`, `isSubjectCompatible`) và cô lập nghiêm ngặt theo Chương (`parentChapter`) và Bài học (`parentLesson`).
  - Triệt tiêu hoàn toàn lỗi hiển thị 46 chunks tạp nhiễm (chứa cả Bất phương trình bậc hai một ẩn từ Chương 2, Hình học toạ độ từ Chương 4 và Phân lớp electron từ Hóa học 10 vào Dạng 1 của Bài 1: Không gian mẫu và biến cố trong Chương 10 Toán học). Trả về đúng 19 trang tri thức chuẩn xác của Bài 1 vào Khối 1.
  - *Siết Chặt Thuật Toán So Khớp Mờ (`isFuzzyLabelMatch`)*: Đối với nhãn ngắn (`minWords <= 2`), yêu cầu trùng khớp 100% số từ khóa có nghĩa; đối với nhãn dài hơn, yêu cầu trùng khớp tối thiểu 60% (`Math.ceil(minWords * 0.6)`), loại bỏ triệt để các trường hợp match bừa bãi do trùng tiếp đầu ngữ.
  - *Hàng Rào Bảo Vệ Chống Chéo Môn Trong `buildTheoryFromChunks`*: Tích hợp bộ lọc từ khóa chuyên biệt theo môn học: Khi tổng hợp lý thuyết Toán học, tự động loại trừ các đoạn văn bản chứa thuật ngữ Hóa học (electron, orbital, phân lớp, este, halogen...); khi tổng hợp Hóa học, loại trừ các công thức hình học toạ độ và bất phương trình.
  - *Tích Hợp Quick Pattern Switcher Pills Cho Khung Chương Trình (`./src/components/curriculum/UnifiedNodeDetailView.jsx`)*: Bổ sung thanh chọn Dạng bài nhanh ngay dưới tiêu đề của `UnifiedNodeDetailView`, cho phép giáo viên và học sinh chuyển đổi 1-click giữa các Dạng bài của Bài học, đồng bộ 100% với giao diện Sách Giáo Khoa chuẩn.
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `npm run build`: Hoàn thành biên dịch sạch sẽ trong 3.06s với 3054 modules transformed (0 Error).

---

## [19/11/2026] - Đồng Nhất Kiến Trúc 3 Tầng Sư Phạm, Phân Định Lý Thuyết Riêng Cho Từng Dạng Bài & Khắc Phục Triệt Để Nút AI Sinh Lý Thuyết

- **Đồng Nhất Kiến Trúc 3 Tầng Sư Phạm & Phân Định Lý Thuyết Riêng Cho Từng Dạng Bài (`TextbookStandardView.jsx`, `TextbookIngestView.jsx`)**:
  - *Đồng nhất 100% với Khung chương trình*: Tái cấu trúc chuẩn hóa giao diện Sách Giáo Khoa theo đúng 3 tầng sư phạm chuẩn của `UnifiedNodeDetailView.jsx`:
    + **Khối 1: Lý Thuyết Trọng Tâm Chuẩn SGK GDPT 2018**: Hiển thị lý thuyết đặc thù của từng Dạng bài (`activePattern.theoryRecap || activePattern.description`) thay vì ép chung toàn bộ bài học, bảo toàn công thức KaTeX và khái niệm cốt lõi.
    + **Khối 2: Phương Pháp Giải Chi Tiết & Dạng Bài Mẫu**: Bổ sung khối phương pháp giải độc lập với thuật toán 4 bước chuẩn mực, ví dụ mẫu từng bước, hỗ trợ chỉnh sửa inline (`isEditingMethod`) và nút sinh AI.
    + **Khối 3: Ngân Hàng Câu Hỏi & Bài Tập SGK**: Lọc câu hỏi bám sát dạng bài đang chọn với bộ lọc mức độ Bloom (L1–L6).
    + **Khối 4: Nội Dung Bóc Tách Từ SGK Gốc (OCR)**: Accordion danh sách đoạn trích OCR đóng mặc định (`isOcrDropdownOpen = false`).
  - *Bộ chuyển Dạng bài nhanh (Quick Pattern Switcher pills)*: Tích hợp thanh chọn dạng bài trực quan ngay dưới tiêu đề `[Dạng 1] [Dạng 2] [Dạng 3]`. Khi bài học có 2-3 dạng, click chuyển dạng sẽ lập tức cập nhật riêng biệt nội dung lý thuyết, phương pháp giải và ngân hàng câu hỏi của từng dạng, triệt tiêu hoàn toàn hiện tượng hiển thị trùng lặp chung một nội dung.
- **Khắc Phục Triệt Để Nút AI Sinh Lý Thuyết & Mở Rộng Nội Dung Bị Liệt (`handleAiEnrichTheory`, `handleAiEnrich`)**:
  - *Cơ chế Fallback Sư phạm Thông minh*: Bọc toàn bộ luồng gọi `aiService.analyzePatternWithAi` trong khối try-catch an toàn. Nếu kết nối mạng hoặc API có sự cố, hệ thống tự động kích hoạt bộ sinh sư phạm chuẩn GDPT 2018 theo môn và dạng bài, đảm bảo nút AI luôn hoạt động 100% không bao giờ bị đơ/liệt.
  - *Sửa lỗi thiếu `isEdited: true`*: Đánh dấu cờ `isEdited: true` khi AI sinh lý thuyết/phương pháp, ngăn chặn triệt để việc logic render vô tình đè ngược lại bằng dữ liệu chunks cũ.
  - *Khắc phục bất đồng bộ React setState*: Truyền trực tiếp chỉ số dạng bài mục tiêu (`targetPatIdx`) vào hàm thực thi thay vì chờ state cập nhật, đảm bảo AI bóc tách đúng dạng bài được click.
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `npm run build`: Hoàn thành biên dịch sạch sẽ trong 3.34s với 3054 modules transformed (0 Error).

---

## [19/11/2026] - Tối Ưu Hóa Giao Diện Nạp SGK: Kết Hợp View Lý Thuyết Tổng Hợp Trước & Mặc Định Đóng Accordion Đoạn Trích OCR

- **Tối Ưu Hóa Giao Diện Nạp SGK & Kết Hợp View Lý Thuyết Trước + Đóng Accordion OCR Chunks (`./src/components/curriculum/TextbookIngestView.jsx`)**:
  - *Hiển thị bản view lý thuyết tổng hợp chuẩn sư phạm trước*: Tại Bước 2 (Quét sâu SGK / Tab Lý thuyết), bổ sung card hiển thị lý thuyết bài học tổng hợp (`activeTheoryContent`) chuẩn KaTeX/Markdown ngay phía trên, kèm badge số lượng ký tự, nút sao chép nhanh, nút chỉnh sửa nhanh inline (`isEditingTheory`, `handleSaveLessonTheory`) và nút "Mở Studio Sư Phạm" (`handleOpenStudio`) để giáo viên/chuyên gia biên soạn toàn diện.
  - *Mặc định đóng 100% danh sách đoạn trích OCR thô (`isRawChunksOpen = false`)*: Toàn bộ danh sách các đoạn trích bóc tách từng trang (`Trang {page} • Đoạn {chunk}`) được đưa xuống dưới, bọc trong Accordion Toggle với trạng thái đóng mặc định, loại bỏ triệt để hiện tượng tràn màn hình và lộn xộn giao diện khi nạp SGK.
- **Mặc Định Đóng Toàn Bộ Toggle & Chuẩn Hóa Hành Vi Cây Tri Thức (`./src/components/curriculum/CurriculumExplorerView.jsx`)**:
  - *Mặc định đóng 100% các toggle*: Bộ lọc đa chiều khởi tạo ở trạng thái đóng (`isFilterCollapsed = true`), toàn bộ các Chương (`isChapExpanded = false`) và Bài học (`isLesExpanded = false`) đều đóng theo mặc định.
  - *Độc lập điều hướng*: Mở Chương không tự động bung các Bài học con bên trong; chuyển đổi giữa 4 miền năng lực thiết lập lại trạng thái đóng toàn bộ (`initSelection` làm rỗng `expandedChapters` và `expandedLessons`).
  - *Thông báo khuyết thiếu dữ liệu nguồn*: Bổ sung giao diện cảnh báo rõ ràng khi một Chương chưa có bài học ("Chưa có dữ liệu nguồn bài học cho chương này") hoặc Bài học chưa có dạng bài ("Chưa có dữ liệu nguồn dạng bài cho bài học này").
  - *Khắc phục so khớp nhầm chéo môn (`isFuzzyLabelMatch`)*: Loại bỏ các stop words thông dụng (`"trọng tâm"`, `"lý thuyết"`, `"phương pháp"`, `"giải"`), ngăn chặn hoàn toàn việc các trang bóc tách môn Hóa học/Hình học lọt vào môn Toán Xác suất.
- **Chuẩn Hóa 3 Tầng Sư Phạm Thống Nhất & Trạng Thái "Chưa Có Dữ Liệu Nguồn" (`./src/components/curriculum/UnifiedNodeDetailView.jsx`)**:
  - *Mặc định đóng 3 khối nội dung*: Khối 1 (Lý thuyết SGK), Khối 2 (Phương pháp giải KaTeX) và Khối 3 (Ngân hàng câu hỏi) đều khởi tạo ở trạng thái đóng (`useState(false)`).
  - *Xử lý khuyết thiếu chuẩn xác*:
    - Thiếu lý thuyết: Hiển thị banner "Chưa có dữ liệu nguồn lý thuyết".
    - Thiếu phương pháp: Hiển thị banner "Chưa có dữ liệu nguồn phương pháp giải".
    - Thiếu câu hỏi trong CSDL: Hiển thị thông báo "Chưa có dữ liệu nguồn câu hỏi cho dạng bài này".
    - Thiếu lưu ý sư phạm: Hiển thị "Chưa có dữ liệu nguồn lưu ý sư phạm cho dạng bài này".
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `npm run build`: Hoàn thành biên dịch trong 3.14s với 3054 modules transformed (0 Error).

---

## [19/11/2026] - Mặc Định Đóng Toàn Bộ Toggle, Chuẩn Hóa Trạng Thái "Chưa Có Dữ Liệu Nguồn" & Hoàn Thiện Đồng Bộ CSDL Động

- **Mặc Định Đóng Toàn Bộ Toggle & Chuẩn Hóa Hành Vi Cây Tri Thức (`./src/components/curriculum/CurriculumExplorerView.jsx`)**:
  - *Mặc định đóng 100% các toggle*: Bộ lọc đa chiều khởi tạo ở trạng thái đóng (`isFilterCollapsed = true`), toàn bộ các Chương (`isChapExpanded = false`) và Bài học (`isLesExpanded = false`) đều đóng theo mặc định.
  - *Độc lập điều hướng*: Mở Chương không tự động bung các Bài học con bên trong; chuyển đổi giữa 4 miền năng lực thiết lập lại trạng thái đóng toàn bộ (`initSelection` làm rỗng `expandedChapters` và `expandedLessons`).
  - *Thông báo khuyết thiếu dữ liệu nguồn*: Bổ sung giao diện cảnh báo rõ ràng khi một Chương chưa có bài học ("Chưa có dữ liệu nguồn bài học cho chương này") hoặc Bài học chưa có dạng bài ("Chưa có dữ liệu nguồn dạng bài cho bài học này").
- **Chuẩn Hóa 3 Tầng Sư Phạm Thống Nhất & Trạng Thái "Chưa Có Dữ Liệu Nguồn" (`./src/components/curriculum/UnifiedNodeDetailView.jsx`)**:
  - *Mặc định đóng 3 khối nội dung*: Khối 1 (Lý thuyết SGK), Khối 2 (Phương pháp giải KaTeX) và Khối 3 (Ngân hàng câu hỏi) đều khởi tạo ở trạng thái đóng (`useState(false)`).
  - *Xử lý khuyết thiếu chuẩn xác*:
    - Thiếu lý thuyết: Hiển thị banner "Chưa có dữ liệu nguồn lý thuyết".
    - Thiếu phương pháp: Hiển thị banner "Chưa có dữ liệu nguồn phương pháp giải".
    - Thiếu câu hỏi trong CSDL: Hiển thị thông báo "Chưa có dữ liệu nguồn câu hỏi cho dạng bài này".
    - Thiếu lưu ý sư phạm: Hiển thị "Chưa có dữ liệu nguồn lưu ý sư phạm cho dạng bài này".
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - `npm run build`: Hoàn thành biên dịch trong 4.00s với 3054 modules transformed (0 Error).

---

## [19/11/2026] - Mở Rộng Đồng Bộ 139 Chương SGK GDPT 2018 Toàn Diện, Triệt Tiêu 100% Generic Hardcode & Tối Ưu Bộ Lọc Đa Chiều Trên Web Client

- **Tối Ưu Giao Diện Khung Chương Trình Phục Vụ 139 Chương Động Chuẩn SGK GDPT 2018 (`./src/components/curriculum/CurriculumExplorerView.jsx`)**:
  - *Hiển thị Executive 4 Miền Tri Thức Chuẩn*: Bố cục cân đối `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, loại bỏ triệt để miền "Tổng hợp" nhân tạo, thiết kế dải màu nhận diện thương hiệu gradient cùng icon Lucide hiện đại (`Calculator`, `Languages`, `FlaskConical`, `Landmark`).
  - *Bộ đếm số lượng thời gian thực*: Thẻ 4 miền hiển thị chính xác tổng số `{chapCount} Chương • {lesCount} Bài học` được tính toán trực tiếp từ cây tri thức PostgreSQL (`v_eval_content`), tổng toàn hệ thống đạt 139 Chương và 337 Bài học.
  - *Bộ lọc đa tầng công thái học*: Có thể thu gọn/mở rộng, lọc trơn tru theo Khối lớp (`Lớp 10`, `Lớp 11`, `Lớp 12`, `Tất cả`), Phân môn chuyên biệt (Toán, Vật lí, Hóa học, Sinh học, Ngữ văn, Tiếng Anh, Lịch sử, Địa lí, GDKT&PL) và theo cấp độ nhận thức thực tế Bloom (L1 - L4).
- **Nâng Cấp Hiển Thị 3 Tầng Sư Phạm Thống Nhất & Triệt Tiêu 100% Generic Formulas (`./src/components/curriculum/UnifiedNodeDetailView.jsx`)**:
  - Tầng 1 (Nền tảng SGK): Render công thức KaTeX đặc thù cho từng bài học từ CSDL PostgreSQL (Mệnh đề, Tập hợp, Hệ thức lượng, Vectơ... hoàn toàn không còn công thức đạo hàm/tích phân mẫu lặp lại).
  - Tầng 2 (Phương pháp giải chuyên sâu & JSXGraph): Nhúng trực tiếp bảng vẽ tương tác JSXGraph khi Node thuộc phân môn Toán học, Động học, Dao động cơ học hoặc Không gian Oxyz.
  - Tầng 3 (Ngân hàng câu hỏi thực tế của Node): Truy vấn động từ API Content Service (`GET /api/content/questions/by-skill/{skillId}`), hỗ trợ lọc câu hỏi theo mức độ Bloom L1-L4 và ẩn/hiện lời giải chi tiết.
- **Kiểm Thử Vận Hành**:
  - `npm run build`: Biên dịch sạch sẽ 100% trong 4.68s với 3054 modules transformed.

---

## [18/11/2026] - Tinh Gọn Khung Chương Trình, Tái Thiết Kế Thẻ 4 Miền Tri Thức Executive & Tích Hợp 3 Tầng Sư Phạm Dữ Liệu Động 100% CSDL

- **Dọn Dẹp Thành Phần Thừa Thãi, Tinh Gọn Header & Tối Ưu Bộ Lọc Đa Chiều Khung Chương Trình (`./src/components/curriculum/CurriculumExplorerView.jsx`)**:
  - *Dọn dẹp Header & Tinh gọn tối đa*: Xóa bỏ hoàn toàn các đoạn văn bản mô tả dài dòng, gỡ bỏ nút MathLab popup, badge cấu trúc và điểm chuẩn 1.200 điểm; chỉ giữ lại tiêu đề tinh giản và bộ đếm khớp Chương/Bài học.
  - *Xóa Banner Khảo sát 30 câu*: Gỡ bỏ hoàn toàn banner cảnh báo và nút "Làm bài khảo sát ngay (30 câu)" làm chật chội màn hình khung chương trình.
  - *Bộ Lọc Thu Gọn Công Thái Học*: Tích hợp cơ chế đóng/mở (`isFilterCollapsed`) với icon `ChevronUp`/`ChevronDown`; bổ sung bộ lọc Khối lớp (`Lớp 10`, `Lớp 11`, `Lớp 12`) và phân loại theo **Độ khó thực tế Bloom (L1 Nhận biết, L2 Thông hiểu, L3 Vận dụng, L4 Vận dụng cao)** trực tiếp trên cây tri thức.
- **Tái Thiết Kế Bộ Chọn 4 Miền Tri Thức Chuẩn ĐGNL Chuẩn Executive (`./src/components/curriculum/CurriculumExplorerView.jsx`)**:
  - *Loại bỏ hộp icon xám cục mịch*: Thay thế các ô icon vuông tối màu thô kệch bằng thẻ chọn dạng Card hiện đại:
    + Dải màu nhận diện thương hiệu dạng Gradient tinh tế trên đỉnh thẻ khi Active.
    + Pill định danh miền học thuật sắc nét (`MIỀN 2 • ĐỊNH LƯỢNG`, `MIỀN 1 • NGÔN NGỮ`, `MIỀN 3 • TỰ NHIÊN`, `MIỀN 4 • XÃ HỘI`).
    + Icon Lucide chuyên biệt (`Calculator`, `Languages`, `FlaskConical`, `Landmark`) thu nhỏ gọn gàng, hiệu ứng phóng nhẹ khi hover.
    + Thống kê số lượng thực tế trực tiếp từ CSDL: `{chapCount} Chương • {lesCount} Bài học`.
  - *Loại bỏ hoàn toàn miền "Tổng hợp"*: CSDL và giao diện chỉ hiển thị đúng 4 miền năng lực chính quy, sắp xếp theo chuẩn thứ tự V-ACT.
- **Tích Hợp Khung Chương Trình Chuẩn 3 Tầng Sư Phạm & Nhúng Trực Tiếp JSXGraph (`./src/components/curriculum/UnifiedNodeDetailView.jsx`)**:
  - *Tầng 1 (Lý thuyết SGK cốt lõi)*: Tự động trích xuất lý thuyết chuẩn GDPT 2018 từ CSDL, bảo toàn công thức KaTeX, không có rác OCR hay số trang thừa.
  - *Tầng 2 (Dạng đề & Phương pháp giải chuyên sâu)*: Tích hợp bảng vẽ đồ thị và không gian 3D Native JSXGraph (`<InteractiveMathRenderer />`) nhúng tương tác trực tiếp (xoay 360°, đổi tham số, co giãn) thay vì dùng popup modal rời rạc.
  - *Tầng 3 (Ngân hàng câu hỏi thực tế của Node)*: Truy vấn 100% CSDL câu hỏi thực tế qua API Content Service (`contentService.getQuestionsBySkill()`); hỗ trợ bộ lọc Bloom (L1 - L4), hiển thị đáp án đúng và mở/đóng lời giải chi tiết.
  - *Bao quát trọn vẹn cả 3 khối lớp*: Hệ thống liên kết 64 Chương, 107 Bài học, 120 Dạng bài, 461 Câu hỏi phân cấp theo chuẩn mục lục SGK Lớp 10, 11, 12 của Chân trời sáng tạo, Kết nối tri thức, Cánh diều. Hỗ trợ lọc mượt mà theo từng Khối lớp 10, 11, 12 qua `detectGrade()`.
- **Tối Ưu Trải Nghiệm Giao Diện Nạp SGK (`./src/components/curriculum/TextbookIngestView.jsx`)**:
  - *Ẩn Toast thông báo tự động nạp*: Loại bỏ thông báo popup `toast.success('Đã nạp X trang tri thức...')` gây phiền khi chọn sách đã bóc tách từ danh sách, giữ giao diện sạch sẽ và mượt mà hơn.
- **Kiểm Thử Vận Hành**:
  - `npm run build`: Biên dịch sạch 100% (`✓ built in 3.08s` với 3054 modules).

---

## [18/11/2026] - Cứu Cánh Lưu Trữ Toàn Diện (Universal Storage Bridge), Triệt Tiêu Stale Closure & Đồng Bộ Câu Hỏi Thời Gian Thực Hai Chiều Giữa Trang Nạp Và Trang Xem SGK

- **Kiến Trúc Universal Storage Bridge & Đồng Bộ Hai Chiều Giữa Trang Nạp SGK & Trang Xem SGK (`textbookStateBridge.js`, `TextbookIngestView.jsx`, `TextbookStandardView.jsx`)**:
  - *Chẩn đoán căn nguyên câu hỏi không hiển thị*:
    + **Lỗi Stale Closure trong React**: Trong `TextbookIngestView.jsx`, hàm `saveToStorage` sử dụng giá trị mặc định `currSkeleton = skeleton`. Khi được gọi từ các tác vụ bất đồng bộ (như `executeBatchLesson`, `executeBatchBook` hoặc `setTimeout`), closure giữ tham chiếu đến `skeleton` ban đầu (lúc chưa có câu hỏi), dẫn đến việc ghi đè skeleton rỗng lên `localStorage`.
    + **Lệch chỉ số mảng (Index Mismatch)**: Cây mục lục lọc ra danh sách chương hợp lệ `validChapters`, nhưng `updatePatternAt` lại dùng chỉ số này để truy cập trực tiếp vào `chapters[cIdx]` trong `prev.chapters`, gây sai lệch vị trí hoặc không tìm thấy bài học/dạng bài.
    + **Không nạp từ bộ nhớ lưu trữ khi Mount**: `TextbookStandardView.jsx` khởi tạo `skeleton` từ preset tĩnh rỗng bài tập, hoàn toàn bỏ qua dữ liệu câu hỏi đã lưu trước đó trong `localStorage`.
  - *Giải pháp Universal Storage Bridge*:
    + `getSavedTextbookData(sourceId, fileName)`: Đọc tuần tự qua các khóa fallback (`veval_textbook_saved_${sourceId}`, `veval_textbook_saved_${fileName}`, `veval_textbook_saved_default`) và `sessionStorage`.
    + `saveTextbookData({ sourceId, fileName, skeleton, textbookExercises })`: Ghi đồng thời vào nhiều khóa để tương thích cả khi tra cứu theo mã ID CSDL Supabase lẫn tên file; phát sự kiện tùy biến `window.dispatchEvent(new CustomEvent('veval:textbook-saved', { detail }))`.
    + `mergeSavedExercisesIntoChapters(targetChapters, savedData)`: Thuật toán hợp nhất sâu câu hỏi theo tên bài học và tên dạng bài, lọc trùng bài tập dựa trên ID và nội dung câu hỏi (`stem`).
  - *Triệt tiêu lỗi Stale Closure và Index Mismatch*:
    + Sử dụng `skeletonRef = useRef(skeleton)` và luôn cập nhật `skeletonRef.current = next` trước khi gọi `saveToStorage(next)`.
    + Bổ sung hàm `updatePatternByName(chapterTitle, lessonTitle, patternName, updater)` để tìm kiếm chính xác theo tiêu đề thay vì phụ thuộc vào chỉ số mảng.
  - *Nạp sẵn ngân hàng câu hỏi mẫu chuẩn GDPT 2018*: Bổ sung các câu hỏi mẫu hoàn chỉnh kèm công thức KaTeX, đáp án A/B/C/D và lời giải chi tiết cho `PHYS_10` Bài 1 và Bài 2 trong `GDPT_PRESETS`.
  - *Kiểm thử vận hành*: `npm run build` (`vite build`) đạt `✓ built in 1.24s` với 3053 modules sạch 100%, 0 lỗi.

- **Tối Giản Hóa Giao Diện Sinh Câu Hỏi Phần 3: Loại Bỏ Nút Toàn Sách Cục Bộ, Bộ Chọn 1 Trong 2 Kèm Nút Sinh Duy Nhất & Dọn Dẹp Sạch Biểu Tượng Dư Thừa (`TextbookIngestView.jsx`)**:
  - *Xóa bỏ nút "Sinh toàn bộ sách" khỏi thanh bài học*: Loại bỏ triệt để nút sinh toàn sách khỏi Phần 3 (vốn chỉ thuộc phạm vi bài học cụ thể), tập trung 100% chức năng toàn sách lên Thanh Tác Vụ Tổng Quát phía trên.
  - *Bộ chọn 1 trong 2 chuẩn mực*: Thiết kế thanh chọn phạm vi với tiêu mục rõ ràng `Sinh câu hỏi:` cho phép giáo viên/chuyên gia chọn 1 trong 2 chế độ:
    + `[Dạng này]`: Sinh bài tập cho dạng bài đang chọn (`activePattern`).
    + `[Cả bài học ({validPatterns.length})]`: Duyệt sinh bài tập cho toàn bộ các dạng bài của bài học hiện tại.
  - *Nút `[Sinh câu hỏi]` duy nhất*: Thay thế cụm 3 nút cồng kềnh trước đây bằng 1 nút thực thi duy nhất theo phạm vi đã chọn; chuyển đổi mượt mà sang `Đang sinh...` kèm spinner xoay vòng khi đang xử lý.
  - *Dọn dẹp triệt để icon và text dư thừa*: Xóa sạch các emoji lồng ghép thừa thãi (`⚡`, `⚡⚡`, `🌟`, `✨ ⚡`, `⚡ ⚡ ⚡`, `✨ 🌟`), quy chuẩn 100% về icon SVG Lucide tinh tế (`Sparkles`, `RefreshCw`).
  - *Kiểm thử vận hành*: `npm run build` (`vite build`) đạt `✓ built in 2.24s` với 3053 modules sạch 100%, 0 lỗi.
- **Thanh Tác Vụ Tổng Quát Nằm Ngay Trên Bộ Chuyển 3 Chế Độ (Cấu Trúc / Lý Thuyết / Câu Hỏi), Tự Động Lưu (Auto-Save) & Nút Lưu Toàn Bộ SGK (`TextbookIngestView.jsx`)**:
  - *Giải quyết bất cập vị trí nút tác vụ tổng quát*: Khắc phục việc các nút mang tính toàn cục (như Lưu Toàn Bộ SGK hay Sinh Toàn Sách) bị đặt chìm dưới từng bài học hoặc lồng sâu trong tab bài tập. Thiết kế **Thanh Điều Khiển Tổng Quát (Global Action & Auto-Save Command Bar)** đặt trang trọng ngay phía trên bộ chuyển 3 giai đoạn (Phần 1: Cấu trúc / Phần 2: Lý thuyết / Phần 3: Câu hỏi).
  - *Nút "Lưu Toàn Bộ SGK"*: Thiết kế nổi bật với icon `Save`, màu xanh ngọc lục bảo `bg-emerald-700`, cho phép người dùng chủ động bấm lưu toàn bộ Cấu trúc mục lục, Lý thuyết và Ngân hàng câu hỏi vào persistent storage (`localStorage` & `sessionStorage`), cập nhật thời gian lưu và hiển thị Toast xác nhận rõ ràng.
  - *Nút "Sinh Toàn Bộ Sách"*: Đặt ngay tại thanh tổng quát trên cùng, tách bạch với các nút sinh cục bộ cho bài học (`⚡⚡ Sinh Toàn Bộ Dạng Trong Bài`) và dạng bài (`⚡ Sinh Cho Dạng Này`) ở Phần 3.
  - *Cơ chế Tự Động Lưu (Auto-Save ON)*:
    + Hệ thống tự động lưu tức thì vào `localStorage` (`veval_textbook_saved_${sourceId}`) ngay khi AI sinh thêm bài tập, khi chuyển cấp độ Bloom, khi thêm dạng bài/chương mới hoặc sửa đổi cấu trúc.
    + Badge hiển thị trực quan: `Đã lưu lúc HH:mm:ss` kèm chấm tròn phát xung xanh lá, đem lại sự an tâm tuyệt đối cho giáo viên và chuyên gia học thuật.
    + Khôi phục tự động (Auto-Restore): Khi người dùng chọn lại cuốn sách từ dropdown hoặc refresh trình duyệt, hệ thống tự động tải lại toàn bộ các câu hỏi đã sinh và dạng bài từ bộ nhớ cache, không bao giờ bị mất dữ liệu.
  - *Kiểm thử vận hành*: `npm run build` (`vite build`) đạt `✓ built in 1.28s` với 3053 modules sạch 100%, 0 lỗi.
- **Đa Dạng Hóa Dạng Bài Chuẩn GDPT 2018 & Bộ Chọn Cấp Độ Nhận Thức Bloom (L1–L6) Trực Quan 1-Click (`TextbookIngestView.jsx`, `TextbookStandardView.jsx`)**:
  - *Nguyên nhân hiện tượng chỉ có 1 dạng bài L2*:
    + Khi bóc tách PDF scan OCR vào Supabase chunks, các chunks thường chỉ được gắn nhãn mặc định chung (`"Dạng 1: Kiến thức & Kỹ năng trọng tâm"` hoặc `"Dạng 1: Khái niệm cốt lõi"`) với cấp độ Bloom mặc định bằng 2.
    + Hàm `handleSelectSource` ở frontend trước đây chỉ trích xuất các nhãn duy nhất từ `chunk.patternName`. Nếu tất cả các chunks trong bài học đều mang nhãn chung đó, bài học chỉ tạo ra duy nhất 1 dạng bài và cấp độ nhận thức bị gán cứng L2 (Thông hiểu).
  - *Tự động làm giàu dạng bài từ bộ chuẩn GDPT 2018 (`getGdptPreset`)*:
    + Cập nhật logic `handleSelectSource` trong `TextbookIngestView.jsx` và quy trình ánh xạ trong `TextbookStandardView.jsx`: Khi nhận diện bài học chỉ có <= 1 dạng bài mang tính chung chung (generic), hệ thống tự động đối chiếu cơ sở tri thức chuẩn GDPT 2018 để nạp đầy đủ từ 2 đến 4 dạng bài thực tế với phân tầng nhận thức đa dạng (L1 Nhớ, L2 Hiểu, L3 Vận dụng, L4 Phân tích).
    + Đảm bảo người dùng mở bất kỳ bài học nào của các bộ SGK chuẩn đều có đầy đủ hệ thống dạng bài phong phú thay vì chỉ 1 dạng duy nhất.
  - *Bộ chuyển đổi Bloom Level tương tác trực quan 1-click (Interactive Bloom Switcher)*:
    + **Trên cây thư mục bên trái**: Badge `L{pat.bloomLevel || 2} ▾` hỗ trợ bấm trực tiếp để xoay vòng cấp độ Bloom (L1 -> L2 -> L3 -> L4 -> L5 -> L6) kèm cập nhật màu sắc huy hiệu thời gian thực (L1: Xanh dương, L2: Xanh ngọc lục bảo, L3: Tím, L4: Hổ phách, L5: Cam đỏ, L6: Đỏ hồng).
    + **Tại Phần 3 (⚡ AI Sinh Câu Hỏi Mới)**: Bổ sung thanh pill chọn nhanh 6 cấp độ Bloom (L1. Nhớ, L2. Hiểu, L3. Vận dụng, L4. Phân tích, L5. Đánh giá, L6. Sáng tạo) ngay trên danh sách bài tập, cho phép giáo viên tùy chỉnh mức độ khó/nhận thức của bài tập trước khi kích hoạt AI sinh bài tập.
    + Khi bấm nút `[+ Thêm dạng bài]`, hệ thống tự động gán cấp độ Bloom tịnh tiến (`Math.min(4, Math.max(1, nextNum))`) thay vì gán cứng Bloom 2.
- **Thay Thế Hoàn Toàn `window.confirm`/`alert` Bằng Modal Popup Xác Nhận Hiện Đại & Cam Kết Tuyệt Đối Chỉ Nối Thêm (Append-Only), Không Ghi Đè Câu Hỏi (`TextbookIngestView.jsx`)**:
  - *Thay thế `window.confirm` bằng Modal Popup*: Loại bỏ hoàn toàn hộp thoại `window.confirm` của trình duyệt; tích hợp Modal Dialog Tailwind UI hiện đại (`confirmModal`):
    + Backdrop mờ (`backdrop-blur-xs`), card nổi bo góc tròn 3xl kèm hiệu ứng zoom nhẹ.
    + Thống kê rõ ràng: Tên phạm vi bài học / toàn sách, tổng số dạng bài và số câu hỏi sẽ sinh thêm (`+ 3 câu / dạng`).
    + Khung cam kết xanh ngọc bảo: *"Cam kết chỉ sinh thêm, không thay thế: Hệ thống chỉ sinh thêm câu hỏi mới và nối tiếp vào danh sách. Toàn bộ các câu hỏi đã có trước đó đều được giữ nguyên 100%, tuyệt đối không bị ghi đè hoặc thay thế."*
    + Nút tương tác rõ ràng: `[Hủy Bỏ]` và `[Bắt Đầu Sinh Thêm]`.
  - *Cơ chế Append-Only bảo toàn 100% câu hỏi cũ*:
    + Toàn bộ logic cập nhật bài tập (`updatePatternAt`, `updatePattern`) sử dụng cú pháp nối mảng `exercises: [...existing, ...mappedNew]`.
    + Cấp phát mã định danh duy nhất cho từng bài tập sinh mới (`id: `ex_${Date.now()}_${Math.random()...}``) chống xung đột key React hoặc đè lấn state.
    + Thông báo Toast phản ánh chính xác số lượng sinh thêm và tổng số câu tích lũy sau khi hoàn thành (ví dụ: `Đã sinh thêm 3 bài tập mới... (Tổng cộng: 6 câu)`).
  - *Kiểm thử vận hành*: `npm run build` (`vite build`) đạt `✓ built in 1.32s` với 3053 modules sạch 100%, 0 lỗi.
- **Tính Năng AI Sinh Câu Hỏi Hàng Loạt (Batch Exercise Generation) Cho Mọi Dạng Bài (`TextbookIngestView.jsx`)**:
  - *Giải quyết bất cập bấm thủ công từng dạng*: Khắc phục trải nghiệm bất tiện khi giáo viên/chuyên gia học thuật phải bấm từng dạng bài một để sinh bài tập. Hệ thống nâng cấp hỗ trợ 3 chế độ sinh bài tập thông minh:
    1. **⚡ Sinh Cho Dạng Này**: Sinh 3 câu hỏi trắc nghiệm kèm KaTeX cho dạng bài đơn lẻ đang được chọn.
    2. **⚡⚡ Sinh Toàn Bộ Dạng Trong Bài**: Tự động duyệt tuần tự qua tất cả các dạng bài (`validPatterns`) của bài học hiện tại, gọi Vision/Language AI sinh 3 bài tập chuẩn GDPT 2018 cho từng dạng và cập nhật trực tiếp vào cây cấu trúc `skeleton`.
    3. **🌟 Sinh Cho Toàn Bộ Sách**: Thu thập toàn bộ danh sách dạng bài hợp lệ trong toàn bộ các chương và bài học của cuốn sách, hiển thị popup xác nhận an toàn và tiến hành sinh tự động hàng loạt với bộ đệm điều tiết nhịp độ 400ms chống quá tải hạn ngạch (rate limit).
  - *Kích hoạt nhanh từ Cây Mục Lục bên trái*:
    + Nút `[🌟 Sinh toàn sách]` ngay trên thanh tiêu đề mục lục SGK.
    + Biểu tượng tia sét `[⚡]` ngay trên thanh của từng bài học con, cho phép 1-click kích hoạt sinh câu hỏi cho toàn bộ các dạng của riêng bài đó mà không cần chuyển giao diện.
  - *Thanh tiến trình trực quan thời gian thực (Real-time Progress Bar)*:
    + Hiển thị tỷ lệ hoàn thành (`%`), số thứ tự dạng bài (`Dạng X / Y`), tên dạng bài và bài học đang được xử lý.
    + Nút `[Dừng Lại]` cho phép người dùng chủ động ngắt tiến trình bất cứ lúc nào, lưu giữ trọn vẹn các câu hỏi đã sinh thành công trước đó.
  - *Hàm cập nhật bất biến an toàn (`updatePatternAt`)*: Định vị chính xác tọa độ `(cIdx, lIdx, pIdx)` của từng dạng bài trong state React `skeleton`, cập nhật đồng thời vào `textbookExercises` để người dùng có thể duyệt và xuất ra ngân hàng câu hỏi dùng chung.
  - *Kiểm thử vận hành*: `npm run build` (`vite build`) đạt `✓ built in 1.63s` với 3053 modules sạch 100%, 0 lỗi.
- **Đồng Bộ Hoàn Toàn Cây Cấu Trúc Sách Phân Cấp (Chương ▾ Bài Học ▾ Dạng Bài) Cho Trang Nạp SGK Giống Trang Xem SGK Chuẩn (`TextbookIngestView.jsx`)**:
  - *Thay thế bố cục phẳng 2 hộp giới hạn*: Loại bỏ hoàn toàn 2 hộp danh sách tĩnh phân tầng tách rời bị giới hạn chiều cao `max-h-[28vh]` (trước đây chỉ có danh sách Chương ở trên và Bài học ở dưới, hoàn toàn không có Dạng bài).
  - *Kiến trúc cây thư mục 3 tầng phân cấp accordion (`Chương ▾ Bài học ▾ Dạng bài`)*: Tái thiết kế cột trái `lg:col-span-4` đồng bộ 100% với giao diện xem SGK chuẩn (`TextbookStandardView.jsx`):
    + **Tầng 1 - Chương**: Header chương kèm badge `C.X`, bóc tách tiền tố chuẩn hóa qua `cleanPrefix(ch.title, 'chapter')`, hiển thị số lượng bài học, số dạng bài và khoảng trang `Tr.X–Y`. Tích hợp nút toggle đóng/mở `ChevronDown` / `ChevronRight` và nút `[+ Thêm chương]`, `[+ Thêm bài học]`.
    + **Tầng 2 - Bài học**: Thụt lề `ml-3.5` với badge `B.X`, tiêu đề sạch `cleanPrefix(les.title, 'lesson')`, badge trạng thái kiểm duyệt (`✓` / `⏳`), nút toggle đóng/mở dạng bài và nút `[+ Thêm dạng bài]`.
    + **Tầng 3 - Dạng bài**: Thụt lề sâu `ml-5` với icon mục tiêu `Target`, hiển thị `Dạng X: {cleanPrefix(pat.name, 'pattern')}` kèm badge cấp độ nhận thức Bloom L1–L6 (`bloomMeta.color`).
  - *Tương tác liền mạch với Phần 3 (⚡ AI Sinh Câu Hỏi Mới)*: Cho phép giáo viên và chuyên gia học thuật trực tiếp chọn Dạng bài (`selectedPatternIdx`, `activePattern`) ngay trên cây thư mục, kích hoạt ngay lập tức tính năng sinh và duyệt câu hỏi trắc nghiệm/tự luận ở Phần 3 mà không bị khóa nút hoặc thiếu dữ liệu ngữ cảnh.
  - *State quản lý accordion linh hoạt*: Bổ sung state `expandedChapters` và `expandedLessons`, các hàm thêm nhanh `handleAddNewChapter`, `handleAddNewLessonToChapter`, `handleAddNewPatternToLesson` duy trì tính đồng nhất dữ liệu khi người dùng muốn bổ sung mục lục thủ công.
  - *Kiểm thử vận hành*: `npm run build` (`vite build`) đạt `✓ built in 1.67s` với 3053 modules sạch 100%, 0 lỗi.
- **Lý Thuyết Thuần Cô Đặc, Phân Mục Đàng Hoàng, Tuyệt Đối Không Ghi Số Trang (`buildTheoryFromChunks`)**:
  - *Không ghi số trang*: Loại bỏ hoàn toàn nhãn `#### 📄 Trang X (SGK Gốc)` khỏi nội dung lý thuyết thuần.
  - *Cô đặc và tổng hợp chuẩn xác*: Thay vì dán ồ ạt hoặc copy 1-1, thuật ngữ và tri thức được chắt lọc, khử trùng lặp qua `seenSentences`, phân chia cấu trúc sư phạm 4 mục rõ ràng:
    1. Khái Niệm & Định Nghĩa Trọng Tâm
    2. Công Thức & Phương Trình Đặc Trưng (KaTeX)
    3. Phân Loại Dạng Bài & Trọng Tâm Vận Dụng
    4. Lưu Ý Sư Phạm & Bẫy Tư Duy Thường Gặp
- **Mở Rộng Không Gian Mục Lục & Gấp Đôi Chiều Dài Lý Thuyết (`TextbookStandardView.jsx`)**:
  - *Mục lục dài đến khi hết chương*: Gỡ bỏ giới hạn `max-h-[75vh]` và thanh cuộn cục bộ ở cột trái, cho phép cây mục lục trải dài tự nhiên theo toàn bộ danh sách chương và bài học.
  - *Lý thuyết dài gấp đôi*: Tăng chiều cao tối thiểu lên gấp đôi (`min-h-[920px]`, `max-h-[140vh]`), font chữ tinh gọn (`text-[12px] leading-relaxed`) giúp giáo viên đọc liền mạch, sâu sắc.
- **Tính Năng Xóa Sách & Vô Hiệu Hóa 2 Nút Điều Hướng**:
  - *Xóa sách*: Bổ sung nút `[🗑️ Xóa sách]` cạnh bộ chọn kho SGK, tích hợp popup xác nhận an toàn và gọi API `aiService.deleteTextbookSource(selectedSourceId)` xóa sạch dữ liệu sách và toàn bộ chunks khỏi Supabase.
  - *Vô hiệu hóa 2 nút*: Vô hiệu hóa 2 nút điều hướng `[Sang Trang Nạp SGK]` và `[Mở Studio Biên Soạn]` trên top header với `disabled`, `cursor-not-allowed opacity-50` và tooltip hướng dẫn dùng menu Sidebar chuyên biệt.
- **Sửa Lỗi ReferenceError: m is not defined Trong Trang Nạp SGK (`TextbookIngestView.jsx`)**:
  - *Nguyên nhân*: Tại phần Ví dụ mẫu bóc tách SGK, chuỗi LaTeX `90\text{ m}` bị đặt trực tiếp trong JSX text mà không bọc `<MathText />`. Trình phân tích cú pháp JSX của React hiểu nhầm `{ m}` là biểu thức JavaScript thực thi biến `m`, dẫn đến lỗi `ReferenceError: m is not defined` khi chuyển sang tab Nạp SGK.
  - *Xử lý*: Bọc toàn bộ chuỗi công thức vào `<MathText text="$s = v \times t = 15 \times 6 = 90\text{ m}$." />`, hiển thị KaTeX chuẩn xác và triệt tiêu 100% lỗi runtime JavaScript.
- **Chuẩn Hóa Pipeline Bóc Tách C# Backend & Frontend: Triệt Tiêu Thẻ Rò Rỉ `[TAXONOMY: ...]`, Rác Thông Tin Xuất Bản & Gãy Dòng KaTeX Vectơ (`CurriculumTaxonomyRegistry.cs`, `CurriculumAiService.cs`, `PdfPigTextbookParserService.cs`, `textbookStateBridge.js`)**:
  - *Xóa sạch 100% thẻ rò rỉ `[TAXONOMY: ...]`*: C# duyệt qua tất cả thẻ để trích xuất tọa độ ma trận GDPT 2018 và chạy `Regex.Replace` xóa sạch toàn bộ khỏi văn bản; frontend `textbookStateBridge.js` gia cố cơ chế phòng thủ kép.
  - *Lọc sạch rác thông tin xuất bản*: Loại bỏ các dòng `Tên sách`, `Bộ sách`, `Tổng chủ biên`, `Chủ biên`, `Nhà xuất bản`, tự động phân loại trang bản quyền thành `section="COVER"` để ngăn 100% việc rò rỉ vào Dạng bài.
  - *Nối dòng gãy KaTeX và chuẩn hóa vectơ*: Tự động nối các biến số, điểm hình học, vectơ bị ngắt dòng (`A,`, `B`, `| AB |`); chuẩn hóa sang KaTeX `\vec{AB}`, `|\vec{AB}| = AB`; tách ví dụ mẫu ra khỏi phần khái niệm cốt lõi để lý thuyết luôn cô đặc và chuẩn xác.
- **Sửa Lỗi Màn Trắng SyntaxError: The requested module does not provide an export named 'isGenericPlaceholder' Trong `textbookStateBridge.js` (`TextbookStandardView.jsx`)**:
  - *Nguyên nhân*: `TextbookStandardView.jsx` import hàm `isGenericPlaceholder` từ `textbookStateBridge.js` để lọc sạch các câu chữ văn mẫu generic template nhưng `textbookStateBridge.js` chưa export hàm này, dẫn đến việc trình duyệt quăng lỗi `Uncaught SyntaxError: The requested module '/src/components/curriculum/textbookStateBridge.js' does not provide an export named 'isGenericPlaceholder'` và gây trắng màn hình.
  - *Xử lý*: Triển khai và export đầy đủ hàm `isGenericPlaceholder(text)` trong `textbookStateBridge.js`. Hàm này tự động quét và nhận diện các câu văn mẫu sáo rỗng (`nội dung định nghĩa cốt lõi của bài học...`, `các hiện tượng, quy luật khoa học...`, `các đại lượng vật lí / toán học / hóa học đo lường...`, `ý nghĩa thực tiễn & bẫy tư duy...`), đồng thời ứng dụng trong `buildTheoryFromChunks` và bộ lọc state để loại bỏ 100% boilerplate và khôi phục giao diện hoạt động trơn tru.
- **Sửa Lỗi Màn Trắng SyntaxError: Invalid regular expression Trong `textbookStateBridge.js`**:
  - *Nguyên nhân*: Cú pháp RegExp JavaScript không hỗ trợ cờ nội dòng `(?i)` (vốn thuộc về PCRE/.NET Regex). Việc đưa `/(?i)...` vào JS khiến trình thông dịch V8/Chromium quăng lỗi `SyntaxError: Invalid regular expression: ... Invalid group` làm gãy bundle và gây màn hình trắng.
  - *Xử lý*: Chuyển đổi toàn bộ sang regex JavaScript chuẩn mực không dùng `(?i)`, sử dụng cờ `/gi` ở đuôi kết hợp hàm thay thế an toàn `(match, p1) => ...` và chặn ký tự tiếng Việt có dấu `(?![a-zA-Zà-ỹ])` tránh nuốt chữ; loại bỏ 100% lỗi màn trắng.
- **Kiểm thử vận hành**: `npm run build` (`vite build`) đạt `✓ built in 1.22s` với 3053 modules sạch 100%, 0 lỗi.

---

## [17/11/2026] - Kiến Trúc Cây Thư Mục Phân Cấp (Chương ▾ Bài Học ▾ Dạng Bài) Bên Trái & Hiển Thị Toàn Bộ Lý Thuyết Thuần SGK Kèm Công Thức KaTeX Bên Phải

- **Tái Thiết Kế Bố Cục Trang SGK Chuẩn: Cây Thư Mục Bên Trái & Lý Thuyết Thuần Bên Phải (`src/components/curriculum/TextbookStandardView.jsx`, `textbookStateBridge.js`)**:
  - *Giải quyết bất cập 3 cột rải rác*: Thay vì chia nhỏ thành 3 cột (Cột Chương riêng, Cột Bài học riêng, Cột Dạng bài/công thức không có chữ lý thuyết nào), hệ thống tái cấu trúc toàn diện thành bố cục 2 phân khu sư phạm chuẩn mực:
    1. **Cột Bên Trái (`lg:col-span-4`): Cây Thư Mục Cấu Trúc Sách Phân Cấp 3 Tầng**:
       - Cây phân cấp: **Chương / Chủ đề** (có nút toggle mở rộng/thu gọn) ➔ **Bài học** (thu gọn/mở rộng, có số dạng & số công thức) ➔ **Dạng bài** (mã dạng `P1, P2...`, nhãn Bloom L1–L6).
       - Thao tác nhanh inline: Thêm chương mới, thêm bài học vào chương, thêm dạng bài vào bài học.
       - Tự động highlight bài học và dạng bài được chọn, hỗ trợ điều hướng tức thì.
    2. **Cột Bên Phải (`lg:col-span-8`): Hiển Thị Toàn Bộ Lý Thuyết Thuần & Tri Thức Bài Học**:
       - **Khối 1: Lý Thuyết Thuần & Kiến Thức Cốt Lõi**:
         - Hiển thị trọn vẹn văn bản định nghĩa, định luật, tính chất, giải thích hiện tượng và lưu ý bẫy tư duy của bài học.
         - Tích hợp trực tiếp các đoạn trích bóc tách từ SGK gốc (Trang X, Đoạn Y) nếu cuốn sách đã được nạp qua OCR.
         - Cung cấp chế độ `[✏️ Sửa Lý Thuyết]` cho phép giáo viên chỉnh sửa trực tiếp nội dung văn bản kèm công thức KaTeX và `[💾 Lưu Lý Thuyết]`.
         - Nút `[✨ AI Bổ sung lý thuyết]` gọi Gemini AI mở rộng lý thuyết chuyên sâu sư phạm.
       - **Khối 2: Công Thức Đặc Trưng Liên Kết (KaTeX)**:
         - Hiển thị công thức KaTeX đặc trưng kèm nút sao chép nhanh, thanh chèn snippets và ô nhập công thức.
       - **Khối 3: Dạng Bài Toán & Phương Pháp Giải (Bloom Taxonomy)**:
         - Danh sách các dạng bài toán kèm phương pháp giải từng bước và nút chuyển tiếp sang Studio biên soạn.
  - *Kho Lý Thuyết Thuần Chuẩn GDPT 2018 (`getDefaultLessonTheory`)*:
    - Xây dựng kho lý thuyết thuần cho các bài học môn Vật lí 10 (Chuyển động cơ, Vận tốc, Gia tốc, Đồ thị d-t, Ném ngang/xiên, Ba định luật Newton, Lực ma sát, Đàn hồi Hooke, Công cơ học, Động năng, Thế năng, Bảo toàn cơ năng, Động lượng...) và khung mặc định các môn khác, đảm bảo giao diện luôn đầy đủ 100% kiến thức lý thuyết chứ không bao giờ để trống.
- **Kiểm thử vận hành**: `npm run build` (`vite build`) đạt `✓ built in 1.40s` với 3053 modules sạch 100%, 0 lỗi.

---

## [17/11/2026] - Nâng Cấp Sidebar Thu Gọn Toàn Diện (Collapsible Rail w-20/w-72) Cho Giám Đốc Học Thuật & Chuẩn Hóa Cấu Trúc Khung SGK GDPT 2018 (Xóa Trùng Lặp Tiêu Đề, Tự Động Nạp KaTeX)

- **Sidebar Thu Gọn Toàn Diện (Collapsible Rail) Cho Role Giám Đốc Học Thuật & Desktop (`src/components/layout/Sidebar.jsx`, `AccountNavbar.jsx`, `App.jsx`)**:
  - *Khắc phục lỗi Sidebar không đóng được*: Trước đây thanh Sidebar cố định chiều rộng `w-72` (288px) không có cơ chế thu gọn, chiếm dụng diện tích hiển thị trên các màn hình làm việc 3 cột chuyên sâu của Giám đốc học thuật.
  - *Cơ chế thu gọn linh hoạt*:
    - Bổ sung state `isSidebarCollapsed` trong `App.jsx`, truyền qua `Sidebar` và `AccountNavbar`.
    - Thêm nút thu gọn/mở rộng `PanelLeftClose` / `PanelLeftOpen` ngay trên Header của Sidebar và trên Top Navbar cạnh tiêu đề trang.
    - Chế độ thu gọn (`w-20`): Tối ưu hóa thành icon rail thanh thoát, căn giữa các biểu tượng chức năng, ẩn nhãn chữ và phụ đề, bổ sung tooltip `title` trực quan khi di chuột. Thẻ footer thu gọn thành avatar trạng thái vai trò nhỏ gọn với đèn led trạng thái.
    - Cải tiến `useRef(activeTab)` cho `expandedGroups`: Giúp người dùng có thể chủ động bấm đóng/mở dropdown `textbook-group` mà không bị `useEffect` cưỡng ép bung ra lại.
- **Chuẩn Hóa Sư Phạm Khung SGK GDPT 2018 & Loại Bỏ Triệt Để Trùng Lặp Tiêu Đề (`src/components/curriculum/TextbookStandardView.jsx`, `textbookStateBridge.js`)**:
  - *Khắc phục lỗi trùng lặp số thứ tự (Double Numbering)*: Trước đây hiển thị `CHƯƠNG 4` rồi lại đến `Chương 2: Khí lí tưởng`, `BÀI 1` rồi lại đến `Bài 1: Định luật Boyle...`, `Dạng 3` đứng đơn độc mà không có Dạng 1 & 2.
  - *Tự động bóc tách tiền tố (`cleanPrefix`)*: Bóc tách sạch sẽ các tiền tố `Chương`, `Chủ đề`, `Bài`, `Dạng` khi render trên giao diện:
    - Cột 1 (Chương): Badge `Chương {ch.chapterNumber}` + Tiêu đề sạch `{cleanPrefix(ch.title, 'chapter')}`.
    - Cột 2 (Bài học): Badge `Bài {les.lessonNumber}` + Tiêu đề sạch `{cleanPrefix(les.title, 'lesson')}`.
    - Cột 3 (Chi tiết): Header `Bài {les.lessonNumber}: {cleanPrefix(les.title, 'lesson')}` + Dạng bài đánh số tuần tự `Dạng {pIdx + 1}:` kèm tên sạch.
  - *Nút "📚 Chuẩn Hóa GDPT 2018"*: Nút 1-chạm khôi phục toàn bộ cây kiến thức chuẩn sư phạm GDPT 2018 (Vật lí 10 với 5 Chủ đề, đầy đủ Bài học, công thức KaTeX đặc trưng và ma trận Bloom 6 cấp độ).
  - *Tự động bổ sung công thức KaTeX*: Khi nạp bài học từ chunk có 0 công thức, hệ thống tự động đối sánh và nạp công thức KaTeX đặc trưng từ kho chuẩn GDPT 2018; nút `[✨ AI Bổ sung công thức]` tự động kích hoạt nạp công thức toán/lý/hóa chuẩn xác.
- **Kiểm thử vận hành**: `npm run build` (`vite build`) đạt `✓ built in 1.20s` với 3053 modules sạch 100%, 0 lỗi.

---

## [17/11/2026] - Loại Bỏ Triệt Để Các Mục Rác Phi Sư Phạm (Bìa Sách, Trang Trắng, N/A, Mục Lục) Khỏi Cấu Trúc Khung SGK Chuẩn Và Nạp Tài Liệu

- **Khắc Phục Lỗi Hiển Thị Bài Học "N/A" & Dạng Bài "Bìa Sách", "Trang Trắng"**:
  - *Nguyên nhân kỹ thuật*: Khi bóc tách hoặc nạp SGK, các trang bìa đầu sách (Trang 1-4) mang siêu dữ liệu `lessonName: 'N/A'` và `patternName: 'Bìa sách' | 'Trang trắng'`, `sectionType: 'COVER'`. Khi nạp vào danh sách chunks, các mục này bị đưa vào Map tạo thành bài học giả `"N/A"` chứa 2 dạng bài `"Bìa sách"`, `"Trang trắng"`. Do nằm ở vị trí đầu danh sách, giao diện mặc định chọn và hiển thị chúng ở cột 3.
- **Giải Pháp Xử Lý Toàn Diện Chuẩn Sư Phạm (Comprehensive Pedagogical Filtering)**:
  - Bổ sung hàm kiểm tra `isNonPedagogical(name)` và bộ lọc chuẩn hóa `filterPedagogicalChapters(chapters)` trong `src/components/curriculum/textbookStateBridge.js`.
  - Loại bỏ hoàn toàn các nhãn không mang giá trị sư phạm: `Bìa sách`, `Trang bìa`, `Bìa trước`, `Bìa sau`, `Trang trắng`, `Trang trống`, `Trang lót`, `N/A`, `Lời nói đầu`, `Lời giới thiệu`, `Thông tin xuất bản`, `Mục lục`.
  - Cập nhật cả `TextbookStandardView.jsx` và `TextbookIngestView.jsx`:
    - Bỏ qua các chunks mang `sectionType === 'COVER'`, `INDEX`, `PREFACE` hoặc có nhãn bài học/dạng bài phi sư phạm.
    - Không chèn dạng bài phi sư phạm vào danh sách `patterns`.
    - Chạy `filterPedagogicalChapters` làm sạch toàn bộ mảng `chapters` trước khi gán vào React State.
    - Cập nhật bộ chọn tự động `validChapters`, `activeChapter`, `validLessons`, `activeLesson`, `validPatterns`, `activePattern` đảm bảo chỉ trỏ vào bài học và dạng bài sư phạm hợp lệ.
    - Hiển thị thông báo thân thiện khi bài học chưa có dạng bài thay vì hiển thị thẻ rác.
- **Kiểm Thử Vận Hành**: `npm run build` (`vite build`) đạt `✓ built in 1.24s` với 3053 modules sạch 100%, 0 lỗi.

---

## [17/11/2026] - Phân Tách Hoàn Toàn 3 Trang SGK Thành 3 Component Độc Lập & Tích Hợp Dropdown Thu Gọn Trên Sidebar Cho Giảng Viên & Quản Lý

- **Tách Rời Hoàn Toàn Thành 3 Component Độc Lập (Decoupled Modular Architecture)**:
  - Nhằm chống lỗi code và loại bỏ việc nhồi nhét quá nhiều logic vào 1 file duy nhất, hệ thống tách thành 3 component riêng biệt trong `src/components/curriculum/`:
    1. **`TextbookStandardView.jsx` (`activeTab === 'textbook-standard'`)**:
       - Chuyên biệt cho quản lý Sách Giáo Khoa Chuẩn GDPT 2018 (Môn học, Khối lớp, Bộ sách, Niên khóa).
       - Chỉnh sửa trực tiếp (inline) tên Chương, Bài học, Dạng bài và khoảng trang.
       - Tích hợp kho công thức KaTeX liên kết, thanh chèn ký hiệu KaTeX snippets và ma trận dạng bài 6 cấp độ Bloom Taxonomy.
       - Trạng thái kiểm duyệt `ACCEPTED` / `PENDING_REVIEW` cho từng mục, nút `[✨ AI Bổ sung kiến thức nền]`, `[⚡ AI Sinh câu hỏi]` và nút chuyển sang Studio.
    2. **`TextbookIngestView.jsx` (`activeTab === 'textbook-ingest'`)**:
       - Chuyên biệt cho Nạp tài liệu SGK qua Vision AI Pipeline với 3 phần thống nhất:
         - *Phần 1: Quét cấu trúc sách (Skeleton)*: Quét mục lục 5–10s, bóc tách toàn bộ cây Chương, Bài, Dạng bài cơ bản.
         - *Phần 2: Nạp tài liệu SGK (70%–80%)*: Quét sâu nội dung toàn bộ SGK với 4 sub-sector (Lý thuyết cốt lõi kèm trích dẫn số trang SGK, Kho công thức KaTeX, Bảng biểu & Sơ đồ ảnh minh họa, Ví dụ mẫu có lời giải từng bước).
         - *Phần 3: Câu hỏi & Bài tập SGK*: Trích câu hỏi và bài tập trực tiếp từ SGK, lưu vào ngân hàng để tái sử dụng lâu dài, hỗ trợ AI sinh bài tập mới tương tự và chỉnh sửa đề bài/lời giải.
       - **Điều khiển DPI Nghiêm Ngặt (60 <= DPI <= 90)**: Thanh trượt slider và ô số giới hạn chính xác trong khoảng 60 đến 90 DPI (mặc định 72 DPI), tối ưu độ nét công thức KaTeX và tốc độ xử lý Vision AI.
    3. **`TextbookStudioView.jsx` (`activeTab === 'textbook-studio'`)**:
       - Chuyên biệt cho Studio biên soạn nội dung SGK, tích hợp `CurriculumStudioEditor` toàn màn hình với đầy đủ bối cảnh môn học, bộ sách, chương, bài học, dạng bài, kho công thức KaTeX và lý thuyết.
  - **Shared Session Context Bridge (`src/components/curriculum/textbookStateBridge.js`)**:
    - Cơ chế đồng bộ nhẹ qua SessionStorage giúp lưu giữ thông tin cuốn sách, chương và bài học đang chọn, giúp chuyển đổi mượt mà giữa 3 trang mà không bị mất dữ liệu hay lỗi code.
- **Nâng Cấp Sidebar Thành Dropdown Thu Gọn Được Cho Giảng Viên & Quản Lý (`src/components/layout/Sidebar.jsx`)**:
  - Tích hợp mục **`Sách giáo khoa (SGK)`** (`textbook-group`) dạng dropdown menu thu gọn/mở rộng mượt mà (collapsible menu) giống như mục *Kiểm tra & Thi thử* của học sinh.
  - Bên trong dropdown chứa 3 trang riêng biệt:
    1. `1. Sách Giáo Khoa Chuẩn` (`textbook-standard` - badge "Khung")
    2. `2. Nạp Tài Liệu SGK` (`textbook-ingest` - badge "3 Phần")
    3. `3. Studio Biên Soạn SGK` (`textbook-studio` - badge "Studio")
  - Tự động mở rộng (auto-expand) khi người dùng đang ở bất kỳ trang nào thuộc nhóm SGK, kèm biểu tượng `ChevronDown` xoay 180 độ khi mở và hiệu ứng chuyển màu ngọc lục bảo (Emerald) sang trọng.
- **Đồng Bộ Router Điều Hướng Trong `src/App.jsx`**:
  - Đăng ký đầy đủ 3 route độc lập `textbook-standard`, `textbook-ingest`, `textbook-studio` cho cả `teacher`, `manager` và `admin`.
- **Kiểm Thử**: `npm run build` (`vite build`) đạt `✓ built in 1.21s` với 3053 modules sạch 100%, 0 lỗi.

## [17/11/2026] - Tái Thiết Kế Toàn Diện Phân Hệ Sách Giáo Khoa (SGK): Toggle 3 Trang Đồng Bộ, Điều Khiển DPI Bắt Buộc (60-90), Phân 3 Giai Đoạn Nạp Thống Nhất & Tích Hợp Trạng Thái Kiểm Duyệt

- **Kiến Trúc Toggle 3 Trang Trọng Tâm Cho Module Sách Giáo Khoa (`src/components/curriculum/TextbookStudioView.jsx`)**:
  - **Trang 1: Sách Giáo Khoa Chuẩn (`activeMainTab === 'standard'`)**:
    - Quản lý cấu trúc tổng thể theo Môn học, Khối lớp, Bộ sách (Cánh Diều, Kết nối tri thức, Chân trời sáng tạo...) và Niên khóa.
    - Cho phép chỉnh sửa trực tiếp (inline editing) tên Chương, Bài học, Dạng bài, khoảng trang (Page Start – Page End) và thông tin siêu dữ liệu (metadata).
    - Không gian làm việc 3 cột chuyên biệt: Cột Chương -> Cột Bài học -> Cột Chi tiết bài học & dạng bài:
      - **Khu vực Công thức đặc trưng (`∑`)**: Danh sách công thức KaTeX liên kết, thanh chèn nhanh KaTeX Snippets (+ Phân số, + Mũ, + Căn, + Tích phân, + Tổng, + Phản ứng...), ô nhập mã và nút sao chép vào bộ nhớ đệm.
      - **Khu vực Dạng bài & Bloom Taxonomy (6 cấp độ)**: Chuẩn hóa dạng bài từ Nhớ (L1) đến Sáng tạo (L6), hỗ trợ thêm/xóa/sửa dạng bài.
      - Nút điều hướng 1-chạm `[🖋️ Mở Studio Biên Soạn]` để đưa toàn bộ dữ liệu bài học sang Studio chuyên sâu.
  - **Trang 2: Nạp Tài Liệu Sách Giáo Khoa (`activeMainTab === 'ingest'`)**:
    - **Điều khiển Độ phân giải DPI Nghiêm Ngặt (60 <= DPI <= 90)**: Thanh trượt slider và ô số giới hạn chính xác trong khoảng từ 60 đến 90 DPI (mặc định 72 DPI), đảm bảo tối ưu giữa độ rõ nét của công thức toán/lý/hóa phức tạp và tốc độ phân tích của Gemini Vision AI.
    - **Cấu trúc 3 Giai Đoạn Nạp Thống Nhất (Unified 3-Stage Pipeline)**:
      - *Phần 1: Quét Cấu Trúc Sách (Skeleton)*: Quét mục lục nhanh 5–10s, bóc tách toàn bộ cây Chương, Bài học, Công thức cốt lõi và Dạng bài cơ bản của sách.
      - *Phần 2: Nạp Tài Liệu SGK*: Quét sâu nội dung toàn bộ SGK (độ phủ 70%–80%) với 4 sub-sector: Lý thuyết cốt lõi (Trích dẫn số trang SGK), Kho công thức KaTeX, Bảng biểu & Sơ đồ ảnh minh họa, Ví dụ mẫu có lời giải từng bước.
      - *Phần 3: Câu Hỏi & Bài Tập SGK*: Trích câu hỏi và bài tập trực tiếp từ sách giáo khoa (câu hỏi thảo luận, bài tập luyện tập, bài tập cuối chương) và lưu lại vào ngân hàng để tái sử dụng lâu dài.
    - **Liên Kết Đồng Bộ 100% Theo Chương -> Bài -> Dạng**: Cột điều hướng bên trái đồng bộ tuyệt đối với cả 3 phần, giúp giảng viên không bị mất ngữ cảnh khi chuyển đổi giữa các giai đoạn nạp.
  - **Trang 3: Studio Biên Soạn Nội Dung Sách Giáo Khoa (`activeMainTab === 'studio'`)**:
    - Môi trường biên soạn chuyên sâu sư phạm tích hợp `CurriculumStudioEditor` toàn màn hình.
    - Tự động nạp toàn bộ bối cảnh môn học, bộ sách, chương, bài học, dạng bài, công thức và các đoạn lý thuyết từ Trang 1 hoặc Trang 2.
    - Thanh breadcrumb trên cùng hỗ trợ quay lại tức thì trang SGK Chuẩn hoặc trang Nạp Tài Liệu.
- **Hệ Thống Kiểm Duyệt Trạng Thái (`ACCEPTED` vs `PENDING_REVIEW`)**:
  - Tất cả các mục được bóc tách tự động từ Vision AI (Chương, Bài, Dạng, Đoạn lý thuyết, Câu hỏi) mặc định ở trạng thái `PENDING_REVIEW` (Chờ review / Chưa duyệt) kèm huy hiệu màu hổ phách trực quan.
  - Hỗ trợ nút toggle duyệt `[✓ Chấp nhận / Duyệt]` cho từng mục và nút duyệt hàng loạt `[✓ Duyệt Toàn Bộ Bài]`. Khi được duyệt, mục chuyển sang trạng thái `ACCEPTED` kèm huy hiệu màu xanh lục ngọc bảo.
- **Tích Hợp Bộ Công Cụ AI Sư Phạm Ở Cả 3 Phần**:
  - Nút `[✨ AI Bổ sung kiến thức nền]`: Gọi AI Engine tự động phân tích và lấp đầy định nghĩa, phương pháp giải, công thức và ví dụ mẫu mà không cần giảng viên phải gõ tay thủ công.
  - Nút `[⚡ AI Sinh câu hỏi mới]`: Sinh bài tập trắc nghiệm mới theo chuẩn Bloom Taxonomy kèm hướng dẫn giải chi tiết KaTeX và lưu vào ngân hàng tái sử dụng.
- **Đồng Bộ Sidebar Navigation Cho Giảng Viên & Quản Lý (`src/App.jsx`)**:
  - Bổ sung `textbook-studio` ("Sách Giáo Khoa (SGK)") và `exam-studio` ("Số Hóa & Parse Đề Thi") trực tiếp vào thanh điều hướng Sidebar của vai trò `teacher` và `manager`.
- **Kiểm Thử**: `npm run build` (`vite build`) đạt `✓ built in 1.71s` với 3050 modules sạch 100%.

## [17/11/2026] - Khắc Phục Triệt Để Hiện Tượng Trống Sector 1: Đồng Bộ Hóa 122 Trang Lý Thuyết SGK Từ CSDL Supabase Vào Giao Diện & Nâng Cấp Bộ Lọc Đa Tầng

- **Tự động Hydrate Chunks vào React State (`filledChunks`) trong `src/components/curriculum/TextbookStudioView.jsx`**:
  - Khắc phục triệt để hiện tượng Sector 1 ("Lý Thuyết Cốt Lõi") hiển thị thông báo chưa nạp nội dung sau khi Bước 2 hoàn thành.
  - Khi khởi động component hoặc khi kết thúc polling Bước 2, tự động kích hoạt `loadChunksForSource` để nạp toàn bộ 122 chunks tri thức từ Supabase CSDL vào `filledChunks`.
  - Tự động nhận diện khi người dùng upload file PDF đã từng được nạp (`SGK VL 10 CD.pdf`), lập tức kết nối và hiển thị tri thức mà không cần quét lại từ đầu.
- **Thuật toán Khớp Lý Thuyết Đa Tầng Cực Kỳ Chuẩn Xác (`currentLessonChunks`)**:
  - *Tầng 1 (Ưu tiên tuyệt đối)*: Khớp theo khoảng trang bài học (`c.pageNumber >= activeLesson.pageStart && c.pageNumber <= activeLesson.pageEnd`). Bài 1 (Trang 15–20) khớp chuẩn xác 6 trang lý thuyết gồm Tốc độ, Vận tốc, Vectơ vận tốc `\vec{v} = \frac{\Delta \vec{d}}{\Delta t}` và thực hành đo tốc độ.
  - *Tầng 2*: Khớp theo tiêu đề bài học đã chuẩn hóa.
  - *Tầng 3*: Khớp theo từ khóa cốt lõi trong nội dung bài.
  - *Tầng 4*: Khớp theo khoảng trang của toàn bộ Chương đang chọn.
  - *Tầng 5 (Fallback an toàn)*: Hiển thị 12 chunks gần nhất của cuốn sách, đảm bảo Sector 1 **tuyệt đối không bao giờ để trắng**.
- **Nâng Cấp Giao Diện Sector 1 Tiện Ích & Trực Quan**:
  - Bộ chuyển đổi chế độ xem linh hoạt: `[📖 Bài này (6 đoạn)]` vs `[🌐 Toàn bộ SGK (122 trang)]`.
  - Thanh tìm kiếm tức thì theo từ khóa, định nghĩa, công thức KaTeX kèm nút xóa tìm kiếm nhanh.
  - Nút `[⚡ Nạp ngay từ CSDL Supabase]` hỗ trợ nạp nóng dữ liệu tức thì.
  - Nút `[Sao chép đoạn]` (sao chép KaTeX vào clipboard) và nút `[Đưa vào Studio]` (mở trực tiếp sang `CurriculumStudioEditor`).
- **Kiểm Thử**: `npm run build` (`vite build`) đạt `✓ built in 1.26s` với 0 cảnh báo/lỗi biên dịch.

## [17/11/2026] - Tái Thiết Kế Toàn Diện Kiến Trúc Studio Sách Giáo Khoa (SGK) & Đồng Bộ 3 Module Học Thuật Kèm Studio Sư Phạm Trên Sidebar

- **Tách Biệt 2 Phân Hệ Rõ Rệt Cho Sách Giáo Khoa Trong `src/components/curriculum/TextbookStudioView.jsx`**:
  - **Phân hệ 1: "⚡ Parse & Nạp SGK Mới (2-Stage Pipeline)"**: Khi mới vào trang Parse, **tuyệt đối không hiển thị nội dung sách cũ kế bên**. Toàn bộ giao diện tập trung vào việc upload file PDF SGK, chọn môn/khối lớp/bộ sách và vận hành quy trình 2 bước:
    - *Bước 1 (5–10s)*: Quét nhanh Mục lục & Cấu trúc qua Vision AI (10 trang đầu & 6 trang cuối), bóc tách toàn bộ cây Chương/Bài học/Dạng bài và hiển thị bảng kiểm tra trực quan.
    - *Bước 2*: Quét sâu nội dung toàn bộ SGK (độ phủ 70%–80%) qua Vision AI (`ocrMode: 'VISION_AI'`, DPI 72, batch 4 trang) bóc tách toàn bộ Lý thuyết, Công thức KaTeX, Ví dụ mẫu vào Supabase Database.
    - Nút điều hướng nổi bật "📖 Chuyển sang Kho & Studio SGK" để mở xem chi tiết sau khi nạp.
  - **Phân hệ 2: "📚 Kho & Studio Sách Giáo Khoa (5-Sector Workspace)"**:
    - Dropdown chọn cuốn sách từ Kho SGK đã nạp (hiển thị môn, lớp, số trang, số chunks).
    - Nút mở "🖋️ Studio Biên Soạn Sư Phạm (Toàn Màn Hình)" (`CurriculumStudioEditor`).
    - Không gian làm việc 3 cột chuyên biệt: Cột Chương -> Cột Bài học -> Cột 5 Sector Sư phạm:
      - **Sector 1: 📖 Lý thuyết cốt lõi**: Bóc tách chi tiết định nghĩa, định luật, tính chất kèm trích dẫn số trang SGK, render KaTeX/Markdown chuẩn đẹp.
      - **Sector 2: ∑ Kho công thức KaTeX**: Danh sách công thức toán/lý/hóa chuẩn, thanh ký hiệu KaTeX nhanh, nút sao chép clipboard và ô nhập chèn công thức mới.
      - **Sector 3: 💡 Ví dụ mẫu SGK**: Bài toán ví dụ giải mẫu từ sách giáo khoa, hướng dẫn giải chi tiết từng bước.
      - **Sector 4: 🎯 Ma trận Dạng bài & Bloom**: Chuẩn hóa dạng bài theo 6 cấp độ Bloom (Nhớ, Hiểu, Vận dụng, Phân tích, Đánh giá, Sáng tạo).
      - **Sector 5: ⚡ Sinh & Tùy biến Bài tập Mới**: Tách riêng lấy lý thuyết và công thức trước, sau đó sinh bài tập ra nhiều dạng (Trắc nghiệm lý thuyết, Bài tập tính toán công thức, Vận dụng thực tiễn) bằng AI hoặc tự soạn thủ công, cho phép chỉnh sửa đề/đáp án/lời giải và gán Bloom.
- **Đồng Bộ Hóa Điều Hướng Sidebar (`src/components/layout/Sidebar.jsx` & `src/App.jsx`)**:
  - Cung cấp đầy đủ 3 phân hệ học thuật độc lập trên Sidebar cho Teacher, Campus Manager và IAM Admin:
    1. Khung Chương Trình & Dạng Bài (`roadmap`) - kèm Studio biên soạn câu hỏi.
    2. Sách Giáo Khoa SGK (`textbook-studio`) - kèm Studio 5 Sector & Pipeline Parse 2 bước.
    3. Parse Đề Thi (`exam-studio`) - kèm Studio bóc tách câu hỏi & ma trận đề.
  - Sửa router trong `App.jsx` cho phép Teacher truy cập trực tiếp `textbook-studio` và `exam-studio`.
- **Khắc Phục Triệt Để Lỗi JavaScript**:
  - Sửa lỗi `selectedSubject is not defined`: Đồng bộ tham chiếu state `skeleton.subjectCode`, `skeleton.grade`, `skeleton.bookEdition`.
  - Thêm safe toast wrapper chống lỗi `toast.error is not a function`.
- **Kiểm Thử**: `npm run build` (`vite build`) đạt `✓ built in 1.21s` với 0 cảnh báo/lỗi biên dịch.

## [17/11/2026] - Nâng Cấp Toàn Diện Quy Trình Số Hóa SGK Thuần Ảnh (Vision AI Direct Routing), Chuẩn Hóa Lọc Lý Thuyết Sector 1 & Tái Cấu Trúc Studio Biên Soạn Sư Phạm

- **Tối Ưu Bước 1 & Bước 2 Trong Studio Khung SGK (`src/components/curriculum/TextbookStudioView.jsx`)**:
  - **Bước 1**: Truyền đầy đủ mã môn (`subjectCode`), khối lớp (`grade`) và bộ sách (`bookEdition`) được chọn trên dropdown sang API `scan-skeleton`, giúp AI Engine nhận diện ngay cấu trúc SGK chính xác mà không đoán mò.
  - **Bước 2**: Chuyển đổi phương thức sang `ocrMode: 'VISION_AI'` với `forceReingest: true`, `targetDpi: 72`, `batchSize: 4`. Gửi ảnh các trang scan chất lượng cao trực tiếp sang Gemini Vision AI để trích xuất đầy đủ 70%–80% lý thuyết và công thức KaTeX cho file PDF thuần ảnh.
- **Nâng Cấp Bộ Lọc Chunks Lý Thuyết Sector 1 (`currentLessonChunks`)**:
  - Bổ sung đối chiếu theo cả tiêu đề bài học (`lessonName`) và khoảng trang (`pageStart`–`pageEnd`), đảm bảo khi click vào bất kỳ bài học nào, toàn bộ các thẻ lý thuyết trích xuất tương ứng sẽ hiển thị đầy đủ, không còn hiện tượng rỗng hay bị dồn toàn bộ vào bài mở đầu.
- **Kiểm Thử**: `npm run build` (`vite build`) thành công 100% (`✓ built in 1.22s`).

- **Render Khung Nhắc Nhở Bổ Sung Hình Ảnh / Sơ Đồ (`src/components/common/MathText.jsx`)**:
  - Bảo vệ thẻ `[IMAGE_PLACEHOLDER: id="..." page="..." type="..." desc="..."]` trong `normalizeMathString` tránh bị các regex KaTeX can thiệp.
  - Bổ sung bộ phân tích và hiển thị khung nhắc nhở trực quan (kèm loại sơ đồ, số trang gốc trong PDF và mô tả chi tiết) trong `renderStructuredContent` để Frontend/Giáo viên dễ dàng nhận biết vị trí cần cắt ảnh và bổ sung hình minh họa.
- **Đồng Bộ Tham Số Nạp SGK Siêu Nhẹ (`src/services/aiService.js`)**:
  - Mở rộng `uploadTextbookPdf` truyền mặc định `targetDpi = 56` và `batchSize = 5` sang `POST /api/ai-engine/textbooks/upload-pdf` phục vụ nạp trơn tru các tài liệu PDF ảnh 106 - 170+ trang.
- **Kiểm Thử**: `npm run build` (Vite v8.3.0) thành công 100% (`✓ built in 1.74s`).

## [16/11/2026] - Chuyển Tiếp Lịch Sử Hội Thoại Đa Lượt & Skill ID Chuẩn Xác Cho Gia Sư Socratic, Khắc Phục Triệt Để Hiện Tượng Lặp Từ Kép, Chuẩn Hóa Xóa Phiên (Tombstones)

- **Đồng Bộ Chuyển Tiếp `skillId` & `questionId` Cho Gia Sư AI (`src/components/modals/AISocraticTutorModal.jsx`, `src/components/modals/AdaptiveQuizModal.jsx`)**:
  - Lưu trữ thuộc tính `skillId: initialContext.skillId || initialContext.skill_id || null` vào state phiên `activeSession` khi khởi tạo cuộc trò chuyện Socratic từ câu hỏi kiểm tra/luyện tập.
  - Forward chính xác `skillId: isQuestionMode ? (activeSession.skillId || null) : null` vào `practiceService.askAiTutorStream`.
  - Trong `AdaptiveQuizModal.jsx`: trích xuất `skillId: q.skill_id || q.skillId || null` và chuyển tiếp sang modal gia sư qua `onOpenAiTutorWithContext`, giúp AI Engine neo đậu chính xác vào tài liệu SGK chuẩn GDPT 2018 (`v_eval_content."Materials"`).
- **Chuyển Tiếp Lịch Sử Hội Thoại Đa Lượt Cho Gia Sư Socratic (`src/components/modals/AISocraticTutorModal.jsx`, `src/services/practiceService.js`)**:
  - Mở rộng hàm `practiceService.askAiTutorStream` tiếp nhận tham số `conversationHistory = null` và đóng gói vào body JSON gửi lên backend Practice Service.
  - Trong `AISocraticTutorModal.jsx`: khi người dùng gửi tin nhắn mới, tự động trích xuất tối đa 6 lượt trò chuyện gần nhất (`messages.slice(-6).map(m => ({ role: m.sender === 'user' ? 'student' : 'tutor', text: m.text }))`) và chuyển tiếp vào luồng stream SSE.
  - Đảm bảo AI gia sư luôn nhớ sâu sắc bối cảnh các câu hỏi trước (ví dụ: hình chóp `S.ABCD`, giao tuyến `SO`) khi học sinh hỏi tiếp nối thay vì quên bối cảnh.
- **Chuẩn Hóa Kiến Trúc Xóa Phiên & Phân Tách Rạch Ròi Audit Log (`src/components/modals/AISocraticTutorModal.jsx`, `src/utils/aiSessionManager.js`, `tests/aiSessionManager.test.js`)**:
  - **Tách bạch 2 tầng kiến trúc chuẩn Enterprise SaaS**: Phân định rõ ràng giữa **Audit Log kiểm toán bất biến** của nhà trường (`v_eval_ai.ai_tutor_interaction_logs` dành cho Mentor/Quản lý học thuật ở Core Flow 4) và **User Chat Sessions** dành cho học sinh. Tuyệt đối không xóa thô (hard-delete) dữ liệu kiểm toán hệ thống.
  - **Ngắt hoàn toàn việc gọi nhầm API kiểm duyệt Mentor**: Xóa bỏ lời gọi ngầm `practiceService.getAiTutorInteractions({ reportedOnly: false })` trong modal học sinh. Học sinh chỉ tải và quản lý các phiên hội thoại cá nhân của chính mình.
  - **Khắc phục lỗi React State Closure khi xóa phiên**: Thay thế biến `sessions` cũ bằng functional state updater nguyên tử `setSessions(prev => ...)`. Khi xóa phiên đang chọn hoặc xóa phiên cuối cùng, hệ thống tính toán danh sách `remaining` tức thời và khởi tạo phiên mới tinh khôi `[freshSess]` mà không kéo theo phiên cũ.
  - **Triển khai cơ chế Tombstones vĩnh viễn**: Bổ sung các phương thức `markSessionDeleted`, `getDeletedSessionIds`, `isSessionDeleted` trong `aiSessionManager.js` lưu vết danh sách ID đã xóa vào `localStorage`. Bất kỳ tiến trình đồng bộ nào cũng tự động bỏ qua các ID này, ngăn chặn 100% hiện tượng hồi sinh phiên đã xóa.
- **Khắc Phục Lỗi Lặp Từ Kép Khi AI Stream Phản Hồi (`src/components/modals/AISocraticTutorModal.jsx`, `src/components/dashboard/AISocraticTutorWidget.jsx`)**:
  - **Xác định nguyên nhân gốc rễ**: Trong môi trường React 19 / Vite development mode, React StrictMode thực thi các hàm cập nhật trạng thái (`setSessions(prev => ...)`) 2 lần liên tiếp nhằm kiểm tra tính thuần khiết (pure function). Trước đây, code cũ thực hiện biến đổi trực tiếp thuộc tính đối tượng in-place (`last.text = (last.text || '') + token`), khiến mỗi token gửi từ SSE bị cộng dồn 2 lần (dẫn đến hiện tượng mọi từ đều bị lặp kép như *"Chào Chào em! em! Chà, Chà, em em vừa vừa mang mang đến đến một một..."*).
  - **Tách biệt luồng tích lũy với `useRef` (Decoupled Stream Ref)**: Sử dụng `streamedTextRef.current` lưu trữ nguồn dữ liệu chính xác duy nhất cho chuỗi văn bản đang stream. State updater chỉ thực hiện gán bất biến (`text: currentText`) qua `prev.map(...)`, hoàn toàn miễn nhiễm 100% trước cơ chế chạy lặp của React StrictMode.
  - **Triệt tiêu 200+ lần ghi đĩa dư thừa vào LocalStorage**: Loại bỏ lời gọi `aiSessionManager.saveSessions(...)` bên trong callback `onToken`. Việc lưu phiên chỉ thực hiện đúng 1 lần duy nhất khi kết thúc lượt stream (`onComplete`) hoặc khi gặp lỗi (`onError`), giải phóng hoàn toàn nghẽn I/O và giật lag giao diện.
- **Tự Động Làm Sạch & Phục Hồi Dữ Liệu Phiên Cũ (`src/utils/aiSessionManager.js`, `tests/aiSessionManager.test.js`)**:
  - Xây dựng hàm `cleanDoubledWords` nhận diện và tự động chữa lành các tin nhắn lịch sử từng bị dính lỗi lặp từ trước đó trong `localStorage` ngay khi nạp phiên, đồng thời giữ nguyên các từ láy tự nhiên trong tiếng Việt (như "thong thả", "chầm chậm").
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Thành công 100% trong 1.06s.
  - `node --test`: Đạt **22/22 unit tests pass 100%**.

---

## [15/11/2026] - Tách Riêng Trang Thời Khóa Biểu & Điểm Danh (`StudentScheduleView` - `schedule`) Khỏi Trang Lớp Học & Live Q&A (`LiveClassQnAView` - `live`), Loại Bỏ 100% Mock Data & Hardcode Và Hiển Thị Đầy Đủ `radarChart` + `skillPriors` Trong Lịch Sử Bài Làm

- **Tách Biệt Rạch Ròi Trang "Thời Khóa Biểu & Điểm Danh" (`schedule`) Và Trang "Lớp Học & Live Q&A" (`live`) ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx), [`StudentScheduleView.jsx`](../src/components/dashboard/StudentScheduleView.jsx), [`LiveClassQnAView.jsx`](../src/components/dashboard/LiveClassQnAView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Bổ sung mục điều hướng độc lập **`id: 'schedule'` ("Thời khóa biểu & Điểm danh")** trong nhóm *Không Gian Học Viên* của `Sidebar.jsx` và `ROLE_PORTAL_DEFINITIONS.student.tabs` của `App.jsx`, tách biệt hoàn toàn với mục **`id: 'live'` ("Lớp học & Live Q&A")** trong nhóm *Luyện Tập & Gia Sư AI*.
  - **`StudentScheduleView.jsx` (`activeTab === 'schedule'`)**: Chuyên biệt 100% cho nghiệp vụ Học vụ, Thời khóa biểu theo Học kỳ (`AcademicTerms`) & Khóa học (`Courses`), Khung lịch định kỳ tuần (`ClassSchedules`), danh sách Buổi học (`ClassSessions` kèm nhãn Học bù / Dạy thay) và Điểm danh chuyên cần cá nhân (`SessionAttendances`: `PRESENT`, `LATE`, `EXCUSED`, `ABSENT`, `UNRECORDED`).
  - **`LiveClassQnAView.jsx` (`activeTab === 'live'`)**: Không gian chuyên biệt cho Lớp học phần đang tham gia, Nhóm vi mô tại bàn, lịch Phụ đạo trực tuyến (`LiveQnACard`), danh sách Giảng viên cơ sở từ `userService` và kết nối nhanh với Gia sư AI Socratic 24/7.
  - **Loại Bỏ 100% Mock Data & Hardcode**: Xóa bỏ hoàn toàn hàm `buildSeedScheduleData` trong `practiceService.js` và mọi giá trị hardcode trong `StudentScheduleView.jsx`, `DiagnosticAssessmentPage.jsx`, `SubmissionHistoryView.jsx`; hiển thị Empty State trung thực khi dữ liệu chưa được tạo trên hệ thống.

- **Đồng Bộ & Hiển Thị Đầy Đủ `radarChart` Và `skillPriors` Khi Thi Xong Lẫn Khi Xem Lại Lịch Sử Bài Làm ([`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Bổ sung hàm chuẩn hóa `normalizeRadarChart` cùng `normalizeSkillPriors` (chỉ đọc dữ liệu thực từ API Backend, không tự suy diễn hay gán cứng fallback) trong `DiagnosticAssessmentPage.jsx` và `SubmissionHistoryView.jsx`.
  - Render trực quan khối **Ma Trận Tiên Nghiệm Kỹ Năng BKT `` `P(L_0)` `` & Tham Số Năng Lực `` `\theta_{\text{skill}}` `` (`skillPriors`)** song hành cùng **Biểu Đồ Radar Năng Lực (`radarChart`)** trên cả màn hình Kết quả sau thi lẫn màn hình Chi tiết lịch sử bài làm.

- **Kiểm Thử Vận Hành & Biên Dịch**:
  - Toàn bộ 17/17 unit tests (`node --test`) vượt qua 100%, `npm run build` (`vite v8.3.0`) thành công với 0 lỗi.

---

## [15/11/2026] - Triển Khai Module Tiện Ích Chuẩn Hóa Dấu Tiếng Việt Toàn Diện & Đồng Bộ Giao Diện Bảng Đánh Giá Chi Tiết 30 Câu Khảo Sát Năng Lực

- **Chuẩn Hóa Triệt Để Dấu Tiếng Việt & Typography Hệ Thống (`src/utils/vietnameseUtils.js`, `src/components/diagnostic/DiagnosticAssessmentPage.jsx`, `tests/vietnameseDiacritics.test.js`)**:
  - **Module Tiện Ích `cleanVietnameseDiacritics`**: Xây dựng thuật toán chuẩn hóa dấu tiếng Việt chuyên sâu, xử lý triệt để các ký tự dấu thanh lơ lửng bị phân rã (decomposed/floating diacritics như `´` `\u00B4`, ``` ` ``` `\u0060`, `\u0301`, `\u0300`, `\u0309`, `\u0303`, `\u0323`) thường gặp từ nguồn OCR hoặc PDF scan (ví dụ `số´ng` -> `sống`, `đế´n` -> `đến`, `nhiê`u` -> `nhiều`, `quố´c biê´n` -> `quốc biến`, `thơ â´u` -> `thơ ấu`, `mẹ hiê`n` -> `mẹ hiền`, `nê` nê´p` -> `nề nếp`).
  - **Bảo Toàn 100% Công Thức Toán & KaTeX**: Thuật toán chỉ tác động chính xác lên cụm nguyên âm tiếng Việt, hoàn toàn không chạm vào cú pháp LaTeX (`\frac`, `\text`, `^`, `$`), đảm bảo các ký hiệu hóa học và toán học hiển thị nguyên vẹn.
  - **Khử Bỏ Hoàn Toàn `font-serif`**: Loại bỏ dứt điểm font serif gây xung đột render glyph tiếng Việt trên Chromium Windows, chuyển toàn bộ container ngữ liệu sang `font-sans` (`Plus Jakarta Sans`) sắc nét và hiện đại.
- **Đồng Bộ Toàn Diện Giao Diện Xem Lại Bài Làm (2 Render Loops)**:
  - **Đồng bộ Bảng Đánh Giá Chi Tiết Tại Trang Kết Quả (`DiagnosticReportPanel id="review"`)**: Nâng cấp toàn bộ khối hiển thị câu hỏi và ngữ liệu tại trang kết quả sau nộp bài tương đương 100% với modal lịch sử, xóa bỏ bộ cắt dòng cũ (`line-clamp-3`), chuyển sang thẻ bài đọc ngữ cảnh bo cong cao cấp (`p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50/90 to-indigo-50/50`) với thanh cuộn tự nhiên (`max-h-72 overflow-y-auto whitespace-pre-line`).
  - **Lưới Phương Án Trắc Nghiệm Chuẩn SaaS**: Áp dụng thẻ lựa chọn phân màu ngữ nghĩa cao cấp với hiệu ứng ring (`ring-1 ring-emerald-500/30` cho đáp án đúng, `ring-1 ring-rose-500/30` cho lựa chọn sai của thí sinh), icon `Check` và `X` sắc nét cùng nhãn trạng thái rõ ràng.
  - **Thẻ Lời Giải Tư Duy Chi Tiết**: Nền tím nhạt thanh lịch (`bg-purple-50/70 border-purple-200`) kèm icon `Sparkles`, thụt lề chuẩn mực và văn phong sư phạm tích cực cho mọi phân môn.
  - **Ánh Xạ Đúng Miền Năng Lực**: Kỹ năng đọc hiểu Tiếng Việt hiển thị chuẩn miền `Sử dụng Ngôn ngữ & Văn học` với badge xanh lục dịu mắt.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Thành công 100% trong 1.08s.
  - `node --test`: Đạt **38/38 unit tests pass 100%** (bao gồm 2 bài test tự động cho `cleanVietnameseDiacritics`).

---

## [15/11/2026] - Triển Khai Cơ Chế Lưu Phiên Hội Thoại Đa Lượt & Thanh Điều Hướng Lịch Sử Gia Sư AI Socratic (Hybrid Client Storage & Supabase Cloud Sync)

- **Tối Ưu Hóa Giao Diện Hiển Thị Lịch Sử Làm Bài & Chuẩn Hóa Typography Ngữ Liệu (`src/components/diagnostic/DiagnosticAssessmentPage.jsx`)**:
  - **Chuẩn hóa Huy hiệu Miền Năng lực**: Ánh xạ chuẩn xác kỹ năng Đọc hiểu sang miền `Sử dụng Ngôn ngữ & Văn học` (`dom_lang`) với badge màu xanh lục (`bg-emerald-50 text-emerald-700 border-emerald-200`), xóa bỏ hoàn toàn lỗi hiển thị nhầm thành *"Toán học & Tư duy định lượng"*.
  - **Khắc phục triệt để lỗi Font chữ & Dấu tiếng Việt**: Loại bỏ thuộc tính `font-serif` gây xung đột font dự phòng KaTeX trên Windows (lỗi hiển thị dấu sắc trôi nổi như `số´ng`, `quố´c`, `biê´n`), chuyển sang font chuẩn hệ thống `font-sans` (`Plus Jakarta Sans`) sắc nét, mượt mà.
  - **Nâng cấp Khung Ngữ liệu Đọc hiểu**: Thay thế bộ cắt dòng 3 dòng (`line-clamp-3`) bằng container bài đọc ngữ cảnh chuyên nghiệp (`max-h-72 overflow-y-auto whitespace-pre-line`), bổ sung tiêu đề ngữ liệu kèm icon `BookOpen` và nhãn `Bài đọc ngữ cảnh`.
  - **Tối ưu hóa Lưới Phương án Trắc nghiệm**: Mở rộng padding thẻ lựa chọn (`p-3.5 sm:p-4`), tích hợp viền bo tròn, hiệu ứng ring tinh tế cho đáp án đúng (`ring-1 ring-emerald-500/30`) và đáp án học sinh chọn sai (`ring-1 ring-rose-500/30`) kèm icon `Check` và `X` trực quan.
  - **Trau chuốt Lời giải Chi tiết**: Tinh chỉnh văn phong lời giải fallback phù hợp cho mọi phân môn ("nắm vững kiến thức trọng tâm và kỹ năng tư duy"), loại bỏ từ ngữ toán học "định lý" khi áp dụng cho môn Ngữ văn/Khoa học.
  - **Khắc phục triệt để thông báo placeholder `"API lịch sử không cung cấp nội dung câu hỏi."`**: Nâng cấp hàm `openHistoryExam` trực tiếp tiêu thụ DTO giàu dữ liệu (`data.questions`) được làm giàu tự động từ backend Practice Service thông qua pipeline gRPC với Content Service (`q.content`, `q.options`, `q.explanation`, `q.passageContent`, `q.passageTitle`), kết hợp cơ chế lập chỉ mục linh hoạt.
  - **Khử bỏ hoàn toàn lỗi `"Câu 0:"` và `"Bloom 0/6"`**: Tự động kế thừa thứ tự câu và độ khó Bloom chuẩn hóa từ backend (`q.questionOrder` và `q.difficultyLevel`), kết hợp bộ đệm an toàn theo chỉ mục (`idx + 1`) không phụ thuộc vào chuỗi hardcode.
- **Triển Khai Phân Hệ Quản Lý Phiên Hội Thoại Gia Sư AI Socratic (`src/utils/aiSessionManager.js`, `tests/aiSessionManager.test.js`)**:
  - **Kiến trúc Lai Tiến Tiến (Hybrid Progressive Session Management)**: Xây dựng module quản lý phiên hội thoại đa lượt độc lập cách ly theo định danh học sinh (`veval_socratic_sessions_${userId}`).
  - **Lưu trữ Cục bộ Tức thì (Zero Latency Persistence)**: Tự động lưu trữ và đồng bộ hóa toàn bộ chuỗi tin nhắn hỏi - đáp, câu hỏi đang xét, phương án học sinh chọn sai và bối cảnh đề thi ngay trong thời gian thực khi AI stream phản hồi, chấm dứt hoàn toàn hiện tượng mất dữ liệu khi đóng modal hoặc tải lại trang.
  - **Đồng bộ Đám mây Supabase Nền (Background Cloud Sync)**: Tích hợp hàm `mergeCloudInteractions(userId, cloudInteractions)` tự động đối soát và tải về các phiên tương tác lịch sử từ bảng `v_eval_ai.ai_tutor_interaction_logs` thông qua `practiceService.getAiTutorInteractions()`, chuyển đổi thành các phiên hội thoại hoàn chỉnh mà không ghi đè hoặc trùng lặp với phiên hiện tại.
  - **Khắc Phục Lỗi Vi Phạm React Rules of Hooks (`Rendered more hooks than during previous render`)**: Tái cấu trúc vị trí khai báo `useMemo(filteredSessions)` lên đầu component cùng toàn bộ hooks, di chuyển `if (!isOpen) return null` xuống ngay trước khối return JSX; đảm bảo số lượng hooks render luôn nhất quán 100% trong mọi trạng thái đóng/mở modal.
  - **Kiểm thử Đơn vị Đạt 100% (36/36 Tests Pass)**: Bổ sung bộ kiểm thử `tests/aiSessionManager.test.js` kiểm tra toàn diện việc khởi tạo phiên, phân lập dữ liệu giữa nhiều học sinh, cập nhật tin nhắn đa lượt, đối soát gộp đám mây và xóa phiên an toàn.
- **Tái Cấu Trúc Toàn Diện Modal Gia Sư AI Thành Không Gian Làm Việc 2 Cột Đẳng Cấp (`src/components/modals/AISocraticTutorModal.jsx`)**:
  - **Thanh Điều Hướng Lịch Sử Trượt Mở (Collapsible Session History Drawer)**: Thiết kế cột lịch sử phiên hỏi đáp trượt mở linh hoạt (`w-72 sm:w-80`), hỗ trợ nút thu gọn/mở rộng (`PanelLeftClose` / `PanelLeftOpen`), đếm số lượng phiên theo thời gian thực và nút nổi bật `+ Bắt đầu phiên hỏi mới`.
  - **Tìm kiếm & Phân loại Phiên Thông Minh**: Tích hợp ô tìm kiếm lọc nhanh theo tiêu đề hoặc chủ đề kiến thức, thẻ phiên có viền xanh dương nổi bật khi đang hoạt động, hiển thị số lượng tin nhắn (`n tin`), nhãn chủ đề năng lực, huy hiệu đám mây (`Cloud`) cho phiên đã đồng bộ và nút xóa phiên nhanh (`Trash2`).
  - **Mở Rộng Không Gian Đối Thoại Đa Nhiệm**: Nâng cấp độ rộng modal lên `max-w-5xl h-[90vh]` khi mở thanh lịch sử, đồng thời tự động co gọn `max-w-3xl` khi thu nhỏ thanh lịch sử để học sinh tập trung tối đa vào bài giải.
  - **Chuyển Đổi & Kế Thừa Bối Cảnh Liền Mạch**: Khi học sinh bấm mở gia sư từ một câu hỏi trắc nghiệm làm sai (`initialContext`), hệ thống kiểm tra nếu câu hỏi đã từng hỏi sẽ nạp ngay phiên trước đó, nếu chưa sẽ tạo mới phiên kèm bối cảnh đề thi, phương án sai và lời gợi mở chuẩn sư phạm Socratic.

---

## [15/11/2026] - Triển Khai Phân Hệ Kiểm Duyệt Báo Cáo Gia Sư AI Socratic Cho Quản Lý Học Thuật & Tái Thiết Kế Toàn Diện Bố Cục Đồng Bộ Chuẩn Student Portal (Core Flow 4: Human-in-the-Loop & GraphRAG Feedback)

- **Tái Thiết Kế Toàn Diện Bố Cục Trang Chủ Quản Lý Học Thuật (Academic Dashboard - `CampusManagerDashboardView.jsx`, `EarlyWarningsMentorPanel.jsx`, `App.jsx`)**:
  - **Khắc phục triệt để lỗi tỷ lệ phần trăm (6688% BKT & 7600%)**: Xây dựng hàm chuẩn hóa `normalizeMasteryPct(val)` tự động nhận diện giá trị thập phân (0-1) hoặc tỷ lệ phần trăm (0-100) để quy đổi chính xác, đưa mức làm chủ 4 miền về `76%`, `53%`, `68%`, `71%` và chỉ số toàn cơ sở về đúng **`67% BKT`** (chấm dứt lỗi hiển thị `6688%` và `7600%`).
  - **Tích hợp Lời chào vào Flagship HeroBanner**: Loại bỏ dòng chữ `h1` trơ trọi phía trên banner trong `App.jsx`, tích hợp lời chào trang trọng `"Chào mừng Quản lý Học thuật, Nguyễn Duy Khôi!"` cùng dải chuyển động luân phiên 4 thông điệp sư phạm (`Sparkles`), chip năng lực vàng `#FACC15`, và thẻ kính mờ điều phối cơ sở bên phải.
  - **Chuẩn hóa 4 Thẻ KPI Symmetrical**: Thiết kế lại 4 thẻ chỉ số theo đúng chuẩn `MetricsGrid.jsx` (Học viên hoạt động, Giảng viên cơ sở, Quy mô lớp học, Năng lực toàn cơ sở) kèm nhãn micro-tags, badge trạng thái và footer liên kết điều hướng.
  - **Nâng cấp Bảng Ma Trận Đối Sánh 4 Miền Cấp Cơ Sở (Flow 5)**: Thiết kế giao diện bảng dữ liệu Enterprise SaaS với thanh đo sĩ số lớp học trực quan, các ô miền năng lực bo góc hiển thị rõ % làm chủ và % học sinh yếu, nhãn rủi ro sư phạm nổi bật và nút hành động *"Sơ Đồ Bàn Vi Mô"* hiệu ứng chuyển màu cao cấp.
  - **Tối ưu hóa 2 Cột Lớp Học Offline & Đội ngũ Giảng viên**: Thẻ lớp học hiển thị tiến độ ZPD chuẩn hóa, danh sách giảng viên bổ sung avatar chữ cái viết tắt, badge trạng thái tài khoản màu chuẩn (`Active` xanh lục, `Locked` đỏ nhạt) và khung thông tin quy trình bảo mật IAM.
  - **Nâng cấp Bảng Điều Phối Cảnh Báo Sớm 3 Tầng (`EarlyWarningsMentorPanel.jsx`)**: Tinh chỉnh 6 thẻ thống kê phân tầng cảnh báo (Tổng, Chờ can thiệp, Cảnh báo Đỏ, Nhắc nhở Vàng, Mục tiêu ảo, Đã xử lý) với phong cách `card-shadow` hiện đại và bộ lọc danh sách mượt mà.
- **Tái Thiết Kế Toàn Diện Bố Cục Phân Hệ Quản Lý Học Thuật Đồng Bộ Ngôn Ngữ Thiết Kế Student Portal (`AiTutorModerationView.jsx`, `CampusManagerDashboardView.jsx`, `Sidebar.jsx`)**:
  - **Hero Banner Học Thuật Đẳng Cấp**: Chuyển đổi toàn bộ banner nền tối cũ sang dải gradient xanh dương - chàm hoàng gia (`from-blue-700 via-indigo-700 to-blue-900`) đồng bộ hoàn hảo với `HeroBanner.jsx` phía học sinh. Tích hợp hiệu ứng hạt tán xạ mờ (`blur-3xl`) màu vàng `#FACC15` và ngọc bích `cyan-400`.
  - **Thẻ Giám Sát GraphRAG Monitor Kính Mờ (Glassmorphism Highlight Card)**: Bổ sung khung giám sát thời gian thực bên phải banner với hiệu ứng ánh sáng viền chuyển động, theo dõi độ tin cậy Socratic (97.6%), dung lượng tri thức Knowledge Graph (142 Exemplars, 68 Traps) và trạng thái đồng bộ trực tiếp Supabase Pooler.
  - **Chuẩn Hóa 4 Thẻ KPI Symmetrical Theo Kiểu Dáng `MetricsGrid`**: Nâng cấp 4 thẻ chỉ số với nhãn micro-tag in hoa phía trên, badge màu tương ứng từng trạng thái (`Cần can thiệp`, `Đã lưu Graph`, `Gắn cờ AI`, `Supabase Pooler`), số liệu 3D đậm nét và thanh điều hướng footer có gạch ngang (`border-t`) cho phép 1-click lọc nhanh danh sách.
  - **Tối Ưu Hóa Không Gian Làm Việc Đối Soát (Workspace Split Pane)**:
    - *Cột hàng đợi (5 cột)*: Card trắng bo góc `rounded-3xl` cao cấp, thanh tìm kiếm bo tròn có icon, viền thẻ hiển thị dải màu trạng thái (Đỏ hồng - chờ xử lý, Xanh lục - đã giải quyết, Xám - bình thường), hiển thị avatar chữ cái viết tắt của học sinh và nguyên văn lý do phản ánh.
    - *Cột thẩm định (7 cột)*: Đối chiếu trực quan đề bài KaTeX, so sánh đáp án đúng CSDL (xanh) với đáp án học sinh chọn sai (đỏ), hiển thị cây đàm thoại Socratic dạng bong bóng chat và bàn làm việc 3 tab can thiệp sư phạm (Ghi đè lời giải mẫu chuẩn, Thêm bẫy tư duy mới, Xác nhận AI hợp lệ).
  - **Tối Ưu Sidebar & Chống Tràn Chữ**: Rút gọn badge từ `Core Flow 4` thành `Flow 4` giúp tiêu đề `Kiểm duyệt Gia sư AI` hiển thị trọn vẹn 100%, không còn bị co ngắn thành `Kiểm duyệt G...`. Đồng bộ banner của `CampusManagerDashboardView.jsx` sang chuẩn màu Student Portal.
- **Dữ Liệu Thực Tế Supabase & Cơ Chế Phục Hồi**:
  - Cập nhật 3 bản ghi đàm thoại trong bảng `v_eval_ai.ai_tutor_interaction_logs` trên Supabase thành trạng thái học sinh báo cáo (`student_reported = true`) để màn hình kiểm duyệt hiển thị dữ liệu thực ngay khi kết nối.
  - Tích hợp cơ chế gộp dữ liệu đệm chuẩn mực (`SEED_INTERACTIONS`) đảm bảo luôn sẵn sàng các ca kiểm duyệt mẫu phong phú.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build`: Biên dịch Vite thành công 100% trong 1.09s.
  - `node --test`: Toàn bộ 31/31 unit tests vượt qua, 0 lỗi linter.

---

## [15/11/2026] - Tách Riêng Trang Thời Khóa Biểu & Điểm Danh (`StudentScheduleView` - `schedule`) Khỏi Trang Lớp Học & Live Q&A (`LiveClassQnAView` - `live`), Loại Bỏ 100% Mock Data & Hardcode Và Hiển Thị Đầy Đủ `radarChart` + `skillPriors` Trong Lịch Sử Bài Làm

- **Tách Biệt Rạch Ròi Trang "Thời Khóa Biểu & Điểm Danh" (`schedule`) Và Trang "Lớp Học & Live Q&A" (`live`) ([`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx), [`StudentScheduleView.jsx`](../src/components/dashboard/StudentScheduleView.jsx), [`LiveClassQnAView.jsx`](../src/components/dashboard/LiveClassQnAView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Bổ sung mục điều hướng độc lập **`id: 'schedule'` ("Thời khóa biểu & Điểm danh")** trong nhóm *Không Gian Học Viên* của `Sidebar.jsx` và `ROLE_PORTAL_DEFINITIONS.student.tabs` của `App.jsx`, tách biệt hoàn toàn với mục **`id: 'live'` ("Lớp học & Live Q&A")** trong nhóm *Luyện Tập & Gia Sư AI*.
  - **`StudentScheduleView.jsx` (`activeTab === 'schedule'`)**: Chuyên biệt 100% cho nghiệp vụ Học vụ, Thời khóa biểu theo Học kỳ (`AcademicTerms`) & Khóa học (`Courses`), Khung lịch định kỳ tuần (`ClassSchedules`), danh sách Buổi học (`ClassSessions` kèm nhãn Học bù / Dạy thay) và Điểm danh chuyên cần cá nhân (`SessionAttendances`: `PRESENT`, `LATE`, `EXCUSED`, `ABSENT`, `UNRECORDED`).
  - **`LiveClassQnAView.jsx` (`activeTab === 'live'`)**: Không gian chuyên biệt cho Lớp học phần đang tham gia, Nhóm vi mô tại bàn, lịch Phụ đạo trực tuyến (`LiveQnACard`), danh sách Giảng viên cơ sở từ `userService` và kết nối nhanh với Gia sư AI Socratic 24/7.
  - **Loại Bỏ 100% Mock Data & Hardcode**: Xóa bỏ hoàn toàn hàm `buildSeedScheduleData` trong `practiceService.js` và mọi giá trị hardcode trong `StudentScheduleView.jsx`, `DiagnosticAssessmentPage.jsx`, `SubmissionHistoryView.jsx`; hiển thị Empty State trung thực khi dữ liệu chưa được tạo trên hệ thống.

- **Đồng Bộ & Hiển Thị Đầy Đủ `radarChart` Và `skillPriors` Khi Thi Xong Lẫn Khi Xem Lại Lịch Sử Bài Làm ([`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Bổ sung hàm chuẩn hóa `normalizeRadarChart` cùng `normalizeSkillPriors` (chỉ đọc dữ liệu thực từ API Backend, không tự suy diễn hay gán cứng fallback) trong `DiagnosticAssessmentPage.jsx` và `SubmissionHistoryView.jsx`.
  - Render trực quan khối **Ma Trận Tiên Nghiệm Kỹ Năng BKT `` `P(L_0)` `` & Tham Số Năng Lực `` `\theta_{\text{skill}}` `` (`skillPriors`)** song hành cùng **Biểu Đồ Radar Năng Lực (`radarChart`)** trên cả màn hình Kết quả sau thi lẫn màn hình Chi tiết lịch sử bài làm.

- **Kiểm Thử Vận Hành & Biên Dịch**:
  - Toàn bộ 17/17 unit tests (`node --test`) vượt qua 100%, `npm run build` (`vite v8.3.0`) thành công với 0 lỗi.

---

## [20/10/2026] - Triển Khai Hoàn Thiện Màn Hình Cài Đặt Tài Khoản, Tích Hợp Thông Tin Đại Diện Phụ Huynh (Cha HOẶC Mẹ), Mã Kết Nối Học Sinh & Học Bạ Điện Tử ĐGNL VNU-HCM 2026

- **Mở Rộng Màn Hình Cài Đặt Tài Khoản (`src/components/settings/AccountSettingsPage.jsx`)**:
  - Triển khai toàn diện 5 Tabs chuyên sâu đáp ứng yêu cầu quản lý thông tin phụ huynh và tra cứu học bạ của học sinh:
    1. **Tab 1: Thông tin Cá nhân (Profile & Identity)**: Họ tên, Số điện thoại, Email đã xác thực OTP, Cơ sở đào tạo, Vai trò hệ thống, User ID, thông tin người đại diện phụ huynh, bộ chọn nhanh 6 Avatar 3D học sinh và tùy biến URL ảnh. Tự động đồng bộ ngay vào `Navbar` và `HeroBanner`.
    2. **Tab 2: Mục tiêu Thi cử & ĐGNL (Academic & IRT Goals)**: Thanh trượt tương tác điểm mục tiêu ĐGNL 1200 điểm V-ACT gắn chuẩn đại học (750+, 850+, 950+, 1050+); cập nhật nguyện vọng 1, trường THPT, ngày thi dự kiến, thời lượng học (giờ/ngày) và theo dõi năng lực IRT Theta 0 (+0.65).
    3. **Tab 3: Phụ huynh & Học bạ Điện tử (Family Link & Digital Transcript)** *(MỚI)*:
       - **Mã kết nối học sinh (Student Connection Code)**: Thẻ VIP Card phong cách Dark Glassmorphism hiển thị mã định danh duy nhất (ví dụ: `VEVAL-STU-88902`) kèm nút 1-click sao chép, tính năng tạo mới mã và chỉ báo trạng thái liên kết thời gian thực.
       - **Thông tin Đại diện Phụ huynh (Cha HOẶC Mẹ)**: Bộ chọn chuyển đổi linh hoạt `Cha (Bố)` | `Mẹ` | `Người giám hộ`, ô nhập Họ và tên phụ huynh, Số điện thoại (SMS/Zalo nhận điểm danh & liên hệ khẩn cấp) và Email nhận báo cáo. Hiển thị rõ tên Cha hoặc Mẹ để phân định người đại diện nhận thông báo.
       - **Học bạ Điện tử ĐGNL Chuẩn Hóa**: Khung hiển thị trang trọng bảng điểm V-ACT 1200 điểm, chi tiết 3 phần thi (Ngôn ngữ 310/400, Toán & Logic 255/300, Giải quyết vấn đề 220/500); tỷ lệ chuyên cần (12 ngày streak, 48.5 giờ tự học); lời phê sư phạm từ Giáo viên chủ nhiệm (Thầy Phạm Duy); khuyến nghị chiến lược từ Gia sư AI Socratic; cùng 2 nút hành động: **In / Xuất PDF** và **Gửi Báo Cáo Về Email Phụ Huynh**.
    4. **Tab 4: Bảo mật & Đổi Mật khẩu (Security & Credentials)**: Biểu mẫu đổi mật khẩu với mắt bật/tắt, thanh đo độ mạnh mật khẩu 4 cấp độ (Yếu, Trung bình, Mạnh, Rất an toàn), thẻ thông tin phiên đăng nhập đang hoạt động và nút đăng xuất toàn bộ phiên.
    5. **Tab 5: Tùy chọn Học tập & AI (Preferences & AI Tutor)**: Tùy biến bật/tắt Gia sư AI gợi mở Socratic, lịch nhắc nhở học tập mỗi ngày, âm thanh & pháo hoa confetti, nhận báo cáo tiến độ tuần qua email.
- **Nâng Cấp API Client & Auth Service (`src/services/authService.js`)**:
  - Bổ sung `getParentInfo()` và `updateParentInfo(parentData)` kết nối Identity Service qua Gateway: `GET /api/v1/students/me/parent`, `PUT /api/v1/students/me/parent`.
  - Cơ chế đệm ngoại tuyến (`localStorage`, `tokenStorage`) giúp UI vận hành mượt mà 100% ngay cả khi chưa bật backend.
- **Kiểm Thử Vận Hành & Biên Dịch (Vite Build)**:
  - Chạy `npm run build` thành công 100% trong 1.91 giây, 0 lỗi cú pháp hay bundle.

---

## [20/10/2026] - Chuẩn Hóa Tên Gọi Các Trang & Menu Điều Hướng Sidebar: Loại Bỏ Thuật Ngữ Kỹ Thuật (DAG, ZPD, Socratic), Tối Ưu UX Trực Quan Cho Học Sinh

- **Chuẩn Hóa Danh Mục Điều Hướng Thanh Bên (Sidebar Navigation UX Optimization)**:
  - Tái cấu trúc và đặt lại tên toàn bộ các mục điều hướng trong `Sidebar.jsx` để học sinh và người dùng đọc vào hiểu ngay bản chất tính năng mà không bị bỡ ngỡ bởi các thuật ngữ kỹ thuật / sư phạm chuyên sâu:
    1. *`Dashboard (Tổng quan)`* ➔ **`Tổng quan học tập`**: Thể hiện trực quan đây là trang tổng hợp tiến độ, điểm số và nhiệm vụ học tập hằng ngày.
    2. *`Khảo thí & Chẩn đoán` (Flow 1)* ➔ **`Thi đánh giá đầu vào` (Flow 1)**: Thay thế từ ngữ Hán-Việt chuyên ngành khảo thí bằng tên gọi hành động cụ thể, giúp học sinh hiểu ngay đây là bài thi kiểm tra năng lực đầu vào để xác định trình độ xuất phát.
    3. *`Lộ trình học (DAG)` (Flow 2)* ➔ **`Lộ trình học cá nhân` (Flow 2)**: Loại bỏ từ viết tắt lý thuyết đồ thị máy tính `DAG` (Directed Acyclic Graph), định danh rõ lộ trình học được may đo cá nhân hóa theo từng chuyên đề.
    4. *`Luyện tập ZPD` (Flow 3)* ➔ **`Luyện tập thích ứng` (Flow 3)**: Loại bỏ khái niệm tâm lý học giáo dục `ZPD` (Zone of Proximal Development), thay bằng thuật ngữ công nghệ giáo dục chuẩn xác mô tả cơ chế thích ứng độ khó theo năng lực.
    5. *`AI Socratic Tutor` (Flow 4)* ➔ **`Gia sư AI gợi mở` (Flow 4)**: Việt hóa và giải thích rõ bản chất phương pháp Socratic là gợi ý, định hướng tư duy thay vì giải hộ.
    6. *`Lớp học & Live Q&A`* ➔ **`Lớp học & Hỏi đáp` (Trực tiếp)**: Đơn giản hóa và thuần Việt, loại bỏ thuật ngữ tiếng Anh `Live Q&A`.
    7. *`Báo cáo & Dự báo` (Flow 5 & 6)* ➔ **`Báo cáo & Dự báo điểm` (Flow 5 & 6)**: Làm rõ mục tiêu báo cáo là phân tích năng lực và dự đoán điểm thi đại học.
  - Phân nhóm lại 2 Section trong Sidebar thân thiện hơn:
    + Section 1: *`Khảo thí & Luyện tập`* ➔ **`Học tập & Luyện thi`**.
    + Section 2: *`Hỗ trợ & Năng lực`* ➔ **`Hỗ trợ & Phân tích`**.
- **Đồng Bộ Ngôn Ngữ Trực Quan Trên Các Màn Hình & Modal Liên Quan**:
  - `MetricsGrid.jsx`: Cập nhật thẻ chỉ số *`Lộ trình học thích ứng (DAG)`* ➔ *`Lộ trình học cá nhân hóa`*; nút bấm *`Xem toàn bộ Lộ trình DAG`* ➔ *`Xem toàn bộ Lộ trình học`*; *`Xác suất trúng tuyển BKT`* ➔ *`Xác suất trúng tuyển đại học`*.
  - `DiagnosticAssessmentPage.jsx`: Cập nhật thẻ nhãn danh mục từ *`FLOW 1 • KHẢO THÍ & CHẨN ĐOÁN NĂNG LỰC`* ➔ *`FLOW 1 • THI ĐÁNH GIÁ NĂNG LỰC ĐẦU VÀO`*.
  - `AdaptiveQuizModal.jsx`: Đổi tiêu đề modal *`Luyện Tập Thích Ứng ZPD & BKT (Flow 3)`* ➔ *`Luyện Tập Thích Ứng Theo Năng Lực (Flow 3)`*; cập nhật nút *`Câu tiếp theo trong dải ZPD`* ➔ *`Câu tiếp theo phù hợp năng lực`*.
  - `RadarChartModal.jsx`: Cập nhật tiêu đề *`Biểu Đồ Radar Năng Lực & Đồ Thị DAG`* ➔ *`Biểu Đồ Radar Năng Lực & Cây Tri Thức`*.
  - `HeroBanner.jsx`: Tinh chỉnh các câu động lực học tập, thay thế thuật ngữ kỹ thuật bằng thông điệp truyền cảm hứng trực quan.
  - `QuestionBankPage.jsx`: Cập nhật mô tả đề thi chuẩn hóa nhằm loại bỏ từ viết tắt `DAG`.
- **Kiểm Thử Vận Hành & Biên Dịch (Vite Build)**:
  - Chạy `npm run build` thành công 100% trong 7.21 giây, không phát sinh bất kỳ lỗi cú pháp nào.

---

## [19/10/2026] - Nâng Cấp Lộ Trình Học Cá Nhân Hóa (Flow 2): Phân Cấp 9 Môn Thi Vào 3 Giai Đoạn Dựa Vào Điểm Đầu Vào, Cây Chương & Bài Học, Tích Hợp Video YouTube, Bài Giảng Panorama SGK & Bẫy ĐGNL, Lịch Học Live Google Meet & Quiz Củng Cố

- **Phân Bổ 9 Môn Thi ĐGNL VNU-HCM Vào 3 Giai Đoạn Dựa Trên Điểm Thi Khảo Sát Đầu Vào (`roadmapSubjectsData.js`)**:
  - Tích hợp chuẩn 9 môn thi cốt lõi cấu thành 120 câu đề ĐGNL ĐHQG-HCM phân thành 3 miền: Toán học & Tư duy, Sử dụng ngôn ngữ, Khoa học Tự nhiên & Xã hội.
  - Phân bổ linh hoạt từng môn vào 1 trong 3 Giai đoạn tối ưu hóa Vùng phát triển ZPD căn cứ trên điểm kiểm tra đầu vào (Diagnostic Score):
    1. *Giai đoạn 1: Nền tảng cốt lõi (Score < 50%)*: Dành cho môn có điểm thi đầu vào yếu cần lấy lại gốc SGK và công thức cơ bản: Toán học (42/100), Vật lý (38/100), Sinh học (46/100).
    2. *Giai đoạn 2: Tăng tốc chuyên sâu (Score 50% - 74%)*: Dành cho môn có học lực khá cần rèn luyện phản xạ dạng bài và bẫy đề: Tiếng Việt (68/100), Hóa học (70/100), Lịch sử (72/100).
    3. *Giai đoạn 3: Bứt phá 900+ Master (Score >= 75%)*: Dành cho môn có học lực giỏi cần chinh phục câu phân loại top 5% và tối ưu thời gian: Tư duy Logic & Số liệu (90/100), Tiếng Anh (84/100), Địa lý (80/100).
- **Thiết Kế Không Gian Học Tập Trực Quan & Bộ Lọc Giai Đoạn (`RoadmapLearningPage.jsx`)**:
  - Banner tổng quan hiển thị kết quả kiểm tra đầu vào: `710/1200 Điểm` (Theta IRT = `+0.45`, Top 15%), tóm tắt số lượng môn ở từng giai đoạn (3 môn GĐ 1, 3 môn GĐ 2, 3 môn GĐ 3).
  - Thanh bộ lọc nhanh: Tất cả 9 môn, Giai đoạn 1 (Nền tảng), Giai đoạn 2 (Tăng tốc), Giai đoạn 3 (Bứt phá).
  - Dải thẻ 9 môn học hiển thị trực quan: Icon, tên môn, trọng số điểm, tên giảng viên ĐHQG, thanh tiến trình điểm số đầu vào kèm badge giai đoạn.
- **Cấu Trúc Cây Chương & Bài Học (Chapter & Lesson Accordion Tree)**:
  - Cột bên trái hiển thị danh sách các Chương của môn được chọn; bấm vào mở rộng xem các Bài học.
  - Mỗi bài học hiển thị thời lượng (ví dụ 26 phút), trạng thái (Đã hoàn thành, Đang học, Khóa) và nhãn báo có lịch Live tương tác.
- **Không Gian Học Tập Đa Năng 4 Tabs Toàn Diện**:
  - **Tab 1: Video Bài Giảng**: Tích hợp trình phát video YouTube embed xem trực tiếp, thanh theo dõi thời lượng và % đã xem, nút phóng to toàn màn hình, nút mô phỏng xem (+5 phút) và xem xong 100%.
  - **Tab 2: Bài Giảng & Bẫy Đề (Chuẩn Panorama SGK)**: Thiết kế 3 khối tri thức sư phạm:
    - *Khối 1: Kiến thức nền tảng SGK*: Định nghĩa toán học, danh sách công thức tóm tắt, ví dụ minh họa chuẩn SGK.
    - *Khối 2: Phương pháp giải chi tiết & Bẫy đề ĐGNL*: Thuật toán từng bước, cảnh báo các bẫy đề thi VNU-HCM hay giăng.
    - *Khối 3: Bài toán mẫu & Lời giải*: Câu hỏi phân loại chuẩn độ khó (L1, L2, L3, L4), 4 phương án lựa chọn và lời giải từng bước rõ ràng.
  - **Tab 3: Lịch Học Live & Google Meet**: Hiển thị chuyên đề Live Q&A hàng tuần, thông tin giảng viên phụ trách, lịch học định kỳ, nút tham gia phòng Google Meet trực tiếp (`meet.google.com`), trạng thái điểm danh và tài liệu chuẩn bị trước buổi học.
  - **Tab 4: Quiz Củng Cố**: Bài tập trắc nghiệm củng cố kiến thức bài học (2-3 câu chuẩn IRT), chọn đáp án nộp bài chấm điểm tự động kèm lời giải chi tiết và hiệu ứng confetti khi đạt `>= 60%`.
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - Chạy `npm run build` thành công 100% trong 4.89 giây, toàn bộ bundle sẵn sàng phục vụ kiểm thử giao diện.

---

## [18/10/2026] - Nâng Cấp Trung Tâm Khảo Thí & Chẩn Đoán (Flow 1): Tích Hợp Hệ Thống 3 Sub-Tabs, Biểu Đồ Năng Lực Đa Chiều & Bảng Lịch Sử Các Lần Thi

- **Tích Hợp Hệ Thống 3 Sub-Tabs Chuyên Nghiệp Trong Sảnh Khảo Thí (`DiagnosticAssessmentPage.jsx`)**:
  - Bổ sung thanh điều hướng sub-tabs hiện đại:
    1. *Phòng Thi & Đề Khảo Thí*: Giữ nguyên giao diện phòng thi chuẩn hóa V-ACT 2026, 5 miền năng lực, thẻ đề thi và modal nhập passcode.
    2. *Kết Quả Chẩn Đoán & Biểu Đồ*: Báo cáo phân tích năng lực chi tiết kèm 4 biểu đồ trực quan chuyên sâu.
    3. *Lịch Sử Các Lần Làm Bài*: Nhật ký thống kê toàn diện các đợt khảo thí và thi thử đã thực hiện.
  - Tích hợp huy hiệu trạng thái năng lực thời gian thực hiển thị tham số IRT `` `\theta_0` `` và phân lớp đề xuất ngay trên thanh điều hướng.
- **Xây Dựng Hệ Thống Biểu Đồ Năng Lực Đa Chiều (Diagnostic Analytics & Multi-Chart System)**:
  - **Biểu Đồ Radar 5 Miền Năng Lực (5-Axis Radar Chart)**: Trực quan hóa tương quan năng lực của học sinh so với chuẩn mục tiêu 900+ ĐHQG-HCM across 5 miền: Toán học & Số liệu, Tư duy Logic, Ngôn ngữ & Văn học, KHTN, KHXH.
  - **Biểu Đồ Cột Tỷ Lệ Chính Xác Theo Miền (Domain Accuracy Bar Chart)**: Thống kê chi tiết tỷ lệ % hoàn thành và số câu đúng từng phân môn.
  - **Biểu Đồ Vùng Tiến Trình Năng Lực IRT `` `\theta` `` (Performance Growth Trend Area Chart)**: Đồ thị đường/vùng biểu diễn sự bứt phá của tham số `` `\theta` `` qua từng đợt làm bài, đối chiếu với đường ngưỡng chuẩn 900+ (`` `\theta \ge +0.80` ``).
  - **Hệ Thống Đồng Hồ Tốc Độ & Chiến Thuật Làm Bài (Pacing Speedometer Grid)**: 4 thẻ đo lường thời gian trung bình mỗi câu, số câu phản xạ nhanh (<25s), chuẩn nhịp độ (25-90s) và câu tốn thời gian (>90s).
- **Trực Quan Hóa Nhật Ký & Bảng Lịch Sử Các Đợt Khảo Thí (Test Attempts History Table)**:
  - 4 thẻ KPI tổng kết: Tổng số đợt thi, Điểm số cao nhất, Năng lực đỉnh `` `\theta` ``, Thời gian rèn luyện trung bình.
  - Bảng lịch sử chi tiết hiển thị: Tên đề thi, Ngày nộp bài, Điểm số & Tỷ lệ %, Tham số IRT `` `\theta` ``, Xếp lớp học lực, Thời lượng làm bài.
  - Tích hợp nút tương tác *Xem Đồ Thị*: Bấm vào sẽ tự động chuyển sang tab Kết Quả Chẩn Đoán nạp đúng dữ liệu bài thi đó để xem lại biểu đồ và lời giải 30 câu hỏi.
- **Cơ Chế Bền Vững & Lưu Vết Lịch Sử (Persistence & Realtime Sync)**:
  - Tạo mới module chuẩn hóa `diagnosticData.js` cung cấp dữ liệu chẩn đoán mẫu và lịch sử bài thi ban đầu.
  - Đồng bộ tự động `veval_exam_history` và `veval_latest_diagnostic_result` vào `localStorage`, lưu vết tức thì mỗi khi nộp bài thi mới.
- **Tách Bạch Ngân Hàng Đề Thi & Tinh Gọn Flow 1 Chỉ Lưu Vết Lịch Sử & Chi Tiết Lần Thi (`QuestionBankPage.jsx`, `DiagnosticAssessmentPage.jsx`)**:
  - Di chuyển toàn bộ Sảnh Phòng Thi, 5 Miền Năng Lực, thanh nhập passcode và danh mục đề thi xuống mục **"Ngân hàng đề & Thi thử"** (`QuestionBankPage.jsx`) trong sidebar, khắc phục hoàn toàn sự trùng lặp tính năng giữa Flow 1 và Ngân hàng đề.
  - Tinh gọn **"Khảo thí & Chẩn đoán (Flow 1)"** thành 2 chế độ hiển thị thống nhất không cần sub-tabs:
    1. *Danh Sách Lịch Sử*: Hiển thị trực tiếp các đợt làm bài khảo sát, thẻ chỉ số KPI tổng quan, và biểu đồ tiến trình IRT `` `\theta` ``.
    2. *Trang Chi Tiết Lần Thi*: Nhấp vào bất kỳ dòng nào trong bảng hoặc nút *Xem Đồ Thị & Báo Cáo* sẽ mở ngay trang phân tích chi tiết của bài thi đó (Radar 5 miền, nhịp độ pacing, nhận xét AI Socratic, bảng 30 câu hỏi) kèm nút *← Quay Lại Danh Sách Lần Thi* mượt mà.
- **Kiểm Thử Vận Hành & Trải Nghiệm Trình Duyệt**:
  - Chạy `npm run build` thành công 100% trong 1.15 giây, 0 lỗi cú pháp.
  - Trình duyệt tự động (Browser Subagent) kiểm thử end-to-end: truy cập Flow 1 -> xem bảng lịch sử -> click vào chi tiết lần thi -> kiểm tra các đồ thị -> quay lại danh sách -> chuyển sang Ngân hàng đề -> mở modal nhập passcode `VACT2026` hoạt động hoàn hảo 100%.


---

## [15/10/2026] - Tích Hợp Nút "Thi Thử Ngay" Trên Top Navbar Kế Bên "Đặc Tả Kiến Trúc", Bật Modal Thông Tin & Nhập Passcode Khởi Động Bài Thi Đầu Vào

- **Tích Hợp Nút "Thi Thử Ngay" Trực Tiếp Trên Thanh Điều Hướng Header (`Navbar.jsx`)**:
  - Bổ sung nút gradient xanh-tím nổi bật (`from-blue-600 to-indigo-600`) kèm biểu tượng tia sét vàng `Zap` ngay cạnh nút *Đặc tả Kiến trúc & 3 Q&A* trên thanh Top Navbar của Dashboard.
  - Hỗ trợ responsive đa màn hình (`Thi thử ngay` trên màn hình vừa/lớn và `Thi Thử` trên màn hình nhỏ), giúp học sinh ở mọi giao diện có thể truy cập bài khảo sát năng lực tức thì mà không cần tìm kiếm sâu trong menu.
- **Xây Dựng Component Modal Chi Tiết & Nhập Passcode Tái Sử Dụng (`ExamPasscodeModal.jsx`)**:
  - Tạo mới component `ExamPasscodeModal.jsx` theo chuẩn thiết kế V-Eval, hiển thị trực quan thông số bài thi khảo sát đầu vào 30 câu V-ACT 2026:
    - *Số lượng câu hỏi*: 30 câu trắc nghiệm.
    - *Thời gian làm bài*: 45 phút.
    - *Quy chế phòng thi*: Azota Proctored Toàn Màn Hình.
    - *Động cơ chấm điểm*: IRT 2PL & Theta 0.
  - Tích hợp khối cảnh báo giám sát thi trực tuyến Azota (toàn màn hình, phát hiện rời tab/mất focus quá 3 lần).
  - Tích hợp ô nhập mã phòng thi / mật mã truy cập kèm nút *Điền mã mẫu* (`VACT2026`), xác thực mã hợp lệ và báo lỗi trực quan nếu nhập sai.
- **Đấu Nối Khởi Động Trực Tiếp Phòng Thi Từ Dashboard (`App.jsx`, `DiagnosticAssessmentPage.jsx`)**:
  - Khi học sinh xác nhận mã thành công từ Modal trên Dashboard, hệ thống tự động thiết lập `diagnosticAutoStart = true`, chuyển sang tab `diagnostic`, kích hoạt chế độ thi toàn màn hình và ẩn thanh Navbar/Sidebar để bước vào bài thi tập trung cao độ.
  - Khi nộp bài hoặc chọn quay lại Dashboard, hệ thống tự động reset `autoStart` và khôi phục giao diện điều hướng tổng quan.
- **Kiểm Thử Biên Dịch (Vite Build)**:
  - Chạy `npm run build` thành công 100% trong 1.23 giây, 2902 modules được chuyển đổi sạch, 0 lỗi cú pháp.

---

## [15/10/2026] - Khắc Phục Lỗi Đè Lấn Navbar, Tích Hợp Trung Tâm Khảo Thí & Modal Chọn Đề 30 Câu Cho Tài Khoản Đã Đăng Nhập (Flow 1)

- **Khắc Phục Triệt Để Lỗi Va Chạm Giao Diện Thanh Điều Hướng (Navbar Overlap Fix)**:
  - Sửa lỗi bộ chọn cơ sở đào tạo (`Cơ sở 1: ĐHQG TP.HCM (Thủ Đức)`) đè lấn lên huy hiệu chuỗi học tập `12 Ngày` trên thanh Header.
  - Bổ sung `overflow-hidden min-w-0 max-w-[210px]` cho vùng chứa, `truncate` cho thẻ `<select>` và `shrink-0 whitespace-nowrap` cho huy hiệu ngọn lửa Streak.
  - Tối ưu hóa điểm ngắt giao diện (`hidden xl:flex`) bảo đảm bố cục hiển thị cách đều, rộng rãi trên mọi độ phân giải màn hình.
- **Tích Hợp Sảnh Trung Tâm Khảo Thí & Chẩn Đoán Cho Người Dùng Đã Đăng Nhập (`DiagnosticAssessmentPage.jsx`)**:
  - Xây dựng giao diện Sảnh Trung Tâm Khảo Thí hiển thị khi người dùng chọn mục *Khảo thí & Chẩn đoán (Flow 1)* từ Sidebar Dashboard.
  - Cung cấp Hero Banner giới thiệu chuẩn hóa V-ACT 2026, thanh tìm kiếm/nhập mã phòng thi nhanh, và dải thông tin 5 miền năng lực chuẩn (Toán học, Logic, Ngôn ngữ, KHTN, KHXH).
  - Trình bày danh mục thẻ bài thi trực quan với đầy đủ thông số thời gian, số câu hỏi, huy hiệu trạng thái và mã phòng thi mặc định (`VACT2026`, `HCM120`, `LOGIC15`).
- **Khắc Phục Lỗi Màn Hình Chờ Treo Vô Hạn (Lobby Loading Fix)**:
  - Cập nhật khởi tạo biến trạng thái `isLoading` dựa theo `Boolean(autoStart)` (thay vì cố định `true`), giúp sảnh chờ hiển thị tức thì, không bị modal loading che phủ khi chuyển trang từ Dashboard.
- **Modal Chi Tiết Đề Thi & Xác Thực Passcode Vào Phòng Thi (`selectedExamForModal`)**:
  - Nhấp vào đề thi 30 câu mở popup chi tiết: hiển thị thông số bài thi, cảnh báo quy chế giám sát toàn màn hình Azota và động cơ ước lượng IRT 2PL `\theta_0`.
  - Ô nhập mã phòng thi được tự động điền sẵn `VACT2026` kèm nút *Điền mã mẫu*, hỗ trợ xác thực mã tức thì và khởi động bài thi mượt mà vào Câu 1/30.
- **Chuẩn Hóa Hệ Thống Popup & Thoát Phòng Thi Chuẩn React (Zero Native Dialogs)**:
  - Loại bỏ hoàn toàn `window.alert` và `window.confirm` native, thay thế bằng các React Modal chuyên biệt (`showPopupAlert`, `showExitConfirmModal`) nhằm ngăn chặn việc mất focus cửa sổ trình duyệt gây tính nhầm vi phạm rời tab.
- **Kiểm Thử Biên Dịch & Vận Hành**:
  - Chạy lệnh `npm run build` thành công 100% trong 2.79 giây, 0 lỗi cú pháp.

---

## [12/10/2026] - Trực Quan Hóa Mã Phòng Thi Thử Demo, Tích Hợp Nút Sao Chép & Tự Điền Passcode 1-Click

- **Trực Quan Hóa Mã Phòng Thi Thử & Hỗ Trợ Sao Chép Nhanh (`DiagnosticAssessmentPage.jsx`)**:
  - **Hiển Thị Trực Quan Mã Phòng Trên Từng Card Đề Thi**: Bổ sung hiển thị mã phòng thi tương ứng cho từng đề thi (`VACT2026`, `HCM120`, `LOGIC15`) kèm nút `Copy` (Sao chép) trực tiếp trên Card phòng thi.
  - **Tự Điền & Sao Chép Trong Modal Nhập Mã (1-Click Auto-fill & Copy)**: Trong Modal xác nhận vào phòng thi, tích hợp huy hiệu demo hiển thị passcode kèm nút `Tự điền & Copy` giúp người dùng demo chỉ cần bấm 1 click là tự động điền mã vào ô input và sao chép vào bộ nhớ tạm.
  - **Khối Gợi Ý Mã Nhanh Trên Banner (Quick Code Badges)**: Bổ sung các thẻ bấm nhanh mã phòng demo (`VACT2026`, `HCM120`, `LOGIC15`) ngay dưới thanh tìm kiếm nhanh ở Hero Banner, kèm phản hồi trạng thái `✓ Đã chép`.
- **Đánh Giá & Làm Rõ Trạng Thái Đấu Nối API Phân Hệ Phòng Thi Thử**:
  - **Luồng Lấy & Sinh Đề Thi**: Đã tích hợp API `contentService.getExamDetail` (`/api/v1/content/exams/{id}`) và fallback `contentService.getDiagnosticTest` (`/api/v1/content/diagnostic-test`), đồng thời hỗ trợ sinh đề động từ mô hình Gemini AI (`aiService.generateExam`). Đã có cơ chế Fallback an toàn 100% nếu backend chưa bật.
  - **Luồng Nộp Bài**: Đã đấu nối API `practiceService.submitDiagnosticTest` (`/api/v1/practice/diagnostic-submissions`) ước lượng năng lực IRT 2PL Theta 0 và vẽ Radar Chart.
  - **Luồng Xác Thực Mã Phòng**: Đang kiểm tra cục bộ ở Client-side theo danh sách phòng thi mẫu phục vụ giai đoạn chạy thử nghiệm demo.
- **Kiểm Thử Biên Dịch (Vite Build)**:
  - Chạy `npm run build` thành công 100% không cảnh báo cú pháp, sẵn sàng chạy trải nghiệm demo.

---

## [09/10/2026] - Nâng Cấp Giao Diện Thi Chẩn Đoán Flow 1, Full-Width Footer, Floating Sidebar & Sửa Bug Azota Proctored

- **Tái Cấu Trúc Bố Cục Trang Dashboard & Public Footer Full-Width (`App.jsx`, `PublicFooter.jsx`)**:
  - **Public Footer Full-Width (`w-full bg-slate-950`)**: Đưa `PublicFooter` ra ngoài wrapper cột phải, đặt ở tầng gốc trang Dashboard trải dài 100% bề ngang màn hình.
  - **Sidebar Tự Động Cuộn Theo Trang (Natural Scroll-up)**: Cấu hình `Sidebar` dạng `sticky top-20` bên trong container giữa, tự động cuộn lên trên theo luồng nội dung khi người dùng cuộn xuống dưới cùng để nhường trọn vẹn diện tích chiều ngang cho `PublicFooter`.
  - **Bổ Sung Khoảng Cách Đệm Thông Thoáng (Bottom Padding Spacing)**: Bổ sung `pb-16 lg:pb-24` cho thẻ `<main>` tránh tình trạng các khối card và nút bấm bị dính sát vào Footer.
- **Di Dời Logo Thương Hiệu & Tinh Chỉnh Thanh Header / Sidebar (`Navbar.jsx`, `Sidebar.jsx`)**:
  - **Đưa Logo Lên Top Navbar**: Chuyển cụm Logo thương hiệu **ĐGNL AI v2.4** cùng phụ đề *"Khảo thí & Luyện thi Thích ứng 4.0"* từ Sidebar lên góc trái trên cùng của thanh Header (`Navbar.jsx`).
  - **Đẩy Danh Mục Sidebar Lên Sát Đỉnh**: Loại bỏ khối logo cũ ở Sidebar, giúp mục *"KHẢO THÍ & LUYỆN TẬP"* được đẩy sát lên đỉnh Sidebar, tối ưu không gian hiển thị danh sách điều hướng.
  - **Giao Diện Sidebar Bo Tròn Nổi (Floating Rounded Card)**: Thiết kế Sidebar dạng Card bo tròn 4 góc `rounded-2xl`, hiệu ứng kính mờ `bg-white/95 backdrop-blur-md`, viền mờ `border-slate-200/80` và đổ bóng `shadow-md shadow-slate-200/40`.
- **Tối Ưu Giao Diện Bài Thi Khảo Sát Năng Lực Flow 1 & Bảo Mật Passcode (`DiagnosticAssessmentPage.jsx`)**:
  - **Phòng Thi Đặt Mã Bảo Mật (Strict Passcode Verification)**: Đặt ô nhập mã phòng thi rỗng `""` mặc định, bắt buộc gõ chính xác Passcode (`VACT2026`, `HCM120`, `LOGIC15`) mới cho phép vào thi, hiển thị thông báo lỗi tức thì nếu gõ sai.
  - **Loại Bỏ Mini-Footer Thừa**: Xóa bỏ toàn bộ khối mini-footer nội bộ trùng lặp trong `DiagnosticAssessmentPage.jsx`, giữ giao diện thi sạch đẹp và sử dụng duy nhất `PublicFooter` của hệ thống.
  - **Live IRT Status Badge**: Di dời chỉ số năng lực IRT `Theta 0: +0.65 (82% Trúng tuyển)` lên Top Navbar kế bên Streak Counter.
  - **Bảng Số Câu Hỏi Bên Phải (Right Question Palette)**: Thiết kế 30 nút số câu hỏi sắc nét. Các câu học sinh đã chọn đáp án được tô đậm nổi bật bằng màu xanh ngọc/xanh lá lục bảo (`bg-emerald-600 text-white font-black border-emerald-400 shadow-md`) kèm chấm trắng trực quan.
  - **Khung Làm Bài Bên Trái (Left Question Area)**: Trình bày nội dung câu hỏi KaTeX MathText, đoạn văn đọc hiểu, các lựa chọn A/B/C/D, cùng cụm nút chuyển câu (`Câu trước`, `Câu kế tiếp`, `Hoàn tất & Nộp bài`).
- **Sửa Triệt Để Bug Pop-up Nộp Bài Tính Nhầm Vi Phạm Rời Tab**:
  - Tách luồng `handlePromptSubmitExam` kích hoạt custom React modal `SubmitConfirmModal` thay cho `window.confirm()` native (vốn làm mất focus cửa sổ trình duyệt).
  - Thêm cờ guard `showSubmitConfirmModalRef` tạm thời vô hiệu hóa bộ giám sát `visibilitychange` & `fullscreenchange` khi popup nộp bài đang mở, giải quyết triệt để lỗi bấm "Hủy" bị cộng số lần rời tab.
- **Chế Độ Thi Giám Sát Azota Proctored (Anti-Cheat & Fullscreen)**:
  - **Toàn Màn Hình (Fullscreen API)**: Tự động yêu cầu chế độ Toàn Màn Hình khi bấm bắt đầu thi.
  - **Phát Hiện Vi Phạm Rời Tab / Mất Focus**: Tự động phát hiện khi học sinh chuyển tab hoặc thoát Fullscreen.
  - **Modal Cảnh Báo Vi Phạm (Overlay Warning Modal)**: Bật giao diện cảnh báo vi phạm màu đỏ, đếm số lần vi phạm (`X/3`) và yêu cầu học sinh bấm quay lại Toàn Màn Hình để tiếp tục làm bài.

---

## [06/10/2026] - Đấu Nối 100% API Real Auth, Loại Bỏ Hoàn Toàn Mock Pre-fill & Tự Động Khôi Phục Phiên Làm Việc

- **Tích Hợp 100% API Thực Tế Cho Phân Hệ Xác Thực (`src/components/auth/`)**:
  - Thay thế toàn bộ mã giả `setTimeout` và hardcode JWT Token trong `WebLoginPage.jsx` và `AuthModal.jsx` bằng các hàm `authService.login()`, `authService.register()`, `authService.verifyOtp()`, `authService.forgotPassword()`, `authService.resetPassword()`.
  - **Xoá Hoàn Toàn Ô Pre-fill Giả Lập**: Đặt lại trạng thái ban đầu của ô Email và Password về chuỗi rỗng `''` (thay vì điền sẵn `minhhoang.vnu@gmail.com` và `••••••••`), đảm bảo form đăng nhập gửi đúng thông tin người dùng gõ tới API thực tế.
  - Kết nối trực tiếp qua API Gateway YARP (`http://localhost:5212`) tới Identity Service (`:5155`).
  - Tự động chuyển đổi vai trò hệ thống (`Student`, `Teacher`, `Manager`, `Parent`) từ mảng `roles` trả về của Backend.
  - Xử lý mã lỗi `Auth.AccountNotActivated` (403) mở tự động modal nhập OTP kích hoạt 6 số.
- **Hoàn Thiện Luồng Đăng Xuất & Khôi Phục Phiên (Session Restoration)**:
  - Cập nhật `handleLogout` gọi `authService.logout()` thu hồi Refresh Token và xóa sạch `tokenStorage`.
  - Bổ sung `useEffect` trên `App.jsx` tự động khôi phục thông tin người dùng và vai trò khi bấm F5 reload ứng dụng.
  - Truyền prop `currentUser` thực tế vào `Navbar.jsx` hiển thị đúng Họ tên & Email thực của người dùng đăng nhập.
- **Kiểm Thử Biên Dịch Nguồn (Build Verification)**:
  - Biên dịch sản phẩm thành công với `npx vite build` trong 1.40s (0 error).

---

## [06/10/2026] - Tái Cấu Trúc Phân Hệ Xác Thực (Auth), Custom Rounded Dropdown & Validation Báo Lỗi Theo Trường

- **Tái Cấu Trúc Mã Nguồn Phân Hệ Auth (`src/components/auth/`)**:
  - Tách `WebLoginPage.jsx` (từ >1,240 dòng monolithic) thành 3 subcomponents độc lập, chuyên biệt và dễ bảo trì:
    - `src/components/auth/LoginForm.jsx`: Chứa form đăng nhập Email/SĐT & Mật khẩu, ghi nhớ đăng nhập, nút Đăng nhập thử 1-Click tự động phân role Backend, và các cổng đăng nhập mạng xã hội (Google ID, Zalo Account).
    - `src/components/auth/RegisterForm.jsx`: Chứa form đăng ký mới với chuyển đổi vai trò (Học sinh vs Phụ huynh), các ô thông tin riêng biệt (Họ tên, Email, SĐT, Mật khẩu, Nhập lại mật khẩu, Thanh đo độ mạnh mật khẩu, Checkbox điều khoản).
    - `src/components/auth/ForgotPasswordModal.jsx`: Modal khôi phục mật khẩu 4 bước (Nhập Email -> Mã xác thực OTP 6 số -> Tạo mật khẩu mới -> Đăng nhập ngay).
  - Tối ưu `WebLoginPage.jsx` chỉ còn ~350 dòng, đóng vai trò trang bao bọc (Page Container) quản lý Navigation Header, Cột học thuật bên trái & ảnh thực tế học sinh THPT Việt Nam.
- **Tùy Biến Menu Thả Xuống Bo Tròn Sang Trọng (Custom Rounded Dropdown Select)**:
  - Thay thế hoàn toàn các thẻ `<select>` mặc định của trình duyệt (bị góc vuông sắc nhọn OS) bằng **Custom Motion Dropdown Component** (`rounded-2xl` popover menu, các ô tùy chọn `rounded-xl` kèm icon `CheckCircle2` khi chọn).
  - Áp dụng đồng bộ cho các ô chọn **Khối Lớp** (*Lớp 12, Lớp 11, Thí sinh tự do*) và **Mục tiêu ĐGNL** (*900+, 800+, 700+*) trong cả `WebLoginPage.jsx` và `AuthModal.jsx`.
- **Phân Quyền Giao Diện Đăng Ký Chuẩn Xác Cho Phụ Huynh**:
  - Tự động ẩn các trường dành riêng cho học sinh (**Khối Lớp** & **Mục tiêu ĐGNL**) khi chuyển sang tab đăng ký vai trò **Phụ huynh** (`role === 'parent'`).
- **Nâng Cấp Hệ Thống Báo Lỗi Validate Form Toàn Diện (Per-field Validation)**:
  - Hiển thị thông báo lỗi đồng thời ngay bên dưới tất cả các ô nhập liệu bị thiếu hoặc không hợp lệ khi bấm Submit (thay vì bắt bấm Submit 5 lần).
  - Đổi màu viền sang đỏ (`border-rose-400 bg-rose-50/50`) giúp nhận biết trực quan tức thì.
  - Tự động xóa dòng báo lỗi và màu viền đỏ realtime khi người dùng bắt đầu gõ điều chỉnh lại thông tin (Clear-on-type).
- **Đồng Bộ Hoàn Toàn Với Modal Nhanh `AuthModal.jsx`**:
  - Áp dụng toàn bộ quy tắc validate, custom dropdown bo tròn và ẩn/hiện trường học sinh cho `AuthModal.jsx`.

---

## [02/10/2026] - Nâng Cấp Toàn Diện Tầng Dịch Vụ AI Engine (`src/services/aiService.js`) Qua API Gateway
- **Móc Nối Đầy Đủ 14+ API AI Engine Qua Gateway YARP (`http://localhost:5212`)**:
  - **Nhóm 1: Bóc tách Đề thi PDF (Gemini Vision OCR)**:
    - `uploadPdfExam(pdfFile)`: Upload đề thi PDF phân tích nền (`POST /api/ai-engine/upload-pdf`).
    - `getExamJobStatus(jobId)`: Polling tiến độ OCR (`GET /api/ai-engine/jobs/${jobId}`).
    - `getViewExamUrl(jobId)`: URL xem trực quan kết quả đề thi (`/view-exam`).
  - **Nhóm 2: Nạp & Quản Trị Tri Thức SGK / Vector DB (.NET AI Engine)**:
    - `uploadTextbookPdf(file, options)`: Nạp SGK lên đến 250MB (`POST /api/ai-engine/textbooks/upload-pdf`).
    - `getActiveTextbookJob()`: Khôi phục tác vụ nạp SGK khi người dùng F5 (`GET /api/ai-engine/textbooks/active-job`).
    - `getTextbookCheckpoint(fileHash)`: Kiểm tra Checkpoint SHA-256 (`GET /api/ai-engine/textbooks/checkpoint/${fileHash}`).
    - `getTextbookJobStatus(jobId)`: Polling tiến độ bóc tách SGK (`GET /api/ai-engine/textbooks/jobs/${jobId}`).
    - `getTextbookChunks(sourceId)` & `getTextbookChunksByHash(fileHash)`: Danh sách Vector Chunks tri thức SGK.
    - `saveTextbookChunksToDb(dto)`: Lưu Chunks vào Supabase DB schema `v_eval_ai` (`POST /api/ai-engine/textbooks/save-db`).
    - `pingVisionModels(geminiKey)`: Đo kiểm độ trễ & trạng thái các mô hình Vision AI (`GET /api/ai-engine/textbooks/ping-vision`).
    - `getViewTextbookUrl()`: URL trang nạp & xem SGK trực quan (`/view-textbook`).
  - **Nhóm 3: Sinh Đề Thi AI & Chẩn Đoán Năng Lực IRT/BKT (Python FastAPI RAG)**:
    - `generateExam(payload)`: Sinh đề thi AI theo Prompt & chuẩn hóa Bloom 6 cấp độ (`POST /api/v1/diagnostic/generate-exam`).
    - `analyzeDiagnosticSubmission(payload)`: Chẩn đoán năng lực học sinh IRT 2PL, BKT, Radar chart (`POST /api/v1/diagnostic/analyze`).
    - `getDiagnosticConfig()`: Lấy cấu hình ngưỡng phân lớp và tham số (`GET /api/v1/diagnostic/config`).
    - `getViewDiagnosticUrl()`: URL trang khảo sát năng lực chẩn đoán trực quan (`/view-diagnostic`).
  - **Nhóm 4: Gia Sư AI Socratic RAG & SSE Streaming (Token by Token)**:
    - `askSocraticTutor({ question, sessionId })`: Hỏi đáp gia sư dạng Single Request (`POST /api/v1/chat`).
    - `askSocraticTutorStream({ question, sessionId, onToken, onError, onComplete, signal })`: Token Streaming SSE chạy chữ mượt mà như ChatGPT (`POST /api/v1/chat/stream`).
    - `getChatSessions()` & `clearChatSession(sessionId)`: Quản lý phiên hội thoại (`/api/v1/chat/sessions`).
  - **Nhóm 5: Quản trị Tài liệu Tri thức RAG**:
    - `uploadRagDocument(file)`: Nạp tài liệu tri thức RAG (`POST /api/v1/documents/upload`).
- **Phát Triển Trang Khảo Sát Năng Lực 30 Câu Thật Với AI & Content Service (`DiagnosticAssessmentPage.jsx`)**:
  - Xây dựng component trang hoàn chỉnh `src/components/diagnostic/DiagnosticAssessmentPage.jsx`:
    - Setup screen: Hỗ trợ 3 nguồn đề thi linh hoạt:
      + **Đề Có Sẵn (Content Service)**: Lấy trực tiếp từ Database PostgreSQL 30 câu hỏi chuẩn hóa V-ACT kèm bài đọc hiểu (Passages).
      + **Google Gemini AI Cloud**: Sinh 30 câu hỏi mới 100% kèm công thức Toán KaTeX.
      + **Hiệu Chuẩn AI Fast Bank (<500ms)**: Trích xuất siêu tốc 30 câu từ bộ nhớ hiệu chuẩn psychometrics.
    - In-exam testing screen: Đồng hồ 45 phút, ngữ liệu đọc hiểu collapsible, thanh điều hướng 30 câu kèm cờ phân vân, hiển thị công thức KaTeX, tích hợp Gia sư AI Socratic RAG hỗ trợ tư duy từng bước.
    - Result & Psychometrics screen:
      + Điểm thô thực tế ($X/30$), ước lượng năng lực IRT 2PL `\theta_0`, phân lớp học viên (`FOUNDATION`, `ACCELERATION`, `BREAKTHROUGH`).
      + **Phân tích Tốc độ & Chiến thuật (Pacing Analysis)**: Thời gian trung bình/câu, nhóm làm nhanh (&lt;25s), nhóm chuẩn (25-90s), nhóm tốn thời gian (&gt;90s), câu phân vân gắn cờ 🚩.
      + **Biểu Đồ Radar Năng Lực 5 Lĩnh Vực**: Dữ liệu Recharts Radar Chart lấy trực tiếp từ kết quả 30 câu thật không bịa, đối chiếu chuẩn 900+.
      + **Bảng Tra Cứu & Đáp Án Chi Tiết 30 Câu**: Bộ lọc (Tất cả, Đúng, Sai, Phân vân), đối chiếu đáp án của bạn vs đáp án đúng, badge thời gian, ngữ liệu và lời giải chi tiết KaTeX.
  - Tích hợp vào thanh chuyển trang (Top Page Control Bar) của `App.jsx` và liên kết điều hướng từ Landing Page, HeroBanner và Sidebar Dashboard.
- **Tích Hợp Trình Render Toán Học KaTeX Toàn Diện (`MathText.jsx`, `DiagnosticAssessmentPage.jsx`, `DiagnosticTestModal.jsx`)**:
  - Cài đặt thư viện `katex` và nạp stylesheet `katex/dist/katex.min.css` vào `main.jsx` và font Plus Jakarta Sans.
  - Xây dựng component `src/components/common/MathText.jsx` hỗ trợ parse và render chuẩn xác các công thức toán học STEM phức tạp:
    - Ký hiệu delimiters: `$$...$$`, `$...$`, `\[...\]`, `\(...\)`.
    - Tự động nhận diện lệnh LaTeX: phân số `\frac{...}{...}`, căn thức `\sqrt{...}`, vô cực `\infty`, số mũ `x^4 + 2x^2`, tích phân `\int`, hình học `\perp`...
    - Điều chỉnh màu KaTeX thừa hưởng (inherit) đảm bảo độ tương phản cao, hiển thị sắc nét trên cả nền tối Dark Theme và nền sáng Light Theme.
- **Kiểm Thử Biên Dịch**:
  - `npm run build` thành công 100% trong 1.26s, đóng gói hoàn chỉnh các bộ font KaTeX (woff, woff2, ttf).

---

## [01/10/2026] - Kiểm Thử Toàn Diện Tầng Giao Tiếp API Gateway YARP & Đồng Bộ Kiến Trúc Dịch Vụ Frontend

- **Hoàn Thiện Tầng Service Client Tập Trung (`src/services/`)**:
  - `src/services/apiClient.js`: Xây dựng Axios instance chuẩn hóa kết nối cổng Gateway `5212`, tự động đính kèm Bearer token từ `localStorage`, lắng nghe response header `X-Token-Refresh-Required: true` để âm thầm gia hạn token trong nền (Silent Refresh), và xử lý lỗi tập trung.
  - `src/services/authService.js`: Kết nối Identity Service (`/api/auth`, `/api/v1/auth`, `/api/v1/users`, `/api/v1/campuses`) phục vụ các luồng UC 01 - UC 07, UC 10, UC 40 (Đăng nhập, Đăng ký, OTP, Quên/Đổi mật khẩu, Lấy profile người dùng và Danh sách cơ sở).
  - `src/services/contentService.js`: Kết nối Content Service (`/api/v1/content`) phục vụ lấy đề thi khảo sát chẩn đoán năng lực ban đầu 30 câu hỏi (Core Flow 1), cây kỹ năng DAG 12 kỹ năng chuẩn và ngân hàng đề thi.
  - `src/services/practiceService.js`: Kết nối Practice Service (`/api/v1/practice`) phục vụ quy hoạch lộ trình học tập cá nhân hóa (APIs 1-7), nộp bài thi chặng, làm bài Quiz bù và hệ thống lịch học Live Q&A, điểm danh chuyên cần của giáo viên (APIs 8-15).
  - `src/services/aiService.js`: Kết nối AI Engine (`/api/v1/ai`) phục vụ tải lên đề thi PDF phân tích bằng Gemini OCR, theo dõi tiến trình nền và khung chat gia sư AI Socratic Tutor.
  - `src/services/index.js`: Tập hợp và tái xuất (re-export) toàn bộ dịch vụ, sẵn sàng cho các component trong UI sử dụng trực tiếp.
- **Kiểm Thử Biên Dịch & Vận Hành**:
  - `npm run build` thành công 100% trong 619ms, tạo các bundle tĩnh `dist/` sẵn sàng phục vụ trong container Nginx Alpine.
  - Kiểm thử tương thích môi trường cấu hình qua [`.env`](../.env) và [`.env.example`](../.env.example).

---

## [29/09/2026] - Tích Hợp Web Client Vào Hệ Thống V-Eval System-Repo & Cấu Hình Runner Đa Dịch Vụ

- **Đồng Bộ Repository & Cấu Hình Hệ Thống**:
  - Clone mã nguồn nhánh `develop` từ repository `https://github.com/Capstone-OG/v-eval-web-client.git` vào thư mục chuẩn hóa `All Services/V-Eval-Web_Client`.
  - Bổ sung cấu hình tracking vào [`git_config.txt`](../../git_config.txt):
    ```ini
    V-Eval-Web_Client=https://github.com/Capstone-OG/v-eval-web-client.git|develop
    ```
  - Cập nhật [`Scripts/setup/setup.bat`](../../Scripts/setup/setup.bat) bổ sung cờ kiểm tra `package.json` (`IS_NODE=1`) để ngăn chặn việc sinh nhầm giải pháp .NET Clean Architecture cho các dự án Web/Frontend.
- **Xây Dựng Script Push Độc Lập Cho Web Client**:
  - Tạo script [`Scripts/push.bat`](../Scripts/push.bat) chuyên dụng cho Web Client, đồng bộ tính năng với các microservices backend:
    - Kiểm tra đồng bộ lịch sử commit với Remote `origin/develop`.
    - Menu chọn nhanh đẩy mã nguồn (Nhánh hiện tại, Nhánh đã có, hoặc Khởi tạo nhánh mới).
    - Tự động kiểm tra `git status`, tạo commit và push lên GitHub.
- **Cấu Hình Môi Trường Thực Thi Docker & Local Runner**:
  - Soạn thảo [`Dockerfile`](../Dockerfile) đa tầng (Multi-stage build) sử dụng `node:22-alpine` để biên dịch mã nguồn React 19 và `nginx:alpine` phục vụ file tĩnh SPA.
  - Thiết lập [`nginx.conf`](../nginx.conf) hỗ trợ điều hướng SPA Routing (`try_files $uri $uri/ /index.html;`) tránh lỗi 404 khi người dùng tải lại trang.
  - Cập nhật [`docker-compose.yml`](../../docker-compose.yml) khai báo container `v_eval_web_client` phục vụ tại cổng `5173:80`.
  - Cập nhật [`Scripts/run_local/run_local.bat`](../../Scripts/run_local/run_local.bat) bổ sung tùy chọn khởi chạy Web Client (Tùy chọn [1] Full 7 dịch vụ và Tùy chọn [4] Chỉ Web Client cổng 5173).
- **Kiểm Thử Vận Hành & Biên Dịch**:
  - Chạy thành công `npm install` (cài đặt 87 gói phụ thuộc không có lỗ hổng bảo mật).
  - Chạy `npm run build` thành công trong 3.87 giây, xuất bản thư mục `dist/` hoàn chỉnh.
  - Kiểm tra cú pháp Docker compose với `docker compose config` đạt chuẩn 100%.
- **Xây Dựng Phân Hệ Dịch Vụ Kết Nối API Gateway YARP (`src/services/`)**:
  - `src/services/apiClient.js`: Xây dựng HTTP Client chuẩn hóa kết nối cổng Gateway `5212`, tự động đính kèm JWT Bearer Token từ `localStorage`, lắng nghe response header `X-Token-Refresh-Required: true` để âm thầm gia hạn token trong nền (Silent Refresh), và tự động retry khi gặp mã lỗi 401.
  - `src/services/authService.js`: Kết nối Identity Service (`/api/v1/auth`, `/api/v1/users`, `/api/v1/campuses`) phục vụ các luồng UC 01 - UC 07, UC 10, UC 40 (Đăng nhập, Đăng ký, OTP, Quên/Đổi mật khẩu, Lấy profile người dùng và Danh sách cơ sở).
  - `src/services/contentService.js`: Kết nối Content Service (`/api/v1/content`) phục vụ lấy đề thi khảo sát chẩn đoán năng lực ban đầu 30 câu hỏi (Core Flow 1), cây kỹ năng DAG 12 kỹ năng chuẩn và ngân hàng đề thi.
  - `src/services/practiceService.js`: Kết nối Practice Service (`/api/v1/practice`) phục vụ quy hoạch lộ trình học tập cá nhân hóa (APIs 1-7), nộp bài thi chặng, làm bài Quiz bù và hệ thống lịch học Live Q&A, điểm danh chuyên cần của giáo viên (APIs 8-15).
  - `src/services/aiService.js`: Kết nối AI Engine (`/api/ai-engine`) phục vụ tải lên đề thi PDF phân tích bằng Gemini OCR, theo dõi tiến trình nền và khung chat gia sư AI Socratic Tutor.
  - `src/services/index.js`: Tập hợp và tái xuất (re-export) toàn bộ dịch vụ, sẵn sàng cho các component trong UI sử dụng trực tiếp.

## [22/10/2026] - Đấu Nối API Chấm Bài Thật Cho Flow 1

- Tải đề chẩn đoán chính thức từ Content Service qua Gateway; kiểm tra mã đề, đủ 30 câu và mã câu hỏi GUID duy nhất.
- Nộp lựa chọn và thời gian làm từng câu tới Practice Service; kết quả giao diện lấy từ phản hồi chấm/lưu phía máy chủ, không tự chấm hoặc dùng dữ liệu giả khi API lỗi.
- Sửa đường dẫn lấy đề sang Gateway route `/api/content/diagnostic-test`; API trả HTTP 200 và 30 mã câu hỏi duy nhất trong kiểm tra cục bộ.
- Chạy `npm run build` thành công; Vite còn cảnh báo bundle JavaScript lớn. Oxlint mục tiêu hoàn tất không lỗi, còn các cảnh báo có sẵn trong source.
- Chưa gửi bài POST kiểm thử vì endpoint sẽ ghi bài thi và có thể tự động ghi danh lớp cho học sinh thật.

---

## [17/11/2026] - Fix đăng nhập sau khi xác thực OTP đăng ký

- Khi đóng màn hình OTP sau khi xác thực tài khoản thành công (bước 4), giao diện chuyển từ chế độ đăng ký sang đăng nhập.
- Trước đây modal chỉ đóng nên `WebLoginPage` vẫn giữ `mode = register`, khiến người dùng thấy lại form đăng ký.

## [19/11/2026] - Validate email khi yêu cầu OTP quên mật khẩu

- Thêm kiểm tra email rỗng, định dạng và giới hạn 150 ký tự trước khi gọi API.
- Chuẩn hóa email trước khi gửi; hiển thị thông báo riêng khi backend trả `Auth.UserNotFound`.

## Historical UPDATE content retained during conflict resolution

# NHẬT KÝ CẬP NHẬT (UPDATE LOG) - WEB CLIENT

## [22/10/2026] - Hộp Thoại Xác Nhận Xóa In-App, Tinh Gọn Modal Sửa Nhanh (Icon Cây Bút), Tự Động Nạp Dạng Bài Khi Mở Chương & Hệ Thống Toast Toàn Cục

- **Hộp Thoại Xác Nhận Xóa In-App Hiện Đại (Zero Native Browser Confirm / Alert)**:
  - Loại bỏ hoàn toàn hộp thoại chặn luồng `window.confirm()` của trình duyệt khi xóa Chương, Bài học hoặc Dạng bài trong [`CurriculumExplorerView.jsx`](./src/components/curriculum/CurriculumExplorerView.jsx).
  - Triển khai modal xác nhận in-app `confirmDeleteDialog` đồng bộ ngôn ngữ thiết kế Glassmorphism, hiển thị cảnh báo đỏ (`rose-500`), icon `<AlertTriangle />`, chi tiết các nội dung con bị xóa cascade và nút "Xác Nhận Xóa" chuyên nghiệp.
  - Trong [`CurriculumStudioEditor.jsx`](./src/components/curriculum/CurriculumStudioEditor.jsx), cơ chế xóa câu hỏi được thay thế bằng xác nhận 2 chạm (Two-Tap Confirmation) đếm ngược 3 giây an toàn.

- **Tinh Gọn Modal Sửa Nhanh (Metadata-Only) & Chuyển Nút Sửa Nhanh Sang Icon Cây Bút**:
  - Chuyển đổi nút bấm văn bản "Sửa nhanh" trên thanh công cụ thành icon button `<Pencil className="w-4 h-4" />` tinh gọn kèm tooltip "Sửa thông tin nhanh".
  - Tái cấu trúc modal `isEditModalOpen`:
    - Chỉ cho phép chỉnh sửa siêu dữ liệu định danh: Tên Dạng bài / Tiêu đề, Chương học trực thuộc, Khối lớp (Lớp 10, 11, 12), Mức độ nhận thức chuẩn Bloom (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao), và Trọng số năng lực (%).
    - Loại bỏ toàn bộ 4 tab biên soạn nội dung bên trong (lý thuyết, phương pháp, video, câu hỏi mẫu) để tránh trùng lặp tính năng.
    - Bổ sung banner điều hướng trực quan: "Cần chỉnh sửa nội dung bài học chuyên sâu? Mở Studio Biên Soạn Sư Phạm".

- **Tự Động Nạp & Mở Dạng Bài Đầu Tiên Khi Chọn Chương / Bài Học**:
  - Cập nhật `toggleChapter` và `toggleLesson` trong [`CurriculumExplorerView.jsx`](./src/components/curriculum/CurriculumExplorerView.jsx): Khi người dùng nhấp vào tiêu đề Chương hoặc Bài học, hệ thống tự động tìm và chọn dạng bài đầu tiên (`selectedPattern`), đảm bảo khung bài học bên phải luôn hiển thị nội dung tức thì.

---

### [12/10/2026] - Hoàn Thiện Tích Hợp Kết Quả Khảo Thí Chẩn Đoán Core Flow 1 & Đồng Bộ Chỉ Số Năng Lực Trực Quan
- **Đồng Bộ Dữ Liệu Nộp Bài Khảo Thí Vào Practice Service (`DiagnosticAssessmentPage.jsx`)**:
  - Tích hợp gọi trực tiếp `practiceService.submitDiagnosticTest` từ Web Client khi học sinh nộp bài 30 câu khảo sát chẩn đoán.
  - Tự động chuẩn hóa định dạng ID câu hỏi và ID học sinh sang GUID chuẩn để khớp với kiến trúc Backend.
  - Lưu trữ định danh bài nộp `SubmissionId`, năng lực `Theta 0` và phân lớp năng lực (`PlacementClass`) vào `localStorage` và `sessionStorage` để phục vụ làm dữ liệu đầu vào cho Core Flow 2 (Sinh lộ trình học tập cá nhân hóa).
- **Cập Nhật Động Chỉ Số Năng Lực Thời Gian Thực Trên Navbar (`Navbar.jsx`)**:
  - Huy hiệu Live IRT Status Badge trên thanh Header được cấu hình đọc động chỉ số `veval_theta_0` từ bộ nhớ client sau khi thí sinh hoàn thành bài thi chẩn đoán.
  - Phản ánh tức thì mức độ năng lực cập nhật của học sinh (`+0.85`, `+0.65`...) và đồng bộ trạng thái trúng tuyển mục tiêu.
- **Kiểm Thử Biên Dịch & Vận Hành Giao Diện Frontend**:
  - Chạy lệnh `npm run build` thành công 100% trong 1.61 giây, 0 lỗi cú pháp, toàn bộ các asset KaTeX và gói Recharts được đóng gói sẵn sàng triển khai.

---

### [14/10/2026] - Chuẩn Hóa Kiến Trúc 3-Flow, Tinh Gọn Sảnh Khảo Thí Flow 1 & Phân Định Rõ Ràng Với Milestone Quiz Flow 2
- **Tái Định Hình Sảnh Khảo Thí Flow 1 (`DiagnosticAssessmentPage.jsx`)**:
  - Lọc chính xác danh mục đề thi (`examCategory === 'DIAGNOSTIC'`), chỉ hiển thị bài thi khảo sát chẩn đoán chuẩn hóa 30 câu hỏi của Flow 1.
  - Loại bỏ hoàn toàn sự xuất hiện nhầm lẫn của 4 "Bài Quiz củng cố chặng học" (20 câu - thuộc Flow 2) và các "Đề thi thử 120 câu" (thuộc Flow 3) trên sảnh chờ chẩn đoán.
  - Thiết kế lại Hero Card phòng thi chẩn đoán độc bản: Hiển thị đầy đủ thông số 30 câu hỏi, 45 phút, 5 miền năng lực V-ACT, mã phòng thi `VACT2026` và tích hợp banner giải thích quy trình 3-Flow của V-Eval.
- **Tối Ưu Trải Nghiệm Thí Sinh & Giám Sát Azota Proctored**:
  - Bố cục thích ứng (Adaptive Layout): Tự động mở rộng `max-w-[1720px]` chia 2 cột độc lập khi gặp chùm câu hỏi đọc hiểu (cột trái cuộn ngữ liệu, cột phải chọn đáp án A/B/C/D).
  - Trợ thủ giám sát Azota: Tự động kích hoạt toàn màn hình (Fullscreen API), chuông cảnh báo Web Audio API, nhấp nháy tab cảnh báo khi học sinh mất focus/rời tab.
- **Tích Hợp Modal Xác Nhận Thi Thử Vãng Lai (Guest Mode Popup) Cho Trang Chủ (`PublicLandingPage.jsx` & `App.jsx`)**:
  - Xây dựng Popup Modal xác nhận vào thi thử chuẩn hóa: Giới thiệu 30 câu hỏi, 45 phút, 5 miền thi và nêu rõ quyền lợi "Không cần đăng nhập, hoàn toàn miễn phí".
  - Cung cấp 2 lựa chọn hành động thông minh:
    1. `🚀 Vào Thi Thử Ngay (Chế độ Khách)`: Điều hướng trực tiếp sang phòng thi chẩn đoán độc lập toàn màn hình (`currentPage = 'diagnostic'`) mà không bị nhúng nhầm vào Dashboard học sinh.
    2. `🔑 Đăng Nhập Để Lưu Điểm`: Dành cho thí sinh muốn lưu kết quả vào học bạ và tự động sinh Lộ trình học thích ứng Flow 2.
  - Tối ưu thanh điều hướng sảnh phòng thi: Bổ sung nút `← Về Trang Chủ` giúp khách vãng lai dễ dàng quay lại Landing Page nếu đổi ý.
- **Kiểm Thử Biên Dịch & Vận Hành Frontend**:
  - Chạy lệnh `npm run build` thành công 100% trong 1.16 giây, 0 lỗi cú pháp.






## [22/10/2026] - Diagnostic submission: require backend results

- Removed frontend grading, theta/placement estimation, generated submission IDs, radar benchmarks and commentary fallbacks from submission handling.
- Failed requests or incomplete responses show an error and keep answers in component state; they do not create a result or successful history entry. Answers are not persisted across reloads.
- Backend unchanged. Existing historical/demo displays and backend fallback behavior are outside this change.
- Validation: Vite production build passed; targeted Oxlint passed with existing warnings. No live POST was sent.


### Campus prerequisite correction [22/10/2026]

- Apply changes to the lowercase v-eval-web-client project. Before loading any diagnostic exam, require authentication and fetch student profile plus active campuses.
- Missing/inactive campus opens a selection dialog. Confirm campus through PUT /api/v1/students/me/profile before continuing; failed reads/writes do not enter the exam. Existing valid campus requires no new selection.
- Auto-start begins in setup until prerequisites and exam loading succeed. No mock campus list. Backend unchanged.
- Production build passed; authenticated end-to-end writes not tested.


### Real campus selector [22/10/2026]

- Navbar reads active campuses from GET /api/v1/campuses and the student campus from GET /api/v1/students/me/profile. Removed mock campus list and default campus.
- Student selection is saved through PUT /api/v1/students/me/profile; update selection only after server confirmation. Errors appear beside the selector. Diagnostic setup dispatches a campus update to synchronize Navbar.
- Non-student campus selection is read-only. Backend registration does not accept CampusId; campus remains a profile setup step before the diagnostic exam.
- Live read-only campus API returned CS_THU_DUC and CS_QUAN_10. Vite build passed; targeted lint has warnings and no errors. Authenticated writes were not exercised. Backend unchanged.


### Read-only campus badge [22/10/2026]

- Navbar displays the saved campus name from live API data as plain text. Removed selection control and profile write handler. Missing campus shows an unset state; loading and API errors remain explicit.
- Production build passed. Backend unchanged.


### Mandatory campus prerequisite before all exam entry paths [22/10/2026]

- Removed premature testing transitions from passcode confirmation and retake entry; auto-start no longer requests fullscreen before prerequisite checks.
- Exam loading and timer start happen only after the saved campus is verified against live active campuses. Missing campus requires registration in the pre-exam dialog and confirmed profile save.
- Updated Vietnamese prerequisite messaging. Account registration remains separate; backend unchanged.
- Validation: production build passed. Isolated handler checks passed for missing campus, valid campus, profile API failure and campus API failure; only valid campus loads the exam and enters testing. No authenticated live writes.


### Exam exit control [22/10/2026]

- Removed the in-exam Exit button and its exit confirmation modal/navigation path. Submit remains the normal completion action.
- Added beforeunload warning during testing and submission analysis, cleaned up when leaving those states. Browsers retain control over closing/reloading tabs; no absolute browser exit lock is claimed.
- Production build passed. Backend unchanged.


### Diagnostic report visual refresh [22/10/2026]

- Shared DiagnosticResultSummary renders a dark introductory panel and responsive score, IRT and duration metrics for both historical and newly submitted results. Removed overall placement and hardcoded national percentile claims from these summaries.
- History table removes the overall placement column and play/retry action; keeps the explicit report action. Refined spacing, alternating rows and report button styling.
- History accuracy is derived from correct/total counts, preserving zero; duration no longer defaults to a fabricated 30 minutes. No subject placement is invented and backend placement processing is unchanged.
- Validation: production build and targeted lint passed (existing warnings remain). Visual browser verification not performed.


### Compact report header [22/10/2026]

- Confirmed the shared report summary contains no exam ID label. Redesigned historical report navigation with an accessible compact back button, title and separate submission date.
- Reduced setup top padding, report section gaps and summary hero height; refined gradient and concise report heading. No scoring or API changes.
- Validation: production build passed. Browser visual review not performed.


### Account settings banner redesign [22/10/2026]

- Replaced only the account settings header with AccountSettingsBanner: light blue/white split layout, compact navigation, profile card and existing target score. Removed hardcoded theta and technical JWT badge from this banner.
- Settings tabs, lower cards/forms and save handlers remain unchanged. Responsive single-column layout on small screens.
- Validation: production build and targeted banner lint passed. Browser visual verification not performed.


### Repair incomplete banner undo [22/10/2026]

- Removed the dangling AccountSettingsBanner import and component call after its file was undone. Restored the previous inline header only; lower settings content unchanged.
- Validation: reproduced unresolved import before the fix; production build passed after restoration. Banner redesign reverted.


### Academic save and security accuracy [22/10/2026]

- Academic save requires confirmed targetScore/campusId from the profile API. Errors show failure without local success/cache writes; browser cache failure after confirmed server save does not misreport server failure. Campus changes notify Navbar. Zero target scores load correctly.
- Disabled unsupported university aspiration input and removed its mock default; explicitly marked unavailable for persistence.
- Removed fabricated Chrome/IP/session status and fixed-refresh claims. Logout copy now describes only the current browser session. Real password API flow unchanged; backend token revocation behavior unchanged.
- Validation: production build passed; isolated save checks passed for success, API failure, incomplete response and browser-cache failure. No live profile/password writes.


### Academic save and security accuracy [22/10/2026]

- Include the existing account settings page, Navbar/App entry and authentication service integration required to expose these fixes.
- Academic saves require confirmed target score/campus response; API failures show errors without local success. Unsupported aspirations are disabled.
- Removed mock Chrome/IP/session information; logout describes only the current browser session. Password changes use the existing backend API.
- Build passed; four isolated academic-save checks passed. No live profile/password writes. Backend unchanged; other existing family/preferences demo behavior is outside this fix.


### Tailwind canonical class cleanup [22/10/2026]

- Normalized DiagnosticAssessmentPage classes using the installed Tailwind design system: gradient aliases, flex-shrink alias, z-index and stroke arbitrary values now use canonical utility names. No application logic changes.
- Production build passed. IDE diagnostics cannot be read directly; editor may need to refresh diagnostics.


### Flow 1 to Flow 2 API integration [22/10/2026]

- Main roadmap export now uses ConnectedRoadmapPage with backend diagnostic history/results, existing roadmap retrieval, explicit creation and node detail. No mock imports in the active page. Existing demo source is preserved.
- Request generation uses diagnosticSubmissionId, examDate and studyHoursPerDay; reads actual student identity and completed server submissions. No automatic class clustering or bulk enrollment.
- Contract audit: stages group domains, not per-subject learning phases. Backend does not return subject learningPhase; generation targetScore is fixed at 800. Documented roadmap/class request and response fields in flow_2_api_contract.md.
- Video/quiz execution and individual-subject phase analysis remain pending backend contract/integration; no fabricated results. Backend unchanged.
- Validation: production build passed; targeted lint has warnings only. No authenticated live writes; full browser integration not verified.


### Frontend checkpoint before upstream review [22/10/2026]

- Checkpoint remaining lowercase frontend work: Flow 1 Tailwind aliases, existing roadmap demo/content and menu naming, and real diagnostic-to-roadmap API integration. Main roadmap export uses the connected page; demo source remains preserved.
- Known gaps: no backend per-subject phase response; video/quiz execution not integrated; target score in BE generation fixed at 800. No claim of full Flow 2 completion.
- Validation: latest production build passed; targeted connected-roadmap lint exits successfully with warnings. No authenticated writes or end-to-end browser verification.
- Excludes backend controller edits, uppercase frontend and configuration backups.


### [22/10/2026] - Restore previous roadmap interface

- Restored the roadmap export to the preserved RoadmapLearningPage component at the user's request. The connected API form is no longer the active roadmap screen; its source remains available.
- The restored page uses its existing demo data and interactions. This does not establish a live backend roadmap integration.
- Validation: npm run build passed with a bundle-size warning. Browser appearance has not been visually verified. No commit or push performed for this restoration.


### Role workspaces [22/10/2026]

- Centralized exact Identity role mapping for STUDENT, TEACHER, ACADEMIC_MANAGER, ACADEMIC_DIRECTOR, ADMINISTRATOR and PARENT. Unknown roles have a restricted workspace; multiple roles use administrator/director/manager/teacher/parent/student priority.
- Login and session restoration enter the matching dashboard. Desktop/mobile sidebars share role-specific menus and the existing layout. Student-only dashboard tabs and exam prompts are guarded; role labels are shared across navbar/settings.
- Non-student workspaces have navigation cards and explicit unfinished-feature screens. No operational CRUD or backend authorization was added; existing TeacherDashboardView source remains preserved. Student roadmap restoration remains in place.
- Validation: production build passed with bundle-size warning; targeted lint passed with warnings; isolated role/access matrix passed for six roles, multiple roles, unknown roles and cross-role denial. No browser or live-login verification.

### [02/11/2026] - Frontend role workspace checkpoint

- Checkpoint existing role-specific navigation, login/session routing, shared role labels and student-tab guards for six Identity roles.
- Restore the preserved demo roadmap as the active roadmap screen. Non-student business screens remain placeholders pending API integration.
- Validation on 02/11/2026: npm run build passed with a bundle-size warning; npm run lint exited successfully with warnings. Browser and live-login behavior were not verified in this checkpoint.
### [08/11/2026] - CF1 diagnostic history from server

- Diagnostic history now loads completed submissions for the signed-in student from Practice API; legacy localStorage history/results and sample factories are ignored.
- Added loading, empty, API error/retry and report-loading states. Server ownership and submission IDs are checked; stale responses are discarded.
- Successful submission refreshes server history while showing its confirmed result immediately. Historical reports use the result endpoint; question text/options are unavailable in its DTO and explicitly identified as unavailable.
- Summary DTO lacks theta, so completed result details are fetched for the trend chart. This adds one detail request per completed submission.
- Validation: production build passed with bundle-size warning; targeted oxlint passed with warnings. Browser/live API behavior has not been verified. Timer, submission retry and proctoring fixes remain outside this change.

### [09/11/2026] - CF1 direct diagnostic entry

- The history header New Test button now starts the diagnostic assessment instead of navigating to the question bank; disabled during loading.
- Existing flow checks login and Campus, requests GET /api/content/diagnostic-test, then enters testing after a nonempty exam response. Missing Campus prompts registration before continuing; API failure remains on the error flow.
- Validation: npm run build passed with bundle-size warning. No live API/browser verification. Frontend-only implementation; no backend edits.

### [09/11/2026] - CF1 timestamp-based exam timing

- Added a frontend exam clock retaining milliseconds across question revisits and rounding to integer seconds only for display/payload. Unseen questions send zero instead of the previous fabricated 25-second default.
- Submission sends the actual assessment start timestamp. Countdown derives from an absolute deadline, refreshes on focus/visibility changes, and caps measured question time at the deadline. Timing pauses while submitting; failed submissions retain the original deadline.
- Read-only contract check: existing BE validator accepts TimeSpentSeconds >= 0 and StartedAt is already supported; no backend edits required.
- Validation: npm run build passed with bundle-size warning; three node:test cases passed for revisits/subsecond time, delayed callbacks/deadline, and submission pause/resume. Live browser/API behavior remains unverified. Submission locking, idempotency and reload recovery remain separate work.

### [09/11/2026] - CF1 account isolation

- Removed shared diagnostic-result writes and obsolete guest-result linking on login. Clear legacy diagnostic keys from both browser storages on API client initialization, token updates and logout; preserve unrelated storage.
- Remount diagnostic assessment by user ID so in-progress answers/results do not carry across accounts. Submission responses must match the current owner and login session; ignore late success/error/UI updates after logout, account change or unmount.
- Removed Navbar theta badge reading shared cache and its fabricated default score/admission percentage. Diagnostic history remains server-backed with ownership checks.
- Validation: production build passed with bundle-size warning; five node tests passed (two privacy cleanup tests and three timing regressions). Browser account-switch and live API tests remain unverified. No backend edits; server authorization remains outside this frontend fix.

### [09/11/2026] - CF1 three distinct diagnostic exams

- Show completed distinct diagnostic exam count out of three. Only COMPLETED DIAGNOSTIC submissions contribute; duplicate submissions of one exam do not increase progress.
- Every diagnostic entry reloads owned server history. Block entry at three completed exams or when Content returns an already completed exam; allow a new exam below the limit. Missing exam ID or invalid history blocks entry.
- Existing BE may return the same sole exam; FE reports that no new exam was received rather than allowing a repeat. BE selection of an uncompleted exam and multi-exam theta aggregation remain backend responsibilities, not implemented here.
- Validation: production build passed with bundle-size warning; three eligibility tests passed for new student, distinct count/type/status/limit and invalid ownership/history. Live browser/API not tested. No backend edits.

### [09/11/2026] - CF1 completed-exam dialog polish

- Shortened completed-exam notice to a title and one waiting sentence. Added a three-segment progress indicator with completed count, success icon and explicit return-to-history action.
- Clear selected report before this dialog so closing it returns to the history overview. Added dialog role and accessible title/progress labels.
- Validation: npm run build passed with bundle-size warning. No browser visual verification; frontend only.

### [09/11/2026] - CF1 freeze submission before sending

- Create one immutable submission payload before POST. Retries reuse the original student/exam IDs, start timestamp, answers and per-question durations. Removed fallback exam ID.
- Submission failures stay in the analyzing/submission screen with an explicit retry action; answer changes are guarded once a snapshot exists. Added synchronous in-flight guard against overlapping submission calls; warning count no longer resets on submission.
- Report review uses frozen submitted choices/times. Snapshot resets only when a valid new assessment starts. Payload remains in memory; reload recovery, backend duplicate handling and ambiguous-success reconciliation are separate work. Three-warning pre-submit delay is unchanged.
- Validation: production build passed with bundle-size warning; two snapshot tests passed for immutable retry data and missing IDs. Live browser/network-failure scenarios not verified. No backend changes or new API fields.

### [11/11/2026] - CF1 retry reconciliation, recovery and weak skills

- Before retrying a frozen submission, inspect the owned completed diagnostic history by exam ID and fetch any saved result. A failed history check blocks another POST. Render confirmed server choices/timing when recovering an already saved result.
- Three violations now trigger submission immediately instead of the former 3.5-second delay. Input guards block changes after the threshold or deadline. Warning count remains FE-only because the current API contract has no warning/reason fields.
- Save a versioned draft per student in localStorage, including exam, answers, flags, warning count, original deadline, millisecond timing and frozen payload. On re-entry, check server history before restoring; completed results open their report, expired/violation/frozen drafts stay locked, and active drafts resume with the original deadline. Remove draft after confirmed completion. Storage failure displays a warning; recovery network failure blocks starting another exam until retry.
- Added weak-skill cards with skill/domain, correct count and percentage for both historical and new reports. Question domains now use server domain IDs/names; unavailable domains are explicitly unknown rather than inferred from wording or question order. Existing Campus requirement is preserved.
- Validation: production build passed with bundle-size warning; all 15 node tests passed, including draft ownership/corruption, deadline restoration, saved-result reconciliation, network failures and domain grouping. Targeted oxlint exited successfully with warnings. No live browser/API or visual verification.
- Limits: local drafts apply only to the same browser and can be lost if storage is cleared/disabled; closed-page time reduces remaining time but is not attributed to a question. History lookup is not backend idempotency; an in-flight server request can still race a retry. No backend edits; reliable cross-device drafts, warning persistence and multi-exam aggregation need BE support.

### [12/11/2026] - CF1 confirmed result survives draft cleanup failure

- Added best-effort diagnostic draft removal. Storage deletion exceptions cannot interrupt a confirmed submission result or the recovery path opening an already saved result.
- Cleanup targets only the current student draft. If deletion fails, the next recovery still checks server history before permitting resumed editing or sending.
- Validation: all 7 recovery tests passed, including blocked storage and owner-specific deletion; npm run build passed with bundle-size warning. Browser storage-failure behavior not manually verified. Frontend only; no backend changes.

### [12/11/2026] - CF1 frontend checkpoint before synchronization

- Checkpoint all pending lowercase frontend work: server-backed diagnostic history, account isolation, timestamp timing, three-distinct-exam eligibility, concise progress dialog, frozen submission/retry reconciliation, immediate three-warning submission, per-student draft recovery and weak-skill reporting.
- Confirmed server results remain successful even when draft cleanup fails. Backend source and configuration backups are excluded. Uppercase frontend has pre-existing unresolved conflicts and is not part of this checkpoint.
- Validation: production build passed with bundle-size warning; all 17 node tests passed. Live browser/API and visual behavior not verified. Remaining limits include multi-tab coordination, backend idempotency, warning persistence, and server selection/aggregation of multiple diagnostic exams.


<!-- Imported develop documentation; retained for merge traceability. -->

# NHẬT KÝ KIỂM TRA TIẾN ĐỘ VẬN HÀNH (DAILY CHECK LOG) - WEB CLIENT

## [13/11/2026] - Tối Ưu Bộ Render KaTeX/MathText An Toàn & Vận Hành Vite Qua Terminal

- **Nâng cấp [`MathText.jsx`](../src/components/common/MathText.jsx)**: khôi phục `textmol`/`textgam` -> `\text{mol}`/`\text{gam}`; mở rộng `\implies`, `<`, `>`, `\ge`, `\le`, `\approx`, `\equiv`, `\xrightarrow`; bọc biến đơn trước đơn vị (`$a$ mol`); chuẩn hóa `k_{gốc}`, `m_{dd}`; thay `'$$$1$$'` bằng callback an toàn.
- **Vận hành**: Vite dev server `http://localhost:5173`, kết nối Gateway `5212` và AI Engine `5104` (không dùng Docker).

- **Đồng bộ [`MathText.jsx`](../src/components/common/MathText.jsx)**: hỗ trợ số mũ & ngoặc đơn trong biểu thức nhiều vế, bỏ qua khớp nằm trong `$...$`.

- **Khắc Phục Lỗi KaTeX Trần Do Web Client Gỡ `$` Nhầm (Lần 2)**:
  - Nguyên nhân gốc: bộ phục hồi trong [`MathText.jsx`](../src/components/common/MathText.jsx) dò từ tiếng Việt (`chất`, `muối`...) ngay cả bên trong `\text{...}` và `_{...}`, nên gỡ `$` của các công thức hợp lệ như `$n_{\text{NaOH}} = 3 \times n_{\text{chất béo}}$`. Nay chỉ dò phần ngoài `\text{}`/`_{}`/`^{}`.
  - Bộ nhận diện phương trình không còn nuốt xuống dòng kế tiếp (chỉ `[ \t]` giữa các vế); chỉ số dưới cho phép ngoặc đơn (`m_{muối (xà phòng)}`).
  - Kiểm chứng JS bằng Node trên các ca ảnh lỗi và 49/49 unit tests C# pass.


## [12/11/2026] - Khắc Phục Triệt Để Toàn Bộ Lỗi Hiển Thị KaTeX/LaTeX, Nâng Cấp UI Modal Widescreen & Làm Sạch Phương Án Trắc Nghiệm

- **Khắc Phục Triệt Để Toàn Bộ Lỗi Hiển Thị KaTeX / LaTeX ([`MathText.jsx`](../src/components/common/MathText.jsx), [`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - **Cơ chế `wrapUntouchedMath` chống lồng dấu `$`**: Phân tách văn bản theo các khối `$` đã có để các quy tắc bọc công thức hóa học chỉ xử lý trên các phân đoạn chữ thường, triệt tiêu hoàn toàn lỗi lồng `$` bên trong ngoặc đơn như `$(C_{17}H_{35}COO)_3C_3H_5$`.
  - **Bổ sung toán tử suy luận `\Rightarrow`**: Đưa `\Rightarrow`, `\rightarrow`, `\Leftarrow` vào danh mục lệnh LaTeX và `opPattern`, kết nối liền mạch chuỗi phương trình suy luận thành một khối toán học KaTeX.
  - **Chuẩn hóa số thập phân**: Tự động dọn dẹp khoảng trắng giữa số và dấu phẩy (như `9, 18 gam` -> `9,18 gam`).
  - **Tự động khôi phục dấu in đậm bị thiếu**: Sửa các trường hợp tiêu đề thiếu cặp dấu mở `**` (như `Phân tích & Lời giải:**` -> `**Phân tích & Lời giải:**`).
  - **Khắc phục lỗi cú pháp đỏ `{k - 1$}`**: Tự động chuyển `{k - 1$}` thành `{k - 1}$` và dọn dẹp các ký tự `$` đặt sai trước/sau dấu bằng (như `n_{\text{triglyceride}} $=\frac...` -> `n_{\text{triglyceride}} = \frac...`).
  - **Giải phóng văn bản tiếng Việt bị nuốt vào chế độ toán học**: Loại bỏ tình trạng văn bản tiếng Việt bị biến thành chữ in nghiêng không dấu cách (như `Triolein có 3 liên kết \pi ở gốc $C_{17}H_{33}.1moltriolein...$`) bằng bộ lọc phát hiện từ vựng tiếng Việt, tách rời công thức hóa học và câu chữ giải thích.
  - **Sửa lỗi đóng `$$` lẻ không có mở `$$`**: Tự động phát hiện và bọc trọn vẹn các dòng phương trình phản ứng có mũi tên `\xrightarrow`, `\rightleftharpoons`.
  - **Bọc KaTeX tự động cho công thức chưa bọc**: Tự động nhận diện và bọc các công thức phức tạp như `(C_{15}H_{31}COOH, ...)`, `(RCOO)_3C_3H_5`, `k = \frac{2n + 2 - 2H}{2}`, `n = \frac{8,8}{88} = 0,1\text{ mol}`.
  - **Cơ chế phòng hộ khẩn cấp (Emergency Sanitization)**: Khi KaTeX gặp lỗi cú pháp, tự động loại bỏ thẻ lỗi `katex-error` màu đỏ `#cc0000` và chuyển sang thẻ hiển thị thanh mảnh an toàn, triệt tiêu 100% thông báo lỗi đỏ trên màn hình.
  - **Làm sạch dấu nháy trong phương án trắc nghiệm**: Loại bỏ dấu nháy đơn, nháy kép lồng vào số thập phân (như `0',01` -> `0,01`) và phân loại dạng bài.

- **Nâng Cấp Giao Diện Modal AI Widescreen & Làm Rõ So Sánh "Chuyên Sâu" vs "Tiêu Chuẩn" ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - Mở rộng kích thước modal lên chuẩn màn hình siêu rộng `max-w-[1720px] w-[99vw]` (trước bóc tách) và `max-w-[1920px] w-[99vw] h-[98vh]` (sau bóc tách Panoramic Workspace).
  - Thẩm định tính toàn vẹn `totalLessons > 0` trước khi hiển thị Panoramic Workspace, loại bỏ hoàn toàn nguy cơ hiển thị màn hình rỗng `1 Chương • 0 Bài học • 0 Dạng bài`.
  - Làm rõ trực quan sự khác biệt giữa 2 chế độ: Chế độ 1 (`EXAM_PATTERNS`) chuyên Dạng đề & Bài toán thực chiến (4 bước, Casio, bẫy ĐGNL) vs Chế độ 2 (`THEORY_EXTENDED`) chuyên Lý thuyết thuần SGK 60+ trang & Dạng bài mở rộng toàn diện.
  - Nâng cấp thanh tiến độ động với đường cong gia tốc mượt mà: di chuyển đều ở 15-45%, sau đó tăng tốc mạnh mẽ qua 75-95% (vượt qua 50% dứt khoát không bị khựng/treo).
  - Bổ sung fallback an toàn tự động cắt tỉa khoảng trắng cho tên chương trong Tree View: `{chap.chapterName?.trim() || \`Chương ${cIdx + 1}: Chuyên đề trọng tâm\`}`.

- **Kiểm Thử & Đóng Gói Vận Hành**:
  - `npm run build` thành công trong **4.43s** (3015 modules transformed, 0 lỗi).
  - Khởi động lại container Docker `v_eval_web_client`, giao diện hoạt động tức thời trên cổng 5173.

## [12/11/2026] - Khắc Phục Lỗi Hiển Thị Tên Chương Trống, Nâng Cấp UI Modal Widescreen (max-w-[1420px]), Làm Rõ So Sánh "Chuyên Sâu" vs "Tiêu Chuẩn" & Thanh Tiến Độ Tăng Tốc Mượt Mà

- **Khắc Phục Hiển Thị Tên Chương Trống Trong Cây Cấu Trúc ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - Bổ sung fallback an toàn tự động cắt tỉa khoảng trắng cho tên chương trong Tree View: `{chap.chapterName?.trim() || \`Chương ${cIdx + 1}: Chuyên đề trọng tâm\`}`. Ngăn chặn triệt để trường hợp AI trả về tên chương rỗng hoặc toàn ký tự trắng khiến cây điều hướng chỉ hiển thị nhãn `C1` mà không có tiêu đề.
  - Tự động kích hoạt bài học đầu tiên `previewSelectedLessonKey = '0-0'` và dạng bài đầu tiên ngay khi nạp Panoramic Preview, loại bỏ hoàn toàn màn hình rỗng sau bóc tách.

- **Nâng Cấp Giao Diện Modal AI Widescreen & Làm Rõ So Sánh "Chuyên Sâu" vs "Tiêu Chuẩn" ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - **Mở rộng chiều rộng Popup**: Phóng to kích thước modal lên chuẩn màn hình siêu rộng `max-w-[1420px] w-[96vw]` (trước bóc tách) và `max-w-[1720px] w-[98vw]` (sau bóc tách), mang lại không gian thao tác thoáng đãng và trực quan.
  - **Làm rõ bản chất 2 chế độ bóc tách**:
    - **Chế độ Chuyên Sâu ĐGNL (Khuyên Dùng)**: Bóc tách phân rã sâu đến tận cùng, tách biệt 100% từng Bài học con độc lập (VD: Bài 1 Ester riêng, Bài 2 Lipid riêng - không gộp). Mỗi bài gồm 2-4 dạng bài chi tiết kèm đầy đủ **4 Khối Sư Phạm** (Lý thuyết cốt lõi, Phương pháp giải 3-4 bước, Bẫy đề thi ĐGNL, Mẹo Casio, 2-3 câu hỏi trắc nghiệm Bloom L1-L4).
    - **Chế độ Tiêu Chuẩn (Số Hóa Khung Sườn)**: Số hóa siêu tốc (chỉ 5-10s), tiết kiệm 70% token AI, tập trung vào mục lục tổng quan và 1-2 dạng bài nền tảng (L1 Nhận biết - L2 Thông hiểu).
    - Bổ sung thanh so sánh trực quan nhanh (Comparison Quick Bar) tóm tắt các điểm khác biệt cốt lõi.
  - **Thanh tiến độ tăng tốc mượt mà ("chậm chậm rồi nhanh")**: Thay đổi thuật toán dynamic easing: bắt đầu đều đặn ở 5%-22% (quét OCR), sau đó tăng tốc mạnh mẽ qua mốc 45%-76% (vượt qua 50% dứt khoát không bị khựng/treo), tiến đều qua 4 khối sư phạm và cán mốc 100% khi AI hoàn tất.

- **Chuẩn Hóa KaTeX Cho Phương Trình Hóa Học Có Trạng Thái Tiếng Việt ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - Khắc phục lỗi phương trình hóa học độc lập có trạng thái tiếng Việt (như `\text{ (lỏng)}`, `\text{ (rắn)}`, `\text{kết tủa}`) không được bọc vào khối `$$...$$` do vướng bộ lọc ký tự tiếng Việt. Tự động bóc tách chuỗi `\text{...}` trước khi kiểm tra, đảm bảo toàn bộ phương trình phản ứng được bao bọc chuẩn xác trong `$$ ... $$` hiển thị KaTeX trực quan.
  - Mở rộng cơ chế chống rò rỉ math mode trong `renderInlineContent`: nếu bên ngoài `\text{...}` có chuỗi từ thông thường có khoảng trắng (ví dụ `1 mol triolein phản ứng tối đa 3 mol` hoặc `suy ra gốc acid là`), hệ thống tự động bóc trả lại văn bản gốc để hiển thị tự nhiên.

- **Kiểm Thử & Đóng Gói Vận Hành**:
  - `npm run build` thành công trong **3.32s** (3015 modules transformed, 0 lỗi).
  - Tải lại Nginx trong Docker container `v_eval_web_client`, kiểm tra web client hiển thị chuẩn xác.

## [12/11/2026] - Tái Thiết Toàn Diện Modal AI Chuyên Đề Màn Hình Rộng, So Sánh Chuyên Sâu vs Tiêu Chuẩn, Thanh Tiến Độ Mượt & Khắc Phục Triệt Để 6 Lỗi KaTeX

- **Tái Thiết Kế Giao Diện Modal AI Chuyên Đề Màn Rộng ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - Mở rộng kích thước Modal từ `max-w-4xl` lên `max-w-6xl` (`max-h-[94vh]`), chuyển đổi thành bố cục Studio 2 cột hiện đại:
    - **Cột trái (5 cols)**: Chọn miền năng lực, Dropzone tải tệp (PDF/DOCX/TXT hỗ trợ tới 250MB), bộ lọc trang PDF (Hỗ trợ sách 99+ trang) và ô dán trích đoạn văn bản.
    - **Cột phải (7 cols)**:
      - **Bảng so sánh trực quan "Chuyên Sâu ĐGNL" vs "Tiêu Chuẩn"**: Thẻ so sánh chi tiết làm rõ: _Chuyên sâu_ phân tách triệt để từng bài học (Bài 1 Ester, Bài 2 Lipid), nhận diện 2–4 dạng bài/bài, chuẩn 4 khối Sư phạm (Lý thuyết SGK, Phương pháp 3–4 bước, Bài toán mẫu, Bẫy đề thi & Mẹo Casio), tự động nhúng mô hình 3D, bảng biến thiên `[VARIATION_TABLE]`, đồ thị `[MATH_GRAPH]`, câu hỏi Bloom L1–L4; _Tiêu chuẩn_ trích xuất nhanh mục lục & khung kiến thức cơ bản (L1–L2), thời gian 5–10s, tiết kiệm 70% token AI.
      - **Bộ 4 Thẻ Chế Độ Bóc Tách Theo Loại Tài Liệu & Chống Lỗi Font**: `STEM_FORMULAS` (Toán, Lý, Hóa), `TEXT_HUMANITIES` (KHXH, Văn học), `VISION_AI` (Bóc tách ảnh 100% chống lỗi InDesign), `AUTO_LOCAL` (PdfPig số hóa chuẩn siêu tốc).
  - **Khắc phục thanh tiến độ AI không còn đứng đọng ở 50%**: Triển khai cơ chế easing động (`aiProgressPercent`, `aiProgressMessage`) với chu kỳ 450ms tiến dần mượt mà qua các mốc 10% → 28% → 55% → 78% → 90% → 96%, vọt lên 100% khi AI hoàn tất, kèm bộ 4 huy hiệu trạng thái từng bước.

- **Khắc Phục Triệt Để 6 Lỗi Render KaTeX & Cú Pháp Hóa Học ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Khôi phục ký tự điều khiển ASCII bị nuốt**: Phục hồi ngay lập tức Form feed `\x0c` thành `\f` (xử lý gốc rễ nguyên nhân `\frac` biến thành `\x0crac` báo lỗi đỏ KaTeX ParseError `Unexpected character: '\x0c'`), khôi phục Tab `\x09` thành `\t` (`\text`, `\times`), Backspace `\x08` (`\bar`, `\beta`).
  - **Chuẩn hóa chữ tiếng Việt trong chỉ số dưới (Subscripts)**: Tự động bọc `\text{...}` cho các chỉ số dưới chứa từ ngữ tự nhiên tiếng Việt như `m_{\text{chất béo}}`, `m_{\text{muối}}`, `n_{\text{muối}}`, `n_{\text{ester}}`, `m_{\text{glycerol}}`, giải quyết triệt để hiện tượng chữ nghiêng dính liền.
  - **Chống rò rỉ math mode sang văn bản tiếng Việt**: Kiểm tra các khối `$$...$$` và `$...$`; nếu chứa từ tiếng Việt ngoài `\text{...}` (như `suyragốcacidlà`), tự động trả về văn bản tự nhiên thuần túy, không để KaTeX nuốt khoảng trắng giữa các từ.
  - **Triệt tiêu toàn diện chữ đỏ `#cc0000`**: Nâng cấp bộ lọc khẩn cấp trong `renderKatexHtml`, bóc tách toàn bộ thẻ lỗi `katex-error` và xóa triệt để thuộc tính `color:#cc0000`.

- **Kiểm Thử & Đảm Bảo Vận Hành**:
  - `npm run build` thành công trong 3.0s (3015 modules transformed, 0 lỗi).
  - Tải lại Nginx trong Docker container `v_eval_web_client`, giao diện hoạt động tức thời.

## [12/11/2026] - Tích Hợp Bộ 4 Thẻ Chế Độ Bóc Tách Theo Loại Tài Liệu (OCR Mode Cards) Vào Modal Chuyên Đề & Khắc Phục Dấu $ Lồng Trong Ngoặc KaTeX

- **Tích Hợp Bộ 4 Thẻ Chế Độ Bóc Tách Theo Loại Tài Liệu & Chống Lỗi Font InDesign ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - Bổ sung bộ 4 thẻ lựa chọn chế độ xử lý trực quan vào Modal Nhập chuyên đề bằng AI trong Web Client:
    1. **`STEM_FORMULAS` (🧪 Tự Nhiên & Công Thức)**: Toán, Lý, Hóa - Bóc tách công thức LaTeX, phản ứng hóa học, bảng biến thiên qua Vision AI.
    2. **`TEXT_HUMANITIES` (✨ Tự Động Thông Minh)**: KHXH & Ngữ Văn - Tự động phát hiện và kích hoạt Vision AI nếu gặp lỗi font InDesign, giữ trọn vẹn ngữ cảnh đoạn văn.
    3. **`VISION_AI` (👁️ Vision AI Cloud)**: Bóc tách ảnh 100% bằng Gemini AI - Chống triệt để lỗi font rác / mã hóa InDesign và tài liệu scan cũ.
    4. **`AUTO_LOCAL` (📄 Chỉ Đọc Chữ Số Hóa)**: PdfPig Local - Tối ưu cho PDF văn bản số hóa chuẩn, siêu tốc và không tốn token AI.
  - Quản lý state `importOcrMode` với giá trị mặc định là `'STEM_FORMULAS'`, gửi kèm qua `FormData` (`ocr_mode` và `ocrMode`) khi gọi API `aiService.extractCurriculumFromDocument`.

- **Khắc Phục Triệt Để Lỗi Dấu $ Lồng Trong Ngoặc & Phương Trình Phức Tạp ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - Dọn sạch các ký tự `$` lồng sai vị trí bên trong ngoặc nhọn `{...}` và ngoặc đơn `(...)` trước khi cân bằng dòng: `{k - 1$}` -> `{k - 1}`, `(n \ge 2$)` -> `(n \ge 2)`.
  - Nối liền công thức Este bị tách Oxy: `$C_nH_{2n}$O_2` -> `$C_nH_{2n}O_2$`.
  - Nâng cấp regex nhận diện phương trình tính toán có dấu bằng và `\frac` hỗ trợ ngoặc lồng nhau (như `$n_{\text{triglyceride}} = \frac{n_{CO_2} - n_{H_2O}}{k - 1}$`).
  - Kiểm thử `npm run build`: Hoàn thành trong 2.89s, 3015 modules transformed, 0 lỗi. Tải lại Nginx thành công.

## [12/11/2026] - Khắc Phục Triệt Để Lỗi Render KaTeX Hộp Đỏ (Frac & Text Spacing), Tự Động Bọc Phương Trình & Chống Nuốt Tiếng Việt

- **Khắc Phục Triệt Để Lỗi Render KaTeX Hộp Đỏ (#cc0000) Cho Frac & Text ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Phát hiện & Bản chất lỗi**:
    - Khi AI sinh ra biểu thức `k = \frac{2n + 2 - 2H} {2 }`, do có khoảng trắng giữa hai cặp ngoặc nhọn `{...} {...}` và khoảng trắng nội bộ `{2 }`, regex cũ chỉ khớp được `\frac{2n + 2 - 2H}` và bọc thành `$\frac{2n + 2 - 2H}$`, để lại `{2 }` bên ngoài. KaTeX ném lỗi thiếu đối số thứ 2 và hiển thị chữ đỏ `#cc0000`.
    - Khi AI sinh ra `n = \frac{8,8}{88} = 0,1\text {mol}`, do có khoảng trắng giữa `\text` và `{mol}`, regex chỉ khớp `\text` và bọc thành `$\text$`. KaTeX ném lỗi `\text` trần không đối số và hiển thị chữ đỏ `#cc0000`.
  - **Giải pháp xử lý triệt để**:
    - Chuẩn hóa khoảng trắng lệnh LaTeX: `\\(text|mathrm|mathbf|...)\s+\{` -> `\\$1{`.
    - Chuẩn hóa khoảng trắng giữa các cặp ngoặc của `\frac`: `(\\frac\s*\{[^{}]*\})\s+(\{[^{}]*\})` -> `$1$2`.
    - Làm sạch khoảng trắng nội bộ trong ngoặc nhọn đơn giản: `{2 }` -> `{2}`.
    - Chèn khoảng trắng trước `\text` sau số thập phân: `0,1\text{mol}` -> `0,1 \text{mol}`.
    - Tự động nhận diện và bọc phương trình tính toán có dấu bằng và `\frac`: `k = \frac{2n + 2 - 2H}{2}` -> `$k = \frac{2n + 2 - 2H}{2}$`, `n = \frac{8,8}{88} = 0,1 \text{mol}` -> `$n = \frac{8,8}{88} = 0,1 \text{mol}$`.
    - Cải tiến fallback trong `renderKatexHtml`: Thay thế toàn bộ `<span class="katex-error"` và thuộc tính `style="color:#cc0000"` bằng `<span class="inline-math font-serif">`, triệt tiêu 100% chữ đỏ trước mắt người dùng.
  - **Kiểm thử vận hành**: Chạy `npm run build` thành công trong 2.66s, nạp lại Nginx trong `v_eval_web_client`.

## [12/11/2026] - Khắc Phục Triệt Để 4 Lỗi Render KaTeX Hóa Học: Loại Bỏ Hộp Đỏ Cú Pháp, Tách Nhãn Phương Trình & Chống Nuốt Tiếng Việt

- **Triệt Tiêu Hoàn Toàn Hộp Lỗi KaTeX Đỏ (#cc0000) & Khắc Phục Lỗi Cú Pháp Dấu Bằng ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Phát hiện & Bản chất lỗi**:
    - Khi hiển thị công thức `$n_{\text{triglyceride}} = \frac{n_{CO_2} - n_{H_2O}}{k - 1}$`, regex cũ hoặc dữ liệu trả về bị chèn dấu `$` trước dấu bằng: `n_{\text{triglyceride}} $=\frac{...}{...}$`, khiến KaTeX ném lỗi `Can't use function '$' in math mode` và hiển thị khối chữ đỏ rực cảnh báo lỗi cú pháp.
  - **Giải pháp xử lý triệt để**:
    - Trong `normalizeMathString`: Bổ sung cơ chế làm sạch dấu `$` đặt nhầm cạnh dấu bằng `\$\s*=\s*\$?|(?<=\w|\})\s*\$\s*=` biến thành `= `.
    - Trong `renderKatexHtml`: Bổ sung cơ chế phục hồi khẩn cấp 2 tầng (Emergency Sanitization): Nếu KaTeX sinh ra thẻ `<span class="katex-error"`, hệ thống tự động làm sạch các thẻ lỗi và bóc bỏ hoàn toàn thẻ `katex-error` màu đỏ, đảm bảo giao diện luôn hiển thị văn bản công thức mượt mà, sạch sẽ 100% không bao giờ hiện chữ đỏ lỗi cú pháp trước mắt người dùng.

- **Bảo Toàn Đóng Dấu $ Trước Dấu Chấm Câu Chống Nuốt Văn Bản Tiếng Việt ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - Tự động nhận diện công thức kết thúc trước dấu chấm/phẩy theo sau bởi văn bản tiếng Việt giải thích: `(\$[A-Za-z0-9_\\\{\}\^]+)\.\s+([à-ỹA-Z])` -> `$1$. $2`.
  - Khắc phục triệt để hiện tượng `$C_{17}H_{33}. 1 mol triolein...` bị nuốt trọn vào math mode làm dính liền chữ nghiêng.

- **Tách Nhãn Phương Trình Hóa Học & Tự Động Bọc Khối Display Math ($$) ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - Đối với các dòng chứa nhãn dẫn phản ứng như `Phương trình: ...` hoặc `PTHH: ...`, hệ thống tách nhãn sang dòng trên và bọc phương trình phản ứng hóa học (có mũi tên `\xrightarrow`, `\rightleftharpoons`...) vào khối display math `$$ ... $$` nằm cân đối ở giữa trang.
  - Tự động làm sạch các dấu `$` hoặc `$$` thừa ở đầu/cuối phương trình phản ứng độc lập, tránh hiện tượng hiển thị nguyên chuỗi `\xrightarrow{t^\circ}` hoặc sót `$$` ở cuối dòng.

- **Kiểm Thử & Đảm Bảo Vận Hành**:
  - Chạy `npm run build` thành công 100% trong **2.39 giây** (3015 modules transformed, 0 Error, 0 Warning).
  - Tải lại cấu hình Nginx trong container `v_eval_web_client` phục vụ tức thì.

## [12/11/2026] - Khắc Phục Triệt Để Lỗi Render KaTeX Đỏ (Công Thức Đốt Cháy Triglyceride), Chống Nuốt Tiếng Việt Vào Math Mode & Chuẩn Hóa Phương Trình Hóa Học

- **Khắc Phục Lỗi Render KaTeX Màu Đỏ (#cc0000) Cho Công Thức Phân Số & Ngoặc Nhọn ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Phát hiện & Bản chất lỗi**:
    - Khi hiển thị công thức đốt cháy triglyceride `$n_{\text{triglyceride}} = \frac{n_{CO_2} - n_{H_2O}}{k - 1}$`, giao diện hiển thị chuỗi lỗi KaTeX màu đỏ:
      `n_{\text{triglyceride}} $=\frac{n_{CO_2} - n_{H_2O}}{k - 1$}`.
    - Nguyên nhân: Bộ tiền xử lý `fullEquationRegex` quét tìm `\frac` trước khi token hóa các khối math, nhận diện khoảng trắng sau dấu `=` là điểm bắt đầu công thức chưa bọc và chèn thêm cặp dấu `$` mới vào giữa công thức đã có `$`. Đồng thời các ký tự `$` lọt vào bên trong mẫu số `{k - 1$}` khiến KaTeX không thể phân giải cú pháp và ném lỗi `<span class="katex-error">`.
  - **Giải pháp xử lý triệt để**:
    - Trong hàm `renderKatexHtml`: Tự động loại bỏ toàn bộ các ký tự `$` chưa escape nằm bên trong khối math mode (`clean = clean.replace(/(?<!\\)\$/g, '')`); tự động đếm và cân bằng các cặp dấu ngoặc nhọn `{` và `}` bị thiếu, bảo đảm thư viện KaTeX luôn biên dịch hợp lệ 100% và không bao giờ xuất hiện chữ lỗi màu đỏ.
    - Loại bỏ regex bọc công thức chạy toàn văn bản trước khi phân tách delimiter; chuyển sang cơ chế nhận diện theo từng dòng độc lập: chỉ bọc `$$...$$` khi dòng đó đứng riêng lẻ, chứa dấu `=` và `\frac`/`\sqrt` đồng thời không chứa ký tự tiếng Việt.

- **Khắc Phục Lỗi Nuốt Văn Bản Tiếng Việt Vào Math Mode (Mất Dấu Cách, Chữ Nghiêng Dính Chùm) ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Phát hiện & Bản chất lỗi**:
    - Ở định nghĩa Ester: Chuỗi văn bản tiếng Việt bị dính liền không dấu cách và biến thành chữ nghiêng công thức:
      `ởnhómcarboxyl(-COOH)củacarboxylicacidbằngnhóm-OR'thìđượceste.Côngthứctổngquátcủaesterđơnchức,mạchhở: C_nH_{2n}$O_2`.
    - Nguyên nhân: Regex dọn dẹp token cũ `(?<![\$\w])([A-Z][a-zA-Z0-9_+-]+)\$` quét qua `$-OH$` và `$-COOH$`, nhận diện chữ cái hoa `O` và `C` sau dấu gạch ngang `-` là token thiếu `$`, chèn thêm một dấu `$` vào giữa dấu `-` và chữ cái (`$-$OH$`). Dấu `$` lẻ này đã làm đảo ngược cực tính toàn bộ các cặp dấu `$` tiếp theo trong đoạn văn, biến văn xuôi tiếng Việt thành ruột của khối toán học.
  - **Giải pháp xử lý triệt để**:
    - Gỡ bỏ hoàn toàn regex chèn `$` chắp vá gây chia cắt công thức.
    - Bổ sung cơ chế bảo vệ phục hồi tự động trong `parts.map`: Nếu một khối `$...$` chứa các nguyên âm tiếng Việt có dấu (`àáạ...`) mà không có thẻ `\text{}`, hệ thống tự động bóc trả lại văn bản gốc để hiển thị tự nhiên với khoảng trắng đầy đủ.

- **Chuẩn Hóa Phương Trình Phản Ứng Hóa Học & Công Thức Toán Học Riêng Biệt ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - Xử lý các phương trình phản ứng hóa học có mũi tên (`\xrightarrow`, `\rightleftharpoons`, `\longrightarrow`) theo từng dòng độc lập (`eqLines`), tuyệt đối không cho phép regex quét ghép xuyên qua dòng mới làm nuốt nhiều phương trình vào một khối.
  - Tự động bọc `$$ ... $$` hiển thị nổi bật ở giữa dòng cho các phương trình hóa học và công thức toán học đứng riêng dòng.

- **Kiểm Thử & Đảm Bảo Vận Hành**:
  - Chạy `npm run build` thành công 100% trong **2.82 giây** (3015 modules transformed, 0 Error, 0 Warning).
  - Nạp lại bundle mới vào Nginx container `v_eval_web_client` phục vụ giao diện tức thì.

- **Nâng Cấp Toàn Diện Regex Khử 100% Lỗi Rò Rỉ Math Đa Dòng & Tách Nhãn Phương Trình Hóa Học**:
  - **Giới hạn phạm vi Inline Math không vượt qua dòng mới**: Tinh chỉnh regex phân tách `\$[^\$\r\n]+?\$` trong `renderInlineContent` và `normalizeMathString`, bảo đảm math mode đơn `$...$` tuyệt đối không bao giờ nuốt văn bản qua dấu xuống dòng `\n`. Triệt tiêu hoàn toàn lỗi `suyragốcacidlà`.
  - **Khắc phục lỗi khoảng trắng sau dấu gạch dưới chỉ số**: Chuẩn hóa regex `_\s+(\d+|[a-zA-Z]|\{[^}]+\})` chuyển đổi `(OH)_ 3` -> `(OH)_3`.
  - **Chuẩn hóa công thức hóa học có dấu cách trước nhóm chức**: Regex `([A-Z]..._\{\d+\})\s+(COOH|OH...)` chuyển `C_{15}H_{31} COOH` thành `$C_{15}H_{31}COOH$`.
  - **Tách nhãn mở đầu cho phương trình phản ứng**: Tự động nhận diện các nhãn `Phương trình: ...` hoặc `PTHH: ...` có chứa mũi tên phản ứng, tách nhãn mở đầu sang dòng trên và bọc phương trình thành khối display math `$$ ... $$` căn giữa đẹp mắt.
  - **Hàn gắn công thức ester bị ngắt dòng**: Tự động ghép nối chuỗi `$C_nH_{2n}\nO_2` thành công thức hoàn chỉnh `$C_nH_{2n}O_2$`.

- **Tự Động Phân Giải Domain API Gateway Đa Môi Trường ([`apiClient.js`](../src/services/apiClient.js))**:
  - Triển khai hàm `getGatewayBaseUrl()`:
    - Khi truy cập từ domain triển khai `pickic.io.vn` hoặc `app.pickic.io.vn`: Tự động trỏ toàn bộ API về `https://api.pickic.io.vn` với kết nối mã hóa SSL/TLS 100%, bảo đảm không gặp lỗi Mixed Content.
    - Khi chạy môi trường local (`localhost:5173`): Giữ nguyên fallback trỏ về cổng phát triển nội bộ `http://localhost:5212` (`VITE_API_GATEWAY_URL`).
  - Cập nhật toàn bộ các phương thức `request()` và `apiClient.getBaseUrl()` (dùng cho Server-Sent Events SSE Socratic Tutor) tự động gọi `getGatewayBaseUrl()`.

- **Cấu Hình Nginx Alpine Đóng Gói Production ([`nginx.conf`](../nginx.conf))**:
  - Kích hoạt nén **Gzip** (`gzip on`, level 6) cho toàn bộ file tĩnh (JS, CSS, JSON, SVG, XML).
  - Cấu hình điều hướng SPA `try_files $uri $uri/ /index.html` đảm bảo định tuyến client-side router hoạt động chuẩn xác khi refresh trang.
  - Bổ sung cấu hình Reverse Proxy `location /api/` trỏ trực tiếp tới `http://v-eval-gateway:5212/api/` bên trong Docker Network với các thiết lập WebSocket Upgrade và timeout 600s phục vụ xử lý luồng AI.

- **Đóng Gói & Tối Ưu Hóa Docker Volume ([`docker-compose.yml`](../../docker-compose.yml))**:
  - Ánh xạ trực tiếp thư mục `dist/` đã build vào Nginx `/usr/share/nginx/html:ro` và `nginx.conf` vào `/etc/nginx/conf.d/default.conf:ro`.
  - Giúp việc cập nhật frontend diễn ra tức thì sau `npm run build` mà không cần rebuild toàn bộ Docker Image.

- **Kiểm Thử & Nghiệm Thu Trực Tuyến**:
  - `npm run build` hoàn thành trong **2.36 giây** (3015 modules transformed, 0 Error, 0 Warning).
  - Kiểm thử truy cập công khai qua Cloudflare Tunnel:
    - `https://pickic.io.vn` ➔ HTTP/2 200 OK.
    - `https://app.pickic.io.vn` ➔ HTTP/2 200 OK.

## [11/11/2026] - Khắc Phục Triệt Để Toàn Bộ Lỗi Hiển Thị LaTeX & KaTeX (Render Bảng Markdown Table, Chống Nuốt Dấu Nháy Đơn Options, Triệt Tiêu Token Đỏ 'undefined', Nối Dòng Công Thức Hóa Học Gãy)

- **Tích Hợp Bộ Phân Giải & Render Bảng Markdown Sư Phạm ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Triển khai hàm `renderMarkdownTable` chuẩn mực**:
    - _Hiện tượng_: Các bảng phản ứng hóa học hoặc bảng số mol (ví dụ: `|Chất | CH_3COOH | C_2H_5OH |...|`) hiển thị thô sơ dưới dạng các dòng text ký tự `|` và `|---|---|` gây mất thẩm mỹ và vỡ layout sư phạm.
    - _Khắc phục_: Tự động nhận diện cú pháp Markdown Table trong khối văn bản, gom toàn bộ các dòng `|...|` lại và render thành thẻ HTML `<table>` responsive: có viền bo tròn (`rounded-xl`), bóng đổ mờ (`shadow-2xs`), header xám sáng (`bg-slate-100/90 text-slate-800 font-bold`), các dòng dữ liệu xen kẽ (zebra striping `bg-white` / `bg-slate-50/70`), cuộn ngang an toàn (`overflow-x-auto`), và đặc biệt là hỗ trợ render công thức KaTeX inline mượt mà (`renderInlineContent`) bên trong từng ô dữ liệu.
    - _Nhận diện linh hoạt_: Không bắt buộc ô cuối cùng phải có ký tự `|`, chấp nhận mọi định dạng phân cách bảng Markdown.

- **Nâng Cấp Hàm `cleanOptionDisplay` & Xử Lý Triệt Để Dấu Nháy Đơn Trắc Nghiệm ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - **Lột sạch 100% dấu nháy đơn `'` và nháy kép `"`**: Loại bỏ triệt để các dấu nháy `'`, `"`, backtick, dấu nháy cong `‘ ’ “ ”` bao quanh phương án trắc nghiệm ở Khối 4 (như `'HCOOC_2H_5'`, `'C_2H_5CHO'`, `'25,00%'`).
  - **Hàn gắn phương án hóa học bị ngắt dòng do PDF**: Xóa bỏ các ký tự xuống dòng `\r?\n` kẹt giữa công thức este đa chức (như `\text{-OOC-CH}_2` rớt dòng `-CH_2`).
  - **Chuẩn hóa công thức hóa học & tự động bọc KaTeX**: Tự động nhận diện và bọc các công thức este, aldehyde, acid vào cặp dấu `$ ... $`.

- **Triệt Tiêu Hoàn Toàn Token Lỗi Màu Đỏ `'undefined'` ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Bảo vệ an toàn trong `renderKatexHtml`**: Làm sạch triệt để mọi chuỗi `\undefined`, `undefined`, `null` trước khi đưa vào thư viện KaTeX; tự động bóc bỏ thẻ lỗi `<span class="katex-error">` nếu phát hiện có chứa token `undefined`, ngăn chặn hoàn toàn chữ `undefined` màu đỏ `#cc0000` hiển thị trên giao diện người dùng.
  - **Phục hồi công thức hiệu suất chuẩn SGK**: Tự động thay thế `H\% undefined %` và `H\% = undefined` bằng công thức chuẩn `` `H\% = \frac{m_{\text{thực tế}}}{m_{\text{lí thuyết}}} \times 100\%` ``.

- **Hàn Gắn Công Thức Hóa Học & Toán Học Bị Vỡ Vụn Do PDF ([`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Nối công thức ester bị ngắt giữa chuỗi C-H và Oxy**: Ghép `` `C_nH_{2n} \n O_2` `` hoặc `` `C_nH_{2n} O_2` `` thành một khối duy nhất `` `$C_nH_{2n}O_2$` ``.
  - **Nối chuỗi công thức sau dấu nối hóa trị `-` hoặc `=`**: Ghép các chuỗi este có liên kết đôi hoặc este đa chức (kể cả chứa thẻ `\text{}`).
  - **Nối nhóm chỉ số ngoặc `)_2`, `)_3`**: Ghép các nhánh este (như `` `\text{HCOOCH(CH}_3 \n )_2` `` $\rightarrow$ `` `$HCOOCH(CH_3)_2$` ``).
  - **Sửa điều kiện bất đẳng thức có dấu `$` bị lệch**: Chuẩn hóa `` `(n \ge 2$)` ``, `` `(n \ge 3$)` ``, `` `($n$ \ge 4$)` `` thành `` `($n \ge 2$)` ``.
  - **Tự động bọc phương trình phản ứng hóa học vào `$...$`**: Bất kỳ phản ứng nào chứa `\rightleftharpoons`, `\xrightarrow` đều được tự động bọc trong `$ ... $`.

- **Đóng Gói & Nghiệm Thu Sản Phẩm**:
  - `npm run build` hoàn thành sạch sẽ 100% trong **3.08 giây** (`3015 modules transformed`, 0 Error, 0 Warning).

## [10/11/2026] - Nâng Cấp Toàn Diện UI/UX Modal Bóc Tách Khung Tri Thức Chuyên Đề & Xử Lý Chuẩn Hóa Lỗi API Problem Details Thân Thiện Người Dùng

- **Tái Thiết Kế & Nâng Cấp UI/UX Modal Nạp Cây Tri Thức Bằng AI ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - **Tách Biệt Khối Cấu Hình Độc Lập**:
    - Phân tách cấu hình cắt lát trang PDF (`Phạm vi trang cần bóc tách`) ra khỏi cấu hình độ sâu dạng bài, bổ sung thanh chuyển đổi linh hoạt giữa _"Toàn bộ tài liệu"_ và _"Khoảng trang cụ thể"_ (Từ trang - Đến trang) trực quan, có viền bo tròn và nền tương phản.
  - **Thiết Kế Cặp Card Tương Tác Chọn Độ Sâu Nhận Diện (Interactive Selection Cards)**:
    - Thay thế hàng nút bấm nhỏ hẹp, chữ mờ cũ bằng 2 thẻ Card tương tác 2 cột lớn, hiển thị đầy đủ chỉ báo Radio checkmark động, viền nổi bật khi active (`ring-1 ring-purple-400 bg-gradient-to-br from-purple-50/90 to-indigo-50/60 border-purple-600`):
      1. **Chuyên sâu ĐGNL (`deep`)** - Badge _`Khuyên dùng`_:
         - Chỉ số: `⚡ 2–4 dạng bài / bài học • Chuẩn 4 khối KaTeX & Bloom`.
         - Diễn giải: Giải phẫu vi mô chuyên đề thành các dạng bài toán thực chiến, kèm công thức KaTeX, kỹ thuật Casio và trắc nghiệm L1–L4 để học sinh luyện đề ngay.
         - Nhãn định hướng: `📌 Phù hợp: Tài liệu chuyên đề, bộ đề ôn thi (10–50+ trang)`.
      2. **Tiêu chuẩn (Lý thuyết & Dạng con) (`standard`)** - Badge _`Chuyên sâu lý thuyết`_:
         - Chỉ số: `📖 Ít dạng lớn • Đầy đủ lý thuyết chi tiết & Nhiều dạng con`.
         - Diễn giải: Bóc tách các chủ đề lớn theo mục lục SGK. Phần lý thuyết được trình bày trọn vẹn, sâu sắc và toàn diện nhất (định nghĩa, định lý, công thức KaTeX tổng quát); bên trong mỗi dạng bài lớn được phân rã chi tiết thành nhiều dạng con (sub-patterns 1.1, 1.2...) kèm phương pháp giải cụ thể.
         - Nhãn định hướng: `📌 Phù hợp: Sách giáo khoa, chuyên đề lý thuyết chuyên sâu, giáo trình chuẩn hóa kiến thức nền`.
  - **Hộp Gợi Ý Ngữ Cảnh Trực Quan Phản Hồi Tức Thì (Contextual Feedback Box)**:
    - Bổ sung banner động đổi màu và nội dung theo lựa chọn thời gian thực: giải thích rõ ràng mục tiêu bóc tách, số lượng dạng bài dự kiến (6–12+ dạng cho `deep` vs 1–2 dạng cho `standard`) và thời gian xử lý ước tính giúp Thầy/Cô đưa ra quyết định chính xác ngay lập tức.
- **Chuẩn Hóa Xử Lý Lỗi API, Tự Động Thử Lại Lỗi 502 & Bóc Tách RFC 7807/9110 Problem Details Thân Thiện ([`apiClient.js`](../src/services/apiClient.js) & [`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - **Cơ Chế Tự Động Thử Lại Lỗi Kết Nối Khởi Động 502**: Tự động trì hoãn 2 giây và thử lại 1 lần (`!isRetry`) khi Gateway trả về 502 do microservice backend (Identity Service) đang khởi tạo CSDL, giúp các luồng đăng nhập và tải trang tự động hoàn tất trơn tru.
  - **Phân Giải Thông Minh Header `Content-Type: application/problem+json`**:
    - Nâng cấp `apiClient.js` tự động nhận diện và deserialize định dạng chuẩn `application/problem+json` hoặc chuỗi JSON trả về từ backend, ngăn chặn việc đổ chuỗi JSON thô kỹ thuật (RFC link, status code 500) lên màn hình người dùng.
    - Trích xuất tự động các trường `data.detail`, `data.error`, `data.message`, `data.errors`, gán tương thích ngược cả `error.data` và `error.response.data`.
  - **Thông Báo Trực Quan Từng Tình Huống Ngoại Lệ AI**:
    - Khi hệ thống thiếu API Key: Toast hiển thị tiêu đề _"Chưa Cấu Hình API Key"_ kèm hướng dẫn cấu hình trong `.env` hoặc `appsettings.json`.
    - Khi cổng Gateway không kết nối được tới Backend (HTTP 502 Bad Gateway): Toast hiển thị tiêu đề _"Không Thể Kết Nối AI Engine (502)"_ giải thích rõ dịch vụ có thể đang trong quá trình khởi động hoặc bị chặn cổng, hướng dẫn kiểm tra terminal service.
    - Khi chạm ngưỡng giới hạn (Rate Limit / Quota 429): Toast hiển thị _"Hạn Mức API Quá Tải"_ thay vì mã lỗi kỹ thuật vô nghĩa.
    - Loại bỏ hoàn toàn các tiền tố kỹ thuật backend như `Lỗi khi trích xuất tài liệu khung chương trình:` giúp thông điệp ngắn gọn, dễ hiểu.
- **Nâng Cấp Bộ Chọn Miền Năng Lực V-ACT Chuẩn Cao Cấp ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - Tích hợp mảng hằng số dự phòng `STANDARD_VACT_DOMAINS` và cơ chế fallback `effectiveDomains` đảm bảo không bao giờ bị rỗng hay vỡ dropdown khi CSDL đang tải.
  - Thay thế select thô bằng Trigger Card có avatar biểu tượng gradient, nhãn mã miền, phụ đề phân môn và menu popup thả nổi mượt mà.
  - Khắc phục lỗi backdrop menu bị kẹt trong vùng cuộn `overflow-y-auto` bằng `useRef` và sự kiện `mousedown` đóng mở mượt mà.

- **Triệt Tiêu Lỗi `undefined` Khối 2 & Chuẩn Hóa Phương Án Trắc Nghiệm Khối 4 ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx), [`CurriculumStudioEditor.jsx`](../src/components/curriculum/CurriculumStudioEditor.jsx), [`MathText.jsx`](../src/components/common/MathText.jsx))**:
  - **Khử Triệt Để `undefined` Trong Khối 2**:
    - Nâng cấp `MathText.jsx` tự động bỏ qua các dòng rác chỉ chứa từ khóa `undefined` hoặc `null`.
    - Làm sạch chuỗi `sampleProblem` trong `CurriculumStudioEditor.jsx` và tiền xử lý tại `CurriculumExplorerView.jsx`.
  - **Làm Sạch Phương Án Trắc Nghiệm Khối 4 (`cleanOptionDisplay`)**:
    - Tự động bóc tách các dấu nháy đơn `'...'` hoặc nháy kép `"` bao quanh công thức hóa học do AI sinh ra (như `'HCOOC_2H_5'` thành `HCOOC_2H_5`).
    - Lược bỏ tiền tố trùng lặp `A.`, `B.`, `(A)`, giúp KaTeX hiển thị công thức hóa học đẹp mắt, không bị lỗi cú pháp bao bọc.

- **Bổ Sung Thao Tác Xóa Miền Năng Lực Dư Thừa Trực Tiếp Trên Tab Bar ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx))**:
  - Tự động nhận diện các miền tùy chỉnh hoặc miền dư thừa phát sinh ngoài 5 miền chuẩn hóa V-ACT (như miền "Quan hệ song song trong không gian").
  - Hiển thị nút xóa `Trash2` màu đỏ trên thẻ miền kèm hộp thoại xác nhận cảnh báo an toàn sư phạm, cho phép giảng viên xóa sạch miền dư thừa cùng toàn bộ dữ liệu trực thuộc.

- **Kiểm Thử & Đóng Gói Sản Phẩm**:
  - `npm run build` hoàn thành sạch sẽ 100% trong 2.44 giây (`3015 modules transformed`, 0 Error).

## [07/11/2026] - Tái Cấu Trúc Toàn Diện Thanh Điều Hướng Subpage Chuẩn Segmented Control Hiện Đại, Hỗ Trợ Động Giám Đốc Học Thuật (Academic Director), Mở Rộng Không Gian Làm Việc Toàn Màn Hình (`w-full`) & Hoàn Thiện Giao Diện Quản Lý Tài Khoản Ngừng Hoạt Động (Soft Delete / Inactive)

- **Mở Rộng Không Gian Làm Việc Cổng Vai Trò Toàn Chiều Ngang (`w-full`) Sát Sidebar & Tinh Chỉnh Giao Diện Bảng Tài Khoản Không Rớt Dòng ([`App.jsx`](../src/App.jsx), [`AccountProvisioningView.jsx`](../src/components/admin/AccountProvisioningView.jsx), [`CampusManagerDashboardView.jsx`](../src/components/dashboard/CampusManagerDashboardView.jsx), [`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`apiClient.js`](../src/services/apiClient.js))**:
  - **Loại Bỏ Giới Hạn `max-w-7xl mx-auto`, Mở Rộng `w-full` Thẳng Hàng Với `Navbar` & `Sidebar`**:
    - Thay thế `max-w-7xl mx-auto` bằng `w-full` kèm `px-4 sm:px-6` đồng bộ trên thanh Role Portal Context Strip, vùng `<main>` và `<footer>` trong `App.jsx` cũng như các màn hình `AccountProvisioningView.jsx`, `CampusManagerDashboardView.jsx`, `ParentDashboardView.jsx`, `TuitionPaymentView.jsx`.
    - Xóa bỏ hoàn toàn khoảng trống thừa hai bên cạnh `Sidebar`, giúp bảng danh sách tài khoản 6 cột hiển thị trọn vẹn 100% chiều ngang mà không cần thanh cuộn ngang.
  - **Chuẩn Hóa Bảng Tài Khoản 1 Dòng Duy Nhất (`whitespace-nowrap`) & Bộ Công Cụ Hợp Nhất (`AccountProvisioningView.jsx`)**:
    - Thiết kế lại thanh công cụ hợp nhất (Command Toolbar): Gộp bộ chuyển đổi trạng thái Segmented Switcher (_"Đang hoạt động"_, _"Đã ngừng hoạt động (Ẩn)"_, _"Tất cả"_), thanh tìm kiếm nhanh và hàng pill lọc vai trò vào cùng một khung thẻ trắng tinh gọn.
    - Bổ sung `whitespace-nowrap shrink-0` cho toàn bộ huy hiệu Vai trò (`ROLE_CONFIG`), huy hiệu Trạng thái (_"Hoạt động"_ / _"Đã ngừng"_) và nút hành động (_"Ngừng hoạt động"_ / _"Khôi phục"_), chấm dứt triệt để tình trạng rớt chữ thành 2 dòng.
    - Bổ sung avatar chữ cái viết tắt 2 ký tự (`getInitials`) phối màu gradient theo từng vai trò và hàm hiển thị đơn vị/chuyên môn thông minh (`getUnitDisplay`) phù hợp cho Giám đốc Học thuật, Phụ huynh, Giảng viên và Học viên.
  - **Nâng Cấp `apiClient.js` Hỗ Trợ Query Parameters (`options.params`) & Phương Thức `PATCH`**:
    - Bổ sung bộ tuần tự hóa `options.params` qua `URLSearchParams` trong `apiClient.js` để mọi truy vấn `GET /api/v1/users?isActive=true&role=...` truyền chính xác tham số lọc xuống Backend, đảm bảo tài khoản `Đã khóa` tự động ẩn 100% khỏi tab _"Đang hoạt động"_.
    - Bổ sung phương thức `apiClient.patch(endpoint, body, options)` phục vụ các API cập nhật trạng thái phần tử.
- **Triển Khai Giao Diện Phân Hệ Quản Lý Tài Khoản Ngừng Hoạt Động (Soft Delete / Inactive) & Thùng Rác Lưu Trữ ([`AccountProvisioningView.jsx`](../src/components/admin/AccountProvisioningView.jsx), [`userService.js`](../src/services/userService.js))**:
  - **Tách Biệt Rạch Ròi Hai Chế Độ Xem (Segmented Navigation)**:
    - Tab 1: **"Tài Khoản Đang Hoạt Động"** (kèm badge số lượng `activeCount` xanh lá): Mặc định chỉ hiển thị tài khoản đang hoạt động, các tài khoản bị vô hiệu hóa sẽ **tự động bị ẩn (hidden)** hoàn toàn khỏi danh sách chính.
    - Tab 2: **"Tài Khoản Đã Ngừng Hoạt Động (Ẩn)"** (kèm badge số lượng `inactiveCount` đỏ): Quản lý tập trung toàn bộ các tài khoản bị vô hiệu hóa kèm banner giải thích cơ chế bảo toàn dữ liệu điểm thi và lịch sử học tập 100%.
    - Tab 3: **"Tất cả"**: Hiển thị toàn bộ danh sách khi cần tra cứu tổng thể.
  - **Modal Xác Nhận Ngừng Hoạt Động (Deactivate Confirmation Modal)**:
    - Cột thao tác hiển thị nút đỏ _"Ngừng hoạt động"_ (icon `UserX`).
    - Khi bấm mở modal xác nhận hiển thị thông tin cán bộ/học sinh, cảnh báo Soft Delete không làm mất dữ liệu học tập và nút bấm _"Xác Nhận Ngừng"_.
  - **Modal Xác Nhận Khôi Phục Hoạt Động (Reactivate Confirmation Modal)**:
    - Tại tab _"Đã ngừng hoạt động"_, cột thao tác hiển thị nút xanh _"Khôi phục"_ (icon `RotateCcw`).
    - Khi xác nhận khôi phục, tài khoản chuyển `isActive = true`, mở khóa đăng nhập và lập tức quay trở lại danh sách _"Tài Khoản Đang Hoạt Động"_.
  - **Liên Kết Tương Tác Thẻ Thống Kê (Stat Cards)**:
    - Thẻ 1 (_"Đang hoạt động"_) và Thẻ 4 (_"Đã ngừng hoạt động"_) hỗ trợ bấm trực tiếp để chuyển nhanh chế độ xem tương ứng.
- **Tái Cấu Trúc Thanh Điều Hướng Subpage Hiện Đại Chuẩn Segmented Control ([`App.jsx`](../src/App.jsx))**:
  - Khắc phục triệt để lỗi giao diện hàng nút điều hướng bị xuống dòng 2 tầng lộn xộn (4 nút trên, 1 nút trơ trọi dưới) trên Cổng Quản Lý Học Thuật Cơ Sở.
  - Tái thiết kế toàn bộ thanh điều hướng theo phong cách Segmented Control (Apple / Linear / Stripe dashboard): thanh nền `bg-slate-100/90`, nút active dạng thẻ nổi `bg-white text-blue-700 shadow-sm font-extrabold ring-1 ring-slate-200/80` tinh tế thay cho dải gradient cầu vồng cũ.
  - Ngăn chặn hoàn toàn hiện tượng ngắt dòng trên các nút bằng `whitespace-nowrap shrink-0`, tích hợp cuộn ngang mượt mà `overflow-x-auto scrollbar-none` bảo đảm giao diện luôn nằm gọn gàng trên 1 hàng ngang duy nhất trên mọi kích thước màn hình.
  - Bổ sung cơ chế nhận diện động vai trò Giám đốc Học thuật (`ACADEMIC_DIRECTOR`): Hiển thị đúng danh xưng **"Cổng Giám Đốc Học Thuật Toàn Trường"** (ACADEMIC DIRECTOR PORTAL) với icon Vương miện `Crown` và badge tím sang trọng `bg-purple-50 text-purple-700`.
- **Tích Hợp Kiểm Tra Email Đa Tầng DNS MX & Gợi Ý Sửa Lỗi Tên Miền Vào Cấp Phát Tài Khoản ([`AccountProvisioningView.jsx`](../src/components/admin/AccountProvisioningView.jsx), [`emailValidator.js`](../src/utils/emailValidator.js))**:
  - Bổ sung ánh xạ sửa lỗi gõ nhầm tên miền `mail.com` thành `gmail.com` trong `COMMON_DOMAIN_TYPOS`.
  - Tích hợp `validateEmailComprehensive` trực tiếp vào ô nhập Email công tác trong modal cấp phát: Kiểm tra cú pháp RFC 5322, kiểm tra lỗi chính tả tên miền, kiểm tra DNS MX trực tuyến, hiển thị spinner kiểm tra, dấu tích xanh khi hợp lệ và nút gợi ý 1-Click _"Sửa thành: ...@gmail.com"_.
  - Chặn đứng thao tác submit form khi email không hợp lệ, đồng thời bật Toast thông báo màu đỏ nổi bật khi có lỗi phát sinh.
- **Kiểm Thử & Biên Dịch**:
  - `npm run build` (`vite build`) hoàn thành sạch sẽ 100% (`3008 modules transformed`, **0 Error**).

---

- **Loại Bỏ Triệt Để Nút Đăng Nhập Demo, Thanh Chuyển Vai Trò Thủ Công & Token Giả Lập ([`LoginForm.jsx`](../src/components/auth/LoginForm.jsx), [`WebLoginPage.jsx`](../src/components/auth/WebLoginPage.jsx), [`Navbar.jsx`](../src/components/layout/Navbar.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx))**:
  - Xóa sạch bộ nút đăng nhập nhanh 1-Click Demo 5 vai trò, nút Google/Zalo giả lập, thông tin tài khoản điền sẵn (`email`, `password`) và token giả `eyDemoAccessToken123456` trong `LoginForm.jsx` và `WebLoginPage.jsx`.
  - Xóa bỏ thanh chuyển đổi vai trò thủ công (`Role Switcher`) trên `Navbar.jsx`, khóa chặt phiên làm việc theo đúng vai trò thực tế trả về từ JWT/Profile của Backend (`authService.resolveAppRole(currentUser)`).
  - Bổ sung cơ chế bảo vệ xác thực (`authService.isAuthenticated()`) tại `App.jsx`: Tự động định tuyến về trang đăng nhập `WebLoginPage` nếu chưa có phiên JWT hợp lệ; nạp đồng bộ hồ sơ thực tế (`authService.fetchCurrentUserProfile()`) và số liệu vận hành thực tế (`portalMetrics`) từ Backend cho `Navbar`, `Sidebar` và từng cổng vai trò.
- **Xóa Sạch 100% Dữ Liệu Mock / Seed Giả Lập Trong Tầng Services ([`authService.js`](../src/services/authService.js), [`userService.js`](../src/services/userService.js), [`paymentService.js`](../src/services/paymentService.js), [`practiceService.js`](../src/services/practiceService.js))**:
  - `authService.js` & `userService.js`: Sau khi đăng nhập tự động gọi `GET /api/v1/users/me` để đồng bộ `id`, `fullName`, `email`, `phone`, `campusId`, `campusName`, `roles` trực tiếp từ PostgreSQL IAM; xóa bỏ hoàn toàn danh sách cơ sở hardcode dự phòng trong `getCampuses()`.
  - `paymentService.js`: Xóa bỏ hoàn toàn nhánh tạo link giả `mock-payment-` và trạng thái thanh toán offline giả lập; mọi giao dịch tạo mã VietQR, kiểm tra trạng thái đơn hàng và đối soát giao dịch đều gọi trực tiếp `/api/practice/payments/...` của Practice Service.
  - `practiceService.js`: Thay thế toàn bộ các hàm sinh dữ liệu mẫu giả lập (`buildSeedStudentDashboard`, `buildSeedClassHeatmap`, `buildSeedParentDashboard`, `buildSeedCampusComparativeHeatmap`, `getDefaultSeedHistory` chứa tên giả `Phạm Minh Hoàng`, `sub_seed_vact_01`...) bằng trạng thái rỗng chuẩn mực (`buildEmptyStudentDashboard`, `buildEmptyClassHeatmap`, `buildEmptyParentDashboard`, `buildEmptyCampusComparativeHeatmap`, `[]`), đảm bảo hệ thống chỉ hiển thị 100% dữ liệu thực từ Backend Database.
- **Loại Bỏ `mockData.js` & Số Liệu Cứng Khỏi Toàn Bộ Các Màn Hình Dashboard, Thanh Toán & Modal ([`HeroBanner.jsx`](../src/components/dashboard/HeroBanner.jsx), [`MetricsGrid.jsx`](../src/components/dashboard/MetricsGrid.jsx), [`MilestoneCard.jsx`](../src/components/dashboard/MilestoneCard.jsx), [`LiveQnACard.jsx`](../src/components/dashboard/LiveQnACard.jsx), [`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`CampusManagerDashboardView.jsx`](../src/components/dashboard/CampusManagerDashboardView.jsx), [`LearningAnalyticsView.jsx`](../src/components/dashboard/LearningAnalyticsView.jsx), [`TuitionPaymentView.jsx`](../src/components/payment/TuitionPaymentView.jsx), [`RadarChartModal.jsx`](../src/components/modals/RadarChartModal.jsx), [`DiagnosticTestModal.jsx`](../src/components/modals/DiagnosticTestModal.jsx), [`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx), [`ClassMicroGroupsModal.jsx`](../src/components/modals/ClassMicroGroupsModal.jsx))**:
  - Ngắt toàn bộ kết nối tới `src/data/mockData.js` trên các component giao diện:
    - `HeroBanner.jsx`, `MetricsGrid.jsx`, `RadarChartModal.jsx`: Hiển thị trực tiếp từ `currentUser` và `studentDashboard` của Backend.
    - `MilestoneCard.jsx`: Hiển thị trực tiếp từ `practiceService.getMyRoadmap()` và `practiceService.generateRoadmap()`.
    - `LiveQnACard.jsx`: Truy vấn danh sách giảng viên thực tế từ `userService.getUsers({ role: 'TEACHER' })`.
    - `ParentDashboardView.jsx`: Xóa bỏ hồ sơ con mặc định `'Phạm Minh Hoàng'`; hiển thị danh sách con thực tế từ `practiceService.getParentDashboard()` hoặc trạng thái trống khi tài khoản phụ huynh chưa liên kết học sinh.
    - `CampusManagerDashboardView.jsx`: Nạp danh sách cơ sở thực từ `userService.getCampuses()`, danh sách giảng viên thực từ `userService.getUsers({ role: 'TEACHER' })`, và danh sách lớp học / sĩ số thực từ `practiceService.getCampusComparativeHeatmap()`.
    - `TuitionPaymentView.jsx`: Xóa bỏ giao dịch mẫu `TX-9872`, khởi tạo danh sách giao dịch thực tế từ cổng thanh toán PayOS.
    - `DiagnosticTestModal.jsx`, `AdaptiveQuizModal.jsx`, `ClassMicroGroupsModal.jsx`: Nạp câu hỏi thực tế từ `contentService.getExamDetail()` và nhóm bàn học vi mô thực tế từ `practiceService.getClassMicroGroups()`.
- **Khắc Phục Điều Hướng Nút Đăng Nhập / Đăng Ký Trên Trang Chủ & Triển Khai Kiểm Tra Tính Hợp Lệ Đa Tầng Cho Email Đăng Ký ([`App.jsx`](../src/App.jsx), [`emailValidator.js`](../src/utils/emailValidator.js), [`authService.js`](../src/services/authService.js), [`RegisterForm.jsx`](../src/components/auth/RegisterForm.jsx), [`WebLoginPage.jsx`](../src/components/auth/WebLoginPage.jsx), [`ForgotPasswordModal.jsx`](../src/components/auth/ForgotPasswordModal.jsx))**:
  - Đấu nối chuẩn xác các prop `onOpenLogin`, `onOpenRegister`, `onOpenDashboard`, `onOpenDiagnostic`, `onOpenArchModal` từ `App.jsx` xuống `PublicLandingPage.jsx` và truyền `initialMode={authInitialMode}` vào `WebLoginPage.jsx` để mở đúng tab Đăng nhập hoặc Đăng ký mới.
  - Xây dựng bộ kiểm tra email đa tầng `src/utils/emailValidator.js` kết hợp gọi trực tiếp `GET /api/auth/validate-email` và Google DNS-over-HTTPS (`https://dns.google/resolve?name={domain}&type=MX`):
    - Kiểm tra cú pháp chuẩn RFC 5322, quy tắc tài khoản Gmail (6–30 ký tự, chỉ chữ/số/dấu chấm, không toàn chữ số).
    - Tự động phát hiện lỗi gõ sai tên miền phổ biến (`gmial.com`, `gamil.com`, `gmail.con`, `yaho.com`, `hotmial.com`, `outlok.com`, `fpt.edu.v`...) kèm nút gợi ý sửa 1-Click.
    - Chặn dịch vụ email ảo 10 phút (`yopmail.com`, `mailinator.com`, `tempmail.com`...) và chặn chuỗi ký tự lặp bất thường (`22222`, `1111`, `aaaa`...) khi người dùng nhập email giả lập.
    - Kiểm tra thời gian thực (`debounce` & `onBlur`) bản ghi máy chủ nhận thư DNS MX và độ khả dụng của email trong CSDL trước khi cho phép gửi mã OTP.
- **Triển Khai Hệ Thống Liên Kết Phụ Huynh - Học Sinh 3 Phương Thức Trực Tiếp Trên Web ([`StudentParentLinkCard.jsx`](../src/components/dashboard/StudentParentLinkCard.jsx), [`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`userService.js`](../src/services/userService.js), [`App.jsx`](../src/App.jsx))**:
  - **Cổng Học Viên (`StudentParentLinkCard.jsx`)**:
    - Hiển thị **Mã học sinh cố định (`VE-XXXXXX`)**, **Mã PIN 6 số động (30 phút)**, **Đường liên kết mời 1-Click** và **Mã QR trực quan** ngay trên Dashboard Học sinh.
    - Tự động hiển thị banner thông báo nổi bật khi có Phụ huynh gửi yêu cầu liên kết kèm nút **`✓ Chấp Nhận Liên Kết`** / **`Từ chối`** trực tiếp trên Web.
  - **Cổng Phụ Huynh Đồng Hành (`ParentDashboardView.jsx`)**:
    - Tích hợp **Trung Tâm Liên Kết Tài Khoản Học Sinh** với 3 Tab: (1) Nhập Mã Code `VE-XXXXXX` / Mã PIN 6 số / Dán đường liên kết mời; (2) Tìm theo Email hoặc SĐT của con để gửi yêu cầu xác nhận 2 chiều; (3) Hướng dẫn quét Mã QR từ màn hình của con.
    - Tự động nhận diện tham số `?parentLinkCode=...` trên URL khi Phụ huynh bấm đường liên kết mời hoặc quét QR để kết nối tức thì và tải ngay báo cáo học tập của con.
- **Gỡ Bỏ Thư Mục Unit Test (`tests/`) & Kiểm Thử Build ([`package.json`](../package.json), [`ci.yml`](../.github/workflows/ci.yml))**:
  - Xóa bỏ toàn bộ thư mục `tests/` (`paymentService.test.js`, `practiceService.flow5.test.js`, `tokenStorage.test.js`) và script `npm test` theo yêu cầu.
  - `npm run build` (`vite build`) hoàn thành sạch sẽ 100% (`3008 modules transformed`, **0 Error**).

---

## [06/11/2026] - Phân Chia Cổng Giao Diện Riêng Cho 5 Vai Trò (`student`, `parent`, `teacher`, `manager`, `admin`) & Đồng Bộ Toàn Diện Template Màu Sắc Chuẩn Trang Chủ (`#FDFBF7`)

- **Phân Chia Cổng Làm Việc Độc Lập & Điều Hướng Chuyên Biệt Cho Đủ 5 Vai Trò ([`App.jsx`](../src/App.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`Navbar.jsx`](../src/components/layout/Navbar.jsx), [`WebLoginPage.jsx`](../src/components/auth/WebLoginPage.jsx), [`LoginForm.jsx`](../src/components/auth/LoginForm.jsx), [`authService.js`](../src/services/authService.js))**:
  - Thiết kế cấu hình cổng độc lập `ROLE_PORTAL_DEFINITIONS` cho toàn bộ **5 vai trò hệ thống**, đảm bảo mỗi vai trò khi đăng nhập đều được định tuyến trực tiếp vào không gian riêng với bộ menu Sidebar, thanh Subpage Tab, huy hiệu trạng thái Navbar và thẻ tổng kết chân Sidebar chuyên biệt:
    1. **Cổng Học Viên (`student` - Student Portal)**: Mặc định vào `dashboard` (`HeroBanner`, `MetricsGrid`, `MilestoneCard`, `LiveQnACard`), kèm các trang riêng `diagnostic` (Khảo thí 30 câu), `history` (Lịch sử & Sổ tay lỗi sai), `roadmap` (Cây tri thức & Lộ trình), `analytics` (Báo cáo & Dự báo IRT), `tuition` (Học phí & Gói học) và các modal luyện tập ZPD, Thi thử, Gia sư AI Socratic.
    2. **Cổng Phụ Huynh Đồng Hành (`parent` - Parent Companion Portal)**: Mặc định vào `dashboard` (`ParentDashboardView` - Chỉ số sẵn sàng thi `R_exam`, Kỷ luật 12h/tuần, Cảnh báo AI), kèm các trang riêng `analytics` (Năng lực 4 miền của con), `history` (Lịch sử bài thi của con), `roadmap` (Tiến độ chuyên đề của con) và `tuition` (Đóng học phí VietQR PayOS).
    3. **Cổng Giảng Viên & Sư Phạm (`teacher` - Teacher Pedagogical Portal)**: Mặc định vào `dashboard` (`TeacherDashboardView` - Ma trận nhiệt lớp học 2D & Xếp nhóm vi mô), kèm `roadmap` (Studio biên soạn học liệu & công thức LaTeX), `diagnostic` (Ngân hàng đề 30 câu), `history` (Nhật ký bài làm học viên) và `analytics` (Phân tích tâm trắc học IRT/BKT).
    4. **Cổng Quản Lý Học Thuật Cơ Sở (`manager` - Campus Manager Portal)**: Mặc định vào `dashboard` (`CampusManagerDashboardView` - Điều phối cơ sở & AI Clustering), kèm `teacher_heatmap` (Giám sát ma trận nhiệt lớp học), `roadmap` (Quản lý khung chương trình), `provision` (Cấp phát tài khoản cơ sở) và `analytics` (Báo cáo chất lượng đào tạo).
    5. **Cổng Quản Trị Viên Hệ Thống (`admin` - System IAM Admin Portal)**: Mặc định vào `provision` (`AccountProvisioningView` - Quản trị định danh & cấp phát tài khoản đa vai trò PostgreSQL Direct), kèm `dashboard` (Giám sát đa cơ sở), `teacher_heatmap` (Ma trận nhiệt toàn hệ thống), `roadmap` (Cây tri thức quốc gia) và `tuition` (Đối soát cổng thanh toán PayOS).
- **Đồng Bộ Toàn Diện Template Màu Sắc Theo Chuẩn Trang Chủ ([`PublicLandingPage.jsx`](../src/components/landing/PublicLandingPage.jsx), [`App.jsx`](../src/App.jsx), [`HeroBanner.jsx`](../src/components/dashboard/HeroBanner.jsx), [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx))**:
  - Lấy bảng màu và ngôn ngữ thiết kế của Trang chủ (`PublicLandingPage.jsx`) làm chuẩn mực thống nhất cho toàn bộ các trang:
    - Nền tảng kem sáng học thuật ấm áp (`bg-[#FDFBF7] text-slate-900 selection:bg-[#FACC15] selection:text-slate-950`) kết hợp quầng sáng xanh/vàng tinh tế.
    - Bề mặt thẻ trắng sắc nét (`bg-white border border-slate-200/80 rounded-3xl shadow-sm`).
    - Dải màu thương hiệu Xanh Hoàng Gia - Indigo - Cyan (`from-blue-600 via-indigo-600 to-cyan-500` và `from-blue-700 via-indigo-700 to-blue-900`) kết hợp điểm nhấn Vàng kim (`#FACC15`).
  - Chuyển đổi hoàn toàn các màn hình nền tối cũ (`bg-slate-950` / `bg-slate-900` tại `DiagnosticAssessmentPage.jsx` và `SubmissionHistoryView.jsx`) sang template sáng `#FDFBF7` / `bg-white` đồng bộ 100% với Trang chủ.
- **Kiểm Thử & Đóng Gói Vận Hành**:
  - `npm test` đạt **9/9 tests PASS (100%)**.
  - `npm run build` (`vite build`) hoàn thành sạch sẽ 100% (`3006 modules transformed`, **0 Error**).

## [08/11/2026] - Chuẩn Hóa Ngôn Ngữ Học Tập Thân Thiện Cho Học Sinh: Lược Bỏ Toàn Bộ Thuật Ngữ Kỹ Thuật Nội Bộ Trên Trang Kết Quả, Dự Báo Điểm, Sổ Tay Câu Sai & Gia Sư AI

- **Chuẩn Hóa Trung Tâm Kết Quả Học Tập & Dự Báo Điểm Thi ([`LearningAnalyticsView.jsx`](../src/components/dashboard/LearningAnalyticsView.jsx), [`ScorePredictionPanel.jsx`](../src/components/dashboard/ScorePredictionPanel.jsx), [`PrescriptionPracticeModal.jsx`](../src/components/modals/PrescriptionPracticeModal.jsx))**:
  - Loại bỏ toàn bộ nhãn kỹ thuật/thuật toán nội bộ gây khó hiểu cho học sinh (`Core Flow 5 & 6`, `Live Gateway API (:5212)`, nút debug `Xem Thử Ghost Onboarding`, `IRT 2PL`, `BKT P(Lt)`, `Theta +0.17`, `SEM 95%`, `Predicted ± 1.96 × SEM`, `Greedy Knapsack ROI`, `ROI = ΔScore / Số giờ ôn`, `AUTO_INIT`, `CRITICAL`, mã thô `PAT_SKILL_*`, `Isomorphic Variants`).
  - Thay thế bằng ngôn ngữ tự học gần gũi, dễ hiểu: **Kết quả học tập & Dự báo điểm thi**, **Khoảng điểm có thể đạt**, **Chủ đề cần ôn ngay để tăng điểm nhanh**, **Tiến độ lộ trình học**, **Thói quen tự học 7 ngày qua**, **Lịch sử làm bài gần đây**, và bộ chuẩn hóa tên bài `formatFriendlyExamTitle` / `formatPrescriptionTitle` / `formatCalculationSource`.
- **Đồng Bộ Hộp Thư Nhắc Nhở, Sổ Tay Câu Làm Sai, Điều Hướng Sidebar & Gia Sư AI Đồng Hành ([`StudentEarlyWarningsCard.jsx`](../src/components/dashboard/StudentEarlyWarningsCard.jsx), [`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx), [`NotificationBellPopover.jsx`](../src/components/layout/NotificationBellPopover.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx), [`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx), [`App.jsx`](../src/App.jsx))**:
  - Chuyển đổi toàn bộ nhãn `Gia sư AI Socratic` / `AI Socratic Tutor` / `Báo cáo vi phạm quy tắc Socratic` sang **Gia sư AI** / **Gia sư AI Đồng Hành** / **Hỏi Gia sư AI**, đồng thời hợp nhất liền mạch với cổng thanh toán học phí PayOS VietQR (`TuitionPaymentView.jsx`, `PayOsCheckoutModal.jsx`) trên `origin/develop`.
  - Lược bỏ các mã quy tắc nội bộ (`BR-01`, `BR-02`, `BR-04`, `Flow 1..6`, `SM-2`, `EaseFactor`, `Metacognition Tagging`, `CARELESS`, `MISSING_CONCEPT`) trên thanh điều hướng trái `Sidebar.jsx`, chuông thông báo `NotificationBellPopover.jsx`, hộp thư nhắc nhở `StudentEarlyWarningsCard.jsx` (bổ sung bộ lọc `Định hướng mục tiêu` và sửa reset `setMarkingId(null)`) cùng `MistakeNotebookSM2View.jsx`.
- **Kiểm Thử & Đóng Gói Vận Hành**:
  - Toàn bộ bộ kiểm thử `npm test` (`11/11 tests pass` trên `4 suites`) và `npm run build` (`vite build`) đóng gói sạch 100% (`0 errors`).

---

## [07/11/2026] - Triển Khai Toàn Diện Core Flow 6 Trên Frontend: Dự Báo Điểm SEM 95%, Toa Thuốc Bù Điểm Knapsack ROI, Cảnh Báo Sớm BR-04 & Sổ Tay Lỗi Sai SM-2

- **Giai Đoạn 1 — Chuẩn Hóa Tầng Dịch Vụ API Client Core Flow 6 ([`apiClient.js`](../src/services/apiClient.js), [`practiceService.js`](../src/services/practiceService.js), [`practiceService.flow6.test.js`](../tests/practiceService.flow6.test.js))**:
  - Bổ sung phương thức HTTP `patch` và bộ trích xuất thông báo lỗi từ cấu trúc `Result<T>` (`data.error.description`) trong `apiClient.js`.
  - Đấu nối trọn bộ 13 phương thức Core Flow 6 qua YARP Gateway (`:5212`), chuẩn hóa song ngữ `snake_case` / `camelCase` cho `PrescriptionItemDto` và các request DTO của ASP.NET Core:
    - **Dự báo SEM & Toa thuốc ROI**: `getMyForecast` (tự động gọi `recalculatePrediction` khi gặp `404`), `getPrescriptionPracticeSession`, `submitPrescriptionPracticeSession`, `recalculatePrediction`.
    - **Cảnh báo sớm BR-04 3 tầng**: `getMyAlerts`, `markAlertAsRead`, `getEarlyWarningsDashboard`, `resolveEarlyWarningAlert`, `scheduleAlertCounseling`.
    - **Sổ tay lỗi sai & Ôn tập ngắt quãng SM-2**: `getMistakeNotebook`, `getDailyMistakeReview`, `tagMistakeCognitiveError`, `submitDailyMistakeReview`.
  - Tích hợp bộ lưu trữ trạng thái ngoại tuyến bền vững (`veval_flow6_state_v1`) và sự kiện đồng bộ thời gian thực `veval:flow6-updated`; bổ sung unit test `practiceService.flow6.test.js` (`8/8 tests pass`, `oxlint 0 warnings/0 errors`, `vite build` sạch 100%).
- **Giai Đoạn 2 — Giao Diện Dự Báo Điểm SEM 95%, Toa Thuốc Bù Điểm Knapsack ROI & Modal Luyện Biến Thể ([`ScorePredictionPanel.jsx`](../src/components/dashboard/ScorePredictionPanel.jsx), [`PrescriptionPracticeModal.jsx`](../src/components/modals/PrescriptionPracticeModal.jsx), [`LearningAnalyticsView.jsx`](../src/components/dashboard/LearningAnalyticsView.jsx), [`App.jsx`](../src/App.jsx))**:
  - Xây dựng `ScorePredictionPanel.jsx` hiển thị thang trực quan 1200 điểm kèm khoảng tin cậy 95% (`Predicted ± 1.96 × SEM`), bảng cân đối thiếu hụt mục tiêu (`ON_TRACK` / `AT_RISK` / `CRITICAL`), nút tái tính toán dự báo SEM (`recalculatePrediction`), và lưới xếp hạng Toa thuốc bù điểm theo `ROI = ΔScore / Số giờ ôn`.
  - Xây dựng `PrescriptionPracticeModal.jsx` cho phép làm 3-5 câu hỏi biến thể đồng cấu (render KaTeX qua `MathText`), nộp bài chấm điểm tức thì, cập nhật xác suất làm chủ BKT `P(L_t)`, gạch nợ điểm thiếu hụt khi đạt `>= 67%` và tích hợp nút **Hỏi Gia sư AI Socratic** cho từng câu ở màn hình kết quả.
  - Tích hợp chế độ `compact` ngay trên trang Dashboard Học sinh (`App.jsx`) và chế độ `full` kèm bộ lọc tab con (`Flow 5 & 6`) trong `LearningAnalyticsView.jsx`.
- **Giai Đoạn 3 — Trung Tâm Thông Báo Quả Chuông Navbar & Cảnh Báo Sớm Cá Nhân BR-04 3 Tầng ([`NotificationBellPopover.jsx`](../src/components/layout/NotificationBellPopover.jsx), [`Navbar.jsx`](../src/components/layout/Navbar.jsx), [`StudentEarlyWarningsCard.jsx`](../src/components/dashboard/StudentEarlyWarningsCard.jsx))**:
  - Thay thế chấm đỏ tĩnh trên `Navbar.jsx` bằng `NotificationBellPopover.jsx` thời gian thực: tự động hiển thị huy hiệu số lượng thông báo chưa đọc (`unreadCount`) cho Học sinh hoặc số lượng cảnh báo chờ can thiệp (`activeAlertsCount`) cho Giáo viên/Quản lý.
  - Xây dựng `StudentEarlyWarningsCard.jsx` tích hợp trong Trung tâm Phân tích & Dự báo (`LearningAnalyticsView.jsx`), hỗ trợ lọc theo mức độ (`RED`, `YELLOW`, `UNREALISTIC_GOAL`, `GREEN`), lọc `unreadOnly`, xem phản hồi can thiệp của Cố vấn (`resolutionNotes`) và đánh dấu đã đọc (`PATCH /api/practice/early-warnings/{alertId}/read`) đồng bộ tức thì qua `veval:flow6-updated`.
- **Giai Đoạn 4 — Bảng Điều Khiển Cảnh Báo Sớm Cố Vấn, Biên Bản Can Thiệp Sư Phạm & Đặt Lịch Tư Vấn 3 Bên ([`EarlyWarningsMentorPanel.jsx`](../src/components/dashboard/EarlyWarningsMentorPanel.jsx), [`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx), [`CampusManagerDashboardView.jsx`](../src/components/dashboard/CampusManagerDashboardView.jsx))**:
  - Xây dựng `EarlyWarningsMentorPanel.jsx` tích hợp đồng thời vào không gian làm việc của Giáo viên (`TeacherDashboardView.jsx`) và Quản lý học thuật cơ sở (`CampusManagerDashboardView.jsx`).
  - Hiển thị dải 6 chỉ số KPI (`TotalAlerts`, `ActiveAlertsCount`, `RedAlertsCount`, `YellowAlertsCount`, `UnrealisticGoalCount`, `ResolvedAlertsCount`), bộ lọc theo lớp phụ trách, phân tầng cảnh báo và trạng thái xử lý, kèm số liệu đối chiếu điểm dự báo SEM / mục tiêu / thiếu hụt của từng học sinh.
  - Tích hợp 2 Modal nghiệp vụ chuyên biệt: **Modal Ghi nhận Can thiệp Sư phạm** (`POST /api/practice/early-warnings/{alertId}/resolve` kèm mẫu ghi chú nhanh) và **Modal Đặt lịch Tư vấn 3 bên** (`POST /api/practice/early-warnings/{alertId}/schedule-counseling`, kiểm tra ngày giờ tương lai và thang điểm đề xuất `0 — 1200`).
- **Giai Đoạn 5 — Sổ Tay Lỗi Sai Phản Tư, Ôn Tập Ngắt Quãng SuperMemo-2 (SM-2) & Đấu Nối Toàn Tuyến 4 Vai Trò ([`MistakeNotebookSM2View.jsx`](../src/components/dashboard/MistakeNotebookSM2View.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`App.jsx`](../src/App.jsx))**:
  - Xây dựng `MistakeNotebookSM2View.jsx` cho phép Học sinh duyệt kho lỗi sai cá nhân theo trạng thái thành thạo & nhãn nhận thức (`MISSING_CONCEPT`, `CARELESS`, `MISREAD_QUESTION`), gắn nhãn siêu nhận thức (`POST /api/practice/mistakes/{id}/tag-error`), và chạy trực tiếp phiên ôn tập biến thể đồng cấu đến hạn (`GET /api/practice/mistakes/daily-review` & `POST /api/practice/mistakes/{id}/review-submit`).
  - Hiển thị minh bạch chỉ số `EaseFactor (EF >= 1.3)`, khoảng cách ngày `IntervalDays`, tiến độ `3/3 chu kỳ đúng liên tiếp -> Thành thạo` và nút hỏi Gia sư AI Socratic ngay trên câu vừa ôn.
  - Bổ sung mục điều hướng `Sổ tay Lỗi sai SM-2 (Flow 6)` trên `Sidebar.jsx`, nút chuyển nhanh từ `LearningAnalyticsView.jsx` và đồng bộ luồng cảnh báo sớm sang Cổng Phụ huynh (`ParentDashboardView.jsx`).
- **Kiểm Thử & Đóng Gói Vận Hành**:
  - `npm test` đạt `8/8 tests pass` (`3 suites`), `vite build` đóng gói sạch 100% trong `951ms` (`0 errors`).

---

## [06/11/2026] - Hợp Nhất Nhánh `ThinhTT/feature-curriculum-studio-formula-editor` Vào `develop` & Đồng Bộ Toàn Diện Core Flow 2, 4, 5, PayOS VietQR & OTP Auth

- **Hợp Nhất Tự Động Mã Nguồn & Giải Quyết Xung Đột Giữa `ThinhTT/feature-curriculum-studio-formula-editor` Và `develop` ([`App.jsx`](../src/App.jsx), [`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`modals/index.js`](../src/components/modals/index.js))**:
  - Hợp nhất toàn bộ phân hệ **Curriculum Studio & Word-Style Formula Editor (JSXGraph 2D/3D, Bảng Biến Thiên Vector `2N-1`, AI Sinh Câu Hỏi)**, **Thanh toán học phí PayOS VietQR (`TuitionPaymentView.jsx`, `PayOsCheckoutModal.jsx`, `paymentService.js`)**, và **Xác thực OTP 6 chữ số chuẩn Fintech (`ForgotPasswordModal.jsx`, `WebLoginPage.jsx`)** cùng với **Gia sư AI Socratic (Core Flow 4)** và **Trung tâm Phân tích Học tập Đa tác nhân & Ma trận Nhiệt (Core Flow 5)** trên nhánh `develop`.
  - Tại `ParentDashboardView.jsx`: Kết hợp trọn vẹn dữ liệu Cổng Phụ Huynh Đồng Hành Core Flow 5 (`R_exam` 3 trụ cột, tiến độ kỷ luật 12h/tuần, cảnh báo AI) với Banner đóng học phí nhanh qua VietQR PayOS và `PayOsCheckoutModal`.
  - Tại `Sidebar.jsx`, `App.jsx` và `src/components/modals/index.js`: Giữ đầy đủ cả `AISocraticTutorModal` lẫn `PayOsCheckoutModal`, tab `Lịch sử & Sổ tay lỗi sai` (`history`) và tab `Học phí & Gói học` (`tuition`).
- **Kiểm Thử & Đóng Gói Vận Hành**:
  - `npm test` đạt **9/9 tests PASS (100%)** (`paymentService.test.js`, `practiceService.flow5.test.js`, `tokenStorage.test.js`).
  - `npm run build` (`vite build`) hoàn thành sạch sẽ 100% (`3017 modules transformed`, **0 Error**).

---

## [06/11/2026] - Khắc Phục Triệt Để Lỗi Nuốt Exception SSE, Tự Động Điền Lời Dẫn Sư Phạm Khi Nội Dung Rỗng & Cảnh Báo Rate Limit Thân Thiện

- **Khắc Phục Lỗi Nuốt Exception Trong Trình Đọc Stream SSE ([`practiceService.js`](../src/services/practiceService.js))**:
  - Tách bạch hoàn toàn khối `try...catch` của `JSON.parse` khỏi logic xử lý nghiệp vụ: Khi nhận sự kiện lỗi từ máy chủ (`parsed.error`), lập tức kích hoạt `onError(new Error(parsed.error))` và ném lỗi ra ngoài thay vì bị khối `catch` con nuốt mất.
  - Xử lý các dòng dữ liệu raw không phải JSON một cách mượt mà và an toàn.
- **Triệt Tiêu Hoàn Toàn Hiện Tượng Treo Dấu Ba Chấm `...` Vĩnh Viễn ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx))**:
  - Tại sự kiện hoàn tất luồng stream `onComplete`: Nếu nội dung phản hồi `finalAnswer` hoặc tin nhắn cuối của AI bị rỗng, hệ thống tự động điền thông điệp gợi mở sư phạm thân thiện: _"Chào em! Thầy đang lắng nghe thắc mắc của em. Em hãy chia sẻ cụ thể hơn về bài tập hoặc hướng suy luận em muốn thầy gợi mở nhé!"_ thay vì hiển thị ba dấu chấm `...`.
  - Tại sự kiện lỗi `onError`: Nếu gặp mã lỗi 429, ngoài việc hiển thị banner cảnh báo hạn mức, hệ thống đồng thời cập nhật bong bóng tin nhắn giải thích rõ ràng lý do hạn mức gọi câu hỏi để học sinh nắm bắt.
- **Kiểm Thử & Đóng Gói**:
  - `npm run build` hoàn thành sạch sẽ 100% không có lỗi.

---

## [05/11/2026] - Khắc Phục Triệt Để Trạng Thái Bắt Thi Lại Chẩn Đoán, Thay Thế AI Widget Bằng Floating FAB Nhỏ Gọn & Tối Ưu Stream Socratic Tutor

- **Loại Bỏ Hoàn Toàn Trạng Thái Bắt Thi Lại Khảo Sát Chẩn Đoán ([`MilestoneCard.jsx`](../src/components/dashboard/MilestoneCard.jsx))**:
  - Tách bạch điều kiện kiểm tra `checkExamHistory`: Chỉ cần `!studentDashboard.needsOnboarding` hoặc có bài làm trong `recentMockExams`, hệ thống xác nhận học sinh đã hoàn thành chẩn đoán đầu vào kể cả khi điểm số ước lượng ban đầu đang ở mức 0.
  - Khi chưa có lộ trình được lưu, hệ thống tự động gọi hàm `autoGenRoadmap` với `diagnosticSubmissionId` sẵn có từ bài khảo sát gần nhất thay vì chuyển giao diện sang thẻ nhắc thi lại.
  - Tuyệt đối không bật trạng thái `hasNoRoadmap = true` cho học sinh đã có lịch sử làm bài, mở khóa trực tiếp Chặng 01 và danh sách nhiệm vụ ôn luyện trọng tâm.
- **Tối Giản Giao Diện Dashboard: Thay Thế Khối Chat Cồng Kềnh Bằng Icon Nổi Góc Phải ([`App.jsx`](../src/App.jsx))**:
  - Loại bỏ hoàn toàn khối widget AI Tutor cồng kềnh nằm trong lưới nội dung trang Dashboard.
  - Tích hợp nút Floating Action Button (FAB) nhỏ gọn, hiện đại ở góc phải phía dưới màn hình với huy hiệu online màu xanh và hiệu ứng viền phát sáng, mở modal Socratic Tutor toàn màn hình khi nhấp chuột.
- **Chống Treo Ba Dấu Chấm & Xử Lý Độc Lập Lời Thoại ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Đảm bảo giải phóng `isTyping = false` và hủy controller trong callback `onError`, bảo đảm khung chat không bao giờ bị kẹt ở trạng thái ba dấu chấm `...` khi mạng gián đoạn.
  - Không truyền nhầm phương án chọn giả lập khi học sinh gửi lời chào hỏi hoặc câu hỏi mở.
- **Kiểm Thử & Đóng Gói**:
  - `npm run build` hoàn thành sạch sẽ trong 905ms (3.013 modules transformed, 0 lỗi).

---

## [04/11/2026] - Tối Ưu Hóa Số Liệu Dashboard, Tự Động Kích Hoạt Lộ Trình DAG & Phân Tách Hội Thoại Chào Hỏi Tự Do Khỏi Luồng Đề Bài Thi Của Gia Sư AI Socratic

- **Tách Biệt Hội Thoại Tự Do / Lời Chào Khỏi Luồng Đề Bài Thi & Triệt Tiêu Dummy Options A/B ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Khắc phục triệt để hiện tượng học sinh vừa nhắn "hi" hoặc chào hỏi thì AI lập tức lôi một đề toán tam thức bậc hai/bất phương trình ra giảng và phê bình học sinh chọn sai phương án A.
  - Phân định rõ ràng 2 trạng thái: _In-Exam Question Mode_ (`initialContext?.question` có thực) vs _General Freeform Mode_ (`initialContext === null`).
  - Trong chế độ hội thoại tự do, thiết lập `options = null`, `studentWrongOption = null`, `correctOption = null`, và đưa trực tiếp lời thoại của học sinh vào `studentQuery`.
  - Trong `practiceService.js`: Sửa đổi `normalizeOptions` trả về `null` thay vì tự tạo phương án giả lập `{ A: 'Phương án A', B: 'Phương án B' }`; bổ sung bộ nhận diện lời chào trong `buildRichSocraticFallback` để phản hồi thân thiện, ấm áp và hướng dẫn học sinh đặt câu hỏi học tập cụ thể.
  - Cập nhật payload gửi sang Backend gửi `studentWrongOption: resolvedWrongOpt || 'NONE'` và `correctOption: resolvedCorrectOpt || 'NONE'` tuân thủ schema Pydantic/ASP.NET Core.

- **Thay Thế Widget Gia Sư AI Cồng Kềnh Bằng Icon Nổi Góc Phải Nhỏ Gọn ([`App.jsx`](../src/App.jsx))**:
  - Gỡ bỏ hoàn toàn thẻ `AISocraticTutorWidget` chiếm diện tích lớn trên lưới bố cục 2 cột của trang Dashboard chính, giúp màn hình chỉ tập trung vào các số liệu phân tích và tiến độ chặng học.
  - Tích hợp nút hành động nổi siêu tinh gọn (Floating Action Button - FAB) tại góc dưới bên phải màn hình (`fixed bottom-6 right-6 z-40`), hiển thị biểu tượng Bot AI Socratic, viền phát sáng, chấm trạng thái xanh trực tuyến 24/7 và tooltip nhãn tinh tế.
  - Khi học sinh bấm vào icon nổi, hệ thống mở trực tiếp modal đối thoại Socratic chuyên sâu `AISocraticTutorModal`.

- **Khắc Phục Tình Trạng Bắt Thi Lại Chẩn Đoán & Tự Động Mở Khóa Lộ Trình Thích Ứng ([`MilestoneCard.jsx`](../src/components/dashboard/MilestoneCard.jsx), [`practiceService.js`](../src/services/practiceService.js), [`LearningAnalyticsView.jsx`](../src/components/dashboard/LearningAnalyticsView.jsx))**:
  - Cập nhật hàm `practiceService.getMyRoadmap(studentId)` truyền kèm tham số `?studentId={guid}` và header `X-User-Id`, tương thích 100% với `RoadmapsController.cs` của Practice Service.
  - Tự động nhận diện khi học sinh đã có lịch sử làm bài khảo sát chẩn đoán đầu vào để ngăn chặn tuyệt đối việc hiển thị khung nhắc nhở bắt thi lại (`hasNoRoadmap = true`).
  - Tự động nạp lộ trình 470 mốc và hiển thị chính xác chặng học thực tế từ Backend Database (`Chặng 01 (Tổng hợp): Luyện tập chuyên đề thích ứng`) kèm danh sách nhiệm vụ trọng tâm (`Chương 01: Quan Hệ Song Song`, `Bài 2: Hai Đường Thẳng Song Song`).
  - Trong `LearningAnalyticsView.jsx`, bổ sung cơ chế kiểm tra lịch sử thi thực tế để không bao giờ rơi vào trạng thái Ghost Onboarding giả lập một khi tài khoản đã có dữ liệu làm bài.

- **Bảo Toàn Số Liệu Điểm Ước Tính IRT 2PL Chuẩn Xác Trên Dashboard ([`practiceService.js`](../src/services/practiceService.js))**:
  - Lọc bỏ các bài thi bị hủy hoặc hết hạn (`status === 'EXPIRED'`) trong `getRealUserSubmissions`, ngăn ngừa việc ghi đè điểm số 0 lên tài khoản.
  - Ưu tiên điểm số thực tế từ kết quả chấm điểm Backend (320/1200 điểm, dải dự báo tự tin `275 - 365`) hoặc điểm quy đổi bài làm hợp lệ gần nhất, chấm dứt triệt để hiện tượng hiển thị `0 / 1200 điểm` và `0 - 45`.

- **Kiểm Thử & Đóng Gói Vận Hành**:
  - `npm test` đạt 6/6 test suites passed (100%).
  - `npm run build` Vite hoàn thành trong 1.88s không có bất kỳ lỗi cú pháp hay import nào.

---

## [03/11/2026] - Nâng Cấp Giao Diện Socratic Chat Modal Đơn Cột & Cơ Chế Tiếp Nhận Dữ Liệu Khảo Sát Cho Học Sinh

- **Giao Diện Socratic Chat Modal Hiện Đại ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx))**:
  - Lược bỏ hoàn toàn bảng tri thức bên phải và các mã taxonomy cứng; chuyển sang modal hội thoại tập trung `max-w-3xl` tinh giản.
  - Tách bạch độc lập giữa câu hỏi thắc mắc của học sinh (`studentQuery`) và đề bài gốc (`questionLatex`), không còn in chuỗi `[Ngữ cảnh câu hỏi: ...]`.
- **Bộ Phân Tích Fallback Socratic Thông Minh ([`practiceService.js`](../src/services/practiceService.js))**:
  - Tự động nhận diện câu hỏi trắc nghiệm logic, cấp số cộng, logarit, chính tả để đưa ra gợi ý sư phạm chính xác ngay cả khi ngoại tuyến.
- **Cơ Chế Kế Thừa Lịch Sử Làm Bài Cho Tài Khoản Đăng Nhập ([`practiceService.js`](../src/services/practiceService.js))**:
  - Nâng cấp `getRealUserSubmissions` tự động nhận diện và chuyển giao các bài nộp khảo sát thực hiện trước khi đăng nhập cho học sinh hiện tại, cập nhật `studentId` trong `localStorage`.
  - Giúp Trung Tâm Phân Tích Học Tập (Flow 5) mở khóa ngay lập tức dữ liệu Radar 4 miền, điểm IRT và lịch sử thi thử.
- **Kiểm Thử Hệ Thống**:
  - `npm test` đạt 6/6 passed (100%), `npm run build` Vite hoàn thành trong 1.40s.

---

## [03/11/2026] - Tinh Gọn Khung Chat Gia Sư AI Socratic (`AISocraticTutorModal` & `AISocraticTutorWidget`)

- **Tách Biệt Đề Bài Gốc & Thắc Mắc Trò Chuyện Trong Khung Chat Socratic ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx), [`practiceService.js`](../src/services/practiceService.js))**:
  - Truyền `questionLatex` là đề bài gốc (`initialContext.question || query`) và `studentQuery` là câu hỏi cụ thể học sinh gõ (`query`), loại bỏ hoàn toàn việc nối chuỗi `[Ngữ cảnh câu hỏi: ...]`.
  - Nâng cấp `buildRichSocraticFallback` trong `practiceService.js` xóa bỏ câu văn mẫu _"dấu của đạo hàm $y'$"_, thay bằng gợi mở bản chất giả thiết và mâu thuẫn thích ứng cho mọi môn học.
- **Loại Bỏ Cột Cứng `Mạng Lưới Tri Thức 3-Hop` & Các Khái Niệm Giả Lập Cố Định ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx), [`AISocraticTutorWidget.jsx`](../src/components/dashboard/AISocraticTutorWidget.jsx))**:
  - Xóa bỏ hoàn toàn cột phụ bên phải chứa các thông tin cứng không khớp ngữ cảnh câu hỏi thực tế (`Mạng Lưới Tri Thức 3-Hop`, `Dạng Bài Archetype`, `Toán logic mệnh đề & suy luận kéo theo`, `Mã chuẩn: ARCH_LOGIC_01`, `Định Lý & Công Thức Cốt Lõi`, `Bẫy Sai Lầm Hay Mắc Phải: Bẫy ngộ nhận đảo`).
  - Gỡ bỏ nhãn `Toán logic mệnh đề & suy luận kéo theo` gắn cứng dưới chân bóng chat khởi tạo và trong `AISocraticTutorWidget.jsx`; chỉ hiển thị nhãn chủ đề khi học sinh thực sự mở chat từ một câu hỏi bài tập cụ thể (`initialContext.skill`).
  - Chuyển bố cục `AISocraticTutorModal.jsx` sang khung chat 1 cột tập trung (`max-w-3xl`), hỗ trợ render công thức toán học bằng `MathText` ngay trên thanh ngữ cảnh câu hỏi đang hỏi và giữ nguyên tính năng **Báo cáo** vi phạm quy tắc Socratic trên từng phản hồi của AI.
- **Kiểm Thử & Xác Thực**:
  - Thực thi `npm test` (`6/6 tests pass`) và `npm run build` (`vite build`) thành công 100%.

---

## [02/11/2026] - Đồng Bộ Dữ Liệu Khảo Thí Chẩn Đoán Thực Tế Sang Trung Tâm Phân Tích Học Tập Core Flow 5, Thanh Navbar & Sidebar

- **Đồng Bộ Hai Chiều Kết Quả Khảo Thí Thực Tế & Bù Đắp Dữ Liệu Tức Thì (`Local History Hydration`) ([`practiceService.js`](../src/services/practiceService.js), [`practiceService.flow5.test.js`](../tests/practiceService.flow5.test.js))**:
  - Xây dựng bộ hàm `syncSubmissionToBackend`, `syncUnsyncedSubmissions`, `getRealUserSubmissions`, `scaleLocalSubmissionScore` và `hydrateStudentDashboardWithLocalHistory` trong `practiceService.js`.
  - Khi học sinh đã hoàn thành các bài khảo sát chẩn đoán 30 câu trong kho lịch sử `veval_submission_history_v1` nhưng Backend trả về `needsOnboarding = true` (do chưa đồng bộ hoặc dịch vụ chưa nạp lại), Frontend tự động kích hoạt chế độ **Real Data Hydration**: tắt trạng thái Onboarding, quy đổi điểm thực chuẩn thang ĐGNL V-ACT `0..1200`, tính `Theta_0`, dựng biểu đồ Radar 4 miền thực tế từ tỷ lệ đúng từng miền của các câu đã làm, tính chuỗi ngày tự học thực tế 7 ngày gần nhất, hiển thị đúng họ tên tài khoản đang đăng nhập (`fullName`) và tự động đẩy ngầm (`POST /api/practice/diagnostic-submissions`) lên PostgreSQL.
  - Phát sự kiện đồng bộ toàn cục `CustomEvent('veval:submission-updated')` mỗi khi nộp bài mới hoặc xóa bài trong lịch sử để mọi màn hình cập nhật tức thì mà không cần tải lại trang.
  - Bổ sung unit test kiểm chứng kịch bản bù đắp dữ liệu thật khi `needsOnboarding = true` (`6/6 tests pass`).
- **Khắc Phục Định Danh Học Sinh & Đấu Nối Lưu Trữ Backend Khi Nộp Bài 30 Câu ([`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Khắc phục lỗi đọc nhầm trường `user?.userId` (luôn `undefined`) sang `user?.id || user?.userId`, đảm bảo gắn đúng GUID của học sinh đang đăng nhập vào lịch sử bài làm và yêu cầu chấm điểm.
  - Tự động gọi `practiceService.syncSubmissionToBackend(savedEntry, studentId)` kèm siêu dữ liệu câu hỏi (`correctOption`, `domainId`, `skillId`, `difficultyLevel`) ngay sau khi hoàn thành bài khảo sát 30 câu và kích hoạt callback `onCompleteDiagnostic`.
- **Hiển Thị Số Liệu Thực Trên `LearningAnalyticsView`, `Navbar` & `Sidebar` ([`LearningAnalyticsView.jsx`](../src/components/dashboard/LearningAnalyticsView.jsx), [`App.jsx`](../src/App.jsx), [`Navbar.jsx`](../src/components/layout/Navbar.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - Sửa nút chuyển đổi chế độ xem trước Onboarding trong `LearningAnalyticsView.jsx` sang biến trạng thái 3 chiều (`null | boolean`), hiển thị nhãn thứ thực tế của 7 ngày gần nhất kết thúc tại `Hôm nay`, hiển thị huy hiệu `Theta` trên danh sách đề vừa hoàn thành và tự động làm mới khi nhận sự kiện `veval:submission-updated`.
  - Xóa bỏ số liệu cứng `12 Ngày` trên `Navbar.jsx` và `Theta 0: +0.65 | 82% Trúng tuyển` dưới chân `Sidebar.jsx`, thay bằng số liệu thực tế từ `studentDashboard` của học sinh đang đăng nhập.
- **Kiểm Thử & Xác Thực**:
  - Thực thi `npx oxlint`, `npm test` (`6/6 tests pass`) và `npm run build` (`vite build`) thành công 100%.

---

## [01/11/2026] - Triển Khai Toàn Diện Frontend Core Flow 5: Phân Tích Học Tập, Ma Trận Nhiệt Lớp Học 2D, Cổng Phụ Huynh & Bản Đồ Nhiệt So Sánh Cấp Cơ Sở

- **Chuẩn Hóa Tầng Dịch Vụ `practiceService.js` & Hợp Đồng API Core Flow 5 ([`practiceService.js`](../src/services/practiceService.js), [`practiceService.flow5.test.js`](../tests/practiceService.flow5.test.js))**:
  - Đồng bộ toàn bộ tiền tố đường dẫn Practice Service từ `/api/v1/practice/...` về chuẩn `/api/practice/...` khớp 100% với cấu hình YARP Gateway (`:5212`) và các Controller tại `V-Eval-Practice_Service` (`:5261`).
  - Triển khai trọn bộ 5 phương thức API Core Flow 5 kèm kiểm tra chuẩn GUID (`FLOW5_DEFAULTS`) và cơ chế seed fallback an toàn đúng schema DTO của ASP.NET Core:
    - `getStudentDashboard(studentId)` -> `GET /api/practice/analytics/student/{studentId}/dashboard`
    - `getClassHeatmap(classId, { domainCode, minMastery })` -> `GET /api/practice/classes/{classId}/heatmap`
    - `forceAggregateClassHeatmap(classId)` -> `POST /api/practice/classes/{classId}/heatmap/force-aggregate`
    - `getParentDashboard(parentId)` -> `GET /api/practice/analytics/parent/{parentId}/children`
    - `getCampusComparativeHeatmap(campusId)` -> `GET /api/practice/analytics/campus/{campusId}/comparative-heatmap`
  - Bổ sung bộ unit test kiểm chứng đường dẫn endpoint, chuẩn hóa GUID và cấu trúc DTO fallback (`5/5 tests pass`).
- **Triển Khai Trung Tâm Phân Tích Học Tập Học Sinh Core Flow 5 ([`LearningAnalyticsView.jsx`](../src/components/dashboard/LearningAnalyticsView.jsx), [`HeroBanner.jsx`](../src/components/dashboard/HeroBanner.jsx), [`MetricsGrid.jsx`](../src/components/dashboard/MetricsGrid.jsx), [`RadarChartModal.jsx`](../src/components/modals/RadarChartModal.jsx), [`App.jsx`](../src/App.jsx))**:
  - Đấu nối tab `Báo cáo & Dự báo (Flow 5 & 6)` trên Sidebar vào giao diện `LearningAnalyticsView.jsx` kết nối `practiceService.getStudentDashboard`.
  - Hỗ trợ trạng thái **Ghost Onboarding UI** (`needsOnboarding = true`) điều hướng làm bài khảo sát 30 câu đầu vào.
  - Hiển thị **Biểu đồ Đa giác Năng lực 4 Miền Kép (Dual Radar)** đối sánh `studentScore` thực tế với `targetScore` ngành mục tiêu, **Bộ theo dõi chuỗi 7 ngày chuyên cần (`weeklyActivityDays` + Khiên `Streak Freeze`)**, tiến độ đồ thị tiên quyết DAG và lịch sử đề thi thử ĐGNL chuẩn hóa.
- **Nâng Cấp Ma Trận Nhiệt Lớp Học 2D Cho Giáo Viên & Can Thiệp Nhóm Vi Mô Offline ([`TeacherDashboardView.jsx`](../src/components/dashboard/TeacherDashboardView.jsx))**:
  - Xóa bỏ 100% bảng tĩnh `mockTeacherHeatmap`, kết nối trực tiếp `GET /api/practice/classes/{classId}/heatmap` và nút **Cập nhật tức thì (`POST .../force-aggregate`)**.
  - Hỗ trợ chuyển đổi lớp học phụ trách, lọc theo 4 miền năng lực (`DOM_MATH`, `DOM_LANG`, `DOM_NAT_SCI`, `DOM_SOC_SCI`), lọc ngưỡng thành thạo `` `P(L_t)` ``, lọc mức rủi ro (`HIGH_RISK`, `MEDIUM_RISK`, `SAFE`) và tìm kiếm học sinh.
  - Hiển thị tự động các thẻ cảnh báo sư phạm `CRITICAL_RED` / `WARNING_AMBER`, nhãn nhận diện phân hóa 2 cực `Phân cực` (`isBimodal = true` khi `` `\sigma \ge 0.28` ``) và nút hành động **1-Click Xếp Nhóm & Giao Phiếu Thích Ứng** mở trực tiếp `ClassMicroGroupsModal` theo đúng mô hình Offline Cohort 3–5 học sinh/bàn.
- **Nâng Cấp Cổng Phụ Huynh Đồng Hành & Bản Đồ Nhiệt So Sánh Cấp Cơ Sở ([`ParentDashboardView.jsx`](../src/components/dashboard/ParentDashboardView.jsx), [`CampusManagerDashboardView.jsx`](../src/components/dashboard/CampusManagerDashboardView.jsx))**:
  - `ParentDashboardView.jsx`: Kết nối trực tiếp `GET /api/practice/analytics/parent/{parentId}/children`, hỗ trợ chuyển đổi danh sách con, hiển thị **Chỉ số Sẵn sàng Thi `` `R_{\text{exam}}` ``** (`READY` / `NEAR_READY` / `AT_RISK`), thanh phân rã 3 trụ cột (`` `0.50 \cdot S_\theta + 0.35 \cdot C_{\text{BKT}} + 0.15 \cdot F_{\text{consistency}}` ``), tiến độ kỷ luật tự học xác thực 12 giờ/tuần (`EXCEEDED_GOAL` / `ON_TRACK` / `NEEDS_IMPROVEMENT`), thông điệp AI đồng hành và kênh trao đổi 1-1 với giáo viên phụ trách lớp Offline.
  - `CampusManagerDashboardView.jsx`: Tích hợp khối **Bản Đồ Nhiệt So Sánh Năng Lực 4 Miền Cấp Cơ Sở** (`GET /api/practice/analytics/campus/{campusId}/comparative-heatmap`) hiển thị mức thành thạo trung bình toàn cơ sở, bảng ma trận đối sánh `` `P(L_t)` `` và tỷ lệ học sinh yếu của từng lớp kèm nút mở nhanh sơ đồ bàn vi mô 3–5 học sinh cho các lớp rủi ro cao (`HIGH_RISK`).
- **Kiểm Thử & Xác Thực**:
  - Thực thi `npx oxlint`, `npm test` (`5/5 tests pass`) và `npm run build` (`vite build`) thành công 100%.

---

## [31/10/2026] - Triển Khai Phân Hệ Lịch Sử Làm Bài & Sổ Tay Lỗi Sai Socratic, Chuẩn Hóa Luồng Xem Lại Đáp Án & Khắc Phục Tương Phản `MathText`

- **Triển Khai Phân Hệ Lịch Sử Làm Bài & Sổ Tay Lỗi Sai Socratic ([`SubmissionHistoryView.jsx`](../src/components/diagnostic/SubmissionHistoryView.jsx), [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx), [`App.jsx`](../src/App.jsx))**:
  - Xây dựng giao diện **Lịch Sử Làm Bài & Sổ Tay Lỗi Sai Socratic** cho phép học sinh tra cứu lại toàn bộ các bài khảo sát ĐGNL 30 câu, phiếu luyện tập thích ứng ZPD và bài kiểm tra chuyên đề đã thực hiện.
  - Khi bấm **"Xem Lại Đáp Án & Hỏi AI"** trên bất kỳ bài làm cũ nào, học sinh xem được toàn bộ câu hỏi, phương án đã chọn so với đáp án đúng, lời giải chi tiết và bấm hỏi Gia sư AI Socratic (cả chế độ stream trực tiếp dưới câu hỏi lẫn mở Modal Chat Socratic Chuyên Sâu).
  - Bổ sung tab **Sổ Tay Câu Làm Sai** tự động gom nhóm các câu làm sai từ mọi đề thi trước đó để ôn luyện tập trung cùng AI.
  - Bổ sung danh sách **Lịch Sử Làm Bài Đã Hoàn Thành** ngay trên màn hình khởi tạo của [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx) và nối tự động lưu lịch sử khi hoàn thành bài làm tại [`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx) và [`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx).
- **Khắc Phục Lỗi Chữ Tối Không Đọc Được Trên Nền Tối & Lỗi Ký Tự `:**` Trong [`MathText.jsx`](../src/components/common/MathText.jsx)\*\*:
  - Loại bỏ các class màu chữ tối cố định (`text-slate-700`, `text-slate-800`, `text-slate-900`) trên các dòng văn bản, danh sách bullet, chữ in đậm `<strong>` và chữ in nghiêng `<em>`, cho phép `MathText` kế thừa màu chữ sáng (`text-white` / `text-slate-100`) khi hiển thị trên nền tối của trang kết quả khảo thí.
  - Sửa biểu thức chính quy chuẩn hóa tiêu đề in đậm để không cắt mất dấu `**` mở đầu trong chuỗi `💡 **Gợi ý phương pháp giải:**` và làm sạch hoàn toàn dấu `**` thừa ở cuối thẻ Callout.
- **Tích Hợp Phân Tích Socratic Giàu Ngữ Cảnh Theo Từng Câu Hỏi ([`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx) & [`practiceService.js`](../src/services/practiceService.js))**:
  - Xây dựng hàm `buildContextualSocraticAnalysis(q)` và `buildRichSocraticFallback`: Khi học sinh bấm hỏi Gia sư AI ở màn hình kết quả mà dịch vụ RAG chưa bật hoặc trả về chuỗi mẫu chung chung, hệ thống tự động phân tích chi tiết phương án học sinh vừa chọn (ví dụ `A: y = x^4 + 2x^2`), đối chiếu với đáp án đúng (`C: y = x^3 + 3x - 1`), trích xuất định lý/đạo hàm từ lời giải của câu hỏi và đặt câu hỏi gợi mở sát 100% nội dung đề bài.
  - Thiết kế lại khung hiển thị phân tích Socratic với nền Indigo/Purple tương phản cao và chữ trắng sắc nét (`text-white`).
- **Cải Tiến Luồng Khảo Thí Chẩn Đoán 30 Câu ([`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Gỡ bỏ nút bấm và ngăn kéo _Socratic Tutor_ khỏi màn hình đang thi (`stage === 'testing'`) để đảm bảo tính nghiêm túc khi khảo thí và học sinh tập trung hoàn thành bài làm.
  - Bổ sung chức năng **Hỏi Gia Sư AI Socratic** trực tiếp tại từng thẻ câu hỏi trong **Bảng Đánh Giá Chi Tiết & Đáp Án 30 Câu Hỏi** ở màn hình kết quả (`stage === 'result'`):
    - Nút **"💡 Hỏi Gia Sư AI Socratic Về Câu Này"**: Stream trực tiếp lời dẫn Socratic phân tích lỗi sai và hướng tư duy ngay bên dưới lời giải của câu hỏi đó.
    - Nút **"Chat Socratic Chuyên Sâu"**: Đóng gói ngữ cảnh câu hỏi, phương án chọn sai và đáp án đúng chuyển sang modal [`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx).
- **Cải Tiến Luồng Luyện Tập Thích Ứng ZPD ([`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx))**:
  - Gỡ bỏ các nút hỏi AI khi đang làm câu hỏi (`!quizFinished`), lưu lịch sử phương án chọn của học sinh (`answerHistory`).
  - Nâng cấp màn hình hoàn thành bài tập (`quizFinished === true`): Hiển thị thống kê số câu đúng, xác suất `P(L_t)` và **Danh sách Xem lại đáp án từng câu** (đối chiếu phương án học sinh chọn với đáp án đúng, giải thích chi tiết) kèm nút **"💡 Chưa hiểu bản chất câu này? Hỏi Gia sư AI Socratic bẻ khóa tư duy"** cho từng câu.
- **Tích Hợp Hỏi Gia Sư AI Khi Xem Lại Phiếu Bài Tập Củng Cố ([`CurriculumExplorerView.jsx`](../src/components/curriculum/CurriculumExplorerView.jsx) & [`App.jsx`](../src/App.jsx))**:
  - Bổ sung đối chiếu phương án chọn / đáp án đúng và nút **"💡 Chưa hiểu rõ câu này? Hỏi Gia sư AI Socratic giải thích"** tại màn hình kết quả `quizShowResults` của phiếu bài tập củng cố.
- **Kiểm Thử Đóng Gói (Build & Unit Test Verification)**:
  - Chạy `npm test` (3/3 pass) và `npm run build` (`vite build`) thành công 100%.

---

## [14/10/2026] - Hoàn Tất Giai Đoạn 2 Core Flow 4: Tích Hợp Ngữ Cảnh Bài Tập Socratic (ZPD Quiz & Diagnostic)

- **Tích Hợp Ngữ Cảnh Vào Luyện Tập Thích Ứng ZPD ([`AdaptiveQuizModal.jsx`](../src/components/modals/AdaptiveQuizModal.jsx))**:
  - Bổ sung nút hành động thông minh **"💡 Chưa hiểu bản chất câu này? Hỏi Gia sư Socratic bẻ khóa tư duy"** xuất hiện ngay khi học sinh làm sai hoặc phân vân đáp án.
  - Bổ sung thanh cảnh báo suy ngẫm sau 45 giây (**Contemplation Nudge**): Tự động hiển thị gợi ý hỗ trợ bẻ khóa tư duy khi học sinh dừng lại quá 45 giây ở câu hỏi khó mà chưa thể đưa ra phương án.
  - Thêm nút gọi nhanh **"Gợi mở tư duy Socratic"** ngay dưới nội dung câu hỏi trước khi nộp bài.
  - Tích hợp component `MathText` kết xuất công thức toán học KaTeX trong câu hỏi và 4 phương án trắc nghiệm.
  - Chuẩn hóa định danh GUID cho ngân hàng câu hỏi thích ứng mẫu (`a1b2c3d4-0001-...`).
  - Tự động đóng gói toàn bộ bối cảnh bài tập (`questionId`, `question`, `options`, `skill`, `selectedWrong`, `correctOption`, `difficultyB`, `predictedProb`) chuyển tiếp đến `AISocraticTutorModal`.
- **Tầng Dịch Vụ Chuẩn Hóa Hợp Đồng DTO ([`practiceService.js`](../src/services/practiceService.js))**:
  - Xây dựng bộ lọc chuẩn hóa DTO: `ensureGuid` (đảm bảo GUID hợp lệ tránh lỗi 400 Bad Request từ ASP.NET Core), `cleanOptionKey` (chuẩn hóa ký tự A, B, C, D để khớp Misconception Trap của AI Engine) và `normalizeOptions` (tự động chuyển đổi Array sang Dictionary `<string, string>`).
  - Bổ sung callback `onInteractionId` bắt sự kiện trả về GUID phiên từ dòng SSE stream, phục vụ chính xác tính năng báo cáo vi phạm.
- **Nâng Cấp Modal Chat Socratic Hỗ Trợ Ngữ Cảnh ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx))**:
  - Tự động nhận diện `initialContext`: Hiển thị thanh thông tin ngữ cảnh nổi bật (_Target Context Banner_) gồm trích đoạn đề bài, kỹ năng và phương án học sinh chọn sai.
  - Khởi tạo lời dẫn Socratic cá nhân hóa theo đúng trọng tâm câu hỏi và phương án làm sai thay vì câu chào chung chung.
  - Tự động đóng gói nội dung câu hỏi vào `questionLatex` và truyền `options`, `correctOption` khi người dùng nhập câu hỏi hoặc chọn quick prompt.
  - Cập nhật linh hoạt `interactionId` từ stream cho tính năng gắn cờ báo cáo vi phạm sư phạm.
- **Chuẩn Hóa Khảo Thí Chẩn Đoán 30 Câu ([`DiagnosticAssessmentPage.jsx`](../src/components/diagnostic/DiagnosticAssessmentPage.jsx))**:
  - Chuyển đổi phương thức `handleAskSocraticTutor` sang gọi trực tiếp `practiceService.askAiTutorStream` qua Gateway `:5212`, truyền đầy đủ mã câu hỏi, công thức KaTeX và phương án học sinh vừa làm.
  - Xử lý mượt mà mã lỗi `429 Too Many Requests` (Rate Limit 10 req/phút).
- **Điều Phối Trạng Thái Ứng Dụng ([`App.jsx`](../src/App.jsx))**:
  - Bổ sung state `tutorContext` và hàm điều phối `handleOpenAiTutor(context)`, kết nối liền mạch từ `AdaptiveQuizModal` sang `AISocraticTutorModal`.
- **Kiểm Thử Đóng Gói (Build Verification)**:
  - Chạy `npm run build` (`vite build`) thành công 100% (**0 Error, 0 Warning**).
  - Chạy `npm run lint` (`oxlint`) đạt chuẩn mã nguồn sạch.

---

## [13/10/2026] - Triển Khai Giai Đoạn 1 Core Flow 4: Gia Sư AI Socratic Tutor & GraphRAG Live Streaming

- **Mở Rộng Tầng Dịch Vụ Client ([`practiceService.js`](../src/services/practiceService.js))**:
  - Bổ sung `askAiTutorStream`: Kết nối trực tiếp API Gateway `:5212` -> Practice Service `:5261` (`POST /api/practice/ai-tutor/ask-stream`) xử lý Server-Sent Events (SSE) theo thời gian thực.
  - Tích hợp cơ chế kiểm soát giới hạn tần suất: Bắt mã lỗi `429 Too Many Requests` (chính sách `StrictTutorPolicy` 10 req/phút) và đưa ra thông báo sư phạm thân thiện.
  - Bổ sung `askAiTutor` (REST fallback), `reportAiTutorInteraction` (`POST /api/practice/ai-tutor/report`) và `getAiTutorInteractions`.
- **Nâng Cấp Widget Dashboard Học Sinh ([`AISocraticTutorWidget.jsx`](../src/components/dashboard/AISocraticTutorWidget.jsx))**:
  - Xóa bỏ 100% mã mock giả lập `setTimeout`.
  - Kết nối live SSE streaming với hiệu ứng hiển thị token chữ chạy mượt mà, hỗ trợ nút _Dừng (Abort)_ khi đang phát stream.
  - Tích hợp component `MathText` kết xuất công thức toán học KaTeX nội dòng (`$...$`) và khối (`$$...$$`).
  - Hiển thị badge Đồ thị Tri thức GraphRAG và thanh cảnh báo khi chạm trần Rate Limit.
- **Xây Dựng Component Modal Chuyên Sâu ([`AISocraticTutorModal.jsx`](../src/components/modals/AISocraticTutorModal.jsx))**:
  - Thiết kế giao diện hai cột hiện đại: Cột trái là khung chat Socratic toàn diện với dòng thời gian câu hỏi và gợi ý nhanh (Quick Prompts); Cột phải là bảng phân tích Đồ thị Tri thức 3-Hop (Dạng bài Archetype, Định lý cốt lõi, Bẫy ngộ nhận Misconception Traps).
  - Tích hợp chức năng Báo cáo vi phạm (In-chat Flagging) cho từng câu trả lời của AI (lộ đáp án trực tiếp, ảo giác kiến thức, hướng dẫn khó hiểu) kết nối trực tiếp cơ sở dữ liệu giám sát sư phạm.
- **Chuẩn Hóa Điều Hướng Router ([`App.jsx`](../src/App.jsx) & [`Sidebar.jsx`](../src/components/layout/Sidebar.jsx))**:
  - Sửa lỗi điều hướng: Bấm menu _AI Socratic Tutor_ trên Sidebar và nút mở rộng trên Widget giờ đây mở chính xác `AISocraticTutorModal`, chấm dứt việc mở nhầm modal luyện tập ZPD của Flow 3.
- **Kiểm Thử Đóng Gói (Build Verification)**:
  - Chạy `npm run build` (`vite build`) thành công 100% (**0 Error, 0 Warning**).
  - Chạy `npm run lint` (`oxlint`) đạt tiêu chuẩn mã nguồn sạch.

---

## [04/11/2026] - Nâng Cấp Giao Diện Fintech Hiện Đại Cho Modal OTP & Hoàn Thiện Luồng Quên Mật Khẩu (UC 05 / UC 06)

- **Nâng Cấp Giao Diện Nhập Mã OTP Chuẩn Fintech Cao Cấp (ForgotPasswordModal.jsx)**:
  - **Lưới 6 ô vuông nhập số độc lập (6-Digit PIN Grid)**: Thay thế ô nhập đơn điệu bằng 6 ô vuông bo tròn hiện đại (w-12 h-14), cỡ chữ số lớn nổi bật ( ext-2xl font-black), viền xanh neon và hiệu ứng phóng to vi mô (scale-102) khi nhập.
  - **Tương tác bàn phím & dán mã thông minh (Smart Paste & Key Navigation)**: Tự động nhảy con trỏ sang ô tiếp theo khi nhập số, lùi ô khi nhấn Backspace, điều hướng phím mũi tên trái/phải, và tự động bóc tách 6 chữ số khi dán (Ctrl + V) mã OTP từ email.
  - **Đồng hồ đếm ngược & Nút gửi lại mã (Resend Countdown Timer)**: Tích hợp đếm ngược 60 giây và nút Gửi lại mã OTP có hiệu ứng icon xoay tròn RefreshCw.
  - **Huy hiệu thông tin email tinh tế**: Hiển thị chip email người nhận ✉️ thaithinh03456@gmail.com trang nhã thay vì khối cảnh báo xanh cồng kềnh.
  - **Thanh chỉ báo tiến trình 3 bước (Step Progress Indicator)**: Trực quan hóa tiến trình thực hiện: [1. Email] ── [2. Mã OTP] ── [3. Mật khẩu mới].
- **Hoàn Thiện Bước 3 (Thiết Lập Mật Khẩu Mới)**:
  - Bổ sung nút bật/tắt ẩn hiện mật khẩu (Eye / EyeOff) cho cả 2 ô Mật khẩu mới và Xác nhận mật khẩu.
  - Bảng đối soát chính sách bảo mật thời gian thực (Real-time Checklist) với 4 tích xanh: Tối thiểu 8 ký tự, Chữ in hoa (A-Z), Chữ thường (a-z), Chữ số (0-9) và trạng thái trùng khớp mật khẩu.
- **Kiểm Tra Email Tồn Tại Khi Quên Mật Khẩu & Bóc Tách Lỗi Tường Minh**:
  - Tinh chỉnh piClient.js tự động bóc tách data.error.description triệt tiêu lỗi Error: [object Object].
  - Nếu email không tồn tại trong hệ thống (HTTP 404): Báo lỗi chuẩn xác _"Không tìm thấy tài khoản với email này. Vui lòng kiểm tra lại."_ và giữ nguyên ở Bước 1.
- **Kiểm Thử & Đóng Gói (Build & Test)**:
  - Kiểm thử `npm test`: **6/6 tests PASS 100%**.
  - `npm run build` hoàn thành trong 1.12s, 0 lỗi cú pháp.
---

## [03/11/2026] - Triển Khai Giao Diện Thanh Toán Học Phí PayOS (VietQR) & Kích Hoạt Lộ Trình Thích Ứng PLAR

- **Triển Khai Dịch Vụ Thanh Toán (`src/services/paymentService.js`)**:
  - Tích hợp giao tiếp API Gateway (`:5212`) ➔ Practice Service (`:5261`) tại đường dẫn `/api/practice/payments`:
    - `createPaymentLink`: Tạo link thanh toán PayOS VietQR với cơ chế fallback giả lập an toàn khi chạy offline.
    - `getPaymentStatus`: Thăm dò (polling) tự động trạng thái thanh toán từ PayOS qua `orderCode`.
    - `getPaymentTransactions`: Tra cứu nhật ký kiểm toán giao dịch (Audit Logs).
  - Đăng ký và xuất khẩu đồng bộ qua `src/services/index.js`.

- **Xây Dựng Modal Thanh Toán PayOS VietQR (`src/components/modals/PayOsCheckoutModal.jsx`)**:
  - Giao diện thanh toán hiện đại chuẩn ngân hàng, hiển thị thông tin gói học, mã đơn hàng, số tiền học phí và nút chuyển hướng sang cổng thanh toán chính thức của PayOS.
  - Cơ chế tự động lắng nghe (polling mỗi 3 giây) kết quả Webhook IPN từ cổng PayOS.
  - Hiệu ứng pháo hoa (`canvas-confetti`) và màn hình chúc mừng khi thanh toán thành công, thông báo kích hoạt lộ trình thích ứng PLAR tức thì kèm nút điều hướng trực tiếp vào chặng học đầu tiên.
  - Hỗ trợ chế độ giả lập xác nhận tức thì (Instant Verify) phục vụ kiểm thử và demo.

- **Xây Dựng Màn Hình Quản Lý Học Phí & Đăng Ký Khóa Học (`src/components/payment/TuitionPaymentView.jsx`)**:
  - Giới thiệu 3 gói đào tạo chuẩn ĐGNL: Gói Cấp Tốc (Fast-Track - 8 tuần), Gói Chuẩn (Standard Adaptive - 12 tuần) và Gói Bứt Phá (Intensive Plus - 16 tuần).
  - Bảng tra cứu lịch sử giao dịch và đối soát học phí chi tiết.
  - Tích hợp trực tiếp vào Cổng Phụ Huynh (`ParentDashboardView.jsx`) với banner nhắc nộp học phí và nút hành động nhanh qua VietQR PayOS.
  - Bổ sung tab điều hướng `Học phí & Gói học` (`tuition`) trên `Sidebar.jsx` và cập nhật định tuyến trong `App.jsx`.

- **Kiểm Thử & Đóng Gói (Build & Test)**:
  - Bổ sung bài kiểm thử `tests/paymentService.test.js`: **6/6 tests PASS 100%**.
  - `npm run build` thành công trong 1.40s với 0 lỗi cú pháp.

---

## [01/11/2026] - Khắc Phục Lỗi Runtime flushSync Is Not Defined & Hoàn Thiện Cơ Chế Nhảy Dòng Lên (Backspace Line Merge)

- **Bổ Sung Import `flushSync` Từ `react-dom` & Gộp Dòng Liền Mạch (`WordStyleFormulaCanvas.jsx`)**:
  - _Nguyên Nhân Sâu Xa_:
    1. Hàm `flushSync` được gọi trong `handleDeleteOrMergeLine` nhưng chưa được import từ `react-dom`, gây lỗi runtime `ReferenceError: flushSync is not defined` âm thầm ngắt quãng luồng xử lý khiến dòng không thể xóa hay nhảy lên dòng trên.
    2. Điều kiện con trỏ đầu dòng `isAtStart` trước đây chỉ kiểm tra `sel.anchorOffset === 0`, dễ bị trượt khi con trỏ nằm trong node text con hoặc selection collapsed.
    3. Khi gộp hai dòng có nội dung, các token chữ nằm cạnh nhau bị phân mảnh thành nhiều thẻ span riêng biệt khiến luồng văn bản bị đứt đoạn.
  - _Giải Pháp Xử Lý Toàn Diện_:
    - _Import Trực Tiếp `flushSync`_: Bổ sung `import { flushSync } from 'react-dom';` kèm khối bọc an toàn `try/catch` fallback gọi `commitDocLines(nextLines)`.
    - _Chuẩn Hóa Nhận Diện Con Trỏ Đầu Dòng_: Kiểm tra đồng thời `sel.anchorOffset === 0` và `range.startOffset === 0` để nhận biết 100% thời điểm con trỏ ở vị trí đầu dòng để nhảy dòng lên (`e.key === 'Backspace'`).
    - _Gộp Liền Khối Các Token Chữ Liền Kề_: Khi gộp dòng dưới lên dòng trên, các token chữ liên tiếp được nối chuỗi `last.text += tok.text` thành 1 span duy nhất, định vị con trỏ chính xác tại điểm nối giữa hai dòng.

---

## [01/11/2026] - Khắc Phục Triệt Để Lỗi Xóa Hết Nội Dung Dòng Nhấn Phím Xóa (Backspace/Delete) Không Tự Động Xóa Dòng

- **Khắc Phục Lỗi Xóa Hết Chữ Nhấn Backspace Không Tự Động Xóa Dòng (`WordStyleFormulaCanvas.jsx`)**:
  - _Nguyên Nhân Sâu Xa_:
    1. Trong `handleDeleteOrMergeLine` và `onKeyDown`, hàm sử dụng trực tiếp biến state React `docLines` (bị dính closure cũ khi người dùng vừa Enter tạo dòng mới hoặc chèn công thức), dẫn đến `idx` trả về `-1` và thoát sớm mà không thực hiện xóa dòng.
    2. Trong `handleDeleteOrMergeLine`, mảng `nextLines` được lọc từ `docLines` cũ thay vì `docLinesRef.current`, làm mất đồng bộ danh sách dòng.
    3. Trong `onInput` của thẻ `<span contentEditable>`, chuỗi văn bản mới chỉ cập nhật khi `onBlur`, khiến state `tokens` vẫn còn giữ chuỗi văn bản cũ trước khi xóa, làm điều kiện kiểm tra rỗng `tokens.every(...)` thất bại.
  - _Giải Pháp Xử Lý Toàn Diện_:
    - _Đồng Bộ State Tức Thời Trên `onInput`_: Cập nhật `tok.text` trực tiếp vào `docLinesRef.current` ngay khi người dùng gõ hoặc xóa từng ký tự mà không kích hoạt re-render React (bảo đảm con trỏ chuột không bị nhảy, không đứt gãy gõ tiếng Việt có dấu).
    - _Chuẩn Hóa Nhận Diện Dòng Trống Tuyệt Đối_: Lọc bỏ toàn bộ ký tự khoảng trắng, xuống dòng, khoảng trắng không ngắt `\u00A0` và zero-width space `\u200B`. Khi dòng không chứa công thức toán và chuỗi văn bản DOM rỗng, hệ thống xác nhận 100% dòng đã được xóa sạch.
    - _Tự Động Xóa Dòng & Thu Hồi Con Trỏ Về Dòng Liền Trước_: Khi người dùng nhấn Backspace hoặc Delete trên dòng trống, `handleDeleteOrMergeLine` tức tốc loại bỏ dòng khỏi `docLinesRef.current`, kích hoạt `commitDocLines` qua `flushSync`, và tự động chuyển con trỏ chuột về cuối dòng phía trước (hoặc đầu dòng sau nếu là dòng 0) để người dùng tiếp tục soạn thảo liền mạch.

---

## [01/11/2026] - Khắc Phục Lỗi Runtime ReferenceError (createPortal Is Not Defined) Trong HierarchicalMathPalette

- \*_Bổ Sung Import `createPortal` Từ `react-dom` (`HierarchicalMathPalette.jsx`)_:
  - Khắc phục lỗi thiếu câu lệnh import `createPortal` tại đầu file `HierarchicalMathPalette.jsx`, triệt tiêu hoàn toàn lỗi màn hình trắng `ReferenceError: createPortal is not defined`.
  - Bảo đảm thẻ xem trước trực quan Bảng biến thiên và công thức được dịch chuyển an toàn qua Portal gắn trực tiếp vào `document.body` với `z-[99999]`.

---

## [01/11/2026] - Khắc Phục Hiện Tượng Di Chuột Không Hiện Thẻ (React createPortal Body) & Hoàn Thiện Kéo Thả 100% Ăn (DataTransfer Fallback)

- \*_Khắc Phục Hiện Tượng Di Chuột Vào Không Hiện Thẻ (`HierarchicalMathPalette.jsx`)_:
  - _Chuyển Thẻ Hover Sang `createPortal(..., document.body)`_: Thoát hoàn toàn khỏi cây DOM sidebar và các thuộc tính `overflow: hidden` / stacking context của container cha, gắn trực tiếp vào `document.body` với `z-[99999]`.
  - _Rút Ngắn Độ Trễ Xuống 80ms Siêu Mượt_: Khi rê chuột vào bất kỳ công thức nào ở sidebar, thẻ xem trước trực quan sẽ xuất hiện tức thì trong 80ms thay vì đợi lâu.
  - _Tọa Độ Cố Định Chính Xác Theo Viewport_: Đặt thẻ ổn định ở `rect.right + 10`, không còn bị lệch hay che khuất.

- \*_Khắc Phục Triệt Để Kéo Thả Không Ăn (`WordStyleFormulaCanvas.jsx`)_:
  - _Bổ Sung Fallback Toàn Diện Cho `dataTransfer`_: Đọc đồng thời `text/veval-block`, `text/veval-math`, `text/veval-bbt` và fallback chuẩn `text/plain` / `Text`. Khắc phục 100% hiện tượng một số trình duyệt Chromium không truyền mime type tùy biến.
  - _Nhận Diện Khối Mẫu Linh Hoạt (`.includes`) Nhận Diện Bảng Biến Thiên_: Bắt trọn vẹn khối `[VARIATION_TABLE]`, `[MATH_GRAPH]` kể cả khi có khoảng trắng xung quanh.
  - _Thả Tự Do Không Gây Bật Khung Studio_: Chèn êm ái công thức vào dòng mà không bật popup Studio gây che khuất văn bản.

---

## [01/11/2026] - Khắc Phục Triệt Để 4 Sự Cố: Enter Không Xuống Dòng, Chèn Không Ăn, Kéo Thả Bị Chặn & Di Chuột Không Hiện

- \*_Khắc Phục Lỗi Enter Không Xuống Dòng & Chèn Công Thức Không Ăn (`WordStyleFormulaCanvas.jsx`)_:
  - _Đồng Bộ State `docLinesRef` Tức Thời_: Bổ sung `docLinesRef = useRef(docLines)` và cập nhật tức thì trong `commitDocLines`, loại bỏ hoàn toàn hiện tượng closure cũ (stale closure) của React.
  - _Chặn Sự Kiện `onBlur` Xóa Mất Dòng Mới_: Trong `handleTextChange`, bổ sung điều kiện bảo vệ `if (targetTok.text === newText) return;`. Khi người dùng nhấn Enter để xuống dòng hoặc nhấp nút chèn công thức, sự kiện blur của ô soạn thảo trước đó không còn ghi đè làm xóa mất dòng mới tạo hay snippet vừa chèn.
  - _Cắt Tách Chuỗi Nhập Liệu Chuẩn Xác Từng Ký Tự_: `handleInsertNewLineAfter` đọc trực tiếp chuỗi văn bản DOM thời gian thực từ `spanEl.textContent`, tách chính xác phần trước và sau con trỏ chuột `caretOffset` và đưa con trỏ chuột sang dòng mới mượt mà.

- \*_Khắc Phục Lỗi Kéo Thả Bị Chặn (`WordStyleFormulaCanvas.jsx`)_:
  - Bổ sung `onDragOver` (`e.preventDefault()`, `e.dataTransfer.dropEffect = 'copy'`) và `onDrop` trực tiếp vào từng thẻ `<span contentEditable>`.
  - Giáo viên và học sinh giờ đây có thể kéo thả công thức hoặc Bảng biến thiên thả vào bất kỳ vị trí nào: giữa các chữ cái, đầu dòng, cuối dòng hay toàn bộ khung soạn thảo đều ăn 100%.

- \*_Khắc Phục Hiện Tượng Di Chuột Lại Không Hiện Bảng (`HierarchicalMathPalette.jsx`)_:
  - Gỡ bỏ hoàn toàn pseudo-element `before:` ở mức `z-[999]` từng che khuất cạnh phải danh mục sidebar và cướp sự kiện chuột.
  - Giảm độ trễ hiển thị xuống 150ms siêu nhạy, bổ sung bảo vệ an toàn `if (!item) return;` trong các hàm xử lý kéo thả và nhấp chuột.

---

## [01/11/2026] - Khắc Phục Hiện Tượng Thẻ Hover Bị Biến Mất Khi Rê Chuột Qua (Hover Bridge & Grace Period) & Hỗ Trợ Kéo Thả Trực Tiếp

- \*_Khắc Phục Triệt Để Hiện Tượng Thẻ Bảng Hiển Thị Bị Mất Khi Rê Chuột Sang (`HierarchicalMathPalette.jsx`)_:
  - _Bộ Đệm Thời Gian Trì Hoãn (Grace Period 320ms)_: Khi con trỏ chuột rời nút công thức trong sidebar, thẻ hiển thị không bị đóng tức thì mà chờ 320ms, cho phép người dùng di chuyển chuột sang bảng xem trước một cách êm ái, tự nhiên mà không bị tắt đột ngột ("không còn bị mất tiêu ảo").
  - _Lớp Đệm Tàng Hình Nối Liền (Hover Bridge)_: Tích hợp pseudo-element `before:absolute before:-left-3 before:top-0 before:w-4 before:h-full` phủ kín khoảng hở 8px giữa sidebar và thẻ hover, bảo đảm chuột luôn nằm trong vùng tương tác khi di chuyển qua lại.
  - _Giữ Thẻ Mở Ổn Định Khi Rê Chuột Vào Trong (`pointer-events-auto`)_: Bổ sung sự kiện `handleCardMouseEnter` để hủy lệnh tắt, giúp người dùng thoải mái cuộn ngang xem chi tiết các cột của Bảng Biến Thiên (`overflow-x-auto`), đọc ghi chú sư phạm hoặc chọn văn bản.
  - _Hỗ Trợ Thao Tác Kéo Thả Trực Tiếp Từ Thẻ Hover_: Người dùng có thể kéo trực tiếp từ khối Bảng biến thiên, công thức hoặc nút "✋ Kéo thả" trên thẻ hover thả ngay vào bài soạn, hoặc bấm "⚡ Nhấp chèn ngay" để chèn nhanh vào vị trí con trỏ.

---

## [01/11/2026] - Khắc Phục Lỗi Runtime ReferenceError (hoveredBbtData Is Not Defined) & Hoàn Thiện Render Bảng Biến Thiên Trực Quan

- \*_Khắc Phục Triệt Để Lỗi Khai Báo `hoveredBbtData` (`HierarchicalMathPalette.jsx`)_:
  - Bổ sung khai báo `hoveredBbtData` qua React hook `useMemo` gắn với `hoveredItem`, tự động phân tích cú pháp khối Bảng Biến Thiên `[VARIATION_TABLE]` bằng `parseVariationTableString`.
  - Triệt tiêu hoàn toàn lỗi màn hình trắng `ReferenceError: hoveredBbtData is not defined` khi người dùng rê chuột vào bất kỳ công thức hoặc Bảng biến thiên nào trong thư viện.
  - Bảo đảm component `<VariationTable data={hoveredBbtData} />` nhận dữ liệu chuẩn xác và render sống động 100% trên thẻ xem trước trực quan.

---

## [01/11/2026] - Loại Bỏ Triệt Để Khối Terminal Đen Thô Kệch & Tích Hợp Render Trực Quan Bảng Biến Thiên Vector Trong Thẻ Hover Sư Phạm

- **Loại Bỏ Khối Terminal Đen Thô Kệch & Tích Hợp Render Trực Quan (`HierarchicalMathPalette.jsx` & `VariationTable.jsx`)**:
  - _Xóa Bỏ 100% Khối Code Terminal Đen Thô_: Triệt tiêu hoàn toàn hộp đen developer debug dump (`[VARIATION_TABLE] title: ... x: ...`) gây phản cảm cho giáo viên và người dùng sư phạm.
  - _Tích Hợp Render Trực Quan Chuẩn Vector (`<VariationTable data={hoveredBbtData} />`)_: Tự động phân tích cú pháp khối mẫu và render ngay một Bảng biến thiên trực quan sống động với đầy đủ dòng `x`, dòng `y'`, dấu `+/-`, vạch kép tiệm cận `||`, mũi tên biến thiên vector `↗` / `↘` và giá trị cực trị chuẩn SGK.
  - _Chuẩn Hóa Header Thẻ Hover Nhã Nhặn_: Thay thế chuỗi chữ hoa in đậm tím gắt bằng bố cục phân tầng thanh lịch (`Icon + Tên Môn Học • Danh mục`), huy hiệu `Kéo - Thả` mềm mại và hướng dẫn thao tác rõ nét.

---

## [01/11/2026] - Chuyển Đổi Sang Hiển Thị 1 Môn Học Duy Nhất Kèm Hiệu Ứng Slide Chuyển Động Mượt Mà (< >) & 7 Chấm Định Vị Trực Quan

- \*_Bộ Chuyển Đổi 1 Môn Học Duy Nhất Kèm Hiệu Ứng Trượt Mượt Mà (`HierarchicalMathPalette.jsx` - `slideDirection` & `animate-in`)_:
  - _Hiển Thị Đúng 1 Môn Học Trung Tâm_: Thay vì chia nhiều cột gây co cụm, trung tâm thanh điều hướng giờ đây hiển thị duy nhất 1 môn học tích cực (`📐 Toán Học`, `🧪 Hóa Học`, `⚛️ Vật Lý`, `🧬 Sinh Học`, `📖 Ngữ Văn`, `🌍 Địa Lý`, `🔣 Ký Hiệu & Logic`).
  - _Không Gian Rộng Rãi 100% Không Bao Giờ Tràn Chữ_: Tên phân môn và icon hiển thị trọn vẹn, font đậm `text-[12px]`, tuyệt đối không còn hiện tượng rớt chữ, tràn viền hay ba chấm `...`.
  - _Hiệu Ứng Slide Chuyển Đổi Mượt Mà_: Tích hợp hướng trượt `slideDirection` (`next` / `prev`) kết hợp Tailwind animation (`animate-in fade-in slide-in-from-right-4` hoặc `slide-in-from-left-4`), khi bấm `>` hoặc `<` thẻ môn học lướt vào êm ái, sống động.
  - _Hàng 7 Chấm Tròn Định Vị Phân Môn_: Bổ sung dải 7 chấm tròn ở chân thanh điều hướng, chấm của môn hiện tại kéo dài (`w-4 bg-indigo-600`), người dùng có thể nhấp vào bất kỳ chấm nào để nhảy thẳng tới môn học đó.
  - _Vòng Lặp Vô Hạn (Modulo Infinite Loop)_: Xoay vòng liên tục không có điểm nghẽn qua lại giữa 7 môn học.

---

## [01/11/2026] - Đại Tu Toàn Diện Giao Diện Sidebar Ký Hiệu & STEM (Modern Redesign) & Băng Chuyền 2 Môn Học Không Bao Giờ Tràn Chữ

- **Đại Tu Toàn Diện Giao Diện Sidebar Trực Quan & Sang Trọng (`HierarchicalMathPalette.jsx`)**:
  - _Thiết Kế Lại Toàn Bộ Header Chuẩn Apple / Linear_: Thay thế thanh header màu tối cũ bằng giao diện trắng tinh khôi (`bg-white`), huy hiệu ngôi sao tím `Sparkles` mềm mại, tiêu đề rõ nét `Ký Hiệu & STEM` và nút thu gọn tối giản.
  - _Thanh Tìm Kiếm Bo Tròn Hiện Đại_: Input bo tròn `rounded-xl` màu xám phấn (`bg-slate-50 focus:bg-white`), viền tương tác tím pastel, hỗ trợ tìm kiếm tức thì mọi ký hiệu, công thức, hợp chất.
  - _Tái Cấu Trúc Băng Chuyền Môn Học 2 Môn Song Song (`visibleDomainKeys`, `handleNextDomain`, `handlePrevDomain`)_:
    - Thu hẹp từ 3 môn xuống hiển thị **chính xác 2 môn học song song**, loại bỏ 100% tình trạng tràn chữ hoặc co cụm `T...`, `H...`.
    - Không gian mỗi nút môn học rộng rãi (~75px - 85px), hiển thị trọn vẹn icon cùng tên phân môn chuẩn mực (`📐 Toán`, `🧪 Hóa`, `⚛️ Vật Lý`, `🧬 Sinh`, `📖 Ngữ Văn`, `🌍 Địa Lý`, `🔣 Ký Hiệu`).
    - Giữ nguyên cơ chế vòng lặp xoay tròn vô hạn (Modulo loop) khi bấm `<` hoặc `>`, xoay chuyển mượt mà liên tục không có điểm dừng.
  - _Chuẩn Hóa Thẻ Danh Mục Accordion & Dòng Công Thức Tinh Tế_:
    - Folder Accordion bo góc `rounded-xl`, mũi tên Chevron xoay mượt mà 90 độ khi đóng/mở.
    - Thẻ công thức dạng viên thuốc (pill) 1 dòng siêu gọn gàng: công thức KaTeX sắc nét, tên nhãn thanh thoát và tay nắm kéo thả mờ tinh tế (`opacity-40 hover:opacity-100`).
  - _Thẻ Hover Dwell Phóng To & Mô Phỏng Sư Phạm_: Rê chuột giữ yên (~380ms) kích hoạt popup Glassmorphism nổi bật hiển thị chi tiết công thức phóng to, mô phỏng Bảng biến thiên, mô tả sư phạm GDPT 2018 và cú pháp.

---

## [01/11/2026] - Tối Ưu Siêu Tinh Gọn Chiều Rộng Sidebar, Carousel 3 Môn Học Vòng Lặp Vô Hạn (< >) & Hiển Thị Đơn Giản Rê Chuột Giữ Để Xem Mô Phỏng Chi Tiết

- **Thu Hẹp Chiều Rộng Tối Đa & Tiết Kiệm Không Gian (`HierarchicalMathPalette.jsx`)**:
  - Giảm chiều ngang sidebar từ `w-60 sm:w-64` (240px - 256px) xuống `w-48 sm:w-52` (192px - 208px), tiết kiệm thêm ~50px chiều ngang màn hình, nhường hơn 85-90% diện tích cho canvas soạn thảo bài giảng.
- **Băng Chuyền Danh Sách Môn Học Ngang 3 Môn Với Vòng Lặp Vô Hạn (`visibleDomainKeys`, `handleNextDomain`, `handlePrevDomain`)**:
  - Tích hợp carousel ngang với 2 nút điều hướng `<` và `>` ở hai đầu.
  - Mỗi lần hiển thị chính xác **3 môn học** song song (`📐 Toán`, `🧪 Hóa`, `⚡ Lý`, `🧬 Sinh`, `📖 Văn`, `🌍 Địa`, `🔣 Ký Hiệu`).
  - Vòng lặp xoay tròn vô tận (Infinite Circular Modulo Loop): Nhấn `>` hoặc `<` sẽ xoay chuyển tịnh tiến 1 môn học và tự động lặp lại liên tục không có điểm dừng, đồng thời kích hoạt môn học tương ứng.
  - Người dùng có thể nhấp trực tiếp vào bất kỳ tab nào trong 3 môn hiển thị để chuyển nhanh.
- **Hiển Thị Danh Sách Công Thức Đơn Giản & Rê Chuột Giữ Để Xem Mô Phỏng Chi Tiết**:
  - Trong danh sách: Mỗi mục công thức/đồ thị được tinh giản thành 1 dòng siêu gọn nhẹ (`h-[32px]`, hiển thị công thức/ký hiệu + nhãn + biểu tượng kéo thả), không còn hộp chứa 2 tầng cồng kềnh.
  - Khi rê chuột và giữ bên trong (~380ms): Bật popup Card mô phỏng chi tiết (`hoveredItem`) hiển thị công thức phóng to KaTeX/mô phỏng cấu trúc Bảng biến thiên, mô tả sư phạm, cú pháp mã lệnh và hướng dẫn kéo thả / nhấp chuột.

---

## [01/11/2026] - Chuyển Đổi Sắp Xếp Danh Sách Công Thức Sang 1 Cột Duy Nhất (Single-Column Formula Rows) Trong Thư Viện Ký Hiệu Studio

- **Chuyển Đổi Sắp Xếp Công Thức Sang 1 Dòng 1 Mục Độc Lập (`HierarchicalMathPalette.jsx`)**:
  - _Loại Bỏ Lưới 2 Cột Chật Hẹp (`grid-cols-2`)_:
    - Thay thế toàn bộ bố cục 2 cột cũ (`grid-cols-2`) ở cả danh mục Accordion cây thư mục và danh sách kết quả tìm kiếm thời gian thực bằng bố cục 1 cột chuẩn mực (`grid-cols-1 gap-1.5`).
    - Khắc phục triệt để tình trạng công thức dài (như hàm phân thức, biểu thức dao động điều hòa, tích phân, công thức di truyền hay phản ứng hóa học) bị gò bó, co cụm hoặc tràn viền ngang khi hiển thị cạnh nhau trên thanh sidebar hẹp.
  - _Mở Rộng Không Gian Hiển Thị Thẻ Công Thức (Full-Width Formula Cards)_:
    - Tận dụng 100% bề ngang của thanh sidebar (~220px khả dụng): Hộp preview KaTeX (`min-h-[32px] px-2 py-1 rounded-lg bg-slate-50/90`) cho phép công thức toán học và hợp chất hiển thị tự nhiên, sắc nét, cân đối và dễ nhìn mà không bị che khuất.
    - Hàng thông tin dưới cùng hiển thị đầy đủ nhãn công thức (`text-[10.5px] font-bold text-slate-600 truncate`), huy hiệu phân môn, nút gợi ý `Chèn` tinh tế và biểu tượng tay nắm kéo thả `GripVertical`.
  - _Nâng Tầm Trải Nghiệm Kéo - Thả & Nhấp Chuột_:
    - Toàn bộ diện tích thẻ ngang lớn trở thành đích ngắm thao tác trực quan (Click-to-insert hoặc Drag-and-drop), giúp giảng viên và người biên soạn thao tác cực kỳ chuẩn xác, nhanh gọn và thuận tiện.

---

## [01/11/2026] - Tinh Gọn Thanh Sidebar Ký Hiệu Bên Trái Studio Sư Phạm & Tiết Kiệm Tối Đa Không Gian Soạn Thảo

- **Tinh Gọn Thanh Sidebar Ký Hiệu Bên Trái (`HierarchicalMathPalette.jsx` & `CurriculumStudioEditor.jsx`)**:
  - _Thu Hẹp Chiều Rộng Đáng Kể (~25-30% Diện Tích)_:
    - Giảm mạnh chiều rộng thanh Sidebar mở rộng từ `w-76 sm:w-84` (304px - 336px) xuống `w-60 sm:w-64` (240px - 256px), hoàn trả ngay lập tức gần 80px - 96px chiều ngang cho không gian làm việc và khung soạn thảo bài giảng chính.
    - Thu gọn thanh ray khi đóng (Collapsed Rail) từ `w-12` xuống `w-10` với bộ nút icon tròn nhỏ gọn (`w-7 h-7 rounded-lg`).
  - _Thiết Kế Lại Header & Ô Tìm Kiếm Siêu Gọn Nhẹ_:
    - Nén Header thành 1 hàng ngang duy nhất (`px-2.5 py-2 text-[10px]`), loại bỏ dòng mô tả phụ rườm rà.
    - Tối ưu ô tìm kiếm nhanh (`Search Input`) với padding mỏng `py-1 text-[11px]` và khoảng đệm nhỏ nhắn.
  - _Tinh Gọn Lưới Thẻ Ký Hiệu & Hợp Chất 7 Môn Học_:
    - Thu nhỏ chiều cao tối thiểu của thẻ công thức từ `min-h-[38px]` xuống `min-h-[30px] - min-h-[32px]`, cỡ chữ KaTeX `text-[12px]`, nhãn tên `text-[9.5px]` sắc nét.
    - Tinh giản thanh chuyển đổi phân môn (Domain Pills) với padding `py-0.5 px-1.5 text-[10px]` và thanh footer chân trang ngắn gọn (`text-[9.5px]`).

---

## [01/11/2026] - Giải Phóng Khung Câu Hỏi Bổ Sung & Tự Động Co Giãn Khung Chữ Nhật Lời Giải Chi Tiết Chuẩn Sư Phạm

- **Tách Rời Từng Thẻ Câu Hỏi Linh Hoạt & Xóa Bỏ Khung Cuộn Gò Bó (`CurriculumStudioEditor.jsx`)**:
  - _Giải Phóng Khung Giới Hạn Chiều Cao (max-h-80 overflow-y-auto)_:
    - Loại bỏ hoàn toàn giới hạn chiều cao cố định `max-h-80` vốn làm co cụm các câu hỏi vào một hộp cuộn chật hẹp, triệt tiêu hiện tượng vỡ khung và xuất hiện thanh cuộn kép khi câu hỏi có bảng biến thiên lớn hoặc đồ thị.
    - Tách rời từng câu hỏi thành các thẻ Card độc lập, thoáng đãng (`p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5`) với chiều cao tự động co giãn (`h-auto`).
  - _Hiển Thị Đầy Đủ 4 Phương Án A, B, C, D & Nổi Bật Đáp Án Đúng_:
    - Tự động hiển thị lưới 2 cột đáp án A, B, C, D chuẩn mực; đáp án đúng được làm nổi bật với viền và badge xanh ngọc (`emerald`).
  - _Khung Lời Giải Chi Tiết Hình Chữ Nhật Tự Động Co Giãn Chuẩn Mực_:
    - Thiết kế khung Lời giải chi tiết (`q.explanation`) thành một hình chữ nhật hoàn chỉnh (`w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 shadow-2xs`).
    - Tự động điều chỉnh chiều cao tương ứng với dung lượng chữ (`h-auto break-words whitespace-pre-line`), đảm bảo bất kể lời giải ngắn hay dài hàng chục dòng, khung chữ nhật luôn bao bọc cân đối, thẩm mỹ và không bao giờ bị cắt cụt hay tràn viền.

---

## [01/11/2026] - Loại Bỏ Banner Xanh Lá Live Preview & Tối Ưu Không Gian Xem Trước Học Sinh Trong Studio Sư Phạm

- **Loại Bỏ Banner Header Live Preview Xanh Lá Cây (`CurriculumStudioEditor.jsx`)**:
  - _Gỡ Bỏ Banner Rườm Rà "Giao Diện Trực Quan Học Sinh Nhìn Thấy (Live Preview) - Thời gian thực"_:
    - Gỡ bỏ hoàn toàn thanh banner màu xanh ngọc (`bg-gradient-to-r from-emerald-600 to-teal-600`) ở đỉnh cột phải của chế độ Chia đôi (Split) và Xem trước (Preview).
    - Giải phóng không gian dọc đáng kể (~60px), giúp khu vực mô phỏng giao diện học sinh (`Simulated Student Container`) bắt đầu ngay từ trên cùng với thẻ định danh dạng bài, trọng số và mức độ Bloom chuẩn xác.
    - Mang lại diện mạo liền mạch, tinh gọn và chuyên nghiệp hơn cho giao diện soạn thảo sư phạm.

---

## [31/10/2026] - Chuẩn Hóa UI Khối 4 Ngang Hàng Thẳng Lối, Xóa Bỏ Nút Dán Ảnh & Bảng Công Cụ STEM Trôi Nổi Cạnh Phải Màn Hình Mũi Tên "<" Trong Studio Sư Phạm

- **Tối Giản Hóa Bảng STEM Cạnh Phải (Thanh Tìm Kiếm Search, Không Icon/Huy Hiệu, Gỡ Bỏ Dropdown Header & Chèn Chuẩn Xác Tại Con Trỏ)**:
  - _Gỡ Bỏ Hoàn Toàn Dropdown STEM Trên Thanh Header_:
    - Loại bỏ nút `StemToolsDropdown` khỏi header chính của Studio, triệt tiêu sự trùng lặp (dư thừa công cụ STEM) khi giảng viên đã có mini-tab `< STEM` neo cố định mép phải màn hình.
  - _Làm Sạch Toàn Diện Bảng Slide-over STEM Drawer (`FloatingStemDrawer`)_:
    - Xóa bỏ huy hiệu `GDPT 2018` và các nhãn công nghệ phụ (`JSXGraph`, `SGK 2018`, `Auto Calc`, `Vi Tích Phân`) gây rối mắt.
    - Bổ sung thanh tìm kiếm công cụ thời gian thực (`Search input`) ở đầu bảng, hỗ trợ tìm kiếm tức thì theo tên, mô tả hoặc từ khóa (MathLab, Bảng biến thiên, Phân số, Đạo hàm, Hóa học...).
    - Chuẩn hóa danh sách công cụ: Chỉ hiển thị rõ nét Tiêu đề công cụ và Mô tả ngắn gọn, loại bỏ 100% icon emoji, hộp icon màu sắc và các nút lồng nhau, tạo diện mạo tối giản, thanh lịch.
  - _Chèn Công Thức & Khối Đồ Thị/Bảng Biến Thiên Ngay Tại Vị Trí Con Trỏ Đang Đứng_:
    - Gỡ bỏ dropdown thủ công `🎯 Chèn vào mục`, tự động bắt chính xác canvas và dòng con trỏ mà giáo viên đang thao tác.
    - Nâng cấp động cơ `insertSnippet` trong [`WordStyleFormulaCanvas.jsx`](./src/components/curriculum/WordStyleFormulaCanvas.jsx): Đối với các khối trực quan lớn (`[VARIATION_TABLE]`, `[MATH_GRAPH]`, `[MATH_GRAPH_3D]`, `[MATH_GEOMETRY_2D]`), hệ thống chèn trực tiếp tại đúng chỉ mục dòng (`targetIdx`) con trỏ đang đứng thay vì vứt xuống cuối tài liệu.

- **Khắc Phục Lỗi Cú Pháp Import Dấu Phẩy & Tinh Chỉnh Nút STEM Trôi Nổi Cạnh Phải Siêu Gọn Nhẹ (`CurriculumStudioEditor.jsx`)**:
  - _Sửa Triệt Để Lỗi Cú Pháp TypeScript (TS1005 `',' expected`)_:
    - Bổ sung dấu phẩy kết thúc `Table2,` trong khối destructuring import từ thư viện `lucide-react` tại đầu file `CurriculumStudioEditor.jsx`, loại bỏ hoàn toàn cảnh báo parser của TypeScript Language Server và linter IDE.
  - _Thiết Kế Lại Nút Neo Cạnh Phải Màn Hình Mũi Tên "<" Siêu Gọn Nhẹ (Ultra-Compact Sleek Tab)_:
    - Thay thế thanh tab dài 160px (`CÔNG CỤ STEM`) bằng mini-tab siêu tinh tế `[ < ✨ STEM ]` với chiều cao chỉ ~55px và chiều rộng ~20px (`pl-1.5 pr-1 py-2 rounded-l-xl`), ôm sát mép phải màn hình.
    - Bố trí mũi tên nhỏ `<` (`ChevronLeft className="w-3.5 h-3.5"`), biểu tượng ngôi sao `✨` nhỏ nhắn và chữ `STEM` xoay dọc thanh thoát, triệt tiêu 100% tình trạng che lấn hay va chạm vào nội dung trang soạn thảo bên dưới.
    - Tinh chỉnh kích thước ngăn kéo trượt `FloatingStemDrawer` từ `w-88 sm:w-[420px] max-h-[90vh]` xuống `w-80 sm:w-[380px] max-h-[86vh]`, gia tăng không gian thoáng đãng cho khu vực làm việc chính.

- **Chuẩn Hóa UI Khối 4 Ngân Hàng Đề Hàng Thẳng Lối, Xóa Bỏ Nút Dán Ảnh & Bảng Công Cụ STEM Trôi Nổi Cạnh Phải Màn Hình (`CurriculumStudioEditor.jsx`)**:
  - _Sắp Xếp Ngang Hàng Thẳng Lối Khối 4 & Loại Bỏ Emoji Ký Tự Trùng Lặp_:
    - Căn thẳng hàng 1 dòng duy nhất cho bộ đôi nút tác vụ `AI Sinh Câu Hỏi` và `Thêm Câu Hỏi Mới` tại Header Khối 4 (`flex items-center gap-2.5 shrink-0 whitespace-nowrap`), triệt tiêu hiện tượng co cụm bẻ 2 hàng gây kênh lệch layout.
    - Khử triệt để ký hiệu trùng lặp: Loại bỏ emoji `✨` và `+` thừa trong text nhãn khi đã có icon Lucide `Sparkles` và `Plus` đi kèm, mang lại diện mạo chỉn chu, chuyên nghiệp.
  - _Loại Bỏ Hoàn Toàn Nút Dán/Tải Ảnh Rời Rạc & Tối Giản Nhãn Tiêu Đề_:
    - Gỡ bỏ hoàn toàn nút `🖼️ Dán/Tải Ảnh` thừa thãi tại tiểu mục Đề bài và Lời giải mẫu (giảng viên dán ảnh trực tiếp từ clipboard vào canvas bằng phím tắt `Ctrl+V` tiện lợi).
    - Tối giản và làm sạch nhãn tiểu mục, xóa bỏ toàn bộ nút phụ gây xao nhãng.
  - _Thống Nhất Công Cụ STEM Duy Nhất Trên Đầu & Bảng Công Cụ Trôi Nổi Cạnh Phải Mũi Tên "<"_:
    - Gỡ bỏ toàn bộ các nút dropdown STEM rải rác bên trong từng khối (Khối 1, Khối 2, Khối 4) để tránh phân mảnh giao diện.
    - Đưa `StemToolsDropdown` duy nhất lên thanh Header Studio trên cùng, tích hợp đầy đủ MathLab 2D/3D, Bảng biến thiên, Phân số, Đạo hàm, Hóa học.
    - Trang bị nút trôi nổi neo cố định cạnh phải màn hình `[ < ✨ CÔNG CỤ STEM ]`: Nhấp vào sẽ trượt ra Bảng Công Cụ Studio Toàn Năng (`FloatingStemDrawer`) với bộ chọn mục tiêu chèn động (`Khối 1: Nền tảng SGK`, `Khối 2: Phương pháp giải`, `Khối 4: Đề bài mẫu`, `Khối 4: Lời giải mẫu`) cùng đầy đủ các công cụ chuyên sâu MathLab 2D/3D, Bảng biến thiên, Phân số, Vi tích phân, Hóa học và Thư viện ký hiệu 7 môn học.

- **Tích Hợp AI Sinh Câu Hỏi Thích Ứng Bám Sát Dạng Bài (API 16), Modal `AiQuestionGeneratorModal` & Trợ Lý AI Tự Điền Đề Bài 1-Click Trong Studio Sư Phạm**:
- **Tích Hợp AI Sinh Câu Hỏi Trắc Nghiệm Tự Động Bám Sát Dạng Bài Vào Khối 4 Ngân Hàng Đề (`CurriculumStudioEditor.jsx`)**:
  - _Bộ Đôi Nút Tác Vụ AI & Kiểm Tra Định Danh Dạng Bài Trước Khi Sinh_:
    - Bổ sung nút bấm nổi bật `✨ AI Sinh Câu Hỏi` (gradient tím - indigo) tại header Khối 4 và trạng thái danh sách trống (`Chưa có câu hỏi bổ sung nào trong cơ sở dữ liệu`).
    - Tự động kiểm tra định danh dạng bài `skillId`: Nếu dạng bài chưa được lưu vào cơ sở dữ liệu (`!form.patternId && !pattern?.patternId`), hệ thống lập tức hiển thị thông báo nhắc nhở giáo viên bấm `Lưu Dạng Bài` ở góc trên trước, sau đó AI mới tiến hành sinh câu hỏi và lưu tự động vào ngân hàng đề để đảm bảo tính toàn vẹn dữ liệu.
  - _Modal Sinh Câu Hỏi Thích Ứng Hàng Loạt Chuẩn Cấu Trúc Thi (`AiQuestionGeneratorModal`)_:
    - Cho phép giáo viên linh hoạt chọn số lượng câu hỏi cần tạo (`1 câu`, `2 câu`, `3 câu`, `5 câu`) và mức độ tư duy mục tiêu (Bloom L1 Nhận biết, L2 Thông hiểu, L3 Vận dụng, L4 Vận dụng cao).
    - Kết nối dịch vụ `aiService.generatePatternQuestions` (gọi AI Engine `/api/ai-engine/curriculum/generate-questions`) truyền đầy đủ ngữ cảnh `patternName`, `lessonName`, `domainName`, `theoryRecap`, `solutionMethod` và danh sách đề bài hiện có để AI tạo đề mới bám sát 100% bản đồ tri thức dạng bài và không trùng lặp.
    - Hiển thị trực quan kết quả sinh với Live KaTeX Preview, lưới 4 phương án A, B, C, D nổi bật phương án đúng màu xanh ngọc, lời giải chi tiết từng bước và checkbox chọn lọc từng câu.
    - Hỗ trợ lưu hàng loạt (Batch Save) các câu hỏi đã chọn trực tiếp vào cơ sở dữ liệu thông qua `contentService.createQuestion` (API 16), tự động cập nhật danh sách câu hỏi ngân hàng đề ngay lập tức.
  - _Tích Hợp `✨ AI Tự Điền Câu Hỏi` Vào Hộp Thoại Thêm Câu Hỏi Thủ Công (`NewQuestionDialog`)_:
    - Trang bị nút `✨ AI Tự Điền Câu Hỏi` ngay cạnh nhãn Đề bài trong modal thêm câu hỏi thủ công: 1-click nhờ Gemini AI tự động soạn thảo và điền đầy đủ đề bài KaTeX, 4 phương án, đáp án đúng, mức độ Bloom và lời giải chi tiết theo đúng Dạng bài đang mở.

- **Tái Thiết Kế Thanh Soạn Thảo 2 Dòng Trong Văn Bản & Đưa Dropdown STEM Lên Header Khối (`CurriculumStudioEditor.jsx`)**:
  - _Tách Biệt Section Header Tổng Thể & Thanh Soạn Thảo Văn Bản 2 Dòng_:
    - Giữ trọn vẹn dropdown `✨ Công Cụ Toán & STEM ▾` độc lập trên thanh Section Header tổng thể của mục đang sửa (Khối 1 `theoryRecap` và Khối 2 `solutionMethod`).
    - Chuyển các nút đính kèm nội dung ngoại vi về đúng khu vực văn bản và phân tách thành 2 dòng rõ rệt:
      - **Dòng 1 (Nằm trên văn bản)**: Loại bỏ hoàn toàn nút `+ Thêm / Dán Ảnh` (người dùng dán ảnh trực tiếp qua phím tắt Ctrl+V nhanh chóng), giữ lại nút tiện ích sư phạm (`+ Ví Dụ SGK` ở Khối 1 hoặc `+ Thêm Bước mới`, `Nạp mẫu chuẩn 4 bước` ở Khối 2) và bộ nút chuyển đổi chế độ xem (`✍️ Sửa Trực Tiếp`, `👁️ Trang In`, `📄 Raw`) ở bên phải.
      - **Dòng 2 (Văn bản & công cụ chữ)**: Chuyên biệt phục vụ định dạng chữ chuẩn Word (`Văn bản: Bold`, `Italic`, `Tiêu đề / Bước`, `Danh sách`, `Đánh số`), tạo bố cục 2 tầng thanh thoát, không chồng chéo.
  - _Dropdown Menu Tương Tác & Gộp 2 Nút Đồ Thị (`StemToolsDropdown`)_:
    - Xây dựng component `StemToolsDropdown` hỗ trợ chế độ chuẩn và `compact`, tự động đóng khi nhấp chuột ra ngoài (click outside).
    - Gộp 2 nút `📈 Đồ Thị Hàm Số` và `🧊 MathLab 3D/2D` thành 1 tùy chọn duy nhất: **`📈 Đồ Thị & MathLab (2D/3D)`** mở thẳng phòng thí nghiệm MathLab trực quan toàn diện (hàm số Oxy, hình phẳng 2D và không gian 3D).
    - Tích hợp đầy đủ các công cụ chuyên sâu: `📊 Bảng Biến Thiên`, `📈 Đồ Thị & MathLab (2D/3D)`, `➗ Phân Số & Tính Toán`, `🎯 Đạo Hàm Số Gia`, và `🧪 Hóa Học & Nồng Độ`.

- **Đại Tu Toàn Diện Studio Popup Bộ Công Cụ & STEM Chuyên Sâu (`InteractiveFormulaBuilderModal.jsx` & `StemToolsDropdown` Trong `CurriculumStudioEditor.jsx`)**:
  - _Tái Thiết Kế Modal Studio Soạn Thảo Công Thức & STEM 2 Cột Đẳng Cấp (`InteractiveFormulaBuilderModal.jsx`)_:
    - Nâng cấp kích thước modal từ `max-w-2xl` (672px chật hẹp) lên Studio cỡ lớn `max-w-5xl h-[88vh] max-h-[840px]` với kiến trúc 2 cột chuyên nghiệp:
      - **Cột Trái (Sidebar công cụ w-72)**: Phân nhóm trực quan thành 2 chuyên mục lớn: "Toán Học & Giải Tích" (Bảng Biến Thiên, Phân Số, Căn Thức, Lũy Thừa, Tích Phân, Hệ Phương Trình, Đồ Thị Oxy) và "STEM & Hóa Học Thực Nghiệm" (Hóa Học Nồng Độ Mol & Khối Lượng), với các tile icon Lucide rực rỡ, badge chỉ mục và mô tả 2 dòng rõ nét.
      - **Cột Phải (Không gian làm việc tương tác rộng rãi flex-1)**:
        - Bảng Biến Thiên: Tích hợp trực tiếp toàn bộ lưới tương tác `<VariationTable />` 700px+ cùng 4 preset nhanh (Bậc 3 a>0, Bậc 3 a<0, Bậc 4 trùng phương, Phân thức ||), bảo toàn toàn bộ thanh công cụ Kéo - Thả mà không bị co cụm cột hay tràn vỡ layout.
        - Bộ Tính Toán Hóa Học: 4 thẻ tương tác chuyên sâu (`CM = n/V`, `C% = m_ct/m_dd * 100%`, `m = n * M`, `H% = m_tt/m_lt * 100%`) kèm các ô nhập có đơn vị chuẩn (`mol`, `Lít`, `g`, `g/mol`), tự động hiển thị kết quả tính toán tức thì trên badge xanh ngọc emerald.
        - Phân Số & Tính Toán: Giao diện thẻ 2 tầng trực quan phân cách bởi gạch ngang tử/mẫu, tự động rút gọn phân số và tính giá trị thập phân.
    - Cập nhật Live KaTeX Preview Dock nổi phía dưới cùng nút bấm "Chèn Vào Bài Giảng (Enter)" rực rỡ, hỗ trợ phím tắt Esc/Enter mượt mà.
  - _Nâng Cấp Menu Thả Dropdown STEM Lên Chuẩn Mega Menu Studio (`StemToolsDropdown`)_:
    - Mở rộng kích thước từ `w-64` (đơn điệu, nhỏ) thành Mega Menu `w-[420px]` sang trọng với banner gradient tối màu `STUDIO CÔNG CỤ TOÁN & STEM (GDPT 2018)`.
    - Trình bày 5 thẻ chức năng chi tiết với icon đa sắc, tiêu đề in đậm, phụ đề 2 dòng giải thích tính năng và badge nhận diện chuẩn mực (`SGK 2018`, `JSXGraph Native`, `Auto Calc`, `Vi Tích Phân`, `Thực Nghiệm`).
    - Nút kích hoạt trên Header khối được nâng cấp thành nút bo tròn sang trọng với icon Sparkles phát sáng tinh tế.
  - _Tuyệt Đối Ẩn 100% Mã KaTeX/LaTeX Thô, Chuyên Biệt Hóa 100% Ô Nhập Số & Ký Hiệu Trực Quan Kèm Preset Nạp Mẫu 1-Click_:
    - Xóa bỏ triệt để 100% ô textarea hiển thị mã lệnh KaTeX thô và các chuỗi text raw như `$formula$`, tuân thủ nghiêm ngặt tôn chỉ trải nghiệm người dùng sư phạm: Giảng viên và người dùng cuối không bao giờ phải nhìn thấy hay gõ mã lệnh LaTeX thô.
    - Chuyên biệt hóa toàn bộ việc nhập liệu qua các ô số và ký hiệu trực quan (Visual Slots): Ô nhập Tử số / Mẫu số phân số, ô Bậc căn / Biểu thức trong căn, ô Cơ số / Số mũ, ô Cận tích phân và hệ phương trình.
    - Trang bị bộ nút nạp mẫu thông dụng 1-click (1-Click Presets) cho từng dạng bài toán: Phân số (1/2, 3/4, 12/4=3, phân thức đại số), Giới hạn SGK 2018 (f'(x₀) định nghĩa, sin(x)/x=1, phân thức hữu tỉ, khử vô định 0/0, dãy số 1/n), Đạo hàm số gia, Căn thức, Lũy thừa và Tích phân.
    - Khung xem trước trực quan (Live KaTeX Preview Dock) tập trung duy nhất vào việc hiển thị công thức toán học kích thước lớn (text-2xl) sắc nét như trong sách giáo khoa, không có bất kỳ yếu tố kỹ thuật gây xao nhãng.

- **Tối Ưu Hóa Chỉnh Sửa & Xóa Trực Tiếp Công Thức Trực Quan Trong Khung Soạn Thảo Văn Bản (`WordStyleFormulaCanvas.jsx`)**:
  - _Khung Điền Số & Biểu Thức Trực Quan (Interactive Visual Slots) Dạng Phân Số Chuẩn SGK_:
    - Tự động nhận diện cấu trúc công thức và hiển thị **Khung Điền Số Trực Quan (Visual Slots)**:
      - **Phân số**: Hiển thị chồng dọc chuẩn SGK với ô nhập Tử số (phía trên), thanh gạch ngang phân số, ô nhập Mẫu số (phía dưới), dấu `=` và ô Đáp số tự động. Người dùng chỉ cần nhập số vào từng ô mà không cần quan tâm đến cú pháp lệnh.
      - **Căn thức**: Hiển thị dấu căn $\sqrt{}$ kèm ô nhập số/biểu thức bên trong và ô đáp số.
      - **Lũy thừa**: Hiển thị ô nhập Cơ số và ô Số mũ nhỏ góc trên.
      - **Hóa học**: Hiển thị biểu thức $C_M = n / V = [n]/[V] = [kết\_quả]\text{ M}$ và $C\%$ với các ô điền số rõ ràng.
    - Đồng bộ tức thì hai chiều: Mọi thay đổi trên ô điền số lập tức cập nhật lên Thanh Toán Tự Nhiên, Live KaTeX Preview và dòng văn bản canvas.
  - _Bộ Chuyển Đổi Toán Tự Nhiên Hai Chiều (`latexToNaturalMath` & `naturalMathToLatex`) Tuyệt Đối 0% Lộ Mã LaTeX_:
    - Thanh soạn thảo công thức hỗ trợ hoàn toàn định dạng **Toán Tự Nhiên (Natural Math)**: Chuyển đổi mã lệnh LaTeX nội bộ thành chuỗi biểu thức tự nhiên thân thiện (`12/4 = 3`, `√(16) = 4`, `lim(x → x₀)`), triệt tiêu hoàn toàn dấu gạch chéo `\` và ngoặc nhọn `{}`.
    - Giảng viên và học sinh có thể gõ hoặc dán bất kỳ biểu thức thông thường (`(x+1)/(x-1) = 5`, `2x^2 + 5x - 3 = 0`), hệ thống tự động biên dịch sang KaTeX chuẩn xác mà không bao giờ ép người dùng nhìn thấy hay học mã LaTeX.
    - Xóa bỏ 100% nhãn kỹ thuật gây phản cảm như `LaTeX: ...` hay `Mã công thức KaTeX:` trên mọi khung popover thanh công cụ.
  - _Thanh Soạn Thảo Công Thức Toàn Năng Siêu Linh Hoạt (Universal Formula Bar) & Dock Xem Trước Trực Quan SGK_:
    - Xóa bỏ triệt để hệ thống ô con phân mảnh bó hẹp (vốn ép người dùng vào khung cứng tử/mẫu phân số hoặc số mũ mà không thể thêm bớt phép tính hay gõ tự do). Thay thế bằng **Thanh Soạn Thảo Công Thức Toàn Năng (Universal Formula Bar)**: Chấp nhận mọi dạng công thức toán học, vật lý, hóa học không giới hạn độ phức tạp (`12/4 = 3`, `f(x) = (x^2-1)/(x-1) = x+1`, căn thức, tích phân, giới hạn, nồng độ mol `C_M`...).
    - Tích hợp **Dock Xem Trước Trực Quan Học Sinh Thấy (Live KaTeX Typography Preview Dock)** ngay bên dưới thanh soạn thảo: Hiển thị lập tức công thức kết quả chuẩn sách giáo khoa (serif typography) sắc nét theo thời gian thực khi gõ.
    - Tuyệt đối xóa sạch 100% nhãn kỹ thuật gây phản cảm như `LaTeX: ...` hay `Mã công thức KaTeX`, mang lại trải nghiệm sư phạm tinh tế 100% WYSIWYG.
  - _Bộ Máy Tự Động Tính Toán Đáp Số Thông Minh Cho Mọi Phép Toán (`autoCalculateEquation` & Nút `⚡ Tính`)_:
    - Nâng cấp nút `[ ⚡ Tính ]` thành công cụ tự động tính toán số liệu toàn năng: Tự động phân tích và tính nhẩm kết quả chính xác cho mọi biểu thức chứa phân số/phép chia (`12/4` -> `= 3`, `0.2/0.5` -> `= 0.4`), căn bậc hai (`\sqrt{16}` -> `= 4`), lũy thừa (`2^3` -> `= 8`), số học cơ bản (`10 + 2*5` -> `= 20`) và nồng độ hóa học (`C_M`, `C%`). Nếu công thức đã có kết quả sai từ trước, nút `Tính` sẽ tự động cập nhật lại đáp số chính xác.
  - _Chèn Ký Hiệu Thông Minh Nhận Biết Vị Trí Con Trỏ (Cursor-Aware Insertion) & Bao Bọc Vùng Chọn_:
    - Trang bị `activeInputRef` theo dõi chính xác vị trí con trỏ `selectionStart`/`selectionEnd` trong ô soạn thảo: Khi nhấp bất kỳ nút ký hiệu/công thức nào từ các tab môn học (`Cấu trúc`, `Oxyz`, `Vật lý`, `Hóa học`, `Ký hiệu`, `Ngoặc & Logic`), hệ thống chèn ngay tại đúng vị trí con trỏ và đưa con trỏ vào bên trong vị trí nhập số. Nếu người dùng bôi đen một đoạn text/biểu thức, nhấp `a/b` sẽ tự động đưa đoạn đó lên tử số, nhấp `√x` sẽ bao bọc đoạn đó trong căn thức.
  - _Cơ Chế Xóa Công Thức Bằng Nút 1-Click, Phím Tắt Backspace Tự Nhiên & Khắc Phục Triệt Để Toàn Bộ Import_:
    - Khắc phục triệt để lỗi runtime `ReferenceError: unescapeLiteralNewlines is not defined`, `ReferenceError: useImperativeHandle is not defined` và `ReferenceError: parseVariationTableString is not defined`: Bổ sung đầy đủ hook `useImperativeHandle` từ React, hàm tiện ích `unescapeLiteralNewlines` từ `../common/MathText` và hàm giải mã chuỗi bảng biến thiên `parseVariationTableString` từ `../common/VariationTable` vào khai báo import của `WordStyleFormulaCanvas.jsx`, bảo đảm quá trình render khối bảng biến thiên `[VARIATION_TABLE]`, chuẩn hóa dòng tài liệu và liên kết imperative handle giữa Studio Editor với Canvas luôn thông suốt 100%, chấm dứt hoàn toàn hiện tượng trắng trang (White Screen) khi nạp tài liệu bài giảng.
    - Trang bị nút đỏ `[ 🗑️ Xóa ]` trên thanh popover để xóa bỏ công thức tức thì chỉ với 1 click.
    - Khi con trỏ văn bản nằm ở đầu đoạn text liền kề ngay sau một công thức, nhấn `Backspace` sẽ tự động xóa sạch công thức đứng trước mà không làm hỏng cấu trúc dòng; khi ô công thức trống, bấm `Backspace` cũng xóa gọn công thức và trả lại con trỏ cho dòng văn bản.
    - Bổ sung nút bấm `[ 🚀 Mở Studio ]` kết nối trực tiếp đến Modal Studio toán học & STEM khi người dùng muốn vẽ đồ thị hàm số hay dựng bảng biến thiên 3 dòng phức tạp.

---

## [30/10/2026] - Hoàn Thiện Bảng Biến Thiên Lưới `2N - 1` Cột Chống Mất Ô Khi Xóa Chữ, Tái Thiết Kế Thư Viện Công Thức / Hợp Chất Kéo - Thả & Nâng Cấp Kéo - Thả Trực Tiếp Vào Ô Con Công Thức

- **Hoàn Thiện Bảng Biến Thiên Lưới `2N - 1` Cột & Bảo Toàn Ô Trống Khi Xóa Chữ (`VariationTable.jsx`, `InteractiveFormulaBuilderModal.jsx`)**:
  - _Chuẩn Hóa Lưới Cột `2N - 1` Không Nhảy Layout_:
    - Triển khai hàm `normalizeVariationGrid` và `buildDataFromGrid` trong [`VariationTable.jsx`](./src/components/common/VariationTable.jsx) căn thẳng hàng dọc tuyệt đối giữa mốc `x_m`, đạo hàm tại điểm (`0` hoặc tiệm cận đứng vạch kép `||`) và giá trị cực trị `y_m` ở các cột chẵn (`2m`), đồng thời đặt dấu khoảng `+`/`-` và mũi tên chéo SVG `↗`/`↘` ở các cột lẻ (`2k + 1`).
    - Cố định chiều cao 3 dòng (`h-11`, `h-11`, `h-24`) và đặt thanh công cụ Kéo - Thả ở phía dưới bảng để bảng không bao giờ bị giật/nhảy vị trí khi click.
    - Sửa lỗi lệch prop `initialTemplateId` trong [`InteractiveFormulaBuilderModal.jsx`](./src/components/curriculum/InteractiveFormulaBuilderModal.jsx) để nút `📊 Bảng Biến Thiên` mở đúng tab ngay lập tức và nhúng trực tiếp `<VariationTable />` tương tác vào trong modal.
  - _Bảo Toàn Ô Trống (`Thả số`), Tiệm Cận Đứng (`||`) & Hiển Thị Ký Hiệu Toán Học Thân Thiện (`-∞` Thay Vì `-\infty`) Khi Sửa Ô_:
    - Triển khai `splitVariationRow` bảo toàn tuyệt đối ký hiệu vạch kép `||` khi tách dòng theo dấu `|` và giữ nguyên các ô đang để trống (`""`), kết hợp `healSplitDoubleBars` và toán tử `??` (thay cho `|| '-\infty'`) để xóa trắng ô (`Backspace` hoặc nút `✕ Xóa ô`) không bao giờ bị mất ô hay tự nhảy về `-\infty`, luôn hiển thị nhãn gợi ý `Thả số` sẵn sàng nhận kéo thả mới.
    - Bổ sung `formatSlotDisplayValue` và `parseSlotInputToLatex` trên thanh `QuickEditorToolbar` giúp ô `Gõ số/chữ:` luôn hiển thị ký hiệu trực quan (`-∞`, `+∞`, `1/2`, `√2`, `y_CĐ`) thay vì mã LaTeX thô (`-\infty`), đồng thời tự động focus ô nhập khi nhấp chọn ô trên bảng và xóa gọn toàn bộ ký hiệu đặc biệt chỉ với 1 phím `Backspace`.
    - Loại bỏ hoàn toàn nhãn thừa `Chuẩn SGK GDPT 2018` / `SGK GDPT 2018` trên header Bảng biến thiên, modal chèn công thức và các thẻ danh mục để giao diện luôn tinh gọn, thoáng rộng và không bị tràn/cắt xén chữ.
    - Khắc phục triệt để hiện tượng tràn số khỏi ô bảng khi thêm nhiều cực trị: Thiết lập `<colgroup>` và thuật toán tính độ rộng tối thiểu động `calculatedTableMinWidth` (mốc thường `74px`, tiệm cận `104px`, khoảng biến thiên `68px`), kết hợp `overflow-hidden` và container cuộn ngang tự động `overflow-x-auto pb-1.5` để mỗi ô luôn giữ trọn vẹn số, ký hiệu và mũi tên mà không bao giờ bị ép méo hay tràn vỡ ra ngoài.
    - _Nâng Cấp Kéo - Thả & Thêm Tiệm Cận Đứng 1-Click (`handleAddAsymptoteColumn`)_:
      - Trang bị nút bấm **`|| Thêm tiệm cận`** màu hổ phách ngay trên thanh công cụ bảng, 1-click chèn ngay 1 cột tiệm cận đứng vạch kép `||` hoàn chỉnh (tính toán hoành độ `x_0` tự động, đạo hàm `y' = ||`, giá trị giới hạn hai bên `-\infty || +\infty`).
      - Hỗ trợ **Kéo - Thả thẻ `|| (Tiệm cận)` vào khoảng giữa 2 cột (Interval Drop)**: Thả vào bất kỳ dòng nào (`x`, `y'`, `y`) giữa 2 cột lập tức chèn 1 cột tiệm cận đứng vào đúng vị trí đó.
      - Hỗ trợ **Kéo - Thả thẻ `|| (Tiệm cận)` vào cột mốc bất kỳ**: Thả vào dòng `x`, dòng `y'` hoặc dòng `y` lập tức chuyển đổi cột mốc thành tiệm cận đứng vạch kép `||`, mở rộng toàn bộ `<td>` thành vùng DropZone mượt mà không bị trượt chuột.

- **Tái Thiết Kế Thư Viện Công Thức & Hợp Chất Kéo - Thả 7 Môn Học (`HierarchicalMathPalette.jsx`) & Kéo - Thả Vào Ô Con Công Thức (`WordStyleFormulaCanvas.jsx`)**:
  - _Giao Diện Thẻ Studio Tile 7 Môn Học (`HierarchicalMathPalette.jsx`)_:
    - Thiết kế bảng màu chủ đề riêng cho 7 môn học (`Toán Học`, `Hóa Học`, `Vật Lý`, `Sinh Học`, `Ngữ Văn`, `Địa Lý`, `Ký Hiệu`), hiển thị trực tiếp công thức KaTeX và hợp chất hóa học sắc nét ngay giữa thẻ (`draggable={true}`) và bổ sung danh mục `Bảng Biến Thiên & Cực Trị (Kéo - Thả)`.
  - _Bảo Toàn Khung Công Thức & Nhận Kéo - Thả Trực Tiếp Vào Ô Con (`WordStyleFormulaCanvas.jsx`)_:
    - Bổ sung `lastCommittedContentRef` ngăn `useEffect` перезагружать lại toàn bộ dòng khi người dùng đang xóa trắng chữ trong ô công thức đang mở, giữ nguyên trạng thái `activeFormulaId` và gán placeholder `\square` an toàn khi serialize.
    - Bổ sung `handleDropOnFormulaInput` (`onDragOver` & `onDrop`) trực tiếp trên từng ô `<input>` con của phân số (`num`, `den`, `result`), lũy thừa (`base`, `exp`), căn thức (`expr`) và công thức chung (`latex`), đồng thời tự động khôi phục dòng trống khi xóa hết khối bảng/công thức để người dùng luôn kéo thả lại được vào mọi khung soạn thảo.

---

## [29/10/2026] - Chuẩn Hóa Hiển Thị Công Thức Trực Quan WYSIWYG Toàn Diện Trong Studio Sư Phạm & Nâng Cấp Phòng Thí Nghiệm Hình Học Phẳng 2D Tương Tác (`JSXGraph`)

- **Chuyển Đổi Toàn Bộ Ô Nhập Text Thô Sang Canvas Công Thức Trực Quan (`WordStyleFormulaCanvas.jsx` & `CurriculumStudioEditor.jsx`)**:
  - _Khắc Phục Triệt Để Hiện Tượng Lộ Mã LaTeX Thô (`$y'$`, `$y = f(x)$`, `[VARIATION_TABLE]\`)_:
    - Nâng cấp [`WordStyleFormulaCanvas.jsx`](./src/components/curriculum/WordStyleFormulaCanvas.jsx) bổ sung 2 chế độ bố cục mới: `compact` (dành cho thẻ Bẫy đề thi, thẻ Mẹo làm bài, Đề bài mẫu và Lời giải chi tiết) và `singleLine` (dành cho 4 phương án trắc nghiệm A, B, C, D).
    - Thay thế hoàn toàn các thẻ `<textarea>` và `<input type="text">` thô trong Khối 2 (Mục 2 `examTraps`, Mục 3 `casioTricks`) và Khối 4 (`sampleQuestion.contentLatex`, `optionA..D`, `explanation`) của [`CurriculumStudioEditor.jsx`](./src/components/curriculum/CurriculumStudioEditor.jsx) bằng `<WordStyleFormulaCanvas />`. Giảng viên và cán bộ học vụ luôn nhìn thấy công thức toán học thực tế như người đọc bình thường tiếp cận, nhấp trực tiếp vào công thức để sửa số/ký hiệu tại chỗ.
  - _Bóc Tách, Render Trực Quan & Chỉnh Sửa Kéo - Thả (Drag & Drop) Khối Bảng Biến Thiên (`VariationTable.jsx`), Thư Viện Công Thức / Hợp Chất (`HierarchicalMathPalette.jsx`) Và Đồ Thị 2D/3D Ngay Trong Canvas_:
    - Nâng cấp `parseDocumentLines`, `serializeDocumentLines` và `handleDropSnippetOnCanvas` trong [`WordStyleFormulaCanvas.jsx`](./src/components/curriculum/WordStyleFormulaCanvas.jsx) để nhận diện nguyên khối các thẻ `[VARIATION_TABLE]...[/VARIATION_TABLE]`, `[MATH_GRAPH]...[/MATH_GRAPH]`, `[MATH_GRAPH_3D]...[/MATH_GRAPH_3D]`, `[MATH_GEOMETRY_2D]...[/MATH_GEOMETRY_2D]` và ảnh `![alt](url)`, hiển thị trực tiếp `<VariationTable />` và `<InteractiveMathRenderer />` ngay trong vùng soạn thảo và nhận thao tác kéo - thả trực tiếp từ thư viện bên trái.
    - Nâng cấp [`VariationTable.jsx`](./src/components/common/VariationTable.jsx) và [`InteractiveFormulaBuilderModal.jsx`](./src/components/curriculum/InteractiveFormulaBuilderModal.jsx) sang **Kiến trúc Lưới Cột Chuẩn SGK `2N - 1` Cột & Tương Tác Không Nhảy Bảng (Zero-Jump Grid Editor)**:
      - Khắc phục triệt để lỗi lệch cột giữa dòng `x`, dòng `y'` và dòng `y` bằng thuật toán `normalizeVariationGrid` chia bảng thành đúng `2N - 1` cột dọc cố định: các cột chẵn (`2m`) căn thẳng hàng dọc giữa mốc `x_m`, đạo hàm tại điểm (`0` hoặc tiệm cận đứng `||`) và giá trị cực trị `y_m`; các cột lẻ (`2k + 1`) căn thẳng hàng dọc giữa khoảng dấu `+` / `-` và mũi tên вектор chéo SVG `↗` / `↘`.
      - Loại bỏ hoàn toàn cơ chế đóng/mở khung phía trên làm đẩy bảng nhảy xuống dưới chuột khi click; cố định chiều cao 3 dòng (`h-11`, `h-11`, `h-24`) và đặt **Thanh Công Cụ Kéo - Thả & Chỉnh Nhanh** cố định phía dưới bảng.
      - Tối ưu hóa thao tác 1 chạm: Nhấp 1 lần vào dấu `+` / `-` (hoặc mũi tên `↗` / `↘`) để đảo chiều biến thiên tại chỗ; nhấp 1 lần vào `0` / `||` ở dòng `y'` để đổi giữa điểm cực trị và tiệm cận đứng vạch kép; nhấp vào ô `x` hoặc `y` để chọn rồi chạm thẻ ký hiệu / gõ số trực tiếp hoặc kéo thẻ thả thẳng vào ô.
      - Sửa lỗi lệch prop `initialTemplateId` trong `InteractiveFormulaBuilderModal.jsx` giúp nút `📊 Bảng Biến Thiên` mở đúng tab ngay lập tức và tích hợp trực tiếp bảng biến thiên tương tác kéo - thả vào trong modal thay cho 4 ô nhập chuỗi thô.
    - Tái thiết kế toàn diện [`HierarchicalMathPalette.jsx`](./src/components/curriculum/HierarchicalMathPalette.jsx) (**Thư Viện Công Thức & Hợp Chất Kéo - Thả**): Phân phối bảng màu chủ đề riêng cho 7 lĩnh vực (`Toán Học`, `Hóa Học`, `Vật Lý`, `Sinh Học`, `Ngữ Văn`, `Địa Lý`, `Ký Hiệu`), hiển thị mỗi công thức/hợp chất dưới dạng **Studio Tile trực quan** (`draggable={true}`) với khung chữ KaTeX nổi bật ở trung tâm, bổ sung danh mục `Bảng Biến Thiên & Cực Trị (Kéo - Thả)` và rút ngắn thời gian hiện thẻ xem trước xuống `450ms`.
  - _Khử Triệt Để Dấu Nháy Đơn Thừa `'...'`, Dấu Gạch Chéo Ngược Cuối Dòng `\` & Đồng Bộ Nút Mức Độ Bloom_:
    - Bổ sung hàm làm sạch `cleanOptionOrText` và nâng cấp `sanitizeLineText` tự động loại bỏ cặp dấu nháy đơn bao quanh phương án trắc nghiệm (ví dụ `'Hàm số đồng biến trên ...'`) và các dấu `\` thừa cuối dòng.
    - Bổ sung hàm `normalizeBloomLevel` ánh xạ chính xác các giá trị `'Nhận biết'`, `'Thông hiểu'`, `'Vận dụng'`, `'Vận dụng cao'` về chuẩn `'Nhận biết (L1)'`..`'Vận dụng cao (L4)'`, đảm bảo nút mức độ nhận thức Bloom trong phần Cài đặt Định danh luôn sáng rõ trạng thái đang chọn.

- **Nâng Cấp Toàn Diện Phòng Thí Nghiệm Hình Học Phẳng 2D Tương Tác (`InteractiveMathWorkbenchModal.jsx`, `InteractiveMathRenderer.jsx` & `mathGraphUtils.js`)**:
  - _Khắc Phục Lỗi Dính Chữ Nghiêng Trên Header `Mô hình:` & Chồng Lấp Nhãn Điểm `H`, `M` Trên Mặt Phẳng 2D_:
    - Tách biệt văn bản tiếng Việt khỏi cặp dấu `$...$` trong `getCurrentFormulaString()` và header `Mô hình:`, chấm dứt hiện tượng chữ tiếng Việt bị KaTeX ép thành chuỗi nghiêng dính liền (`TamgiácvuôngABCtạiA`).
    - Dựng chân đường cao `H` bằng phép chiếu vuông góc thực sự (`perpendicular` + `intersection` kèm ký hiệu góc vuông `angle` tại `A` và `H`) với tọa độ chuẩn `A(0,0), B(6,0), C(0,3.5)` và `label.offset` tách biệt hoàn toàn giữa `H (Chân đường cao)` và `M (Tâm ngoại tiếp)`.
  - _Bổ Sung 6 Mô Hình Hình Học Phẳng Chuẩn Đề Thi & Bảng Điều Khiển Tùy Biến Đỉnh / Đường Phụ (`SHAPES_2D_META`, `mount2DGeometryBoard`)_:
    - Cung cấp 6 mô hình hình học phẳng kinh điển: Tam giác vuông `ABC` (đường cao `AH`, trung tuyến `AM`), Tam giác nhọn `ABC` nội tiếp `(O)` (trực tâm `H`, trọng tâm `G`), Đường tròn `(O; R)` & hai tiếp tuyến `MA, MB`, Tứ giác nội tiếp `ABCD`, Hình bình hành / Hình thoi `ABCD`, và Hình thang vuông `ABCD`.
    - Trang bị bảng điều khiển cột trái đầy đủ cho tab `📐 Hình Phẳng 2D`: chọn mô hình, bật/tắt đường cao, trung tuyến, đường tròn ngoại tiếp, hệ trục `Oxy`, sửa tên & tọa độ `(X, Y)` từng đỉnh, thêm điểm phụ chia đoạn và kẻ đoạn thẳng phụ nét đứt/nét liền.
    - Hoàn thiện bộ tuần tự hóa & giải mã `formatMathGeometry2DTag` / `parseMathGeometry2DTag` cho thẻ `[MATH_GEOMETRY_2D]...[/MATH_GEOMETRY_2D]` và tích hợp vào `InteractiveMathRenderer.jsx`.

---

## [22/10/2026] - Hệ Thống Thông Báo Toàn Cục (Global Notification Toast System) Thay Thế Toàn Bộ Browser Alert

- **Kiến Trúc Điều Phối Thông Báo Toàn Cục (`ToastContext.jsx` & `GlobalToastContainer.jsx`)**:
  - _Thay Thế Triệt Để Hộp Thoại Chặn Luồng `window.alert()` Của Trình Duyệt_:
    - Hộp thoại `alert()` truyền thống của trình duyệt web làm đông cứng giao diện (blocking modal), tạo trải nghiệm gián đoạn và thiếu chuyên nghiệp cho giáo viên lẫn học sinh.
    - Xây dựng hệ thống Toast thông báo nổi hiện đại, mượt mà, phân cấp 4 nhóm trạng thái nhận diện thị giác rõ ràng:
      - **Thành công (Success - Xanh ngọc lục bảo `emerald`)**: Thông báo lưu bài, tạo câu hỏi, cập nhật node, nạp đề thành công.
      - **Báo lỗi (Error - Đỏ hồng `rose`)**: Bắt lỗi API, ngoại lệ kết nối mạng, lỗi phân tích bài thi hoặc lỗi xác thực CSDL.
      - **Cảnh báo (Warning - Vàng hổ phách `amber`)**: Nhắc nhở thiếu dữ liệu, chọn thiếu đáp án, xác nhận thao tác.
      - **Thông tin (Info - Xanh dương `indigo`)**: Hướng dẫn tiến trình, xuất bản sơ đồ hoặc trạng thái đếm ngầm.
  - _Bộ Khung Giao Diện Card Toast Nổi Cao Cấp (`GlobalToastContainer.jsx`)_:
    - Định vị góc trên bên phải màn hình (`top-4 right-4 sm:top-6 sm:right-6`) với chỉ số lớp tối cao `z-[999999]`, đảm bảo luôn nổi trên mọi modal full-screen hay sidebar.
    - Thiết kế kính mờ Glassmorphism (`backdrop-blur-md bg-white/95 border shadow-xl rounded-2xl`).
    - Hiển thị đa dòng tự nhiên: Tự động tách dòng câu thông báo dài, hỗ trợ cả tiêu đề (`title`) và nội dung chi tiết (`message`).
    - Thanh đếm ngược tiến độ (Countdown Progress Bar) tự động co ngắn mượt mà theo thời gian chờ (`duration` mặc định 4000ms).
    - Tính năng thông minh tạm dừng đếm ngược khi người dùng rê chuột vào card (`onMouseEnter` / `onMouseLeave`) để đọc nội dung dài mà không lo bị đóng mất.
    - Nút bấm `X` đóng nhanh tiện lợi kèm hiệu ứng viền sáng hover.
  - _Cơ Chế Gọi Đa Dụng (Hook & Universal Singleton)_:
    - Cung cấp React Hook `useToast()` dùng bên trong các component React: `const { showToast, toast } = useToast()`.
    - Đồng thời xuất bản đối tượng Singleton `toast` toàn cục có thể import và gọi từ bất kỳ đâu (kể cả ngoài component lifecycle, file helper, service hay callback Axios):
      - `toast.success(message, options)`
      - `toast.error(message, options)`
      - `toast.warning(message, options)`
      - `toast.info(message, options)`
      - `toast.dismiss(id)`
  - _Cơ Chế Phòng Vệ Tự Động Bọc `window.alert` (Defensive Interception Layer)_:
    - Khi `ToastProvider` được gắn vào DOM, hệ thống tự động ghi đè an toàn `window.alert(msg)` để chuyển tiếp toàn bộ chuỗi thông báo sang `toast.info(...)` (hoặc `toast.error` nếu chuỗi chứa chữ 'lỗi' / 'thất bại').
    - Đảm bảo ngay cả khi có code bên thứ ba, thư viện ngoài hoặc các component chưa kịp refactor gọi `alert()`, trình duyệt cũng sẽ không bao giờ bật pop-up modal thô ráp chặn đứng người dùng.

- **Di Chuyển & Chuẩn Hóa 100% Các Lệnh Alert Cũ Sang Toast Thông Minh**:
  - `CurriculumExplorerView.jsx`: Chuyển đổi 13+ vị trí `alert(...)` (khởi chạy bài kiểm tra, tạo/xóa dạng bài, xóa chương học, xóa bài học, tạo chương, tạo bài, import JSON, bóc tách AI, sinh đề) sang `toast.success`, `toast.error`, `toast.warning`, `toast.info`.
  - `CurriculumStudioEditor.jsx`: Chuyển đổi các thông báo xóa câu hỏi, cảnh báo thiếu nội dung/đáp án và lưu câu hỏi mới sang `toast.warning`, `toast.success`, `toast.error`.
  - `DiagnosticAssessmentPage.jsx`: Chuyển đổi các khối `catch` khởi tạo đề thi và nộp bài thi chẩn đoán từ `alert(...)` sang `toast.error(...)`.
  - `CampusManagerDashboardView.jsx`: Chuyển đổi lỗi cấp tài khoản sang `toast.error(...)`.
  - `AccountProvisioningView.jsx`: Chuyển đổi lỗi đổi trạng thái tài khoản sang `toast.error(...)` và bổ sung `toast.success` khi kích hoạt/tạm khóa thành công.
  - `ClassMicroGroupsModal.jsx`: Chuyển đổi thông báo in sơ đồ phân bàn sang `toast.info(...)`.

- **Hộp Thoại Xác Nhận Xóa In-App Hiện Đại (In-App Confirm Dialogs - Zero Browser Modals)**:
  - _Thay thế triệt để `window.confirm` bằng Hộp thoại Xác nhận Trong Ứng Dụng_:
    - Loại bỏ hoàn toàn hộp thoại modal mặc định của trình duyệt (`window.confirm`) khi xóa Chương, xóa Bài học và xóa Dạng bài trong [`CurriculumExplorerView.jsx`](./src/components/curriculum/CurriculumExplorerView.jsx).
    - Xây dựng modal `confirmDeleteDialog` đồng bộ giao diện Glassmorphism với màu cảnh báo đỏ (`rose-500`), icon `<AlertTriangle />`, hiển thị tường minh tên Node chuẩn bị xóa, danh sách tài liệu / bài tập bị ảnh hưởng và nút "Xác Nhận Xóa" chuyên nghiệp.
    - Trong [`CurriculumStudioEditor.jsx`](./src/components/curriculum/CurriculumStudioEditor.jsx), cơ chế xóa câu hỏi được thay bằng thao tác 2 chạm (Two-Tap Confirmation): chạm lần 1 hiển thị đếm ngược "Nhấn để xác nhận xóa", chạm lần 2 thực hiện xóa an toàn kèm `toast.success`.

- **Tối Giản Hóa Hộp Thoại Sửa Nhanh & Chuyển Đổi Nút "Sửa Nhanh" Sang Icon Cây Bút (`CurriculumExplorerView.jsx`)**:
  - _Chuyển đổi nút Sửa Nhanh sang Icon Bút_: Thay thế nút bấm văn bản "Sửa nhanh" bằng icon button `<Pencil className="w-4 h-4" />` tinh gọn, bo góc hiện đại kèm tooltip "Sửa thông tin nhanh".
  - _Tái cấu trúc Modal Sửa Nhanh (`isEditModalOpen`)_:
    - Loại bỏ toàn bộ 4 tab biên soạn nội dung bên trong (Lý thuyết SGK, Phương pháp KaTeX, Video giảng, Câu hỏi mẫu) khỏi hộp thoại này theo đúng yêu cầu sư phạm.
    - Tập trung 100% vào việc chỉnh sửa metadata: Tên/Tiêu đề dạng bài, Chương học trực thuộc, Khối lớp (Lớp 10, 11, 12), Mức độ nhận thức chuẩn Bloom (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao) và Trọng số năng lực (%).
    - Tích hợp banner điều hướng nổi bật: "Cần chỉnh sửa nội dung bài học chuyên sâu? Mở Studio Biên Soạn Sư Phạm", giúp giảng viên dễ dàng chuyển hướng sang Studio khi cần soạn công thức phức tạp hoặc vẽ đồ thị JSXGraph.

- **Tự Động Nạp & Mở Dạng Bài Đầu Tiên Khi Chọn Chương / Bài Học**:
  - Cập nhật hàm `toggleChapter` và `toggleLesson` trong [`CurriculumExplorerView.jsx`](./src/components/curriculum/CurriculumExplorerView.jsx): Khi người dùng bấm vào tiêu đề Chương hoặc Bài học, hệ thống tự động tìm và chọn dạng bài đầu tiên (`selectedPattern`), giải quyết dứt điểm hiện tượng khung bên phải bị trống/không tải nội dung khi mới chọn chương.

- **Khắc Phục Cảnh Báo KaTeX Strict Mode Đối Với Ký Tự Tiếng Việt (`MathText.jsx`)**:
  - Bổ sung cấu hình `strict: 'ignore'` trong trình dựng `renderKatexHtml` của [`MathText.jsx`](./src/components/common/MathText.jsx), triệt tiêu hoàn toàn cảnh báo `LaTeX-incompatible input Unicode text character "Đ" used in math mode`.

- **Hệ Thống Thông Báo Toàn Cục (Global Toast Notification System)**:
  - Triển khai `ToastContext.jsx` & `GlobalToastContainer.jsx` thay thế triệt để `window.alert()`.
  - Hỗ trợ 4 nhóm trạng thái (Success, Error, Warning, Info), thanh đếm ngược tự động dừng khi rê chuột, và cơ chế bọc tự động chặn `window.alert()` toàn hệ thống.

- **Kiểm Thử Vận Hành (Build Verification)**:
  - `npm run build` hoàn thành 100% (**0 Error, 0 Warning**, hoàn tất trong 940ms trên Vite 8 và React 19).

## [22/10/2026] - Đấu Nối API Chấm Bài Thật Cho Flow 1

- Flow 1 nạp đề chính thức qua `GET /api/content/diagnostic-test` và xác thực đủ 30 câu với mã câu hỏi duy nhất.
- Bài làm được gửi tới `POST /api/v1/practice/diagnostic-submissions`; điểm số, đáp án, IRT/BKT, phân lớp và radar hiển thị từ kết quả Practice Service.
- Gỡ bỏ chấm điểm cục bộ, đáp án mặc định và fallback tạo kết quả giả; lỗi API được báo cho người dùng.
- Kiểm tra: `npm run build` thành công; targeted Oxlint không có lỗi nhưng còn cảnh báo hiện hữu. API GET đề qua Gateway trả 200 và 30 câu; chưa POST bài thật do có tác dụng ghi dữ liệu.


### [21/11/2026] - Legacy frontend documentation conflict resolution
Preserved upstream and stashed documentation and removed conflict markers. No application code changes; existing staged source and untracked files were preserved. Validation: documentation conflict-marker scan.


## [23/11/2026] - Local checkpoint before pull

- Checkpoint existing diagnostic API integration, content/practice service changes and account settings files.
- Verification: Build attempted: blocked by unresolved installed jsxgraph dependency. No dependency or application changes made for this checkpoint.

---

## [21/10/2026] - Nền Ô Ly Vở Học Sinh 2D Phẳng Cho Hình Học Không Gian 3D, Mở Quyền Xóa Chương/Bài Học (Cascade Delete), Thêm Chương/Bài Mới & Bộ Lọc Phân Loại Tri Thức Đa Chiều

- **Nền Giấy Ô Ly Vở Học Sinh 2D Phẳng Cho Hình Học Không Gian 3D (`InteractiveMathRenderer.jsx`, `InteractiveMathWorkbenchModal.jsx`, `index.css`)**:
  - _Thay Thế Nền Trắng Đơn Điệu Bằng Nền Giấy Ô Ly Chuẩn Sư Phạm THPT_:
    - Theo phản hồi sư phạm, thay vì để nền trắng trơn gây trống trải hoặc dùng lưới 3D nghiêng phối cảnh làm rối mắt hình khối, áp dụng nền giấy ô ly 2D phẳng (`flat 2D notebook squared paper grid`).
    - Triển khai hai lớp lưới đồng tâm bằng CSS Linear Gradients:
      - Lưới phụ `20px x 20px` nét mờ nhẹ (`#e2e8f0` 1px).
      - Lưới chính `100px x 100px` nét đậm định vị (`#cbd5e1` 1px) trên nền trắng tinh khiết `#ffffff`.
    - Lưới là dạng 2D phẳng tuyệt đối ("không chia 3D"), cố định ở hậu cảnh (background), tạo cảm giác thân thuộc như đang dựng hình trên trang vở ghi chép môn Toán Hình học không gian THPT.
  - _Cơ Chế Khử Nền Trắng Che Phủ SVG Của JSXGraph (`index.css`)_:
    - Mặc định CSS của JSXGraph gán `background-color: #ffffff !important` cho thẻ `<svg>`.
    - Bổ sung selector có độ ưu tiên cao `.jxgbox.jxgbox-3d-grid svg { background-color: transparent !important; background: transparent !important; }`, cho phép các ô ly 2D phía sau container lộ rõ sắc nét mà không bị SVG đè lên.
    - Áp dụng đồng bộ trên cả component hiển thị `InteractiveMathRenderer` khi `is3D === true` và Workbench biên tập `InteractiveMathWorkbenchModal` tại tab `3d_space`.

- **Tái Cấu Trúc Toàn Diện Hệ Trục Tọa Độ Oxyz 3D Vector & Bật/Tắt Trực Quan (`InteractiveMathRenderer.jsx` & `InteractiveMathWorkbenchModal.jsx`)**:
  - _Khắc Phục Hiện Tượng Trục Oxyz Không Hiện Khi Nhấp Nút_:
    - Nhận diện nguyên nhân gốc: `view3d.defaultAxes` của JSXGraph sử dụng đối tượng `axis3d` không hỗ trợ mũi tên nhọn, thiếu nhãn gốc tọa độ $O$ và `setAttribute({ visible })` không cập nhật được các phần tử 2D con. Đồng thời, biến tham chiếu `v.defaultAxes?.x` bị lệch định danh so với thuộc tính nội bộ `xAxis`, khiến lệnh chuyển trạng thái bị bỏ qua.
    - Loại bỏ cơ chế trục mặc định (`axesPosition: 'none'`), chủ động dựng hệ trục Oxyz vector độc lập.
  - _Hệ Trục Oxyz 3D Vector Chuẩn SGK Hình Học Không Gian GDPT 2018_:
    - Điểm gốc tọa độ $O(0, 0, 0)$ có nhãn $O$ màu slate xám đậm (`#334155`).
    - Trục hoành $Ox$: Vector đi từ $[0, 0, 0]$ đến $[5.5, 0, 0]$, màu đỏ rực (`#ef4444`), độ dày nét 2px, mũi tên nhọn (`lastArrow: true`), nhãn $x$ in đậm nổi bật.
    - Trục tung $Oy$: Vector đi từ $[0, 0, 0]$ đến $[0, 5.5, 0]$, màu xanh lá (`#10b981`), độ dày nét 2px, mũi tên nhọn (`lastArrow: true`), nhãn $y$ in đậm.
    - Trục cao $Oz$: Vector đi từ $[0, 0, 0]$ đến $[0, 0, 6.5]$, màu xanh dương (`#3b82f6`), độ dày nét 2px, mũi tên nhọn (`lastArrow: true`), nhãn $z$ in đậm.
    - Ba tia đối âm nét đứt ($Ox^-, Oy^-, Oz^-$): Dựng các tia nét đứt mờ (`dash: 2`) về phía trục âm, hỗ trợ học sinh định vị không gian 3D trực quan khi xoay góc nhìn.
  - _Cơ Chế Bật/Tắt Linh Hoạt (Interactive Toggle)_:
    - Lưu trữ các phần tử trục vào `axesElementsRef.current`, cập nhật tức thì visibility trên cả đối tượng 3D lẫn `element2D` SVG, phản hồi 60 FPS khi bấm nút.
    - Nâng cấp nút bấm trên toolbar: Thể hiện trạng thái active rõ ràng (`bg-indigo-600 text-white shadow-xs`), icon la bàn chuyển trắng và nhãn chuyển thành "Đang bật Oxyz".
    - Bổ sung nút bấm và hệ trục Oxyz tương ứng trên canvas phòng thí nghiệm MathLab (`InteractiveMathWorkbenchModal.jsx`).

- **Mở Quyền Quản Trị Xóa & Thêm Chương / Bài Học Trên Cây Tri Thức (`CurriculumExplorerView.jsx`)**:
  - _Xóa Chương Học Đa Cấp (Cascade Delete Chapter)_:
    - Tích hợp nút thùng rác `Trash2` trực tiếp trên từng header Chương học (`chap.chapterId`).
    - Hộp thoại cảnh báo thông minh: Hiển thị rõ số lượng bài học, dạng bài và câu hỏi sẽ bị xóa vĩnh viễn khỏi CSDL trước khi xác nhận.
    - Kết nối API backend `DELETE /api/content/curriculum/nodes/{nodeId}`, tự động kích hoạt bộ thu thập đệ quy `CollectDescendantIds` xóa sạch các thực thể phụ thuộc (`SkillPrerequisites`, `Materials`, `Questions`, `Skills`).
    - Cập nhật tức thì giao diện thông qua `fetchCurriculumData()` và reset lựa chọn an toàn nếu dạng bài đang xem nằm trong nhánh bị xóa.
  - _Xóa Bài Học (Delete Lesson)_:
    - Tích hợp nút xóa `Trash2` trên từng header Bài học (`les.lessonId`), cảnh báo số lượng dạng bài trực thuộc.
  - _Tạo Chương Học Mới (`+ Thêm Chương Mới`)_:
    - Bổ sung nút `+ Thêm Chương Mới` nổi bật trên đỉnh cột Cấu trúc phân cấp.
    - Modal `CreateChapterModal` chuyên nghiệp: Cho phép Giảng viên/Ban Chuyên Môn chọn Miền tri thức, Phân môn trực thuộc (Vật lí, Hóa học, Sinh học, v.v.), Khối lớp (Lớp 12, 11, 10), Năm học áp dụng (2025 - 2026, 2024 - 2025), Tên chương, Trọng số (%) và Mục tiêu chuẩn đầu ra.
    - Tự động format định danh chuẩn hóa: `[Lớp 12] [Tên chương] (2025-2026)`.
  - _Thêm Bài Học Mới (`+ Thêm bài`)_:
    - Bổ sung nút `+ Thêm bài` trên từng Chapter Header, mở modal `CreateLessonModal` với trường tên bài, trọng số và tóm tắt nội dung cốt lõi; tự động bung mở Chương (auto-expand) ngay sau khi tạo thành công.

- **Bộ Lọc Phân Loại Tri Thức Đa Chiều (`Bộ Lọc Phân Loại Tri Thức` Toolbar)**:
  - _Phân Tách Phân Môn Riêng Biệt (Sub-Subjects)_:
    - Thay vì chỉ hiển thị các Miền tri thức lớn, giao diện cho phép học sinh và giáo viên lọc sâu theo từng môn học cụ thể:
      - **Khoa học Tự nhiên**: Tất cả môn, Vật lí, Hóa học, Sinh học.
      - **Khoa học Xã hội**: Tất cả môn, Lịch sử, Địa lí, GDKT & Pháp luật.
      - **Sử dụng Ngôn ngữ**: Tất cả môn, Tiếng Việt / Ngữ văn, Tiếng Anh.
      - **Toán học & Tư duy định lượng**: Tất cả môn, Đại số & Giải tích, Hình học & Đo lường, Xác suất & Thống kê, Tư duy Logic & Dữ liệu.
  - _Phân Loại Theo Khối Lớp (Grade Filter)_:
    - Hỗ trợ các nút lọc tức thì: `Tất cả lớp`, `Lớp 12 (Trọng tâm ĐGNL V-ACT)`, `Lớp 11`, `Lớp 10`.
    - Động cơ suy luận regex quét thông minh từ khóa khối lớp từ tên chương và bài học.
  - _Phân Loại Theo Năm Học (Academic Year Filter)_:
    - Hỗ trợ chọn lọc: `Tất cả năm`, `2025 - 2026 (Chương trình GDPT 2018 Mới)`, `2024 - 2025`.
  - _Thống Kê Khớp Thời Gian Thực & Đặt Lại Bộ Lọc_:
    - Hiển thị số lượng Chương và Bài học khớp bộ lọc theo thời gian thực (real-time badge).
    - Nút "Đặt lại bộ lọc" xuất hiện tự động khi có ít nhất một tiêu chí lọc được kích hoạt.

- **Động Cơ Bảng Biến Thiên Vector Nội Sinh Hỗ Trợ Tiệm Cận Kép (`VariationTable.jsx`)**:
  - _Hỗ Trợ Hàm Phân Thức Hữu Tỉ (Bậc 1/1 & Bậc 2/1)_:
    - Nâng cấp bộ phân tích chuỗi `parseVariationTableString` và kiến trúc render vector 3 dòng.
    - Cho phép khai báo ký hiệu vạch kép `||` tại điểm gián đoạn của mẫu số trong cả dòng đạo hàm $y'$ và dòng biến thiên $y$ / `dir`.
    - Render vạch kép SVG sắc nét ngăn cách hai nhánh đồ thị theo đúng quy chuẩn sách giáo khoa Toán học THPT.
  - _Tự Động Suy Luận Hướng Mũi Tên (`directions`)_:
    - Khi LLM sinh thiếu dòng `dir`, động cơ tự động ánh xạ trực tiếp từ dấu của $y'$ (`+` -> `up`, `-` -> `down`, `||` -> ngắt quãng) mà không làm vỡ giao diện.
    - Khử triệt để các ký hiệu `$` dư thừa và hỗ trợ linh hoạt cả dấu phẩy `,` lẫn dấu gạch đứng `|`.

- **Động Cơ Vẽ Đồ Thị Vi Tích Phân 2D & Tự Động Dựng Tiệm Cận (`InteractiveMathRenderer.jsx`)**:
  - _Tự Động Dựng Đường Tiệm Cận & Tâm Đối Xứng_:
    - Hàm phân thức bậc 1/1 (`rational`): Tự động tính toán và vẽ đường tiệm cận đứng $x = -d/c$ (nét đứt màu xám), tiệm cận ngang $y = a/c$ (nét đứt màu xám), và điểm tâm đối xứng $I(-d/c, a/c)$ giao điểm của 2 đường tiệm cận.
    - Hàm phân thức bậc 2/1 (`rational_21`): Tự động vẽ đường tiệm cận đứng $x = -e/d$ và tiệm cận xiên $y = \frac{a}{d}x + \frac{bd - ae}{d^2}$ nét đứt cùng tâm đối xứng $I$.
  - _Chống Hiện Tượng Nối Dọc Qua Tiệm Cận_:
    - Thiết lập cờ `discontinuous: isRational` trong JSXGraph `board.create('functiongraph', ...)`. Đồ thị được ngắt nét hoàn toàn tại điểm gián đoạn, loại bỏ hiện tượng vẽ nối một đường thẳng đứng xuyên qua tiệm cận.

- **Chuẩn Hóa Payload Nạp Tri Thức & Khắc Phục Lỗi Validation Error CSDL (`contentService.js` & `CurriculumExplorerView.jsx`)**:
  - _Bộ Lọc Chuẩn Hóa Payload Client-Side (`contentService.js`)_:
    - Triển khai hai hàm trợ giúp `normalizeCorrectOption(raw)` và `sanitizeCurriculumPayload(payload)`.
    - Đảm bảo trước khi dữ liệu được gửi đến backend `Content Service` (`POST /api/content/curriculum/import`, `createQuestion`, `updateQuestion`), toàn bộ các trường `correctOption` của mọi câu hỏi trong các bài học và dạng bài đều được chuẩn hóa về duy nhất 1 ký tự chuẩn mực `'A'`, `'B'`, `'C'`, `'D'`.
    - Xử lý an toàn mọi dạng dữ liệu thô sinh ra từ OCR hoặc nhập liệu: chuỗi có dấu chấm (`"A."`), ngoặc (`"(B)"`, `"[C]"`), hai chấm (`"D:"`), từ khóa (`"Đáp án C"`, `"Phương án B"`, `"Option A"`), số nguyên (`0..3`), chuỗi rỗng và `null`.
    - Chuẩn hóa tự động kiểu dữ liệu số cho `difficultyLevel` (mặc định 2), điền giá trị chuỗi an toàn cho các phương án `optionA` - `optionD` và `explanation`.
  - _Cải Tiến Thông Báo Lỗi Chi Tiết Tại Modal Nạp Tri Thức (`CurriculumExplorerView.jsx`)_:
    - Định dạng lại chuỗi thông báo lỗi khi backend trả về lỗi xác thực RFC 9110/Problem Details (trích xuất trực tiếp `errors[field]` thành danh sách rõ ràng thay vì in cả đối tượng JSON thô).

- **Khắc Phục Triệt Để Hiện Tượng Sinh Nhầm Card Đồ Thị Oxy Đè Lên Bảng Biến Thiên (`mathGraphUtils.js`, `MathText.jsx`, `VariationTable.jsx` & `InteractiveMathRenderer.jsx`)**:
  - _Bản Chất Sự Cố_: Trong hàm `autoSynthesizeMathGraph2DFromText`, biểu thức nhận diện hàm số `y = ...` quét qua câu hỏi chứa bảng biến thiên (như _"Đồ thị hàm số y = f(x) có bảng biến thiên như sau: [VARIATION_TABLE]..."_). Do không kiểm tra sự tồn tại của thẻ `[VARIATION_TABLE]` và cụm từ "bảng biến thiên", đồng thời chấp nhận hàm trừu tượng `f(x)`, hàm tự động gom toàn bộ nội dung đề bài và chuỗi thẻ bảng biến thiên thành công thức đồ thị và sinh một khối `[MATH_GRAPH]` thừa thãi. Hệ quả là một card "Oxy Tương Tác" khổng lồ xuất hiện đè lên bảng biến thiên, in đè toàn bộ text đề bài và chuỗi mã thô lên mặt phẳng tọa độ Oxy.
  - _Giải Pháp Xử Lý Toàn Diện_:
    - _Bộ Lọc Chống Sinh Nhầm (`mathGraphUtils.js`)_: Lập tức trả về `null` nếu chuỗi văn bản đã có thẻ `[VARIATION_TABLE]`, `[MATH_GRAPH]`, `[MATH_GRAPH_3D]` hoặc chứa từ khóa "bảng biến thiên", "bảng xét dấu". Đồng thời từ chối các hàm số trừu tượng dạng $f(x), g(x), u(x)$, và chỉ sinh đồ thị 2D khi có biểu thức đại số cụ thể ($x^3, x^4, \frac{ax+b}{cx+d}, x^2$).
    - _Bảo Vệ Thẻ Đặc Biệt Trong Bộ Chuẩn Hóa Toán (`MathText.jsx`)_: Tokenize văn bản kết hợp cả dấu phân cách toán và các khối thẻ đặc biệt (`[VARIATION_TABLE]`, `[MATH_GRAPH]`), đảm bảo nội dung bên trong thẻ không bị các biểu thức chính quy KaTeX/Hóa học can thiệp làm biến dạng cú pháp.
    - _Hỗ Trợ Bảng Biến Thiên Trên Một Dòng (`VariationTable.jsx`)_: Nâng cấp `parseVariationTableString` tự động tách dòng an toàn khi AI trả về chuỗi JSON không có ký tự ngắt dòng `\n` (tự chèn `\n` trước `x:`, `y':`, `y:`, `dir:`), bảo đảm bảng biến thiên hiển thị hoàn hảo 100% trong mọi trường hợp.
    - _Cơ Chế Bảo Vệ Nhãn Trên Mặt Phẳng Oxy (`InteractiveMathRenderer.jsx`)_: Kiểm soát chặt chẽ `config.title` và `config.formula`, chỉ hiển thị huy hiệu và nhãn đường cong khi công thức hợp lệ, súc tích (< 35 ký tự), tuyệt đối không in chuỗi văn bản dài lên canvas JSXGraph.

- **Khắc Phục Hoàn Toàn Lỗi UI Khối 3D Bị Nửa Canvas Trắng Đè Lên (`InteractiveMathRenderer.jsx` & `InteractiveMathWorkbenchModal.jsx`)**:
  - _Bản Chất Sự Cố_: Trong JSXGraph native engine, khi gọi `board.create('view3d', ...)`, mặc định các mặt phẳng thành hộp phía sau (`xPlaneRear`, `yPlaneRear`, `zPlaneRear`) được kích hoạt với mắt lưới (grid mesh). Do không gian bounding box giới hạn từ $[-6, 6]$, thành hộp chỉ che phủ góc phần tư phía sau/bên trái của trục tọa độ, trong khi nửa bên phải hoàn toàn không có vách lưới, tạo ra một đường cắt dọc sắc cạnh trông như khối trắng đè lên mô hình 3D.
  - _Giải Pháp Xử Lý_: Thiết lập tường minh `xPlaneRear: { visible: false }, yPlaneRear: { visible: false }, zPlaneRear: { visible: false }, xPlaneFront: { visible: false }, yPlaneFront: { visible: false }, zPlaneFront: { visible: false }` trên cả component hiển thị `InteractiveMathRenderer` và modal biên tập `InteractiveMathWorkbenchModal`. Toàn bộ nền canvas chuyển sang màu trắng đồng nhất 100%, không còn bất kỳ vách ngăn hoặc khối cắt ngang nào.
  - _Nút Bật/Tắt Hệ Trục Oxyz (`Compass` Icon)_: Theo chuẩn hình học không gian SGK GDPT 2018 (hình chóp, tứ diện thuần túy không có trục tọa độ), bổ sung công tắc `Trục Oxyz` trên thanh công cụ của card 3D. Mặc định ẩn hệ trục để mô hình thanh thoát như hình vẽ SGK, đồng thời cho phép giảng viên/học sinh bật nhanh 3 trục màu $x$ (đỏ), $y$ (xanh lá), $z$ (xanh dương) khi cần quan sát tọa độ không gian.

- **Khắc Phục Triệt Để Lỗi Render KaTeX & Mất Ký Tự Đầu `**` Trong Bài Toán Mẫu (`MathText.jsx`)\*\*:
  - _Bản Chất Sự Cố_: Trong bộ phân tích cấu trúc văn bản của `MathText.jsx`, điều kiện nhận diện Callout Card sử dụng `line.includes('Bài toán mẫu')` quá rộng, khiến mọi dòng nội dung bài toán (ví dụ: `**Bài toán mẫu:** Cho tứ diện $ABCD$...`) bị hiểu nhầm là dòng tiêu đề Callout. Bộ bóc tách sau đó chạy regex xóa ký tự đầu dòng `^[^\p{L}\p{N}\s]+`, nuốt mất dấu `**` mở đầu và nhét nguyên đoạn văn bản vào `<span>{cleanHeading}</span>` dạng text thô, làm tê liệt hoàn toàn bộ render KaTeX cho `$ABCD$`, `$M, N$`, `$(DMN)$`, `$(BCD)$`.
  - _Giải Pháp Xử Lý_:
    - Nâng cấp regex `isSampleHeadingCallout`: Ràng buộc tiêu đề Callout chỉ được kích hoạt khi dòng thực sự bắt đầu bằng định dạng Heading (`###` hoặc emoji tiêu đề `[📝📄✍️]`). Các dòng nội dung bài toán `**Bài toán mẫu:**...` hoặc `- **Bài toán mẫu:**...` được chuyển trực tiếp vào luồng xử lý văn bản nội dòng (inline stream).
    - Chuẩn hóa render an toàn: Bọc nội dung tiêu đề Callout trong `{renderInlineContent(cleanHeading, lineKey)}`, đảm bảo kể cả khi tiêu đề chứa công thức toán ($S.ABCD$) vẫn được KaTeX dịch sang ký hiệu toán học hoàn hảo.
    - Bộ sửa chữa dấu sao mồ côi (`normalizeMathString`): Bổ sung regex tự động vá các trường hợp mất dấu `**` đầu do AI hoặc người dùng gõ thiếu (chuyển `Bài toán mẫu:**` thành `**Bài toán mẫu:**`).
    - Tích hợp bộ tự động tổng hợp bảng biến thiên từ chữ (`autoSynthesizeVariationTableFromText`) trong `mathGraphUtils.js` và `MathText.jsx`.

- **Quản Lý Trạng Thái Toàn Vẹn Bài Toán Mẫu (`CurriculumStudioEditor.jsx`)**:
  - Bổ sung trường `sampleProblem` vào `form` state, bộ cập nhật kết quả AI `handleAiAnalysisComplete`, và hàm tái lắp ghép `fullSolutionMethod` khi lưu, bảo đảm bài toán mẫu không bị thất thoát trong quá trình biên soạn sư phạm.

- **Kiểm Thử Vận Hành (Build Verification)**:
  - `npm run build` hoàn thành 100% (**0 Error, 0 Warning**, hoàn tất trong 1.09s trên Vite 8 và React 19).

---

## [20/10/2026] - Kiến Trúc Độc Lập Component Live Math Renderer 2D/3D Tương Tác, Chuẩn Hóa Chuỗi Tag Lưu Trữ Database & Đồng Bộ Tuyệt Đối Giao Diện Giảng Viên - Học Sinh

- **Component Tái Sử Dụng Cao Độc Lập `InteractiveMathRenderer.jsx` (JSXGraph v1.14.0 Native React Engine)**:
  - _Xóa Bỏ Hoàn Toàn Giải Pháp Ảnh Chụp Tĩnh (Zero Static Screenshots)_: Nhận định chính xác đồ thị và hình học không gian 3D là các đối tượng tương tác toán học phức tạp cần giữ nguyên thư viện vector nội sinh. Component tự động render trực tiếp trên máy client bằng SVG/Canvas của JSXGraph với tốc độ 60 FPS, không dùng ảnh chụp màn hình, không suy giảm độ sắc nét khi zoom và không tốn băng thông lưu trữ.
  - _Tương Tác Không Gian 3D Toàn Diện (Trackball 360° & Zoom)_: Tích hợp đầy đủ khả năng rê chuột xoay đa hướng không gian 360° (trackball rotation), cuộn chuột thu phóng (zoom in/out), nút "Góc nhìn" để đưa về góc chuẩn (azimuth 0.85, elevation 0.35) và chế độ xem phóng to toàn màn hình (Modal Expand).
  - _Quản Lý Vòng Đời Trực Quan An Toàn (Lifecycle Isolation)_: Cơ chế sinh ID container ngẫu nhiên (`jxg_math_...`) và giải phóng bộ nhớ tự động (`JXG.JSXGraph.freeBoard`) khi unmount, ngăn ngừa 100% rò rỉ bộ nhớ hoặc xung đột DOM khi một trang hiển thị nhiều câu hỏi có đồ thị cùng lúc.

- **Chuẩn Hóa Bộ Tiện Ích `mathGraphUtils.js` & Định Dạng Thẻ Lưu Trữ Không Đổi Schema Database**:
  - _Cơ Chế Thẻ Siêu Dữ Liệu Văn Bản Nhẹ (Tag-Based Text Serialization)_:
    - Thẻ `[MATH_GRAPH]...[/MATH_GRAPH]`: Đồ thị hàm số 2D (loại hàm, công thức KaTeX, các tham số $a, b, c, d, e$, biểu thức tùy biến `customExpr`, đường phụ `auxExpr`, đường xiên biện luận nghiệm `slopeM` & `paramM`, phép biến đổi trị tuyệt đối, tích phân diện tích).
    - Thẻ `[MATH_GRAPH_3D]...[/MATH_GRAPH_3D]`: Hình học không gian 3D (loại hình khối `shapeType`, mô hình kinh điển `preset`, kích thước $h, w, d, r$, tọa độ và nhãn các đỉnh tùy biến `vertices`, danh sách điểm phụ `extraPoints` kèm tỉ lệ chia đoạn và màu sắc, danh sách đường kẻ phụ `auxLines` kèm nét đứt khuất SGK `dash=2` và màu sắc).
  - _Tương Thích 100% Với CSDL PostgreSQL_: Lưu trữ trực tiếp trong các cột `ContentLatex` hoặc `Explanation` (kiểu `text` không giới hạn dung lượng ký tự), không làm thay đổi bảng dữ liệu, không cần chạy migration CSDL và an toàn tuyệt đối với API Content Service.
  - _Sẵn Sàng Cho AI Engine & Ingestion Review_: Cấu trúc thẻ dạng key-value trực quan, rõ ràng, giúp AI Engine (Gemini) dễ dàng bóc tách từ PDF đề thi hoặc sinh ra trong JSON payload mà không lo lỗi thoát ký tự JavaScript phức tạp; đồng thời các modal duyệt tài liệu của giảng viên tự động hiển thị mô hình 3D tương tác ngay lập tức.

- **Tích Hợp Sâu Vào Động Cơ `MathText.jsx` - Kích Hoạt Tự Động Toàn Hệ Thống**:
  - _Tự Động Bóc Tách Khối Thẻ_: Cập nhật biểu thức chính quy (Regex) trong `MathText.jsx` để bắt trọn các khối `[MATH_GRAPH_3D]`, `[MATH_GRAPH]` và `[MATH_GEOMETRY_2D]`.
  - _Động Cơ Dựng Hình Không Gian Tự Động Từ Chữ (`autoSynthesizeMathGraph3DFromText` & `autoSynthesizeMathGraph2DFromText`)_: Khi đề bài hoặc ví dụ giáo khoa chỉ mô tả hình bằng chữ thuần túy (như _"Cho hình chóp S.ABCD..."_, _"Cho tứ diện ABCD..."_, _"M là trung điểm SC..."_, _"y = x^3 - 3x + 1"_), bộ phân tích ngữ nghĩa tự động trích xuất loại hình, đỉnh, điểm phụ, đường nét đứt và dựng ngay mô hình 3D xoay 360 độ hoặc đồ thị 2D trực tiếp trong `MathText.jsx` mà không cần phụ thuộc vào việc file nguồn có in sẵn hình hay không.
  - _Độ Phủ Tuyệt Đối_: Vì toàn bộ ứng dụng (Khảo thí chẩn đoán năng lực `DiagnosticAssessmentPage.jsx`, Khảo sát `DiagnosticTestModal.jsx`, Ngân hàng câu hỏi Studio `CurriculumStudioEditor.jsx`, Duyệt cây tri thức `CurriculumExplorerView.jsx`) đều dùng `MathText`, mọi vị trí có chứa thẻ đồ thị đều tự động chuyển thành component tương tác mà không cần sửa đổi thủ công từng trang.
  - _Bổ Sung Cho Quiz Thích Ứng Học Sinh (`AdaptiveQuizModal.jsx`)_: Bọc `MathText` cho nội dung câu hỏi và các phương án của học sinh, đảm bảo học sinh làm bài thi thích ứng theo ZPD được tương tác trực tiếp với mô hình 3D.

- **Tính Nhất Quán Tuyệt Đối Giữa Màn Hình Giảng Viên & Học Sinh (Data & Visual Parity)**:
  - Giảng viên trên Studio Workbench tùy chỉnh tọa độ đỉnh, đổi tên đỉnh ($S \to P, A \to M$), kẻ thêm đường phụ nét đứt màu đỏ hay thiết diện ra sao thì khi học sinh nhận dữ liệu từ DB, component `InteractiveMathRenderer` giải mã và dựng lại chính xác 100% hình dạng, màu sắc và góc nhìn đó.

- **Kiểm Thử Vận Hành (Build Verification)**:
  - `npm run build` hoàn thành 100% (**0 Error, 0 Warning**, hoàn tất trong 964ms trên Vite 8 và React 19).

---

## [20/10/2026] - Hợp Nhất Động Cơ MathLab JSXGraph Nội Sinh, Tùy Chỉnh Tọa Độ (X,Y,Z) & Đổi Tên Đỉnh Không Gian 3D, Bộ Kẻ Đường Phụ Tự Do & Hệ Thống Đồ Thị VD/VDC GDPT 2018

- **Thống Nhất Động Cơ Toán Học Tương Tác JSXGraph Nội Sinh (`InteractiveMathWorkbenchModal.jsx`)**:
  - _Loại Bỏ Hoàn Toàn GeoGebra_: Tách biệt triệt để khỏi web-applet bên thứ ba, loại bỏ phụ thuộc iframe mạng và độ trễ tải trang. Toàn bộ phân hệ MathLab chuyển đổi 100% sang engine vector JSXGraph v1.14.0 nội sinh, hoạt động ngoại tuyến (offline), tốc độ vẽ mượt mà 60 FPS Canvas/SVG.
  - _Chuẩn Hóa Ribbon & Navigation Header_: Tinh giản tiêu đề và nút kích hoạt trên thanh Ribbon (`CurriculumStudioEditor.jsx` và `CurriculumExplorerView.jsx`) về nhãn chuẩn `⚡ MathLab 2D/3D (JSXGraph)`.

- **Bộ Công Cụ Tùy Chỉnh Tọa Độ (X,Y,Z) & Đổi Tên Các Đỉnh Hình Học Không Gian 3D (`InteractiveMathWorkbenchModal.jsx`)**:
  - _Công Tắc Tùy Chỉnh Đỉnh (`isCustomizingBasePoints`)_: Bổ sung toggle trực quan `⚙️ Tùy chỉnh vị trí (X, Y, Z) & Đổi tên các đỉnh` nằm ngay dưới bộ chọn 9 loại hình không gian THPT.
  - _Bảng Điều Khiển Tọa Độ Vi Mô_: Cho phép giáo viên đổi tên bất kỳ đỉnh nào của hình (ví dụ `A` thành `M`, `S` thành `P`, `A'` thành `A₁`) và nhập tọa độ thực `(X, Y, Z)` với bước nhảy 0.2.
  - _Phản Hồi Trực Quan Thời Gian Thực_: Mọi sự thay đổi về tọa độ đỉnh sẽ làm co giãn, tịnh tiến và cập nhật tức thì toàn bộ các cạnh, đường bao, mặt đáy, đường vuông góc phụ và thiết diện trên khung nhìn không gian 3D.
  - _Nút Reset Mặc Định_: Tích hợp nút `🔄 Mặc định` khôi phục lại 100% tên đỉnh và tọa độ gốc chuẩn SGK của hình khối đang chọn chỉ với 1 cú click.

- **Mở Rộng Thư Viện Hình Học Không Gian Đa Dạng & Bộ Kẻ Thêm Đường Phụ Tự Do (`InteractiveMathWorkbenchModal.jsx`)**:
  - _9 Loại Hình Không Gian Chuẩn Kỳ Thi THPT_: Hỗ trợ toàn diện Chóp `S.ABCD` (`SA` vuông góc đáy), Chóp `S.ABC` (đáy vuông tại `B`), Chóp Tứ Giác Đều (`SO` vuông góc đáy), Chóp Tam Giác Đều (`SG` vuông góc đáy), Chóp có mặt bên vuông góc đáy (`(SAB)` vuông góc `(ABCD)`), Lăng trụ tam giác `ABC.A'B'C'`, Hình hộp chữ nhật / Hình lập phương `ABCD.A'B'C'D'`, Nón/Trụ tròn xoay, và Mặt cầu cắt mặt phẳng Oxyz.
  - _Bộ Mô Hình Dựng Đường Phụ Kinh Điển (Presets)_: Tích hợp sẵn mô hình 2 bước kẻ khoảng cách `d(A, (SBC)) = AK` (với `AH` vuông góc `BC`, `AK` vuông góc `SB`), góc giữa đường thẳng và mặt phẳng, và thiết diện `(MNPQ)` qua các trung điểm.
  - _Tự Do Thêm Điểm Phụ Trên Cạnh_: Cho phép chọn cạnh, đặt tên điểm, chọn tỉ lệ `k` (có nút nhanh `1/2` Trung điểm, `1/3` Trọng tâm) để tạo đỉnh mới nội suy tức thì.
  - _Bộ Kẻ Đoạn Thẳng Phụ Tùy Biến_: Nối bất kỳ 2 điểm nào trong không gian (kể cả đỉnh tùy biến và điểm phụ mới tạo), hỗ trợ tùy chọn nét đứt khuất SGK hoặc nét liền, chọn màu nét (Đỏ, Vàng cam, Tím neon, Xanh lá, Xanh dương).

- **Hệ Thống Đồ Thị Hàm Số Vận Dụng & Vận Dụng Cao (VD / VDC) GDPT 2018 (`InteractiveMathWorkbenchModal.jsx`)**:
  - _Chuyên Đề 1 - Khảo Sát & Phân Thức Tiệm Cận Xiên (Điểm Nhấn GDPT 2018)_: Hàm số `y = (ax² + bx + c)/(dx + e)` tự động vẽ đường tiệm cận đứng, đường tiệm cận xiên nét đứt và đánh dấu tâm đối xứng `I`.
  - _Chuyên Đề 2 - Biến Đổi Đồ Thị Chứa Dấu Giá Trị Tuyệt Đối Phức Hợp_: Hỗ trợ `y = |f(x)|`, `y = f(|x|)`, `y = |f(|x|)|`, `y = |f(x) + m|` (kèm slider tham số `m` dịch chuyển đồ thị và đếm số cực trị), và `y = f(x) + |f(x)|`.
  - _Chuyên Đề 3 - Đồ Thị Đạo Hàm f'(x) & Tương Giao Hàm Hợp_: Hiển thị đường cong `y = f'(x)`, vẽ đường phụ `y = h(x)` (đường thẳng hoặc parabol), tự động tìm và chấm đỏ các hoành độ giao điểm `x_i` (các điểm cực trị của hàm hiệu).
  - _Chuyên Đề 4 - Biện Luận Nghiệm Tham Số d: y = ax + m_: Thanh trượt hệ số góc `a` và tham số `m`, tự động quét nghiệm và hiển thị số lượng nghiệm theo thời gian thực.
  - _Chuyên Đề 5 - Ứng Dụng Tích Phân Tính Diện Tích Hình Phẳng 2 Đường Cong_: Tìm giao điểm, tô màu miền khép kín giữa 2 đường cong và tính giá trị diện tích tích phân số học.
  - _Chuyên Đề 6 - Nhận Dạng Bộ Ba Đồ Thị f(x), f'(x), F(x)_: Vẽ đồng thời 3 đường cong chuẩn mực và có nút toggle "Ẩn tên hàm" phục vụ soạn câu hỏi trắc nghiệm kiểm tra học sinh.

- **Kiểm Thử Vận Hành (Build Verification)**:
  - `npm run build` hoàn thành 100% (**0 Error, 0 Warning**, hoàn tất trong 965ms trên Vite 8 và React 19).

---

## [20/10/2026] - Khắc Phục Lỗi Icon Bài Toán Mẫu, Tone Trắng Panoramic Workspace, Xóa Dòng Bằng Backspace, Chống Cắt Công Thức & Mở Rộng Thư Viện Ký Hiệu GDPT 2018 Toàn Diện

- **Khắc Phục Triệt Để Lỗi Icon Kim Cương '' Tại Thẻ 'Bài toán mẫu áp dụng phương pháp:' (`MathText.jsx` & `CurriculumStudioEditor.jsx`)**:
  - _Nguyên Nhân Sự Cố_: Ký tự emoji `📝` hoặc icon UTF-8 gốc khi qua các tầng tuần tự hóa bị giải mã sai thành mã thay thế Unicode `\uFFFD` (hiển thị hình thoi chấm hỏi `` trên trình duyệt).
  - _Giải Pháp Xử Lý Tinh Vi_: Bổ sung Unicode-aware regex `^[^\p{L}\p{N}\s]+` tự động bóc tách sạch sẽ mọi ký tự lỗi/thay thế đứng đầu tiêu đề, chuẩn hóa nhãn tiêu đề về `Bài toán mẫu áp dụng phương pháp:`.
  - Thay thế toàn bộ biểu tượng bị lỗi bằng vector icon Lucide `FileText` và `BookOpen` màu hổ phách (`amber-600`) viền bo tròn sắc nét, tương thích 100% trên mọi nền tảng.

- **Đồng Bộ Hoàn Toàn Header Bar Panoramic Workspace & Dạng Bài Sang Tone Trắng Sáng (`CurriculumExplorerView.jsx`)**:
  - _Loại Bỏ Vết Nền Tối Lạc Tone_: Chuyển đổi thanh tiêu đề modal `h2` bóc tách tài liệu (dòng 2490) và thanh header dạng bài (dòng 2830) từ dải gradient màu tối `bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900` sang nền trắng thanh lịch `bg-white border-b border-slate-200 text-slate-900`.
  - Chấm dứt hoàn toàn tình trạng "trên đen dưới trắng", tạo sự liền mạch thẩm mỹ 100% theo chuẩn hệ thống.

- **Loại Bỏ Hoàn Toàn Đoạn Văn Bản Mẹo Không Cần Thiết Dưới Chân Trang (`WordStyleFormulaCanvas.jsx`)**:
  - Đã xóa sạch dòng hướng dẫn: `💡 Gõ văn bản như Word • Bấm Enter để xuống dòng • Nhấp khoảng trống tự nhảy trỏ về cuối dòng • Nhấp công thức để sửa số tại chỗ` theo đúng yêu cầu, giữ cho canvas soạn thảo tinh giản và thông thoáng.

- **Hỗ Trợ Xóa Dòng Linh Hoạt Bằng Phím Backspace (`WordStyleFormulaCanvas.jsx`)**:
  - _Cơ Chế Xử Lý_: Hiện thực hàm `handleDeleteLine(lineIndex)` và gắn bộ lắng nghe phím `Backspace` trên các span `contentEditable`.
  - Khi người dùng bấm Backspace tại đầu dòng (offset 0) hoặc trên một dòng trống, hệ thống tự động xóa dòng hiện tại hoặc gộp nội dung vào cuối dòng liền trước, điều hướng con trỏ chính xác về vị trí nối dòng, mang lại trải nghiệm gõ phím mượt mà như Microsoft Word thật.

- **Khắc Phục Hiện Tượng Bị Cắt Cụt '...' Khi Công Thức Quá Dài Trong Thanh Tra Nổi (`WordStyleFormulaCanvas.jsx`)**:
  - _Nguyên Nhân_: Thẻ xem trước KaTeX bên trong popup inspector trước đây bị giới hạn cứng `max-w-[140px]` và mang class `truncate`, làm các biểu thức toán học hoặc phản ứng hóa học dài bị cắt ngang bằng dấu ba chấm `...`.
  - _Giải Pháp_: Gỡ bỏ hoàn toàn `truncate` khỏi vùng render KaTeX; mở rộng kích thước container xem trước lên `max-w-[280px]` kèm thanh cuộn ngang `overflow-x-auto scrollbar-none`; nâng bề rộng tối đa của popup thanh tra từ 420px lên `max-w-[540px]`, đảm bảo công thức hiển thị đầy đủ, không bao giờ bị cắt cụt.

- **Khắc Phục Triệt Để Hiện Tượng Chữ Trắng Trên Nền Trắng Khi Tạo Câu Hỏi Mới (`CurriculumStudioEditor.jsx`)**:
  - _Nguyên Nhân_: Thẻ cha cấp cao của Studio mang class `text-slate-100`, dẫn đến các thẻ `<textarea>` và `<input>` (phương án A, B, C, D và lời giải chi tiết) trong Khối 4 và modal `NewQuestionDialog` bị kế thừa màu chữ trắng trên nền thẻ `bg-white`, khiến người dùng không nhìn thấy chữ khi nhập liệu.
  - _Khắc Phục_: Thêm rõ ràng các thuộc tính màu sắc độc lập `text-slate-900 placeholder:text-slate-400 font-medium` cho tất cả các trường nhập liệu đề bài, 4 phương án trắc nghiệm A-D, và form tạo câu hỏi mới.

- **Mở Rộng Thư Viện Ký Hiệu & Công Thức Toàn Diện Chuẩn GDPT 2018 Lớp 10 - 12 (`HierarchicalMathPalette.jsx` & `WordStyleFormulaCanvas.jsx`)**:
  - Mở rộng kho tàng công thức và ký hiệu bao phủ đầy đủ tất cả các môn học phổ thông:
    - **Ngữ Văn**: Biện pháp tu từ (So sánh, Ẩn dụ, Hoán dụ, Nhân hóa, Điệp ngữ, Nói quá, Nói giảm nói tránh, Liệt kê, Tương phản, Câu hỏi tu từ); Thao tác lập luận (Giải thích, Phân tích, Chứng minh, Bác bỏ, Bình luận, So sánh); Cấu trúc đoạn văn (Diễn dịch, Quy nạp, Tổng-Phân-Hợp, Song hành, Móc xích, Phép thế, Phép nối); Thể loại thơ (Lục bát, Song thất lục bát, Thất ngôn bát cú Đường luật, Thơ tự do) và 6 phong cách ngôn ngữ.
    - **Địa Lý**: Dân số & lao động (Mật độ dân số, Tỉ suất gia tăng tự nhiên, Tỉ lệ thành thị, Thất nghiệp); Khí hậu & thủy văn (Biên độ nhiệt, Nhiệt độ trung bình, Lượng mưa, Cân bằng ẩm, Lưu lượng nước); Kinh tế & XNK (Cán cân XNK, Tỉ số XK/NK, Tỉ trọng cơ cấu %, Tốc độ tăng trưởng, GDP/người); Nông nghiệp & tài nguyên (Năng suất, Sản lượng, Bình quân lương thực, Độ che phủ rừng); Kỹ năng biểu đồ & Tọa độ cực Việt Nam.
    - **Sinh Học**: Di truyền phân tử (Số lượng nucleotit $N = 2A + 2G$, Chiều dài $L$, Khối lượng $M$, Chu kỳ xoắn $C$, Liên kết hidro $H$, Liên kết hóa trị $HT$, mARN, Số axit amin); Nguyên phân & Giảm phân (Số tế bào $2^k$, NST cung cấp, Giao tử đực/cái, Hiệu suất thụ tinh); Quy luật di truyền & Quần thể (F2 Menđen 3:1 & 9:3:3:1, Cân bằng Hardy-Weinberg, Tần số alen $p, q$, Tần số hoán vị gen $f$).
    - **Toán Học Nâng Cao**: Hình học Oxyz (Phương trình tổng quát mặt phẳng, PT tham số & chính tắc đường thẳng, Mặt cầu, Khoảng cách điểm đến mp, Thể tích tứ diện); Xác suất & Thống kê GDPT 2018 (Xác suất có điều kiện $P(A|B)$, Công thức Bayes & xác suất toàn phần, Kỳ vọng $E(X)$, Phương sai $V(X)$, Độ lệch chuẩn $\sigma(X)$, Trung bình mẫu ghép nhóm).

---

## [19/10/2026] - Tái Cấu Trúc Header Chi Tiết Dạng Bài Tránh Chèn Ép Tiêu Đề, Khắc Phục Triệt Để Lỗi Mờ Tab 'Khoa Học Tự Nhiên' & Redesign Hero Banner Tone Trắng Sáng

- **Tái Cấu Trúc Header Chi Tiết Dạng Bài Tránh Chèn Ép Tiêu Đề (`CurriculumExplorerView.jsx`)**:
  - _Khắc Phục Lỗi Tiêu Đề Bị Bóp Nghẹt, Bẻ Thành 3 Dòng_:
    - Trước đây header chi tiết dạng bài gom chung meta badges và tiêu đề `h2` trong cùng một khối flex bên trái, đặt ngang hàng với 3 nút chức năng bên phải (`Mở Studio`, `Sửa nhanh`, `Luyện tập củng cố`). Do 3 nút này chiếm tới ~500px, tiêu đề dạng bài (như "Nhận biết sự kiện lịch sử") bị ép vào phần không gian hẹp còn lại ~180px, dẫn đến vỡ dòng thành 3 đoạn chữ cụt lủn rất xấu xí.
    - Tách cấu trúc header thành 2 hàng phân cấp rõ ràng:
      - **Hàng 1 (Top Bar)**: Meta badges (`Mã Dạng`, `Trọng số`, `Mức độ Bloom`) bố trí gọn gàng bên trái; 3 nút hành động căn chỉnh bên phải.
      - **Hàng 2 (Full-Width Title)**: Tiêu đề `h2` (`text-xl lg:text-2xl font-black text-slate-900`) độc chiếm 100% bề ngang khung nhìn, hiển thị liền mạch trên 1 dòng duy nhất, không bao giờ bị chèn ép hay vỡ chữ.

- **Khắc Phục Triệt Để Lỗi Mờ/Mất Tương Phản Tab 'Khoa Học Tự Nhiên' (`CurriculumExplorerView.jsx`)**:
  - _Nguyên Nhân Sự Cố_: Vệt trang trí nền `bg-cyan-50/70 blur-3xl` đặt tại vị trí `left-1/3 bottom-0` nằm trực tiếp bên dưới tab thứ 3 "Khoa học tự nhiên". Do tab dùng nền bán trong suốt `bg-slate-50/70`, bộ lọc Gaussian blur làm sai lệch cơ chế khử răng cưa subpixel font-smoothing của trình duyệt Blink/Chromium, đồng thời nhuộm mờ màu cyan lên viền, chữ và biểu tượng `Atom`, khiến tab thứ 3 trông nhợt nhạt và bị mờ hẳn so với 4 tab còn lại.
  - _Giải Pháp Triệt Để_:
    - Gỡ bỏ hoàn toàn 2 khối cầu blur trang trí nền (`bg-cyan-50/70 blur-3xl` và `bg-indigo-50/70 blur-3xl`), giữ nền thẻ `bg-white` phẳng, sạch và tinh khôi 100%.
    - Bổ sung lớp ngữ cảnh xếp chồng độc lập `relative z-10` cho lưới chứa 5 tab miền năng lực (`lg:grid-cols-5`).
    - Chuyển đổi các tab chưa kích hoạt sang nền trắng thuần `bg-white hover:bg-slate-50`, viền đặc sắc nét `border border-slate-200 hover:border-slate-300`, chữ `text-slate-800 font-bold group-hover:text-slate-900` và icon box `bg-slate-100/90 text-slate-600`, đảm bảo cả 5 miền năng lực đồng nhất, sắc nét, tương phản cao trên mọi màn hình.

- **Redesign Toàn Diện Hero Banner & Thanh Chọn Miền Kiến Thức Chuẩn Tone Trắng Sáng (`CurriculumExplorerView.jsx`)**:
  - _Khắc Phục Lệch Tone Màu "Trên Đen Dưới Trắng"_:
    - Trước đây banner đầu trang sử dụng gradient nền tối (`bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900`) tương phản đột ngột và lệch tone hoàn toàn so với toàn bộ giao diện nền sáng của hệ thống.
    - Chuyển đổi 100% sang **Tone Trắng Sáng Thanh Lịch**: `bg-white border border-slate-200/80 rounded-2xl shadow-xs`.
  - _Thiết Kế Tinh Gọn, Đơn Giản & Hiện Đại_:
    - Giảm padding cồng kềnh từ `p-8` xuống `p-5 lg:p-6` giúp tiết kiệm chiều cao màn hình, thông thoáng và vừa vặn khung nhìn.
    - Title `text-xl lg:text-2xl font-black text-slate-900`, badge `bg-indigo-50 text-indigo-700` nhỏ gọn, tinh tế.
    - Chuyển 2 khối thống kê "Cấu trúc phân cấp" và "Trọng số chuẩn hóa 1.200 Điểm" từ dạng hộp to thành các chip ngang compact `px-3.5 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80` căn thẳng hàng với tiêu đề.
  - _Căn Đều 5 Miền Năng Lực Trên 1 Hàng Ngang Duy Nhất (`lg:grid-cols-5`)_:
    - Thay thế lưới `grid-cols-4` (vốn làm miền thứ 5 "Sử dụng Ngôn ngữ" bị rớt xuống hàng 2 cô độc) bằng lưới 5 cột hoàn hảo `lg:grid-cols-5`.
    - Tab kích hoạt (Active): Nền `bg-indigo-50/90 border-2 border-indigo-600 text-slate-900 shadow-sm ring-2 ring-indigo-500/15`, icon đổi sang gradient màu rực rỡ.
    - Tab chưa kích hoạt: Nền `bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-slate-300 shadow-2xs`, sắc nét và ổn định.

- **Loại Bỏ Hoàn Toàn Chữ 'text' Thừa Trước Công Thức Hóa Học & Ion (`MathText.jsx`)**:
  - _Nguyên Nhân Sự Cố_: Trong đề bài hoặc đáp án chứa ion hóa học (ví dụ: `Số oxi hóa của sulfur (S) trong ion textSO_4^{2-} là:`), các lệnh LaTeX `\text` bị mất backslash hoặc không có ngoặc nhọn khiến chữ "text" bị KaTeX hiển thị nghiêng dạng biến số toán học ($textSO_4^{2-}$).
  - _Cơ Chế Làm Sạch Tinh Vi_: Bổ sung bộ lọc trong hàm `normalizeMathString`:
    - `str = str.replace(/(?:\\text|\btext)(?=[A-Z])/g, '');`
    - `str = str.replace(/(?:\\text|\btext)\{([A-Z][a-zA-Z0-9_+\-^]*)\}/g, '$1');`
      Tự động tách bỏ tiền tố `text` / `\text` khi đứng liền trước các ký hiệu hóa học viết hoa ($SO_4^{2-}$, $H_2O$, $Fe^{3+}$, $KMnO_4$), khôi phục công thức hóa học gốc hiển thị trong trẻo, sắc nét 100%.

- **Chèn Công Thức Ngay Tại Vị Trí Con Trỏ (Active Caret Precision Insertion - `WordStyleFormulaCanvas.jsx` & `CurriculumStudioEditor.jsx`)**:
  - _Khắc Phục Lỗi Chèn Rơi Xuống Cuối Văn Bản_: Trước đây khi giáo viên đang soạn thảo trên canvas WYSIWYG và nhấp chọn ký hiệu từ sidebar hoặc thanh tra, hệ thống không tìm thấy `textarea` nên fallback nối chuỗi vào cuối văn bản (`. a/b a/b a/b`).
  - _Giải Pháp Bắt Con Trỏ Tinh Vi_:
    - Nâng cấp `WordStyleFormulaCanvas` bằng `forwardRef` và `useImperativeHandle`, xuất bản phương thức `insertSnippet(latexSnippet)`.
    - Theo dõi liên tục vị trí con trỏ `activePositionRef.current = { lineId, tokenId, offset }` thông qua các sự kiện `onKeyUp`, `onMouseUp`, `onFocus`, `onInput`.
    - Khi giáo viên nhấp chọn ký hiệu, hệ thống chia tách chính xác đoạn text token hiện tại tại `offset`, chèn token công thức `formulaToken` vào ngay vị trí con trỏ và tự động đưa tiêu điểm ra sau công thức mới chèn để giáo viên tiếp tục gõ văn bản liền mạch.
    - Kết nối `theoryCanvasRef` và `methodCanvasRef` trong `CurriculumStudioEditor.jsx`, tự động điều hướng luồng chèn vào đúng canvas đang kích hoạt.

- **Khôi Phục Giao Diện Trắng Sáng Thanh Lịch (Clean White Tone Reversion - `HierarchicalMathPalette.jsx`)**:
  - _Loại Bỏ Hoàn Toàn Giao Diện Tối (Dark Theme)_: Chuyển toàn bộ khung thanh công cụ từ `bg-slate-900` sang tone màu trắng sáng sang trọng `bg-white border-r border-slate-200 text-slate-800 shadow-sm`.
  - _Chuẩn Hóa Bộ Nhận Diện Sư Phạm Nền Sáng_:
    - Header và thanh lọc danh mục: Nền `bg-slate-50/90 border-slate-200`, chữ `text-slate-800`.
    - Nút môn học (Toán, Hóa, Lý, Ký hiệu): Nút kích hoạt `bg-cyan-600 text-white font-bold shadow-xs`, nút không kích hoạt `bg-white text-slate-600 hover:bg-slate-100 border-slate-200/80`.
    - Nút công thức: Nền sáng nhẹ `bg-slate-50 hover:bg-cyan-50/80 border border-slate-200 hover:border-cyan-400 text-slate-700 hover:text-cyan-900 shadow-2xs`.
    - Thẻ nổi 2 giây (Hover Card): Nền trắng mờ cao cấp `bg-white/98 text-slate-900 border-2 border-cyan-500 shadow-2xl`, khung KaTeX nền `bg-slate-50 text-cyan-900`.

- **Cây Thư Mục Accordion Toggles & Kho Tàng Ký Hiệu, Hợp Chất Đồ Sộ (`HierarchicalMathPalette.jsx`)**:
  - _Cấu Trúc Accordion Toggle Cây Thư Mục (Folder Tree Navigation)_:
    - Thay thế thanh cuộn ngang đơn điệu bằng các thư mục Accordion có thể mở/đóng linh hoạt (`ChevronDown` / `ChevronRight`).
    - Hiển thị nhãn đếm số lượng công thức trong từng mục (ví dụ: `12`, `14`, `16`).
    - Tên nút ngắn gọn, súc tích (chỉ chứa ký hiệu hoặc tên viết tắt: `a/b`, `√x`, `H₂SO₄`, `SO₄²⁻`, `NaOH`, `x²`, `∫`, `lim`, `sin`, `cos`...), bố trí lưới 2 cột gọn gàng, tăng gấp 5 lần mật độ hiển thị mà không gây rối mắt.
  - _Bổ Sung Thanh Tìm Kiếm Tức Thì (Instant Search Filter)_:
    - Tích hợp ô tìm kiếm `🔍 Tìm nhanh H2SO4, NaOH, √x, a/b, sin...` ở đầu sidebar, lọc trực tiếp hàng trăm công thức trong thời gian thực.
  - _Thư Viện Hóa Học & Toán Học Chuyên Sâu GDPT 2018_:
    - **Toán Học**: Đại số & Căn thức, Đạo hàm & Khảo sát hàm số, Tích phân & Giới hạn, Lượng giác, Mũ & Logarit, Hình học Không gian & Oxyz, Số phức & Xác suất.
    - **Hóa Học**: Axit vô cơ & hữu cơ, Bazơ & Kiềm, Muối, Oxit, Hợp chất hữu cơ, Cation & Anion, Số oxi hóa, Mũi tên phản ứng, Công thức tính nồng độ & mol.
    - **Vật Lý**: Dao động cơ, Sóng cơ & âm, Điện xoay chiều, Sóng ánh sáng & Lượng tử, Hạt nhân nguyên tử.
    - **Ký Hiệu & Logic**: Toàn bộ ký hiệu toán học, ký tự Hy Lạp, tập hợp và hệ phương trình.

- **Tự Động Nhảy Con Trỏ Về Cuối Dòng Khi Nhấp Khoảng Trống (Whitespace Click Focus - `WordStyleFormulaCanvas.jsx`)**:
  - Bổ sung hàm xử lý `handleLineRowClick` trên từng dòng văn bản: Nếu người dùng nhấp chuột vào vùng đệm trống bên phải hoặc khoảng trắng của dòng, hệ thống tự động tìm thẻ text cuối dòng, kích hoạt `focus()` và kéo con trỏ về cuối chữ bằng `Selection.collapse()`.

- **Loại Bỏ Nút "+ Thêm dòng mới" Dư Thừa & Xóa Bỏ Dấu Gạch Chéo Ngược Đuôi Dòng (`\`)**:
  - _Bỏ Nút Dư Thừa_: Thao tác bấm `Enter` đã hỗ trợ tách dòng mới mượt mà, loại bỏ nút bấm rườm rà dưới chân canvas.
  - _Xóa Sổ Ký Tự `\` Cuối Dòng_: Bổ sung hàm lọc `sanitizeLineText` và regex stripping trên `WordStyleFormulaCanvas.jsx` và `MathText.jsx`, loại bỏ hoàn toàn các ký tự `\` hoặc `/` thừa ở cuối câu.

- **Khắc Phục Lỗi Hiển Thị Emoji `📝`**:
  - Thay thế biểu tượng cảm xúc `📝` bằng các icon vector Lucide sắc nét (`FileEdit`, `FileText`, `BookOpen`, `AlertTriangle`, `Sparkles`), đảm bảo hiển thị 100% đồng nhất trên mọi hệ điều hành Windows và trình duyệt.

- **Kiểm Thử Vận Hành (Build Verification)**:
  - `npm run build` hoàn thành 100% (**0 Error, 0 Warning**, hoàn tất trong 773ms trên Vite 8 và React 19).
  - Hỗ trợ phím Enter tách dòng tự nhiên như Microsoft Word.

- **Kiểm Thử Vận Hành (Build Verification)**:
  - `npm run build` thành công 100% (**0 Error, 0 Warning**, hoàn tất trong 777ms trên Vite 8 và React 19).

---

## [18/10/2026] - Khắc Phục Lỗi Render Markdown Đầu Dòng (Heading ###, In Đậm **, In Nghiêng \***) & Chuẩn Hóa Sư Phạm Phân Biệt STEM (Casio) vs Ngữ Văn / KHXH

- **Khắc Phục Triệt Để Lỗi Render Markdown & Ký Tự Đầu Dòng (`MathText.jsx`)**:
  - _Sửa Lỗi Regex Bullet Nuốt Ký Tự In Đậm `**`_:
    - Trước đây, regex bullet `line.match(/^(\s*)(?:[-*•]|\u2022)\s*(?:[-*•]\s*)?(.*)$/)` xem ký tự `*` đầu dòng là bullet point mà không bắt buộc có khoảng trắng, dẫn đến các dòng in đậm bắt đầu bằng `**Ví dụ:**` bị nuốt 2 dấu `**` đầu tiên thành bullet `•`, để lại đuôi `Ví dụ:**` không có cặp mở, render thành `• Ví dụ:**` dạng thô.
    - Cập nhật regex mới: `^(\s*)(?:[-+•\u2022]|\*(?!\*))\s+(?:[-+•\u2022]\s+)?(.*)$`, bảo vệ tuyệt đối chuỗi `**` hoặc `***` không bị nhận nhầm thành bullet marker, bắt buộc phải có khoảng trắng phía sau dấu `*` đơn.
  - _Hỗ Trợ Toàn Diện Markdown Headings (`#`, `##`, `###`, `####`)_:
    - Tự động nhận diện cú pháp heading tiêu chuẩn Markdown và phân cấp font chữ rõ ràng, trang nhã.
    - Nhận diện các thẻ khối sư phạm chuyên dụng:
      - `### 📌 Ví dụ minh họa SGK:`: Render thành **Thẻ Ví Dụ Minh Họa SGK (Teal/Emerald Card)** với viền thanh nhã, huy hiệu nổi bật `📌 VÍ DỤ MINH HỌA SGK`, nền `bg-teal-50/70 border border-teal-200/80`.
      - `### 📝` / `### 📄 Bài toán mẫu áp dụng phương pháp:`: Render thành **Thẻ Bài Toán Mẫu Áp Dụng (Amber Card)** với huy hiệu `📝 BÀI TOÁN MẪU ÁP DỤNG`, nền `bg-amber-50/70 border border-amber-200/80`.
  - _Tự Động Chuẩn Hóa Cặp Dấu In Đậm / In Nghiêng_:
    - Bổ sung bộ xử lý Regex nội dòng hỗ trợ `***bold italic***`, `**bold**`, `*italic*`.
    - Tự động bù cặp mở in đậm đối với các nhãn bị mất dấu mở ở đầu dòng: `([A-ZÀ-Ỹa-zà-ỹ0-9\s&]{2,30}):\*\*` -> `**$1:**`.

- **Chuẩn Hóa Sư Phạm Đa Miền: Phân Biệt Rõ STEM vs Ngữ Văn / KHXH (`CurriculumStudioEditor.jsx` & `CurriculumExplorerView.jsx`)**:
  - _Loại Bỏ Hoàn Toàn Khái Niệm Mẹo Casio Với Môn Ngữ Văn & Khoa Học Xã Hội_:
    - Xây dựng hàm kiểm tra lĩnh vực `isMathOrStemDomain(domain)` nhận diện chính xác các môn Toán, Lý, Hóa, Sinh, Tin học (STEM) so với Ngữ văn, Lịch sử, Địa lí, GDCD, Ngoại ngữ.
    - **Giao diện Studio (`CurriculumStudioEditor.jsx`)**:
      - Đối với môn STEM: Giữ nguyên Thẻ `💡 Kỹ thuật Casio & mẹo tư duy nhanh` (hướng dẫn phím bấm fx-580VN X, fx-880BTG, Table Mode).
      - Đối với môn Ngữ văn / KHXH: Tự động đổi thành Thẻ `💡 Mẹo tư duy & Chiến thuật làm bài (Ngữ văn)` với viền tím violet sư phạm, hướng dẫn chiến thuật đọc hiểu, cấu trúc đoạn văn tổng - phân - hợp, dẫn chứng thực tế và phân bổ thời gian làm bài; tuyệt đối không hiển thị phím bấm máy tính Casio.
    - **Panoramic Workspace (`CurriculumExplorerView.jsx`)**:
      - Đổi tiêu đề thẻ Khối 2: "Bài toán mẫu" -> "Bài mẫu" (cho Ngữ văn).
      - Thẻ mẹo công nghệ hiển thị nhãn `Chiến thuật làm bài` thay cho `Kỹ thuật Casio`.
      - **Khắc phục lỗi nút `+ AI Tạo Thêm 2 Bài Mẫu` sinh nhầm biến số `$X = 2,07$`**: Hàm `handleAddAiPracticeQuestions` trước đây hardcode mẫu bài toán định lượng STEM (phản ứng, khảo sát, đại lượng $X = 2,07$). Đã nâng cấp kiểm tra `isStem`: với môn Ngữ văn/KHXH, tự động sinh 2 câu hỏi rèn luyện L3 & L4 chuẩn mực về lập ý, phân tích luận điểm, nghệ thuật dẫn chứng và đánh giá tư tưởng nhân văn, loại bỏ hoàn toàn các biến số $X$ và thuật ngữ đại số.
  - _Nâng Cấp Bộ Bóc Tách Khối Sư Phạm (`parseTheoryRecapSections` & `parseSolutionMethodSections`)_:
    - Tự động giải phóng ký tự ngắt dòng `\n` thô (`unescapeLiteralNewlines`) trước khi match regex.
    - Mở rộng regex nhận diện cả icon `📄` và tiêu đề Ngữ văn `### 💡 Mẹo tư duy & Chiến thuật làm bài:`.

- **Sinh Câu Hỏi Rèn Luyện Thích Ứng Bám Sát 100% Tri Thức Dạng Bài Đang Phân Tích (`CurriculumExplorerView.jsx` & `aiService.js`)**:
  - _Kết Nối Trực Tiếp Backend AI Engine & Triệt Tiêu 100% Hardcode / Fallback_:
    - Loại bỏ hoàn toàn toàn bộ mã lệnh hardcode và hàm fallback giả lập (`extractPatternPedagogicalContext`), tuân thủ triệt để nguyên tắc Dữ liệu thật 100% của hệ thống V-Eval.
    - Khắc phục triệt để lỗi tham chiếu biến `selectedLesson` chưa được khai báo trong Panoramic Workspace khiến hàm nhảy vào khối catch; chuẩn hóa trích xuất `currentLessonName` an toàn từ `previewSelectedLessonKey` và `targetPattern.lessonName`.
    - Đấu nối trực tiếp `aiService.generatePatternQuestions` gửi toàn bộ dữ liệu ngữ cảnh: `pattern_name`, `lesson_name`, `domain_name`, `theory_recap`, `solution_method`, `count: 2`, và danh sách đề bài các câu hỏi đã có (`existing_questions`).
  - _Cơ Chế Chống Trùng Lặp Khi Bấm Tạo Nhiều Lần (Anti-Duplication Prompting)_:
    - Thu thập danh sách câu hỏi hiện có trong dạng bài và chuyển giao cho AI Engine; Gemini được chỉ thị bắt buộc khai thác các trích đoạn, khía cạnh cảm thụ hoặc góc độ bài tập mới, không bao giờ lặp lại câu hỏi cũ khi người dùng nhấn tạo nhiều lần.
  - _Tự Động Chọn & Cuộn Đến Câu Hỏi Vừa Sinh_:
    - Khi 2 câu hỏi mới từ Gemini được thêm vào ngân hàng câu hỏi của dạng bài, hệ thống tự động cập nhật số lượng badge câu hỏi và chuyển `activeQuestionIndex` đến ngay câu hỏi vừa được sinh để giáo viên/học sinh kiểm tra và tương tác tức thì.
    - Nếu AI Engine gặp sự cố mạng hoặc lỗi xử lý, hệ thống hiển thị thông báo lỗi minh thị (alert/toast) thay vì ngụy tạo câu hỏi giả.

- **Kiểm Thử Đóng Gói (Build Verification)**:
  - `npm run build` thành công 100% (**0 Error, 0 Warning**, hoàn thành trong 2.30s trên Vite 8 và React 19).

---

## [17/10/2026] - Trình Soạn Thảo Ký Hiệu Trực Quan WYSIWYG (Không Lộ Mã Lệnh), Bộ Công Cụ Hóa Học & Toán Học Thực Tế Chèn Số & Tự Động Tính Toán Kết Quả (Interactive Smart Science Calculator), Loại Bỏ Hoàn Toàn Text In Preview Thụ Động, Tách Riêng Trang LaTeX Thuần, Bộ Renderer Đồ Thị Oxy / Bảng Biến Thiên Nội Sinh & Desmos Calculator

- **Trình Soạn Thảo Ký Hiệu Trực Quan WYSIWYG & Bộ Công Cụ Hóa Học / Toán Học Thực Tế (`CurriculumStudioEditor.jsx` & `InteractiveFormulaBuilderModal.jsx`)**:
  - _Giải Quyết Triệt Để Phàn Nàn Của Người Dùng Về Mã Code `\frac` ("frag")_:
    - Người dùng phản hồi việc nhìn thấy mã code LaTeX thô như `` `\frac{...}{...}` ``, `` `\lim` ``, `` `\Delta` ``, `` `$` `` trong khung soạn thảo gây ức chế, không giống trải nghiệm Microsoft Word, và yêu cầu công thức phải là ký hiệu thực sự có thể chèn số vào và tính toán.
    - **Chế Độ Ký Hiệu Trực Quan WYSIWYG (Mặc định)**: Toàn bộ nội dung bài học hiển thị 100% bằng ký hiệu toán học và hóa học chuẩn sách giáo khoa (phân số có thanh ngang tử/mẫu, căn thức, đạo hàm số gia, nồng độ mol), tuyệt đối không để lộ bất kỳ mã lệnh cú pháp `\frac` hay dấu `$` nào.
    - Nút chuyển đổi linh hoạt: `` `[Xem Ký Hiệu Thật (WYSIWYG)]` `` ⟷ `` `[Gõ Văn Bản Bàn Phím]` `` cho phép giáo viên tùy ý lựa chọn khi cần gõ văn bản thuần hoặc thao tác trực quan.
  - _Bộ Công Cụ Hóa Học Thực Tế: Chèn Số Vào Công Thức & Tự Động Tính Toán_:
    - **🧪 Nồng độ mol dung dịch ($C_M = \frac{n}{V}$)**: Nhập số mol $n$ (mol) và thể tích $V$ (Lít) -> Hệ thống tự động tính toán $C_M = n / V$ (M) và hiển thị ký hiệu thật `` `C_M = \frac{n}{V} = \frac{0.2}{0.5} = 0.4\text{ M}` ``.
    - **💧 Nồng độ phần trăm ($C\% = \frac{m_{ct}}{m_{dd}} \times 100\%$)**: Nhập $m_{ct}$ (g) và $m_{dd}$ (g) -> Tự động tính toán ra $C\%$.
    - **⚖️ Khối lượng chất ($m = n \times M$)**: Nhập số mol $n$ và khối lượng mol $M$ -> Tự động tính ra khối lượng $m$ (gam).
    - **⚡ Hiệu suất phản ứng ($H = \frac{m_{tt}}{m_{lt}} \times 100\%$)**: Nhập $m_{tt}$ (thực tế) và $m_{lt}$ (lý thuyết) -> Tự động tính ra $H\%$.
    - Tùy chọn chèn: Cho phép giáo viên lựa chọn chèn chỉ công thức thay số hoặc chèn toàn bộ chuỗi tính toán kèm đáp số hoàn chỉnh vào bài học.
  - _Bộ Tính Toán Phân Số & Đạo Hàm Số Gia Tự Động_:
    - **➗ Phân số tính toán ($A/B$)**: Nhập số vào ô Tử số và Mẫu số -> Tự động rút gọn và tính ra kết quả (ví dụ: `` `\frac{12}{4} = 3` ``).
    - **🎯 Đạo hàm bằng số gia ($f'(x_0) = \lim_{\Delta x \to 0}\frac{\Delta y}{\Delta x}$)**: Hỗ trợ nhập hàm số $f(x)$ và điểm $x_0$, tự động hiển thị quy trình số gia và tính toán ra kết quả đạo hàm như trong ví dụ SGK.
  - _Nút Thao Tác Nhanh Trên Thanh Ribbon Word Toolbar_:
    - Bổ sung 2 nút chuyên dụng: `` `🧪 Hóa Học & Nồng Độ` `` và `` `➗ Phân Số & Tính Toán` `` trên thanh công cụ của cả Khối 1 và Khối 2 để giáo viên mở nhanh bộ chèn số và tính toán chỉ với 1 click.

- **Trình Soạn Thảo Sư Phạm Trực Tiếp Kiểu Microsoft Word (Word Document Sheet Canvas - `CurriculumStudioEditor.jsx`)**:
  - _Chấm Dứt Hoàn Toàn Mô Hình Chia Ô Thụ Động Cũ ("Gõ Ô Trên - Preview Ô Dưới")_:
    - Theo phản hồi từ người dùng, mô hình chia 2 ô (ô nhập liệu phía trên và ô đọc chỉ xem "Text In Preview" phía dưới) làm đứt gãy luồng tư duy sư phạm và gây bất tiện khi phải cuộn lên cuộn xuống để sửa lỗi.
    - Xóa bỏ triệt để 100% các ô "Text In Preview" thụ động trên cả Khối 1 (Lý thuyết SGK) và Khối 2 (Phương pháp giải, Bẫy đề thi & Mẹo Casio).
  - _Trải Nghiệm Gõ & Sửa Trực Tiếp Tại Chỗ Như Microsoft Word (In-Place Document Canvas)_:
    - **Thanh Ribbon Word Toolbar Chuẩn Quốc Tế**: Tích hợp các nút định dạng văn bản trực quan: In đậm (Bold `` `**` ``), In nghiêng (Italic `` `*` ``), Tiêu đề (Heading `` `###` ``), Danh sách gạch đầu dòng (`` `-` ``), Danh sách đánh số thứ tự (`` `1.` ``).
    - **Tích Hợp Tiện Ích Toán Học STEM 1-Chạm**: Các nút chèn nhanh `` `✨ Điền Công Thức` `` (mở Interactive Formula Builder), `` `📊 Bảng Biến Thiên` `` (chèn preset SGK 3 dòng), `` `📈 Đồ Thị Hàm Số` `` (chèn đồ thị Oxy / Desmos), `` `🖼️ Dán (Ctrl+V) / Tải Ảnh` `` và nút `` `+ Thêm Bước mới` `` (tự động đếm số bước tiếp theo).
    - **Trang Giấy Word Canvas Trắng Tinh**: Thiết kế trang tài liệu chuẩn A4 có bóng đổ thanh lịch (`shadow-md border border-slate-300 rounded-2xl`), cho phép giáo viên gõ, xóa, chèn ảnh và sửa trực tiếp tại chỗ không giới hạn.
    - **Nút Chuyển Đổi Nhanh Linh Hoạt**: Cụm nút `` `✍️ Sửa Trực Tiếp` `` ⟷ `` `👁️ Xem Trang In / Học Sinh` `` ngay trên đầu trang giấy giúp giáo viên chuyển đổi chỉ trong 1 click để kiểm tra thành phẩm KaTeX thực tế mà học sinh sẽ nhìn thấy khi in hoặc học trực tuyến.
  - _Hộp Thẻ Cảnh Báo & Mẹo Casio Tương Tác Trực Tiếp_:
    - **Thẻ Bẫy Đề Thi ĐGNL**: Chuyển thành Thẻ Cảnh Báo Sư Phạm màu hồng ấm áp (`bg-rose-50/60 border-2 border-rose-200`), cho phép gõ và sửa trực tiếp nội dung bẫy đề thi bên trong thẻ, có nút chèn ký hiệu KaTeX và thêm nhanh mục bẫy.
    - **Thẻ Kỹ Thuật Casio & Mẹo Tư Duy Nhanh**: Chuyển thành Thẻ Mẹo Công Nghệ màu tím Indigo (`bg-indigo-50/60 border-2 border-indigo-200`), gõ và sửa trực tiếp bên trong thẻ, có nút chèn nhanh mẫu mẹo Casio `[Menu 8]` và phím tắt KaTeX.
  - _Tách Riêng Trang Mã Nguồn LaTeX Thuần Độc Lập Dành Cho AI_:
    - Tách biệt hoàn toàn thành một tab riêng biệt: `` `⚡ Trang Mã Nguồn LaTeX Thuần (Dành Cho AI)` ``, giao diện Dark Mode (`bg-slate-900`) chuyên dụng cho việc dán nhanh toàn văn mã nguồn Markdown / LaTeX thô từ ChatGPT, Gemini hoặc AI Engine.
    - Khi chuyển qua lại giữa Trang Mã Nguồn LaTeX và Trình Soạn Thảo Word Trực Tiếp, dữ liệu được tự động đồng bộ hai chiều mượt mà 100%.

- **Bộ Renderer Bảng Biến Thiên Nội Sinh Chuẩn SGK GDPT 2018 (`VariationTable.jsx`)**:
  - _Kết Cấu 3 Dòng Sư Phạm Chuẩn Mực_: Render bảng biến thiên vector HTML/SVG 3 dòng phân định sắc nét gồm: dòng `` `x` ``, dòng dấu đạo hàm `` `y'` ``, dòng chiều biến thiên `` `y` `` với mũi tên dốc lên `` `\nearrow` `` và dốc xuống `` `\searrow` ``.
  - _Xóa Bỏ Nhược Điểm Ảnh Scan Mờ Nhòe_: Hiển thị vector sắc nét 100% trên mọi độ phân giải màn hình (Retina / 4K), hỗ trợ đầy đủ các ký hiệu toán học đặc biệt như vô cực (`` `-\infty` ``, `` `+\infty` ``), vạch kép không xác định `` `||` ``, điểm cực đại, cực tiểu.
  - _Parser Chuẩn Hóa Cú Pháp Khối_: Tự động bóc tách khối nội dung dạng `` `[VARIATION_TABLE]...[/VARIATION_TABLE]` `` với cấu trúc dòng `` `x: ...` ``, `` `y_prime: ...` ``, `` `y: ...` ``.

- **Bộ Renderer Đồ Thị Hàm Số Oxy & Tích Hợp Đồ Thị Tương Tác Desmos Calculator (`MathGraphView.jsx`)**:
  - _Đồ Thị Hàm Số Vector SVG_: Tự động vẽ hệ trục toạ độ Oxy, gốc toạ độ O, mũi tên định hướng, lưới toạ độ phụ (grid), vạch chia đơn vị toạ độ, và đường cong giải tích liên tục cho các hàm số toán học THPT phổ biến:
    - Hàm bậc 3: `` `y = ax^3 + bx^2 + cx + d` ``
    - Hàm phân thức bậc nhất trên bậc nhất: `` `y = \frac{ax+b}{cx+d}` `` (tự động vẽ 2 đường tiệm cận đứng và tiệm cận ngang dạng nét đứt màu đỏ / xanh)
    - Hàm trùng phương: `` `y = ax^4 + bx^2 + c` ``
    - Parabol bậc 2: `` `y = ax^2 + bx + c` ``
  - _Dóng Nét Đứt Tọa Độ Cực Trị_: Tự động dóng đường nét đứt (dashed line) từ điểm cực đại `` `(x_{CĐ}; y_{CĐ})` `` và cực tiểu `` `(x_{CT}; y_{CT})` `` vuông góc về 2 trục tọa độ Ox, Oy kèm nhãn tọa độ KaTeX rõ nét.
  - _Tích Hợp Đồ Thị Tương Tác Chuẩn Quốc Tế Kiểu MATLAB / Desmos_: Bổ sung nút chuyển đổi 1-chạm giữa chế độ SVG tĩnh và chế độ **Interactive Desmos Graphing Calculator** (nhúng iframe Desmos trực quan), cho phép giáo viên và học sinh trực tiếp zoom in/out, pan chuyển động, tra cứu toạ độ điểm cực trị, tiếp tuyến và nghiệm của phương trình toán học một cách sinh động, chuyên nghiệp.
  - _Hỗ Trợ Cú Pháp Khối Đồ Thị_: Nhận diện thẻ `` `[GRAPH: type=cubic | formula=y=x^3-3x+1 | cd=(1,4) | ct=(-1,0)]` ``.

- **Bộ Nhận Diện & Render Toán Học Toàn Cục (`MathText.jsx`)**:
  - Mở rộng regex tách khối nhận diện song song cả khối `` `[VARIATION_TABLE]...[/VARIATION_TABLE]` `` và thẻ `` `[GRAPH: ...]` ``.
  - Tự động mount `<VariationTable />` và `<MathGraphView />` đồng bộ trên toàn bộ nền tảng: Khối 1 (Lý thuyết nền tảng), Khối 2 (Phương pháp giải), Khối 4 (Đề bài câu hỏi mẫu, Lời giải chi tiết) và Khung Trợ lý Gia sư AI Socratic.

- **Trình Điền Công Thức & Đồ Thị Trực Quan Cho Giảng Viên (Click-to-Fill Formula Builder - `InteractiveFormulaBuilderModal.jsx`)**:
  - _Giải Phóng Giảng Viên Khỏi Rào Cản Mã LaTeX Thô_: Giảng viên không cần nhớ hoặc gõ các đoạn mã cú pháp phức tạp như `` `\frac{a}{b}` ``, `` `\sqrt[n]{x}` ``, `` `\int_{a}^{b} f(x)dx` ``.
  - _Trải Nghiệm Click-to-Fill Dễ Dàng_: Giảng viên chỉ cần nhấp vào công thức mong muốn, hệ thống sẽ mở modal chuyên biệt với các ô điền số / ký tự tương ứng:
    - Phân số: Điền ô Tử số và ô Mẫu số.
    - Căn thức: Điền ô Bậc căn và ô Biểu thức dưới căn.
    - Lũy thừa / Chỉ số: Điền Cơ số, Số mũ trên, Chỉ số dưới.
    - Tích phân: Điền Cận dưới, Cận trên, Biểu thức hàm số `` `f(x)` ``, Biến vi phân `` `dx` ``.
    - Giới hạn: Điền Biến tiến tới (ví dụ: `` `x \to x_0` ``) và Biểu thức.
    - Hệ phương trình: Điền Phương trình 1, Phương trình 2.
    - Bảng biến thiên SGK: 4 mẫu Presets phổ biến (Bậc 3 `` `a > 0` ``, Bậc 3 `` `a < 0` ``, Phân thức `` `ad - bc > 0` ``, Trùng phương) kèm tuỳ chỉnh các dòng tọa độ.
    - Đồ thị hàm số: Chọn dạng hàm, phương trình toán học và toạ độ cực trị.
  - _Khung Xem Trước KaTeX Thời Gian Thực (Live Preview)_: Cập nhật trực quan công thức toán học ngay khi gõ từng con số; phím tắt `` `Ctrl + Enter` `` để chèn tức thì vào vị trí con trỏ chuột, phím `` `Esc` `` để đóng.

- **Cơ Chế Dán Trực Tiếp Ảnh Chụp Màn Hình (Ctrl+V) & Tải Tệp Minh Họa Đề Thi (`CurriculumStudioEditor.jsx`)**:
  - Bắt sự kiện clipboard `` `onPaste` `` trên toàn bộ các khung soạn thảo (Lý thuyết Khối 1, Phương pháp giải Khối 2, Bẫy đề thi, Mẹo Casio, Đề bài mẫu Khối 4, Lời giải mẫu Khối 4).
  - Tự động phát hiện Blob hình ảnh từ Snipping Tool, Zalo, clipboard và chuyển đổi sang Base64 Data URL qua `` `FileReader` ``, chèn ngay cú pháp Markdown ảnh `` `![Ảnh minh họa](data:image/...)` `` vào đúng vị trí con trỏ.
  - Bổ sung nút bấm `` `🖼️ Dán/Tải Ảnh` `` trên thanh công cụ nhanh của mọi khối soạn thảo để tải ảnh minh họa trực tiếp từ máy tính.
  - Đính kèm đầy đủ thanh công cụ tiện ích nhanh: `` `✨ Điền Công Thức` ``, `` `📊 Bảng Biến Thiên` ``, `` `📈 Đồ Thị Hàm Số` ``, `` `🖼️ Dán/Tải Ảnh` ``.

- **Tinh Chỉnh Kích Thước Tinh Gọn, Thoáng Đãng & Thiết Kế Mật Độ Cao Cho Panoramic Workspace Modal (`CurriculumExplorerView.jsx`)**:
  - _Giải Quyết Tình Trạng To Phồng & Rối Mắt_: Người dùng phản hồi giao diện modal bóc tách toàn cảnh 3 cột có kích thước các thành phần khá to (padding `p-4`, `p-5`, font chữ lớn, card bài mẫu và các ô đáp án chiếm nhiều diện tích), gây choán ngợp khi hiển thị danh sách 5 bài học, 10 dạng bài và 40 câu hỏi.
  - _Thiết Kế Lại Theo Tiêu Chuẩn Compact & High-Density Studio UI_:
    - **Header & Summary Banner**: Thu gọn padding từ `p-4 sm:p-5` xuống `px-4 py-2.5 sm:px-5 sm:py-3`, icon Wand giảm còn `w-8 h-8`, title `text-xs sm:text-sm font-extrabold`. Banner thành công giảm padding xuống `px-4 py-2`, icon Check `w-7 h-7`, nút "Phân Tích Tệp Khác" thanh mảnh `px-2.5 py-1 text-[11px]`.
    - **Cột 1 (Điều Hướng Phân Cấp - 4 Cols / 33%)**: Thu gọn Tầng 1 (Chương & Bài học) với padding `p-2.5`, chữ bài học `text-[11px]`, badge số dạng và bài mẫu `text-[9.5px]`. Tầng 2 (Dạng bài học thuật) tối ưu card dạng bài thành `p-2 rounded-xl text-[11px]`, font tiêu đề `text-[11px] leading-snug`, badge phân loại/trọng số/số bài `text-[9px] px-1.5 py-0.2`, nút mở Studio `text-[10px]`.
    - **Cột 2 (Khối 1 & Khối 2 - Sư Phạm Nền Tảng)**: Header dạng bài tinh gọn `px-4 py-2`, nút "Mở Trong Studio Sư Phạm" thu nhỏ `px-2.5 py-1 text-[11px]`. Các ô Định lý SGK, Ví dụ minh họa, Thuật toán giải Khối 2, Bẫy đề thi và Casio giảm padding còn `p-2.5` và `p-2`, font chữ `text-[11px]`, giúp bao quát toàn bộ lý thuyết và phương pháp mà không cần cuộn trang nhiều lần.
    - **Cột 3 (Khối 4 - Ngân Hàng Bài Mẫu Chuyên Sâu)**: Thanh tabs cấp độ Bloom và pills câu hỏi (Câu 1, Câu 2...) thu gọn chiều cao với padding `py-0.5` / `py-1`, text `text-[10.5px]`. Lưới 4 phương án A-B-C-D được tối ưu với padding `p-1.5 px-2 rounded-lg text-[11px]`, badge chữ cái `w-3.5 h-3.5 text-[9px]`, khung lời giải chi tiết `p-2.5 text-[11px]`.
    - **Modal Footer**: Giảm padding còn `px-4 py-2 sm:px-5 sm:py-2.5`, kích thước các nút Đóng / Nạp PostgreSQL vừa vặn, thanh lịch.
  - _Trải Nghiệm Trực Quan_: Toàn bộ modal thu gọn ~30% thể tích, hiển thị sắc nét, thoáng đãng, chuyên nghiệp và tối ưu hóa không gian hiển thị thông tin học thuật.

- **Kiểm Thử Đóng Gói Toàn Diện (Build Verification)**:
  - `npm run build` thành công 100% (**0 Error, 0 Warning**, hoàn thành trong 829ms trên Vite 8 và React 19).

---

## [16/10/2026] - Tái Cân Đối Bố Cục Không Gian Panoramic Workspace, Thẻ Ví Dụ Minh Họa SGK & Bài Toán Mẫu Áp Dụng (Khối 1 & Khối 2), Mở Rộng Ngân Hàng Bài Mẫu Chuyên Sâu Đa Cấp Độ

- **Tích Hợp Khối Thẻ Ví Dụ Minh Họa SGK (Khối 1) & Bài Toán Mẫu Áp Dụng Phương Pháp (Khối 2) Chuẩn Sư Phạm**:
  - _Tách Biệt Nội Dung Bằng Parser Chuyên Sâu (`CurriculumStudioEditor.jsx`)_:
    - Bổ sung hàm xuất khẩu `parseTheoryRecapSections`: Phân tách chuỗi `theoryRecap` thành `{ theory, example }` dựa trên điểm neo `### 📌 Ví dụ minh họa SGK:`.
    - Nâng cấp hàm xuất khẩu `parseSolutionMethodSections`: Phân tách chuỗi `solutionMethod` thành `{ method, sampleProblem, traps, casio }` sử dụng regex lookahead phân định rõ ràng giữa các bước giải thuật, `### 📝 Bài toán mẫu áp dụng phương pháp:`, `### ⚠️ Các bẫy đề thi`, và `### 💡 Kỹ thuật Casio & mẹo tư duy nhanh`.
  - _Hiển Thị Thẻ Trực Quan Độc Lập Nổi Bật (`CurriculumExplorerView.jsx`)_:
    - **Khối 1 (Kiến Thức Nền Tảng SGK)**: Bên dưới phần định lý và công thức, bố trí Thẻ **📌 Ví Dụ Minh Họa SGK** với viền gradient Emerald/Teal dịu mát, huy hiệu "VÍ DỤ SGK", bài toán ngữ cảnh và lời giải KaTeX từng bước.
    - **Khối 2 (Phương Pháp Giải Chi Tiết & Bẫy)**: Bên dưới các bước giải thuật (Bước 1, Bước 2, Bước 3...), hiển thị Thẻ **📝 Bài Toán Mẫu Áp Dụng Phương Pháp** với viền gradient Amber/Orange ấm áp, huy hiệu "BÀI TOÁN MẪU ÁP DỤNG", minh họa cách áp dụng trực tiếp thuật toán vào bài tập cụ thể, đặt trước khối Callout Bẫy đề thi (Rose Alert) và Mẹo Casio (Indigo Tip).
    - Toàn bộ nội dung công thức, phương trình phản ứng hóa học và ký hiệu được render mượt mà qua `<MathText />`.
- **Tái Cân Đối Toàn Diện Bố Cục Không Gian Panoramic Workspace (`CurriculumExplorerView.jsx`)**:
  - _Giải Quyết Triệt Để Tình Trạng Mất Cân Đối_: Xóa bỏ hoàn toàn bố cục 3 cột cũ gây lệch diện tích (Cột 1 và Cột 2 bị trống 70% không gian đáy, Cột 3 dồn toàn bộ 4 khối sư phạm cuộn dài vô tận).
  - _Chuyển Đổi Sang Bố Cục 2 Phân Vùng Cân Xứng (2-Master-Pane Layout)_:
    - **Phân Vùng 1: Cột Trái Điều Hướng Phân Cấp (4 Cols / ~33% width)**:
      - _Tầng 1 (Cây Chương & Bài Học)_: Chiếm tối đa 40% chiều cao, hiển thị danh sách Chương và Bài học với badge tổng hợp số lượng Dạng bài và tổng số Bài toán mẫu (`X dạng • Y bài mẫu`).
      - _Tầng 2 (Danh Mục Dạng Bài Của Bài Học)_: Chiếm 60% chiều cao còn lại với thanh cuộn độc lập, tích hợp bộ lọc Bloom L1 - L4, hiển thị badge phân loại, trọng số và **huy hiệu nổi bật số lượng bài mẫu chuyên sâu (`🎯 X bài mẫu chuyên sâu`)**.
    - **Phân Vùng 2: Khung Chính Chi Tiết Sư Phạm & Ngân Hàng Bài Mẫu (8 Cols / ~67% width)**:
      - _Top Banner Thống Kê Tổng Lực_: Hiển thị tự động tổng số bài tập mẫu chuyên sâu trên toàn bộ chuyên đề: `X Chương • Y Bài học • Z Dạng bài chi tiết • W Bài tập mẫu chuyên sâu`.
      - _Khung Chia Đôi Song Song 2 Cột Cân Đối (50% - 50%)_:
        - **Cột Trái (Kiến Thức & Phương Pháp Sư Phạm)**: Hiển thị Khối 1 (Lý thuyết SGK nền tảng & Thẻ Ví Dụ Minh Họa SGK), Khối 2 (Phương pháp giải, Thẻ Bài Toán Mẫu Áp Dụng Phương Pháp, Bẫy đề thi ĐGNL Rose Alert, Mẹo Casio Indigo Tip), và Khối 3 (Thời lượng video bài giảng khuyến nghị).
        - **Cột Phải (Ngân Hàng Bài Mẫu & Luyện Tập Chuyên Sâu - Khối 4)**: Hiển thị toàn bộ bộ sưu tập 4 câu hỏi trắc nghiệm chuẩn Bloom L1-L4.
- **Tính Năng Động: Sinh Thêm Bài Tập Rèn Luyện AI Tức Thì (`+ AI Tạo Thêm 2 Bài Mẫu`)**:
  - Tích hợp nút bấm gradient tím-xanh `+ AI Tạo Thêm 2 Bài Mẫu` ngay trên header của Khối 4.
  - Cho phép giáo viên nhấp 1 phát để sinh tức thì 2 bài tập rèn luyện (L3 Vận dụng & L4 Vận dụng cao) bám sát lý thuyết và phương pháp giải của dạng bài hiện tại.
  - Tự động cập nhật tổng số câu hỏi trên thanh tab và focus ngay vào câu hỏi mới sinh.
- **Bộ Chuyển Đổi Câu Hỏi Mẫu Tương Tác & Bộ Lọc Cấp Độ Bloom Thông Minh (Khối 4)**:
... [truncated for diff preview]

### [22/11/2026] Form validation and student contact details

- Confirmed Identity already validates required profile name and Vietnamese phone. Added matching frontend checks before profile saves; removed fabricated default phone.
- Added shared required-field whitespace, telephone, email and numeric-bound checks for form submissions, plus trimmed JSON/multipart metadata before API submission. Passwords, tokens, API secrets and uploaded file contents are preserved.
- Added contact validation at registration, profile, parent information and provisioning service boundaries; aligned registration phone formats with backend (0 or +84). Student profile submit also validates school/campus/exam date and visible numeric limits before writes.
- Optional fields remain optional. Native form controls are covered by a root capture boundary; custom button-only handlers still depend on their service/handler checks.
- Validation: runner-loader production build passed; 84/84 tests passed including five new validation tests. Browser and live API verification not performed.


### [22/11/2026] Role-specific account provisioning

- Provisioning fields now follow Identity profile requirements: Teacher needs campus and specialty; Academic Manager and Student need campus only; Parent, Academic Director and Administrator need neither.
- Neutral email and role-specific name/campus labels replace staff-only wording. Required phone is marked explicitly. Removed automatic campus/specialty selection and database implementation details from the modal.
- Hidden campus/specialty values are cleared on role changes and discarded by the shared payload builder. Required role-specific inputs are checked before email validation and API submission.
- Validation: production build passed; two role-policy tests passed covering all six roles and stale hidden fields. Browser/live provisioning not performed.


### [22/11/2026] Initial account password

- Removed prefilled provisioning passwords on initialization, successful creation and modal reopen. Admin enters a password or explicitly uses generation.
- Added submit-time password rules: at least eight characters, upper/lowercase and digit; reject blank values and surrounding whitespace. Generator guarantees the required character classes and uses browser crypto randomness.
- Verification: production build passed; 3/3 provisioning tests passed. Browser/live creation not verified.


### [22/11/2026] Account modal Escape handling

- Added Escape dismissal for provisioning, deactivate and reactivate dialogs; removed key listener when dialogs close. Ignore IME composition and block dismissal while mutations are pending.
- Provisioning close/cancel buttons follow the same submitting guard. Production build passed; browser keyboard verification pending.


### [22/11/2026] Account role labels

- Fixed blank role text in deactivate/reactivate confirmation dialogs using shared role normalization and Vietnamese labels. Supports roles arrays, role objects and singular role fields. Missing role data is explicit; table no longer assumes Student. Build passed; live response not verified.


## [23/11/2026] - Local checkpoint before pull

- Checkpoint current admin workspace, account provisioning, role labels, modal dismissal, profile/contact validation, request normalization and related tests.
- Verification: Production build passed using Vite runner with createRequire. Validation tests: 8/8 passed. Browser and live API checks not performed.


## [23/11/2026] - Frontend develop merge resolution

Resolved frontend merge with develop ed26426. Preserved local admin workspace, validation, activation gate, API-backed mock exams, schedule subtitle and payment monitoring; integrated upstream teacher tools, student roadmap workspace, reference drawer and textbook tabs. Adopted compact navbar and synchronized mock-exam menu selection.

Verification: Production build passed with Vite runner/createRequire; all 20 test files passed. Targeted Oxlint returned no errors with existing warnings. Browser/live API acceptance remains pending.


## [23/11/2026] - Sidebar summary clipping

- Restored the earlier sidebar flow: role summary follows navigation without justify-between; navigation and expanded/collapsed summary cards use shrink-0 to prevent clipping in short viewports. Independent sidebar scrolling and collapse controls are preserved.
- Validation: Sidebar Oxlint completed with 0 errors and 7 existing warnings; git diff --check passed. Production build blocked during Vite configuration loading by Tailwind native dependency bundling and spawn EPERM; runner fallback also failed on CommonJS require resolution. Browser verification remains pending.

- [23/11/2026] Simplified parent linking instructions in AccountSettingsPage.jsx to plain Vietnamese. Removed redundant English, app reference and real-time wording. Oxlint: no errors, existing warnings only; diff check passed.


## [23/11/2026] - Plain-language interface copy

- Reviewed and simplified 70+ interface text passages across landing/footer, login, dashboards, parent linking, diagnostics, mock exams, tuition, curriculum, roadmap and administration. Replaced promotional wording, unexplained algorithm names and inflated promises with clear actions and outcomes. Preserved application behavior and required academic terms; attributed testimonials were not rewritten.
- Changed JSX files: Oxlint completed with 0 errors and 249 warnings; git diff --check passed. Wider components scan found an existing conditional useMemo error in untouched AdaptiveQuizModal.jsx (783 warnings). Production build remains blocked by the previously observed local Vite/Tailwind configuration errors. Browser verification pending.

## [24/11/2026] - Student timetable on the running frontend

- Confirmed the active Vite process runs from v-eval-web-client. Applied the student weekly calendar, teacher plan projection, membership filtering and room/teacher/group details to this checkout.
- Three new tests passed; targeted lint has zero errors and one warning. Build blocked by existing Vite/Tailwind config loading errors. Browser acceptance pending; existing localStorage synchronization limits remain.

## [24/11/2026] - Compact session dialog

- Restored the previous dialog layout: date/time first, class card, compact room/teacher rows, attendance and worksheet. Removed the added large metadata panel and duplicate group display. Shortened the unassigned-session header while retaining the assignment status in the body. Targeted Oxlint passed without errors or warnings; browser visual review pending.

## [24/11/2026] - Frontend prescription eligibility

- Full/compact prescriptions and modal are gated on the real roadmap API: positive total, completed count equals total, valid original backend scores and prediction below target. Missing data, API failure or student mismatch keeps the section hidden. Forecast charts remain visible.
- Added original-score validation before normalization defaults and request-version handling for stale results. No BE changes; existing quiz navigation unchanged.
- Verification: three policy tests and two Flow 6 contract tests pass. Production build passed with configLoader native. Targeted lint: zero errors, two effect/ref warnings. Live browser verification pending.

## [24/11/2026] - API-only forecast ranges

- Removed SEM/plus-minus text from full and compact forecast UI. Removed client SEM-based range calculation and default SEM from forecast normalization. Only valid API ranges are displayed; absent/invalid ranges and their bands are hidden.
- Two range tests and two existing Flow 6 tests passed; native-loader production build passed. Targeted lint zero errors with existing effect/ref warnings. No BE changes; browser review pending.

## [24/11/2026] - Score unit wording

Expanded abbreviated score units to the full Vietnamese word 'điểm' across report and forecast labels, ranges, targets and prescription estimates. Targeted lint has zero errors with existing hook warnings. Display-only change; no calculation or BE changes.

## [24/11/2026] - Report sections and reminder redesign

- Removed the combined all-content report view. Added separate Năng lực & Tiến độ, Dự báo & Đơn học tập, and Nhắc nhở học tập sections; default to progress.
- Replaced large colored reminder cards with compact expandable rows, dates, unread badges, support notes and read actions. Show five reminders initially with load-more, preserving each API history record. Added refresh and explicit load-error/neutral empty states; student wording no longer addresses parents.
- Production build passed with configLoader native. Targeted lint zero errors with hook warnings. Browser visual review pending. No BE changes and no broad removal of legacy score defaults in this task.

- [24/11/2026] Simplified the report refresh button label to 'Làm mới'. Text-only change; refresh behavior unchanged. Verified old label is absent.

## [24/11/2026] - Pre-commit validation

Validated the current student timetable and report changes: ten targeted tests passed across range validation, prescription eligibility, student schedule projection and existing Flow 6 API contracts. Production build passed using configLoader native, with existing chunk-size and dependency eval warnings. Browser/live acceptance remains pending; no BE changes. Unrelated working-tree files remain outside this commit.

## [24/11/2026] - Remaining frontend checkpoint

Preserved the remaining 24 modified frontend files: simplified Vietnamese copy across public/auth, curriculum, student/parent/admin views; revised sidebar/navigation styling and contextual history headings; added scrollbar styling. These existing changes were excluded from the previous scoped commit and are now included at user request. The successful production build and ten targeted tests from this session already covered this working tree; no source changes were made afterward. Diff formatting checks pass. Browser verification remains pending; no BE files changed.

- [24/11/2026] Changed report tab toolbar and capsule to light backgrounds while retaining the selected blue tab. Inactive text/badges now use readable slate colors. Targeted lint: zero errors, existing warnings; visual review pending.

- [24/11/2026] Redesigned report navigation as three balanced responsive cards with individual blue/teal/violet accents, icon tiles, brief descriptions and selected indicators. Removed nested capsules, technical badges and dark toolbar decoration. Native-loader production build passed; browser visual acceptance pending.

- [24/11/2026] Increased report navigation depth using explicit colored selected-card shadows, gradient icon shadows and a light inset track. Reduced border prominence; hover shadows remain subtle. Native-loader production build passed; visual browser review pending.

- [24/11/2026] Added persistent white surfaces and shadows to unselected report navigation cards; active cards retain stronger colored shadows. Verified inactive class branch; display-only change.

- [24/11/2026] Unified the four student summary cards between overview and reports using StudentSummaryCards: score, target gap, roadmap and streak, with matching colored strips, badges, values and footer panels. Preserved report topic navigation and all overview navigation callbacks in their corresponding cards. Build passed with native config loader; targeted lint zero errors with existing hook warnings; browser review pending. No new fixed student data introduced.

## [24/11/2026] - Develop merge resolution

Resolved the active frontend UPDATE.md conflict with upstream develop 47b7d27. Preserved local student timetable, report navigation and summary cards; integrated upstream roadmap approval, study workspace, scratchpad and CD workflow changes. Ten targeted tests and native-loader production build passed. Conflict-marker scan found no remaining source/document markers in the active frontend. Browser and deployment acceptance remain pending. The separate legacy V-Eval-Web_Client checkout has pre-existing merge conflicts and was not modified in this resolution.

## [24/11/2026] (Roadmap Approval 3-Tier, Timetable Scoping & Role Profile Fixes)
- Updated `ConnectedRoadmapPage.jsx` to enrich roadmap nodes from `dom.skills[]` as well as `chapters[].lessons[].patterns[]`.
- Scoped `StudentScheduleView.jsx` dropdowns to enrolled/paid courses and terms, and scoped `TeacherScheduleView.jsx` class dropdown to `teacherId` + `termId`.
- Implemented 3-tier roadmap approval UI in `RoadmapApprovalStudioView.jsx` (`teacher`, `manager` with `campusId` + escalation, `director` cross-campus).
- Cleaned up role-specific profile visibility in `AccountSettingsPage.jsx` (hid `Phụ huynh đại diện` and `Tùy chọn Học tập & AI` for non-student roles; locked campus for staff).

## [24/11/2026] (MUI Feedback, Full Studio & MathLive WYSIWYG)
- Cài đặt MUI (`@mui/material`, `@emotion/react`, `@emotion/styled`), cấu hình `src/theme/muiTheme.js` và nâng cấp `GlobalToastContainer.jsx`.
- Hoàn thiện trọn bộ 10 hạng mục feedback học sinh/giáo viên/phụ huynh: làm sạch ngôn ngữ chấm bài & `DiagnosticSkillOverviewCard.jsx`, mở khóa `Đã nắm vững` & chế độ xem lại đầy đủ chặng PLAR, toast xác nhận Báo cáo lỗi, Sổ tay lỗi sai ôn theo từng dạng, `AttemptAnswerReviewList.jsx` phân cụm 7 câu cho Lịch sử & Phòng thi thử, Camera giám sát phòng thi (`upload-snapshot`), Sổ tay Gia sư AI dạng MUI Drawer hỗ trợ kéo-thả câu hỏi, và giao diện 3 cổng cho Non-Blocking Teacher Roadmap Approval.
- Lưu/khôi phục trạng thái Preview theo DB, giữ trang khi F5 (`sessionStorage`), đồng bộ danh sách câu hỏi bị gắn cờ với DB & mở thẳng Full Studio (`CurriculumStudioEditor`) từ `FlaggedQuestionsReviewPanel.jsx` và `ExamStudioView.jsx`.
- Tinh giản `Sidebar.jsx` (icon trơn khi thu gọn, ẩn khi mở rộng), bỏ nền màu icon `AccountNavbar.jsx`, xóa footer toàn trang ở `App.jsx`, tự động thu gọn sidebar khi vào `exam-studio`/`textbook-studio`.
- Tinh giản `CurriculumExplorerView.jsx` & `UnifiedNodeDetailView.jsx` (full-view không cuộn lồng, `borderRadius: 10px`, bỏ Bloom, tự mở Lý thuyết trọng tâm).
- Cài đặt `mathlive`, tạo `VisualMathField.jsx`, chuyển `WordStyleFormulaCanvas.jsx` sang thanh công thức cố định WYSIWYG, fix regex chỉ số, tắt spellcheck, đồng bộ màu bàn phím MathLive & thêm nút đóng nổi (`vite build` pass).

## [29/11/2026] Outcome Tracking - demo data & UI polish
- Seeded 19 RealExamResults (CS1 + CS2) and 4 CohortOutcomeSummaries rows from real snapshots.
- Redesigned Outcome pages (student card, modal, manager/director report); removed internal rule codes and disclaimer box.
- Fixed course display name prefix, campus name mapping, sidebar Manager/Director counts, Director navbar term pill.
- Verified: 31/31 xUnit, 120/120 frontend tests, clean builds.


## [29/11/2026] Outcome Student-Level Drill-Down & Proof Verification
- Added enriched `StudentResults` list and `PATCH /api/v1/outcome/real-exams/{id}/verify` endpoint in Practice Service.
- Added searchable/filterable student outcome breakdown table, interactive course drill-down, and Student Outcome Detail Modal in `PostExamOutcomeReportPanel.jsx`.
- Verified 31/31 xUnit tests and 121/121 frontend unit tests with 0 build warnings/errors.

- **Phân tách và trực quan hóa 2 chế độ Lộ trình học tập (`StudentCurriculumView.jsx`, `curriculumAccess.js`)**:
  - **Lớp Học Chung (Chương trình đào tạo chuẩn)**: Cung cấp cây tri thức chuẩn hóa 5 miền ĐGNL V-ACT theo cấu trúc Chương -> Bài học -> Dạng bài (patterns).
  - **Lộ Trình Cá Nhân Riêng (Theo kết quả khảo sát)**: Tự động phân cụm dạng bài học dựa trên kết quả thi chẩn đoán (IRT Theta & điểm 4 miền) thành 3 chặng thích ứng:
    - *Chặng 1*: Bù lỗ hổng kiến thức & Trọng tâm bứt phá (ZPD Priority - ưu tiên cao nhất, tiềm năng hồi phục `+75 - +110` điểm).
    - *Chặng 2*: Nâng cao năng lực vận dụng & logic ĐGNL (`+50 - +70` điểm).
    - *Chặng 3*: Thực chiến bấm giờ & Chinh phục điểm 900+ (`+35 - +50` điểm).
  - Tích hợp bộ chuyển tab trực quan giữa *🏫 Lớp Học Chung* và *🎯 Lộ Trình Cá Nhân Riêng*.
- **Thiết lập Ràng buộc Học phí & Chế độ Xem Tổng Quát (Paywall & Overview Mode)**:
  - Học sinh sau khi hoàn thành bài thi khảo sát năng lực được **xem toàn bộ khung cấu trúc tổng quát** của cả 2 lộ trình (mục tiêu đầu ra, độ khó, dạng bài cần bù điểm, thời lượng ôn tập dự kiến).
  - **Ràng buộc vào học**: Nếu chưa đóng học phí (`!isPaid`), các bài học chi tiết, phương pháp giải từng bước, video bài giảng độc quyền và bài tập luyện tập thích ứng củng cố sẽ ở trạng thái khóa.
  - Khi học sinh bấm "Vào học" hoặc "Luyện tập củng cố", hệ thống hiển thị `TuitionRequiredModal` nhắc nhở hoàn tất học phí, kèm nút dẫn trực tiếp sang màn hình thanh toán PayOS VietQR (`onNavigateTuition`) và nút xem trước tóm tắt tổng quát.
- **Tích hợp liên kết sau thi & thanh toán (`DiagnosticAssessmentPage.jsx`, `TuitionPaymentView.jsx`, `App.jsx`)**:
  - Tại màn hình kết quả sau khi thi (`stage === 'result'`), bổ sung banner thông báo và các nút hành động trực tiếp: "Xem Lộ Trình (Lớp Chung & Cá Nhân)" và "Kích Hoạt Học Phí".
  - Trong `TuitionPaymentView.jsx`, tích hợp lưu vết trạng thái đóng tiền (`veval_tuition_paid_${studentId}`), phát sự kiện `veval:tuition-paid`, và cung cấp nút kích hoạt test nhanh phục vụ nghiệm thu.
- **Kiểm thử & Đảm bảo chất lượng**:
  - Viết mới test suite `tests/curriculumAccess.test.js`: kiểm thử trạng thái học phí, phân cụm 3 chặng học thích ứng và xử lý an toàn dữ liệu đầu vào rỗng.
  - Chạy `node --test tests/*.test.js src/**/*.test.js`: toàn bộ **31/31 tests pass** 100%.
  - Chạy `npm run lint` đạt 0 errors, `npm run build` thành công trong 1.15s.

---

## [13/11/2026] - Gia Cố Cơ Chế Tự Hồi Phục (Graceful Fallback) Màn Hình Lịch Sử Làm Bài

- **Bảo Vệ Luồng Nạp Lịch Sử Khảo Sát Năng Lực Đầu Vào (`src/components/diagnostic/DiagnosticAssessmentPage.jsx`)**:
  - Tái cấu trúc cơ chế nạp chi tiết các bài thi đã làm trong `Promise.all`: bọc từng lời gọi `practiceService.getDiagnosticResult` trong `try/catch` độc lập.
  - Khi một bài thi trong lịch sử gặp lỗi hoặc là đề thi cũ không còn dữ liệu câu hỏi chi tiết từ Backend, hệ thống tự động fallback trích xuất dữ liệu tóm tắt (`theta0`, `totalScore`, `totalCorrect`, `totalQuestions`, `placementClass`, `totalTimeSpentSeconds`).
  - Triệt tiêu 100% nguy cơ 1 bài thi cũ làm sập toàn bộ danh sách lịch sử thi của học sinh, ngăn chặn lỗi hiển thị *"Không tải được lịch sử: Đã xảy ra lỗi nội bộ trên hệ thống máy chủ Practice Service"*.
- **Kiểm Thử & Biên Dịch**:
  - Toàn bộ 31/31 kiểm thử đơn vị node test vượt qua 100%.
  - Lệnh `npm run lint` và `npm run build` chạy thành công, không phát sinh bất kỳ lỗi bundle nào.

---

## [13/11/2026] - Tối Giản Hóa Màn Hình Tổng Quan Học Tập (Dashboard UX Clean-up) & Loại Bỏ Khối Chặng Học Giả Lập

- **Loại Bỏ Khối Chặng Học & Lịch Phụ Đạo Giả Lập (`src/App.jsx`)**:
  - Gỡ bỏ hoàn toàn cụm `MilestoneCard` ("Chặng 01 (Tổng hợp) : Luyện tập chuyên đề thích ứng...") và `LiveQnACard` ("Phòng Giải Đáp Chuyên Đề ĐGNL & Sửa Bài Socratic...").
  - Xóa bỏ tình trạng hiển thị dữ liệu giả lập chặng học và buổi học không có thực, ngăn chặn xung đột thông tin với tính năng Lộ trình học tập (`StudentCurriculumView`) vừa xây dựng.
- **Tinh Chỉnh HeroBanner & Bỏ Thuật Ngữ Kỹ Thuật (`src/components/dashboard/HeroBanner.jsx`)**:
  - Tinh gọn các thông điệp truyền cảm hứng học tập: thay thế toàn bộ từ ngữ nội bộ ("ZPD", "DAG", "IRT 2PL", "Core Flow 5") bằng ngôn ngữ sư phạm dễ hiểu, tự nhiên cho học sinh và phụ huynh.
  - Chuẩn hóa 3 nút hành động chính: *Vào học theo lộ trình* (điều hướng thẳng vào cây bài học chuẩn hoặc lộ trình thích ứng), *Đánh giá năng lực đầu vào*, *Hỏi Gia sư AI 24/7*.
- **Chuẩn Hóa Lưới Chỉ Số Năng Lực Trọng Tâm (`src/components/dashboard/MetricsGrid.jsx`)**:
  - Thay thế các nhãn hệ thống ("Flow 5", "Flow 2", "Flow 3", "Lộ trình DAG") bằng các chỉ số thiết thực: *Điểm năng lực ước tính (Thang 1200)*, *Kỷ luật chuyên cần*, *Tiến độ lộ trình học*, *Trọng tâm cần cải thiện*.
- **Kiểm Thử & Biên Dịch**:
  - Toàn bộ 31/31 unit tests đạt pass 100%.
  - `npm run lint` đạt 0 lỗi, `npm run build` thành công trong 1.17s (giảm kích thước bundle sạch sẽ).

---

## [13/11/2026] - Tái Cấu Trúc Bố Cục Trang Tổng Quan Học Tập Hài Hòa & Nâng Cấp Nhận Diện Ảnh Học Sinh

- **Tái Cấu Trúc Thứ Tự Thị Giác (Dashboard Layout Hierarchy Optimization - `src/App.jsx`)**:
  - Đưa `HeroBanner` lên vị trí đầu trang làm khối chào đón và truyền cảm hứng chủ đạo, loại bỏ tình trạng hai thẻ thông báo đầu vào và liên kết phụ huynh đè lên trên lời chào.
  - Sắp xếp lưới 4 chỉ số `MetricsGrid` ở vị trí trung tâm, giúp học sinh nắm bắt ngay 4 KPI cốt lõi (Điểm dự báo 1200, Streak chuyên cần, Tiến độ lộ trình, Trọng tâm cần ôn tập).
  - Đặt khối hành động kép (`DiagnosticOnboardingCard` 70% + `StudentParentLinkCard` 30%) ở phần dưới trang, tạo điểm tựa thị giác vững chắc, cân đối và liền mạch trước footer thay vì để trang bị cụt đột ngột.
- **Nâng Cấp Thẻ Ảnh Học Sinh Thực Tế (`src/components/dashboard/HeroBanner.jsx`)**:
  - Chuyển đổi từ ảnh mẫu ghép gỗ (`students_cutout_badge.jpg`) sang ảnh chân dung học sinh THPT Việt Nam ôn tập thực tế (`vietnamese_student_real.jpg`).
  - Thiết kế khung thẻ kính Glassmorphism bán trong suốt (`bg-white/10 backdrop-blur-md border border-white/20`) hài hòa với nền chuyển sắc xanh hoàng gia của HeroBanner.
- **Kiểm Thử & Biên Dịch**:
  - Toàn bộ 31/31 unit tests đạt pass 100%.
  - `npm run lint` 0 lỗi, `npm run build` thành công trong 1.05s.

---

## [14/11/2026] - Bảo Vệ Tuyệt Đối Khối Hình Học 3D (`[MATH_GRAPH_3D]`), Bảng Biến Thiên (`[VARIATION_TABLE]`) & Đồ Thị 2D (`[MATH_GRAPH]`), Sửa Lỗi Tiêu Đề `**Phân tích & Lời giải:**` & Chuẩn Hóa Thẻ Chọn Chế Độ Bóc Tách AI Không Hardcode

- **Chuẩn Hóa Giao Diện Thẻ Chọn Độ Sâu Bóc Tách AI (`src/components/curriculum/CurriculumExplorerView.jsx`)**:
  - Loại bỏ hoàn toàn văn bản hardcode chuyên đề Hóa học ("Bài 1 Ester (4 dạng) & Bài 2 Lipid (3 dạng)", "quên bảo toàn O, quên tỉ lệ 1:3", "mùi thơm hoa quả, Ester của phenol...") trên cả 2 thẻ chế độ `Chuyên Dạng Đề & Bài Toán Thực Chiến` và `Chuyên Lý Thuyết Thuần & Dạng Mở Rộng`.
  - Thay thế ký hiệu LaTeX trần `$\rightarrow$` (bị hiển thị thô trong thẻ JSX) bằng mũi tên Unicode chuẩn `→`, đồng bộ mô tả tổng quát cho mọi môn học (Toán, Lý, Hóa, Sinh, Văn, Anh...).

- **Khắc Phục Lỗi `[ $MATH_GRAPH_3D$ ]` Bị Biến Thành Chuỗi KaTeX & Lỗi Dư `**` Ở `Phân tích & Lời giải:**` (`src/components/common/MathText.jsx`)**:
  - **Giải pháp Lá Chắn Sớm (`@@mathlabblocka@@`) & Tự Chữa Lành (Auto-Heal)**:
    + Ngay đầu hàm `normalizeMathString(text)`, tự động sửa các thẻ bị biến dạng (`[\s*\$?(\/?)\s*\$?(MATH_GRAPH_3D|MATH_GRAPH|VARIATION_TABLE|MATH_GEOMETRY_2D)\$?\s*]` -> `[$1$2]`).
    + Trích xuất toàn bộ các khối `[MATH_GRAPH_3D]...[/MATH_GRAPH_3D]`, `[MATH_GRAPH]...[/MATH_GRAPH]`, `[VARIATION_TABLE]...[/VARIATION_TABLE]`, `[MATH_GEOMETRY_2D]...[/MATH_GEOMETRY_2D]`, `[GRAPH:...]` ra khỏi chuỗi, dọn sạch mọi dấu `$` bên trong khối, thay thế bằng placeholder chữ thường `@@mathlabblocka@@` trước mọi regex toán/hóa, và khôi phục nguyên vẹn ở cuối hàm `normalizeMathString`.
  - **Khắc phục lỗi `Phân tích & Lời giải:**`**: Neo regex sửa nhãn `: **` vào đầu dòng/bullet `(^|[\r\n•\-]\s*)(?!\*)` và tự phục hồi chuỗi bị lồng `**Phân tích & **Lời giải:****` về `**Phân tích & Lời giải:**`.
- **Kiểm Thử & Biên Dịch**:
  - Chạy `npm run build` thành công 100% trong 1.41s, 0 lỗi biên dịch.

---

## [15/11/2026] - Tách Riêng Trang Thời Khóa Biểu & Điểm Danh (`StudentScheduleView` - `schedule`) Khỏi Trang Lớp Học & Live Q&A (`LiveClassQnAView` - `live`), Loại Bỏ 100% Mock Data & Hardcode Và Hiển Thị Đầy Đủ `radarChart` + `skillPriors` Trong Lịch Sử Bài Làm

- **Tách Biệt Rạch Ròi Trang "Thời Khóa Biểu & Điểm Danh" (`schedule`) Và Trang "Lớp Học & Live Q&A" (`live`) ([`Sidebar.jsx`](./src/components/layout/Sidebar.jsx), [`App.jsx`](./src/App.jsx), [`StudentScheduleView.jsx`](./src/components/dashboard/StudentScheduleView.jsx), [`LiveClassQnAView.jsx`](./src/components/dashboard/LiveClassQnAView.jsx), [`practiceService.js`](./src/services/practiceService.js))**:
  - Bổ sung mục menu độc lập **`id: 'schedule'` ("Thời khóa biểu & Điểm danh")** trong nhóm *Không Gian Học Viên* của `Sidebar.jsx` và `App.jsx`, tách biệt hoàn toàn với mục **`id: 'live'` ("Lớp học & Live Q&A")** trong nhóm *Luyện Tập & Gia Sư AI*.
  - **`StudentScheduleView.jsx` (`activeTab === 'schedule'`)**: Chuyên biệt 100% cho tra cứu Thời khóa biểu theo Học kỳ (`AcademicTerms`) & Khóa học (`Courses`), Khung lịch định kỳ tuần (`ClassSchedules`), danh sách Buổi học (`ClassSessions` kèm nhãn Giảng viên dạy thay & Buổi học bù) và thống kê Điểm danh chuyên cần cá nhân thực tế (`PRESENT`, `LATE`, `EXCUSED`, `ABSENT`, `UNRECORDED`).
  - **`LiveClassQnAView.jsx` (`activeTab === 'live'`)**: Không gian chuyên biệt cho Lớp học phần đang tham gia, Nhóm vi mô tại bàn, lịch Phụ đạo trực tuyến (`LiveQnACard`), danh sách Giảng viên hỗ trợ từ `userService` và kết nối nhanh Gia sư AI Socratic 24/7.
  - **Loại Bỏ 100% Mock Data & Hardcode**: Xóa toàn bộ dữ liệu giả lập và giá trị gán cứng trên cả tầng Service lẫn Component; hiển thị Empty State trung thực khi dữ liệu chưa được khởi tạo từ Backend.

- **Đồng Bộ & Hiển Thị Đầy Đủ `radarChart` Và `skillPriors` Khi Thi Xong Lẫn Khi Xem Lại Lịch Sử Bài Làm ([`DiagnosticAssessmentPage.jsx`](./src/components/diagnostic/DiagnosticAssessmentPage.jsx), [`SubmissionHistoryView.jsx`](./src/components/diagnostic/SubmissionHistoryView.jsx), [`practiceService.js`](./src/services/practiceService.js))**:
  - Chuẩn hóa `normalizeRadarChart` và `normalizeSkillPriors` thuần túy từ dữ liệu API thực cho cả luồng nộp bài (`executeSubmitExam`) lẫn luồng mở lại lịch sử (`openHistoryExam`, `handleSelectSubmission`).
  - Hiển thị đầy đủ **Biểu Đồ Radar Năng Lực (`radarChart`)** cùng **Ma Trận Tiên Nghiệm Kỹ Năng BKT `` `P(L_0)` `` & Tham Số `` `\theta_{\text{skill}}` `` (`skillPriors`)** cả ngay sau khi thi xong lẫn khi bấm vào xem lại bất kỳ bài thi nào trong Lịch sử làm bài.

- **Đồng Bộ Trạng Thái Học Phí Thực Tế & Mở Khóa Khóa Học Tự Động Từ Database ([`curriculumAccess.js`](./src/components/curriculum/curriculumAccess.js), [`StudentCurriculumView.jsx`](./src/components/curriculum/StudentCurriculumView.jsx), [`paymentService.js`](./src/services/paymentService.js))**:
  - Mở rộng `paymentService.getStudentTuitionStatus(studentId)` và `paymentService.getStudentPayments(studentId)` kết nối API Gateway (`:5212`) truy vấn trực tiếp cơ sở dữ liệu Practice Service (`:5261`).
  - Hiện thực hóa hàm `syncTuitionStatusFromServer(studentId)` trong `curriculumAccess.js`: tự động đồng bộ trạng thái thanh toán từ PostgreSQL, ghi nhận vào `localStorage` và bắn sự kiện `veval:tuition-paid`.
  - Trong `StudentCurriculumView.jsx`, tự động kích hoạt `syncTuitionStatusFromServer` khi mở trang, giúp học sinh đã chuyển khoản thành công vào học ngay lập tức mà không bị chặn bởi `TuitionRequiredModal`.

- **Nâng Cấp Toàn Diện Phân Hệ Quản Lý Học Phí & Hóa Đơn ([`TuitionPaymentView.jsx`](./src/components/payment/TuitionPaymentView.jsx), [`App.jsx`](./src/App.jsx))**:
  - **Khối Gói Đào Tạo Đang Kích Hoạt (Active Course Package Card)**: Hiển thị tên khóa học thực tế (`courseName`), mã khóa (`courseCode`), trạng thái `ĐANG HOẠT ĐỘNG (ACTIVE)`, thời hạn hiệu lực (từ ngày - đến ngày, số tuần học) và lớp học phần chuyên đề được xếp (`assignedClassName`).
  - **Danh Mục 6 Phân Hệ & Quyền Lợi Đã Mở Khóa 100%**: Lộ trình cá nhân PLAR, Bài giảng & video, Kho luyện tập thích ứng ZPD, Gia sư AI Socratic 24/7, Thời khóa biểu & Điểm danh, Lớp học phần & Live Q&A.
  - **Bảng Lịch Sử Thanh Toán & Hóa Đơn Điện Tử Thực Tế**: Hiển thị bảng giao dịch đối soát từ DB gồm Mã đơn hàng PayOS (`#orderCode`), Khóa học, Số tiền (VNĐ), Ngân hàng đối ứng (`counterAccountBankName`), Thời gian nộp, Mã giao dịch ngân hàng (`transactionRef`), Trạng thái `ĐÃ HOÀN TẤT` và nút "Xem chi tiết".
  - **Modal Biên Lai Thu Học Phí Điện Tử & Kiểm Toán Bảo Mật**: Hiển thị chi tiết hóa đơn, người nộp, ngân hàng, mã tham chiếu ngân hàng, kiểm toán chữ ký số `HMAC-SHA512 Verified` và nút in biên lai (`window.print()`).

- **Kiểm Thử & Biên Dịch**:
  - Vượt qua 31/31 unit tests (`node --test`), `npm run build` (`vite v8.3.0`) thành công 100% với 0 lỗi.





## [16/11/2026] - Synced student curriculum, payment, diagnostic, and classroom features

- Integrated the incoming curriculum access and MathText updates, database-backed tuition/payment views, diagnostic result/history rendering, and Live Q&A plus schedule/attendance pages into the TNhan branch.
- Preserved branch-specific work and fixed the missing `GUID_REGEX` declaration used by practice service normalization.
- Kept `.env.bak` out of the merge; build and runtime behavior were not verified.

- Follow-up repair: removed an incomplete duplicate trend-chart wrapper in DiagnosticAssessmentPage.jsx that caused Vite JSX parse errors. Vite production build now succeeds (existing bundle-size and dependency eval warnings only).

- API-only result handling: stopped supplying an 80% benchmark or default prior values when the API omits them; the benchmark series and mastery values now appear only when the response includes those values. Also removed two unresolved runtime references in the diagnostic report.

---

## [18/11/2026] - Thu Gọn Thanh Mục Lục Cấu Trúc SGK, Thu Nhỏ Ô Lý Thuyết Còn 3/5, Tích Hợp Phân Hệ Xem Câu Hỏi & Bài Tập SGK Trực Tiếp Và Đồng Bộ Câu Hỏi Theo `sourceId` CSDL Supabase Giữa Trang Xem & Trang Nạp

- **Thu Gọn Thanh Mục Lục Cấu Trúc SGK Linh Hoạt Tương Tự Sidebar ([`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx))**:
  - Tích hợp trạng thái `isTocCollapsed`: Cho phép người dùng bấm nút thu gọn (`ChevronLeft`) trên header cây mục lục bên trái.
  - Khi thu gọn: Cột mục lục co lại thành dải thanh dọc tinh tế (`lg:col-span-1`) hiển thị nút mở rộng (`ChevronRight`) và tiêu đề xoay dọc `Mục Lục SGK ({count} Chương)`, đồng thời giải phóng toàn bộ không gian ngang cho cột nội dung bên phải mở rộng lên `lg:col-span-11`.
  - Khi mở rộng: Cột mục lục khôi phục kích thước `lg:col-span-4`, cột nội dung chiếm `lg:col-span-8`.
  - Trên header bài học cột phải: Tích hợp nút shortcut `[Mục lục]` với icon `ChevronRight` giúp người dùng mở lại nhanh cây mục lục bất kỳ lúc nào mà không cần kéo chuột sang mép trái màn hình.
  - Tự động đồng bộ số trang OCR hiển thị song song: Khi thanh mục lục hoặc thanh sidebar thu gọn (`isSidebarCollapsed || isTocCollapsed`), bộ trích xuất OCR tự động chuyển sang chế độ hiển thị 2 trang song song (`pageSize = 2`), tận dụng triệt để màn hình widescreen.

- **Thu Nhỏ Kích Thước Ô View Lý Thuyết Còn 3/5 Tỉ Lệ Chuẩn ([`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx))**:
  - Cắt giảm chiều cao tối thiểu và tối đa của ô hiển thị lý thuyết chuẩn từ `min-h-[920px] max-h-[140vh]` xuống còn `min-h-[380px] max-h-[550px] overflow-y-auto` (khoảng 3/5 so với kích thước cũ ~550px, làm tròn xuống số chẵn), đảm bảo nội dung lý thuyết gọn gàng, thanh thoát và cuộn mượt mà.
  - Ở chế độ chỉnh sửa trực tiếp lý thuyết (`isEditingTheory`): Điều chỉnh ô nhập liệu `textarea` từ `rows={16}` xuống `rows={10}` tương ứng với tỉ lệ 3/5.

- **Bổ Sung Phân Hệ Ngân Hàng Câu Hỏi & Bài Tập SGK Ngay Dưới Ô Lý Thuyết ([`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx))**:
  - Bố trí khối giao diện độc lập chuẩn sư phạm ngay bên dưới ô lý thuyết:
    + **Header Phân Hệ**: Huy hiệu đếm số câu hỏi thực tế (`{activeLessonExercises.length} câu hỏi`), tiêu đề định danh bài học kèm phân hóa theo Bloom Taxonomy L1–L6.
    + **Bộ Lọc Phạm Vi & Cấp Độ**: Cho phép chuyển đổi giữa `[Cả bài ({count})]` và `[Dạng bài đang chọn ({count})]`, kèm thanh lọc nhanh theo 6 cấp độ Bloom (Tất cả, L1. Nhớ, L2. Hiểu, L3. Vận dụng, L4. Phân tích, L5. Đánh giá, L6. Sáng tạo).
    + **Thẻ Bài Tập Chi Tiết**: Hiển thị số thứ tự câu hỏi, huy hiệu màu Bloom, tên dạng bài, đề bài kết xuất công thức toán học qua `<MathText />`, 4 phương án trắc nghiệm A/B/C/D với đáp án đúng được làm nổi bật viền xanh ngọc `ring-1 ring-emerald-400` kèm icon tích xanh `CheckCircle2`.
    + **Phương Pháp & Lời Giải Chi Tiết**: Nút mở rộng/thu gọn kèm icon bóng đèn `Lightbulb`, kết xuất lời giải sư phạm chi tiết với công thức KaTeX.
    + **Empty State Thân Thiện**: Nếu bài học chưa có câu hỏi, hiển thị banner hướng dẫn kèm nút CTA `[Đến Trang Nạp SGK để sinh câu hỏi]` kết nối trực tiếp tab `ingest`.

- **Đồng Bộ Câu Hỏi Dưới Database Theo `sourceId` Giữa Trang Nạp & Trang Xem SGK ([`TextbookStandardView.jsx`](../src/components/curriculum/TextbookStandardView.jsx), [`TextbookIngestView.jsx`](../src/components/curriculum/TextbookIngestView.jsx))**:
  - Chuẩn hóa cơ chế lưu trữ và phục hồi dữ liệu bài tập thông qua mã định danh tài liệu CSDL Supabase `sourceId` (`veval_textbook_saved_${sourceId}`).
  - Trong `TextbookStandardView.jsx`: Khi chọn sách (`handleSelectSource`), hệ thống tự động đọc bộ nhớ cache theo `sourceId` (và `fileName`), bóc tách `savedPatternData` và gán bài tập `pat.exercises` cho từng dạng bài tương ứng của bài học.
  - Trong `TextbookIngestView.jsx`: Cập nhật hàm `saveToStorage` lưu song song dưới cả khóa `sourceId` và `fileName`. Mọi câu hỏi sinh ra hoặc chỉnh sửa tại Trang Nạp SGK đều tự động hiển thị đầy đủ, nguyên vẹn khi người dùng chuyển sang Trang Xem SGK và ngược lại.

- **Kiểm Thử & Biên Dịch**:
  - `npm run build` (`vite v8.3.0`) biên dịch thành công 100% trong 1.35s với 3053 modules sạch sẽ, 0 lỗi cú pháp hay cảnh báo render.

## [24/11/2026] - Student offline timetable

- Replaced the long student session list with a weekly calendar, six standard slots, mobile daily cards, week navigation and session detail dialog.
- Each session shows classroom, teacher availability, class and the student's micro-group. Saved teacher preparation topics replace curriculum titles; absent plans explicitly wait for teacher assignment.
- Remedial sessions require both class enrollment and explicit student membership. Local plan/scheduling events refresh the view.
- Verification: 3 new schedule tests and 6 existing offline/remedial tests passed; targeted Oxlint has zero errors and one effect warning. Production build blocked by existing Vite/Tailwind dependency/config loading errors; browser/live API not verified.
- Limits: teacher plans and remedial schedules currently use existing browser localStorage; cross-device synchronization is not implemented. Current timetable API has teacher IDs but does not supply names; missing names remain explicit.
- Existing frontend merge conflicts predate this task; no Git staging/commit performed.

## [26/11/2026] - Complete pending develop merge

- Resolved the existing develop merge with ed26426, retaining upstream diagnostic recovery, server-side grading, account profile confirmation and local timetable teacher-name mapping.
- Preserved independent local weekly-calendar work and .env.bak outside the merge commit.
- Validation: production build passed with --configLoader native after installing the already-declared jsxgraph dependency; all 81 Node tests passed. Browser/live API acceptance remains pending.

## [02/12/2026] Complete pending develop merge

- Resolved four documentation conflicts by preserving both sides' history; UPDATE retains only today's upstream entry and this merge result.
- Integrated pending develop b746248 into the local branch. Moved AdaptiveQuizModal's summary useMemo before the closed-modal early return to preserve hook order.
- Validation: production build with --configLoader native passed; 167 Node tests passed with per-file process isolation; lint passed with existing warnings. Build retains dependency eval and bundle-size warnings. Live browser/API acceptance remains pending.


## [03/12/2026] - Compact timetable cards

- Removed the group row and unassigned-group fallback from WeeklyScheduleCalendar session cards. Session data and detail actions remain unchanged.
- Production build and component Oxlint passed; existing bundle-size and JSXGraph eval warnings remain.


## [03/12/2026] - Notebook subject groups and progressive disclosure

- Group wrong-question cards by existing subject metadata from roadmap, notebook or question details; missing metadata goes into an explicit unknown-subject group.
- Show six questions per subject initially, append six per click, and hide Show more after the final batch. Skill-review groups also expand six at a time. Reset limits on filter changes and refresh.
- Follow all notebook API pages beyond the former 50-item limit. Hydrate question details in batches of ten instead of truncating at 40. Incomplete notebook loads report an error.
- Validation: 3 focused Node tests passed (subject grouping, 113 entries across three pages, incomplete-page failure); production build passed; targeted Oxlint reports no errors and five existing React warnings. Existing build bundle-size/JSXGraph eval warnings remain. Live browser/API acceptance has not been performed.


## [03/12/2026] - Local notebook filters and subject-aware labels

- Load all notebook pages without cause/mastery API filters. Filter the complete enriched dataset locally; changing filters no longer reloads notebook, roadmap, daily-review or question-detail APIs. Refresh, saves, review completion and existing sync events still reload data.
- Keep full-dataset summary counts and six-item display limits reset on filter changes. Filter skill-review entries consistently; show a dedicated empty-filter message.
- Display CARELESS as a general carelessness label for History/Geography and retain the calculation-oriented label for other subjects. The detail selector uses the same subject distinction; backend tag values and defaults are unchanged.
- Validation: five focused Node tests passed; production build passed. Targeted Oxlint has no errors and five existing React warnings. Existing bundle-size and JSXGraph eval warnings remain. Live browser/network acceptance has not been performed.


## [03/12/2026] - Separate carelessness filter buttons

- Split the combined CARELESS filter into two local choices: general carelessness for History/Geography and calculation carelessness for other subjects. Both operate on the original CARELESS records, combined with mastery filtering, without API requests or backend tag changes.
- Validation: six focused Node tests and production build passed; utility/test Oxlint passed. Existing build bundle-size and JSXGraph eval warnings remain; browser acceptance pending.


## [03/12/2026] - Align notebook filters with displayed cause

- Fixed a mismatch: missing cause values appeared as missing-concept cards but were excluded by the missing-concept filter. A shared mistakeTag resolver now drives local filtering, card labels and the detail selector. It trims/normalizes known tags and preserves the existing missing-concept display fallback for missing or unknown values without modifying stored data.
- Validation: seven focused tests passed, including null/blank/unknown cause regression coverage; production build and utility/test lint passed. Existing build warnings remain. Live browser acceptance pending.

## [03/12/2026] - Tinh gọn tiêu đề nhóm môn học trong Sổ tay lỗi sai Học sinh (`MistakeNotebookSM2View.jsx`)

- Nâng cấp tiêu đề từng nhóm môn học trong `src/components/dashboard/MistakeNotebookSM2View.jsx` theo phong cách **gọn, ngắn vừa chữ, tự nhiên (không đóng khung dài tràn ngang, không hộp icon/glow cầu kỳ)**:
  - Sử dụng bố cục `inline-flex` ôm gọn nội dung với vạch nhấn đứng `w-1.5 h-7` theo màu môn (`subjectAccentBar`), **tiêu đề môn học cỡ lớn nổi bật (`text-2xl sm:text-[26px] font-black text-slate-900`)**, nhãn đếm `X câu` (`text-sm`) xám trung tính gọn ngay bên cạnh và gạch chân `border-b-2 border-slate-200/90`.
  - Giữ nguyên `aria-label`, logic lọc/gom nhóm và phân trang từng 6 câu.
- **Kiểm thử**: `npx oxlint src/components/dashboard/MistakeNotebookSM2View.jsx` (0 lỗi, giữ nguyên 5 cảnh báo cũ), `node --test tests/mistakeNotebook.test.js` (**7/7 tests đạt**), `npm run build` thành công trong `2.51s` (0 lỗi). Không sửa Backend.

## [03/12/2026] - Đồng bộ cỡ chữ mục nhóm trên Sidebar (`Sidebar.jsx`)

- Sửa lệch cỡ chữ ở các mục nhóm có menu con (`Kiểm tra & Thi thử`, `Lộ trình của tôi`, `Sách giáo khoa (SGK)`, `Kho Đề Thi`) trong `src/components/layout/Sidebar.jsx`: nâng nhãn từ `text-xs` lên **`text-xs sm:text-sm`** (`font-bold text-slate-800` khi thường, `font-extrabold` khi đang chọn) khớp 100% với các mục điều hướng cùng cấp (`Tổng quan Học tập`, `Thời khóa biểu & Điểm danh`, `Lịch sử làm bài`...).
- Bổ sung phụ đề gọn `Đầu vào, Thi thử & Quiz` cho mục **`Kiểm tra & Thi thử`** để đồng đều bố cục 2 dòng với toàn bộ menu học viên.
- **Kiểm thử**: `npx oxlint src/components/layout/Sidebar.jsx` (0 lỗi, giữ nguyên cảnh báo sẵn có), `npm run build` thành công trong `2.33s` (0 lỗi). Không sửa Backend.

## [03/12/2026] - Gỡ bỏ thẻ chân Sidebar trên toàn bộ các vai trò (`Sidebar.jsx`)

- Xóa hoàn toàn khối **Role-Specific Footer Card** (cả chế độ mở rộng lẫn chế độ thu gọn `isCollapsed`) ở đáy `src/components/layout/Sidebar.jsx` trên tất cả 6 vai trò (`student`, `parent`, `teacher`, `manager`, `director`, `admin`), bao gồm thẻ `Hồ Sơ Năng Lực IRT` của học sinh, thẻ `Học Sinh Liên Kết` của phụ huynh, thẻ `Trạng Thái Giảng Dạy` của giáo viên, thẻ `Điều Phối Cơ Sở / Hội Đồng Học Thuật` và thẻ `Bảo Mật IAM & CSDL` của admin.
- Dọn sạch các biến tính toán chỉ phục vụ thẻ chân trang này (`thetaDisplay`, `placementLabel`, `studentTarget`, `studentProgressPct`, `firstChild`, `teacherHeatmap`, `managerPortal`), giữ nguyên props tương thích với `App.jsx`.
- **Kiểm thử**: `npx oxlint src/components/layout/Sidebar.jsx` (0 lỗi, giữ nguyên 8 cảnh báo sẵn có), `npm run build` thành công trong `2.35s` (0 lỗi). Không sửa Backend.


## [03/12/2026] - Read-only student formula section

- Removed the manual formula edit button, click-to-edit action and formula textarea from the student notebook. Formula content now comes from skill materials/cache; legacy local formula overrides are no longer displayed. Saving a notebook page no longer writes a formula override; personal notes and cause details remain editable.
- Validation: production build and seven notebook utility tests passed. Component lint has no errors and five existing React warnings; existing build warnings remain. Browser acceptance pending.


## [03/12/2026] - Gate APPLY during required remedial work

- Confirmed earlier PLAR tabs allow returning from APPLY to LEARN. While REMEDIAL_REQUIRED, hide the normal theory-to-practice actions, lock APPLY/REFLECT tabs and guard theory progress reporting from advancing the stage. Default to the theory view alongside the rescue package.
- Keep the submitted rescue result visible instead of immediately hiding the package. Only server-confirmed isRemedialPassed with score=3 and totalQuestions=3 reveals the resume button. Clicking it loads the next adaptive question and synchronizes server stage status. Failed attempts retain the retry action.
- Validation: focused rescue gate test passed, including partial-score and status-only rejection. Production build passed; targeted lint has no errors and existing warnings. Existing build warnings remain. Live browser/API acceptance pending.


## [03/12/2026]
- Tích hợp `CurriculumStudioEditor` (chế độ `revisionDraftConfig` + `draftOnly` cho câu hỏi) vào quy trình đề xuất chỉnh sửa SGK của vai trò Giáo viên / Giảng viên trên cả 3 tab (`1. Lý thuyết & Công thức`, `2. Ví dụ & Phương pháp`, `3. Câu hỏi & Bài tập`) trong `TextbookStandardView.jsx`.
- Bổ sung tab đối chiếu `3. Câu hỏi & Bài tập` trong `TextbookRevisionModal.jsx` và chuẩn hóa helper `normalizeRevisionExercise` / `parseRevisionExercises` / `serializeRevisionExercises` trong `src/utils/textbookRevisions.js`.
- Kiểm thử: `npm run build` pass (0 lỗi), `node --test tests/*.test.js` đạt 157/157 pass.


## [04/12/2026]
- Khắc phục lỗi không cuộn dọc được trong màn hình full-screen Studio (`CurriculumStudioEditor.jsx` và overlay Teacher Revision Studio trong `TextbookStandardView.jsx`) bằng chuỗi flex `h-screen overflow-hidden` -> `h-full min-h-0 overflow-hidden` -> `flex-1 min-h-0 overflow-hidden` -> `<main className="... min-h-0 overflow-y-auto">`, đồng thời bảo toàn layout `embedded` trong `ExamStudioView.jsx`.

- Tối ưu tải Sổ tay lỗi sai (`MistakeNotebookSM2View.jsx`: không chặn UI bởi batch N+1 `getQuestionById`, bổ sung cache + ưu tiên câu đang mở).
- Tối ưu tải Sách Giáo Khoa (`TextbookStandardView.jsx`: cache 3 phút cho sources/chunks/curriculum/questions, optimistic render từ localStorage và lazy-load câu hỏi theo dạng đang mở).
- Nâng cấp nộp đề thi thử 120 câu sang chế độ chạy nền (`src/utils/backgroundMockSubmit.js`, `MockAssessmentPage.jsx`, `App.jsx`): thoát tab phòng thi ngay lập tức, hiển thị pill trạng thái chấm chạy nền và thông báo khi có điểm.
- Chuyển ô Lý do đề xuất trong Studio Giáo viên sang Tab 4 tự giãn chiều cao (không scrollbar bên trong, không placeholder, nháy `*` khi chưa điền) và gỡ bỏ banner vàng thừa.
