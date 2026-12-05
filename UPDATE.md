# UPDATE LOG - V-EVAL WEB CLIENT

## [05/12/2026] - Hoàn Thiện Core Flow 6 (Ưu Tiên 1 & Ưu Tiên 2): Giao Diện `95% SEM`, Toa `0/1 Knapsack`, Chỉ Số Định Lượng Cảnh Báo & Họp 3 Bên

- **Toa Bù Điểm `0/1 Knapsack`, Quỹ Giờ Ôn & Sửa Crash Modal Ôn Tập ([prescriptionEligibility.js](./src/utils/prescriptionEligibility.js), [ScorePredictionPanel.jsx](./src/components/dashboard/ScorePredictionPanel.jsx), [PrescriptionPracticeModal.jsx](./src/components/modals/PrescriptionPracticeModal.jsx), [practiceService.js](./src/services/practiceService.js))**:
  - Gỡ điều kiện khóa `100%` lộ trình, thêm bộ chọn `Quỹ giờ ôn` (`3.0h .. 10.0h`), nhãn `Khoảng tin cậy 95% SEM`, bỏ `GENERIC_TOPIC_FALLBACKS` / mặc định `845/920`, và sửa `ReferenceError: prescriptionItem is not defined` thành `prescription` trong `PrescriptionPracticeModal.jsx`.
- **Hiển Thị Chỉ Số Định Lượng Thật, Bàn Giao Cấp 3 & Họp 3 Bên ([EarlyWarningsMentorPanel.jsx](./src/components/dashboard/EarlyWarningsMentorPanel.jsx), [ParentEarlyWarningsAndTeacherView.jsx](./src/components/dashboard/ParentEarlyWarningsAndTeacherView.jsx), [practiceService.js](./src/services/practiceService.js))**:
  - Gỡ `localStorage` bàn giao, nối `/escalate` & chọn `OFFLINE`/`ONLINE`, sửa nút xác nhận Phụ huynh gọi `/confirm-counseling` thật.
  - Bổ sung trên `EarlyWarningsMentorPanel.jsx` các badge dữ liệu thật: `Học 7 ngày` (`weeklyStudyHours/committedStudyHours` + `studyCommitmentPct%`), `Chuyên cần` (`attendanceRate%`), `Cờ thi thử` (`flaggedSubmissionsCount` bài vi phạm khi `> 0`) và mẫu ghi chú định hướng Toa Knapsack.
- **Kiểm Thử**: Cập nhật [prescriptionEligibility.test.js](./tests/prescriptionEligibility.test.js) & [practiceService.flow6.test.js](./tests/practiceService.flow6.test.js); `node --test tests/*.test.js` đạt **173/173 pass** (`0` fail); `npx oxlint` **0 errors**; `npm run build` hoàn tất trong **1.91s**.
