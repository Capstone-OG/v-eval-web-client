# [03/12/2026]

- Tinh gọn & phóng to tiêu đề nhóm môn học trong **Sổ tay lỗi sai Học sinh** (`src/components/dashboard/MistakeNotebookSM2View.jsx`):
  - Tiêu đề `inline-flex` ngắn gọn ôm vừa chữ (bỏ khung hộp dài tràn ngang, bỏ icon hộp & hiệu ứng màu mè), vạch nhấn `w-1.5 h-7` theo màu môn (`subjectAccentBar`), chữ lớn nổi bật (`text-2xl sm:text-[26px] font-black`), nhãn `X câu` (`text-sm`) gọn ngay cạnh và đường gạch chân.
- Giữ trọn bộ cập nhật Sổ tay lỗi sai & Thời khóa biểu trong ngày (nhóm theo môn, nạp đầy đủ trang API, lọc cục bộ theo nguyên nhân/trạng thái, đồng bộ nhãn `Bất cẩn` / `Tính ẩu` và chuẩn hóa nguyên nhân lỗi).
- Kiểm thử: `oxlint` 0 lỗi (5 cảnh báo sẵn có), `node --test tests/mistakeNotebook.test.js` đạt **7/7**, `npm run build` thành công (`2.51s`). Không sửa Backend.
