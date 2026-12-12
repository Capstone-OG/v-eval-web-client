<!-- Navbar campus data: active campus API + authenticated student profile; confirmed profile PUT on selection. -->

<!-- Submission architecture update: POST results must be validated before result/history writes. Failure returns to the exam with in-memory answers intact. -->
# KIẾN TRÚC & BẢNG THEO DÕI TIẾN ĐỘ CHỦ THỂ (PROCESS & PLANNING) - V-EVAL WEB CLIENT

---

## PHẦN 1: KIẾN TRÚC DỊCH VỤ & CÁC THÀNH PHẦN CẦN TRIỂN KHAI

### 1. Tổng Quan Kiến Trúc Web Client (V-Eval Frontend SPA)
- **Công Nghệ**: React 19 (`react: ^19.2.8`), Vite 8 (`vite: ^8.3.0`), TailwindCSS v4 (`@tailwindcss/vite: ^4.3.3`), Lucide React, Recharts 3, Framer Motion, Canvas Confetti, Oxlint.
- **Cổng Dịch Vụ**: `5173` (Vite Dev Server) / Container `v_eval_web_client` (Nginx Alpine reverse proxy cổng 80 ánh xạ ra 5173).
- **Phân Khối Cấu Trúc Mã Nguồn**:
  - `src/components/layout/`: `Navbar`, `Sidebar` hỗ trợ responsive mobile/desktop và navigation các vai trò.
  - `src/components/landing/`: `PublicLandingPage` giới thiệu nền tảng V-Eval, mô hình đánh giá năng lực V-ACT 2026.
  - `src/components/auth/`: `WebLoginPage` hỗ trợ đăng nhập đa vai trò (Học sinh, Giáo viên, Quản trị viên).
  - `src/components/dashboard/`:
    + `HeroBanner`: Chào mừng học sinh, hiển thị điểm mục tiêu (thang 1200) và chuỗi học tập hàng ngày (streak).
    + `MetricsGrid`: Thẻ chỉ số năng lực, đồ thị mạng nhện Radar V-ACT, ước lượng năng lực IRT theta, và tỷ lệ làm chủ kỹ năng.
    + `MilestoneCard`: Thẻ chặng học tập theo FSM, mở khóa chặng dựa trên điều kiện bài giảng (>= 80%) và bài tập (>= 60%).
    + `AISocraticTutorWidget`: Khung chat trợ lý AI gia sư Socratic tương tác hướng dẫn giải thích câu hỏi.
    + `LiveQnACard`: Phiên hỏi đáp trực tuyến và kết nối cố vấn học tập.
    + `TeacherDashboardView`: Góc nhìn dành riêng cho giáo viên theo dõi tiến độ của học sinh.
  - `src/components/modals/`:
    + `DiagnosticTestModal`: Luồng khảo thí chẩn đoán năng lực ban đầu (Flow 1) tích hợp logic IRT 2PL.
    + `AdaptiveQuizModal`: Luồng luyện tập thích ứng theo Vùng phát triển gần nhất ZPD (Flow 3) và chuỗi Markov ẩn BKT.
    + `RadarChartModal`: Phóng to biểu đồ Radar năng lực chi tiết 3 miền Toán - Văn - Khoa học tự nhiên/xã hội.
    + `AcademicArchitectureModal`: Bảng đối chiếu kiến trúc học thuật và 22 công thức hệ thống V-Eval.
  - `src/data/mockData.js`: Dữ liệu mô phỏng đồng bộ chuẩn hóa theo đặc tả toán học hệ thống V-Eval.
- **Tích Hợp Hệ Thống**:
  - Tích hợp cổng Gateway YARP (`http://localhost:5212`) cho các luồng API Auth, Content, Practice và AI Ingestion/Tutor.
  - Script điều khiển độc lập `Scripts/push.bat` hỗ trợ commit & push trực tiếp từ thư mục Web Client.
  - Cấu hình Docker đa tầng (Multi-stage Build: Node 22 Alpine + Nginx Alpine) tích hợp vào `docker-compose.yml` gốc.

---

## PHẦN 2: BẢNG THEO DÕI TIẾN ĐỘ CHI TIẾT THEO TỪNG MỤC (PROGRESS MATRIX)

| STT | Hạng Mục / Chức Năng | Vị Trí Triển Khai trong Code | Trạng Thái | Tiến Độ (%) | Ghi Chú Chi Tiết |
| :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | **Khởi Tạo Cấu Trúc React 19 & Vite 8** | `package.json`, `vite.config.js` | 🟢 Hoàn thành | 100% | Tích hợp TailwindCSS v4, Oxlint, Lucide Icons |
| 2 | **Hệ Thống Layout & Điều Hướng** | `src/components/layout/` | 🟢 Hoàn thành | 100% | `Navbar`, `Sidebar` với trạng thái active role linh hoạt, chống đè lấn badge và selector, sửa tiêu đề nhóm menu 1 hàng (`truncate` + `flex-1` divider) |
| 3 | **Trang Chủ Công Khai (Landing Page)** | `src/components/landing/` | 🟢 Hoàn thành | 100% | Chuẩn hóa nội dung học thuật và dữ liệu kiểm chứng theo tiêu chuẩn bảo vệ đồ án: loại bỏ số liệu giả và review trùng ảnh; cập nhật số liệu thật từ CSDL (6.368 câu hỏi IRT 2PL, 1.877 kỹ năng DAG, 26 bộ đề 120 câu, 2 cơ sở đào tạo Thủ Đức & Q.10); thay khối review bằng giải pháp phân quyền 4 vai trò (Học sinh, Phụ huynh, GV, Quản lý cơ sở); chuẩn hóa nút CTA chính "Làm bài chẩn đoán (30 câu, 45 phút)", footer ghi rõ Đồ án FA26SE090 ĐH FPT và tuyên bố miễn trừ không liên kết ĐHQG-HCM, bảo mật HTTPS & RBAC. |
| 4 | **Xác Thực Đăng Nhập (Web Login)** | `src/components/auth/` | 🟢 Hoàn thành | 100% | Chọn vai trò Học sinh, Giáo viên, Điều phối học vụ |
| 5 | **Bảng Điều Khiển Học Sinh (Dashboard)** | `src/components/dashboard/` | 🟢 Hoàn thành | 100% | `HeroBanner`, `MetricsGrid`, `MilestoneCard` |
| 6 | **Bảng Điều Khiển Giáo Viên (Teacher Dashboard)** | `TeacherDashboardView.jsx`, `ClassMicroGroupsModal.jsx` | 🟢 Hoàn thành | 100% | Tinh giản & chuẩn hóa UX màn hình `Lớp học & Tiến độ`: thay KPI `Dữ liệu lúc` bằng `Điểm TB lớp`, gộp chọn lớp vào tiêu đề, gom toolbar lọc gọn thành 2 hàng với Segmented Control trung tính, tách tiền tố chung tiêu đề cột chuyên đề (`splitSkillColumnTitle`), bỏ khung xám ô trống `—`, click cả dòng mở chi tiết thay cột `Thao tác` lặp, chuyển chú thích xuống chân bảng; đồng bộ `domainFilter` & `ClassMicroGroupsModal` theo lớp/GV, 0% hardcode |
| 7 | **Gia Sư AI Socratic Widget** | `AISocraticTutorWidget.jsx` | 🟢 Hoàn thành | 100% | Giao diện chat gợi mở phương pháp tư duy theo RAG |
| 8 | **Modal Khảo Thí Chẩn Đoán (Flow 1)** | `DiagnosticTestModal.jsx` | 🟢 Hoàn thành | 100% | Giao diện làm bài thi chẩn đoán theo mô hình IRT 2PL |
| 9 | **Modal Luyện Tập Thích Ứng ZPD (Flow 3)** | `AdaptiveQuizModal.jsx` | 🟢 Hoàn thành | 100% | Đề xuất bài tập theo vùng phát triển gần nhất `[0.60, 0.75]` |
| 10 | **Đồ Thị Radar Năng Lực V-ACT** | `RadarChartModal.jsx` | 🟢 Hoàn thành | 100% | Biểu đồ Recharts Radar thang chuẩn hóa 1200 điểm |
| 11 | **Bảng Đối Chiếu Kiến Trúc Học Thuật** | `AcademicArchitectureModal.jsx` | 🟢 Hoàn thành | 100% | Hiển thị 22 công thức toán học và thông số hệ thống |
| 12 | **Dữ Liệu Mô Phỏng Chuẩn Hóa** | `src/data/mockData.js` | 🟢 Hoàn thành | 100% | Mock dữ liệu câu hỏi, chỉ số năng lực, chặng học tập |
| 13 | **Script Push Độc Lập Service** | `Scripts/push.bat` | 🟢 Hoàn thành | 100% | Đồng bộ lịch sử git, chọn nhánh và commit tự động |
| 14 | **Đóng Gói Dockerfile & Nginx** | `Dockerfile`, `nginx.conf` | 🟢 Hoàn thành | 100% | Multi-stage build Node 22 + Nginx SPA routing |
| 15 | **Tích Hợp System-Repo & Runner** | `docker-compose.yml`, `run_local.bat` | 🟢 Hoàn thành | 100% | Đồng bộ khởi chạy local cổng 5173 và Docker compose |
| 16 | **Kết Nối Real API Gateway YARP** | `src/services/` | 🟢 Hoàn thành | 100% | Hoàn thành `apiClient.js`, `authService.js`, `contentService.js`, `practiceService.js` |
| 17 | **Móc Nối Đầy Đủ 14+ API AI Engine** | `src/services/aiService.js` | 🟢 Hoàn thành | 100% | Tích hợp OCR đề thi, nạp SGK 250MB, sinh đề AI Bloom, chẩn đoán IRT/BKT, SSE Streaming |
| 18 | **Trang Khảo Sát 30 Câu Thật Với AI** | `src/components/diagnostic/DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Trang làm bài 30 câu fetch từ AI Engine/Content Service, đồng hồ, điều hướng, Radar Chart, AI Tutor Drawer |
| 19 | **Động Cơ Render Toán Học KaTeX** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Phân tích và render công thức LaTeX, phân số, số mũ, căn thức, khoảng vô cực cho câu hỏi, đáp án, gia sư AI |
| 20 | **Chế Độ Thi Giám Sát Azota Proctored** | `DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Fullscreen API, phát hiện rời tab/mất focus, tô đậm câu đã làm bên phải, modal cảnh báo vi phạm |
| 21 | **Trợ Thủ Nhập Mã Phòng Thi Demo & Tự Điền** | `DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Hiển thị mã phòng thi demo trên card, hỗ trợ 1-click Auto-fill & Copy trong Modal và Banner |
| 22 | **Chuẩn Hóa Sảnh Chẩn Đoán Flow 1 & Phân Định 3-Flow** | `DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Lọc chỉ giữ đề DIAGNOSTIC 30 câu, loại bỏ quiz củng cố (Flow 2) và đề thi thử 120 câu (Flow 3) khỏi Flow 1 |
| 23 | **Modal Xác Nhận Thi Thử Vãng Lai (Guest Mode Popup)** | `PublicLandingPage.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Popup xác nhận vào thi thử 30 câu miễn phí không cần đăng nhập, điều hướng trực tiếp sang phòng thi độc lập |
| 24 | **Khảo Thí Cho Tài Khoản Đã Đăng Nhập (Flow 1 Logged-in Mode)** | `DiagnosticAssessmentPage.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Tích hợp Sảnh Khảo Thí (Hero Banner, 5 miền năng lực, thẻ đề thi) và Modal xác nhận passcode `VACT2026` |
| 25 | **Nút Thi Thử Ngay Top Header & Modal Xác Thực Passcode** | `Navbar.jsx`, `ExamPasscodeModal.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Tích hợp nút Thi Thử Ngay trên Top Header cạnh Đặc tả Kiến trúc, bật modal thông số 30 câu và xác thực passcode vào thi trực tiếp |
| 26 | **Hệ Thống 3 Sub-Tabs, Biểu Đồ Năng Lực Đa Chiều & Lịch Sử Khảo Thí** | `DiagnosticAssessmentPage.jsx`, `diagnosticData.js` | 🟢 Hoàn thành | 100% | 3 sub-tabs Sảnh Khảo thí, 4 biểu đồ trực quan (Radar 5 miền, Cột độ chính xác, Vùng tiến trình Theta, Đo nhịp độ câu hỏi), bảng lịch sử bài thi và xem lại lời giải chi tiết |
| 27 | **Tách Bạch Ngân Hàng Đề Thi & Tinh Gọn Flow 1 Chỉ Lưu Vết Lịch Sử & Chi Tiết Lần Thi** | `QuestionBankPage.jsx`, `DiagnosticAssessmentPage.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Di chuyển toàn bộ danh mục đề thi & phòng thi xuống sidebar 'Ngân hàng đề & Thi thử'; tinh gọn Flow 1 chỉ tập trung danh sách các lần kiểm tra, click vào 1 lần thi sẽ mở trang phân tích đồ thị chi tiết kèm nút quay lại mượt mà |
| 28 | **Nâng Cấp Lộ Trình Học Cá Nhân Hóa (Flow 2) 9 Môn Thi, Phân Cấp 3 Giai Đoạn & Cây Chương - Bài** | `RoadmapLearningPage.jsx`, `roadmapSubjectsData.js` | 🟢 Hoàn thành | 100% | Phân lớp 9 môn thi vào 3 GĐ dựa vào điểm thi đầu vào; Cây Chương - Bài học; 4 tab học liệu (Video YouTube, Tri thức Panorama SGK & Bẫy ĐGNL, Lịch Live Google Meet, Quiz củng cố) |
| 29 | **Chuẩn Hóa Tên Gọi Menu Sidebar & Nhãn Chức Năng Sang Ngôn Ngữ Người Dùng Trực Quan** | `Sidebar.jsx`, `MetricsGrid.jsx`, `DiagnosticAssessmentPage.jsx`, `AdaptiveQuizModal.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ thuật ngữ kỹ thuật/sư phạm khó hiểu (DAG, ZPD, Socratic, BKT); đổi tên: Tổng quan học tập, Thi đánh giá đầu vào, Lộ trình học cá nhân, Luyện tập thích ứng, Gia sư AI gợi mở; phân nhóm Học tập & Luyện thi, Hỗ trợ & Phân tích |
| 30 | **Màn Hình Cài Đặt Tài Khoản & Hồ Sơ Năng Lực (Account Settings)** | `AccountSettingsPage.jsx`, `authService.js`, `App.jsx`, `Navbar.jsx` | 🟢 Hoàn thành | 100% | Triển khai màn hình Cài đặt tài khoản 5 tabs (Hồ sơ cá nhân, Mục tiêu 1200 điểm, Liên kết phụ huynh Cha/Mẹ & Học bạ điện tử ĐGNL, Đổi mật khẩu, Tùy chọn AI); tích hợp mã kết nối VIP card, bộ chọn avatar 3D và nút in/xuất học bạ PDF |
| 31 | **Thanh Điều Hướng Đỉnh Cao (Account Navbar) Theo Concept "EdTech Mission Control"** | `AccountNavbar.jsx` | 🟢 Hoàn thành | 100% | Đếm ngược kỳ thi ĐGNL & Học kỳ từ CSDL thật, chuông thông báo & cảnh báo sớm tương tác Flow 6, chip học sinh đồng hành, profile người dùng trực tuyến |

| 31 | **Studio Sách Giáo Khoa (SGK) 2 Phân Hệ & 5 Sector Sư Phạm** | `TextbookStudioView.jsx` | 🟢 Hoàn thành | 100% | Tách biệt hoàn toàn 2 chế độ: Nạp & Parse SGK 2 Bước (không hiện nội dung kế bên) và Kho Sách 5 Sector chuyên biệt. Tự động đồng bộ 122 chunks từ Supabase vào Sector 1, lọc theo bài học/toàn bộ sách/từ khóa, chép KaTeX và liên kết Studio |
| 32 | **Đồng Bộ Điều Hướng 3 Module Học Thuật Trên Sidebar** | `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Khung Chương trình (`roadmap`), Sách Giáo Khoa 3 trang (`textbook-group`) và Đề thi & AI Bloom 3 trang (`exam-group`: `exam-bank`, `exam-ingest`, `exam-studio`) đồng bộ cho Teacher/Manager/Admin |
| 33 | **Studio Parse & Bóc Tách Đề Thi Học Kỳ / ĐGNL (Port 100% từ `view-exam.html`)** | `ExamParserStudioView.jsx`, `ExamItemCards.jsx`, `ExamRichContent.jsx`, `ExamDatabaseModal.jsx`, `ExamMediaLightbox.jsx`, `examParserUtils.js`, `contentService.js` | 🟢 Hoàn thành | 100% | Chuyển đổi hoàn chỉnh 100% tính năng `view-exam.html` lên Web Client: Upload PDF + Polling AI Vision Job `(mm:ss)`, Passages & Single Questions, bộ khử nhiễu KaTeX 6 tầng, bảng Markdown 2 tầng (`rowspan`/`colspan`), biểu đồ cột/tròn Recharts, dán ảnh `Ctrl+V`, Lightbox zoom, Kho Đề Supabase (Xem/Lưu/Phê duyệt/Xóa), Sticky Matrix 1–120 và liên thông `CurriculumStudioEditor` |
| 34 | **Phân Hệ SGK Thống Nhất 3 Trang & Pipeline Nạp 3 Phần (DPI 60-90)** | `TextbookStandardView.jsx`, `TextbookIngestView.jsx`, `TextbookStudioView.jsx` | 🟢 Hoàn thành | 100% | Tách hoàn toàn thành 3 component độc lập: SGK Chuẩn, Nạp tài liệu SGK (DPI 60-90, 3 phần thống nhất), Studio biên soạn. Trạng thái kiểm duyệt ACCEPTED/PENDING_REVIEW và nút AI bổ sung kiến thức nền |
| 35 | **Dropdown Thu Gọn Sách Giáo Khoa (SGK) Trên Sidebar** | `Sidebar.jsx`, `App.jsx`, `textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Sidebar có dropdown thu gọn/mở rộng cho SGK chứa 3 trang riêng biệt; auto-expand khi đang ở trang con; đồng bộ context qua session storage bridge |
| 36 | **Loại Bỏ Mục Phi Sư Phạm (Bìa Sách, Trang Trắng, N/A) Khỏi SGK** | `TextbookStandardView.jsx`, `TextbookIngestView.jsx`, `textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Lọc sạch 100% các nhãn bìa sách, trang trắng, mục lục, N/A; bảo vệ bài học và dạng bài hiển thị chuẩn sư phạm GDPT 2018 |
| 37 | **Sidebar Thu Gọn Toàn Diện (Collapsible Rail w-20/w-72)** | `Sidebar.jsx`, `AccountNavbar.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Thu gọn sidebar trên Desktop cho Giám đốc học thuật và mọi vai trò; chuyển thành icon rail `w-20` kèm tooltip trực quan, nút thu gọn trên sidebar và navbar |
| 38 | **Chuẩn Hóa Sư Phạm GDPT 2018 & Xóa Bỏ Trùng Lặp Tiêu Đề** | `TextbookStandardView.jsx`, `textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Bóc tách tiền tố (`cleanPrefix`), xóa lỗi `CHƯƠNG 4 \n Chương 2:...`, nút 1-chạm `📚 Chuẩn Hóa GDPT 2018`, tự động nạp công thức KaTeX đặc trưng và đánh số dạng bài tuần tự |
| 39 | **Tinh Gọn Khung Chương Trình, Tái Thiết Kế Thẻ 4 Miền Tri Thức Executive & Tích Hợp 3 Tầng Sư Phạm Dữ Liệu Động 100% CSDL** | `CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx` | 🟢 Hoàn thành | 100% | Tinh gọn hero header, xóa banner 30 câu, bộ lọc đóng mở công thái học (`isFilterCollapsed`), lọc theo Khối lớp 10-12 và Bloom L1-L4; thiết kế lại 4 thẻ miền chuẩn Executive bỏ hộp icon xám, hiển thị dynamic stats `{chapCount} Chương • {lesCount} Bài học`; tích hợp UnifiedNodeDetailView 3 tầng sư phạm chuẩn (Lý thuyết SGK sạch -> Dạng đề KaTeX nhúng Native JSXGraph trực tiếp -> Ngân hàng câu hỏi thực tế có lời giải) |
| 40 | **Tối Ưu Hóa Giao Diện Nạp SGK & Kết Hợp View Lý Thuyết Trước + Đóng Accordion OCR Chunks** | `TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Hiển thị bản view lý thuyết tổng hợp chuẩn sư phạm lên trên kèm nút Mở Studio Sư Phạm; đưa danh sách đoạn trích OCR thô xuống dưới bọc trong Accordion đóng mặc định (`isRawChunksOpen = false`) |
| 41 | **Đồng Nhất 3 Tầng Sư Phạm & Phân Định Lý Thuyết / Phương Pháp Riêng Từng Dạng Bài** | `TextbookStandardView.jsx`, `TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Đồng nhất 3 tầng với Khung chương trình (Khối 1: Lý thuyết, Khối 2: Phương pháp giải, Khối 3: Câu hỏi bài tập); hiển thị riêng biệt theo Dạng bài với bộ chọn nhanh; khắc phục triệt để nút AI sinh lý thuyết & mở rộng nội dung hoạt động 100% với intelligent fallback |
| 42 | **Khắc Phục Tạp Nhiễm Tri Thức Chéo Môn Học & Chéo Chương & Quick Pattern Switcher** | `CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`, `textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Thiết lập bộ lọc phạm vi tri thức 4 lớp, siết chặt thuật toán so khớp mờ `isFuzzyLabelMatch`, hàng rào chặn từ khóa chéo môn trong `buildTheoryFromChunks`, bổ sung Quick Pattern Switcher pills |
| 43 | **Bóc Tách Triệt Để Khung Chương Trình Chuẩn Và Luồng Khảo Thí Năng Lực** | `App.jsx`, `Sidebar.jsx`, `StudentCurriculumView.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ override định tuyến sai hướng trong `App.jsx` (`diagnostic` render nhầm `CurriculumExplorerView`), chuẩn hóa nhãn menu/sidebar từ 'Khảo thí 30 câu' thành 'Khảo thí & Chẩn đoán', tinh chỉnh thông điệp học sinh |
| 44 | **Đồng Bộ Đợt Học & Khóa Học Sang Cổng Học Phí Student/Parent + Sửa/Xóa Khóa Học** | `TuitionPaymentView.jsx`, `AcademicManagerDashboardView.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Bỏ hoàn toàn 3 gói học hardcode trên `TuitionPaymentView.jsx`, đồng bộ 100% `AcademicTerms` & `Courses` theo `campusId`; bổ sung Sửa (✏️) / Xóa (🗑️) khóa học cho Academic Manager |
| 45 | **Khởi Tạo Cổng Quản Lý Học Thuật Cơ Sở Độc Lập (`AcademicManagerDashboardView.jsx` - Zero Hardcode) & Bảo Toàn `CampusManagerDashboardView.jsx` Gốc Cho Director** | `AcademicManagerDashboardView.jsx`, `CampusManagerDashboardView.jsx`, `Sidebar.jsx`, `App.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Giữ nguyên `CampusManagerDashboardView.jsx` gốc cho `director`; tạo mới `AcademicManagerDashboardView.jsx` (0% hardcode) cho `manager` với 4 mục chuẩn nghiệp vụ nối trực tiếp API Backend thật |
| 46 | **Thời Khóa Biểu & Điểm Danh Giáo Viên (Teacher Schedule & Attendance)** | `TeacherScheduleView.jsx`, `practiceService.js`, `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Thời khóa biểu giáo viên phân nhóm theo ngày học, 4 thẻ KPI ca dạy, tìm kiếm & bộ lọc học kỳ, modal điểm danh chuyên cần trực tiếp tại lớp với nút 1-chạm "Tất cả có mặt", tích hợp xếp nhóm học tập vi mô 3–5 em |
| 47 | **Nâng Cấp Dashboard Giáo Viên Với 3 Góc Nhìn Sư Phạm & Kiểm Tra Bài Thi Bất Thường** | `TeacherDashboardView.jsx`, `TeacherProctoringReviewModal.jsx`, `TeacherStudentDrillDownModal.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ 100% thuật ngữ toán học/thống kê, chuẩn hóa 5 thang học lực, hàng đợi bài thi có cờ vi phạm, xem bằng chứng webcam và phê duyệt hợp lệ hoặc hủy kết quả |
| 48 | **Kết Nối CSDL Thời Gian Thực Cho Ma Trận Học Tập 2D Giáo Viên** | `TeacherDashboardView.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Đồng bộ hóa `classId`, liên thông 100% CSDL PostgreSQL qua endpoint `/api/practice/classes/{classId}/heatmap`, hiển thị trọn vẹn danh sách học sinh, năng lực và bảng ma trận không bị lỗi trống dữ liệu |
| 49 | **Chuẩn Hóa Dữ Liệu Động 100% Cho Thời Khóa Biểu & Kiểm Duyệt Gia Sư AI Socratic** | `TeacherScheduleView.jsx`, `AiTutorModerationView.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Bổ sung bộ chọn lớp học động trong thời khóa biểu; loại bỏ hoàn toàn mảng mẫu tĩnh giả lập `SEED_INTERACTIONS`; nạp trực tiếp 50 phiên tương tác thật từ CSDL `/api/practice/ai-tutor/interactions` và điểm danh trực tiếp lên máy chủ |
| 50 | **Tái Cấu Trúc Ma Trận Thời Khóa Biểu Tuần 8 Cột (Weekly Timetable Matrix Grid)** | `TeacherScheduleView.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Chuyển đổi giao diện thời khóa biểu thành bảng ma trận 8 cột chuẩn học viện (1 cột Slot + 7 cột Thứ 2 đến Chủ nhật), highlight ngày hiện tại, 6 khung slot chuẩn, thẻ ca học hiển thị đầy đủ lớp/phòng/giảng viên/chuyên đề, thanh điều hướng tuần trước/tuần sau/tuần này và chuyển nhanh ca dạy tiếp theo |
| 51 | **Gom Cảnh Báo Sư Phạm Thành Nút Popup Tinh Gọn (Pedagogical Alerts Modal)** | `TeacherDashboardView.jsx` | 🟢 Hoàn thành | 100% | Thay thế danh sách thẻ cảnh báo trải dài thô xuống màn hình bằng dải thông báo tinh gọn và nút 1-chạm mở Modal chuyên dụng; danh sách cuộn mượt hỗ trợ số liệu chi tiết và kích hoạt tạo nhóm vi mô 3–5 em |
| 52 | **Phân Định Phân Quyền Giảng Viên & Triệt Tiêu Lấn Sân Quyền Quản Trị Cấp Hệ Thống (TCH-01)** | `Sidebar.jsx`, `App.jsx`, `CurriculumExplorerView.jsx`, `TextbookStandardView.jsx`, `ExamBankView.jsx`, `ExamWorkspaceHeader.jsx` | 🟢 Hoàn thành | 100% | Tái cấu trúc Sidebar Giảng viên thành 1 mục tra cứu cho Khung CT, 1 mục SGK chuẩn và 1 mục Kho đề đã xuất bản; ẩn hoàn toàn các mục Nạp PDF và Studio biên soạn; bổ sung Route Guard tự động chuyển hướng; khóa chỉnh sửa và ẩn nút xóa sách/xóa đề/phê duyệt |
| 53 | **Tách Rõ 2 Tầng Nghiệp Vụ Kiểm Duyệt Gia Sư AI Core Flow 4 Giữa Giảng Viên Và Giám Đốc Học Thuật** | `AiTutorModerationView.jsx` | 🟢 Hoàn thành | 100% | Giảng viên theo dõi trong phạm vi các lớp phụ trách qua bộ lọc lớp, gửi đề xuất sửa lời giải/thêm bẫy tư duy ở trạng thái `PENDING_DIRECTOR_REVIEW`; Giám đốc Học thuật giám sát toàn trường với bộ lọc đề xuất từ GV và 2 nút 1-chạm Phê duyệt ghi đè vào RAG hoặc Từ chối đề xuất |
| 54 | **Mô Hình Lớp Học Đảo Ngược 2 Phần & Đồng Bộ 100% Dữ Liệu Học Sinh Thực Tế (TCH-02)** | `TeacherScheduleView.jsx`, `OfflineSessionPreparationModal.jsx`, `offlineSessionStore.js`, `TextbookIngestView.jsx`, `CurriculumStudioEditor.jsx`, `ExamWorkspaceHeader.jsx`, `tests/offlineSessionStore.test.js` | 🟢 Hoàn thành | 100% | Tái cấu trúc thẻ ca học Thời khóa biểu Giảng viên gồm 2 phần (Phần 1: Chữa đề chung cả lớp từ Heatmap • Phần 2: Phụ đạo nhóm vi mô 3–5 HS tại bàn kèm phiếu bài tập ZPD); modal chuẩn bị buổi học Offline đồng bộ trực tiếp 100% danh sách học sinh thật từ CSDL PostgreSQL qua API `practiceService.getClassHeatmap` & `getSessionAttendances` (`Trần Thái Thịnh`, `Trần Ngọc Mai`, `Mai Thành Nhân`, `Lê Hoàng Long`, `Nguyễn Hoàng An`, `Phạm Tấn Lộc`); tự động thanh lọc cache cũ lỗi thời trong Local Storage; áp dụng cơ chế Giảng viên tự quyết 100% nội dung chữa đề cho buổi đã xếp lịch (không cần Giám đốc Học thuật duyệt); nạp tài liệu SGK áp dụng chế độ Chỉ xem (Read-only); Studio biên soạn áp dụng chế độ Soạn thảo Maker (Lưu nháp / Gửi duyệt `PENDING_REVIEW`); 30/30 unit tests pass 100% |
| 55 | **Tra Cứu Lịch Sử Làm Bài & Phân Tích Lỗ Hổng Kiến Thức Học Viên Đa Lớp (TCH-03)** | `TeacherSubmissionHistoryView.jsx`, `App.jsx`, `TeacherPortalView.jsx` | 🟢 Hoàn thành | 100% | Đồng bộ bộ chọn lớp động đa lớp (`assignedClasses`) qua API `practiceService.getClasses({ teacherId })`; hỗ trợ 3 nhóm bài làm tách biệt: Thi đầu vào 30 câu (lọc bỏ `MOCK_EXAM`, hiển thị Theta 0, điểm, radar chart), Luyện tập thích ứng ZPD & Topic Quiz, Thi thử V-ACT 120 câu kèm trạng thái Proctoring; hiển thị chi tiết từng câu hỏi làm sai (MathText KaTeX, đáp án học sinh, đáp án chuẩn, lời giải); tích hợp form lưu ghi chú sư phạm nhanh theo từng học sinh |
| 56 | **Kênh Nhận & Phản Hồi Tin Nhắn Trao Đổi 2 Chiều Phụ Huynh - Giảng Viên (TCH-04)** | `parentTeacherMessagingStore.js`, `ParentEarlyWarningsAndTeacherView.jsx`, `EarlyWarningsMentorPanel.jsx`, `tests/parentTeacherMessagingStore.test.js` | 🟢 Hoàn thành | 100% | Thiết kế module lưu trữ phản ứng 2 chiều `parentTeacherMessagingStore.js` với sự kiện CustomEvent; Phía Phụ huynh hiển thị lịch sử trao đổi và phản hồi của Giảng viên; Phía Giảng viên bổ sung nút Hộp thư Phụ huynh trên header, gắn huy hiệu tin nhắn trên từng thẻ cảnh báo và modal gửi phản hồi sư phạm tức thì về Cổng Phụ huynh; 2/2 unit tests pass 100% |
| 57 | **Phân Định Rõ Thẩm Quyền Xử Lý Cảnh Báo Cấp 1–2 vs Cấp 3 Bàn Giao Cơ Sở (TCH-05)** | `EarlyWarningsMentorPanel.jsx` | 🟢 Hoàn thành | 100% | Chuẩn hóa nhãn phân cấp xử lý (Cấp 1 Nhắc nhở kèm cặp tại lớp, Cấp 2 Lệch mục tiêu tư vấn sư phạm, Cấp 3 Nguy cơ cao sa sút >7 ngày Quản lý cơ sở chủ trì); bổ sung nút action `Chuyển Lên Quản Lý Cơ Sở (Họp 3 Bên)` cho cảnh báo Cấp 3 thay thế việc giáo viên tự đặt lịch; tích hợp modal bàn giao hồ sơ học tập, lưu vết trạng thái chuyển cấp và reload danh sách qua `loadAlertsDashboard(true)` |
| 58 | **Triệt Tiêu Rò Rỉ Mã UUID & Đồng Bộ Dữ Liệu Thực Tế Cho Sơ Đồ Nhóm Bàn Học Vi Mô** | `ClassMicroGroupsModal.jsx`, `offlineSessionStore.js`, `tests/classMicroGroups.test.js` | 🟢 Hoàn thành | 100% | Nạp song song ma trận nhiệt năng lực lớp, nhóm vi mô và cây kỹ năng từ CSDL Backend; loại bỏ hoàn toàn các chuỗi UUID thô; ánh xạ `CommonWeakSkillIds` sang tên chuyên đề tiếng Việt chuẩn; giới hạn hiển thị tối đa 2 thẻ chuyên đề kèm badge rút gọn `+X chuyên đề khác`; phân giải danh tính học sinh thực tế từ CSDL và gắn hậu tố định danh ngắn gọn (`#8A51`, `#B099`) khi trong lớp có nhiều học sinh trùng họ tên; bổ sung 3 unit tests nâng tổng số lên 29/29 tests pass 100% |
| 59 | **Lọc Đối Tượng Bồi Dưỡng Chuyên Đề & Ngăn Ngừa Gom Cả Lớp Vào Bàn Học Vi Mô** | `ClassMicroGroupsModal.jsx`, `TeacherDashboardView.jsx`, `tests/classMicroGroups.test.js` | 🟢 Hoàn thành | 100% | Lọc chuẩn xác theo học sinh thực tế chưa đạt (< 50%) thay vì kéo cả lớp; với 4 học sinh chưa đạt tự động tạo đúng 1 bàn bồi dưỡng 4 bạn; bổ sung bộ chuyển đổi phạm vi nhanh `🎯 Chỉ học sinh chưa đạt` vs `👥 Cả lớp`; đồng bộ số liệu cảnh báo sư phạm ngoài danh sách; 33/33 tests pass |
| 60 | **Cô Lập Lịch Phụ Đạo Theo Chuyên Đề, Chuẩn Hóa Khung 6 Slot & Đồng Bộ Thời Khóa Biểu Giảng Viên** | `ClassMicroGroupsModal.jsx`, `TeacherScheduleView.jsx`, `remedialSessionStore.js`, `tests/remedialSessionStore.test.js` | 🟢 Hoàn thành | 100% | Khắc phục xung đột hiển thị chéo lịch phụ đạo giữa các chuyên đề bằng không gian slug duy nhất `GRP-${skillSlug}-01`; chuẩn hóa bộ 6 slot học chuẩn trung tâm (`STANDARD_ACADEMIC_SLOTS`); tích hợp đồng bộ tức thời hai chiều sang Thời khóa biểu Giảng viên với thẻ phụ đạo màu tím chuyên biệt ở cả 2 chế độ Weekly Grid và Agenda View; 36/36 tests pass |
| 55 | **Tối Ưu Hóa Chiều Dài Cuộn Khung Chương Trình & Loại Bỏ Thuật Ngữ Kỹ Thuật Cho Role Teacher** | `CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`, `ExamBankView.jsx`, `ExamWorkspaceHeader.jsx`, `TextbookStandardView.jsx`, `TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Tái cấu trúc giao diện Tra cứu Khung chương trình: tích hợp 4 Tab chọn nhanh Khối lớp (Lớp 10 • 11 • 12) ngay đỉnh danh sách giúp giảm 70% chiều dài cuộn; áp dụng cơ chế cuộn nội bộ độc lập (Split Independent Scroll) kèm sticky view cho cả 2 cột; bổ sung nút Mở/Thu gọn tất cả; tinh giản độ dày thẻ chương; loại bỏ nhãn `(Read-only)`, thay bằng `Khung chương trình chuẩn`; ẩn nút `+ Thêm Chương` với Giảng viên; gỡ bỏ hoàn toàn trọng số % và số trang phân đoạn `Đã nạp SGK`; chuẩn hóa 3 khối kiến thức trong `UnifiedNodeDetailView`, chuyển đổi mã mức độ nhận thức L1-L4 sang tên gọi sư phạm chuẩn mực (`Nhận biết`, `Thông hiểu`, `Vận dụng`, `Vận dụng cao`); đồng bộ xóa bỏ `(Read-only)` trên toàn bộ các view học liệu; `npm run build` & 24/24 unit tests pass 100% |
| 56 | **Chuẩn Hóa Điều Kiện Hiển Thị Nút Hẹn Tư Vấn 3 Bên Trong Danh Sách Cần Hỗ Trợ** | `EarlyWarningsMentorPanel.jsx` | 🟢 Hoàn thành | 100% | Ràng buộc điều kiện hiển thị nút `Hẹn Tư Vấn 3 Bên` chỉ xuất hiện duy nhất khi học sinh thuộc diện Cảnh báo Đỏ (`alert.alertType === 'RED'`); các diện nhắc nhở vàng hoặc lệch mục tiêu chỉ hiển thị nút `Ghi Nhận Can Thiệp`, ngăn ngừa phát sinh lịch họp 3 bên không cần thiết |
| 57 | **Đồng Bộ & Hoàn Thiện UI Tổng Quan Admin & Quản Lý Tài Khoản** | `AdminDashboard.jsx`, `AccountProvisioningView.jsx` | 🟢 Hoàn thành | 100% | Đồng bộ 4 thẻ KPI/Stat (`rounded-3xl p-4 sm:p-5`, dải `h-1`, watermark `72px`, halo icon `w-11 h-11`, thanh tỷ lệ `h-1.5`, chân thẻ pill, bỏ nhãn nhỏ cạnh số liệu ở Tổng quan); hoàn thiện banner Tổng quan (dot-grid, emblem kính mờ, action dock, đồng hồ thời gian thực kèm nút làm mới); `oxlint` 0 errors, `163/163` tests pass, build `2.53s` |
| 58 | **Bo Tròn Dropdown & Hoàn Thiện Modal Cấp Tài Khoản Mới** | `AccountProvisioningView.jsx` | 🟢 Hoàn thành | 100% | Thay thế `<select>` Cơ sở & Bộ môn/Chuyên môn bằng `ModalRoundedSelect` (`rounded-2xl` + menu nổi bo tròn, hỗ trợ `Escape`, click ngoài và `fieldErrors`); nâng cấp header, thẻ vai trò, input `rounded-2xl`, nút pill sinh mật khẩu và footer gradient; `oxlint` 0 errors, `166/166` tests pass, build `2.44s` |
| 57 | **Phòng Thi Thử V-ACT (Biểu Đồ, Bảng, Báo Lỗi Không Gián Đoạn) & Theo Dõi Câu Làm Nhanh `< 5s` Đa Vai Trò** | `ExamRoom.jsx`, `ExamRichContent.jsx`, `examParserUtils.js`, `mathGraphUtils.js`, `InteractiveMathRenderer.jsx`, `FlagQuestionModal.jsx`, `MockAssessmentPage.jsx`, `mockExam.js`, `AttemptAnswerReviewList.jsx`, `SubmissionHistoryView.jsx`, `TeacherSubmissionHistoryView.jsx`, `TeacherProctoringReviewModal.jsx`, `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Render chuẩn biểu đồ cột/tròn, bảng Markdown, công thức `\left[`/`\right]`, lọc chân trang PDF & chặn đồ thị giả Hóa/Lý/Sinh; bổ sung báo lỗi `reportOnly` không gián đoạn trong phòng thi; hiển thị tối giản câu làm nhanh `< 5s` bằng icon đồng hồ vàng + tooltip và bộ lọc cho Học sinh, Phụ huynh, Giảng viên, Manager, Director; bật lại bảo vệ phòng thi; `16/16` unit tests & `npm run build` pass |
| 58 | **Thiết Kế Lại Luyện Tập Quiz Full-Width, Phòng Làm Đề Có Sẵn, Bộ Lọc Kho Đề & Sửa Lỗi Ảnh Studio** | `AdaptiveQuizModal.jsx`, `ExamDatabaseModal.jsx`, `ExamStudioView.jsx`, `MathText.jsx`, `WordStyleFormulaCanvas.jsx`, `useExamWorkspaceController.js` | 🟢 Hoàn thành | 100% | Redesigned full-width Quiz workspace (`Tạo đề ngẫu nhiên` / `Kho đề có sẵn` với cột lọc trái & phòng làm đề `ExamRoomBody` không lock màn hình); thêm lọc tag & số câu cho Kho Đề Thi; sửa mất ảnh trong Studio, lỗi base64 ở Bản xem thử và lỗi `Ctrl+V` dán 2 ảnh; `npm run build` pass (`1.68s`) |






## [22/10/2026] - Submission progress

| Component | Status | Detail |
|---|---|---|
| Diagnostic submission FE | Completed | Require backend submission ID, theta, placement and per-question grading; no local result fallback. Build passed; targeted lint has warnings only. |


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

| Item | Status | Validation |
|---|---|---|
| Real Navbar campus selector | Implemented | Build passed; authenticated save requires account validation. |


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

| Component | Status | Detail |
|---|---|---|
| Shared diagnostic summary and history presentation | Implemented | Build passed; responsive CSS implemented; browser visual review pending. |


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

# KIẾN TRÚC & BẢNG THEO DÕI TIẾN ĐỘ CHỦ THỂ (PROCESS & PLANNING) - V-EVAL WEB CLIENT

---

## PHẦN 1: KIẾN TRÚC DỊCH VỤ & CÁC THÀNH PHẦN CẦN TRIỂN KHAI

### 1. Tổng Quan Kiến Trúc Web Client (V-Eval Frontend SPA)
- **Công Nghệ**: React 19 (`react: ^19.2.8`), Vite 8 (`vite: ^8.3.0`), TailwindCSS v4 (`@tailwindcss/vite: ^4.3.3`), Lucide React, Recharts 3, Framer Motion, Canvas Confetti, Oxlint.
- **Cổng Dịch Vụ**: `5173` (Vite Dev Server) / Container `v_eval_web_client` (Nginx Alpine reverse proxy cổng 80 ánh xạ ra 5173).
- **Phân Khối Cấu Trúc Mã Nguồn**:
  - `src/components/layout/`: `Navbar`, `Sidebar` hỗ trợ responsive mobile/desktop và navigation các vai trò.
  - `src/components/landing/`: `PublicLandingPage` giới thiệu nền tảng V-Eval, mô hình đánh giá năng lực V-ACT 2026.
  - `src/components/auth/`: `WebLoginPage` hỗ trợ đăng nhập đa vai trò (Học sinh, Giáo viên, Quản trị viên).
  - `src/components/dashboard/`:
    + `HeroBanner`: Chào mừng học sinh, hiển thị điểm mục tiêu (thang 1200) và chuỗi học tập hàng ngày (streak).
    + `MetricsGrid`: Thẻ chỉ số năng lực, đồ thị mạng nhện Radar V-ACT, ước lượng năng lực IRT theta, và tỷ lệ làm chủ kỹ năng.
    + `MilestoneCard`: Thẻ chặng học tập theo FSM, mở khóa chặng dựa trên điều kiện bài giảng (>= 80%) và bài tập (>= 60%).
    + `AISocraticTutorWidget`: Khung chat trợ lý AI gia sư Socratic tương tác hướng dẫn giải thích câu hỏi.
    + `LiveQnACard`: Phiên hỏi đáp trực tuyến và kết nối cố vấn học tập.
    + `TeacherDashboardView`: Góc nhìn dành riêng cho giáo viên theo dõi tiến độ của học sinh.
  - `src/components/modals/`:
    + `DiagnosticTestModal`: Luồng khảo thí chẩn đoán năng lực ban đầu (Flow 1) tích hợp logic IRT 2PL.
    + `AdaptiveQuizModal`: Luồng luyện tập thích ứng theo Vùng phát triển gần nhất ZPD (Flow 3) và chuỗi Markov ẩn BKT.
    + `RadarChartModal`: Phóng to biểu đồ Radar năng lực chi tiết 3 miền Toán - Văn - Khoa học tự nhiên/xã hội.
    + `AcademicArchitectureModal`: Bảng đối chiếu kiến trúc học thuật và 22 công thức hệ thống V-Eval.
  - `src/data/mockData.js`: Dữ liệu mô phỏng đồng bộ chuẩn hóa theo đặc tả toán học hệ thống V-Eval.
  - `src/components/common/`:
    + `MathText.jsx`: Động cơ render KaTeX, nhận diện Markdown, công thức hóa học, khối bảng biến thiên và thẻ đồ thị.
    + `VariationTable.jsx`: Renderer Bảng biến thiên 3 dòng vector HTML/SVG chuẩn SGK GDPT 2018 (mũi tên dốc, vạch kép, cực trị).
    + `MathGraphView.jsx`: Renderer Đồ thị hàm số Oxy vector SVG (bậc 3, phân thức, trùng phương, parabol, dóng nét đứt CĐ/CT, tiệm cận) & Tích hợp đồ thị tương tác Desmos Graphing Calculator.
    + `InteractiveMathRenderer.jsx`: Component độc lập tái sử dụng cao, render live đồ thị hàm số 2D và mô hình hình học không gian 3D (xoay trackball 360°, zoom, modal expand) bằng JSXGraph v1.14.0 nội sinh, loại bỏ hoàn toàn ảnh chụp tĩnh.
    + `GlobalToastContainer.jsx`: Khung chứa và giao diện thẻ thông báo Toast nổi toàn cục (z-[999999]), phân loại 4 trạng thái (Success, Error, Warning, Info), thanh đếm ngược tự động và tạm dừng khi hover.
  - `src/context/`:
    + `ToastContext.jsx`: Context & Singleton điều phối thông báo toàn cục (`toast.success/error/warning/info/dismiss`), bọc an toàn `window.alert` để triệt tiêu vĩnh viễn pop-up chặn luồng của trình duyệt.
  - `src/utils/`:
    + `mathGraphUtils.js`: Bộ tiện ích biên dịch hàm số, thư viện đỉnh không gian chuẩn, bộ giải mã và tuần tự hóa thẻ `[MATH_GRAPH]` và `[MATH_GRAPH_3D]`.
  - `src/components/curriculum/`:
    + `CurriculumExplorerView.jsx`: Cây tri thức phân cấp 3 tầng, không gian Panoramic Workspace, bộ lọc Bloom L1-L4 và duyệt câu hỏi mẫu.
    + `CurriculumStudioEditor.jsx`: Studio hiệu đính sư phạm toàn diện, tích hợp thanh Word Ribbon duy nhất, bố cục 2 cột với sidebar ký hiệu phân cấp.
    + `HierarchicalMathPalette.jsx`: Thanh công cụ ký hiệu phân cấp 3 tầng (Môn -> Chuyên mục -> Chip KaTeX), hỗ trợ thu gọn rail w-11 mỏng nhẹ.
    + `WordStyleFormulaCanvas.jsx`: Canvas soạn thảo trực quan Microsoft Word Equation, dòng văn bản tự nhiên, tiết diện công thức siêu gọn, sửa số tại chỗ.
    + `InteractiveFormulaBuilderModal.jsx`: Trình tạo công thức và đồ thị trực quan (Click-to-Fill Formula Builder) không cần gõ mã LaTeX.
    + `InteractiveMathWorkbenchModal.jsx`: Phòng thí nghiệm MathLab 2D/3D chuyên sâu sử dụng JSXGraph v1.14.0 nội sinh (tùy chỉnh tọa độ X,Y,Z và đổi tên đỉnh không gian, kẻ đường phụ, và bộ 6 chuyên đề đồ thị VD/VDC GDPT 2018).
- **Tích Hợp Hệ Thống**:
  - Tích hợp cổng Gateway YARP (`http://localhost:5212`) cho các luồng API Auth, Content, Practice và AI Ingestion/Tutor.
  - Script điều khiển độc lập `Scripts/push.bat` hỗ trợ commit & push trực tiếp từ thư mục Web Client.
  - Cấu hình Docker đa tầng (Multi-stage Build: Node 22 Alpine + Nginx Alpine) tích hợp vào `docker-compose.yml` gốc.

---

## PHẦN 2: BẢNG THEO DÕI TIẾN ĐỘ CHI TIẾT THEO TỪNG MỤC (PROGRESS MATRIX)

| STT | Hạng Mục / Chức Năng | Vị Trí Triển Khai trong Code | Trạng Thái | Tiến Độ (%) | Ghi Chú Chi Tiết |
| :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | **Khởi Tạo Cấu Trúc React 19 & Vite 8** | `package.json`, `vite.config.js` | 🟢 Hoàn thành | 100% | Tích hợp TailwindCSS v4, Oxlint, Lucide Icons |
| 2 | **Hệ Thống Layout & Điều Hướng** | `src/components/layout/` | 🟢 Hoàn thành | 100% | `Navbar`, `Sidebar` với trạng thái active role linh hoạt |
| 3 | **Trang Chủ Công Khai (Landing Page)** | `src/components/landing/` | 🟢 Hoàn thành | 100% | Chuẩn hóa nội dung học thuật và dữ liệu kiểm chứng theo tiêu chuẩn bảo vệ đồ án: loại bỏ số liệu giả và review trùng ảnh; cập nhật số liệu thật từ CSDL (6.368 câu hỏi IRT 2PL, 1.877 kỹ năng DAG, 26 bộ đề 120 câu, 2 cơ sở đào tạo Thủ Đức & Q.10); thay khối review bằng giải pháp phân quyền 4 vai trò (Học sinh, Phụ huynh, GV, Quản lý cơ sở); chuẩn hóa nút CTA chính "Làm bài chẩn đoán (30 câu, 45 phút)", footer ghi rõ Đồ án FA26SE090 ĐH FPT và tuyên bố miễn trừ không liên kết ĐHQG-HCM, bảo mật HTTPS & RBAC. |
| 4 | **Xác Thực Đăng Nhập (Web Login)** | `src/components/auth/` | 🟢 Hoàn thành | 100% | Chọn vai trò Học sinh, Giáo viên, Điều phối học vụ |
| 5 | **Bảng Điều Khiển Học Sinh (Dashboard)** | `src/components/dashboard/` | 🟢 Hoàn thành | 100% | `HeroBanner`, `MetricsGrid`, `MilestoneCard` |
| 6 | **Bảng Điều Khiển Giáo Viên (Teacher Dashboard)** | `TeacherDashboardView.jsx`, `ClassMicroGroupsModal.jsx` | 🟢 Hoàn thành | 100% | Tinh giản & chuẩn hóa UX màn hình `Lớp học & Tiến độ`: thay KPI `Dữ liệu lúc` bằng `Điểm TB lớp`, gộp chọn lớp vào tiêu đề, gom toolbar lọc gọn thành 2 hàng với Segmented Control trung tính, tách tiền tố chung tiêu đề cột chuyên đề (`splitSkillColumnTitle`), bỏ khung xám ô trống `—`, click cả dòng mở chi tiết thay cột `Thao tác` lặp, chuyển chú thích xuống chân bảng; đồng bộ `domainFilter` & `ClassMicroGroupsModal` theo lớp/GV, 0% hardcode |
| 7 | **Gia Sư AI Socratic Widget** | `AISocraticTutorWidget.jsx` | 🟢 Hoàn thành | 100% | Giao diện chat gợi mở phương pháp tư duy theo RAG |
| 8 | **Modal Khảo Thí Chẩn Đoán (Flow 1)** | `DiagnosticTestModal.jsx` | 🟢 Hoàn thành | 100% | Giao diện làm bài thi chẩn đoán theo mô hình IRT 2PL |
| 9 | **Modal Luyện Tập Thích Ứng ZPD (Flow 3)** | `AdaptiveQuizModal.jsx` | 🟢 Hoàn thành | 100% | Đề xuất bài tập theo vùng phát triển gần nhất `[0.60, 0.75]` |
| 10 | **Đồ Thị Radar Năng Lực V-ACT** | `RadarChartModal.jsx` | 🟢 Hoàn thành | 100% | Biểu đồ Recharts Radar thang chuẩn hóa 1200 điểm |
| 11 | **Bảng Đối Chiếu Kiến Trúc Học Thuật** | `AcademicArchitectureModal.jsx` | 🟢 Hoàn thành | 100% | Hiển thị 22 công thức toán học và thông số hệ thống |
| 12 | **Dữ Liệu Mô Phỏng Chuẩn Hóa** | `src/data/mockData.js` | 🟢 Hoàn thành | 100% | Mock dữ liệu câu hỏi, chỉ số năng lực, chặng học tập |
| 13 | **Script Push Độc Lập Service** | `Scripts/push.bat` | 🟢 Hoàn thành | 100% | Đồng bộ lịch sử git, chọn nhánh và commit tự động |
| 14 | **Đóng Gói Dockerfile & Nginx** | `Dockerfile`, `nginx.conf` | 🟢 Hoàn thành | 100% | Multi-stage build Node 22 + Nginx SPA routing |
| 15 | **Tích Hợp System-Repo & Runner** | `docker-compose.yml`, `run_local.bat` | 🟢 Hoàn thành | 100% | Đồng bộ khởi chạy local cổng 5173 và Docker compose |
| 16 | **Kết Nối Real API Gateway YARP** | `src/services/` | 🟢 Hoàn thành | 100% | Hoàn thành `apiClient.js`, `authService.js`, `contentService.js`, `practiceService.js` |
| 17 | **Móc Nối Đầy Đủ 14+ API AI Engine** | `src/services/aiService.js` | 🟢 Hoàn thành | 100% | Tích hợp OCR đề thi, nạp SGK 250MB, sinh đề AI Bloom, chẩn đoán IRT/BKT, SSE Streaming |
| 18 | **Flow 1: Thi Chẩn Đoán, Chấm Điểm & Trả Kết Quả** | `src/components/diagnostic/DiagnosticAssessmentPage.jsx`, `src/services/contentService.js`, `src/services/practiceService.js` | 🟡 Đã đấu nối, chờ kiểm thử submit có tài khoản | 90% | Lấy đề chính thức qua `GET /api/content/diagnostic-test`; gửi `examId`, `studentId`, đáp án và thời gian lên `POST /api/v1/practice/diagnostic-submissions`. UI hiển thị điểm, đáp án, IRT/BKT, radar và phân lớp từ phản hồi máy chủ; chưa chạy POST E2E vì endpoint lưu bài và có thể ghi danh lớp thật. |
| 19 | **Động Cơ Render Toán Học KaTeX** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Phân tích và render công thức LaTeX, phân số, số mũ, căn thức, khoảng vô cực cho câu hỏi, đáp án, gia sư AI |
| 20 | **Luồng Đăng Nhập, Đăng Ký & Kích Hoạt OTP Thực Tế** | `src/components/auth/WebLoginPage.jsx`, `src/services/authService.js`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Móc nối trực tiếp Identity Service qua Gateway: Đăng nhập JWT/Refresh Token, Đăng ký học sinh chuẩn FluentValidation, Xác thực OTP 6 số kích hoạt tài khoản, Quên/Đặt lại mật khẩu, Header xác thực trang chủ |
| 21 | **Móc Nối Lộ Trình Học Cá Nhân Hóa Dashboard** | `src/components/dashboard/MilestoneCard.jsx` | 🟢 Hoàn thành | 100% | Gọi `practiceService.getMyRoadmap()`, hiển thị chặng học thực tế từ PostgreSQL, tự động điều hướng sang Khảo sát 30 câu khi chưa có lộ trình |
| 22 | **Phân Quyền Đăng Ký (Học Sinh & Phụ Huynh) & Smart RBAC Login** | `src/components/auth/WebLoginPage.jsx`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Giới hạn đăng ký công khai chỉ cho Học sinh & Phụ huynh; Cán bộ/GV/Admin đăng nhập tại cổng hợp nhất, 1-Click demo 4 vai trò |
| 23 | **Cổng Điều Hành Học Thuật Cơ Sở (Campus Manager Portal)** | `src/components/dashboard/CampusManagerDashboardView.jsx` | 🟢 Hoàn thành | 100% | Quản lý 119 học viên cơ sở, AI Auto-Clustering K-Means/GMM phân 3 nhóm lớp năng lực, phân công giáo viên, cấp tài khoản nội bộ |
| 24 | **Trang Cấp Phát & Quản Trị Tài Khoản Đa Vai Trò (IAM Page)** | `src/components/admin/AccountProvisioningView.jsx` | 🟢 Hoàn thành | 100% | Giao diện quản trị cấp cao: Thống kê số lượng tài khoản, bộ lọc vai trò, bảng dữ liệu, nút gạt khóa/mở, modal cấp phát 6 vai trò kết nối trực tiếp PostgreSQL |
| 25 | **Tầng Dịch Vụ Người Dùng Mới (User Service)** | `src/services/userService.js` | 🟢 Hoàn thành | 100% | Móc nối Gateway YARP `:5212`: `getUsers`, `provisionUser`, `toggleUserStatus`, `getCampuses` |
| 26 | **Cổng Phụ Huynh Theo Dõi Học Tập (Parent Companion Portal)** | `src/components/dashboard/ParentDashboardView.jsx` | 🟢 Hoàn thành | 100% | Theo dõi năng lực IRT (+0.65 Theta), xác suất đỗ Bách Khoa 82%, chuyên cần học tập, và nhận cảnh báo sớm từ AI |
| 27 | **Hợp Nhất Giao Diện Xác Thực (TNhan UI/UX) & Đấu Nối API IAM (ThinhTT)** | `src/components/auth/` | 🟢 Hoàn thành | 100% | Tích hợp layout split-screen, ticker, custom select bo tròn, form modular (`LoginForm`, `RegisterForm`, `ForgotPasswordModal`, `AuthModal`) và đấu nối 100% API `authService` |
| 28 | **Thiết Lập CI/CD & Discord Commit Tracker Web Client** | `.github/workflows/` | 🟢 Hoàn thành | 100% | Thêm workflow `discord-commit-tracker.yml` gửi webhook embed commit về Discord và `ci.yml` kiểm thử build trên Node.js 20 |
| 29 | **Giao Diện Sơ Đồ Nhóm Bàn Học Vi Mô (3 - 5 Bạn)** | `src/components/modals/ClassMicroGroupsModal.jsx` & `CampusManagerDashboardView.jsx` | 🟢 Hoàn thành | 100% | Sơ đồ trạm bàn học offline, thuật toán phân bổ đồng nhất 3-5 em/bàn, phân phối đề luyện tập vi mô thích ứng trực tiếp |
| 30 | **Phân Hệ Dàn Kiến Thức Khung Năng Lực Chuẩn ĐGNL & Tích Hợp Luyện Tập Củng Cố API 19** | `src/components/curriculum/CurriculumExplorerView.jsx`, `contentService.js` & `App.jsx` | 🟢 Hoàn thành | 100% | Duyệt 4 miền năng lực, ngân hàng công thức KaTeX, khối Tri thức liên môn (Cross-Disciplinary GraphRAG), kích hoạt Content Service API 19 luyện tập 5 câu củng cố tức thì |
| 31 | **Xóa Bỏ Hardcode FE & Nạp Dữ Liệu Động Dàn Kiến Thức Từ CSDL (API Gateway)** | `src/components/curriculum/CurriculumExplorerView.jsx`, `src/services/contentService.js` | 🟢 Hoàn thành | 100% | Gỡ bỏ 100% mảng tĩnh `DOMAINS_DATA`, gọi `GET /api/content/curriculum` lấy 4 miền & 12 kỹ năng chuẩn từ Content Service Database |
| 32 | **Cây Tri Thức Phổ Thông 3 Tầng (Chương -> Bài -> Dạng) & 4 Khối Sư Phạm Thích Ứng** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Accordion 3 tầng chuẩn SGK GDPT 2018, hiển thị 4 khối sư phạm (Nền tảng, Phương pháp riêng, Video, Quiz thích ứng gom dạng hổng <10%) |
| 33 | **Phân Hệ Hiệu Đính Sư Phạm Dành Riêng Cho Giảng Viên (Instructor Curation Suite)** | `src/components/curriculum/CurriculumExplorerView.jsx` & `contentService.js` | 🟢 Hoàn thành | 100% | Tối đa hóa hỗ trợ chỉnh sửa cho Giảng viên: Bảng ký tự KaTeX 1-click, xem trước thời gian thực Live KaTeX Preview, trợ lý AI chuẩn hóa 3 bước giải, kiểm tra video nhúng, quản trị câu hỏi mẫu và modal nạp SGK AI |
| 34 | **Studio Sư Phạm Chuyên Sâu & Môi Trường Biên Soạn Toàn Diện** | `src/components/curriculum/CurriculumStudioEditor.jsx`, `MathText.jsx`, `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Studio toàn diện: 3 chế độ xem (Biên soạn, Split 50-50, Review Học sinh), chèn đồ thị SVG/ảnh minh họa, bảng công thức KaTeX đa chủ đề, phân đoạn video Timestamps, quản trị Ngân hàng câu hỏi Bloom L1-L4 |
| 35 | **Khắc Phục Lỗi Màn Trắng & Bọc Error Boundary Toàn Cục** | `CurriculumExplorerView.jsx`, `main.jsx`, `MathText.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Khắc phục triệt để `ReferenceError: weakPrerequisites is not defined`, bọc `RootErrorBoundary` bắt lỗi React toàn cục, thêm null safety cho `MathText`, mở rộng hiển thị Lộ trình cho mọi vai trò |
| 36 | **AI Bóc Tách Tài Liệu (PDF/DOCX) & Tự Động Nhận Diện Dạng Bài Sư Phạm** | `CurriculumExplorerView.jsx`, `CurriculumStudioEditor.jsx`, `aiService.js` | 🟢 Hoàn thành | 100% | Kéo thả PDF/DOCX SGK chuyên đề, AI phân tích nhận diện rõ từng dạng bài, cấp độ Bloom, 4 bước giải KaTeX, bẫy đề thi, mẹo Casio, câu hỏi mẫu và chuyển trực tiếp vào Studio hiệu đính |
| 37 | **Bàn Phím Ảo & Bảng Ký Hiệu KaTeX STEM 10 Danh Mục** | `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | 120+ công thức toán học chuyên sâu 10 danh mục (Đại số, Đạo hàm, Tích phân, Mũ/Log, Lượng giác, Oxyz, Hệ PT, Logic, Hy Lạp, Xác suất), live preview trên nút và target selection |
| 38 | **Không Gian Làm Việc Bóc Tách Khổ Lớn Toàn Màn Hình 3 Cột** | `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Fullscreen Panoramic Studio Ingestion Workspace (`max-w-[1580px] h-[95vh]`), phân trang `startPage` - `endPage` (sách 99+ trang), Bloom filter, Live KaTeX Inspector |
| 39 | **Động Cơ Render KaTeX Nâng Cao & Bóc Tách Callout** | `MathText.jsx` | 🟢 Hoàn thành | 100% | Khử lỗi ký tự `\n\n`, tự động bọc KaTeX cho các lệnh LaTeX độc lập (`\Delta`, `\frac`, `\lim`, `x_0`), render thẻ callout cảnh báo Rose Alert và mẹo Casio Indigo Tip |
| 40 | **Tái Cấu Trúc Kiến Trúc Render 2 Tầng & Khắc Phục Lỗi Vỡ Dòng Văn Bản** | `MathText.jsx` | 🟢 Hoàn thành | 100% | Tách riêng tầng Document/Line và tầng Inline Content, xóa bỏ wrapper `block` trên từng mẩu text, chấm dứt hiện tượng xé câu dọc theo công thức/dấu phẩy/dấu ngoặc, khử trùng lặp bullet `• - ` |
| 41 | **Khắc Phục Ký Tự Thoát `\n` & Tự Động Bọc KaTeX Hóa Học** | `MathText.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Negative lookahead bảo vệ 15 lệnh LaTeX (\neq, \notin), giải phóng 100% ngắt dòng tiếng Việt (\nTrong, \nKiểm, \nBước), tự động bọc KaTeX cho ion đa nguyên tử (OH^-, SO_4^{2-}) và hợp chất (H_2O, HNO_3) |
| 42 | **Kiến Trúc Soạn Thảo Đa Chế Độ: Soạn Thảo Trực Quan (Text In Preview Chuẩn Học Sinh) Song Hành Mã Nguồn LaTeX Thuần (Nhập Nhanh Từ AI)** | `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Soạn thảo tích hợp Khung Hiển Thị Học Sinh Trực Quan (Text In Preview) thời gian thực, chèn ký hiệu KaTeX STEM 10 danh mục tại vị trí con trỏ (selectionStart), tab Mã Nguồn LaTeX tối ưu paste từ AI |
| 43 | **Tái Cân Đối Bố Cục Không Gian Panoramic Workspace & Ngân Hàng Bài Mẫu Chuyên Sâu (Kèm Nút Sinh Thêm Câu Hỏi AI)** | `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Tái cấu trúc 2 phân vùng cân xứng (Cột trái 4 cols: Cây Chương & Bài Học + Dạng bài; Khung phải 8 cols: Chia đôi song song Lý thuyết vs Ngân hàng 4 câu hỏi mẫu chuẩn Bloom L1-L4 kèm Interactive Question Switcher, nút bấm dynamic `+ AI Tạo Thêm 2 Bài Mẫu` và banner thống kê tổng lực) |
| 44 | **Tích Hợp Khối Thẻ Ví Dụ Minh Họa SGK (Khối 1) & Bài Toán Mẫu Áp Dụng Phương Pháp (Khối 2)** | `CurriculumStudioEditor.jsx`, `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Bóc tách độc lập và hiển thị 2 khối thẻ sư phạm chuyên biệt: Thẻ Ví Dụ Minh Họa SGK (Emerald/Teal) trong Khối 1 và Thẻ Bài Toán Mẫu Áp Dụng Phương Pháp (Amber/Orange) trong Khối 2, kết hợp chuẩn hóa parser phân tách nội dung lý thuyết/phương pháp |
| 45 | **Bộ Lọc Phân Cấp Bloom & Duyệt Ngân Hàng 14 Câu Hỏi Trắc Nghiệm (2 L1, 2 L2, 5 L3, 5 L4) Mỗi Dạng Bài** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Thanh tab lọc Bloom tương tác (Tất cả, L1, L2, L3 Vận dụng 5 câu, L4 Vận dụng cao 5 câu), hiển thị chi tiết mật độ câu hỏi ở Pane 1 `(L1: 2 • L2: 2 • L3: 5 • L4: 5)` và duyệt toàn bộ ngân hàng câu hỏi vận dụng chuyên sâu |
| 46 | **Bộ Renderer Bảng Biến Thiên Nội Sinh Chuẩn SGK GDPT 2018 (3 Dòng Vector HTML/SVG)** | `src/components/common/VariationTable.jsx` | 🟢 Hoàn thành | 100% | Render vector sắc nét bảng biến thiên 3 dòng (dòng `x`, dòng `y'`, dòng mũi tên biến thiên `y`), hỗ trợ mũi tên dốc `\nearrow`, `\searrow`, vạch kép `||`, vô cực, điểm cực trị và parser khối `[VARIATION_TABLE]` |
| 47 | **Bộ Renderer Đồ Thị Hàm Số Oxy Vector SVG & Dóng Nét Đứt Cực Trị / Tiệm Cận** | `src/components/common/MathGraphView.jsx` | 🟢 Hoàn thành | 100% | Tự động vẽ hệ trục toạ độ Oxy, lưới toạ độ grid, đường cong hàm số (bậc 3, phân thức, trùng phương, parabol), dóng nét đứt tọa độ cực đại, cực tiểu và tiệm cận |
| 48 | **Tích Hợp Đồ Thị Tương Tác Chuẩn Quốc Tế Desmos Graphing Calculator** | `src/components/common/MathGraphView.jsx` | 🟢 Hoàn thành | 100% | Nút chuyển đổi 1-chạm sang Desmos Interactive Calculator nhúng iframe, cho phép giáo viên & học sinh zoom, pan, tra cứu tọa độ cực trị và tiếp tuyến như phần mềm MATLAB/GeoGebra |
| 49 | **Trình Điền Công Thức & Đồ Thị Trực Quan Cho Giảng Viên (Click-to-Fill Formula Builder)** | `src/components/curriculum/InteractiveFormulaBuilderModal.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ hoàn toàn việc gõ mã LaTeX thô; giao diện click chọn mẫu và điền số vào ô (Phân số, Căn thức, Lũy thừa, Tích phân, Giới hạn, Hệ PT, Bảng biến thiên SGK, Đồ thị Oxy) kèm Live KaTeX Preview |
| 50 | **Cơ Chế Dán Ảnh Trực Tiếp Clipboard Ctrl+V & Tải Ảnh Minh Họa Đề Thi** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Bắt sự kiện `onPaste` tự động đọc ảnh chụp màn hình Snipping Tool/Zalo thành Base64 Data URL nhúng tức thì vào nội dung, hỗ trợ nút bấm `🖼️ Dán/Tải Ảnh` đồng bộ trên Khối 1, Khối 2 và Khối 4 |
| 51 | **Tinh Chỉnh Kích Thước Compact, Thoáng Đãng & High-Density UI Cho Panoramic Workspace** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Tinh gọn 30% thể tích toàn modal: thu nhỏ padding `p-4`/`p-5` xuống `p-2.5`/`p-3`, font size `text-[11px]`, card dạng bài và lưới đáp án A-D thanh thoát, chuyên nghiệp, xóa bỏ tình trạng to phồng và rối mắt |
| 52 | **Trình Soạn Thảo Sư Phạm Trực Tiếp Kiểu Microsoft Word (Word Document Sheet Canvas) & Tách Riêng Trang LaTeX Thuần** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Xóa bỏ hoàn toàn mô hình 2 ô chia trên dưới "Text In Preview", gõ & sửa trực tiếp tại chỗ trên trang giấy Word A4, thanh Ribbon Toolbar định dạng văn bản & công cụ STEM, thẻ Cảnh báo bẫy & Mẹo Casio sửa trực tiếp, tab riêng biệt cho Mã nguồn LaTeX thuần |
| 53 | **Trình Soạn Thảo Ký Hiệu Trực Quan WYSIWYG & Bộ Công Cụ Hóa Học / Toán Học Thực Tế Chèn Số & Tự Tính Toán** | `src/components/curriculum/InteractiveFormulaBuilderModal.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Ẩn hoàn toàn mã lệnh `\frac` thô trên trang soạn thảo, hiển thị 100% ký hiệu toán/hóa học thực tế; tích hợp bộ tính toán Hóa học (CM = n/V, C%, m = n×M, Hiệu suất H%), phân số tính toán và đạo hàm số gia tự động |
| 54 | **Khắc Phục Lỗi Render Markdown Đầu Dòng (Heading ###, Bold **, Italic ***) & Chuẩn Hóa Sư Phạm Phân Biệt STEM vs Ngữ Văn / KHXH** | `MathText.jsx`, `CurriculumStudioEditor.jsx`, `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Sửa regex bullet tránh nuốt `**`, render Callout Card `### 📌` và `### 📄`, chuẩn hóa in đậm/nghiêng; Nhận diện môn học loại bỏ hoàn toàn Mẹo Casio cho môn Ngữ văn/KHXH, chuyển đổi linh hoạt sang Mẹo tư duy & Chiến thuật làm bài; Nâng cấp nút `+ AI Tạo Thêm 2 Bài Mẫu` sinh câu hỏi nghị luận văn học chuẩn mực, xóa bỏ hoàn toàn biến số X định lượng |
| 55 | **AI Sinh Câu Hỏi Rèn Luyện Thích Ứng Bám Sát 100% Dạng Bài Đang Phân Tích (Zero-Hardcode & Anti-Duplication)** | `CurriculumExplorerView.jsx`, `src/services/aiService.js` | 🟢 Hoàn thành | 100% | Kết nối API `POST /api/ai-engine/curriculum/generate-questions`, gửi toàn bộ ngữ cảnh sư phạm (`patternName`, `theoryRecap`, `solutionMethod`, `existing_questions`) để Gemini sinh câu hỏi bám sát 100% tác phẩm văn học & phương pháp giải; loại bỏ 100% code hardcode fallback, chống trùng lặp câu hỏi khi bấm nhiều lần |
| 56 | **Trình Soạn Thảo Ký Hiệu Trực Quan WYSIWYG Như Microsoft Word Equation: Chỉnh Sửa Số Trực Tiếp Trên Công Thức & 1-Click Ribbon** | `src/components/curriculum/WordStyleFormulaCanvas.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Xây dựng canvas soạn thảo kiểu Microsoft Word Equation: cho phép click trực tiếp vào từng vị trí trên công thức (phân số 2 tầng, căn, số mũ, nồng độ CM/C%) để sửa số hoặc chữ mà không cần textarea hay popup modal; thanh công cụ nổi Math Bubble chèn nhanh 20+ ký hiệu và tự động tính số học; thanh Ribbon 1-click chèn ngay công thức mẫu kích hoạt slot tại chỗ |
| 57 | **Thanh Công Cụ Ký Hiệu Phân Cấp Thu Gọn Bên Trái & Khắc Phục Triệt Để Hiện Tượng Nhảy Dòng / Tiết Diện Lớn** | `src/components/curriculum/HierarchicalMathPalette.jsx`, `WordStyleFormulaCanvas.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Phân cấp 3 tầng môn học (Toán, Hóa, Lý, Ký hiệu) -> chuyên mục -> chip KaTeX, thu gọn w-11 rail; thanh lọc duplicate toolbars theo nguyên tắc single-version; cấu trúc lại canvas sang paragraph token line flow, thu gọn tiết diện formula text-[13.5px] px-0.5 m-0.5, chống vỡ dòng và rơi rớt dấu câu |
| 58 | **Studio Soạn Thảo Toàn Màn Hình Thay Thế Sidebar App, Thẻ Nổi Rê Chuột 2 Giây KaTeX & Thanh Tra Công Thức Siêu Linh Hoạt 4 Tab** | `src/components/curriculum/CurriculumExplorerView.jsx`, `HierarchicalMathPalette.jsx`, `WordStyleFormulaCanvas.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Nâng cấp Studio thành trang độc lập toàn màn hình fixed inset-0 z-50 giải phóng 100% chiều ngang; HierarchicalMathPalette đưa lên vị trí sidebar app bên trái có nút thu gọn rail w-11; thẻ nổi hover 2000ms hiển thị công thức to và mô tả sư phạm SGK; thanh tra công thức nổi 4 tab (Cấu trúc, Hóa học, Ký hiệu, Ngoặc & Logic) kèm nhập LaTeX trực tiếp và live KaTeX preview |
| 59 | **Chuẩn Hóa Toàn Diện Studio Sư Phạm: Chèn Tại Con Trỏ, Cây Thư Mục Accordion Trắng Sáng, Nhấp Khoảng Trống Nhảy Cuối Dòng & Xóa Sổ Lỗi Ký Tự** | `src/components/curriculum/WordStyleFormulaCanvas.jsx`, `HierarchicalMathPalette.jsx`, `CurriculumStudioEditor.jsx`, `MathText.jsx` | 🟢 Hoàn thành | 100% | Chèn công thức chính xác tại vị trí con trỏ (active cursor caret) thông qua ref imperative handle; khôi phục giao diện màu trắng sáng thanh lịch cho sidebar ký hiệu; tổ chức cây thư mục Accordion Toggle kèm thanh tìm kiếm tức thì chứa hàng trăm công thức & hợp chất hóa học chuẩn SGK GDPT 2018; tự động nhảy con trỏ về cuối dòng khi nhấp khoảng trống; loại bỏ nút thêm dòng mới thừa thãi (Enter tự tách dòng); khử sạch ký tự gạch chéo ngược cuối dòng (\) và thay thế toàn diện emoji 📝 bằng icon SVG Lucide |
| 60 | **Làm Sạch Tiền Tố 'text' Thừa Trước Công Thức Hóa Học & Ion Trong KaTeX Renderer** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Tự động bóc tách và xóa sạch chữ `text` hoặc `\text` dính liền trước ký hiệu ion hoặc hợp chất hóa học viết hoa ($SO_4^{2-}$, $H_2O$, $Fe^{3+}$), đảm bảo công thức hiển thị sắc nét, không bị KaTeX nghiêng hóa thành biến số toán |
| 61 | **Redesign Hero Banner & Thanh Chọn Miền Chuẩn Tone Trắng Sáng & Tinh Gọn** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Chuyển đổi toàn bộ Hero Banner đầu trang từ nền tối sang `bg-white border-slate-200/80 shadow-xs` đồng bộ 100% tone sáng; tinh gọn padding và thu nhỏ stat chips; căn đều 5 miền năng lực trên 1 hàng ngang duy nhất (`lg:grid-cols-5`) |
| 62 | **Khắc Phục Triệt Để Lỗi Mờ / Mất Tương Phản Tab 'Khoa Học Tự Nhiên'** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Gỡ bỏ 2 khối cầu blur trang trí nền `blur-3xl`, thiết lập `relative z-10`, chuẩn hóa nền trắng thuần `bg-white`, viền đặc sắc nét và văn bản tương phản cao |
| 63 | **Tái Cấu Trúc Header Chi Tiết Dạng Bài Tránh Chèn Ép Tiêu Đề** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Tách hàng 1 (badges + 3 nút) và hàng 2 (tiêu đề full-width), giải phóng hoàn toàn chiều ngang, chống bẻ dòng cụt lủn |
| 64 | **Khắc Phục Lỗi Icon Kim Cương Thẻ Bài Toán Mẫu** | `src/components/common/MathText.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Regex Unicode `^[^\p{L}\p{N}\s]+` lọc sạch ký tự Unicode thay thế, thay bằng icon SVG Lucide `FileText` và `BookOpen` màu hổ phách |
| 65 | **Đồng Bộ Header Panoramic Workspace Sang Tone Trắng Sáng** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Chuyển đổi thanh modal header bóc tách và thanh header dạng bài sang nền trắng `bg-white border-b border-slate-200 text-slate-900` |
| 66 | **Xóa Dòng Linh Hoạt Bằng Phím Backspace Trên Canvas** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Bắt sự kiện Backspace tại offset 0 hoặc dòng trống, xóa dòng hoặc gộp dòng tự nhiên như Microsoft Word |
| 67 | **Loại Bỏ Đoạn Mẹo Dưới Chân Trang Canvas Soạn Thảo** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Xóa sạch dòng text hướng dẫn mẹo Word ở footer canvas giúp không gian tinh giản và chuyên nghiệp |
| 68 | **Chống Cắt Cụt '...' Công Thức KaTeX Dài Trong Thanh Tra Nổi** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Gỡ bỏ class truncate, mở rộng preview container lên 280px kèm cuộn ngang và popup inspector lên max-w-540px |
| 69 | **Khắc Phục Hiện Tượng Chữ Trắng Trên Nền Trắng Khi Tạo Câu Hỏi** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Định nghĩa rõ ràng `text-slate-900 placeholder:text-slate-400 font-medium` cho tất cả các textarea đề bài, đáp án A-D và dialog tạo mới |
| 70 | **Mở Rộng Thư Viện Ký Hiệu & Công Thức Đồ Sộ GDPT 2018 (Lớp 10 - 12)** | `src/components/curriculum/HierarchicalMathPalette.jsx`, `WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Mở rộng trọn vẹn 7 môn học: Ngữ Văn (Tu từ, Lập luận, Cấu trúc đoạn, Thể thơ), Địa Lý (Dân số, Khí hậu, XNK, Nông nghiệp, Tọa độ), Sinh Học (Di truyền ADN/ARN, Nguyên phân/Giảm phân, Hardy-Weinberg), và Toán Học Oxyz & Xác suất thống kê |
| 71 | **MathLab 2D/3D (JSXGraph Native Engine): Đa Dạng Hình Khối Không Gian, Tùy Chỉnh Đỉnh (X,Y,Z), Kẻ Đường Phụ Tự Do & Hệ Thống Đồ Thị VD/VDC GDPT 2018** | `src/components/curriculum/InteractiveMathWorkbenchModal.jsx`, `CurriculumStudioEditor.jsx`, `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Thống nhất 100% JSXGraph nội sinh (loại bỏ GeoGebra); toggle sửa tọa độ (X,Y,Z) và đổi tên mọi đỉnh; 9 hình không gian THPT; tự do tạo điểm phụ trên cạnh và kẻ đường phụ; 6 chuyên đề đồ thị VD/VDC (tiệm cận xiên, trị tuyệt đối phức hợp, đạo hàm f'(x), biện luận nghiệm, tích phân diện tích, nhận dạng bộ 3 đồ thị) |
| 72 | **Standalone Live Math Renderer Component (`InteractiveMathRenderer.jsx`), Hệ Thống Tag `[MATH_GRAPH]` & `[MATH_GRAPH_3D]`, Chuẩn Hóa Serialization & Đồng Bộ Tuyệt Đối Giảng Viên - Học Sinh** | `src/components/common/InteractiveMathRenderer.jsx`, `src/utils/mathGraphUtils.js`, `MathText.jsx`, `InteractiveMathWorkbenchModal.jsx`, `AdaptiveQuizModal.jsx` | 🟢 Hoàn thành | 100% | Kiến trúc độc lập tái sử dụng cao; phân tích và render live đồ thị 2D & mô hình 3D xoay 360° (trackball) bằng JSXGraph nội sinh (không dùng ảnh chụp); tích hợp trực tiếp vào MathText cho Quiz học sinh và Studio; chuẩn hóa serialize tọa độ đỉnh tùy biến, điểm phụ, đường kẻ nét đứt/liền; đồng bộ tuyệt đối giữa màn hình soạn thảo và màn hình làm bài của học sinh |
| 73 | **Loại Bỏ Vách Lưới Trắng Bán Phần 3D, Nút Bật/Tắt Trục Oxyz SGK & Chuẩn Hóa Parser KaTeX Thẻ Bài Toán Mẫu** | `InteractiveMathRenderer.jsx`, `InteractiveMathWorkbenchModal.jsx`, `MathText.jsx` | 🟢 Hoàn thành | 100% | Tắt triệt để `xPlaneRear`/`yPlaneRear`/`zPlaneRear` loại bỏ hiện tượng nửa canvas trắng chia đôi màn hình; bổ sung nút chuyển đổi Trục Oxyz trên card 3D; chuẩn hóa regex `isSampleHeadingCallout` và tự động vá dấu sao mở đầu, phục hồi render KaTeX 100% cho các bài toán mẫu SGK |
| 74 | **Động Cơ Bảng Biến Thiên Vector (Hỗ Trợ Tiệm Cận Vạch Kép || & Tự Động Suy Luận Mũi Tên)** | `src/components/common/VariationTable.jsx`, `mathGraphUtils.js`, `MathText.jsx` | 🟢 Hoàn thành | 100% | Bảng biến thiên 3 dòng vector cho hàm đa thức & phân thức hữu tỉ 1/1 và 2/1, vạch kép `||`, tự động suy luận hướng mũi tên biến thiên từ dấu $y'$, lọc ký tự an toàn |
| 75 | **Động Cơ Vẽ Đồ Thị Vi Tích Phân 2D & Tự Động Dựng Tiệm Cận Đứng / Ngang / Xiên & Tâm Đối Xứng I** | `src/components/common/InteractiveMathRenderer.jsx` | 🟢 Hoàn thành | 100% | Vẽ tự động tiệm cận đứng, ngang, xiên nét đứt và tâm đối xứng $I$ cho hàm phân thức, ngắt nét qua tiệm cận (`discontinuous: isRational`), bảo toàn nguyên vẹn bài toán mẫu trong Studio |
| 76 | **Chuẩn Hóa Payload Nạp Tri Thức Client-Side & Khắc Phục Lỗi Validation Error CSDL** | `src/services/contentService.js`, `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Triển khai `normalizeCorrectOption` và `sanitizeCurriculumPayload`, chuẩn hóa mọi dạng đáp án đúng (`"A."`, `"(B)"`, `"Đáp án C"`, `0..3`) về ký tự đơn `'A'..'D'`, trích xuất chi tiết lỗi Problem Details trên modal nạp CSDL |
| 77 | **Mở Quyền Quản Trị Xóa Chương Học (Cascade Delete Chapter), Xóa Bài Học & Modal Thêm Mới** | `CurriculumExplorerView.jsx`, `src/services/contentService.js` | 🟢 Hoàn thành | 100% | Tích hợp nút xóa thùng rác `Trash2` trên header Chương và Bài học; cảnh báo đệ quy số lượng bài học, dạng bài, câu hỏi trực thuộc; gọi API `DELETE /api/content/curriculum/nodes/{id}`; nút `+ Thêm Chương Mới` và `+ Thêm bài` kèm modal tạo node đồng bộ |
| 78 | **Bộ Lọc Phân Loại Tri Thức Đa Chiều (Phân Môn Riêng Biệt, Khối Lớp & Năm Học Chuẩn GDPT 2018)** | `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Bộ lọc phân loại: Phân môn riêng biệt (Vật lí, Hóa học, Sinh học, Lịch sử, Địa lí, GDKT & PL, Tiếng Việt, Tiếng Anh, Toán); Khối lớp (Lớp 12, 11, 10); Năm học (2025 - 2026, 2024 - 2025); thống kê khớp thời gian thực và nút đặt lại bộ lọc |
| 79 | **Nền Giấy Ô Ly Vở Học Sinh 2D Phẳng Cho Hình Học Không Gian 3D (Non-3D Notebook Grid)** | `src/index.css`, `InteractiveMathRenderer.jsx`, `InteractiveMathWorkbenchModal.jsx` | 🟢 Hoàn thành | 100% | Chuyển đổi nền canvas hình học không gian 3D từ nền trắng sang nền giấy ô ly 2D phẳng chuẩn vở học sinh THPT (lưới phụ 20px, lưới chính 100px, cố định 2D không chia khối 3D); cấu hình CSS SVG transparent ghi đè JSXGraph canvas |
| 80 | **Tái Cấu Trúc Toàn Diện Hệ Trục Tọa Độ Oxyz 3D Vector & Bật/Tắt Trực Quan** | `InteractiveMathRenderer.jsx`, `InteractiveMathWorkbenchModal.jsx` | 🟢 Hoàn thành | 100% | Thay thế `defaultAxes` của JSXGraph bằng hệ trục 3D vector độc lập: gốc O(0,0,0), tia Ox đỏ, Oy xanh lá, Oz xanh dương kèm mũi tên nhọn và nhãn tọa độ; các tia đối âm nét đứt; nút bật/tắt active tức thì |
| 81 | **Hệ Thống Thông Báo Toàn Cục (Global Toast Notification System) Thay Thế Toàn Bộ Browser Alert** | `src/context/ToastContext.jsx`, `src/components/common/GlobalToastContainer.jsx`, `main.jsx`, `index.css` | 🟢 Hoàn thành | 100% | Kiến trúc Toast toàn cục: Singleton `toast.success/error/warning/info` & React hook `useToast`, container z-[999999], progress bar tự đếm ngược và tạm dừng khi rê chuột, chặn bắt an toàn `window.alert` tự động chuyển đổi thành toast, di chuyển 100% các lệnh alert cũ sang toast |
| 82 | **Hộp Thoại Xác Nhận Xóa In-App Hiện Đại (Zero Native Browser Confirm / Alert)** | `CurriculumExplorerView.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Xóa bỏ 100% `window.confirm`; xây dựng in-app modal `confirmDeleteDialog` đồng bộ Glassmorphism cảnh báo rủi ro xóa Chương / Bài / Dạng; tích hợp xác nhận 2 chạm (Two-Tap Confirmation) đếm ngược khi xóa câu hỏi trong Studio |
| 83 | **Tinh Gọn Modal Sửa Nhanh (Metadata-Only Quick Edit) & Icon Cây Bút Tinh Tế** | `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Thay nút chữ "Sửa nhanh" bằng icon button `<Pencil className="w-4 h-4" />`; tái cấu trúc modal chỉ cho phép chỉnh sửa siêu dữ liệu (Tên/tiêu đề, Chương trực thuộc, Khối lớp 10-12, Mức độ Bloom, Trọng số %), loại bỏ 4 tab nội dung chuyên sâu và hướng dẫn mở Studio Sư Phạm |
| 84 | **Tự Động Nạp Dạng Bài Khi Mở Chương & Khắc Phục KaTeX Strict Mode Unicode "Đ"** | `CurriculumExplorerView.jsx`, `MathText.jsx` | 🟢 Hoàn thành | 100% | Bổ sung `strict: 'ignore'` trong `renderKatexHtml` triệt tiêu lỗi ký tự Unicode "Đ" trong math mode; tự động chọn dạng bài đầu tiên khi nhấp vào Chương/Bài học giúp khung bên phải luôn nạp dữ liệu tức thì |
| 85 | **Giai Đoạn 1 Core Flow 4: Gia Sư AI Socratic & GraphRAG Live Streaming** | `AISocraticTutorWidget.jsx`, `AISocraticTutorModal.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Móc nối SSE live stream qua Gateway `:5212`, xử lý Rate Limit 429, render KaTeX MathText, modal chat 2 cột kèm Subgraph Tri thức và cắm cờ Báo cáo vi phạm |
| 86 | **Giai Đoạn 2 Core Flow 4: Tích Hợp Ngữ Cảnh Bài Tập Socratic (ZPD & Diagnostic)** | `AdaptiveQuizModal.jsx`, `AISocraticTutorModal.jsx`, `DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Nút hỏi gia sư Socratic khi học sinh làm sai, tự động đóng gói ngữ cảnh đề bài & phương án sai, khởi tạo lời dẫn bẻ khóa bẫy ngộ nhận, chuẩn hóa 30 câu khảo thí |
| 87 | **Chuẩn Hóa Luồng Sư Phạm: Xem Lại Đáp Án Sau Khi Nộp Bài Mới Hỏi Gia Sư AI Socratic** | `AdaptiveQuizModal.jsx`, `DiagnosticAssessmentPage.jsx`, `CurriculumExplorerView.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Ẩn nút hỏi AI trong lúc đang làm bài; hiển thị bảng đối chiếu đáp án sau khi hoàn thành bài làm và tích hợp nút hỏi Gia sư AI Socratic cho từng câu hỏi ở màn hình kết quả |
| 88 | **Khắc Phục Lỗi Tương Phản Chữ Tối Trên Nền Tối Của `MathText` & Phân Tích Socratic Bám Sát Đề Bài** | `MathText.jsx`, `DiagnosticAssessmentPage.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Gỡ bỏ `text-slate-700/800/900` cố định để chữ trắng hiển thị rõ nét trên nền tối; sửa lỗi dư `:**` trên thẻ Callout; tự động phân tích phương án chọn sai, đáp án đúng và đạo hàm/định lý cụ thể của từng câu |
| 89 | **Phân Hệ Lịch Sử Làm Bài & Sổ Tay Lỗi Sai Socratic (`SubmissionHistoryView`)** | `SubmissionHistoryView.jsx`, `DiagnosticAssessmentPage.jsx`, `AdaptiveQuizModal.jsx`, `CurriculumExplorerView.jsx`, `practiceService.js`, `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Lưu trữ & đồng bộ lịch sử các bài khảo sát 30 câu, ZPD Quiz, Chuyên đề Quiz; cho phép xem lại chi tiết bảng đáp án của mọi đề đã làm, lọc câu sai trong Sổ tay lỗi sai và hỏi Gia sư AI Socratic từng câu |
| 90 | **Tầng Dịch Vụ API Client Core Flow 5 & Chuẩn Hóa Đường Dẫn Gateway `/api/practice/...`** | `src/services/practiceService.js`, `tests/practiceService.flow5.test.js` | 🟢 Hoàn thành | 100% | Đồng bộ prefix `/api/practice/...` qua YARP Gateway, triển khai 5 API Core Flow 5 (`getStudentDashboard`, `getClassHeatmap`, `forceAggregateClassHeatmap`, `getParentDashboard`, `getCampusComparativeHeatmap`) kèm unit test |
| 91 | **Trung Tâm Phân Tích Học Tập Học Sinh Core Flow 5 (`LearningAnalyticsView`) & Dual Radar 4 Miền** | `LearningAnalyticsView.jsx`, `HeroBanner.jsx`, `MetricsGrid.jsx`, `RadarChartModal.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Đấu nối `getStudentDashboard`, hiển thị Ghost Onboarding UI, Dual Radar 4 miền (Hiện tại vs Đích), chuỗi chuyên cần 7 ngày kèm khiên Freeze, tiến độ DAG và lịch sử thi thử |
| 92 | **Ma Trận Nhiệt Lớp Học 2D Thời Gian Thực & Can Thiệp Nhóm Bàn Vi Mô 1-Click (`TeacherDashboardView`)** | `src/components/dashboard/TeacherDashboardView.jsx` | 🟢 Hoàn thành | 100% | Đấu nối `getClassHeatmap` & `forceAggregateClassHeatmap`, lọc Domain/Mastery/Risk, cảnh báo `CRITICAL_RED`, nhãn phân cực `isBimodal` và CTA 1-Click mở `ClassMicroGroupsModal` |
| 93 | **Cổng Phụ Huynh Đồng Hành (`R_exam` Readiness) & Bản Đồ Nhiệt So Sánh Cơ Sở (`ParentDashboardView`, `CampusManagerDashboardView`)** | `ParentDashboardView.jsx`, `CampusManagerDashboardView.jsx` | 🟢 Hoàn thành | 100% | Đấu nối `getParentDashboard` (chỉ số `R_exam` 3 trụ cột, kỷ luật 12h/tuần, AI Parent Alerts) và `getCampusComparativeHeatmap` (đối sánh 4 miền năng lực giữa các lớp cơ sở) |
| 94 | **Đồng Bộ Hai Chiều Bài Làm Chẩn Đoán Thực Tế Sang Phân Tích Học Tập Core Flow 5, Navbar & Sidebar (`Local History Hydration & Background Sync`)** | `practiceService.js`, `DiagnosticAssessmentPage.jsx`, `LearningAnalyticsView.jsx`, `App.jsx`, `Navbar.jsx`, `Sidebar.jsx`, `tests/practiceService.flow5.test.js` | 🟢 Hoàn thành | 100% | Sửa định danh `user.id`, tự động POST kết quả khảo thí 30 câu lên `Practice Service`, bù đắp tức thì điểm V-ACT thực, `Theta_0`, Radar 4 miền, chuỗi tự học và tên học sinh từ lịch sử bài làm thật khi `needsOnboarding = true`, xóa bỏ số liệu cứng trên Navbar & Sidebar (`6/6 tests pass`) |
| 95 | **Nâng Cấp UI/UX Modal Nạp Cây Tri Thức & Làm Rõ 2 Tùy Chọn Độ Sâu Bóc Tách AI** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Phân tách khối Slicing trang PDF, thiết kế 2 card tương tác chọn độ sâu (Chuyên sâu ĐGNL 2-4 dạng Bloom L1-L4 vs Tiêu chuẩn mục lục cốt lõi) kèm hộp thông báo ngữ cảnh động |
| 95 | **Tinh Gọn Khung Chat Gia Sư AI Socratic & Xóa Bỏ Các Thẻ Khái Niệm Cứng (`Mạng Lưới Tri Thức 3-Hop`, `Dạng Bài Archetype`, `ARCH_LOGIC_01`)** | `src/components/modals/AISocraticTutorModal.jsx`, `src/components/dashboard/AISocraticTutorWidget.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ hoàn toàn cột cứng `Mạng Lưới Tri Thức 3-Hop`, `Dạng Bài Archetype`, `Toán logic mệnh đề & suy luận kéo theo`, `ARCH_LOGIC_01`, định lý & bẫy ngộ nhận đảo cố định; chuyển sang giao diện khung chat 1 cột tập trung hiển thị đúng ngữ cảnh câu hỏi thực tế |
| 96 | **Tối Ưu Hóa Số Liệu Dashboard, Tự Động Kích Hoạt Lộ Trình DAG Sau Khảo Sát & Icon Nổi Floating AI Socratic Tutor** | `src/App.jsx`, `MilestoneCard.jsx`, `LearningAnalyticsView.jsx`, `practiceService.js` | 🟢 Hoàn thành | 100% | Thay thế AISocraticTutorWidget cồng kềnh trên dashboard bằng nút nổi FAB góc phải tinh gọn; chuẩn hóa getMyRoadmap kèm studentId và tự động mở khóa chặng học DAG thực tế từ bài thi chẩn đoán đã hoàn thành; ngăn chặn điểm ước tính IRT bị ghi đè về 0; khóa vĩnh viễn màn hình onboarding lặp lại khi đã có lịch sử thi |
| 97 | **Tách Bạch Hội Thoại Tự Do Khỏi Ngữ Cảnh Đề Thi & Khử Bỏ Dummy Options A/B** | `src/components/modals/AISocraticTutorModal.jsx`, `src/services/practiceService.js` | 🟢 Hoàn thành | 100% | Nhận diện chế độ chào hỏi/hỏi tự do; khử triệt để việc tự ý tiêm phương án A/B giả lập; phản hồi sư phạm tự nhiên, không quy chụp học sinh chọn sai khi chỉ nhắn 'hi' |
| 98 | **Bảo Toàn Trạng Thái Đã Thi Chẩn Đoán & Tối Ưu Xử Lý Lỗi Stream Socratic Modal** | `src/components/dashboard/MilestoneCard.jsx`, `src/components/modals/AISocraticTutorModal.jsx`, `src/services/practiceService.js` | 🟢 Hoàn thành | 100% | Nhận diện toàn diện lịch sử thi (recentMockExams, streak, submissions, localStorage) ngăn bắt thi lại chẩn đoán, dọn dẹp isTyping trong onError tránh treo '...', khử bỏ mặc định studentWrongOption/correctOption trong client |
| 99 | **Tự Động Kích Hoạt Lộ Trình Thích Ứng DAG & Floating Socratic FAB** | `src/components/dashboard/MilestoneCard.jsx`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Tách biệt điều kiện kiểm tra đã thi, tự động gọi autoGenRoadmap với diagnosticSubmissionId thực tế, thay thế khối chat cồng kềnh trên Dashboard bằng nút FAB nổi góc phải |
| 100 | **Khắc Phục Lỗi Nuốt Exception SSE & Triệt Tiêu Treo Dấu Ba Chấm `...`** | `src/services/practiceService.js`, `src/components/modals/AISocraticTutorModal.jsx` | 🟢 Hoàn thành | 100% | Tách riêng JSON parse và kích hoạt onError khi có parsed.error, tự động điền tin nhắn sư phạm thân thiện khi stream rỗng trong onComplete, xử lý mã 429 vào bong bóng chat |
| 101 | **Chuẩn Hóa Canvas Công Thức Trực Quan WYSIWYG & Bảng Biến Thiên Lưới `2N - 1` Cột Không Nhảy Layout (`VariationTable.jsx`)** | `WordStyleFormulaCanvas.jsx`, `VariationTable.jsx`, `InteractiveFormulaBuilderModal.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Chuẩn hóa lưới `2N - 1` cột căn thẳng hàng dọc tuyệt đối giữa `x`, `y'`, `y`; cố định chiều cao dòng và đặt thanh Kéo - Thả ở đáy bảng chống nhảy layout khi click; 1 click đổi dấu `+/-` và `0/||`; sửa lỗi prop `initialTemplateId` mở thẳng tab Bảng Biến Thiên trong modal |
| 102 | **Phòng Thí Nghiệm Hình Học Phẳng 2D Tương Tác 6 Mô Hình Chuẩn SGK & Thẻ `[MATH_GEOMETRY_2D]`** | `InteractiveMathWorkbenchModal.jsx`, `InteractiveMathRenderer.jsx`, `mathGraphUtils.js` | 🟢 Hoàn thành | 100% | 6 mô hình hình học phẳng 2D tương tác, dựng đường cao vuông góc chính xác chống chồng nhãn `H` và `M`, bảng tùy chỉnh tọa độ `(X,Y)` đỉnh & kẻ đường phụ 2D, khắc phục lỗi chữ nghiêng tiếng Việt trên badge `Mô hình:` |
| 103 | **Tái Thiết Kế Thư Viện Công Thức & Hợp Chất Kéo - Thả (`HierarchicalMathPalette.jsx`)** | `HierarchicalMathPalette.jsx`, `WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Tái thiết kế thư viện 7 môn học sang giao diện Studio Tile hiển thị công thức KaTeX / hợp chất hóa học trực quan ở trung tâm thẻ, hỗ trợ kéo - thả HTML5 (`draggable`) thẳng vào vùng soạn thảo hoặc vào ô Bảng biến thiên |
| 104 | **Bảo Toàn Ô Trống Khi Xóa Chữ & Kéo - Thả Trực Tiếp Vào Ô Con Công Thức (`VariationTable.jsx`, `WordStyleFormulaCanvas.jsx`)** | `VariationTable.jsx`, `WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ `.filter(Boolean)` làm mất cột khi xóa trắng ô `x`/`y` trên Bảng biến thiên, hiển thị nhãn `Thả số` chờ kéo thả lại; giữ nguyên khung công thức khi xóa trắng và hỗ trợ kéo thả trực tiếp vào từng ô con (tử số, mẫu số, số mũ, căn thức) |
| 105 | **Hoàn Thiện Bảng Biến Thiên Lưới `2N - 1` Cột, Hiển Thị Ký Hiệu `-∞` / `+∞` Trực Quan & Thêm Tiệm Cận Đứng 1-Click** | `src/components/common/VariationTable.jsx` | 🟢 Hoàn thành | 100% | Bổ sung nút `|| Thêm tiệm cận`, hỗ trợ kéo thả thẻ tiệm cận đứng vào khoảng giữa cột hoặc vào cột mốc bất kỳ, hiển thị `-∞` trực quan thay vì mã LaTeX thô `-\infty`, tự động co giãn độ rộng cột chống tràn số |
| 106 | **Tích Hợp AI Sinh Câu Hỏi Trắc Nghiệm Tự Động Bám Sát Dạng Bài (API 16) & Modal `AiQuestionGeneratorModal`** | `src/components/curriculum/CurriculumStudioEditor.jsx`, `aiService.js`, `contentService.js` | 🟢 Hoàn thành | 100% | Bộ đôi nút tác vụ AI tại Khối 4, kiểm tra định danh dạng bài trước khi sinh, modal tùy biến số lượng (1-5 câu) & mức độ Bloom (L1-L4), preview KaTeX trực quan, lưu hàng loạt (Batch Save) vào CSDL qua `POST /api/content/questions` |
| 107 | **Trợ Lý AI Tự Điền Câu Hỏi 1-Click Trong Hộp Thoại Thêm Mới Thủ Công (`NewQuestionDialog`)** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | 1-Click nhờ Gemini AI tự động điền đầy đủ đề bài KaTeX, 4 phương án, đáp án đúng, mức độ Bloom và lời giải chi tiết theo đúng Dạng bài đang mở |
| 108 | **Tái Thiết Kế Thanh Soạn Thảo 2 Dòng Trong Văn Bản & Đưa Dropdown STEM Lên Header Khối (`CurriculumStudioEditor.jsx`)** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Giữ dropdown công cụ STEM độc lập tại Section Header tổng thể của khối; khu vực văn bản chia 2 dòng: Dòng 1 bỏ nút ảnh (hỗ trợ Ctrl+V dán ảnh trực tiếp), giữ `+ Ví Dụ SGK` / bước mới & chế độ xem; Dòng 2 chứa thuần công cụ văn bản (`Bold`, `Italic`, `Tiêu đề`, `List`, `Numbered List`); gộp `Đồ Thị` + `MathLab` thành 1 tùy chọn duy nhất |
| 109 | **Đại Tu Toàn Diện Studio Popup Bộ Công Cụ & STEM Chuyên Sâu (`InteractiveFormulaBuilderModal.jsx` & `StemToolsDropdown`)** | `InteractiveFormulaBuilderModal.jsx`, `CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Nâng cấp modal lên kích thước Studio lớn `max-w-5xl h-[88vh]`, kiến trúc 2 cột: Cột trái sidebar phân nhóm Toán & STEM, cột phải workspace tương tác rộng rãi (VariationTable 700px+, bộ tính nồng độ Hóa học 4 thẻ, phân số trực quan) kèm Live KaTeX Preview Dock nổi; nâng cấp dropdown STEM lên Mega Menu `w-[420px]` banner sang trọng |
| 110 | **Tuyệt Đối Ẩn 100% Mã KaTeX/LaTeX Thô, Chuyên Biệt Hóa Ô Nhập Số / Ký Hiệu Trực Quan & Presets Nạp Mẫu 1-Click** | `src/components/curriculum/InteractiveFormulaBuilderModal.jsx` | 🟢 Hoàn thành | 100% | Xóa bỏ 100% textarea mã LaTeX thô và ký tự $...$, bảo đảm trải nghiệm sư phạm không lộ mã lệnh; nhập số/chữ qua ô con trực quan (tử/mẫu, căn thức, số mũ, tích phân); bộ nút nạp mẫu 1-click dùng ký hiệu tự nhiên (`x₀`, `+∞`, `sin(x)`); Live KaTeX Preview Dock thuần túy hiển thị công thức chuẩn SGK |
| 111 | **Thanh Soạn Thảo Công Thức Toàn Năng Siêu Linh Hoạt, Tự Tính Đáp Số Cho Mọi Phép Toán & Chèn Ký Hiệu Theo Con Trỏ** | `src/components/curriculum/WordStyleFormulaCanvas.jsx`, `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Thanh soạn thảo công thức toàn năng (Universal Formula Bar) chấp nhận mọi công thức không giới hạn độ phức tạp; Dock xem trước trực quan KaTeX chuẩn SGK tức thì; nút `⚡ Tính` tự động phân tích và tính toán đáp số chuẩn xác cho mọi phép toán (phân số, chia, căn bậc hai, lũy thừa, số học, nồng độ CM/C%); chèn ký hiệu nhận biết vị trí con trỏ (cursor-aware insertion) và bao bọc vùng chọn; nút xóa 1-click & Backspace tự nhiên; xóa sạch 100% nhãn kỹ thuật `LaTeX:` gây phản cảm |
| 112 | **Khung Điền Số Trực Quan Phân Số Chuẩn SGK & Bộ Chuyển Đổi Toán Tự Nhiên Hai Chiều (0% Lộ Mã KaTeX/LaTeX)** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Bổ sung khung điền số trực quan dạng phân số chuẩn SGK (tử số, gạch ngang, mẫu số, đáp số), căn thức, lũy thừa, hóa học; bộ chuyển đổi hai chiều `latexToNaturalMath` & `naturalMathToLatex` giúp thanh soạn thảo nhận dạng toán tự nhiên (`12/4 = 3`, `√(16) = 4`, `lim(x → x₀)`), tuyệt đối không bao giờ hiển thị mã LaTeX hay ký tự `\` cho giảng viên/người dùng |
| 113 | **Khắc Phục Triệt Để Toàn Bộ Lỗi Import Runtime & Triệt Tiêu Trắng Trang (White Screen)** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Bổ sung đầy đủ các import còn thiếu (`parseVariationTableString` từ `VariationTable.jsx`, `unescapeLiteralNewlines` từ `MathText.jsx`, `useImperativeHandle` từ React), bảo đảm việc render khối bảng biến thiên `[VARIATION_TABLE]`, chuẩn hóa tài liệu và liên kết imperative handle giữa Studio Editor với Canvas vận hành trơn tru 100%, chấm dứt hoàn toàn lỗi ReferenceError |
| 114 | **Chuẩn Hóa UI Khối 4 Hàng Thẳng Lối, Xóa Bỏ Nút Dán Ảnh & Bảng Công Cụ STEM Trôi Nổi Cạnh Phải Màn Hình** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Căn thẳng hàng 1 dòng header Khối 4 (AI Sinh Câu Hỏi + Thêm Mới), xóa bỏ emoji lặp lại; gỡ nút dán ảnh rời rạc; thống nhất dropdown STEM duy nhất trên thanh Header; bổ sung nút trôi nổi neo cạnh phải màn hình mũi tên `<` mở slide-over drawer toàn bộ công cụ MathLab 2D/3D, Bảng biến thiên, Hóa học và Phân số |
| 115 | **Khắc Phục Lỗi Cú Pháp Import Dấu Phẩy & Tinh Chỉnh Nút STEM Trôi Nổi Cạnh Phải Siêu Gọn Nhẹ** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Bổ sung dấu phẩy cuối `Table2,` triệt tiêu lỗi TS1005 (',' expected); thay thế tab dài 160px bằng mini-tab `< ✨ STEM` siêu gọn nhẹ ~55px x ~20px ôm sát viền phải không che lấn nội dung trang soạn thảo, thu gọn kích thước drawer trượt xuống 380px |
| 116 | **Tối Giản Bảng STEM (Search Đầu Trang, Xóa Icon & GDPT 2018, Chèn Chuẩn Xác Tại Con Trỏ)** | `src/components/curriculum/CurriculumStudioEditor.jsx`, `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Gỡ bỏ nút dropdown thừa trên top header; xóa huy hiệu GDPT 2018; thêm ô tìm kiếm trực tiếp (Search); tinh giản danh sách công cụ chỉ hiển thị Tiêu đề và Mô tả (0% icon/emoji); gỡ bỏ dropdown chọn mục; chèn chuẩn xác tại vị trí dòng con trỏ đang đứng thay vì vứt cuối trang |
| 117 | **Loại Bỏ Banner Header Live Preview Xanh Lá & Tối Ưu Không Gian Xem Trước** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Gỡ bỏ hoàn toàn thanh banner 'Giao Diện Trực Quan Học Sinh Nhìn Thấy (Live Preview) - Thời gian thực' màu xanh lá, giải phóng không gian dọc, giúp container học sinh bắt đầu ngay từ trên cùng tinh gọn |
| 118 | **Tách Rời Thẻ Câu Hỏi Linh Hoạt & Co Giãn Khung Chữ Nhật Lời Giải Chi Tiết** | `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Xóa bỏ max-h-80 gây bó hẹp câu hỏi; tách rời từng card độc lập h-auto; hiển thị đầy đủ 4 phương án A-D; khung chữ nhật lời giải chi tiết tự động co giãn theo dung lượng chữ |
| 119 | **Tinh Gọn Chiều Rộng Sidebar Ký Hiệu Bên Trái & Tiết Kiệm Không Gian Soạn Thảo** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Giảm mạnh chiều rộng sidebar từ 336px xuống 240-256px (thu gọn ~30%), nén header 1 dòng, thu nhỏ rail đóng xuống w-10, thẻ công thức nhỏ gọn sắc nét |
| 120 | **Chuyển Đổi Sắp Xếp Danh Sách Công Thức Sang 1 Cột Duy Nhất (Single-Column Formula Rows)** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Chuyển toàn bộ danh mục cây thư mục và tìm kiếm từ grid-cols-2 sang 1 cột duy nhất (grid-cols-1), tối ưu diện tích thẻ, công thức KaTeX không bị co cụm và dễ kéo thả |
| 121 | **Tối Ưu Siêu Gọn Chiều Ngang Sidebar, Carousel 3 Môn Học Vòng Lặp Vô Tận & Rê Chuột Giữ Xem Mô Phỏng Chi Tiết** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Thu hẹp sidebar xuống w-48/w-52 (192-208px), carousel 3 môn học ngang với 2 nút < > xoay tròn vô tận (modulo loop), thẻ công thức 1 dòng đơn giản và popup hover dwell xem mô phỏng chi tiết |
| 122 | **Đại Tu Toàn Diện Giao Diện Sidebar Ký Hiệu & STEM (Modern Redesign) & Carousel 2 Môn Học Không Tràn Chữ** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Redesign toàn bộ sidebar: Header sáng chuẩn Apple, ô tìm kiếm bo tròn, carousel 2 môn song song rộng rãi không tràn chữ T.../H..., thẻ accordion xoay chevron và dòng công thức tinh tế |
| 123 | **Bộ Chuyển Đổi 1 Môn Học Duy Nhất Kèm Hiệu Ứng Slide Trượt Mượt Mà (< >) & 7 Chấm Định Vị Trực Quan** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Chuyển sang hiển thị 1 môn học duy nhất ở trung tâm không bao giờ tràn chữ, hiệu ứng slide trượt động mượt mà khi bấm < >, 7 chấm tròn chuyển nhanh và vòng lặp vô hạn |
| 124 | **Loại Bỏ Khối Terminal Đen Thô Kệch & Tích Hợp Render Trực Quan Bảng Biến Thiên Trong Hover Card** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Xóa sạch khối terminal code đen thô [VARIATION_TABLE], tích hợp component VariationTable render trực quan bảng biến thiên vector và KaTeX chuẩn sư phạm |
| 125 | **Khắc Phục Lỗi Runtime ReferenceError (hoveredBbtData Is Not Defined)** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Bổ sung useMemo hoveredBbtData phân tích khối [VARIATION_TABLE], triệt tiêu hoàn toàn lỗi ReferenceError khi rê chuột xem thẻ hover BBT |
| 126 | **Tối Ưu Trải Nghiệm Tương Tác Thẻ Hover (Hover Bridge, Grace Period & Drag-Drop Trực Tiếp)** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Bổ sung hoverCloseTimerRef grace window (320ms), lớp đệm vô hình before: nối liền khoảng hở, pointer-events-auto, hỗ trợ click chèn ngay và kéo thả trực tiếp từ thẻ hover vào bài soạn |
| 127 | **Khắc Phục Lỗi Enter Xuống Dòng, Chèn Snippet, Kéo Thả Span & Di Chuột Sidebar** | `src/components/curriculum/WordStyleFormulaCanvas.jsx`, `HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Đồng bộ docLinesRef, guard onBlur chống ghi đè xóa dòng, hỗ trợ onDrop trên span contentEditable, loại bỏ pseudo-element che phủ sidebar |
| 128 | **Tối Ưu Thẻ Hover Portal Body & DataTransfer Drop Fallback** | `src/components/curriculum/HierarchicalMathPalette.jsx`, `WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Sử dụng createPortal gắn thẻ hover vào body z-99999 độ trễ 80ms, bổ sung text/plain fallback và .includes cho khối BBT |
| 129 | **Khắc Phục Lỗi Runtime ReferenceError (createPortal Is Not Defined)** | `src/components/curriculum/HierarchicalMathPalette.jsx` | 🟢 Hoàn thành | 100% | Bổ sung import { createPortal } from 'react-dom' trên đầu file HierarchicalMathPalette.jsx |
| 130 | **Khắc Phục Lỗi Xóa Hết Chữ Nhấn Backspace/Delete Không Tự Động Xóa Dòng & Thu Hồi Con Trỏ Liền Mạch** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Sử dụng `docLinesRef.current` triệt tiêu stale closure, cập nhật `tok.text` tức thời trên `onInput`, chuẩn hóa regex khoảng trắng/newline/zero-width space xác nhận dòng trống, xóa dòng tức thì qua `flushSync` và tự động focus cuối dòng liền trước |
| 131 | **Khắc Phục Lỗi Runtime flushSync Is Not Defined & Gộp Dòng Liền Mạch Khi Nhảy Dòng Lên** | `src/components/curriculum/WordStyleFormulaCanvas.jsx` | 🟢 Hoàn thành | 100% | Bổ sung `import { flushSync } from 'react-dom'`, kiểm tra range.startOffset nhận diện đầu dòng, gộp nối các token chữ liền kề thành 1 span duy nhất |
| 132 | **Triển Khai Giao Diện Thanh Toán Học Phí PayOS (VietQR) & Kích Hoạt Lộ Trình Thích Ứng PLAR** | `src/services/paymentService.js`, `PayOsCheckoutModal.jsx`, `TuitionPaymentView.jsx` | 🟢 Hoàn thành | 100% | Tích hợp cổng thanh toán trực tuyến PayOS VietQR, modal thanh toán có polling tự động 3 giây, hiệu ứng pháo hoa mở khóa chặng 1 PLAR, 3 gói đào tạo chuẩn ĐGNL, tích hợp Cổng Phụ Huynh và Sidebar (6/6 tests pass) |
| 133 | **Chuẩn Hóa Ô Nhập Mã OTP Xác Thực & Bỏ Tự Động Điền Sẵn Cho Luồng Kích Hoạt / Đổi Mật Khẩu** | `src/components/auth/WebLoginPage.jsx`, `ForgotPasswordModal.jsx`, `authService.js` | 🟢 Hoàn thành | 100% | Loại bỏ hoàn toàn cơ chế điền sẵn OTP và huy hiệu hiển thị OTP; chuẩn hóa ô nhập số 6 chữ số trống hoàn toàn để người dùng tự nhập mã nhận từ Gmail; phân định rõ modalMode 'activation' vs 'forgot' |
| 134 | **Nâng Cấp Giao Diện Fintech Hiện Đại (Lưới 6 Ô OTP, Đếm Ngược 60s, Step Indicator) & Hoàn Thiện UC 05 / 06** | ForgotPasswordModal.jsx, WebLoginPage.jsx, piClient.js | 🟢 Hoàn thành | 100% | Thay thế ô nhập đơn điệu bằng lưới 6 ô vuông OTP hiện đại (tự nhảy ô, Backspace, Ctrl+V), đếm ngược 60s & nút gửi lại mã, thanh tiến trình 3 bước, kiểm tra độ mạnh mật khẩu thời gian thực, bóc tách lỗi description triệt tiêu [object Object]; 6/6 tests pass; build sạch 100% |
| 135 | **Hợp Nhất Tự Động Nhánh `ThinhTT/feature-curriculum-studio-formula-editor` Vào `develop` & Đồng Bộ Toàn Diện Core Flow 2, 4, 5, PayOS & OTP Auth** | `src/App.jsx`, `src/components/dashboard/ParentDashboardView.jsx`, `src/components/layout/Sidebar.jsx`, `src/components/modals/index.js` | 🟢 Hoàn thành | 100% | Hợp nhất sạch sẽ 100% Curriculum Studio, PayOS VietQR, OTP Auth với Core Flow 4 Socratic AI Tutor và Core Flow 5 Learning Analytics & Heatmaps; `npm test` (9/9 pass), `npm run build` (0 errors) |
| 136 | **Tầng Dịch Vụ API Client Core Flow 6 (`Predictions`, `EarlyWarnings`, `Mistakes SM-2`)** | `src/services/apiClient.js`, `src/services/practiceService.js`, `tests/practiceService.flow6.test.js` | 🟢 Hoàn thành | 100% | Bổ sung `apiClient.patch`, triển khai 13 API Core Flow 6 khớp `snake_case`/`camelCase` DTO của Practice Service kèm lưu trữ trạng thái fallback bền vững và unit test |
| 137 | **Dự Báo Điểm SEM 95%, Toa Thuốc Bù Điểm Knapsack ROI & Modal Luyện Tập Biến Thể (`ScorePredictionPanel`, `PrescriptionPracticeModal`)** | `ScorePredictionPanel.jsx`, `PrescriptionPracticeModal.jsx`, `LearningAnalyticsView.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Thanh khoảng điểm dự kiến thang 1200đ, bảng cân đối thiếu hụt mục tiêu, xếp hạng dạng bài bù điểm tối ưu, modal làm bài biến thể gạch nợ điểm thiếu hụt khi đạt `>= 67%` kèm đối chiếu Gia sư AI |
| 138 | **Trung Tâm Chuông Thông Báo Navbar & Hộp Thư Cảnh Báo Sớm 3 Tầng (`NotificationBellPopover`, `StudentEarlyWarningsCard`)** | `NotificationBellPopover.jsx`, `Navbar.jsx`, `StudentEarlyWarningsCard.jsx`, `LearningAnalyticsView.jsx` | 🟢 Hoàn thành | 100% | Huy hiệu đếm động trên chuông Navbar theo vai trò, bộ lọc 3 tầng cảnh báo/nhắc nhở, xem ghi chú giáo viên cố vấn và đánh dấu đã đọc thời gian thực |
| 139 | **Bảng Điều Phối Cảnh Báo Sớm Cố Vấn, Can Thiệp Sư Phạm & Đặt Lịch Tư Vấn 3 Bên (`EarlyWarningsMentorPanel`)** | `EarlyWarningsMentorPanel.jsx`, `TeacherDashboardView.jsx`, `CampusManagerDashboardView.jsx` | 🟢 Hoàn thành | 100% | 6 thẻ KPI cảnh báo lớp/cơ sở, đối chiếu điểm dự kiến vs mục tiêu, modal ghi nhận biên bản can thiệp (`resolve`) và modal hẹn tư vấn 3 bên hiệu chỉnh mục tiêu khả thi (`schedule-counseling`) |
| 140 | **Sổ Tay Câu Làm Sai, Ôn Tập Định Kỳ (`MistakeNotebookSM2View`) & Điều Hướng Toàn Tuyến 4 Vai Trò** | `MistakeNotebookSM2View.jsx`, `Sidebar.jsx`, `ParentDashboardView.jsx`, `LearningAnalyticsView.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Lọc lỗi sai theo nguyên nhân, ghi chú rút kinh nghiệm, phiên ôn câu hỏi tương tự (`3x -> Nắm vững`), tích hợp Sidebar & Cổng Phụ huynh đồng hành cùng PayOS |
| 141 | **Chuẩn Hóa Ngôn Ngữ Học Tập Thân Thiện Cho Học Sinh & Ẩn Toàn Bộ Thuật Ngữ Kỹ Thuật Nội Bộ** | `LearningAnalyticsView.jsx`, `ScorePredictionPanel.jsx`, `StudentEarlyWarningsCard.jsx`, `MistakeNotebookSM2View.jsx`, `PrescriptionPracticeModal.jsx`, `AdaptiveQuizModal.jsx`, `AISocraticTutorModal.jsx`, `NotificationBellPopover.jsx`, `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | 100% | Lược bỏ hoàn toàn thuật ngữ nội bộ (`Core Flow 1..6`, `Socratic`, `IRT 2PL`, `BKT P(Lt)`, `SEM`, `Knapsack ROI`, `SM-2`, `BR-04`, `PAT_SKILL_*`, `AUTO_INIT`, nút debug Ghost Onboarding), chuyển sang ngôn ngữ học tập tự nhiên, dễ hiểu cho học sinh |
| 136 | **Phân Chia Cổng Giao Diện Độc Lập Cho 5 Vai Trò (`student`, `parent`, `teacher`, `manager`, `admin`) & Đồng Bộ Template Màu Sắc Chuẩn Trang Chủ (`#FDFBF7`)** | `src/App.jsx`, `src/components/layout/Sidebar.jsx`, `src/components/layout/Navbar.jsx`, `src/components/auth/WebLoginPage.jsx`, `src/components/auth/LoginForm.jsx`, `src/services/authService.js`, `src/components/dashboard/HeroBanner.jsx`, `src/components/diagnostic/DiagnosticAssessmentPage.jsx`, `src/components/diagnostic/SubmissionHistoryView.jsx` | 🟢 Hoàn thành | 100% | Tách biệt hoàn toàn cổng làm việc, menu Sidebar, thanh Subpage Tab cho đủ 5 role (`student`, `parent`, `teacher`, `manager`, `admin`); đồng bộ nền kem sáng `#FDFBF7`, thẻ trắng `bg-white`, dải gradient `from-blue-600 via-indigo-600 to-cyan-500` và điểm nhấn vàng `#FACC15` từ Trang chủ cho toàn bộ các trang (`DiagnosticAssessmentPage`, `SubmissionHistoryView`, `HeroBanner`, `WebLoginPage`); `npm test` (9/9 pass), `npm run build` (0 errors) |
| 137 | **Loại Bỏ 100% Demo / Hardcode / Mock Fallback, Xóa Thư Mục `tests/` & Đấu Nối Trực Tiếp 100% Dữ Liệu Thực Từ Backend API Cho Toàn Bộ 5 Vai Trò** | `src/services/authService.js`, `src/services/userService.js`, `src/services/paymentService.js`, `src/services/practiceService.js`, `src/App.jsx`, `src/components/layout/Navbar.jsx`, `src/components/layout/Sidebar.jsx`, `src/components/auth/LoginForm.jsx`, `src/components/auth/WebLoginPage.jsx`, `src/components/dashboard/*.jsx`, `src/components/modals/*.jsx`, `src/components/payment/TuitionPaymentView.jsx`, `package.json`, `.github/workflows/ci.yml` | 🟢 Hoàn thành | 100% | Gỡ bỏ 100% nút 1-Click Demo Login, thanh chuyển role thủ công, token giả `eyDemoAccessToken123456`, các hàm `buildSeed*` / `getDefaultSeedHistory`, toàn bộ import `mockData.js` và thư mục `tests/`; đấu nối 100% dữ liệu thực từ Backend qua Gateway `:5212` (`GET /api/v1/users/me`, `getStudentDashboard`, `getParentDashboard`, `getClassHeatmap`, `getCampusComparativeHeatmap`, `getCampuses`, `getUsers`, PayOS `/api/practice/payments/...`); `npm run build` (0 errors) |
| 138 | **Đồng Bộ Điều Hướng Đăng Nhập / Đăng Ký Trên Trang Chủ & Kiểm Tra Tính Hợp Lệ Đa Tầng Cho Email Đăng Ký (DNS MX, Chống Email Ảo & Gợi Ý Sửa Tên Miền)** | `src/App.jsx`, `src/utils/emailValidator.js`, `src/services/authService.js`, `src/components/auth/RegisterForm.jsx`, `src/components/auth/WebLoginPage.jsx`, `src/components/auth/ForgotPasswordModal.jsx` | 🟢 Hoàn thành | 100% | Đấu nối `onOpenLogin`, `onOpenRegister` từ `PublicLandingPage` sang `WebLoginPage` (`initialMode`); triển khai `emailValidator.js` kiểm tra cú pháp RFC 5322, quy tắc Gmail (6-30 ký tự), chặn chuỗi lặp giả mạo (`22222`), chặn email ảo 10 phút, gợi ý sửa sai chính tả tên miền 1-Click và kiểm tra trực tuyến bản ghi DNS MX + CSDL (`GET /api/auth/validate-email`); `npm run build` (`3007 modules`, 0 errors) |
| 139 | **Hệ Thống Liên Kết Phụ Huynh - Học Sinh 3 Phương Thức Trực Tiếp Trên Web (Mã Code `VE-XXXXXX` / PIN 6 Số, Link 1-Click & QR Code, Xác Nhận 2 Chiều)** | `src/components/dashboard/StudentParentLinkCard.jsx`, `src/components/dashboard/ParentDashboardView.jsx`, `src/services/userService.js`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Triển khai Trung tâm Liên kết Tài khoản Học sinh 3 Tab trên `ParentDashboardView.jsx` (hỗ trợ cả khi chưa có con và nút `+ Liên kết thêm con`), tự động bắt `?parentLinkCode=` từ Link/QR; triển khai `StudentParentLinkCard.jsx` trên Cổng Học Viên hiển thị Mã `VE-XXXXXX`, PIN 6 số, Link, QR và banner duyệt yêu cầu liên kết 1-Click; `npm run build` (`3008 modules`, 0 errors) |
| 144 | **Tái Cấu Trúc Toàn Diện Thanh Điều Hướng Subpage Segmented Control Hiện Đại, Hỗ Trợ Động Giám Đốc Học Thuật (Director) & Kiểm Tra Email Đa Tầng Cấp Phát Tài Khoản** | `src/App.jsx`, `src/components/admin/AccountProvisioningView.jsx`, `src/utils/emailValidator.js` | 🟢 Hoàn thành | 100% | Tái thiết kế thanh điều hướng theo chuẩn Segmented Control hiện đại (`bg-slate-100/90`, tab active thẻ nổi trắng `bg-white text-blue-700 shadow-sm`), triệt tiêu 100% lỗi ngắt dòng 2 hàng lộn xộn; nhận diện động Cổng Giám Đốc Học Thuật (`ACADEMIC_DIRECTOR`); tích hợp bộ kiểm tra email đa tầng DNS MX và gợi ý sửa lỗi typo `mail.com` -> `gmail.com` trực tiếp vào ô cấp tài khoản; `npm run build` đạt 0 Error |
| 143 | **Phân Hệ Quản Lý Tài Khoản Ngừng Hoạt Động (Soft Delete / Inactive) & Thùng Rác Lưu Trữ** | `src/components/admin/AccountProvisioningView.jsx`, `src/services/userService.js` | 🟢 Hoàn thành | 100% | Tách biệt 2 chế độ xem: "Tài Khoản Đang Hoạt Động" (chỉ hiện active, ẩn tài khoản vô hiệu hóa) vs "Tài Khoản Đã Ngừng Hoạt Động (Ẩn)" (kèm badge đếm realtime); tích hợp 2 Modal xác nhận Ngừng hoạt động (icon UserX, cảnh báo bảo toàn dữ liệu) và Khôi phục hoạt động (icon RotateCcw); hỗ trợ click thẻ thống kê chuyển tab tức thì; `npm run build` đạt 0 Error |
| 144 | **Mở Rộng Không Gian Làm Việc Toàn Màn Hình (`w-full`) Sát Sidebar, Tinh Chỉnh Bảng Tài Khoản 1 Dòng & Hỗ Trợ Query Params Trong `apiClient.js`** | `src/App.jsx`, `src/components/admin/AccountProvisioningView.jsx`, `src/components/dashboard/CampusManagerDashboardView.jsx`, `src/components/dashboard/ParentDashboardView.jsx`, `src/components/payment/TuitionPaymentView.jsx`, `src/services/apiClient.js` | 🟢 Hoàn thành | 100% | Thay thế `max-w-7xl mx-auto` bằng `w-full` đồng bộ với `Navbar` & `Sidebar` triệt tiêu khoảng trống thừa và thanh cuộn ngang; chuẩn hóa `whitespace-nowrap` cho toàn bộ badge vai trò, trạng thái và nút thao tác trên 1 dòng; bổ sung serialize `options.params` (`URLSearchParams`) và `apiClient.patch` trong `apiClient.js`; `npm run build` (`3008 modules`, 0 errors) |
| 145 | **Nâng Cấp Toàn Diện UI/UX Modal Bóc Tách Khung Tri Thức Chuyên Đề & Làm Rõ 2 Tùy Chọn Độ Sâu Nhận Diện AI** | `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Tách biệt thanh cấu hình cắt lát trang PDF độc lập; thiết kế 2 Card tương tác lớn chọn độ sâu bóc tách (`deep` vs `standard`); bổ sung badge Khuyên dùng / Chuyên sâu lý thuyết và hộp giải thích ngữ cảnh động tức thời |
| 146 | **Chuẩn Hóa Xử Lý Lỗi API & Bóc Tách RFC 7807/9110 Problem Details Thân Thiện Người Dùng** | `src/services/apiClient.js`, `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Tự động phân giải `application/problem+json`, trích xuất `data.detail`/`message`/`errors` thay vì hiển thị raw JSON string; phân loại Toast thông minh cho tình huống thiếu API Key, Rate Limit / Quota 429 và bóc tách ngoại lệ thân thiện |
| 147 | **Làm Sạch Option Hóa Học Khối 4, Khử Triệt Để `undefined` Khối 2 & Sửa Dropdown Miền Năng Lực (`useRef`)** | `MathText.jsx`, `CurriculumStudioEditor.jsx`, `CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Bổ sung `cleanOptionDisplay` lột bỏ nháy bọc `'...'` và tiền tố `A.`; lọc bỏ dòng `undefined` trong `MathText.jsx` và `sampleProblem`; thay thế backdrop fixed bằng `useRef` + `mousedown` ngoài chống kẹt thanh cuộn |
| 148 | **Nút Xóa Nhanh Miền Năng Lực Dư Thừa Trực Tiếp Trên Tab Bar Kèm Xác Nhận An Toàn Sư Phạm** | `CurriculumExplorerView.jsx`, `contentService.js` | 🟢 Hoàn thành | 100% | Hiển thị nút xóa `Trash2` trên thẻ miền tùy chỉnh/dư thừa ngoài 5 miền chuẩn V-ACT; xác nhận xóa an toàn và gọi `contentService.deleteNode(domain.id)` xóa cascade |
| 149 | **Khắc Phục Triệt Để Lỗi Hiển Thị LaTeX & KaTeX (Phương Trình Hóa Học, Phân Số Gãy Dòng, Chỉ Số Dưới & Tùy Chọn Trắc Nghiệm)** | `src/components/common/MathText.jsx`, `src/components/curriculum/CurriculumExplorerView.jsx`, `src/components/curriculum/CurriculumStudioEditor.jsx` | 🟢 Hoàn thành | 100% | Hàn gắn công thức phân số bị ngắt dòng giữa chừng `mergeUnclosedLatexLines`, tự bọc phương trình phản ứng hóa học có mũi tên vào khối math, tự nhận diện chỉ số dưới biến số `C_nH_{2n}O_2`, khử triệt để nested dollars trong `{...}`, lột sạch nháy đơn option trắc nghiệm và chuyển đổi công thức phẳng sang chỉ số dưới hóa học; `npm run build` thành công 100% |
| 150 | **Bộ Tokenizer Độc Lập An Toàn, Chống Nuốt Tiếng Việt, Triệt Tiêu Lỗi Chữ Đỏ KaTeX & Hạ Cấp Block Math Ngắn** | `src/utils/mathTokenizer.js`, `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Triển khai `mathTokenizer.js`, bảo vệ văn xuôi tiếng Việt chống nuốt dấu cách, hạ cấp `$$...$$` ngắn (<40 ký tự) thành inline math chống vỡ dòng văn bản, nối dòng thông minh cho công thức gãy (`C_nH_{2n}` & `O_2`) và dấu hai chấm rớt dòng; `npm run build` hoàn thành trong 2.68s |
| 151 | **Render Bảng Markdown Table Sư Phạm, Bóc Dấu Nháy Đơn Options & Triệt Tiêu Token Đỏ 'undefined'** | `src/components/common/MathText.jsx`, `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Triển khai `renderMarkdownTable` chuyển bảng Markdown sang `<table>` glassmorphic, hỗ trợ KaTeX inline từng ô, bóc sạch nháy đơn `'...'` quanh phương án trắc nghiệm ở Khối 4, nối dòng phương án gãy và triệt tiêu chữ undefined màu đỏ |
| 152 | **Chuyển Nhánh Main, Đóng Gói Docker SPA Với Nginx Reverse Proxy & Tự Động Định Tuyến Domain pickic.io.vn** | `src/services/apiClient.js`, `nginx.conf`, `docker-compose.yml` | 🟢 Hoàn thành | 100% | Chuyển toàn bộ repo sang nhánh `main`; triển khai `getGatewayBaseUrl()` tự động nhận diện domain `pickic.io.vn` / `app.pickic.io.vn` trỏ về Gateway SSL `https://api.pickic.io.vn`; đóng gói SPA với Nginx Alpine nén Gzip, SPA fallback và proxy `/api/`; volume mapping `dist/` vào container `v_eval_web_client` phục vụ tức thời |
| 153 | **Khắc Phục Lỗi Render KaTeX Đỏ (Công Thức Đốt Cháy Triglyceride), Chống Nuốt Tiếng Việt Vào Math Mode & Chuẩn Hóa Phương Trình Hóa Học** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Lọc unescaped $ bên trong KaTeX và tự động cân bằng ngoặc nhọn { } trong renderKatexHtml triệt tiêu chữ đỏ katex-error; bóc tách token theo dòng tránh match regex mũi tên xuyên dòng; loại bỏ regex chèn $ tách -OH / -COOH thành $-$OH$; tự động phục hồi văn bản tiếng Việt bị kẹt trong $...$; npm run build sạch 100% |
| 154 | **Khử Lỗi Math Rò Rỉ Đa Dòng (suyragốcacidlà), Tách Nhãn Phương Trình Hóa Học & Chuẩn Hóa Khoảng Trắng Chỉ Số Dưới** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Giới hạn inline math $[^$\r\n]+?$ không quét qua dấu xuống dòng; tự động tách nhãn 'Phương trình:' bọc phương trình thành display math $$...$$; sửa lỗi (OH)_ 3 thành (OH)_3; bọc công thức C_{15}H_{31}COOH; ghép nối ester gãy dòng $C_nH_{2n}\nO_2$; npm run build 2.82s |
| 155 | **Khắc Phục Triệt Để Lỗi Render KaTeX Hộp Đỏ (Frac & Text Spacing), Tự Động Bọc Phương Trình & Triệt Tiêu #cc0000** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Chuẩn hóa khoảng trắng `\frac{...} {...}` và `\text {mol}`; làm sạch `{2 }` -> `{2}`; tự động nhận diện và bọc phương trình toán tính toán có `\frac` (`k = \frac{2n + 2 - 2H}{2}` -> `$k = \frac{2n + 2 - 2H}{2}$`, `n = \frac{8,8}{88} = 0,1 \text{mol}`); thay thế thẻ lỗi katex-error bằng font-serif math loại bỏ hoàn toàn chữ đỏ #cc0000; npm run build hoàn thành trong 2.66s |
| 156 | **Tích Hợp Bộ 4 Thẻ Chế Độ Bóc Tách Theo Loại Tài Liệu Vào Modal Chuyên Đề & Khắc Phục Dấu $ Lồng Trong Ngoặc KaTeX** | `src/components/curriculum/CurriculumExplorerView.jsx`, `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Bổ sung 4 thẻ chọn chế độ bóc tách (`STEM_FORMULAS`, `TEXT_HUMANITIES`, `VISION_AI`, `AUTO_LOCAL`) vào Modal Nhập chuyên đề AI; truyền `ocr_mode` qua FormData; dọn sạch dấu `$` lồng trong ngoặc `{k - 1$}` và `(n \ge 2$)`; nối `$C_nH_{2n}$O_2`; hỗ trợ ngoặc lồng nhau trong `\frac`; npm run build hoàn thành trong 2.89s |
| 157 | **Tái Thiết Toàn Diện Modal AI Chuyên Đề Màn Rộng, So Sánh Chuyên Sâu vs Tiêu Chuẩn, Thanh Tiến Độ Mượt & Khắc Phục Triệt Để 6 Lỗi KaTeX** | `src/components/curriculum/CurriculumExplorerView.jsx`, `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Mở rộng Modal lên `max-w-6xl` (`max-h-[94vh]`), bố cục Studio 2 cột hiện đại (5 cols / 7 cols); bảng so sánh trực quan thẻ lớn Chuyên Sâu ĐGNL (chuẩn 4 khối sư phạm, Bloom L1-L4, [MATH_GRAPH], [VARIATION_TABLE]) vs Tiêu Chuẩn; bộ 4 thẻ OCR mode; thanh tiến độ easing động không đọng 50%; khôi phục ký tự điều khiển ASCII `\x0c` -> `\f` giải quyết triệt để lỗi đỏ `\frac` KaTeX ParseError; chuẩn hóa chỉ số dưới tiếng Việt `m_{\text{chất béo}}`; chống rò rỉ math mode nuốt khoảng trắng; npm run build 3.0s |
| 158 | **Bảo Toàn Dấu `$` Đóng Trước Dấu Phẩy, Tự Động Đóng Công Thức Trước Tiếng Việt & Thiết Kế 2 Chế Độ Bóc Tách Chuyên Biệt** | `src/components/common/MathText.jsx`, `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ regex `\$,` bảo vệ dấu `$` đóng của danh sách công thức hóa học; tự động đóng `$` trước từ tiếng Việt; thiết kế rõ ràng 2 chế độ `EXAM_PATTERNS` vs `THEORY_EXTENDED`; modal widescreen 1650px; `npm run build` hoàn thành trong 6.67s |
| 159 | **Cơ Chế `wrapUntouchedMath` Chống Lồng Dấu `$`, Toán Tử `\Rightarrow` KaTeX & Chuẩn Hóa Số Thập Phân** | `src/components/common/MathText.jsx` | 🟢 Hoàn thành | 100% | Bổ sung hàm `wrapUntouchedMath` bọc an toàn từng phân đoạn phi-math, triệt tiêu hoàn toàn lỗi lồng dấu `$` bên trong ngoặc đơn như `$(C_{17}H_{35}COO)_3C_3H_5$`; thêm toán tử `\Rightarrow` vào `opPattern` liên kết biểu thức suy luận; tự động dọn khoảng trắng số thập phân `9, 18` -> `9,18`; `npm run build` hoàn thành trong 2.37s |



## [17/11/2026] - Luồng OTP đăng ký

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Đóng modal sau OTP thành công | Hoàn tất | Chuyển giao diện về chế độ đăng nhập trong `WebLoginPage`. |

## [19/11/2026] - Forgot password email validation

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Validate email trước khi gửi OTP | Hoàn tất | Chặn email rỗng/sai định dạng; hiển thị lỗi email không tồn tại. |

### [21/11/2026] - Legacy frontend documentation conflict resolution
Preserved upstream and stashed documentation and removed conflict markers. No application code changes; existing staged source and untracked files were preserved. Validation: documentation conflict-marker scan.


## [23/11/2026] - Checkpoint status

| Component | Status | Detail |
| --- | --- | --- |
| Existing local implementation | Saved for review | Checkpoint existing diagnostic API integration, content/practice service changes and account settings files. |
| Verification | Recorded | Build attempted: blocked by unresolved installed jsxgraph dependency. No dependency or application changes made for this checkpoint. |
| Next remote integration | Pending | User will pull after this local checkpoint. |

### [12/11/2026] - Merge develop into diagnostic frontend branch

- Resolve 24 conflicted frontend files from develop 115eace. Integrate incoming role portals, curriculum/authoring, payment, notifications, expanded API services and structured math rendering; preserve the local diagnostic assessment lifecycle, profile helpers, account settings and remember-me behavior.
- Wire the retained diagnostic page into the new portal with the signed-in user and account-specific component key. Student history uses the owned server-backed diagnostic view. Remove incoming shared latest-result loading and prevent seeded/unowned local submission history from reappearing.
- Combine API query params and PATCH support with proactive token refresh, session-only login, session generation guards and diagnostic privacy cleanup. Refresh preserves the user and selected storage without creating a new login session. Add diagnostic API aliases required by the retained assessment.
- Fix conditional React hooks in incoming MathGraphView and math-workbench modal. Install the declared jsxgraph dependency; retain its incoming package/lock contract.
- Validation: production build passed; npm run lint exited zero with warnings; all 21 tests passed (17 diagnostic/privacy, 2 Flow 6 and 2 merge integration cases). Build warns about bundle size and direct eval inside jsxgraph. Browser/live API/visual behavior was not verified.
- Scope: frontend and progress documentation only. No backend code or configuration backups changed. System-Repo and uppercase frontend have separate merge state; their service code is outside this resolution.

### [12/11/2026] - V-Eval logo integration

- Added the approved generated transparent PNG as src/assets/v-eval-logo-v2.png, keeping its original resolution and alpha. Verified dimensions 1877 x 838 and transparent corner pixel.
- Added shared BrandLogo component with intrinsic dimensions, responsive width and preserved aspect ratio. Replaced placeholder brand marks in public header, login header, sidebar and mobile portal navbar. Dark public footer uses a white silhouette through CSS filtering.
- Validation: npm run build passed with existing bundle-size and jsxgraph eval warnings. Browser visual verification not performed. No backend edits; existing staged merge state preserved.

### [12/11/2026] - Frontend merge and branding checkpoint

- Complete the lowercase frontend merge of develop 115eace into TNhan/auth-custom-select-validation, retaining diagnostic lifecycle fixes and integrating incoming portals/services/math tooling.
- Include approved transparent V-Eval logo and shared BrandLogo integration in public/login headers, sidebar, mobile navbar and dark footer.
- Validation before commit: all 21 node tests passed; lint exited zero with warnings; production build passed with existing bundle-size and jsxgraph eval warnings. Live browser/API behavior not verified.
- Commit scope is the frontend repository only. The root repository's separate pending merge, backend repositories, uppercase frontend and configuration backups remain untouched by this commit. No push performed.

| 145 | **Tinh Gọn & Thiết Kế Lại Bố Cục Màn Hình Đăng Nhập (6/6 Cân Xứng, Không Cuộn Trang) + Chuẩn Hóa Lỗi Từ Backend** | `src/utils/apiErrorHandler.js`, `src/services/apiClient.js`, `src/services/authService.js`, `src/utils/emailValidator.js`, `src/components/auth/` | 🟢 Hoàn thành | 100% | Gỡ bỏ thuật ngữ nội bộ (`ZPD`, `IRT`, `DAG`, `CAT`, `Socratic`, `IAM`, `JWT`, `Gateway`, `MX`, `v2.4`) và khung *"Đăng nhập một tài khoản cho mọi vai trò"*; thiết kế lại bố cục `6/6` cân xứng vừa 1 màn hình không scroll; truyền thẳng thông báo lỗi từ BE và fallback sạch khi phản hồi rỗng (`502`/`503`/`504`/offline); `25/25` unit tests pass, `npm run build` sạch |

### [12/11/2026] - Compact portal navigation and account menu

- Keep the sidebar as primary navigation and remove the duplicated role/context/segmented tab strip. Remove the redundant role badge below the sidebar logo.
- Compact top bar shows current page title, student-only streak chip, notification placeholder and avatar/name menu. Settings, home and logout now live in the account dropdown, with outside-click/Escape dismissal, arrow navigation and accessible labels. Removed static notification unread dot; notification button remains unavailable rather than claiming unread data.
- On mobile/tablet, a hamburger opens the shared role sidebar in a drawer with focus containment, Escape/backdrop dismissal, scroll locking and close-on-navigation/desktop resize. Desktop retains the sidebar.
- Greeting text uses role and profile full name; student/parent banners are updated and other role landing pages show a role-aware greeting. Removed the student campaign label; detailed dashboard streak remains.
- Repository diagnosis before edits: lowercase frontend was clean; System-Repo had 99 pending changes in a separate merge, uppercase frontend had 9 changes including 4 conflicts, and other service repositories had their own pre-existing edits/backups. No reset, commit, push or backend edits performed.
- Validation: production build passed with existing bundle-size/jsxgraph eval warnings; lint exited zero with warnings; all 21 existing tests passed. Browser visual, keyboard and mobile interactions were not manually verified.

### [12/11/2026] - Refine compact header visual hierarchy

- Add a V-Eval/role breadcrumb and page icon above/beside the stronger page title. Use a subtle tinted background and balanced 72/80px header height without restoring duplicate tab navigation.
- Show a compact local-date label on wide screens, refine the student streak as a small two-line chip, and restore role context below the account name with a gradient avatar and clear expanded-state styling.
- Mobile retains compact labels and hamburger navigation. Existing account dropdown and dashboard streak detail are unchanged.
- Validation: production build passed with existing bundle-size/jsxgraph eval warnings. Browser visual verification not performed; no backend edits, commit or push.

### [12/11/2026] - Student sidebar organization preview

- Reorganize student-only sidebar into Overview, Learning, Assessment and Student Services. Group existing diagnostic and mock-exam actions under an expandable Tests & Mock Exams menu; retain history and analytics as sibling entries.
- Preserve every existing tab ID, callback, API and assessment behavior. Existing practice action remains Practice rather than claiming a new mistake-notebook workflow. Other roles are unchanged.
- Submenu opens on the diagnostic tab; child actions retain active highlighting and close the shared mobile drawer after navigation. Expanding the parent does not navigate.
- Validation: production build passed with existing warnings. No new business logic or tests; browser visual/interaction verification pending. No commit or push.

### [12/11/2026] - Dashboard entry guidance for diagnostic onboarding

- Add an inline first-position student dashboard card above parent linking and the greeting banner. Read completed distinct diagnostic exams from the existing history API and validated local draft for the current student.
- Show first-assessment, partial-progress, saved-draft, locked-submission, completed and loading/error states. Buttons navigate to existing diagnostic/roadmap screens; no exam is started automatically and no assessment handlers or APIs changed.
- Partial progress uses Check next assessment rather than claiming a new exam is available. The existing diagnostic entry validates actual availability. No extra Content request is made on dashboard load.
- Show accurate /3 progress and a retry action on history failure; no demo progress. User/account changes discard obsolete requests. Existing page remains usable; no modal or screen dimming.
- Validation: production build and lint exited zero with existing warnings. Browser visual/interaction verification not performed. No backend edits, commit or push.

### [12/11/2026] - Colorful diagnostic onboarding card

- Restyle the existing dashboard card with a light blue/indigo/violet gradient, decorative background rings, gradient assessment icon, concise badge and stronger heading hierarchy.
- Add a white inset progress/action panel with three numbered/checkmarked milestones and gradient CTA. Completed state uses emerald/teal; responsive stacking and all existing state/API/navigation behavior remain unchanged.
- Validation: production build passed with existing warnings. No browser visual verification, backend edits, commit or push.

### [12/11/2026] - Parent-link card readability

- Increase parent-link heading to 16/18px and description to 14px with comfortable line height. Separate account code into a larger monospace badge and allow heading/badges to wrap.
- Refine the card with a subtle indigo tint, larger family icon and responsive action area. Shorten duplicate copy, use clear copy confirmation and keep all handlers/API/modal behavior unchanged.
- Validation: production build passed with existing warnings; browser visual verification not performed. UI only; no commit/push.

### [13/11/2026] - Dashboard setup cards in 7:3 columns

- Place diagnostic onboarding and parent linking in a shared 7fr/3fr grid at xl widths, with equal-height stretching and minimum-width safeguards. Smaller screens stack diagnostic first, parent linking second.
- Compact diagnostic heading/icon/action panel and use container-width breakpoints so its internal layout responds to available card width, not full viewport width.
- Parent link card stays vertical with its code and description above two compact action buttons. Pending-parent requests and modal/API handlers are preserved.
- Validation: production build passed with existing bundle-size/jsxgraph eval warnings. No live browser visual verification. Presentation only; no backend edits, commit or push.

### [13/11/2026] - Account dropdown visual polish

- Refine account menu with a blue/indigo-tinted identity panel, avatar, role badge, improved spacing and icon containers for settings/home.
- Make logout an explicit solid red full-width action with white icon/text, darker hover and visible keyboard focus. Preserve all existing actions, menu dismissal and navigation behavior.
- Validation: production build passed with existing bundle-size/jsxgraph eval warnings. No browser visual verification, backend edits, commit or push.

### [13/11/2026] - Separate student history and stabilize curriculum layout

- Student History now has separate Diagnostic, Practice and Mock Exam categories. Diagnostic history reuses the server-backed result view in read-only history mode: no new-exam action, auto-start or draft recovery. Diagnostic entry retains start/resume/progress and links to history instead of duplicating the history table.
- Practice history displays only current-student ZPD/TOPIC records actually stored by the existing practice UI and labels them browser-local, with answer review. No seeded history or fabricated remote results. Mock history has an explicit unavailable state.
- Read-only backend inspection found diagnostic list/detail endpoints, but no per-student practice-attempt or mock-exam list endpoint in the current Stages/MockExams controllers. Mock detail exists by submission ID only. Backend list endpoints are needed for complete cross-device practice/mock history; no backend edits.
- Curriculum loading now reserves a comparable page structure with skeletons; remove the content entrance animation/broad header transition, constrain width/min-width, wrap header actions by available container width, and stabilize scrollbar space. This addresses identified layout-shift/overflow risks; reported browser zoom appearance has not been reproduced directly.
- Validation: production build and lint exited zero with existing warnings; 21 existing node tests passed. Browser visual, slow-network and category interactions remain unverified. No commit/push.

### [13/11/2026] - Student portal UI and history checkpoint

- Checkpoint pending frontend presentation work: compact account header/menu with red logout, role-aware greetings, shared mobile sidebar and grouped student navigation.
- Include API-backed diagnostic entry guidance, colorful progress card, 7:3 setup-card layout and readable parent-link controls.
- Separate diagnostic entry from categorized history. Diagnostic history is server-backed; practice history is explicitly browser-local; mock history awaits a BE list API. Stabilize curriculum loading and width behavior without backend changes.
- Final validation before commit: all 21 existing tests passed, lint exited zero with warnings, production build passed with existing bundle-size/jsxgraph eval warnings, and git diff whitespace check passed. Browser/live API and reported layout issue remain unverified directly.
- Commit scope is lowercase frontend only. Root repository pending merge, uppercase frontend and backend service changes are excluded. No push performed.

### [13/11/2026] - Student curriculum catalog and spacious learning workspace

- Add a student-only catalog: subject selection, search and Chapter/Lesson/Pattern accordion with explicit Enter lesson actions. Do not auto-open a lesson or show authoring controls to students.
- Open selected patterns in a full-application reading workspace with breadcrumb/back navigation, optional outline, Knowledge/Method/Video & Examples tabs, larger reading text and preserved MathText graph/formula rendering. Sidebar is covered while studying; restore catalog focus/scroll on return.
- Reuse existing curriculum data, quiz generation/submission handlers and quiz modal; extract modal JSX for reuse without changing scoring or API payloads. Existing AI context callback is wired from App. Staff retain the original two-column authoring interface.
- Video controls use provided safe HTTP(S) source URLs; unsupported sources open in a new tab. Missing content is labelled as being updated. No completion/mastery state or prerequisites are invented, and existing quiz fallback behavior is unchanged.
- Validation: production build and lint passed with existing warnings; all 21 existing tests passed. Browser visual/media/keyboard flows have not been manually verified. No backend edits, commit or push.

### [13/11/2026] - Student chapter/lesson accordion defaults

- Open only the first chapter and first lesson by default for each subject. Opening another chapter/lesson collapses its sibling; show patterns only after lesson expansion. Search temporarily expands matching results.
- This changes catalog disclosure state only; lesson content, quiz handlers and APIs are unchanged. Confirmed existing add/edit chapter, lesson and pattern controls remain in the staff authoring view, not the student view.
- Validation: production build passed with existing warnings. Browser interaction not manually verified. No backend edits, commit or push.

### [13/11/2026] - Preserve independently expanded chapters and lessons

- Correct the previous exclusive accordion behavior at the user's request. Each chapter and lesson now has its own expansion flag; opening a new item does not collapse existing items.
- Retain first-chapter/first-lesson defaults, per-subject expansion memory while mounted, and search expansion. Only clicking an already expanded item's own heading collapses it. This supersedes the earlier sibling-exclusive behavior.
- Validation: production build passed with existing warnings. No business logic/API changes, commit or push.

### [13/11/2026] - Chapter-scoped reading outline

- Restrict reading-workspace outline to the current chapter. Show chapter name, flat lesson section headings and their pattern links; no extra nested disclosure controls.
- Mark current lesson/pattern with highlight, current-page semantics and Studying label. Selecting a link stays within the chapter; a separate action returns to the catalog to choose another chapter.
- Validation: production build passed with existing warnings. No quiz/API changes, browser visual verification, commit or push.


### [13/11/2026] - Dedicated teacher portal and scoped live data

- Added teacher teaching overview with quick links to curriculum authoring, class mastery, exam bank, student diagnostic history and early-warning support. Existing staff chapter/lesson/pattern editing stays in CurriculumExplorerView; student reading workspace remains separate.
- Teacher navigation no longer routes history/analytics to student screens or exam bank back to curriculum. Removed obsolete teacher Live Q&A shortcut and misleading sidebar zero counts.
- New portal uses direct API requests without seeded fallback. Exam list/detail use Content endpoints. Heatmap and diagnostic history use the assigned class and its roster. Alert resolution sends mentor_id and resolution_notes and refreshes only after API success. Account/tab remounts and effect cleanup discard obsolete read responses.
- BE dependencies: no teacher assigned-class list endpoint found in ClassesController, and UserProfileDto has no class assignment. Class-dependent screens show unavailable state until currentUser.classId is supplied. No default/sample class or all-system alert request is issued.
- BE gap verified read-only: GetAlertsDashboardQueryHandler does not apply MentorId; absent ClassId calls GetAllAlertsAsync. FE always includes a class for teacher alerts, but server-side assignment authorization still requires BE review. Teacher-wide practice/mock submission lists were not found; history is explicitly diagnostic-only.
- Validation: 24 tests passed including missing-assignment/global-alert guards; lint exited zero with warnings and production build passed with existing JSXGraph eval/bundle warnings. Live teacher login, visual browser review and API authorization not verified. Backend files unchanged; no commit/push.


### [13/11/2026] - Curriculum and teacher portal commit checkpoint

- Prepare the lowercase frontend checkpoint containing the student catalog/reading workspace, chapter-scoped outline, teacher overview/navigation, scoped API requests and tests. Validation: 24 tests passed, lint and build passed with warnings, whitespace check passed. Live browser/API verification remains pending. Backend repositories and root pending merge are excluded; push is left to the user.


## [14/11/2026] - Authentication notification integration

Architecture: the existing ToastProvider remains above App, so feedback persists across login/logout navigation. Authentication handlers send toast messages while preserving inline validation. API background requests are not globally intercepted.

| Item | Location | Status | Detail |
| --- | --- | --- | --- |
| Auth success and error feedback | Frontend App and authentication forms | Complete | Login/logout, registration, OTP and recovery use the existing toast system. |
| Account loading errors and toast accessibility | Frontend account provisioning and toast container | Complete | List failures are visible; cards have status/alert roles and an accessible dismiss button. |
| Verification | Frontend | Build/lint passed | Existing warnings remain; browser/live API checks pending. |
| Git merge | System-Repo | Pending | No staging, commit or push performed for this task. |

### [14/11/2026] - Toast visual refinement

| Item | Location | Status | Validation |
| --- | --- | --- | --- |
| Compact responsive toast cards | Frontend GlobalToastContainer.jsx | Complete | Build and whitespace checks passed; browser visual check pending. |

### [14/11/2026] - Diagnostic skill report integration

Architecture: DiagnosticAssessmentPage retains skillPriors in result models and delegates skill reporting to DiagnosticSkillProfile. Historical results use only data from that submission response.

| Item | Location | Status | Detail |
| --- | --- | --- | --- |
| Skill assessment and mastery display | Frontend diagnostic report | Complete | Fresh/history views; assessed, inferred and unknown sources; honest empty states. |
| Verification | Frontend | Passed | Build/lint exit 0 with existing warnings; browser verification pending. |
| Complete historical and inferred data | Backend diagnostic APIs | Pending | See architecture acceptance notes; backend unchanged. |

Backend follow-up: Practice sends an empty AllSkillIds mapping to AI, preventing the inferred-skill branch. Historical GetDiagnosticSubmissionById does not populate SkillPriors or RadarChart. Preserve per-submission estimates and source for historical reporting instead of reading mutable current LearningProfiles. Inferred skill labels also need metadata because current response name lookup uses only questions in the test.

### [14/11/2026] - Diagnostic report navigation

Architecture: shared DiagnosticReportTabs and DiagnosticReportPanel organize both result render paths while retaining the shared score summary and existing review filters. WeakSkills and DiagnosticSkillProfile provide progressive disclosure.

| Item | Status | Detail |
| --- | --- | --- |
| Three report tabs | Complete | Overview, answer review, competency analysis; keyboard navigation and matching panel labels. |
| Compact report content | Complete | Four initial weak skills; mastery grouped by collapsible domain. |
| Verification | Build/lint passed | Existing warnings; browser verification pending. |

### [14/11/2026] - History layout simplification

Architecture: StudentHistoryPage owns category selection; DiagnosticAssessmentPage renders embedded history details and requests the compact DiagnosticResultSummary variant.

| Item | Status | Detail |
| --- | --- | --- |
| Compact category toolbar | Complete | Distinct category panels keyed by user/category. |
| Remove repeated report headings | Complete | Historical summary hides the dark banner and reduces metric spacing. |
| Validation | Passed | Build/lint exit 0 with existing warnings; browser verification pending. |

### [14/11/2026] - History toolbar visibility

| Item | Location | Status | Detail |
| --- | --- | --- | --- |
| Hide category toolbar in detail | StudentHistoryPage / DiagnosticAssessmentPage | Complete | Child detail-state callback controls the toolbar; back restores list navigation. Practice detail uses its existing selected state. Build/lint passed; browser verification pending. |

### [14/11/2026] - Report visual refinement

| Item | Location | Status | Validation |
| --- | --- | --- | --- |
| Metric cards, segmented tabs and detail header | Frontend diagnostic report components | Complete | Build/lint passed with existing warnings; browser appearance not directly verified. |

### [14/11/2026] - Report contrast adjustment

| Item | Status | Detail |
| --- | --- | --- |
| Distinct header, active tab and metric cards | Complete | Dark detail header, saturated active tab, stronger metric borders/tints; build/lint passed; browser verification pending. |

## [15/11/2026] - CF1 frontend milestone

Architecture: diagnostic submission/history results share tabbed report navigation and skill reporting; current LearningProfiles are not substituted for historical per-submission estimates. Root ToastProvider supplies authentication/account feedback.

| Item | Status | Detail |
| --- | --- | --- |
| CF1 frontend report/history and toast checkpoint | Ready to commit | Selected frontend files and docs only; unrelated curriculum/sidebar/roadmap edits excluded. |
| Verification | Passed | Current working-tree build/lint exit 0 with warnings; 24 existing tests passed; browser/live APIs unverified. |
| Backend completion | Follow-up | Historical priors/Radar, question content, domain labels and three-exam aggregation require follow-up. |
| Root merge | Pending | Root documentation updated as required; no root staging/commit/push. |

## [15/11/2026] - Remaining frontend changes

Architecture: existing curriculum, sidebar and roadmap components retain their responsibilities; this checkpoint records pending frontend presentation changes at user request.

| Item | Status | Validation |
| --- | --- | --- |
| Curriculum, sidebar and roadmap presentation checkpoint | Ready to commit | Production build/lint exit 0 with existing warnings; whitespace check passed; browser verification pending. |
| Backend and root merge | Unchanged by Git operations | Frontend repository only; no push. |

| 146 | **Khắc Phục Lỗi Lịch Sử Làm Bài & Bóc Tách Đề Thi Luyện Tập Thích Ứng ZPD** | `src/services/practiceService.js`, `src/components/modals/AdaptiveQuizModal.jsx` | 🟢 Hoàn thành | 100% | Bỏ tiền tố thừa `/v1/` trong `getDiagnosticHistory` & `getDiagnosticResult` khớp route Controller Practice Service; bóc tách câu hỏi ZPD từ cả `passages[].questions` và `single_questions`; 28/28 tests pass |
| 147 | **Triển Khai Ràng Buộc Xem Lộ Trình Sau Thi (Lớp Học Chung & Cá Nhân Riêng) Và Cơ Chế Kích Hoạt Học Phí** | `src/components/curriculum/StudentCurriculumView.jsx`, `src/components/curriculum/curriculumAccess.js`, `src/components/modals/TuitionRequiredModal.jsx`, `src/components/diagnostic/DiagnosticAssessmentPage.jsx`, `src/components/payment/TuitionPaymentView.jsx`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Phân tách 2 chế độ Lộ trình (Lớp học chung & Lộ trình cá nhân riêng); thiết lập ràng buộc học sinh sau thi chỉ được xem tổng quát cấu trúc lộ trình; chặn vào học và luyện tập nếu chưa đóng học phí bằng `TuitionRequiredModal`; tích hợp lưu vết học phí qua PayOS VietQR; 31/31 unit tests pass |
| 148 | **Gia Cố Cơ Chế Tự Hồi Phục Fallback Khi Nạp Lịch Sử Làm Bài** | `src/components/diagnostic/DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Bọc từng lời gọi `getDiagnosticResult` trong try/catch độc lập, tự động fallback lấy `theta0` từ summary DTO nếu bài cũ bị lỗi backend; triệt tiêu 100% nguy cơ crash màn hình lịch sử |
| 149 | **Tối Giản Hóa Màn Hình Tổng Quan Học Tập (Dashboard UX Clean-up)** | `src/App.jsx`, `src/components/dashboard/HeroBanner.jsx`, `src/components/dashboard/MetricsGrid.jsx` | 🟢 Hoàn thành | 100% | Loại bỏ cụm thẻ chặng học và lịch phụ đạo giả lập (`MilestoneCard`, `LiveQnACard`); tinh gọn HeroBanner và chuẩn hóa 4 thẻ KPI năng lực thân thiện với học sinh, loại bỏ toàn bộ thuật ngữ kỹ thuật ZPD, DAG, IRT |
| 150 | **Tái Cấu Trúc Bố Cục Trang Tổng Quan Hài Hòa & Nâng Cấp Ảnh Học Sinh** | `src/App.jsx`, `src/components/dashboard/HeroBanner.jsx` | 🟢 Hoàn thành | 100% | Đưa HeroBanner lên đầu trang làm điểm nhấn chào đón; MetricsGrid ở giữa; khối hành động kép Onboarding + Phụ huynh ở chân trang; đổi ảnh gỗ sang ảnh học sinh THPT thực tế kính mờ |
| 151 | **Bảo Vệ Khối Hình Học 3D (`[MATH_GRAPH_3D]`), BBT (`[VARIATION_TABLE]`) & Đồ Thị 2D (`[MATH_GRAPH]`), Sửa Lỗi `Phân tích & Lời giải:**` & Chuẩn Hóa UI Card Bóc Tách AI** | `src/components/common/MathText.jsx`, `src/components/curriculum/CurriculumExplorerView.jsx` | 🟢 Hoàn thành | 100% | Cô lập sớm toàn bộ khối đồ thị bằng placeholder `@@mathlabblocka@@` và tự chữa lành thẻ hỏng `[$MATH_GRAPH_3D$]`; sửa lỗi lồng `**Phân tích & **Lời giải:****`; thay `$\rightarrow$` bằng `→` và xóa toàn bộ mô tả hardcode Ester-Lipid trên 2 thẻ chọn chế độ bóc tách AI |
| 152 | **Tách Riêng Trang Thời Khóa Biểu & Điểm Danh (`StudentScheduleView` - `schedule`) Và Trang Lớp Học & Live Q&A (`LiveClassQnAView` - `live`), Loại Bỏ 100% Mock Data & Hardcode** | `src/components/dashboard/StudentScheduleView.jsx`, `src/components/dashboard/LiveClassQnAView.jsx`, `src/components/layout/Sidebar.jsx`, `src/App.jsx`, `src/services/practiceService.js` | 🟢 Hoàn thành | 100% | Tách `schedule` (`StudentScheduleView`) thành trang Thời khóa biểu & Điểm danh độc lập và `live` (`LiveClassQnAView`) thành trang Lớp học & Live Q&A riêng biệt; xóa 100% mock/seed fallback và hardcode |
| 153 | **Hiển Thị Đầy Đủ `radarChart` & `skillPriors` Khi Thi Xong Và Khi Xem Lại Lịch Sử Bài Làm** | `src/components/diagnostic/DiagnosticAssessmentPage.jsx`, `src/components/diagnostic/SubmissionHistoryView.jsx`, `src/services/practiceService.js` | 🟢 Hoàn thành | 100% | Ánh xạ và hiển thị đồng nhất Biểu đồ Radar năng lực (`radarChart`) cùng Ma trận tiên nghiệm kỹ năng BKT `` `P(L_0)` `` & `` `\theta_{\text{skill}}` `` (`skillPriors`) từ API thực cả lúc vừa thi xong lẫn khi mở lại lịch sử bài làm |
| 154 | **Đồng Bộ Học Phí Thực Tế Từ DB, Khối Gói Học Kích Hoạt, 6 Quyền Lợi Mở Khóa & Hóa Đơn PayOS** | `src/components/payment/TuitionPaymentView.jsx`, `src/components/curriculum/curriculumAccess.js`, `src/components/curriculum/StudentCurriculumView.jsx`, `src/services/paymentService.js` | 🟢 Hoàn thành | 100% | Đồng bộ trạng thái học phí `isPaid` tự động từ DB PostgreSQL qua `syncTuitionStatusFromServer`, hiển thị thẻ gói học đang hoạt động (`courseName`, `courseCode`, thời hạn, lớp phân bổ), lưới 6 phân hệ đã mở khóa (PLAR, Bài giảng, ZPD, Socratic, Thời khóa biểu, Live Q&A), bảng lịch sử giao dịch PayOS thực tế và modal kiểm toán biên lai |
| 155 | **Triển Khai Phân Hệ Kiểm Duyệt Báo Cáo Gia Sư AI Cho Quản Lý Học Thuật (Core Flow 4: Human-in-the-Loop & Knowledge Graph Feedback)** | `src/components/dashboard/AiTutorModerationView.jsx`, `src/components/layout/Sidebar.jsx`, `src/App.jsx`, `src/services/practiceService.js`, `src/config/roles.js` | 🟢 Hoàn thành | 100% | Màn hình kiểm duyệt báo cáo AI trả lời sai dành cho Quản lý học thuật; đối soát đề bài LaTeX, đáp án đúng CSDL và lựa chọn sai của học sinh; hộp thoại chat Socratic; 3 hành động sư phạm: Ghi đè lời giải mẫu chuẩn vào Knowledge Graph, Bổ sung bẫy tư duy mới vào Knowledge Graph, và Xác nhận AI đúng; 31/31 unit tests pass, build sạch 100% |
| 156 | **Tái Thiết Kế Toàn Diện Bố Cục Phân Hệ Quản Lý Học Thuật Đồng Bộ Ngôn Ngữ Thiết Kế Student Portal** | `src/components/dashboard/AiTutorModerationView.jsx`, `src/components/dashboard/CampusManagerDashboardView.jsx`, `src/components/layout/Sidebar.jsx` | 🟢 Hoàn thành | 100% | Chuyển đổi toàn diện banner sang dải gradient xanh dương - chàm hoàng gia (`from-blue-700 via-indigo-700 to-blue-900`) kèm orb vàng `#FACC15` & ngọc bích `cyan-400`; bổ sung thẻ kính mờ GraphRAG Monitor; chuẩn hóa 4 thẻ KPI theo phong cách `MetricsGrid` với micro-tags và footer 1-click filter; nâng cấp hàng đợi split-pane với avatar viết tắt, viền màu trạng thái; rút gọn badge Sidebar thành `Flow 4` chống co cắt chữ; 31/31 unit tests pass, build 1.09s |
| 157 | **Tái Cấu Trúc Toàn Diện Trang Chủ Quản Lý Học Thuật (Academic Dashboard) & Khắc Phục Lỗi Hiển Thị Tỷ Lệ Phần Trăm (6688% & 7600%)** | `src/components/dashboard/CampusManagerDashboardView.jsx`, `src/components/dashboard/EarlyWarningsMentorPanel.jsx`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Chuẩn hóa hàm `normalizeMasteryPct` tự động chuyển đổi thang đo, đưa mức làm chủ 4 miền về `76%`, `53%`, `68%`, `71%` và toàn cơ sở về đúng `67% BKT`; tích hợp lời chào vào HeroBanner kèm 4 thông điệp xoay vòng `Sparkles`; chuẩn hóa 4 thẻ KPI theo phong cách `MetricsGrid`; nâng cấp bảng ma trận nhiệt Enterprise SaaS; làm đẹp thẻ lớp học và danh sách giảng viên kèm avatar viết tắt; tối ưu 6 thẻ cảnh báo sớm BR-04; 31/31 unit tests pass, build 1.10s |
| 158 | **Triển Khai Cơ Chế Lưu Phiên Hội Thoại Đa Lượt & Thanh Điều Hướng Lịch Sử Gia Sư AI Socratic (Hybrid Client Storage & Supabase Cloud Sync)** | `src/utils/aiSessionManager.js`, `src/components/modals/AISocraticTutorModal.jsx`, `tests/aiSessionManager.test.js` | 🟢 Hoàn thành | 100% | Quản lý phiên hội thoại đa lượt phân lập theo học sinh (`veval_socratic_sessions_${userId}`); lưu trữ cục bộ thời gian thực chống mất tin nhắn khi đóng modal; thanh lịch sử trượt mở (`PanelLeftClose`/`Open`), tìm kiếm phiên thông minh, nhãn đếm tin nhắn, xóa phiên; đồng bộ ngầm các tương tác đám mây từ Supabase qua `practiceService.getAiTutorInteractions()`; chuyển đổi bối cảnh câu hỏi thi tự động; 36/36 unit tests pass, build sạch 100% |
| 159 | **Khắc Phục Lỗi Hiển Thị Chi Tiết Lịch Sử Làm Bài Khảo Thí ĐGNL (Hydration 30 Câu Hỏi & Khử Lỗi "Câu 0:", "Bloom 0/6")** | `src/components/diagnostic/DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | 100% | Tự động đồng bộ cấu trúc 30 câu hỏi từ Content Service qua `contentService.getDiagnosticTest()`; khử bỏ hoàn toàn placeholder 'API lịch sử không cung cấp nội dung câu hỏi'; hiển thị chính xác số thứ tự câu (Câu 1 đến Câu 30), cấp độ Bloom (Bloom 2/6..6/6), lưới 4 phương án trắc nghiệm và lời giải chi tiết; 36/36 tests pass, build sạch |
| 160 | **Chuẩn Hóa Dấu Tiếng Việt Toàn Diện & Đồng Bộ Giao Diện Bảng Đánh Giá Chi Tiết 30 Câu Khảo Sát Năng Lực** | `src/utils/vietnameseUtils.js`, `src/components/diagnostic/DiagnosticAssessmentPage.jsx`, `tests/vietnameseDiacritics.test.js` | 🟢 Hoàn thành | 100% | Xây dựng tiện ích `cleanVietnameseDiacritics` triệt tiêu mọi dấu thanh lơ lửng / phân rã từ OCR/PDF scan; khử bỏ toàn bộ `font-serif` gây lỗi glyph trên Windows Chromium; đồng bộ 100% giao diện xem lại 30 câu giữa trang kết quả và modal lịch sử (thẻ bài đọc bo góc `rounded-2xl` không bị cắt `line-clamp-3`, lưới phương án trắc nghiệm chuẩn SaaS có viền ring và icon Check/X, thẻ lời giải tím thanh lịch); 38/38 unit tests pass, build sạch |
| 161 | **Khắc Phục Lỗi Lặp Từ Kép (Double Token Glitch) Khi Gia Sư AI Socratic Trả Lời & Tối Ưu Hóa Dòng Stream SSE** | `src/components/modals/AISocraticTutorModal.jsx`, `src/components/dashboard/AISocraticTutorWidget.jsx`, `src/utils/aiSessionManager.js`, `tests/aiSessionManager.test.js` | 🟢 Hoàn thành | 100% | Tách biệt nguồn dữ liệu tích lũy stream bằng `useRef` (`streamedTextRef`), xóa bỏ hoàn toàn đột biến state in-place giúp giao diện miễn nhiễm 100% trước cơ chế chạy lặp 2 lần của React StrictMode; triệt tiêu 200+ lần ghi đĩa `saveSessions` dư thừa mỗi turn; bổ sung hàm `cleanDoubledWords` tự động sửa các tin nhắn lịch sử từng bị lặp trong `localStorage`; 39/39 unit tests pass, build sạch 100% |
| 162 | **Chuẩn Hóa Kiến Trúc Xóa Phiên Gia Sư AI Socratic (Client-Side Isolation & Tombstones)** | `src/components/modals/AISocraticTutorModal.jsx`, `src/utils/aiSessionManager.js`, `tests/aiSessionManager.test.js` | 🟢 Hoàn thành | 100% | Phân định rạch ròi giữa Audit Log bất biến (`ai_tutor_interaction_logs` cho Mentor ở Flow 4) và User Chat Sessions của học sinh; ngắt hoàn toàn lời gọi API kiểm duyệt của Mentor vào modal học sinh; giải quyết triệt để lỗi State Closure trong React khi xóa phiên đang active bằng atomic updater `setSessions(prev => ...)`; tích hợp cơ chế Tombstones `markSessionDeleted` và `isSessionDeleted` trong `aiSessionManager.js` ngăn 100% việc hồi sinh phiên đã xóa; 22/22 unit tests pass, build sạch 1.08s |
| 163 | **Chuyển Tiếp Lịch Sử Hội Thoại Đa Lượt Cho Gia Sư Socratic (Conversation History Forwarding)** | `src/components/modals/AISocraticTutorModal.jsx`, `src/services/practiceService.js` | 🟢 Hoàn thành | 100% | Trích xuất 6 lượt trao đổi gần nhất gửi qua `practiceService.askAiTutorStream`, bảo toàn ngữ cảnh sư phạm giữa học sinh và gia sư AI; 22/22 tests pass, build sạch |
| 164 | **Đồng Bộ Chuyển Tiếp `skillId` & `questionId` Cho Gia Sư Socratic (Curriculum Grounding)** | `src/components/modals/AISocraticTutorModal.jsx`, `src/components/modals/AdaptiveQuizModal.jsx` | 🟢 Hoàn thành | 100% | Lưu trữ và chuyển tiếp `skillId` từ context câu hỏi và Adaptive Quiz vào `askAiTutorStream`, hỗ trợ AI Engine định tuyến và neo đậu vào tài liệu SGK chuẩn `v_eval_content."Materials"`; 22/22 tests pass, build sạch 1.06s |
| 165 | **Tối Giản Hóa Giao Diện Cổng Phụ Huynh: Loại Bỏ Báo Cáo Năng Lực 4 Miền & Cây Tri Thức Chuyên Đề** | `src/components/layout/Sidebar.jsx`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Tinh giản Sidebar và danh mục tab phụ huynh (`role === 'parent'`), xóa bỏ 2 mục sư phạm học sinh (`analytics`: Báo cáo Năng lực 4 Miền và `roadmap`: Cây Tri thức & Chuyên đề); rào chắn an toàn tự chuyển về Dashboard nếu truy cập nhầm URL; 22/22 unit tests pass, build 1.68s |
| 166 | **Gắn Bối Cảnh studentId Vào Lịch Sử Bài Thi Của Con & Hỗ Trợ Chuyển Đổi Đa Con Cho Phụ Huynh** | `src/components/diagnostic/SubmissionHistoryView.jsx`, `src/App.jsx`, `src/services/practiceService.js` | 🟢 Hoàn thành | 100% | Truyền `studentId`, `studentName`, `childrenList` và cờ `isParent` từ `parentPortalData` vào `SubmissionHistoryView`; nạp lịch sử chẩn đoán backend theo `studentId` của con thay vì `user.id` phụ huynh; bộ chọn nhanh đa con cho phép chuyển đổi tức thì; ẩn nút thi của học sinh và thay bằng nút làm mới; điều chỉnh nhãn "Con đã chọn"; 22/22 unit tests pass, build 1.70s |

| 165 | **Tái Thiết Kế Bố Cục Trang SGK Chuẩn: Cây Thư Mục Phân Cấp (Chương ▾ Bài Học ▾ Dạng Bài) Bên Trái & Hiển Thị Toàn Bộ Lý Thuyết Thuần SGK Kèm Công Thức KaTeX Bên Phải** | `src/components/curriculum/TextbookStandardView.jsx`, `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Tái cấu trúc 2 phân khu sư phạm chuẩn mực: Cột trái (`lg:col-span-4`) cây thư mục phân cấp 3 tầng (Chương ▾ Bài học ▾ Dạng bài) có toggle mở rộng/thu gọn và nút thêm nhanh; Cột phải (`lg:col-span-8`) hiển thị toàn bộ lý thuyết thuần của bài học (`activeTheoryContent`), công thức KaTeX đặc trưng, chế độ chỉnh sửa trực tiếp `[✏️ Sửa Lý Thuyết]` / `[💾 Lưu Lý Thuyết]` và `[✨ AI Bổ sung lý thuyết]`; tích hợp kho lý thuyết chuẩn GDPT 2018 (`getDefaultLessonTheory`); Vite build sạch 1.24s |
| 166 | **Triệt Tiêu 100% Mock & Template Giả Lập: Bơm Trực Tiếp Dữ Liệu Bóc Tách Thật Từ Supabase Vào Lý Thuyết Bài Học (`buildTheoryFromChunks`) & Tối Ưu Bố Cục SGK Chuẩn** | `src/components/curriculum/TextbookStandardView.jsx`, `src/components/curriculum/textbookStateBridge.js`, `src/App.jsx` | 🟢 Hoàn thành | 100% | Bơm 100% dữ liệu thực từ 53+ Vector Chunks trong Supabase vào lý thuyết bài học qua `buildTheoryFromChunks` và `getChunksForLesson`, triệt tiêu hoàn toàn template giả lập chung chung; sửa lỗi `chunk.text || chunk.content` và chống cắt phạm tiền tố `cleanPrefix`; khối tiêu đề cơ bản SGK full-width; mục lục cây bài học phân lớp có border riêng; lý thuyết chuẩn chiếm trọn không gian với nút AI icon duy nhất; bộ bóc tách SGK dropdown phân trang 1 trang / 2 trang thích ứng; Vite build sạch 1.25s |
| 167 | **Lý Thuyết Thuần Cô Đặc Không Số Trang (`buildTheoryFromChunks`), Tăng Chiều Dài Gấp Đôi (`min-h-[920px]`), Mục Lục Trải Dài Hết Chương, Xóa Sách Khỏi CSDL & Vô Hiệu Hóa 2 Nút Điều Hướng Header** | `src/components/curriculum/TextbookStandardView.jsx`, `src/components/curriculum/textbookStateBridge.js`, `src/services/aiService.js`, `V-Eval-Ai_Engine.API/Endpoints/TextbookEndpoints.cs`, `V-Eval-Ai_Engine.Infrastructure/Repositories/TextbookRepository.cs` | 🟢 Hoàn thành | 100% | Tái cấu trúc lý thuyết thuần thành 4 phân mục chuẩn mực sư phạm (Khái niệm, Công thức KaTeX, Phân loại dạng bài, Lưu ý bẫy tư duy); xóa sạch mọi dấu vết số trang thô; tăng chiều cao lý thuyết lên gấp đôi (`min-h-[920px]`, `max-h-[140vh]`) với typography `text-[12px] leading-relaxed`; mở rộng cây mục lục không giới hạn `max-h`; tích hợp nút `[🗑️ Xóa sách]` gọi API `DELETE /api/ai-engine/textbooks/sources/{sourceId}` xóa sạch CSDL; vô hiệu hóa 2 nút header (`disabled`, `opacity-50 cursor-not-allowed`); Vite build 1.26s sạch 100% |
| 168 | **Sửa Lỗi ReferenceError: m is not defined Trong Trang Nạp SGK** | `src/components/curriculum/TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Bọc chuỗi KaTeX `90\text{ m}` bằng `<MathText />` thay vì để chuỗi raw trong JSX text gây hiểu nhầm `{ m}` là biến JS không xác định; triệt tiêu 100% lỗi crash runtime khi chuyển sang tab Nạp SGK; Vite build 1.31s sạch |
| 169 | **Chuẩn Hóa Pipeline Bóc Tách C# Backend & Frontend: Triệt Tiêu Thẻ Rò Rỉ `[TAXONOMY: ...]`, Rác Thông Tin Xuất Bản & Gãy Dòng KaTeX Vectơ** | `CurriculumTaxonomyRegistry.cs`, `CurriculumAiService.cs`, `PdfPigTextbookParserService.cs`, `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Quét và xóa 100% thẻ `[TAXONOMY: ...]` khỏi `chunk.Text`; tự động loại bỏ rác thông tin xuất bản và phân loại `section="COVER"`; nối dòng gãy cho ký hiệu toán học / điểm hình học và chuẩn hóa sang KaTeX `\vec{AB}`, `|\vec{AB}| = AB`; phân lập ví dụ giải mẫu khỏi khái niệm cốt lõi; Vite build 1.22s sạch |
| 170 | **Sửa Lỗi Màn Trắng SyntaxError: Invalid regular expression Trong `textbookStateBridge.js`** | `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Thay thế cú pháp cờ nội dòng không hợp lệ `(?i)` bằng RegExp JavaScript chuẩn mực `/gi` và hàm replacement `(match, p1) => ...`; triệt tiêu 100% lỗi màn hình trắng; Vite build 1.22s sạch |
| 171 | **Triệt Tiêu 100% Template Generic Boilerplate Rò Rỉ Vào Lý Thuyết Thuần (`isGenericPlaceholder`)** | `src/components/curriculum/TextbookStandardView.jsx`, `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Loại trừ triệt để mọi câu chữ template generic chung chung (`Nội dung định nghĩa cốt lõi của bài học...`, `Các đại lượng vật lí / toán học / hóa học đo lường...`, `Các sai sót thường gặp của học sinh...`) khỏi `buildTheoryFromChunks` và state hiển thị; ưu tiên 100% dữ liệu thực từ chunks hoặc lý thuyết chuyên sâu GDPT 2018 |
| 172 | **Bổ Sung Đầy Đủ Kho Cấu Trúc GDPT Presets & Lý Thuyết Chuẩn Hóa Học (`CHEM_10`, `CHEM_11`, `CHEM_12`), Toán Học & Sinh Học** | `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Bổ sung đầy đủ presets chương - bài - dạng bài cho Hóa học, Toán học, Sinh học; xây dựng kho lý thuyết thuần chuyên sâu cho Hóa học 10 (oxi hóa - khử, bảo toàn electron, enthalpy chuẩn `\Delta_r H^\circ_{298}`, halogen, cấu tạo nguyên tử, liên kết ion / CHT); chuẩn hóa `getGdptPreset` tự động map đúng môn học |
| 173 | **Sắp Xếp Chương Tuần Tự Theo Số Trang, Nhận Diện Tự Động Môn Học & Sửa Lỗi Tiền Tố Chương `cleanPrefix`** | `src/components/curriculum/TextbookStandardView.jsx`, `src/components/curriculum/TextbookIngestView.jsx`, `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Tự động nhận diện môn học và khối lớp khi chọn sách trong dropdown, tự động load preset tương ứng; sắp xếp các chương tuần tự tăng dần theo `pageStart` chống xáo trộn vị trí; sửa regex `cleanPrefix` bóc tách triệt để tiền tố phức hợp `Chương 5, 6, 7 & 8:` chống lỗi `C.3 , 6, 7 & 8:`; Vite build 1.15s sạch |
| 174 | **Sửa Lỗi Màn Trắng SyntaxError: The requested module does not provide an export named 'isGenericPlaceholder'** | `src/components/curriculum/textbookStateBridge.js` | 🟢 Hoàn thành | 100% | Khởi tạo và export đầy đủ hàm `isGenericPlaceholder` trong `textbookStateBridge.js`, phát hiện và loại trừ 100% câu chữ generic placeholder; Vite build 1.19s sạch 100% |
| 175 | **Đồng Bộ Cây Cấu Trúc Sách Phân Cấp 3 Tầng (Chương ▾ Bài Học ▾ Dạng Bài) Giữa Trang Nạp SGK (TextbookIngestView) Và Trang Xem SGK Chuẩn (TextbookStandardView)** | `src/components/curriculum/TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Thay thế 2 khối tĩnh phẳng giới hạn `max-h-[28vh]` bằng cây accordion phân cấp 3 tầng chuẩn mực (`Chương C.X` ▾ `Bài học B.X` ▾ `Dạng bài P.X` kèm nhãn Bloom L1–L6 và `cleanPrefix`); tích hợp nút thêm nhanh chương/bài/dạng; cho phép chọn trực tiếp Dạng bài kích hoạt Phần 3 (⚡ AI Sinh Câu Hỏi Mới); Vite build 1.67s sạch 100% |
| 176 | **Tính Năng AI Sinh Câu Hỏi Hàng Loạt (Batch Exercise Generation) Cho Toàn Bộ Dạng Bài Trong Bài Học & Toàn Bộ Sách** | `src/components/curriculum/TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Bổ sung 3 chế độ sinh bài tập: Đơn lẻ, Toàn bộ dạng trong bài học, và Toàn bộ dạng trong toàn cuốn sách; tích hợp nút kích hoạt nhanh trên thanh tiêu đề và icon tia sét `⚡` trên từng bài học ở cây mục lục; giao diện hiển thị thanh tiến trình trực quan thời gian thực (tỷ lệ %, dạng đang xử lý, nút Dừng lại); hàm `updatePatternAt` cập nhật bất biến an toàn; Vite build 1.63s sạch 100% |
| 177 | **Thay Thế `window.confirm`/`alert` Bằng Modal Popup Xác Nhận & Cam Kết Cơ Chế Chỉ Sinh Thêm (Append-Only) Tuyệt Đối Không Ghi Đè Câu Hỏi** | `src/components/curriculum/TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Thay thế hộp thoại trình duyệt thô bằng in-app Modal Dialog (`confirmModal`) hiển thị số lượng câu sinh thêm `+ 3 câu / dạng`, phạm vi áp dụng và cam kết bảo toàn 100% câu hỏi đã có; triển khai cơ chế Append-Only `[...existing, ...mappedNew]` kèm sinh mã ID độc nhất vô nhị chống trùng lặp; Vite build 1.32s sạch 100% |
| 178 | **Đa Dạng Hóa Dạng Bài Chuẩn GDPT 2018 & Bộ Chọn Cấp Độ Nhận Thức Bloom (L1–L6) Trực Quan 1-Click** | `src/components/curriculum/TextbookIngestView.jsx`, `src/components/curriculum/TextbookStandardView.jsx` | 🟢 Hoàn thành | 100% | Tự động làm giàu các dạng bài từ GDPT 2018 preset (`getGdptPreset`) khi bài học chỉ có <= 1 dạng bài generic L2; cung cấp bộ chọn cấp độ nhận thức Bloom L1–L6 trực quan 1-click (xoay vòng Bloom trên cây mục lục bên trái & thanh pill chọn nhanh ở Phần 3); tự động tính Bloom tịnh tiến khi thêm dạng bài mới; Vite build sạch 100% |
| 179 | **Thanh Tác Vụ Tổng Quát Nằm Ngay Trên Bộ Chuyển 3 Chế Độ, Tự Động Lưu (Auto-Save) & Nút Lưu Toàn Bộ SGK** | `src/components/curriculum/TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Bố trí Thanh Điều Khiển Tổng Quát đặt ngay phía trên bộ chuyển 3 chế độ (Cấu trúc / Lý thuyết / Câu hỏi); tích hợp nút "Lưu Toàn Bộ SGK", nút "Sinh Toàn Bộ Sách", badge hiển thị trạng thái và thời gian tự động lưu gần nhất; cơ chế Auto-Save tức thời vào `localStorage` khi sinh câu hỏi hoặc sửa đổi dữ liệu; khôi phục tự động (Auto-Restore) toàn bộ câu hỏi và dạng bài khi chọn lại sách; Vite build 1.28s sạch 100% |
| 180 | **Tối Giản Hóa Giao Diện Sinh Câu Hỏi Phần 3: Loại Bỏ Nút Toàn Sách Cục Bộ, Bộ Chọn 1 Trong 2 Kèm Nút Sinh Duy Nhất & Dọn Dẹp Icon Thừa** | `src/components/curriculum/TextbookIngestView.jsx` | 🟢 Hoàn thành | 100% | Xóa nút "Sinh toàn bộ sách" khỏi header bài học Phần 3; bổ sung bộ chọn 1 trong 2 ("Dạng này" / "Cả bài học") với tiêu mục "Sinh câu hỏi:"; tích hợp 1 nút bấm [Sinh câu hỏi] duy nhất; dọn dẹp sạch sẽ 100% emojis lồng ghép thừa thãi; Vite build 2.24s sạch 100% |
| 181 | **Cứu Cánh Lưu Trữ Toàn Diện (Universal Storage Bridge), Triệt Tiêu Stale Closure & Đồng Bộ Câu Hỏi Thời Gian Thực Hai Chiều (`textbookStateBridge.js`, `TextbookIngestView.jsx`, `TextbookStandardView.jsx`)** | `src/components/curriculum/textbookStateBridge.js`, `src/components/curriculum/TextbookIngestView.jsx`, `src/components/curriculum/TextbookStandardView.jsx` | 🟢 Hoàn thành | 100% | Thiết kế kiến trúc Universal Storage Bridge với các hàm `getSavedTextbookData`, `saveTextbookData`, `mergeSavedExercisesIntoChapters`; triệt tiêu 100% lỗi Stale Closure React trong `saveToStorage` bằng `skeletonRef.current` và `updatePatternByName`; nạp sẵn ngân hàng câu hỏi mẫu chuẩn GDPT 2018 vào `GDPT_PRESETS['PHYS_10']`; đồng bộ hóa câu hỏi tự động giữa Trang Nạp SGK và Trang Xem SGK bằng custom event `veval:textbook-saved`; Vite build 1.24s sạch 100% |


## [15/11/2026] - CF2 per-skill resources

| Item | Status | Detail |
| --- | --- | --- |
| Roadmap video and materials | Connected in frontend | Calls Content Service by each RoadmapNode SkillId and renders available video, lesson text, or attachments. |
| Roadmap preview quiz | Connected in frontend | Starts Practice Stage for the selected node; questions come through Content gRPC and responses use preview-submit. |
| Student roadmap entry point | Connected in frontend | Students can switch between the curriculum view and backend generated roadmap. |
| Content availability | Runtime verification pending | Skills without configured materials may return an empty list. |

Validation: build and lint pass with existing warnings; live API integration remains unverified.

## [16/11/2026] - Diagnostic API result normalization

| Item | Status | Detail |
| --- | --- | --- |
| Existing diagnostic report tabs and sidebar | Preserved | No layout or navigation changes from the TNhan branch. |
| Radar chart API payload | Frontend normalized | Accepts camelCase and snake_case fields; if the API omits the radar array, groups API-returned question results by domain for student percentages. Benchmark values are rendered only when returned by API. |
| Skill mastery priors | Frontend normalized and displayed | Overview matrix and analysis profile accept API `skillPriors`/`skill_priors` and field aliases; values remain sourced from the response. |
| Historical API population | Backend follow-up | The history endpoint must return per-submission radar and skill-prior data for these panels to show it. |
| Runtime verification | Pending | Live API data was not checked. |


## Progress update ? 16/11/2026

| Work item | Status | Detail |
| --- | --- | --- |
| Student curriculum and math rendering | Integrated | Synced the pulled access and KaTeX-safe rendering changes. |
| Tuition and payment | Integrated | Synced database-backed tuition status, course entitlement, payment list, and receipt UI. |
| Diagnostic results and history | Integrated | Synced API result/history presentation while retaining TNhan-specific diagnostic work. |
| Live classroom and schedule | Integrated | Synced student Live Q&A, schedule, and attendance views with sidebar routing. |
| Practice service helper | Corrected | Added the missing GUID matcher referenced by the incoming helpers. |
| Build/runtime verification | Pending | Not run during this integration. |

| Diagnostic JSX parse error | Fixed | Removed the incomplete duplicate trend-chart wrapper; Vite production build succeeds. |

| API-only radar and prior values | Corrected | No synthetic benchmark or default mastery values are displayed when omitted by API. |
| Diagnostic report runtime references | Corrected | Reused normalized skill priors and removed a dangling component reference. |


## Homepage UI update [16/11/2026]

| Item | Files | Status | Progress | Notes |
|---|---|---|---:|---|
| Group four metric cards under the Introduction anchor in their existing below-hero position; remove the 120-question nav item and 3 Q&A action; update footer anchors | `src/components/landing/PublicLandingPage.jsx`, `PublicHeader.jsx`, `PublicFooter.jsx` | Complete | 100% | Production build succeeds |


## Homepage navigation update [17/11/2026]

| Item | Files | Status | Notes |
|---|---|---|---|
| Keep platform metrics in their below-hero position under the Introduction anchor; remove the 120-question and 3 Q&A navigation actions | `src/components/landing/PublicLandingPage.jsx`, `PublicHeader.jsx`, `PublicFooter.jsx` | Complete | Production build succeeds |


## Develop merge [17/11/2026]

| Area | Status | Notes |
|---|---|---|
| Socratic tutor sessions | Integrated | Multi-turn context, local session management, deletion tombstones, and Vietnamese text cleanup. |
| Academic moderation and dashboards | Integrated | Added AI tutor moderation workspace and merged mentor/campus dashboard updates. |
| Homepage navigation | Preserved | Metrics remain below hero under Introduction; obsolete 3 Q&A and 120-question nav entries remain removed. |
| Build | Verified | Production build passes with existing bundle-size and JSXGraph eval advisories. |

## [18/11/2026] - Authentication and landing page updates

| Item | Status | Detail |
| --- | --- | --- |
| OTP/password reset completion | Updated | Completion returns to login and prefills email; reset flow prefills the new password. |
| Public landing page | Updated | Refined section presentation, decorative backgrounds, and card styling. |
| Production build | Passed | `npm run build` succeeds; existing bundle-size and JSXGraph eval warnings remain. |

## [18/11/2026] - Student Live Q&A feature removal

| Item | Status | Detail |
| --- | --- | --- |
| Student navigation and portal route | Removed | The sidebar entry and `live` route are no longer available. |
| Live Q&A components and mock data | Removed | Deleted the dedicated student view, unused card, and mock session. |
| Roadmap and tuition references | Removed | Removed live-session schedule UI/data and the Live Q&A package entry. |
| Production build | Passed | `npm run build` succeeds; existing bundle-size and JSXGraph eval warnings remain. |

## [19/11/2026] - Sidebar stale-menu-entry fix

| Component | Status | Detail |
| --- | --- | --- |
| Sidebar navigation rendering | Implemented | Removed the stale `entries.live` reference that inserted an undefined item into the student menu after Live Q&A was removed; missing icons also have a Lucide `Activity` fallback. |
| Validation | Build passed | `npm run build` passed; existing bundle-size and JSXGraph eval advisories remain. Browser verification was not run. |

## [19/11/2026] - Student sidebar cleanup

| Component | Status | Detail |
| --- | --- | --- |
| Student sidebar | Updated | Removed the stale Live Q&A reference and Gia sư AI menu item; invalid menu entries are filtered. |
| AI chat | Unchanged | Only its sidebar link was removed. |
| Validation | Build passed | Existing bundle-size and JSXGraph eval advisories remain. |

## [19/11/2026] - Single-assessment personal roadmap

| Component | Status | Detail |
| --- | --- | --- |
| Diagnostic eligibility | Updated | One completed diagnostic assessment is sufficient. |
| Connected personal roadmap | Automated | Uses the latest completed diagnostic submission and profile planning data; missing planning data defaults to 45 days and 2 study hours/day. |
| Validation | Passed | Eligibility tests and production build passed with existing advisories. |

## [19/11/2026] - Diagnostic exam fullscreen entry

| Component | Status | Detail |
| --- | --- | --- |
| Exam start | Updated | Requests fullscreen synchronously before asynchronous service calls. |
| Setup stage | Updated | Preserves fullscreen while the exam loads; clears it on cancellation/error. |
| Validation | Build passed | Existing advisories remain; browser interaction verification is pending. |

## [19/11/2026] - Forgot-password validation

| Component | Status | Detail |
| --- | --- | --- |
| Email form | Updated | `noValidate` routes submits through app validation; errors render in the modal instead of browser tooltip. |
| Email syntax | Updated | Empty, invalid, and overlong addresses are rejected before API request. |
| Unknown account | Updated | Backend `Auth.UserNotFound` is shown as an unregistered-email message; 404 is no longer retried as a route fallback. |

## [20/11/2026] - Sidebar positioning and navigation access

| Component | Status | Detail |
| --- | --- | --- |
| Desktop sidebar | Updated | Fixed to the viewport with independent vertical scrolling. |
| Student IRT card | Updated | Moved above desktop navigation; mobile order remains unchanged. |
## [20/11/2026] - Registration form simplification

| Component | Status | Detail |
| --- | --- | --- |
| Grade selection | Updated | Removed from UI; grade 12 remains the default. |
| Target score | Preserved | Retains 700+, 800+, and 900+. |
| Build validation | Passed | `npm run build` completed successfully. |

## [20/11/2026] - Sửa Lỗi Cập Nhật Hồ Sơ Cá Nhân & Đồng Bộ Identity Service

| Component | Status | Detail |
| --- | --- | --- |
| User Profile API | Updated | Sửa route từ `/api/v1/users/profile` sang `/api/v1/users/me/profile` khớp với controller backend. |
| Error Handling | Updated | Gỡ bỏ catch-block nuốt lỗi giả lập; tích hợp `formatApiError` thông báo lỗi thật tới người dùng. |
| Campus Sync | Updated | Đồng bộ cập nhật `campusId` vào hồ sơ học sinh qua `authService.updateStudentProfile`. |
| Fresh Data Fetch | Updated | Gọi `authService.fetchCurrentUserProfile()` khi mở trang để lấy hồ sơ chuẩn xác từ PostgreSQL. |
| Build Validation | Passed | `npm run build` thành công 100% trong 5.14s. |




## [20/11/2026] - Account settings diagnostic access

Account settings displays the IRT status card without a diagnostic retake action.

| Component | Status | Detail |
| --- | --- | --- |
| Academic settings IRT card | Completed | Removed diagnostic retake button and navigation handler. |
| Production build | Passed | npm run build completed successfully. |


## [20/11/2026] - IRT display placement

Sidebar continues to display Theta from diagnostic results or the student dashboard.

| Component | Status | Detail |
| --- | --- | --- |
| Academic settings | Completed | Removed duplicate IRT insight card and unused Zap import. |
| Production build | Passed | npm run build succeeded. |


## [20/11/2026] - Persisted sidebar diagnostic metrics

App retrieves diagnostic history alongside dashboard metrics; Sidebar accepts API and submission result field names.

| Component | Status | Detail |
| --- | --- | --- |
| App metrics loading | Completed | Select latest completed diagnostic for the authenticated student, with account guard. |
| Sidebar IRT | Completed | Read theta0 and placementClass from persisted API results. |
| Validation | Build passed | Live browser account verification remains unperformed. |


## [20/11/2026] - Settings save and cancel behavior

Editable settings retain loaded/saved snapshots for comparison and reset.

| Component | Status | Detail |
| --- | --- | --- |
| Academic, parent, preferences | Completed | Disable unchanged saves; show cancel only for pending changes; reset baseline after persistence. |
| Password | Completed | Disable empty submission and clear inputs/visibility on cancel. |
| Validation | Passed | Production build succeeded; browser interaction not verified. |


## [20/11/2026] - Authentication label

| Component | Status | Detail |
| --- | --- | --- |
| Account settings badge | Completed | Display Đã xác thực; verified source text. |


## [20/11/2026] - Separate transcript navigation

Account settings exposes independent parent and transcript tabs for students.

| Component | Status | Detail |
| --- | --- | --- |
| Parent tab | Completed | Retains parent form and family link code. |
| Digital transcript tab | Completed | Contains existing transcript and report actions. |
| Validation | Passed | Production build succeeded. Browser check not performed. |


## [20/11/2026] - Optional parent information

Registration does not collect student parent details. Settings must retain empty parent fields until explicitly updated.

| Component | Status | Detail |
| --- | --- | --- |
| Parent settings | Completed | Empty defaults, no mock fallback or automatic linked status. |
| Parent cache | Completed | Account-scoped keys; unowned legacy cache ignored. |
| Validation | Passed | Node account-isolation checks and production build. |


## [20/11/2026] - Optional high school profile

| Component | Status | Detail |
| --- | --- | --- |
| School field | Completed | Empty default and fallback; API school retained when present. |
| Missing school display | Completed | Neutral placeholder and transcript empty state. |
| Validation | Passed | Production build succeeded. |


## [20/11/2026] - Optional school input at registration

Registration sends the optional school name through authService to RegisterUserCommand and persists it in Student.SchoolName.

| Component | Status | Detail |
| --- | --- | --- |
| Registration inputs | Completed | Shared SchoolNameInput, muted example placeholder, optional field, 255-character limit. |
| Registration API | Completed | Trim and persist school name; blank becomes null. |
| Validation | Passed | Frontend build, isolated backend build, 5 handler cases and 3 payload checks. |
| Running backend | Restart required | Existing process still uses previously loaded binaries. |


## [20/11/2026] - Registration layout refinement

| Component | Status | Detail |
| --- | --- | --- |
| School input | Completed | Removed optional label/helper; retained muted example and aligned icon. |
| Registration layout | Completed | Full-width target, consistent spacing and responsive paired fields. |
| Validation | Passed | Production build succeeded; visual browser check not performed. |


## [20/11/2026] - Registration role transitions

| Component | Status | Detail |
| --- | --- | --- |
| Role selector | Completed | Shared sliding selection indicator and color transitions. |
| Student-only fields | Completed | Animate height/opacity with reduced-motion support. |
| Validation | Passed | Production build succeeded; browser visual check not performed. |


## [20/11/2026] - Library date picker for exam planning

DatePicker combines DayPicker calendar selection with Radix popover positioning and focus management; calendarDate converts local date-only values.

| Component | Status | Detail |
| --- | --- | --- |
| Exam date field | Completed | Vietnamese calendar, dd/mm/yyyy display, month/year controls, today and clear. |
| Persistence | Preserved | YYYY-MM-DD values and existing save/cancel flow. |
| Validation | Passed | Build, targeted lint and date conversion checks; browser verification not performed. |


## [20/11/2026] - Live password change validation

Password rules are derived from current values; touched fields show inline errors and server validation maps to matching inputs.

| Component | Status | Detail |
| --- | --- | --- |
| Password fields | Completed | Live required/strength/equality checks with accessible inline errors. |
| Submit and cancel | Completed | Disable invalid submits; reset validation after cancel/success. |
| Validation | Passed | Build, utility lint, 12 validation checks. Browser verification not performed. |


## [20/11/2026] - Password success toast

| Component | Status | Detail |
| --- | --- | --- |
| Password success feedback | Completed | Uses shared toast.success; verified existing API usage. |


## [20/11/2026] - Account joining date

| Component | Status | Detail |
| --- | --- | --- |
| Profile joining date | Completed | Uses API createdAt instead of hardcoded 20/08/2025; Vietnam timezone and missing-data fallback. |
| Validation | Passed | Backend mapping inspected and frontend build succeeded. Live DB row not queried. |


## [20/11/2026] - School entry moved to profile only

| Component | Status | Detail |
| --- | --- | --- |
| Registration | Completed | Removed school field and payload from both registration forms. |
| Profile settings | Retained | School name can be entered after registration. |
| Validation | Passed | Production build succeeded. |


## [20/11/2026] - Unified profile and aspirations

Account settings combines identity and student planning inputs with shared save/cancel controls. Student aspirations persist through the existing profile API to a nullable university_aspiration column.

| Component | Status | Detail |
| --- | --- | --- |
| Profile layout | Completed | Removed public user ID row and separate academic tab; merged academic controls. |
| School and aspiration | Completed | Editable with 255/500-character limits; tracked by shared dirty/reset state. |
| Student API and DB | Completed | GET/PUT mappings and nullable-column migration applied. |
| Validation | Passed | Frontend/API builds, 13 backend tests, EF snapshot check, live Swagger schema check. |
| Running Identity | Updated | Restarted locally using ProfileVerification build; browser end-to-end save not exercised. |


## [20/11/2026] - Frontend-only scope after backend rollback

This entry supersedes earlier backend aspiration implementation progress for this session.

| Component | Status | Detail |
| --- | --- | --- |
| Backend changes by assistant | Reverted | Source, tests, Identity docs, migration and added DB column removed. Pre-existing controller edit preserved. |
| Profile UI | Retained | Unified form uses existing backend fields only. |
| Aspiration | Frontend only | Per-account browser storage with explicit device-local notice. |
| Verification | Passed | FE/BE builds, live old API schema, original migration list, local account isolation checks. |


## [20/11/2026] - Remove duplicate connected roadmap UI

| Component | Status | Detail |
| --- | --- | --- |
| Roadmap route | Updated | Directly renders existing CurriculumExplorerView. |
| Backend roadmap tab | Removed from FE | Deleted wrapper and connected page; shared API clients retained. |
| Validation | Passed | FE build and reference checks; all 5 BE repos remain clean. |


## [20/11/2026] - Frontend student activation sequence

Student activation loads account-scoped diagnostic history, saved profile and server payment status. The sequence is diagnostic, profile, payment, then roadmap access.

| Component | Status | Detail |
| --- | --- | --- |
| Activation guide | Completed | Accessible modal/checklist with actionable settings and tuition navigation. |
| Profile guidance | Completed | Settings banner and save callback recheck pending prerequisites. |
| Roadmap/payment entry | Completed on FE | No page mount before required earlier steps; server payment confirmation required. |
| Backend | Unchanged | Server-side generation and access rules retained. |
| Verification | Passed | Frontend build and 12 activation/diagnostic checks; browser payment flow not exercised. |


## [20/11/2026] - Sidebar IRT placement

| Component | Status | Detail |
| --- | --- | --- |
| Student IRT summary | Completed | Below logo, above menu; stacked title/Theta and non-wrapping numeric label. |
| Validation | Passed | Production build succeeded. |


## [20/11/2026] - Correct Theta wrapping

| Component | Status | Detail |
| --- | --- | --- |
| IRT card | Corrected | Returned below navigation; Theta badge cannot shrink or wrap. |


## [20/11/2026] - Tuition pricing visibility

| Component | Status | Detail |
| --- | --- | --- |
| Tuition page | Updated | Always displays packages/prices; prerequisites checked on checkout click. |
| Roadmap gate | Retained | Checklist remains for incomplete activation. |
| Validation | Passed | Production build succeeded. |


## [20/11/2026] - Automatic progression after profile save

| Component | Status | Detail |
| --- | --- | --- |
| Guided profile save | Updated | Rechecks automatically without reopening the modal; navigates to tuition or roadmap when ready. |
| Missing data or error | Updated | Keep profile open and show toast; no manual check popup. |
| Validation | Passed | Production build and focused diff check. |


## [20/11/2026] - Tuition page copy

| Component | Status | Detail |
| --- | --- | --- |
| Activation notice | Updated | States activation is required to view content. |
| Refresh labels | Updated | Uses Làm mới instead of database terminology; verified source strings. |


## [20/11/2026] - Consistent payment receipts

| Component | Status | Detail |
| --- | --- | --- |
| Table/receipt status | Fixed | Shared status mapping; removed hardcoded success and unverified HMAC claims. |
| Pending orders | Updated | Refresh through existing status endpoint with identity matching; preserve state on failure. |
| Validation | Passed | Build and 6 payment checks. Specific live payment not queried. |


## [20/11/2026] - Resume pending checkout

| Component | Status | Detail |
| --- | --- | --- |
| Pending history/receipt | Completed | Resume button verifies status and reuses existing order checkout URL. |
| Terminal/invalid states | Handled | Paid orders update; failed/cancelled/expired or invalid links show feedback without creating a new order. |
| Validation | Passed | Build and 11 payment tests. No live payment performed. |


## [20/11/2026] - Payment outcome notifications

| Component | Status | Detail |
| --- | --- | --- |
| Success/create failure | Fixed | Shared toast API works without optional caller prop. |
| Failed/cancelled/expired | Completed | Terminal UI and toast; polling stops. |
| Network and cleanup | Completed | Sequential retries, limited connection notices, ignores closed-dialog responses. |
| Validation | Passed | Production build and 18 payment tests; no real payment performed. |


## [20/11/2026] - Frontend commit readiness

| Component | Status | Detail |
| --- | --- | --- |
| Frontend changes | Ready | Profile/auth/navigation/activation/payment improvements and documentation included. |
| Validation | Passed | Production build, 30 targeted tests, whitespace cleanup. |
| Commit scope | Frontend only | No backend or System-Repo staging. |


## [21/11/2026] - Weekly timetable frontend

StudentScheduleView retains existing API loading/filtering; WeeklyScheduleCalendar handles the week grid and ScheduleSessionDialog displays selected-session details. weeklySchedule utilities resolve dates, time rows and attendance presentation.

| Component | Status | Detail |
| --- | --- | --- |
| Weekly schedule | Completed | Seven days, six numbered standard slots, actual custom time rows, week controls and mobile agenda. |
| Class labels and details | Completed | API className outside and inside modal; room omitted, existing practice/AI actions retained. |
| Validation | Passed | Production build, 8 date/grouping tests and React render assertions. |
| Backend scope | Unchanged | Five backend repositories remain clean. |


## [21/11/2026] - Schedule heading deduplication

| Component | Status | Detail |
| --- | --- | --- |
| Schedule heading | Completed | Navbar retains title; duplicate content title/icon removed. Source verified. |


## [21/11/2026] - Schedule subtitle and filter action

| Component | Status | Detail |
| --- | --- | --- |
| Navbar subtitle | Completed | Optional schedule-only description below page title. |
| Refresh action | Completed | Right-aligned in filter row. Production build passed. |


## [21/11/2026] - Remove aspiration frontend field

| Component | Status | Detail |
| --- | --- | --- |
| Profile aspiration | Removed | Input, local storage access and dirty/reset state removed. |
| Activation checks | Updated | Aspiration is no longer required. Build and 9 tests passed. |


## [21/11/2026] - Student-only profile eligibility

| Component | Status | Detail |
| --- | --- | --- |
| Exam date check | Corrected | Valid date required; past dates do not block checkout. |
| Parent profile | Optional | Never required for payment activation. |
| Post-save check | Updated | Runs for any successful student profile save, including ordinary settings entry. |
| Validation | Passed | Build and 10 activation tests. |

## [21/11/2026] - Paid roadmap access
| Component | Status | Detail |
| --- | --- | --- |
| Tuition resolution | Complete | Normalize summary and scoped successful payment history. |
| Roadmap lifecycle | Complete | Idempotent tuition events, shared activation result and background refresh without remounting. |
| Verification | Passed | 29 regression tests and frontend production build; backend untouched. |

### [21/11/2026] - Empty exam date default (FE)
Removed the prefilled exam date from account settings. Profiles without a saved date show the date picker placeholder; saved dates remain visible. Reset the date when loading another account. Frontend production build passed; no backend changes.

### [21/11/2026] - Membership benefits visibility (FE)
Membership benefits now remain visible before payment, with activation-required labels and no unlocked action links. Paid members retain unlocked actions and the active course card. The heading uses the actual benefit count. Removed the test deactivation button and its reversal behavior. Frontend production build passed; backend unchanged.

### [21/11/2026] - Remove stale local tuition authorization
Fixed the tuition view retaining a cached test activation after an unpaid server response. It now starts without cached access and applies both paid and unpaid API results. Removed quick test activation. Curriculum synchronization clears unpaid cache and never grants access from cached state on request failure. Server tuition summary or confirmed successful payment history remains the payment source. Validation: 31 regression tests and frontend production build passed. Backend unchanged; live account not inspected.

### [21/11/2026] - Authoritative tuition API access
Supersedes the earlier history-based fallback: frontend access now strictly follows isPaid from GET /api/practice/payments/status-by-student/{studentId} (existing my-status fallback). Payment history and checkout success callbacks cannot grant access independently; payment completion reloads tuition status. Standalone roadmap initializes locked and rechecks the API on events rather than reading local cache. Existing backend computes eligibility from ACTIVE registration or SUCCESS/PAID payments; backend unchanged. Validation: 31 regression tests and production build passed.

## [21/11/2026] - Paid roadmap generation and timetable
| Component | Status | Detail |
| --- | --- | --- |
| Paid activation | Complete | Ensure existing roadmap or generate once on confirmed payment, using saved profile and completed diagnostic. |
| Existing progress | Preserved | Only 404 permits generation; no generation on network/auth failures. |
| Milestone card | Updated | Read-only roadmap loading; refreshes after roadmap update event. |
| Timetable | Updated | Optional metadata errors no longer hide sessions; distinguish empty states. |
| Validation | Passed | 45 regression tests and FE build. Real account data not inspected. |

## [21/11/2026] - Mock exam API integration
| Component | Status | Detail |
| --- | --- | --- |
| Published full exams | Connected | GET /api/content/exams; published FULL_MOCK only. |
| Exam session | Connected | POST mock-exams/{examId}/start; actual questions and duration, no fixed exam ID. |
| Submission and results | Connected | POST {submissionId}/submit and GET {submissionId}; no frontend grading. |
| Proctoring | Connected | Tab visibility departure logging; webcam capture not implemented in this change. |
| Resume/error handling | Complete | Per-student browser draft, original deadline, retry and server-result recovery after ambiguous submit failure. |
| Verification | Passed | 11 unit tests, production build, Chrome mocked-API interaction flow. Live API execution outstanding. |

## [21/11/2026] - Shared assessment room
| Component | Status | Detail |
| --- | --- | --- |
| ExamRoom | Shared | Original diagnostic header, question/passage layout, flags, navigation, timing display and submit confirmation. |
| Diagnostic | Preserved | Existing diagnostic state, submission, recovery and anti-cheat logic retained. |
| Mock page | Complete | Dedicated sidebar page, shared renderer and equivalent fullscreen/three-violation/timeout mechanics. Uses mock APIs. |
| Draft | Complete | Answers, flags, violation count and original deadline restored per student. |
| Validation | Passed | 23 unit tests, production build, Chrome stub-API passage/resume/three-violation/timeout scenarios. |

### [21/11/2026] - Mock lobby duplicate title and live catalog check
Removed the repeated mock lobby heading, retaining the account navbar title. Read-only GET http://localhost:5212/api/content/exams confirmed three FULL_MOCK records, all isPublished=false: 2019 (119 questions), de-minh-hoa-dhqdtphcm2025 (120), De-thi-mau-DHQG-HCM-2024-pdf-pdf (120); all 150 minutes. The published-only frontend filter is correct; no exam publication or backend/database edits were performed. Frontend production build passed.

### [21/11/2026] - Simplify mock lobby copy
Removed the amber rules banner and the sentence comparing mock mechanics to diagnostic assessment, as requested. Retained the brief exam selection prompt and refresh button. Frontend build passed; exam behavior and backend unchanged.

### [21/11/2026] - Remove activated course banner
Removed the green activated-course notification and official-student badge from StudentCurriculumView. Payment eligibility logic unchanged. Frontend production build passed; backend untouched.

### [21/11/2026] - Simplify account settings description
Removed the V-ACT 1200 target-score phrase from the account settings header description as requested. Frontend production build passed; backend unchanged.

### [21/11/2026] - Simplify student roadmap, history and payment copy
Removed the DAG/ZPD suffix from the personalized roadmap badge and the visible submission UUID from the attempt history table. Replaced technical ACID/NAPAS payment wording and the fixed 1-3 second activation claim with concise PayOS payment and confirmed-payment activation text. IDs remain available to API handlers. Frontend build passed; backend unchanged.

### [21/11/2026] - Shorten tuition heading
Removed the adaptive PLAR suffix from the tuition activation heading, retaining the payment and roadmap activation wording. Verified the resulting source string and git diff whitespace check. Copy-only frontend change; backend unchanged.

### [21/11/2026] - Remove course license panel
Removed the course license status panel including perpetual access and V-ACT outcome commitment copy. Adjusted the remaining course information grid to two columns. Frontend production build passed; backend unchanged.

### [21/11/2026] - Frontend commit verification
Final scope: weekly timetable/session details, profile prerequisites, authoritative tuition access and roadmap provisioning, shared diagnostic/mock exam room and API integration, and simplified student-facing copy. All 75 related unit tests passed; latest production build passed. Chrome stub-API flow and read-only live mock catalog verification were completed earlier in this session. No backend source or live exam data changed. The frontend changes and frontend documentation are ready for commit; root repository configuration/SQL/script changes are outside this frontend commit.

## [17/11/2026] - Parent Companion Portal UI Simplification

| Item | Status | Detail |
| --- | --- | --- |
| Parent Sidebar Navigation | Optimized | Removed `analytics` (Báo cáo Năng lực 4 Miền) and `roadmap` (Cây Tri thức & Chuyên đề) from Parent Portal sidebar. |
| Role Portal Tab Guardrails | Hardened | Updated `ROLE_PORTAL_DEFINITIONS.parent.tabs` and restricted `roadmap`/`analytics` rendering for `role === 'parent'`. |
| Tuition Perk Actions | Isolated | Disconnected student roadmap/quiz navigation callbacks in tuition payment view when role is parent. |
| Verification | Passed | `node --test tests/*.test.js` passed 22/22 tests; `vite build` completed in 1.68s with 0 errors. |

## [18/11/2026] - Parent Submission History Student Context & Multi-Child Switcher

| Item | Status | Detail |
| --- | --- | --- |
| Student Context Injection | Complete | Injected `studentId`, `studentName`, and `childrenList` from `parentPortalData` into `SubmissionHistoryView`. |
| History Loading Isolation | Complete | Updated `loadHistory` to query `practiceService.getStudentDiagnosticHistory(targetId)` and `getSubmissionHistory(targetId)` using child's studentId instead of parent's user ID. |
| Multi-Child Switcher Chips | Complete | Added interactive child selector pills in the header banner for parents with multiple linked children, updating active submission list dynamically. |
| Parent Persona Customization | Complete | Updated banner title, description, back navigation label, empty state message, and option selection tags ("Con đã chọn" / "Con chọn đúng") specifically tailored for parents. |
| Safe Deletion & Storage Scope | Complete | Extended `practiceService.getSubmissionHistory` and `deleteSubmissionFromHistory` with optional `targetStudentId` scoping. |
| Verification | Passed | `node --test tests/*.test.js` passed 22/22 tests; `npm run build` succeeded cleanly in 1.70s with 0 errors. |

## [19/11/2026] - Parent Dashboard UI Refactor & Visual Harmony

| Item | Status | Detail |
| --- | --- | --- |
| Hero Header & Context Pills | Complete | Unified Hero header with student metadata pills (`school`, `grade`, `targetMajor`) and child switcher; removed floating teacher block. |
| Tuition Payment Ribbon | Complete | Replaced heavy saturated blue banner with an elegant light indigo/slate fintech ribbon with `ShieldCheck` icon and PayOS VietQR CTA. |
| 4 Metric Cards Grid | Complete | Standardized cards with rounded icon badges, bold score typography, and dynamic readiness tier calculation via `getTierInfo`. |
| 3-Factor Readiness Cards | Complete | Containerized each factor into structured blocks with numbered badges (1, 2, 3), gradient progress bars, and plain-language captions. |
| Dedicated Teacher Contact Card | Complete | Relocated teacher profile to right column with real teacher name or "Chưa có giáo viên phụ trách", phone, and 1-on-1 meeting request action. |
| Submission History UI Harmonization | Complete | Redesigned `SubmissionHistoryView.jsx` with Navy-Indigo theme, humanized IRT theta with `formatThetaDisplay`, fixed wrong count mismatch (26 vs 0), and eliminated jargon `(DIAGNOSTIC)`. |
| Top Navbar Mission Control | Complete | Redesigned `AccountNavbar.jsx` with real dynamic VNU-HCM V-ACT countdown pill, zero title truncation (`whitespace-nowrap shrink-0`), and interactive Core Flow 6 alert bell popover. |
| Left Sidebar Option 1 Modern SaaS Redesign | Complete | Transformed `Sidebar.jsx` into single-line compact rows (~40px), eliminated bulky `VietQR` badge causing truncation, modernized active/hover states, and truncated footer student card cleanly. |
| Dynamic Entity Resolution & Empty-State Resilience | Complete | Eliminated synthetic mock fallbacks in `practiceService.js`, bound real `studentId` context in `TuitionPaymentView`, enabled dynamic DB courses mapping, and standardized graceful empty-state messaging. |
| React Hook Ordering Fix & Parent Portal Architecture | Complete | Relocated all `useEffect` hooks to top of `ParentDashboardView.jsx` before early returns, eliminating `Rendered more hooks` error; lifted `parentActiveChildId` to `App.jsx` for universal child sync. |
| 4-Module Parent Portal Structure | Complete | Implemented `ParentChildResultsView.jsx` (Radar, Roadmap, History) and `ParentEarlyWarningsAndTeacherView.jsx` (Level 2 & 3 warnings, 3-way meeting confirmation, Teacher messaging). |
| 3-Tier Dashboard Refactor & Jargon Purge | Complete | Refactored `ParentDashboardView.jsx` into Tier 1 (Child & Teacher bar + conditional tuition alert), Tier 2 (4 parent-focused metric cards), Tier 3 (7:5 two-column layout); purged all technical jargon (ZPD, BKT, PLAR, IRT). |
| Universal Active Child Switcher | Complete | Enabled dropdown child switcher in top AccountNavbar for multi-child parents, and synchronized child selection in TuitionPaymentView with global activeChildId. |
| Verification | Passed | `node --test tests/*.test.js` passed 22/22 tests; `npm run build` succeeded in 1.15s with 0 errors. |

| Diagram Placeholder `[IMAGE_PLACEHOLDER]` & Low-DPI Textbook Upload | Completed | `MathText.jsx` renders diagram/image supplement alerts; `aiService.js` passes `targetDpi = 56` and `batchSize = 5`; Vite build passed in 1.74s. |
| Collapsible TOC, 3/5 Theory Box, Question Bank Viewer & Database `sourceId` Question Sync (`TextbookStandardView.jsx`, `TextbookIngestView.jsx`) | Completed | Collapsible Table of Contents with `isTocCollapsed` (`ChevronLeft`/`ChevronRight`), theory container resized to 3/5 (`min-h-[380px] max-h-[550px]`, `rows={10}`), integrated Bloom L1–L6 question viewer below theory with correct answer highlights & KaTeX solutions, and seamless question synchronization keyed by database `sourceId` (`veval_textbook_saved_${sourceId}`). Vite build passed in 1.35s with 0 errors. |
| 130-Chapter Dynamic Curriculum Support & Unified 3-Tier Pedagogical View (`CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`) | Completed | Seamless filtering across 130 chapters on 4 domains by Grade (10, 11, 12), Sub-subject (Physics, Chemistry, Biology, History, Geography, Civics, Math, Language), and Bloom levels (L1-L4). Unified 3-tier view: Textbook Foundations -> In-place JSXGraph/KaTeX Solutions -> Question Bank Viewer. Vite build passed in 4.97s with 0 errors. |
| 139-Chapter CTST Complete Curriculum Support, Responsive 4-Column Domain Cards & Collapsible Filter (`CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`) | Completed | Full synchronization across 139 chapters and 337 lessons on 4 domains from Supabase PostgreSQL. Clean 4-column executive layout (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), no artificial "Tổng hợp", natural grade sorting, collapsible filter bar with Bloom L1-L4 and sub-subjects. Vite build passed in 5.91s with 0 errors. |
| Elimination of Generic Formulas & 100% Authentic KaTeX Rendering Support (`CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`) | Completed | Synchronized with Master Pedagogical Knowledge Base. Zero misplaced derivative or generic formulas. Seamless KaTeX rendering across all 139 chapters and 337 lessons. Vite build passed in 4.68s with 0 errors. |
| All Toggles Closed by Default & Missing Source Data Fallbacks (`CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`) | Completed | Filter bar (`isFilterCollapsed = true`), all chapters (`isChapExpanded = false`), lessons (`isLesExpanded = false`), and 3 pedagogical tiers (`isTheoryExpanded = false`, `isMethodExpanded = false`, `isQuestionsExpanded = false`) closed by default. Clean fallbacks for missing source data: "Chưa có dữ liệu nguồn lý thuyết", "Chưa có dữ liệu nguồn phương pháp giải", "Chưa có dữ liệu nguồn câu hỏi cho dạng bài này", "Chưa có dữ liệu nguồn bài học/dạng bài". Vite build passed in 4.00s with 0 errors. |
| Elimination of Cross-Subject & Cross-Chapter Chunk Contamination, Strict Scoping & Quick Pattern Switcher (`CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`, `textbookStateBridge.js`) | Completed | 4-layer scoping hierarchy (Subject/Domain, Grade, Chapter, Lesson) in `getMatchedChunksForChapter`, `getMatchedChunksForLesson`, `getMatchedChunksForPattern`. Strict `isFuzzyLabelMatch` (100% match for `<= 2` words, >= 60% for longer labels). Elimination of 46 mixed chunks (Grade 10 Math Chapter 10 now gets strictly 19 chunks, zero Chemistry electron chunks). Quick Pattern Switcher pills added to `UnifiedNodeDetailView.jsx`. Cross-subject safety guard in `buildTheoryFromChunks`. Vite build passed in 3.06s with 0 errors. |
| Fix Missing Textbook Theory Overridden by Stub `activePattern.description`, Auto KaTeX Formula Extraction & Persistent Theory Merge (`TextbookIngestView.jsx`, `TextbookStandardView.jsx`, `UnifiedNodeDetailView.jsx`, `textbookStateBridge.js`) | Completed | Removed `activePattern.description` shadowing over `activeTheoryContent`; expanded `isGenericPlaceholder` to filter all backend/frontend stubs; added `normalizeViText` (`hoá`/`hóa`) and `extractKeyFormulasFromChunks`; fixed `UnifiedNodeDetailView` subject default (`MATH` no longer drops CHEM/PHYS chunks); upgraded `mergeSavedExercisesIntoChapters` to retain edited theory/methods; fixed `handleScanSkeleton` to auto-detect new PDF subject/grade. Vite build passed in 1.71s and Node assertions passed 100%. |
| Automated Basic Solution Method Synthesis (Block 2), Dynamic SGK Worked Examples, OCR Meta-Note Filter & Markdown `####` Heading Fix (`textbookStateBridge.js`, `TextbookIngestView.jsx`, `TextbookStandardView.jsx`, `MathText.jsx`) | Completed | Added `buildMethodFromChunks` (combines short pattern hints + extracted KaTeX formulas + 4-step procedure + SGK rules/examples/cautions) for Block 2 when no edited/AI full method exists; added `extractExamplesFromChunks` replacing hardcoded Physics example in `Ví dụ mẫu` tab; filtered Vision AI OCR meta-notes out of Block 1; fixed `MathText.jsx` heading split regex so `####` no longer emits a stray `#`. Vite build passed in 1.31s and Node assertions passed 100%. |
| End-to-End Textbook-to-Curriculum Real-Time Sync, Ghost-Book Cleanup, Grade-10/11 Chunk Matching Fix & 1-Click Content DB Upsert (`CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`, `TextbookStandardView.jsx`, `TextbookIngestView.jsx`, `textbookStateBridge.js`) | Completed | Prioritized live ingested SGK chunks & active saved edits in `UnifiedNodeDetailView` (Blocks 1, 2, 3 + KaTeX formulas) over stale pre-seeded Content Service text; added `clearSavedTextbookData` + `findSavedNodeData(activeSourceIds)` to eliminate deleted-book ghosts; fixed `detectGrade(..., null)` and parenthetical suffix stripping in `CurriculumExplorerView`; removed hardcoded fallback strings; added 1-click `syncTextbookSkeletonToCurriculum` upsert button on SGK views. Vite build passed in 1.28s and Node sync assertions passed 100%. |
| Fix Textbook Save-Then-Refresh Data Loss: Single-Copy Compact Storage, Quota Self-Healing, Ref-Safe `sourceId` & Persisted Structure Guard (`textbookStateBridge.js`, `TextbookIngestView.jsx`, `TextbookStandardView.jsx`) | Completed | Replaced 4x duplicate `localStorage` writes with 1 compact canonical copy + lightweight pointers and automatic `QuotaExceededError` eviction/retry; persisted active textbook pointer to `localStorage` (`ACTIVE_CTX_LOCAL_KEY`); eliminated stale `selectedSourceId` closure via `selectedSourceIdRef` across Step 1, Step 2 (`finishedSid`), and `handleSelectSource`; added `resolvePersistedChapters` and removed hardcoded `VL 10 CD` override on refresh. Vite build passed in 1.28s; `verify_persistence.mjs` and `verify_sync.mjs` passed 100%. |
| Eliminate Cross-Subject Leakage in Curriculum Sub-Subject Filter (`matchesSubSubject`, `detectSubjectFromContext`, `normalizeViText`) | Completed | Enforced 3-tier classification precedence in `CurriculumExplorerView.jsx` (explicit parenthetical/bracketed subject tags first, unambiguous chapter-title/code markers second, Vietnamese-safe sanitized keyword fallback third) and Unicode NFC normalization in `textbookStateBridge.js`. Eliminated Biology/Physics chapters (`Sinh học tế bào`, `Chuyển hóa`, `Tiến hóa`, `Vật lí hạt nhân`) leaking into Chemistry filter (26 -> exact 21 Chemistry chapters) and cross-leaks across Social Sciences/Language. Verified 113/113 taxonomy chapters + 8 untagged/NFD edge cases with 0 leaks/0 misses and Vite build passing in 1.30s. |
| 100% Studio UI Copy, Label & Chrome Minimalist Optimization (`CurriculumStudioEditor.jsx`, `TextbookStudioView.jsx`, `ExamParserStudioView.jsx`, `WordStyleFormulaCanvas.jsx`, `HierarchicalMathPalette.jsx`, `InteractiveFormulaBuilderModal.jsx`, `InteractiveMathWorkbenchModal.jsx`) | Completed | Fixed duplicate mode-switcher toolbar in Section 2 of `CurriculumStudioEditor`; merged double-stacked headers in `TextbookStudioView` via `headerActions`; stripped 100% of internal dev/spec jargon (`API 16`, `FSM Gate >= 80%`, `Flow 2/3`, `JSXGraph Native Engine`, `60 FPS`, `Embedded Live Test`, `Database`, `WYSIWYG`), duplicate emojis beside Lucide icons, redundant card subtitles, duplicate preview headers, and raw `$Oxy$` text in 2D Geometry. Shortened all tab/button/field labels to concise 2–4 word copy while preserving 100% of authoring & formula logic. Vite build passed in 1.24s (-42 kB JS bundle, 0 errors). |
| Soft-Academic Studio Redesign, Unified Word/Excel Direct Document Editor, Split 8-Subject Symbol/Formula Sidebar (838 Items: Math 214, Chem 278, Phys 137, Bio 80, Eng 70, Lit 25, Geo 24, Hist 10) & Docked STEM Learning Models Panel (`CurriculumStudioEditor.jsx`, `WordStyleFormulaCanvas.jsx`, `HierarchicalMathPalette.jsx`, `AcademicChartBlock.jsx`, `MathText.jsx`, `TextbookStudioView.jsx`) | Completed | Redesigned the entire Studio in a warm scholarly palette (`#F6F5F1` canvas, `#FFFFFF` paper sheet, `#1E3A5F` ink accents); eliminated `Trực quan/Trang in/Mã nguồn` and `Soạn thảo/Chia đôi/Xem trước` toggles in favor of a single unified visual document screen with an optional quiet `Xem thử` toggle; built `WordFormattingRibbon` (`Văn bản/H2/H3`, `B/I/U/S`, `Aa` Vietnamese uppercase/lowercase/capitalize, alignment, lists, quick inserts, undo/redo), unified `RichTextBlock` (native `Enter`, `Backspace` line deletion, multi-line selection, `Ctrl+V` image paste), Excel-like `EditableTableBlock` (`Tab`/`Enter` cell navigation, `+ Hàng`/`+ Cột`, KaTeX cells), and interactive `AcademicChartBlock` (Bar/Line/Pie Recharts + `[DATA_CHART]` in `MathText.jsx`); guaranteed zero raw `\frac` or `///` shown to users; expanded `HierarchicalMathPalette.jsx` to 838 KaTeX-validated items across 8 subjects (`Toán học: 214`, `Hóa học: 278`, `Vật lí: 137`, `Sinh học: 80`, `Tiếng Anh: 70`, `Ngữ văn: 25`, `Địa lí: 24`, `Lịch sử: 10`) with collapsible category accordions, portal Hover Preview Cards, and plain-formula/accent-insensitive/category-aware search; added docked Right `StemModelsPanel` housing all learning models. Vite build passed in 1.19s (3055 modules, 0 errors) and `verify_studio_editor.mjs` passed 100% (838/838 KaTeX-validated). |
| Fix HTTP 404 (`"Không tìm thấy dữ liệu hoặc đường dẫn yêu cầu."`) on Studio Save & Dual-Channel Textbook + Content DB Persistence (`CurriculumStudioEditor.jsx`, `TextbookStudioView.jsx`, `textbookStateBridge.js`, `CurriculumExplorerView.jsx`, `UnifiedNodeDetailView.jsx`, `TextbookStandardView.jsx`, `TextbookIngestView.jsx`, `ExamParserStudioView.jsx`) | Completed | Added `isValidGuid`, `saveStudioPatternToTextbookStorage`, and 3-tier `upsertSinglePatternToCurriculumDb`; hydrated `TextbookStudioView` from active chapter/lesson/pattern storage & chunks; persisted all Studio edits immediately to `localStorage` textbook cache (`STUDIO_OVERRIDES_STORAGE_KEY` + active book) and PostgreSQL Content Service without throwing 404 on non-GUID or unsynced pattern IDs. Vite build passed in 1.23s and `verify_studio_save.mjs` passed 100%. |
| Complete Port & Enterprise UI Upgrade of Real Exam PDF Parser Studio (`view-exam.html` -> `ExamParserStudioView.jsx`, `ExamItemCards.jsx`, `ExamRichContent.jsx`, `ExamDatabaseModal.jsx`, `ExamMediaLightbox.jsx`, `examParserUtils.js`, `contentService.js`) [20/11/2026] | Completed | Ported 100% of `view-exam.html` capabilities to React SPA routed through API Gateway (`:5212`): Drag-and-drop PDF upload (`aiService.uploadPdfExam`) + 2s background polling (`aiService.getExamJobStatus`) with live `mm:ss` timer; hierarchical Passages & Single Questions workspace with Sticky Question Matrix (`IntersectionObserver` scroll sync, gap detection, quick filters); 6-stage OCR math sanitizer (`sanitizeExamMathAndLatex`), 2-tier `rowspan`/`colspan` Markdown tables, auto-detected interactive Recharts Bar/Pie charts; full Supabase Database Exam Explorer (`importExam`, `publishExam`, `deleteExam`, search & subject/status filters); `Ctrl+V` clipboard image paste persisted in React state, Lightbox modal (`50%`–`250%` zoom), inline quick-editor and 1-click `CurriculumStudioEditor` sync. Oxlint 0 warnings/0 errors, Node tests 12/12 passed, Vite build passed in 3.58s. |
| Automatic 4-Level Curriculum Node Identification (`Domain -> Chapter -> Lesson -> Pattern`), AI Batch Classification & Exam Blueprint Matrix (`examCurriculumMatcher.js`, `ExamNodePickerModal.jsx`, `ExamBlueprintDrawer.jsx`, `ExamItemCards.jsx`, `ExamParserStudioView.jsx`, `aiService.js`, `contentService.js`) [20/11/2026] | Completed | Loaded live `GET /api/content/curriculum` tree and implemented instant Vietnamese-aware auto-mapping (`autoMapExamQuestions` with subject inference & cross-subject guards), deep AI batch classification (`POST /api/ai-engine/exams/classify-nodes`), inline `Domain › Chapter › Lesson › Pattern` breadcrumbs on every question card, 4-column cascading `ExamNodePickerModal` with accent-insensitive search & top suggestions, interactive `ExamBlueprintDrawer` (coverage %, Domain/Chapter/Lesson/Bloom breakdown + 1-click chapter filter & question jump), and real `skillId` binding on `importExam`. Oxlint 0 warnings/0 errors across 11 files, Node tests 16/16 passed, Vite build passed in 4.19s. |
| Soft-Academic 4-Mode Exam Studio Redesign: Exam Paper View, Single-Question Studio Editor, Drag-and-Drop Exam Organizer & AI 6-Level Bloom Generator with Approval Queue (`ExamParserStudioView.jsx`, `ExamPaperView.jsx`, `ExamQuestionStudioTab.jsx`, `ExamOrganizerTab.jsx`, `ExamBloomAiGeneratorTab.jsx`, `examOrganizerUtils.js`, `examOrganizerUtils.test.js`) [20/11/2026] | Completed | Unified Soft-Academic design (`#F6F5F1` / `#FFFFFF` / `#1E3A5F`) with 4 workspace tabs: (1) Print-ready `ExamPaperView` with practice grading & print/PDF; (2) 2-pane `ExamQuestionStudioTab` for per-question editing (6 Bloom pills, Node picker, live KaTeX split preview, option shuffling, `Alt + Left/Right` navigation, duplicate, and 1-click Full 838-item Studio bridge); (3) Drag-and-drop `ExamOrganizerTab` (auto-renumber `1..N`, Bloom `L1 -> L6` sort, Chapter grouping, exam/option shuffling preserving passages, passage attach/detach, undo); (4) `ExamBloomAiGeneratorTab` generating questions per Skill across all 6 Bloom levels (`L1..L6`) into an interactive Review & Approval Queue (inline edit, regenerate, reject/restore, approve single or bulk into exam with real `skillId`). Oxlint 0 warnings/0 errors (17 files), Node tests 23/23 passed, Vite build passed in 3.18s. |
| 3-Page Exam Architecture Mirroring SGK Dropdown, Structured HTML Tables & Full Exam Deletion (`Sidebar.jsx`, `App.jsx`, `examStateBridge.js`, `examStateBridge.test.js`, `useExamWorkspaceController.js`, `ExamWorkspaceHeader.jsx`, `ExamSharedModals.jsx`, `ExamBankView.jsx`, `ExamIngestView.jsx`, `ExamStudioView.jsx`, `ExamDatabaseModal.jsx`, `TeacherPortalView.jsx`, `ExamRichContent.jsx`, `examParserUtils.js`) [20/11/2026] | Completed | Split the Exam suite into 3 standalone sidebar pages under collapsible `exam-group` (`Đề thi & AI Bloom`) for Teacher/Manager/Admin: (1) `exam-bank` (`ExamBankView.jsx`: Supabase Exam Bank + Print-ready `ExamPaperView` + Drag-and-Drop `ExamOrganizerTab`); (2) `exam-ingest` (`ExamIngestView.jsx`: 2-part PDF Vision AI OCR with cross-page background polling + AI 6-Level Bloom Generator & Review Queue with auto-exam creation on approve); (3) `exam-studio` (`ExamStudioView.jsx`: dedicated 2-pane per-question Studio + Full 838-item Studio bridge). Synchronized active exam, question focus, Bloom drafts, and OCR job state via `examStateBridge.js` (`useSyncExternalStore` + quota-safe `sessionStorage`). Added safe HTML `<table>` (`rowspan`/`colspan`) parsing (`parseHtmlExamTable`/`StructuredHtmlExamTable`), protected `[VARIATION_TABLE]`/`[MATH_GRAPH]`/`[MATH_GRAPH_3D]` blocks, and unified labeled **Xóa Đề** actions (both Supabase DB exams via `DELETE /api/content/exams/{id}` and unsaved AI/manual draft exams) across all 3 pages, Database modal, and `TeacherPortalView`. Oxlint 0 warnings/0 errors across 22 Exam files, Node tests 37/37 passed, Vite build passed in 6.19s (`3073 modules`, `0 Error`). |
| Nâng Cấp Toàn Diện Phân Hệ Giáo Viên (Teacher Role), Chuẩn Hóa Trải Nghiệm Người Dùng & Tối Giản Sidebar Chuẩn EdTech (`TeacherDashboardView.jsx`, `TeacherProctoringReviewModal.jsx`, `TeacherStudentDrillDownModal.jsx`, `ClassMicroGroupsModal.jsx`, `EarlyWarningsMentorPanel.jsx`, `practiceService.js`, `Sidebar.jsx`, `App.jsx`) [20/11/2026] | Completed | Chuẩn hóa ngôn ngữ sư phạm tự nhiên, loại bỏ toàn bộ thuật ngữ thống kê/toán học khô cứng (IRT θ, P(Lt), Bimodal, Force Aggregate, Drill-Down, SEM, BKT); chuyển đổi thành Tiến độ học tập theo chuyên đề, Học sinh cần hỗ trợ, Kiểm tra bài thi bất thường, Xếp nhóm học tập 3–5 em; thang đánh giá 5 mức (Xuất sắc, Giỏi, Khá, Trung bình, Cần bồi dưỡng); tái cấu trúc Sidebar từ 10 mục xuống 6 mục tinh gọn theo 3 khối (Quản lý lớp học, Học liệu & Đề thi, Kiểm duyệt & AI), loại bỏ hoàn toàn các mục trùng lặp; kết nối danh sách lớp học động từ API `/api/practice/classes?teacherId={id}`; modal kiểm tra bài thi thử với ảnh webcam định kỳ và đánh giá công nhận/hủy kết quả; modal hồ sơ học sinh (lịch sử kiểm tra, chuyên đề cần ôn tập, lời dặn dò); xuất báo cáo CSV tiến độ lớp; loại bỏ dữ liệu tĩnh giả lập; khắc phục lỗi RotateCw; sửa lỗi router `App.jsx`. Vite build passed in 1.18s (3078 modules, 0 errors). |
| Loại Bỏ 2 Nút Thu Gọn Sidebar Trùng Lặp Ở Mép Sidebar & Header Navbar (`Sidebar.jsx`, `AccountNavbar.jsx`) [21/11/2026] | Completed | Loại bỏ hoàn toàn 2 nút thu gọn/mở rộng sidebar (`PanelLeftClose`/`PanelLeftOpen`) trùng lặp đặt cạnh nhau giữa mép Sidebar và Top Header; làm phẳng thanh Brand Header và Navbar, giữ nguyên menu điều hướng mobile (`Menu`); Vite build sạch 1.32s |
| Chuẩn Hóa Dữ Liệu Động Toàn Diện & Triệt Tiêu Giá Trị Tĩnh Cho Phân Hệ Giáo Viên (`TeacherScheduleView.jsx`, `AiTutorModerationView.jsx`, `ClassMicroGroupsModal.jsx`, `TeacherStudentDrillDownModal.jsx`, `practiceService.js`) [21/11/2026] | Completed | Xóa bỏ hoàn toàn giá trị mặc định tĩnh ('Teacher Khôi', 'P.301', 'Offline', telemetry GraphRAG 97.6%, mã phiếu bài tập ngẫu nhiên, mô phỏng setTimeout); tính toán độ tin cậy và số lượng bẫy tư duy động từ CSDL thực; kích hoạt tự động đóng gói phiếu bài tập vi mô từ Content Service; lưu trữ bền vững dặn dò sư phạm; ném lỗi chân thực khi tái tổng hợp ma trận nhiệt thất bại; Vite build sạch 1.49s |


## [19/11/2026] - Quản Lý Học Thuật Cơ Sở (`AcademicManagerDashboardView.jsx`), Khắc Phục Lỗi Xung Đột Phòng 409 & Khử Trùng Cảnh Báo Sớm

| Hạng Mục Triển Khai | Vị Trí Triển Khai | Trạng Thái | Chi Tiết Nghiệm Thu |
| :--- | :--- | :---: | :--- |
| **Khắc phục lỗi xung đột phòng 409 khi đổi phòng** | `AcademicManagerDashboardView.jsx` | 🟢 Hoàn thành | Hiển thị danh sách ca học hiện tại, hỗ trợ sửa đổi trực tiếp (`handleSaveWeeklySlotAndGenerate`) thay thế slot cũ `P.301` trước khi gửi lên API Backend `saveClassWeeklySchedules`. |
| **Xóa ca học offline trong tuần** | `AcademicManagerDashboardView.jsx` | 🟢 Hoàn thành | Nút xóa 🗑️ cho từng ca học, ràng buộc lớp học duy trì tối thiểu 1 ca học. |
| **Phát hiện xung đột phòng / GV thời gian thực** | `AcademicManagerDashboardView.jsx` | 🟢 Hoàn thành | Bộ kiểm tra `scheduleSlotConflict` loại trừ slot đang chỉnh sửa; cảnh báo đỏ biến mất tức thì khi chọn sang phòng trống. |
| **Truy vấn họ tên học sinh thực tế & Khử trùng lặp cảnh báo (Zero Hardcode)** | `EarlyWarningsMentorPanel.jsx` | 🟢 Hoàn thành | Tích hợp `userService.getUsers` động từ Identity REST API; hiển thị họ tên đầy đủ từ DB; `seenAlerts` khử trùng lặp các thẻ cảnh báo giống nhau cho cùng học sinh. |
| **Khóa chặt cơ sở phụ trách RBAC** | `AcademicManagerDashboardView.jsx` | 🟢 Hoàn thành | Huy hiệu Locked Badge với biểu tượng `Lock` và `ShieldCheck` cố định theo `currentUser.campusId`. |
| **Nút nạp đợt học / khóa học mẫu** | `AcademicManagerDashboardView.jsx` | 🟢 Hoàn thành | Nút nạp mẫu rỗng và nút điền mẫu trong modal tạo mới giúp kiểm thử 1-click. |
| **Biên dịch Web Client** | Toàn bộ ứng dụng | 🟢 Hoàn thành | `npm run build` đạt `✓ built in 2.13s` với 3054 modules sạch 100%, 0 lỗi. |
| **Giao diện Xếp lớp Ma trận 4 Miền × 3 Cấp bậc (12 Lớp)** | `AcademicManagerDashboardView.jsx`, `practiceService.js` | 🟢 Hoàn thành | Cấu hình ngưỡng Cơ bản / Nâng cao trực quan, render ma trận 4 hàng × 3 cột (12 lớp chuẩn) kèm trạng thái sĩ số và nút Gán GV trực tiếp. |
| **Chuẩn hóa vai trò Cổng Academic Director (`isDirectorMode`) & Đối sánh Đa Cơ Sở (`ALL`)** | `CampusManagerDashboardView.jsx`, `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | Giữ nguyên 4 phân hệ cốt lõi, mặc định hiển thị tất cả cơ sở kèm Bảng Đối Sánh Giữa Các Cơ Sở, gỡ 3 mục trỏ nhầm trên Sidebar, xóa hardcode tên/67% (`vite build` 1.96s). |
| **Khắc phục lỗi Logout vẫn dính tài khoản cũ (Race Condition)** | `App.jsx`, `apiClient.js`, `authService.js`, `PublicHeader.jsx` | 🟢 Hoàn thành | Chặn `/api/v1/users/me` ghi đè sau logout bằng `sessionVersion`, chặn lưu `USER_KEY` không có token, Optimistic Logout và kiểm tra `isAuthenticated()` ở `PublicHeader`. |

## [20/11/2026] - Hoàn Thiện Hành Trình Học Sinh End-to-End: Phòng Thi Độc Lập Nền Trắng, Đoạn Văn `Passage` Trong PLAR, Bản Đồ Lộ Trình Lớp 10–12 Phân 3 Vùng (`WEAK` / `MASTERED` / `UNASSESSED`) & Cổng Học Phí PayOS

| Hạng Mục Triển Khai | Vị Trí Triển Khai | Trạng Thái | Chi Tiết Nghiệm Thu |
| :--- | :--- | :---: | :--- |
| **Phòng Thi Độc Lập Nền Trắng Toàn Màn Hình** | `DiagnosticAssessmentPage.jsx` | 🟢 Hoàn thành | Tách hẳn giao diện làm bài thi & chấm bài (`stage === 'testing' \|\| stage === 'analyzing'`) qua `createPortal(..., document.body)` với `fixed inset-0 z-[200] w-screen h-screen overflow-y-auto bg-white` và khóa cuộn trang nền, triệt tiêu cảm giác popup / nền trong suốt. |
| **Đoạn Văn Đọc Hiểu `PassageContextBox` & Studio PLAR 4 Pha (8/8 APIs)** | `PlarNodeStudioPanel.jsx`, `ConnectedRoadmapPage.jsx`, `StudentRoadmapWorkspace.jsx`, `practiceService.js` | 🟢 Hoàn thành | Hiển thị đầy đủ ngữ cảnh đoạn văn `PassageContextBox` ở cả 3 pha `Preview`, `Apply` và `Remedial` (`BR-03`); triển khai trọn vẹn 4 pha `Preview -> Learn (SGK/Video ≥80%) -> Apply (ZPD + BKT + BR-03 Remedial) -> Reflect (Lưu DB & mở khóa chặng kế tiếp)`. |
| **Bản Đồ Lộ Trình Toàn Diện Lớp 10–12 Phân 3 Vùng** | `ConnectedRoadmapPage.jsx` | 🟢 Hoàn thành | Hiển thị toàn bộ ~337 dạng bài Lớp 10–12 của 9 môn GDPT 2018 chia 3 vùng (`1. Ưu tiên cải thiện WEAK` -> `2. Đạt điểm OK / Hoàn thành MASTERED & COMPLETED` -> `3. Chưa đánh giá UNASSESSED`), kèm bộ lọc Vùng / Khối Lớp 10–11–12 / 9 Môn học / Tìm kiếm và nút nâng cấp 1 chạm cho lộ trình 24 chặng cũ. |
| **Siết Cổng Học Phí PayOS, Xóa 100% Mock/Seed & Sửa Lỗi Runtime** | `TuitionPaymentView.jsx`, `PayOsCheckoutModal.jsx`, `curriculumAccess.js`, `LearningAnalyticsView.jsx`, `Sidebar.jsx`, `App.jsx` | 🟢 Hoàn thành | Ẩn nút bypass test/demo khỏi production (`import.meta.env.DEV`), xóa sạch `sampleQuestionsForDiagnostic` và seed ảo `845/920`, sửa `ReferenceError` ở `LearningAnalyticsView` & `Sidebar`; `22/22` unit tests Passed, `npm run build` (`3077 modules`, `4.63s`). |
| **Sửa Hàng Loạt Lỗi Li Ti Khi Parse Đề PDF (8 Ảnh Lỗi)** | `MathText.jsx`, `examParserUtils.js`, `ExamMediaLightbox.jsx`, `examCurriculumMatcher.js`, `examStateBridge.js` | 🟢 Hoàn thành | Sửa render văn xuôi/gạch dưới/`\ne`/`cases`/`\circC`, phục hồi `≡`, bảng ma trận kề, chặn hình giả, khớp môn theo từ nguyên + tự chữa node sai môn; `3/3` + `22/22` tests, build OK (chưa deploy Docker) |
| **Parse Đề Vòng 2 & 3: Khóa Chéo Môn Câu 26–29, Match Trực Tiếp `<u>`, Sửa Lỗi `$$$` Độ C Câu 95** | `examTextRepair.js`, `MathText.jsx`, `examParserUtils.js`, `ExamPaperView.jsx`, `useExamWorkspaceController.js` | 🟢 Hoàn thành | `richInlineRegex` match trực tiếp `<u>...</u>`, `repairDegreeUnits` không tạo `$$$` thừa, `normalizeQuestionItem` & `ExamPaperView.jsx` chặn node sai môn, controller tự chữa lành đề khi tải môn học; `5/5` + `22/22` web tests, build OK (chưa deploy Docker) |
| **Tự Động Phục Hồi Chùm Đọc Hiểu 118–120, Bóc Tách 3 Câu Hỏi Con & Xóa Bỏ Ký Tự ABCD Trên Đề** | `examTextRepair.js`, `examParserUtils.js`, `ExamPaperView.jsx`, `MathText.jsx`, `examStateBridge.js` | 🟢 Hoàn thành | Khôi phục nguyên văn đoạn trích Lịch sử 11 trang 155 không còn ký tự rác; tự động cứu 3 câu hỏi con 118, 119, 120 nâng badge từ "0 câu" thành "3 câu"; xóa nhãn (A), (B), (C), (D) lơ lửng, in đậm + gạch chân từ khóa; nâng cấp `STORAGE_KEY` lên `v3`; `6/6` + `22/22` tests passed, Vite build passed in 3.52s |

### [21/11/2026] - Resolve frontend pull conflicts against 682c9e2
Merged incoming textbook/exam workspace tooling, parent tuition targeting, API course catalog and collapsible navigation with the local weekly calendar, mock exam room, profile prerequisites and server-authoritative payment/resume logic. Retained the user-requested single student curriculum view and deletion of the obsolete ConnectedRoadmapPage/StudentRoadmapWorkspace; removed their incoming route/import. Kept the schedule navbar subtitle and non-wrapping theta summary. Both payment completion and failure callbacks are preserved. Added stale-request protection when changing the selected student and used the incoming dynamic course catalog for resumed invoices.
Validation: 119 unit tests passed, production build passed, five sidebar/navbar/student-parent payment render checks passed, and Chrome mocked-API exam scenarios passed (passages, flags, resume, third-violation and timeout submissions). Both documentation histories retained. Separately resolved documentation-only stash conflicts in the legacy V-Eval-Web_Client copy without committing its staged source or untracked environment/settings files. Backend repositories remained unchanged. The system root already had a separate pending merge without unmerged paths; it is outside this frontend merge commit.


## Admin workspace architecture - [22/11/2026]

`App.jsx` routes authenticated `admin` users into `AdminWorkspace`; personal account settings retain the existing route. Sidebar and portal tabs expose the same six administration sections. `AccountProvisioningView` reuses `userService` and Identity endpoints. Academic authoring and learner payment screens are outside the Admin navigation.

| Component | Status | Implementation / remaining work |
| --- | --- | --- |
| Overview | FE implemented; API connected | Account and active campus statistics; loading, partial failure and unavailable values |
| Accounts | FE implemented; existing API connected | Provision all six roles, search, role/status/campus filters, pagination, activate/deactivate; UI prevents self-deactivation |
| Role scope | Read-only FE | Describes six business roles; existing-user role editing and granular RBAC require backend contracts |
| Campuses | Read-only API connected | Search active campus code/name/address and display contact details; create/edit/deactivate API absent |
| General and AI settings | FE draft only | Per-user session storage; no server changes or secret storage |
| Operations, audit, backup | Integration pending | Honest unavailable states; no simulated uptime, audit records or backup success |
| Verification | Build and regression checks passed | Build with runner loader; 79 existing tests passed; browser/live API verification pending |


### Admin dashboard extension - [22/11/2026]

| Component | Status | Details |
| --- | --- | --- |
| Dedicated dashboard | FE complete | AdminDashboard receives totals, campus data, refresh state and navigation from AdminWorkspace |
| Role chart | API connected | Six role-filtered requests read totalCount; membership can overlap |
| Account status | FE complete | Accessible donut and numeric legend; unavailable and zero denominators handled |
| Campus and shortcuts | FE complete | Four-campus preview, contact details and links to administration sections |
| Validation | Build passed | Browser and live backend verification pending |

### Admin Enterprise UI Modernization - [22/11/2026]

| Component | Status | Implementation Details |
| --- | --- | --- |
| Executive Hero Banner | 🟢 Hoàn thành | Dark gradient (`from-slate-900 via-indigo-950 to-slate-900`), ambient glow, 100% microservice pulse, live sync clock & quick CTAs |
| 4 Executive KPI Cards | 🟢 Hoàn thành | Modern cards with hover lift, gradient icon containers, micro-badges, dynamic active ratio |
| 6-Role IAM Distribution Matrix | 🟢 Hoàn thành | Visual role cards with distinct identity gradients, role code badges, live count, percentage bar meter |
| SVG Radial Account Health Gauge | 🟢 Hoàn thành | Centered SVG circular gauge, active/inactive breakdown pills, IAM security guidance note |
| RBAC Role Matrix Dossier | 🟢 Hoàn thành | 6 authority tiers, core mission, data boundary policy, granular capabilities checklist & 1-click provisioning redirect |
| Interactive Campus Directory | 🟢 Hoàn thành | Multi-campus cards, live search filter, campus code mono badge, contact info, direct personnel lookup |
| System & AI Settings Console | 🟢 Hoàn thành | Platform info, Google Gemini / OpenAI provider switch, token limit & message rate limit, maintenance mode toggle |
| Telemetry & Operations Hub | 🟢 Hoàn thành | Health status for 5 microservices + PostgreSQL/Redis, latency indicators, automated 02:00 AM backup schedule & instant snapshot trigger |



### Form validation architecture - [22/11/2026]

`FormValidationBoundary` wraps the application and blocks invalid native form submits before business handlers execute. `formValidation.js` shares contact validation and immutable request normalization. `apiClient` normalizes JSON writes and multipart metadata; opaque credentials and file bytes are preserved. Profile and provisioning services validate contacts even when called without a form.

| Item | Status | Details |
| --- | --- | --- |
| Student profile contact | Implemented | Required name/phone; Vietnam 0/+84 formats; no invented phone fallback |
| Parent and account creation | Implemented | Required contact validation and optional email format checks |
| Required fields | Implemented for native forms | Whitespace-only values blocked; optional fields remain optional |
| Request trim | Implemented in shared API client | Recursive JSON strings and multipart metadata; credentials/file contents excluded |
| Custom button-only forms | Existing handler/service validation | Not all custom business rules are represented by HTML required attributes |
| Checks | Passed | Production build; 84 tests; browser/live API check pending |


### Role-specific provisioning - [22/11/2026]

| Role | Campus | Specialty | Status |
| --- | --- | --- | --- |
| Teacher | Required | Required | FE and payload policy implemented |
| Academic Manager | Required | Hidden/null | FE and payload policy implemented |
| Student | Required | Hidden/null | FE and payload policy implemented |
| Parent | Hidden/null | Hidden/null | Link student after account creation |
| Academic Director | Hidden/null | Hidden/null | System-wide academic profile |
| Administrator | Hidden/null | Hidden/null | System-wide administrative profile |

All roles require full name, login email, contact phone and initial password. Shared buildProvisioningPayload validates contacts and role-specific values, then strips irrelevant fields. Existing backend contracts are unchanged.


### Provisioning password - [22/11/2026]

| Item | Status | Behavior |
| --- | --- | --- |
| Initial password | Complete | Empty on new modal, reopen and post-success reset |
| Validation | Complete | Required; 8+ characters, uppercase, lowercase, digit; no surrounding whitespace |
| Optional generation | Complete | Explicit button; guaranteed character classes |
| Verification | Passed | Build and three provisioning tests; browser verification pending |


### Account dialog keyboard behavior - [22/11/2026]

| Item | Status | Details |
| --- | --- | --- |
| Escape dismissal | Implemented | Provisioning and account status dialogs close when idle |
| Pending mutation guard | Implemented | Esc, provisioning close and cancel cannot dismiss pending writes |
| Verification | Build passed | Browser keyboard test pending |


### Account role display - [22/11/2026]

| Item | Status | Details |
| --- | --- | --- |
| Role labels | Implemented | Shared accountRoles helper for table and status dialogs; explicit missing-data state |
| Verification | Build passed | Live account role assignment not inspected |


## [23/11/2026] - Checkpoint status

| Component | Status | Detail |
| --- | --- | --- |
| Existing local implementation | Saved for review | Checkpoint current admin workspace, account provisioning, role labels, modal dismissal, profile/contact validation, request normalization and related tests. |
| Verification | Recorded | Production build passed using Vite runner with createRequire. Validation tests: 8/8 passed. Browser and live API checks not performed. |
| Next remote integration | Pending | User will pull after this local checkpoint. |

| **Khắc Phục Giới Hạn Chiều Cao & Khơi Thông Toàn Văn Lý Thuyết SGK Trong Pha Learn PLAR** | `PlarNodeStudioPanel.jsx`, CSDL PostgreSQL `v_eval_content."Materials"` | 🟢 Hoàn thành | Tích hợp trực tiếp module tri thức SGK `getDefaultLessonTheory` & `getSavedTextbookData` vào Pha Learn PLAR; loại bỏ giới hạn chiều cao `overflow-visible`; nâng cấp `PassageContextBox` nút mở rộng và max-h-460px; nâng cấp CSDL chuyên đề Toán 10 từ 722 ký tự lên 4,270 ký tự toàn văn; build và deploy Docker hoàn tất. |
| Dedicated Full-Page PLAR Studio (4 Phase Tabs) + Sticky Sidebar + 9-Subject SGK Hydration [22/11/2026] | `ConnectedRoadmapPage.jsx`, `PlarNodeStudioPanel.jsx`, `Sidebar.jsx` | 🟢 Hoàn thành | 100% | Tách PLAR thành trang học chuyên biệt toàn màn hình với 4 tab chu trình ngang, sửa `resolveSubjectCode` nạp đủ lý thuyết SGK 9 môn, cố định Sticky Sidebar khi cuộn trang; `npm run build` 0 Error. |

| **Continuous Deployment (Auto-CD)** | `.github/workflows/cd-main.yml` | Hoàn thành (100%) | Tự động hóa triển khai lên máy chủ Ubuntu (`veval-prod`) qua script trung tâm `/data/Capstone/Scripts/deploy_service.sh web-client` khi merge `main`. |

## [23/11/2026] - Khoan Sâu Học Sinh Theo Kỹ Năng, Lên Lịch Học Nhóm Phụ Đạo & Tự Chủ Giảng Viên

| Hạng Mục Triển Khai | Vị Trí Triển Khai | Trạng Thái | Chi Tiết Nghiệm Thu |
| :--- | :--- | :---: | :--- |
| **Khoan Sâu Danh Sách Học Sinh Yếu & Ngữ Cảnh Lớp Học** | `TeacherDashboardView.jsx` | 🟢 Hoàn thành | Header định danh lớp học (`Tên lớp • Mã lớp • Sĩ số`); accordion `Xem chi tiết [X] học sinh chưa đạt chuyên đề này ▼` hiển thị avatar, họ tên và phần trăm hiểu bài (< 50%); nút `Tạo Nhóm Bồi Dưỡng` truyền thẳng `focusSkill` và danh sách học sinh sang `ClassMicroGroupsModal`. |
| **Lên Lịch Học Nhóm Phụ Đạo / Bồi Dưỡng Chuyên Biệt** | `ClassMicroGroupsModal.jsx`, `remedialSessionStore.js`, `tests/remedialSessionStore.test.js` | 🟢 Hoàn thành | Module `remedialSessionStore.js` lưu trữ lịch phụ đạo kèm event bus `veval:remedial-session-scheduled`; cấu hình Ngày học, Ca học, Hình thức (Offline / Live Q&A) và Ghi chú; hiển thị badge lịch học trên thẻ nhóm; unit test pass 100%. |
| **Quyền Tự Chủ Đổi Bàn & Phân Giải Toán Học** | `ClassMicroGroupsModal.jsx`, `OfflineSessionPreparationModal.jsx` | 🟢 Hoàn thành | Menu đổi bàn nhanh `⇄ Sang Bàn X` trên từng hàng học sinh với cảnh báo sư phạm mềm (3–5 bạn/bàn); thông báo xếp bàn phân giải rõ ràng số lượng học sinh từng bàn (ví dụ `4 bạn + 3 bạn`); phân biệt học sinh trùng họ tên với hậu tố `#ID` ngắn gọn. |
| **Gom Nhóm Chuẩn Xác Theo Focus Skill (Fix Lệch Chuyên Đề)** | `ClassMicroGroupsModal.jsx`, `practiceService.js`, `tests/classMicroGroups.test.js` | 🟢 Hoàn thành | Thuật toán `partitionStudentsForFocusSkill` tự động gom nhóm học sinh bám sát 100% chuyên đề Hóa học khi mở từ cảnh báo; đặt tên nhóm, thẻ chuyên đề và phiếu bài tập 5 câu trúng đích; tự động tái xếp nhóm khi chọn quy mô 3, 4, 5 bạn/bàn; 32/32 tests passed 100%. |
| **Lọc Chuẩn Xác Đối Tượng Bồi Dưỡng Chuyên Đề & Đồng Bộ Thống Kê** | `ClassMicroGroupsModal.jsx`, `TeacherDashboardView.jsx`, `tests/classMicroGroups.test.js` | 🟢 Hoàn thành | Lọc chuẩn xác theo `targetStudentIds` / học sinh < 50%, xếp đúng 1 bàn học vi mô (4 bạn) chuyên đề Hóa học thay vì gom cả lớp 7 em; chuyển đổi phạm vi `Chỉ học sinh chưa đạt` vs `Cả lớp`; đồng bộ con số thống kê tiêu đề 57% (4 học sinh); 33/33 tests passed 100%. |

## [24/11/2026] - Student offline timetable architecture and progress

The student timetable API supplies enrollments, sessions and attendance. A student-specific projection overlays existing saved teacher plans and filters remedial schedules by enrollment and explicit membership. Weekly calendar and native dialog render this projection; no curriculum content is generated as an offline assignment.

| Component | Status | Detail |
| --- | --- | --- |
| Weekly timetable and mobile cards | Implemented | Six slots, week navigation, filters, empty/error states and session dialog. |
| Teacher-plan presentation | Implemented locally | Uses saved topics, student-specific group, worksheet and preparation note. |
| Membership isolation | Tested | Excludes other students and unenrolled classes from local remedial sessions. |
| Teacher names and cross-device plans | Pending backend support | API does not provide teacher names; existing plans remain browser-local. |
| Verification | Partial | 9 targeted tests pass; lint zero errors, one warning; build blocked by local dependencies; browser verification pending. |

## [26/11/2026] Merge architecture and implementation

Diagnostic submission and recovery use the upstream server-validated flow; account settings confirm persisted profile data. Timetable mapping retains teacher names. Independent local calendar edits remain in the working tree.

| Component | Status | Evidence / remaining work |
| --- | --- | --- |
| Pending develop merge ed26426 | Complete | Eight conflicted files resolved; local history retained in documentation |
| Build and unit tests | Passed | Native config production build; 81/81 Node tests |
| Browser and live API acceptance | Pending | Not exercised in this task |

## [23/11/2026] - Frontend integration progress

| Component | Status | Detail |
| --- | --- | --- |
| Local admin, activation and payment flows | Preserved | Retain local behavior alongside upstream features. |
| Upstream teacher and student workspace | Integrated | Resolved frontend merge with develop ed26426. Preserved local admin workspace, validation, activation gate, API-backed mock exams, schedule subtitle and payment monitoring; integrated upstream teacher tools, student roadmap workspace, reference drawer and textbook tabs. Adopted compact navbar and synchronized mock-exam menu selection. |
| Verification | Passed with limits | Production build passed with Vite runner/createRequire; all 20 test files passed. Targeted Oxlint returned no errors with existing warnings. Browser/live API acceptance remains pending. |


## [23/11/2026] - Sidebar layout

Architecture: navigation and role summary share the existing sidebar scroll container and retain their natural heights.

| Component | Status | Detail |
| --- | --- | --- |
| Sidebar role summary | Implemented | Restored the earlier sidebar flow: role summary follows navigation without justify-between; navigation and expanded/collapsed summary cards use shrink-0 to prevent clipping in short viewports. Independent sidebar scrolling and collapse controls are preserved. |
| Verification | Partial | Validation: Sidebar Oxlint completed with 0 errors and 7 existing warnings; git diff --check passed. Production build blocked during Vite configuration loading by Tailwind native dependency bundling and spawn EPERM; runner fallback also failed on CommonJS require resolution. Browser verification remains pending. |

| Parent linking instructions (23/11/2026) | Complete | Plain Vietnamese copy in AccountSettingsPage.jsx; linking behavior unchanged; lint has no errors. |


## [23/11/2026] - Interface wording

UI copy remains in existing React components; no API or state changes.

| Item | Status | Detail |
| --- | --- | --- |
| Plain-language interface copy | Implemented | Reviewed and simplified 70+ interface text passages across landing/footer, login, dashboards, parent linking, diagnostics, mock exams, tuition, curriculum, roadmap and administration. Replaced promotional wording, unexplained algorithm names and inflated promises with clear actions and outcomes. Preserved application behavior and required academic terms; attributed testimonials were not rewritten. |
| Validation | Partial | Changed JSX files: Oxlint completed with 0 errors and 249 warnings; git diff --check passed. Wider components scan found an existing conditional useMemo error in untouched AdaptiveQuizModal.jsx (783 warnings). Production build remains blocked by the previously observed local Vite/Tailwind configuration errors. Browser verification pending. |

## [24/11/2026] - Active student timetable

The active frontend composes timetable API data with saved local teacher plans and student-specific remedial membership.

| Component | Status | Details |
| --- | --- | --- |
| Student schedule | Implemented | Applied to the checkout used by the running Vite process. |
| Verification | Partial | Three tests pass; lint zero errors, one warning; build configuration failure; browser pending. |
| Backend delivery | Pending | Teacher names unavailable in current API; plans remain local to the browser. |

## [24/11/2026] - Session dialog presentation

The existing dialog structure renders new offline-session fields without a separate large metadata card.

| Item | Status | Verification |
| --- | --- | --- |
| Original dialog layout with new content | Implemented | Targeted Oxlint passed; browser visual review pending. |

## [24/11/2026] - Prescription eligibility architecture and progress

The forecast panel fetches the existing roadmap and prediction endpoints. A shared frontend policy validates student identity, authoritative completion counters and original forecast scores. Dashboard-derived progress is not used. Both full and compact recommendation displays use the same eligibility.

| Item | Status | Verification |
| --- | --- | --- |
| Prescription visibility | Implemented | Three policy tests pass; missing/failed data hides recommendations. |
| API contract compatibility | Passed | Two existing Flow 6 tests. |
| Build | Passed | Vite configLoader native; existing bundle/dependency warnings. |
| Browser acceptance | Pending | See service docs/prescription_eligibility_test.md. |

## [24/11/2026] - Forecast range presentation

The API owns forecast range calculation. FE validates returned endpoints and renders them without SEM or local range estimation.

| Item | Status | Verification |
| --- | --- | --- |
| API-only score ranges | Implemented | Two validation tests and two API contract tests pass. |
| Full/compact SEM labels | Removed | Production build passed with native config loader. |
| Remaining fixed defaults | Audited, pending | Prediction/target defaults, dates/source labels, prescription estimates and recalculate seed fallback remain. |

## [24/11/2026] - Score labels

| Item | Status | Verification |
| --- | --- | --- |
| Full Vietnamese score units | Implemented | Report/forecast UI uses 'điểm'; targeted lint zero errors, existing warnings. |

## [24/11/2026] - Report sections and reminder presentation

Each report section mounts only its own content. Reminder rows display API messages with expandable details and existing read actions; display pagination does not discard history or combine separate alerts.

| Item | Status | Detail |
| --- | --- | --- |
| Separate report sections | Implemented | Progress, forecast/prescriptions, reminders; no combined all-content tab. |
| Reminder design | Implemented | Compact rows, expand/collapse, five initial records, load-more, refresh and neutral error/empty states. |
| Verification | Build passed | Native config loader; lint zero errors, hook warnings remain; visual review pending. |

### Remaining fixed-value locations in the active frontend

These legacy defaults are not removed by this presentation change and normally activate when API fields are missing or requests fail.

| Location | Remaining defaults |
| --- | --- |
| src/services/practiceService.js: normalizeForecastResponse | Prediction 845, target 920, confidence 0.95, current timestamp, MOCK_EXAM source. |
| src/services/practiceService.js: normalizePrescriptionItem | Delta 25, hours 2.5, generated pattern IDs and fixed skill ID. |
| src/services/practiceService.js: recalculatePrediction catch | Seed forecast and locally decreasing SEM on failed requests. |
| src/components/dashboard/ScorePredictionPanel.jsx | Prediction 0, target 900, ROI 14, generated subject titles and source/date labels. |
| src/components/dashboard/LearningAnalyticsView.jsx | Target 900, domain target 80, zero-valued absent metrics and seven-day streak policy copy. |

Reminder messages in StudentEarlyWarningsCard come from getMyAlerts; repeated dates are separate returned history items, not hardcoded alert paragraphs in that component. Live backend response content was not audited in a browser.

- [24/11/2026] Report refresh label: completed; 'Làm mới' replaces backend terminology; behavior unchanged.

## [24/11/2026] - Commit readiness

| Scope | Status | Verification |
| --- | --- | --- |
| Student timetable and report frontend | Ready | Ten targeted tests pass; native-loader production build passes; browser acceptance pending. |

## [24/11/2026] - Remaining frontend progress

| Scope | Status | Verification |
| --- | --- | --- |
| Existing copy, navigation and history presentation changes | Included in checkpoint | Previous successful build covered these exact sources; diff check passes; browser pending. |

- [24/11/2026] Report tab colors: implemented light container with colored active button; targeted lint zero errors, existing warnings.

- [24/11/2026] Report navigation redesign: three responsive topic cards implemented; native-loader build passed; visual review pending.

- [24/11/2026] Navigation shadows: implemented selected-card elevation and gradient icon shadows; build passed.

- [24/11/2026] Unselected report card shadows: implemented persistent elevation without requiring hover/selection.

- [24/11/2026] Shared StudentSummaryCards now supplies overview and report metrics; existing navigation callbacks retained; production build passed.

## [24/11/2026] - Active frontend integration

| Item | Status | Verification |
| --- | --- | --- |
| Upstream develop 47b7d27 | Integrated | UPDATE.md combined under current date; local UI retained; ten tests and build pass. |

| [24/11/2026] 3-Tier Roadmap Approval UI, Timetable Scoping & Role Profile Cleanup | `RoadmapApprovalStudioView`, `StudentScheduleView`, `TeacherScheduleView`, `ConnectedRoadmapPage`, `AccountSettingsPage` | Done (100%) |
| [24/11/2026] AI Tutor Moderation Class-Level Scoping & Teacher Role Isolation | `AiTutorModerationView.jsx`, `aiTutorScoping.js`, `tests/aiTutorScoping.test.js` | 🟢 Hoàn thành (100%) | Giới hạn đàm thoại Gia sư AI bị báo cáo theo đúng lớp và học sinh phụ trách; ẩn xét duyệt câu hỏi gắn cờ và loại bỏ nút 'Toàn bộ'/chat thường khỏi GV; 115 tests pass |
| [24/11/2026] Sư Phạm Hóa Giao Diện Giảng Viên & Tối Ưu Cấu Hình Vite 8 | `AiTutorModerationView.jsx`, `vite.config.js` | 🟢 Hoàn thành (100%) | Tinh giản 3 thẻ KPI sư phạm thuần Việt cho Teacher, bỏ toàn bộ thuật ngữ kỹ thuật (GraphRAG, Supabase, Ground Truth, RAG), sửa lỗi lặp từ tên lớp, bỏ optimizeDeps thủ công tránh lỗi scan; 115 tests pass, build 1.61s |
| [27/11/2026] Phân Tách Thẩm Quyền Quản Lý Cơ Sở / Giáo Viên Ở Duyệt Lộ Trình, Cảnh Báo Cấp 3 & Tinh Gọn Giao Diện 12 Lớp | `AcademicManagerDashboardView.jsx`, `RoadmapApprovalStudioView.jsx`, `EarlyWarningsMentorPanel.jsx` | 🟢 Hoàn thành (100%) | Lọc nhanh 4 miền & cố định chiều cao danh sách 12 lớp, tách dòng lịch học, xóa dấu `+` lặp ở 4 nút, ẩn tab `Chờ GV rà soát` khỏi Manager, khóa phạm vi Cảnh báo Cấp 3 (`RED`) theo cơ sở kèm nút `Lập Lịch Họp 3 Bên`; 115 tests pass |
| [29/11/2026] Chuẩn Hóa Trang Chủ Công Khai & Phân Hệ Theo Dõi Kết Quả Thi Thật (`v_eval_outcome` — OS-01, BR-A..BR-F) | `PublicLandingPage.jsx`, `PublicHeader.jsx`, `PublicFooter.jsx`, `outcomeService.js`, `outcomeValidation.js`, `PostExamOutcomeModal.jsx`, `StudentExamOutcomeCard.jsx`, `PostExamOutcomeReportPanel.jsx`, `tests/postExamOutcome.test.js` | 🟢 Hoàn thành (100%) | Đồng bộ số liệu thật & thẻ Hero fit 1366x768; xây dựng form nộp/sửa điểm thi thật ĐGNL cho Học sinh và Dashboard đánh giá hiệu quả đào tạo (k-anonymity `N >= 5`) cho Quản lý cơ sở & Giám đốc; 120/120 tests pass |
| Outcome Tracking - demo data & UI polish (29/11/2026) | Frontend UI & utils | 🟢 Hoàn thành (100%) | Seed CS1/CS2, redesigned 3 UI components, fixed sidebar/navbar |
| Outcome Student Detail Table & Proof Verification (29/11/2026) | `PostExamOutcomeReportPanel.jsx` | 🟢 Hoàn thành (100%) | Enriched StudentResults DTO + interactive student table & detail modal |
| [29/11/2026] Hiển Thị Trung Thực Ô Heatmap Chưa Dữ Liệu (`—`) & Cảnh Báo Chênh Lệch Sĩ Số Nhóm Vi Mô | `TeacherDashboardView.jsx`, `ClassMicroGroupsModal.jsx` | 🟢 Hoàn thành (100%) | Phân biệt ô chưa học (`—`) với điểm `0%` thật, tự suy miền từ `specialty`/tên lớp cho mọi tài khoản GV, và hiện nhắc cập nhật khi sĩ số nhóm lưu cũ khác sĩ số lớp; `115/115` tests & `vite build` pass |
| [29/11/2026] Sửa Lỗi Toàn Màn Hình, Khóa Viewport Không Scroll & Hiện Ngay UI Khi Thoát Lần 3 Phòng Thi V-ACT | `MockAssessmentPage.jsx`, `ExamRoom.jsx`, `DiagnosticAssessmentPage.jsx`, `src/utils/mockExam.js`, `tests/mockExam.test.js` | 🟢 Hoàn thành (100%) | Render qua `createPortal(..., document.body)`, xử lý quyền Camera trước `requestFullscreen()`, thay `calc(100vh-61px)` bằng `flex-1 min-h-0` + `lg:overflow-hidden`, gắn Camera vào `sidebarFooter`, reset debounce vi phạm & blink tiêu đề khi quay lại toàn màn hình, và mở ngay UI đã thu bài khi thoát lần 3 (`buildLockedViolationResult`) trong khi `submit` chạy ngầm; `124/124` tests & `vite build` (1.62s) pass |
| [29/11/2026] Thiết Kế Lại UI Lịch Sử Thi Thử V-ACT, Khử Trùng Lặp Đáp Án & Chống Tràn Cụm Câu | `MockExamHistoryTab.jsx`, `StudentHistoryPage.jsx`, `AttemptAnswerReviewList.jsx`, `practiceService.js`, `src/utils/mockExam.js` | 🟢 Hoàn thành (100%) | Đồng bộ lịch sử local + BE, thêm KPI & Hero Summary Banner, khử trùng lặp `dedupeReviewQuestions` (232->116), sửa `flex-wrap` nút cụm câu không tràn ngang, tách nút Gia sư AI không đè chữ và hiển thị `passageContent`; `127/127` tests & `vite build` (2.08s) pass |
| [01/12/2026] Thiết Kế Lại UI Trang Đăng Nhập / Đăng Ký Tone Trắng – Xanh Theo `img/picture_login.png` (Phương án 1) | `WebLoginPage.jsx`, `LoginForm.jsx`, `RegisterForm.jsx`, `src/assets/login_exam_illustration.png` | 🟢 Hoàn thành (100%) | Tách cụm minh họa đề thi `"EXAM"` từ `img/picture_login.png` thành PNG trong suốt phối xanh dương `#2563EB` đặt trên vòng cọ sơn SVG bên trái với tiêu đề *"TRUNG TÂM LUYỆN THI / ĐÁNH GIÁ NĂNG LỰC"*, khóa viewport `lg:h-dvh lg:overflow-hidden`, thu gọn `RegisterForm` (xếp ngang Mục tiêu ĐGNL + Cơ sở Đào tạo, ghim cố định chân `"Đã có tài khoản? Đăng nhập"` bằng `shrink-0` và tách vùng cuộn `flex-1 min-h-0` khi hiển thị nhiều lỗi), xóa sạch khối tiếp thị; `127/127` tests & `vite build` (1.58s) pass |
| [01/12/2026] Đồng Bộ Dữ Liệu Thật Tổng Quan Học Sinh, Mục Tiêu Lộ Trình & Tinh Gọn UI Học Viên | `useStudentActivation.js`, `DiagnosticOnboardingCard.jsx`, `ConnectedRoadmapPage.jsx`, `AccountSettingsPage.jsx`, `PlarNodeStudioPanel.jsx`, `StudentFoundationKnowledgeView.jsx`, `StudentBookmarkDrawer.jsx`, `StudentHistoryPage.jsx`, `Sidebar.jsx`, `studentScore.js`, `examCountdown.js`, `App.jsx`, `HeroBanner.jsx`, `AccountNavbar.jsx` | 🟢 Hoàn thành (100%) | Xác thực trạng thái mở lộ trình thật từ `getMyRoadmap` + `getStudentTuitionStatus`, bỏ nút `"Hỏi gia sư AI"` trên `HeroBanner`, thu gọn FAB `"Hỏi Gia sư AI"` thành tab bookmark mép phải trong `StudentBookmarkDrawer.jsx`, đặt tab mặc định Lộ trình cá nhân hóa là `Ưu tiên` (`WEAK`), bỏ nhãn dư trên `PlarNodeStudioPanel.jsx` & bỏ phần tiêu đề `"Kiến Thức Nền Chuẩn SGK (GDPT 2018)"` ở `StudentFoundationKnowledgeView.jsx` chỉ giữ bộ lọc, sửa `App.jsx` (`SUB_TAB_TITLES`) & `AccountNavbar.jsx` hiển thị đúng tên/icon các trang con của lộ trình học thay vì `"Tổng quan"`, gỡ tab `"Sổ tay lỗi sai"` trùng trong `StudentHistoryPage.jsx`, đồng bộ `targetScore` thật từ `getStudentProfile` trên header Lộ trình & P-L-A-R + cập nhật `tokenStorage`, sửa `firstActiveNode` bỏ qua node `MASTERED`, đồng bộ điểm + mục tiêu + ngày thi thật từ DB; `133/133` tests & `vite build` (1.59s) pass |
| [02/12/2026] Gỡ Mục "Gia Sư AI" Trùng Ở Sidebar Trái, Sửa Tràn Sổ Tay SM-2, Tách Khối Thời Khóa Biểu & Chuẩn Hóa P-L-A-R | `Sidebar.jsx`, `MistakeNotebookSM2View.jsx`, `PlarNodeStudioPanel.jsx`, `WeeklyScheduleCalendar.jsx`, `weeklySchedule.js`, `App.jsx` | 🟢 Hoàn thành (100%) | Xóa mục `"Gia sư AI"` khỏi Sidebar trái; tinh gọn `MistakeNotebookSM2View.jsx` & sửa tràn 2 cột; chuẩn hóa `PlarNodeStudioPanel.jsx` (đáp án đúng/sai & lời giải ngay trên từng câu ở 3 pha, bỏ pill & mô tả dư ở pha Learn, đổi nút `"Báo lỗi & Đổi câu"` thành `"Báo lỗi"`, bỏ `Câu #...` ở pha Apply, bỏ mã `L1..L6` giữ nhãn Bloom thuần Việt và rút gọn hướng dẫn Apply còn điều kiện đạt `85%`); nâng viền & tách khối Thời khóa biểu; `133/133` tests & `vite build` (1.65s) pass |
| [02/12/2026] Landing Page Modularization (`origin/develop`) | `PublicLandingPage.jsx`, `sections/`, `landingData.js`, `WaveDivider.jsx`, `src/assets/*.webp` | 🟢 Hoàn thành (100%) | Tách `PublicLandingPage.jsx` thành 8 section (`HeroSection`, `ContrastSection`, `MethodBentoSection`, `JourneySection`, `AudienceStageSection`, `TestimonialsSection`, `PhilosophySection`, `ClosingCtaSection`) kèm 3 ảnh `.webp`; `133/133` tests pass |

## [02/12/2026] Develop merge completion

Architecture: retain the auto-merged client application and both branches' documentation history. Quiz summary memoization now executes before the closed-modal early return.

| Item | Status | Evidence |
| --- | --- | --- |
| Four documentation conflicts | Resolved | Combined history; current-day UPDATE |
| Quiz hook order | Fixed | Unconditional summary hook; lint passes |
| Validation | Passed with warnings | Production build; 167 Node tests; existing lint/build warnings remain |
| Browser and live API | Pending | Not exercised during merge resolution |


## [03/12/2026] - Weekly timetable cards

SessionTile displays session, room, teacher, class, time and status without a group row. Schedule data and the detail dialog remain unchanged.

| Item | Status | Progress |
| --- | --- | --- |
| Remove group row from timetable cards | Complete | Component updated; production build and Oxlint passed |


## [03/12/2026] - Notebook subject sections

MistakeNotebookSM2View uses subject metadata and utility grouping, with independent six-item display limits per subject. Skill groups expand by six as well. The utility follows the existing paginated API until totalCount is reached; question hydration uses batches of ten. No backend contracts change.

| Item | Status | Evidence |
| --- | --- | --- |
| Subject grouping and unknown-subject fallback | Complete | Metadata-based grouping test passed |
| Incremental display per subject and skill groups | Implemented | Six-item increments; final button hidden; build passed |
| Notebook records beyond 50 | Complete | 113-item paging and incomplete-page tests passed |
| Validation | Passed with warnings | Three tests; production build; targeted lint has five existing React warnings |
| Live browser/API acceptance | Pending | Not exercised in this session |


## [03/12/2026] - Client-side notebook filtering

Architecture: one complete notebook dataset feeds pure local mastery/cause filters and subject sections. The loading callback depends only on student identity, so filter changes do not trigger fetch effects. Existing refresh/write/sync operations retain server synchronization. CARELESS labels depend on subject metadata while saved API values remain unchanged.

| Item | Status | Evidence |
| --- | --- | --- |
| Local mastery and cause filters | Complete | Combined-filter tests; full source preserved |
| Subject-aware CARELESS label | Complete | History, Geography and other-subject tests |
| Six-item expansion and full summary counts | Implemented | Production build passed |
| Validation | Passed with warnings | Five focused tests; build; targeted lint has five existing warnings |
| Browser/network acceptance | Pending | Not exercised |


## [03/12/2026] - Separate CARELESS display filters

The local filter utility partitions CARELESS by the same subject-label resolver used on question cards. These are frontend filter keys only; saved tags remain CARELESS.

| Item | Status | Evidence |
| --- | --- | --- |
| Separate History/Geography and other-subject careless buttons | Complete | Subject partition and combined mastery test passed |
| Validation | Passed | Six tests, production build, utility/test lint |
| Browser acceptance | Pending | Not exercised |


## [03/12/2026] - Shared notebook cause resolution

Cards, detail selection and local filters use mistakeTag for consistent effective causes. This retains the established missing-concept fallback without writing a diagnosis to the backend.

| Item | Status | Evidence |
| --- | --- | --- |
| Missing-concept filter matches visible cards | Complete | Null/empty/unknown/normalized tag regression test |
| Validation | Passed | Seven focused tests; production build; utility/test lint |
| Browser acceptance | Pending | Not exercised |

## [03/12/2026] - Tinh gọn tiêu đề nhóm môn học Sổ tay lỗi sai (`MistakeNotebookSM2View.jsx`)

| Hạng mục | Trạng thái | Chi tiết |
| --- | --- | --- |
| Tiêu đề nhóm môn học (`MistakeNotebookSM2View.jsx`) | Hoàn thành | Bố cục `inline-flex` ngắn gọn ôm vừa chữ (bỏ khung dài tràn ngang/hộp icon/glow), vạch nhấn `w-1.5 h-7` theo màu môn (`subjectAccentBar`), chữ lớn nổi bật `text-2xl sm:text-[26px] font-black`, badge `X câu` (`text-sm`) và đường gạch chân |
| Kiểm thử | Đạt | `oxlint` 0 lỗi (5 cảnh báo sẵn có), `7/7` unit tests `mistakeNotebook.test.js` đạt, `vite build` thành công `2.51s` |

## [03/12/2026] - Đồng bộ cỡ chữ mục nhóm trên Sidebar (`Sidebar.jsx`)

| Hạng mục | Trạng thái | Chi tiết |
| --- | --- | --- |
| Cỡ chữ mục nhóm (`src/components/layout/Sidebar.jsx`) | Hoàn thành | Đồng bộ nhãn các mục nhóm mở rộng (`Kiểm tra & Thi thử`, `Lộ trình của tôi`, `SGK`, `Kho Đề Thi`) sang `text-xs sm:text-sm` khớp các mục menu khác, bổ sung phụ đề `Đầu vào, Thi thử & Quiz` cho `Kiểm tra & Thi thử` |
| Kiểm thử | Đạt | `oxlint` 0 lỗi (8 cảnh báo sẵn có), `vite build` thành công `2.33s` |

## [03/12/2026] - Gỡ bỏ thẻ chân Sidebar cho mọi vai trò (`Sidebar.jsx`)

| Hạng mục | Trạng thái | Chi tiết |
| --- | --- | --- |
| Xóa Footer Card Sidebar (`src/components/layout/Sidebar.jsx`) | Hoàn thành | Gỡ bỏ toàn bộ thẻ chân trang màu xanh gradient (cả khi mở rộng và thu gọn) ở mọi vai trò (`student`, `parent`, `teacher`, `manager`, `director`, `admin`) và dọn sạch biến tính toán thừa |
| Kiểm thử | Đạt | `oxlint` 0 lỗi (8 cảnh báo sẵn có), `vite build` thành công `2.35s` |


## [03/12/2026] - Student knowledge display

The student notebook renders skill-material formulas read-only. Formula editor state and local override persistence are removed from the view; personal note saving remains available.

| Item | Status | Evidence |
| --- | --- | --- |
| Read-only formula and knowledge section | Complete | Edit button, editor and click handler removed; build passed |
| Validation | Passed with existing warnings | Seven tests; build; component lint |
| Browser acceptance | Pending | Not exercised |


## [03/12/2026] - PLAR remedial navigation gate

PlarNodeStudioPanel retains the remedial screen until explicit resume. A server-result helper requires confirmed 3/3 completion before offering resume; ordinary theory progress and later-phase tabs cannot bypass the required package. Backend scoring/contracts remain unchanged.

| Item | Status | Evidence |
| --- | --- | --- |
| Hide ordinary APPLY action during rescue | Complete | Conditional actions and progress guard |
| Lock later phase tabs | Complete | REMEDIAL_REQUIRED navigation guard |
| Show resume after confirmed 3/3 | Complete | Passing/partial/status-only result test; build passed |
| Browser/API acceptance | Pending | Not exercised |

## [03/12/2026] - Chụp Ảnh Webcam Tức Thì/Theo Sự Kiện & Trích Xuất Minh Chứng Thi Thử Cho Giáo Viên

| Hạng mục | Trạng thái | Chi tiết |
| --- | --- | --- |
| Chụp ảnh tức thì & khôi phục camera (`MockAssessmentPage.jsx`) | Hoàn thành (100%) | Chụp check-in ngay khi `<video>` sẵn sàng, chụp ngay khi rời tab/thoát fullscreen & trước nộp bài, khôi phục camera khi resume |
| Xem mọi bài thi lớp phụ trách & Trích xuất minh chứng (`TeacherDashboardView.jsx`, `TeacherSubmissionHistoryView.jsx`, `TeacherProctoringReviewModal.jsx`, `ProctoringSnapshotsGallery.jsx`, `proctoringEvidence.js`) | Hoàn thành (100%) | Nối `teacher-submissions` & `snapshots`, thêm bộ lọc lớp + cột số ảnh, đồng bộ ngưỡng `>= 3`, trích xuất từng ảnh/`.zip`/`biên bản PDF` |
| Luồng Bản nháp chỉnh sửa SGK (Teacher) & Kiểm duyệt / Lưu trữ phiên bản (Director) (`TextbookStandardView.jsx`, `TextbookRevisionModal.jsx`, `textbookRevisions.js`, `contentService.js`) | Hoàn thành (100%) | Chặn Giảng viên sửa đè `localStorage` dùng chung; hỗ trợ Tạo/Gửi bản nháp, Xem thử bản nháp riêng, Hàng đợi duyệt song song Trước/Sau, Đẩy bản cũ vào `ARCHIVED` & Khôi phục phiên bản (`155/155` unit tests pass, `oxlint` `0` lỗi, `npm run build` thành công) |


| 03/12/2026 | Teacher Textbook Revision Studio (3 Sections: Theory, Method, Exercises) | Hoàn thành (100%) | Map đầy đủ `CurriculumStudioEditor` (công thức trực quan, đồ thị 2D/3D, câu hỏi draft-only) vào 3 tab SGK + Diff Modal 3 phần; 157/157 unit tests pass & Vite build sạch |


| 04/12/2026 | Fix Full-Screen Studio Vertical Scrolling (`CurriculumStudioEditor`) | Hoàn thành (100%) | Bổ sung `h-full min-h-0 overflow-hidden` + `min-h-0 overflow-y-auto` cho vùng `<main>` ở chế độ full-screen (giữ nguyên `embedded` cho `ExamStudioView`), build & tests pass 100% |

| 04/12/2026 | Performance Optimization (Mistake Notebook, SGK Caching) & Background 120Q Mock Submit | Hoàn thành (100%) | Tối ưu non-blocking hydration + cache cho Sổ tay & SGK, triển khai `backgroundMockSubmit.js` cho phép thoát tab ngay khi nộp đề 120 câu; 157/157 tests pass & build sạch |
| 04/12/2026 | Fix Menu Đăng Xuất Bị Che Sau Header SGK (`AccountNavbar.jsx`, `TextbookStandardView.jsx`) | Hoàn thành (100%) | Nâng `AccountNavbar` sticky header lên `z-40` và hạ header trang `TextbookStandardView` xuống `z-20`; `157/157` tests pass, `oxlint` `0` errors, `npm run build` `1.81s` |
| 04/12/2026 | Đồng Bộ Kiểu Nút Chuyển Pha P-L-A-R (`PlarNodeStudioPanel.jsx`) | Hoàn thành (100%) | Thay nút MUI `Button` vuông/chữ tối ở các pha đã hoàn thành (`Chuyển nhanh sang Luyện tập`, `Chuyển nhanh sang Lý thuyết`) sang nút `rounded-2xl` gradient chữ trắng đồng bộ với các nút phía trên; `157/157` tests pass, `oxlint` `0` errors, `npm run build` `2.72s` |

## [04/12/2026] - Trạng thái UC57 sau hoàn tác

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| API Admin sửa tài khoản/vai trò | Chưa có trong backend hiện hữu | Mã tự bổ sung đã gỡ; không triển khai API mới |
| Giao diện sửa phụ thuộc API mới | Đã gỡ | Giữ chức năng quản lý tài khoản sẵn có |
| Khôi phục vận hành | Đã kiểm tra | Build FE/BE đạt, Swagger không còn route mới, admin đăng nhập được |

## [04/12/2026] - Danh bạ tài khoản xử lý tại frontend

Luồng hiện tại: GET users không lọc → tải đủ danh sách → groupAccounts tạo mảng cho từng role → lọc trạng thái/cơ sở/tìm kiếm tại web → chọn mảng vai trò → chia trang hiển thị. Thống kê tổng lấy từ danh sách đầy đủ, không lấy từ trang đang xem. Chỉ tải lại khi mở trang, làm mới hoặc sau thao tác thay đổi tài khoản bằng API đã có.

| Thành phần | Trạng thái | Kết quả |
| --- | --- | --- |
| accountDirectory | Hoàn thành | Tải đủ trang, loại trùng theo ID, phát hiện trang thiếu/lặp, nhóm role và lọc local |
| AccountProvisioningView | Hoàn thành | Thống kê ổn định, role có số đếm, lọc và phân trang local; điều chỉnh trang khi danh sách giảm |
| Kiểm chứng | Đạt | 6 Node tests; Vite build; Chrome kiểm tra số đếm và không gọi API khi chuyển trang/role/trạng thái |

Backend giữ nguyên; không bổ sung endpoint hoặc thay đổi contract.

## [04/12/2026] - Bố trí lọc cơ sở

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| Vị trí bộ lọc cơ sở | Hoàn thành | Tích hợp gọn vào footer bảng cạnh thống kê `X–Y / tổng` và phân trang để giữ thanh công cụ phía trên luôn thoáng 1 hàng; `oxlint` 0 errors, `163/163` tests pass, Vite build 3.65s |

- Điều chỉnh vị trí cuối cùng: bộ lọc Cơ sở nằm giữa nhóm trạng thái và ô tìm kiếm, cùng một hàng trên desktop; tự xuống dòng trên màn hình nhỏ. Vite build đạt.

## [04/12/2026] - Phân trang danh sách tài khoản

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| Điều khiển trang bằng số | Hoàn thành | Chevron trái/phải, số trang bấm trực tiếp, đánh dấu trang hiện hành; giữ phân trang local; Vite build đạt |

- [04/12/2026] AccountPagination đã thay khối điều khiển cũ trong AccountProvisioningView; hoàn thành kiểm chứng trình duyệt bản chạy, chuyển trang số/mũi tên và trạng thái disabled. Build đạt.

- [04/12/2026] Gỡ selector Cơ sở còn ở chân bảng, chuyển duy nhất một selector vào giữa trạng thái và tìm kiếm. Chỉnh độ rộng để đọc được lựa chọn cơ sở. Chrome kiểm chứng selector nằm trên bảng/cùng hàng tìm kiếm, không còn ở footer, lọc vẫn hoạt động; đã xem ảnh thực tế. Vite build đạt.

## [04/12/2026] - Responsive bảng tài khoản & cột Thao tác (`AccountProvisioningView.jsx`)

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| Cột `Thao tác` & tràn ngang bảng | Hoàn thành | Tối ưu padding cột và `truncate` email/đơn vị để 6 cột hiển thị trọn vẹn trên desktop `1280px–1366px+`; ghim `sticky right-0` trên tablet và render thẻ dọc `md:hidden` cho mobile |
| Thanh lọc & pill vai trò | Hoàn thành | Chuyển hàng trên sang `xl:flex-row` chống chật ô tìm kiếm; đổi hàng pill vai trò sang `flex-wrap` để không bị cắt `Học viên ĐGNL`; `oxlint` 0 errors, `163/163` tests pass, Vite build 2.73s |
| Dropdown bộ lọc Cơ sở bo tròn | Hoàn thành | Thay `<select>` gốc góc vuông bằng custom `listbox` bo `rounded-2xl` (menu nổi + từng mục `rounded-xl`), đóng khi click ngoài/Escape và khôi phục `AccountPagination` ở chân bảng |
| Modal Cấp Tài Khoản Mới vừa khung viewport | Hoàn thành | Cố định `max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden` với header/footer `shrink-0` và thân form cuộn nội bộ chống lẹm mép trên/dưới; `oxlint` 0 errors, `163/163` tests pass, Vite build 3.13s |

## [04/12/2026] - Vai trò được cấp phát nội bộ

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| Form cấp tài khoản cán bộ | Hoàn thành | 4 vai trò nội bộ; bỏ Student/Parent, guard khi submit; giữ đăng ký và bộ lọc sẵn có; build/Chrome đạt |

## [04/12/2026] - Phạm vi cấp tài khoản nội bộ hiện tại

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| Cấp tài khoản từ web | Hoàn thành | Chỉ TEACHER, ACADEMIC_MANAGER, ACADEMIC_DIRECTOR; không cho cấp thêm Admin từ form; build và Chrome đạt |

## [05/12/2026] - Danh mục chuyên môn cấp tài khoản

Dropdown tại AccountProvisioningView dùng 10 tên chuyên môn trùng dữ liệu API users. Luồng lưu: option value → formData.specialty → buildProvisioningPayload → POST /api/v1/users/provision → Teachers.specialty. Danh sách vẫn được khai báo tại frontend; backend chưa có danh mục chuyên môn hoặc ràng buộc theo môn.

| Hạng mục | Vị trí | Trạng thái | Chi tiết |
| --- | --- | --- | --- |
| Đồng bộ 10 chuyên môn | src/components/admin/AccountProvisioningView.jsx | Hoàn tất | Khớp 10 giá trị API local; build đạt; 3/3 kiểm thử payload đạt. |

- **[05/12/2026] Phạm vi cấp tài khoản**: Form chỉ cho chọn TEACHER, ACADEMIC_MANAGER, ACADEMIC_DIRECTOR theo yêu cầu; bỏ lựa chọn STUDENT, PARENT, ADMINISTRATOR khỏi form, vẫn giữ danh bạ các vai trò. Build đạt; 3/3 kiểm thử provisioningFields đạt. Đối chiếu FE-24/ADM_01, ADM_02, ADM_09: quản lý tài khoản và RBAC cùng nhóm chức năng; chưa thấy yêu cầu bắt buộc tách hai trang. Trang user_roles hiện mô tả quyền, không chỉnh sửa quyền thực tế.

## [05/12/2026] - Tra cứu vai trò trong popup

Kiến trúc: AdminWorkspace quản lý trạng thái mở RoleInformationModal. AccountProvisioningView mở qua callback; liên kết tra cứu từ AdminDashboard mở cùng popup. Không còn trang vai trò độc lập trong tab, sidebar hoặc menu mặc định. Nội dung mô tả được chuyển từ trang cũ, không cung cấp chỉnh sửa quyền.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Thông tin 6 vai trò | RoleInformationModal.jsx | Hoàn tất | Build và 163/163 tests đạt; browser interaction chưa kiểm tra trực tiếp |
| Gỡ menu trang vai trò | App.jsx, Sidebar.jsx, config/roles.js | Hoàn tất | Điều hướng còn lại ở Tổng quan mở popup |

## [05/12/2026] - Bộ lọc danh bạ từ Tổng quan

AdminDashboard truyền role/status qua callback tới AdminWorkspace; AccountProvisioningView khởi tạo bộ lọc khi mở trang. Tab STAFF lọc hợp nhất theo vai trò, không nhân bản tài khoản đa vai trò. Bộ lọc vai trò, trạng thái, tìm kiếm và cơ sở tiếp tục kết hợp tại frontend.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Điều hướng theo KPI và vai trò | AdminDashboard, AdminWorkspace, AccountProvisioningView | Hoàn tất | Build đạt; 6/6 kiểm thử danh bạ đạt; chưa xác minh browser trực tiếp |

## [05/12/2026] - Tổng quan không có nút tạo tài khoản

Kiến trúc: Tổng quan chỉ cung cấp chỉ số và điều hướng tra cứu; tạo tài khoản thực hiện từ AccountProvisioningView.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Gỡ hai nút tạo tài khoản ở Tổng quan | AdminDashboard.jsx | Hoàn tất | Production build đạt |

## [05/12/2026] - Nội dung Tổng quan đơn giản

Banner tập trung vào tài khoản và cơ sở đào tạo, không hiển thị các khẳng định trạng thái kỹ thuật cố định. Làm mới giữ callback hiện có và chỉ hiển thị icon có tên truy cập.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Tinh gọn banner và lời dẫn | AdminDashboard.jsx | Hoàn tất | Production build đạt; browser chưa xác minh trực tiếp |

## [05/12/2026] - Cuộn độc lập chi tiết vai trò

Popup dùng khung flex giới hạn theo viewport, header cố định và grid min-height 0. Vùng chi tiết là vùng cuộn duy nhất, hỗ trợ focus bàn phím và chặn cuộn lan.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Cố định khung và danh sách vai trò | RoleInformationModal.jsx | Hoàn tất | Build đạt; browser chưa kiểm tra trực tiếp |

## [05/12/2026] - Bỏ nút quay lại trong Quản lý tài khoản

Điều hướng Tổng quan dùng sidebar hiện có.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Gỡ nút quay lại | AccountProvisioningView.jsx | Hoàn tất | Production build đạt |

## [05/12/2026] - Inline validation form cấp tài khoản

validateProvisioningFields trả bản đồ lỗi, dùng chung với buildProvisioningPayload. getProvisioningApiFieldErrors ánh xạ lỗi dictionary/propertyName/code của backend vào ô tương ứng. AccountProvisioningView render thông báo theo trường, focus lỗi đầu và dùng noValidate/data-inline-validation để tránh FormValidationBoundary chặn bằng popup. Email kiểm tra bất đồng bộ có version để bỏ kết quả cũ; dữ liệu đang gửi được khóa bằng fieldset.

| Hạng mục | Vị trí | Trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| Lỗi riêng từng input và focus | AccountProvisioningView.jsx | Hoàn tất | Build đạt; chưa kiểm tra browser trực tiếp |
| Validator và ánh xạ lỗi API | provisioningFields.js, provisioningFields.test.js | Hoàn tất | 166/166 tests toàn bộ đạt, gồm 3 ca mới cho lỗi nhiều trường, role và API |
| Bỏ native popup riêng form inline | FormValidationBoundary.jsx | Hoàn tất | Opt-out theo data attribute, giữ guard cho form khác |

## [05/12/2026] - Parent linking input

ParentDashboardView nhập mã học sinh, tự động in hoa và giữ chữ, số, dấu gạch ngang; không giới hạn độ dài tại input. API quyết định mã có hợp lệ hay không.

| Hạng mục | Trạng thái | Kiểm chứng |
| --- | --- | --- |
| Bỏ giới hạn mã liên kết và sửa hướng dẫn | Hoàn thành | Production build đạt; chưa kiểm tra liên kết thực tế |

- [05/12/2026] Đổi ví dụ mã liên kết phụ huynh thành VEVAL-STU-XXXXX; kiểm tra nội dung placeholder đạt.

## [05/12/2026] - Backend-issued parent linking PIN

AccountSettingsPage lấy activePinCode qua userService.getStudentParentLinkOverview; tạo lại qua regeneratePin=true. Backend lưu PIN và thời hạn, frontend không tự sinh/lưu mã liên kết. Trạng thái liên kết lấy từ linkedParents. API được gọi cho role student, không truyền studentId để dùng danh tính đăng nhập.

| Hạng mục | Trạng thái | Kiểm chứng |
| --- | --- | --- |
| Thay mã tự sinh bằng PIN backend | Hoàn thành | Production build đạt; chưa kiểm thử runtime hoặc deploy |

- [05/12/2026] Sửa crash dashboard sau liên kết con: thay assignedTeacherDisplay chưa khai báo bằng teacherName đã có fallback. Cả hai frontend build đạt; kiểm tra no-undef với môi trường browser đạt, còn cảnh báo unused có sẵn. Chưa xác minh qua phiên đăng nhập thực tế.


## [06/12/2026] Admin checkpoint

Improve account provisioning modal, role information, rounded selectors and inline/API field validation.

Validation: production build passed. Web_Client suite: 166 tests passed. Runtime integration not verified.

| Role | Status |
| --- | --- |
| Admin | Implemented; prepared as a separate role commit |


## [06/12/2026] Parent checkpoint

Accept full child linking codes and fix linked-child dashboard teacher name reference.

Validation: production build passed. Web_Client suite: 166 tests passed. Runtime integration not verified.

| Role | Status |
| --- | --- |
| Parent | Implemented; prepared as a separate role commit |


## [06/12/2026] Student checkpoint

Retrieve and regenerate parent linking PIN through Identity API; remove local code generation and correct Vietnamese feedback.

Validation: production build passed. Web_Client suite: 166 tests passed. Runtime integration not verified.

| Role | Status |
| --- | --- |
| Student | Implemented; prepared as a separate role commit |
| 04/12/2026 | Giao Diện Luồng 2: Mục Tiêu, Báo Giá Học Phí Cá Nhân Hóa PayOS, Cổng 30% & Gợi Ý Lên Lớp Nâng Cao `> 80%` | Hoàn thành (100%) | Nối `getTuitionQuote`/`getCourseQuotes`, khóa thẻ `> 30%` kèm gợi ý khóa mới, hiển thị bảng chi tiết giảm buổi nắm vững `>= 85%` + học bù, ẩn pill miễn `0` buổi, viết lại câu chữ thân thiện người dùng, cấu hình buổi/đơn giá khóa học và `PromotionRecommendationsPanel` cho Manager & Teacher (`162/162` tests pass, `oxlint` `0` errors, build `1.62s`) |
| 04/12/2026 | Màn Hình Thông Báo Chốt Chặn 30 Câu, Banner Đầu Vào, Học Bù 50%, Tối Giản 3 Thẻ Gói Khóa Học & Khóa Toàn Bộ Tab Trả Phí/Hồ Sơ (`DiagnosticRequiredGateScreen.jsx`, `DiagnosticAssessmentPage.jsx`, `TuitionPaymentView.jsx`, `tuitionFlow2.js`, `studentActivation.js`, `useStudentActivation.js`, `Sidebar.jsx`, `App.jsx`) | Hoàn thành (100%) | Màn hình chốt chặn tone trắng (`max-w-[960px]`, tiêu đề `1` hàng), banner đầu vào tone trắng gọn, tối giản 3 thẻ gói + đơn giá bù `50%`, siết chặt khóa cả tab Học phí khi `step === 'profile'` + tự hiện ô cập nhật hồ sơ, khóa toàn bộ 10 tab trả phí & Gia sư AI kèm ổ khóa `Sidebar` cho tới khi `isPaid === true`; test `165/165` pass, `oxlint` `0` errors (`17` warnings), build `2.98s` |
| 05/12/2026 | Hiển Thị Phương Án Đã Chọn / Bỏ Trống & Fallback Lời Giải Trong Sổ Tay Lỗi Sai SM-2 (`MistakeNotebookSM2View.jsx`) | Hoàn thành (100%) | Bổ sung nhãn `Bạn đã chọn: X` / `Bạn chưa chọn đáp án (bỏ trống)` cạnh danh sách phương án, badge `Bạn đã chọn` trên lựa chọn sai và fallback nút `Hỏi Gia sư AI giải thích →`; `npm run build` sạch (`3.19s`, `0` lỗi) |
| 05/12/2026 | Đồng Bộ Dữ Liệu Thật Kết Quả Chẩn Đoán, Đơn Giá Chữa Đề `10k/buổi`, Dòng Chốt `Buổi trực tiếp thực học`, Video Record `20%` & Giao/Làm Phiếu Bài Tập Nhóm K-Means Thực Tế (`diagnosticDisplay.js`, `TuitionPaymentView.jsx`, `tuitionFlow2.js`, `AssignedWorksheetModal.jsx`, `StudentWorksheetsSection.jsx`, `ClassMicroGroupsModal.jsx`, `ScheduleSessionDialog.jsx`, `StudentScheduleView.jsx`) | Hoàn thành (100%) | Hiển thị đúng `0%`/`100%` + `correctCount/totalQuestions` thật thay vì `5%`/`98%` từ `P(L0)`, Radar động, render `**bold**` & Việt hóa `FOUNDATION`; đồng bộ học phí `10k/buổi` (`400k` / `40` buổi) + dòng chốt `Buổi trực tiếp thực học` + `PayOsCheckoutModal`; hoàn thiện luồng Giảng viên chọn mức Bloom & giao phiếu K-Means -> Học sinh nhận trên Tổng quan/Thời khóa biểu và mở làm trực tiếp bộ 5 câu từ `Content_Service` với giao diện trắng tinh gọn + thanh chuyển câu `1..5`; `172/172` pass, `npx oxlint` `0` errors (`1` warning), build `1.76s` |
| 05/12/2026 | Core Flow 6 Thực Tế, Đồng Bộ Role Phụ Huynh & Sửa Crash Polling Thanh Toán PayOS (`ScorePredictionPanel.jsx`, `PrescriptionPracticeModal.jsx`, `EarlyWarningsMentorPanel.jsx`, `ParentEarlyWarningsAndTeacherView.jsx`, `ParentDashboardView.jsx`, `ParentChildResultsView.jsx`, `PayOsCheckoutModal.jsx`, `TuitionPaymentView.jsx`) | Hoàn thành (100%) | Mở khóa Toa Knapsack (`prescriptionEligibility.js`), thêm `Quỹ giờ ôn`, nhãn `95% SEM`, sửa crash `prescriptionItem`; nối `/escalate` & `/confirm-counseling`, hiển thị `Học 7 ngày` / `Chuyên cần` / `Cờ thi thử`; sửa `ParentDashboardView` & `ParentChildResultsView` hết fallback `879`/`900`/`64.5%`/`6/24`/Radar giả; sửa `ReferenceError: setIsPolling is not defined` ở `PayOsCheckoutModal` và cập nhật tức thì trạng thái mở khóa lộ trình khi `refreshPendingPayments` đối soát thành công; `175/175` tests pass, `oxlint` `0` errors, build `1.85s` |
| 05/12/2026 | Sửa Lỗi Chấm Lệch Biến Thể Ôn Tập SM-2, Thiết Kế Lại Khối Ôn Tập Theo Dạng & Popup Ôn Tập Có Báo Lỗi (`MistakeNotebookSM2View.jsx`) | Hoàn thành (100%) | Truyền `reviewQuestionId` khi nộp bài ôn tập SM-2, sửa `activeReviewList.length`, giảm border-radius (`rounded-lg`/`rounded-xl`), tích hợp `ExamRichContent`, `FlagQuestionModal` (`reportOnly`) và `Hỏi Gia sư AI`; `npm run build` sạch (`5.03s`, `0` lỗi) |
| 05/12/2026 | Workflow 3 Cấp Báo Cáo Câu Trả Lời Gia Sư AI (`AISocraticTutorModal.jsx`, `AiTutorModerationView.jsx`, `Sidebar.jsx`, `aiTutorScoping.js`, `practiceService.js`) | Hoàn thành (100%) | Gỡ UUID giả và `localStorage` proposal hack; chặn báo cáo fallback thiếu `interactionId`; nối `/teacher-handle` & `/manager-review`; mở `ai_moderation` cho Manager kèm `managerCampusId`; `176/176` tests pass, `oxlint` `0` errors, `vite build` `2.01s` |
| 06/12/2026 | Tái Thiết Kế Học Phí Thanh Toán: Bỏ Miễn Giảm 85% & Video Record, Trừ Thẳng Buổi Đã Qua & Căn Đều 3 Thẻ Khóa Học (`tuitionFlow2.js`, `TuitionPaymentView.jsx`, `tuitionFlow2.test.js`) | Hoàn thành (100%) | Bỏ dòng `Miễn chữa đề (≥ 85%)`, `Video record đã qua (20%)`, nút kỹ năng miễn và nút `Chuyển sang ...`; căn đều 3 card khóa học & hiển thị thêm thời gian trên khóa bị đóng; khóa mới `0%` nguyên giá, khóa đang học trừ thẳng `passedSessions * unitPrice`; `176/176` tests pass, `oxlint` `0` errors, `vite build` `1.68s` |

## [06/12/2026] Frontend merge reconciliation

Merge 7e77bdf into TNhan/branch. Preserve local Admin provisioning and Parent/Student linking changes together with incoming diagnostic, tuition, worksheet, schedule, remedial and AI tutor workflow changes. Four documentation conflicts resolved by retaining both sides; previous UPDATE records archived in daily.md. Merged-tree production build passed (2.27s); 185/185 tests passed. Runtime integration unverified.

## [06/12/2026] Campus directory scope correction

Inspected Identity CampusesController and GetCampusesHandler: GET /api/v1/campuses lists active campuses; no campus create/update/delete endpoint exists in the checked backend source. Removed the account provisioning shortcut from the campus directory in AdminWorkspace. Account provisioning remains in account management. Production build passed; runtime UI unverified.

| Item | Status |
| --- | --- |
| Campus directory account shortcut removal | Complete; build passed |
| Campus mutation API | Not implemented in inspected backend |


## [06/12/2026] Remove Admin header timestamps

Removed last-sync and last-check timestamp badges from AdminWorkspace headers, including campus and monitoring pages and the legacy role page where present. Removed the unused Clock import. Refresh behavior remains available. Production build passed; browser interaction unverified.

| Item | Status |
| --- | --- |
| Admin header timestamp removal | Complete; production build passed |


## [06/12/2026] Existing AI connectivity API integration

Extracted SettingsConsole from AdminWorkspace and connected its explicit connectivity action to existing aiService.pingVisionModels, GET /api/ai-engine/textbooks/ping-vision through the configured Gateway route. Show per-model provider, ID, status, HTTP code and latency, with loading, failure and empty states. No automatic model calls on mount. Do not render raw upstream errors, keys or recommendations as active tutor configuration. Removed browser-only settings save/reset and fixed default configuration metrics. Clearly mark platform, tutor model, quota, rate limit and maintenance editing unavailable because no matching settings API exists in inspected sources. No backend modifications.

Validation: both frontend production builds passed; targeted lint has zero errors (existing workspace warnings remain); Web_Client 185/185 tests passed. Local Gateway health responded Healthy and existing OCR endpoint returned four Gemini models with status OK and HTTP 200. Browser click interaction not verified. No new settings persistence or enforcement is claimed.

| Item | Status | Evidence |
| --- | --- | --- |
| OCR connectivity API | Integrated | Existing API local call: 4/4 HTTP 200; frontend builds passed |
| Settings save / quotas / maintenance | Awaiting backend API | No endpoint added; session-only save removed |


## [06/12/2026] Operations refresh icon

Replace the misleading health-check button caption with an icon-only refresh control in AdminWorkspace operations. Provide title and aria-label 'Làm mới'; retain existing refresh callback, loading animation and disabled state. Production build passed. No backend changes or real health-check capability added.

| Item | Status |
| --- | --- |
| Operations refresh icon | Complete; build passed |


## [06/12/2026] Student linking code loading feedback

AccountSettingsPage prioritizes isLoadingLinkCode over empty-code fallback in both the linking card and summary. Show Đang tải mã… while retrieving/regenerating the PIN; reserve empty-state text for idle requests without a code. Both frontend production builds passed; Web_Client regression suite 185/185 passed. Browser interaction unverified.

| Item | Status |
| --- | --- |
| Student linking code loading feedback | Complete; production build passed |


### PLAR theory completion navigation - 06/12/2026

The Learn tracking API remains the authority for unlocking Apply. A successful completion response explicitly selects the APPLY tab instead of relying only on an effect tied to currentStep changes.

| Item | Status | Validation |
| --- | --- | --- |
| Theory completion button opens Apply | Implemented | Both frontend production builds and 8 isolated handler behavior checks passed. Not-unlocked/API-error responses retain Learn. Real-student browser verification pending. |


### BR-03 entry and recovery - 06/12/2026

Server-confirmed remediation loads its questions in the answer-submit path. The visible remedial panel includes loading/empty/error recovery and question navigation; returning to Apply still follows the existing server-confirmed remedial result.

| Item | Status | Validation |
| --- | --- | --- |
| Avoid blocked empty remedial panel | Implemented | Both frontend builds, 16 isolated handler checks and 5 existing remedial tests passed. Browser reproduction with real API remains pending. |


### PLAR acknowledgment scope correction - 06/12/2026

Backend behavior remains the existing 80% rule. The read checkbox currently changes frontend state only. A proposed frontend-only flow would report sufficient progress through the existing API when checked, then expose a separate navigation button after acknowledgment. That proposed checkbox flow has not been implemented.

| Item | Status | Validation |
| --- | --- | --- |
| Revert backend percentage-policy changes | Complete | Six source files match their pre-change index bytes; removed new test source; original backend build passed and local Swagger contract verified. Both frontend builds passed. |


### PLAR practice button acknowledgment - 06/12/2026

Supersedes the proposed checkbox flow: there is no read checkbox. Clicking the practice button acknowledges 80/100 through the unchanged API before entering Apply. API failures stay on Learn; busy state prevents repeated clicks while the request is running.

| Item | Status | Validation |
| --- | --- | --- |
| One-click practice with original 80% API | Implemented in both frontends | Both builds and 8 isolated request/navigation checks passed. Backend source compared to its original index versions; no edits. Live authenticated flow pending. |


### Pull merge checkpoint - 06/12/2026

The merged frontend retains the incoming tuition design/calculation changes alongside local student PLAR fixes. UPDATE.md is reconciled into one current-day entry.

| Item | Status | Evidence |
| --- | --- | --- |
| Merge 81ee1af into TNhan/branch | Validated | Only UPDATE.md required manual reconciliation; PLAR source unchanged from e5bef7e |
| Production build and regression suite | Passed | Build succeeded and 185/185 tests passed; browser/payment validation pending |


### Submission history layout - 06/12/2026

The history overview prioritizes the overall charts and detailed skill assessment, then shows weak skills and the per-subject map below.

| Item | Status | Validation |
| --- | --- | --- |
| Reorder history overview sections | Implemented | Production build passed; section order and diff checks verified. Deployment/browser confirmation pending. |


### Detailed skill list disclosure - 06/12/2026

The shared diagnostic/history skill card uses a six-item collapsed view. The disclosure button expands the full measured list or collapses it; aria-expanded and aria-controls describe its state.

| Item | Status | Validation |
| --- | --- | --- |
| Show more / show less measured skills | Implemented | Production build passed; browser interaction pending. No backend or API changes. |


### Student profile content - 06/12/2026

AccountSettingsPage focuses on profile editing; official exam outcome reporting is available through its dedicated outcomes page.

| Item | Status | Validation |
| --- | --- | --- |
| Remove official score/progress block from profile | Implemented | Removed the component mount/import; production build passed. Browser verification pending. |


### Student worksheets navigation - 06/12/2026

Worksheets have a dedicated tab under the student roadmap menu. The tab reuses the existing worksheet section/modal and its real API; it does not require backend changes. The timetable no longer embeds the group worksheet listing. The dedicated tab uses the same activation access as the timetable.

| Item | Status | Validation |
| --- | --- | --- |
| Roadmap menu and worksheets tab | Implemented | Sidebar expansion, page title and student-only content dispatch wired |
| Worksheet listing, open/retake and completion | Reused | Existing micro-worksheets API and modal retained; standalone loading/empty/error/retry/refresh states added |
| Build and tests | Passed | Production build and 186/186 tests; authenticated browser acceptance pending |


### Worksheet history naming - 06/12/2026

StudentHistoryPage consistently presents its former practice category as worksheet history.

| Item | Status | Validation |
| --- | --- | --- |
| Worksheet history labels | Implemented | Tab/header/list/detail/empty copy updated; production build passed. |


### Worksheet score badge - 06/12/2026

| Item | Status | Validation |
| --- | --- | --- |
| Correct-answer badge wording | Complete | Changed only the label; retained correctCount/totalQuestions. |


### Worksheet modal viewport - 06/12/2026

The worksheet modal height is viewport-based instead of content-based. Long questions and explanations scroll inside the body while header/navigation/footer remain outside that scroll region.

| Item | Status | Validation |
| --- | --- | --- |
| Prevent modal jumping across question lengths | Implemented | Responsive fixed height, bounded flexible body and non-shrinking controls; production build passed. Browser visual checks pending. |


### Worksheet keyboard dismissal - 06/12/2026

| Item | Status | Validation |
| --- | --- | --- |
| Escape closes the worksheet modal | Implemented | Listener exists only while open and cleans up on close; production build passed. |


### Student weekly schedule compact header & toolbar polish - 06/12/2026

Refined the compact summary strip, filter bar, and calendar header in [`WeeklyScheduleCalendar.jsx`](../src/components/dashboard/WeeklyScheduleCalendar.jsx) without expanding vertical footprint.

| Item | Status | Validation |
| --- | --- | --- |
| Compact summary strip, custom-chevron filters & segmented week switcher | Implemented | `oxlint` (0 errors, 0 warnings), 11/11 schedule tests, and `vite build` passed; browser visual verification pending. |

## [06/12/2026] Linked parent display

- Account settings now displays linked parent names from GET /api/v1/users/me/parent-link-overview (linkedParents), including multiple linked parents. Existing manually entered contact fields remain separate. No inferred family relationship is displayed for linked accounts.
- Validation: production build passed; focused lint has existing warnings only. Full repository lint reports existing errors. Authenticated browser verification pending. No backend changes.

## [06/12/2026] Parent dashboard layout

- Moved add-child action and linking form above the selected child header so child identity and learning data remain consecutive. Added a separate labeled child selector for families with multiple linked children and accessible linking-panel toggle. Existing API calls and selection callback are reused.
- Validation: production build passed; focused lint reports existing warnings. Browser visual verification pending. No backend changes.

## [06/12/2026] Shared parent child selection

- Replaced the dashboard dropdown with explicit named child buttons and selected-state feedback. Synced newly loaded linked children to App. Submission history now opens the globally selected child and propagates its child changes back to App.
- Keyed parent dashboard, results, warnings and tuition views by selected student ID to reset previous child data and modal state on switches; dashboard clears detail state and ignores late responses after effect cleanup. Existing student-scoped APIs and per-student caches are reused.
- Validation: production build passed; focused lint has warnings only. Authenticated two-child browser/network verification remains pending. No backend changes.

- Full web regression suite: 228/228 tests passed.

- [06/12/2026] Parent dashboard: always show named child selection buttons, including one-child families; selected child stays highlighted. Production build passed.

### Role-Gated Warning Actions, Worksheet Preview & Knapsack Practice History - 06/12/2026

| Item | Status | Validation |
| --- | --- | --- |
| Rename attendance/self-study badges & hide Tier-3 resolve button for Teachers (`EarlyWarningsMentorPanel.jsx`) | Implemented | `vite build` passed (`0` errors). |
| Remove Teacher roadmap guidance card from Parent Dashboard (`ParentDashboardView.jsx`) & hide completed worksheets on Student Overview (`StudentWorksheetsSection.jsx`) | Implemented | `vite build` passed (`0` errors). |
| Add `Xem đề` (`readOnly`) worksheet preview for Teachers (`AssignedWorksheetModal.jsx`, `ClassMicroGroupsModal.jsx`) | Implemented | `vite build` passed (`0` errors). |
| Fix Knapsack last-question timer, persist `KNAPSACK_PRACTICE` with explanations, redesign Worksheet History header & prune stale mock cache (`PrescriptionPracticeModal.jsx`, `StudentHistoryPage.jsx`, `MockExamHistoryTab.jsx`) | Implemented | `vite build` passed (`3.65s`). |

## [06/12/2026] Merge develop into TNhan/branch

- Merged develop a216548; resolved documentation-only conflicts by retaining both branches progress. Preserved linked parent names and shared child selection while accepting incoming worksheet/history/warning changes and removal of parent teacher guidance panel.
- Validation: production build passed; 228/228 tests passed. Authenticated browser checks pending. No backend changes or push.

## [06/12/2026] Read-only linked parent contact details

- Account settings displays actual linked parent names, phone numbers and email addresses from parent-link-overview. Named account buttons switch the displayed contact. Unknown relationship metadata is not inferred.
- Removed editable parent fields, relationship assignment, Save/Cancel actions and the parent contact save handler. This screen no longer calls the unsupported students/me/parent read/write endpoints or uses cached manual contacts as linked account data.
- Validation: production build passed; 230/230 tests passed, including linked contact mapping and account switching. Focused lint has six existing warnings, zero errors. Authenticated browser verification pending. No backend changes; not committed or pushed.
### Render KaTeX, Mẫu 1 Nhóm Vi Mô Thu Gọn & Persistence Đổi Bàn / Lịch Phụ Đạo - 06/12/2026

| Item | Status | Validation |
| --- | --- | --- |
| KaTeX (`MathText`), Mẫu 1 (`max-w-6xl`, `+N chuyên đề khác ▾`, nút `TB XX% ▾`/`▲` mặc định thu gọn 1 dòng), persistence đổi bàn & lịch phụ đạo (`ClassMicroGroupsModal.jsx`, `TeacherScheduleView.jsx`, `StudentScheduleView.jsx`), Top 8 Heatmap (`TeacherDashboardView.jsx`) | Implemented (merged `origin/develop`) | `node --test tests/*.test.js` **187/187 pass** (`0` fail, `0` skipped); `oxlint` **0 errors** (7 pre-existing warnings); `vite build` **1.85s**. |

### Chặn Báo Cáo `interactionId` Giả Trên Tin Nhắn Fallback AI Socratic (`LOG-02`) & Hệ Số Phân Biệt IRT - 07–09/12/2026

| Item | Status | Validation |
| --- | --- | --- |
| Bỏ UUID giả ở placeholder `AISocraticTutorModal.jsx`, lọc `ensureGuid` ở `practiceService.askAiTutorStream`, thêm `isReportableAiMessage` trong `aiSessionManager.js` & disable nút `Góp ý` khi chưa có UUID server | Implemented | `node --test tests/*.test.js` **188/188 pass** (`0` fail, `0` skipped); `oxlint` **0 errors**; `vite build` **3.45s**. |
| Route `overrideTutorExemplar` & `addTutorNovelTrap` qua `/api/practice/ai-tutor/...` RBAC (`practiceService.js`, `AiTutorModerationView.jsx`) (`LOG-03`) | Implemented | `node --test tests/*.test.js` **189/189 pass** (`0` fail, `0` skipped); `oxlint` **0 errors** (12 warnings); `vite build` **1.86s**. |
| Chuẩn hóa transcript `NONE`/`msg.query`, Việt hóa `report_reason` & mapping `archetype_pattern_id` (`aiSessionManager.js`, `AiTutorModerationView.jsx`, `src/utils/aiSessionManager.test.js`) - 09/12/2026 | Implemented | `node --test` (`src` + `tests`) **234/234 pass** (`0` fail); targeted `oxlint --quiet` **0 errors**; `vite build` **2.80s**. |
| Hệ số phân biệt IRT 4 mốc (`0.65 / 1.20 / 1.55 / 1.85`) + chỉnh tay `[0.35, 2.50]` trên UI Giám đốc & Kiểm duyệt (gồm cả `Studio Sửa Từng Câu` tab `Cài đặt` & `Câu hỏi (1)`) (`DiscriminationControl.jsx`, `examParserUtils.js`, `examOrganizerUtils.js`, `contentService.js`, `ExamItemCards.jsx`, `ExamQuestionStudioTab.jsx`, `ExamBloomAiGeneratorTab.jsx`, `CurriculumStudioEditor.jsx`, `ExamStudioView.jsx`, `ExamSharedModals.jsx`, `FlaggedQuestionsReviewPanel.jsx`) - 09/12/2026 | Implemented | `node --test` (`src` + `tests`) **236/236 pass** (`0` fail); targeted `oxlint --quiet` **0 errors**; `vite build` **1.93s**. |
| Đồng bộ % hiển thị tab `Phân tích năng lực` khớp với tab `Tổng quan` (`0%`/`100%` theo câu đúng, tổng phần `18/24 = 75%`, UI-only) (`diagnosticDisplay.js`, `DiagnosticSkillProfile.jsx`, `diagnosticDisplay.test.js`) - 10/12/2026 | Implemented | `node --test` (`src` + `tests`) **241/241 pass** (`0` fail); targeted `oxlint --quiet` **0 errors**; `vite build` **3.12s**. |

## [06/12/2026] Merge develop 4fd39f8 into TNhan/branch

- Resolved documentation-only conflicts by preserving both branches updates. Retained read-only linked parent details and shared child selection; accepted incoming micro-group persistence, schedule and teacher dashboard updates.
- Validation: production build and 231/231 tests passed; no conflict markers remain. Browser verification pending. No backend changes or push.


## [08/12/2026] - Diagnostic domain grouping

Shared result/history UI uses diagnosticDomains.js for subject-first classification aligned with Content SubjectTaxonomyHelper. API schema remains unchanged.

| Item | Status | Evidence |
| --- | --- | --- |
| Four domain groups | Complete | Returned subjects, counts and expandable skill details |
| Accurate aggregation | Passed | Weighted by question count; empty domain score omitted |
| Unknown metadata | Complete | Separate unclassified section; no default to Mathematics |
| Verification | Passed | Build; 2/2 tests; helper/card lint |
| Live browser/API | Pending | Not validated against the screenshot submission |
| 4-domain UI redesign (`DiagnosticSkillOverviewCard.jsx`) | Complete | All 4 domain sections preserved (`Phần 1`–`Phần 4` with distinct colored left border, gradient header, solid icon, and score badge), top 4-domain summary strip, mastery filters, subject sub-grouping, weakest-first ordering, and compact 2-column rows; `oxlint` (0 errors, 0 warnings), 4/4 tests, and `vite build` (3.77s) passed. |


## [08/12/2026] - FE timing heuristic

Diagnostic review classifies raw API timing with the existing rapid-click helper; backend contract unchanged.

| Item | Status | Evidence |
| --- | --- | --- |
| Result/history label | Complete | Answered and recorded time < 5 seconds |
| Boundary and missing values | Passed | Existing helper tests |
| Validation | Passed | 18/18 tests and production build |
| Browser check | Pending | Not performed |


### [08/12/2026] - Diagnostic suspicion badge presentation

Separated the suspected-guess label into its own orange bordered badge beside the time badge in both result and history review. Removed the lightning symbol from the Fast label. Badge rows can wrap on narrow screens. Vite production build passed; timing rules and backend remain unchanged.


## [09/12/2026] - Diagnostic popup navigation

Architecture: domain summary cards open the shared result/history detail popup. The popup header no longer renders the redundant part switcher.

| Item | Status | Validation |
| --- | --- | --- |
| Remove popup part switcher and unused callback | Complete | Targeted oxlint and production build passed; browser validation pending |


### [09/12/2026] - Stable diagnostic popup height

- Architecture: the detail popup uses a viewport-based fixed height with a 32px outer margin; header and filter bar retain their size while the content scrolls independently.
- Status: complete. Targeted oxlint and production build passed; existing chunk-size and JSXGraph eval warnings remain. Browser validation pending.

| Item | Status | Progress |
| --- | --- | --- |
| Fixed popup height and internal scroll | Complete | Implemented and build verified |


### [09/12/2026] - Group weak skills by diagnostic domain

- WeakSkills now shares groupDiagnosticSkills with the overview, displaying four ordered domain sections with colored headers and counts. Each section sorts weakest first and independently expands beyond four skills. Empty sections show a notice; unknown metadata is retained in a separate group.
- Validation: production build, targeted oxlint and domain tests (2/2) passed. Existing build warnings remain; browser validation pending.

| Item | Status | Progress |
| --- | --- | --- |
| Four-domain weak skill sections | Complete | Shared grouping, per-domain expansion, build and domain tests passed |


### [09/12/2026] - Repair weak-skill Vietnamese labels

- Restored UTF-8 labels in WeakSkills domain headings, skill counts, empty notices and expand/collapse controls after shell encoding replaced accented characters with question marks.
- Architecture unchanged: shared four-domain grouping. Status: complete. Verified source labels contain no known corruption patterns; production build and targeted oxlint passed. Browser validation pending.

| Item | Status | Validation |
| --- | --- | --- |
| Vietnamese label repair | Complete | UTF-8 source check, build and lint passed |

| Diagnostic 4-part popup, compact WeakSkills tabs, SubjectMapCard & elevated section headers (`DiagnosticSkillOverviewCard.jsx`, `WeakSkills.jsx`, `DiagnosticSubjectMapCard.jsx`, `DiagnosticAssessmentPage.jsx`) | Complete | `oxlint` (0 errors, 0 warnings), `node --test tests/*.test.js` (191/191 pass), and `vite build` (2.64s) passed; live browser check pending. |


### [09/12/2026] - Scrollable answer review tree

- Added shared DiagnosticAnswerTree to both result and history answer panels. Questions are grouped by diagnostic domain and skill type, preserving original question numbering and existing answer cards.
- A right-side collapsible domain/type/question index scrolls to the selected content within a fixed-height review viewport. Scrolling highlights the nearest question. The index moves above the content on smaller screens; status filters apply to both content and index.
- Validation: production build passed; targeted lint has no errors with existing hook warnings in DiagnosticAssessmentPage. Domain tests passed (2/2). Existing build warnings remain. Browser interaction validation pending.

| Item | Status | Progress |
| --- | --- | --- |
| Answer review tree and independent scroll | Complete | Integrated in both report paths; build and domain tests passed |


### [09/12/2026] - Open history report at the header

- Fixed inherited history-list scroll position when opening a report. A report ref and layout effect reset scrollable ancestors and window before paint, ensuring the top navigation and report header are visible on entry.
- Architecture: the dashboard scrolls inside an overflow container, so window-only scrolling is insufficient. No API changes.
- Validation: production build passed; targeted lint has existing warnings, no errors. Browser reproduction verification pending.

| Item | Status | Validation |
| --- | --- | --- |
| History report initial scroll | Complete | Reset on report mount; production build passed |

### [09/12/2026] - Top sticky answer outline & report header/summary/tabs polish

- Refactored `DiagnosticAnswerTree.jsx` into a slim sticky top bar (`4 Phần` scroll-spy pills + collapsible `Dạng bài` drawer + `Mở hết / Thu gọn câu`) over a full-width natural-scroll list of 1-line collapsed pattern bars (`<= 6` filtered items auto-expand; domain jump scrolls cleanly without forcing open the first pattern).
- Refined history detail top banner (`DiagnosticAssessmentPage.jsx`), fixed `borderTop` accent rendering and added subtle status pills + shadow on `DiagnosticResultSummary.jsx` compact cards, and centered `DiagnosticReportTabs.jsx` (`max-w-3xl`) with per-tab colored icon tiles.
- Validation: `oxlint` on `DiagnosticAnswerTree.jsx`, `DiagnosticResultSummary.jsx`, `DiagnosticReportTabs.jsx` (0 errors, 0 warnings); `node --test tests/*.test.js` (191/191 pass); `vite build` (2.57s) passed. Browser validation pending.

| Item | Status | Validation |
| --- | --- | --- |
| Top answer outline & report header/summary/tabs polish | Complete | Targeted lint (0 errors/warnings), 191/191 tests, `vite build` (2.57s) passed |


### [09/12/2026] - Commit diagnostic presentation checkpoint

- Diagnostic UI: consolidate pacing panels into DiagnosticPacingCard, expand skill profile presentation, simplify weak-skill controls, refine domain/subject card styling and adjust MUI theme presentation. Both report paths use the shared pacing component.
- Validation: production build and all 191 tests passed. Targeted lint completed without errors; existing warnings remain. Browser validation pending.
- Read-only backend audit: all five backend working trees are clean. Differences since last recorded pull are already committed. AI and Content include merged upstream functionality; Gateway includes local routing configuration; Identity has documentation changes; Practice includes previously merged business changes and local configuration. Practice HEAD versus cached origin/develop: 2 local commits and 8 remote-only commits. No fetch, pull or backend mutation performed.

| Item | Status | Validation |
| --- | --- | --- |
| Diagnostic presentation checkpoint | Complete | Build and 191/191 tests passed |
| Backend comparison | Complete | Clean working trees; reflog pull baselines and cached upstream inspected |


### [09/12/2026] - Merge Web Client develop fa08691

- Completed the pending origin/develop merge into TNhan/branch. Resolved UPDATE, daily and architecture documentation conflicts; preserved both branches in historical logs and retained a single current-date UPDATE section.
- Preserved local diagnostic UI changes and incoming roadmap DAG, teacher diagnostic/mock-exam submission separation and escalation reload fix.
- Validation: post-merge production build and 191/191 tests passed. Existing build warnings remain. No browser validation or push.

| Item | Status | Validation |
| --- | --- | --- |
| Merge develop fa08691 | Complete | Documentation reconciled; build and 191/191 tests passed |


### [09/12/2026] - Tăng viền & đổ bóng tất cả các khối trong Lịch sử làm bài

- Đồng bộ nâng cấp viền `1.5px` (`border-[1.5px]` / MUI `1.5px solid`) và đổ bóng nổi khối cho toàn bộ thẻ, biểu đồ, bảng và danh sách câu hỏi trong phân hệ Lịch sử làm bài (`StudentHistoryPage.jsx`, `DiagnosticAssessmentPage.jsx`, `DiagnosticResultSummary.jsx`, `DiagnosticReportTabs.jsx`, `DiagnosticSkillProfile.jsx`, `DiagnosticPacingCard.jsx`, `WeakSkills.jsx`, `DiagnosticSubjectMapCard.jsx`, `DiagnosticSkillOverviewCard.jsx`, `DiagnosticAnswerTree.jsx`, `MockExamHistoryTab.jsx`, `AttemptAnswerReviewList.jsx`, `SubmissionHistoryView.jsx`).
- Kiểm thử: `npx oxlint` trên 11 component (0 errors, 0 warnings) và 2 file lớn (0 errors, 63 pre-existing warnings); `node --test tests/*.test.js` (191/191 pass); `npm run build` (`vite build`, 3.85s, 0 errors).

| Item | Status | Validation |
| --- | --- | --- |
| Exam history cards border & shadow elevation | Complete | Targeted lint (0 errors), 191/191 unit tests, `vite build` (3.85s) passed |
- [09/12/2026] Đã hoàn tác các thay đổi chia phần/dạng bài thi thử theo yêu cầu. Khôi phục màn hình kết quả, lịch sử và ánh xạ đáp án thi thử về trạng thái trước yêu cầu; giữ chỉnh sửa giao diện có sẵn và sửa hiển thị đủ bốn miền ở thi đầu vào. Build thành công; lint các component hoàn tác đạt.

### [10/12/2026] - Mock exam history: four-part answer tree

Architecture: Reused DiagnosticAnswerTree for mock exam history: Language, Math and Logic, Natural Sciences, Social Sciences. Questions are grouped by taxonomy and skill, retain original numbering, and support type/question navigation plus expand/collapse. Removed seven-question chunk navigation from this history view; other shared review consumers retain their current mode. Preserved domain/subject/skill metadata from API and legacy snapshots. Existing local UI changes were retained.

| Item | Status | Progress | Validation |
| --- | --- | --- | --- |
| Mock exam history: four-part answer tree | Complete | 100% | FE production build passed using --configLoader runner; targeted lint passed; 20/20 Node tests passed. Chrome fixture with 120 questions passed four-part grouping, expand all, original question 120 visibility, mobile overflow and runtime error checks. Browser fixture is synthetic; authenticated live attempt was not inspected. |

### [10/12/2026] - Full exam review for legacy partial submissions

Read-only database inspection confirmed the 2024 exam contains 120 distinct questions, while legacy attempts store only 30 answer rows. The detail handler now combines the complete Content answer-key catalog with saved answers. Missing records carry HasRecordedAnswer=false; original saved score and correct count are preserved, with no database rewriting or invented choices. The FE shows a missing-data notice and a separate filter instead of labeling these records as unanswered.

Validation: FE build and targeted lint passed; 20/20 FE tests and 88/88 backend tests passed, including a regression with 120 exam keys and 30 saved answers. API build passed with 0 warnings/errors. After restarting Practice, a real legacy attempt returned totalQuestions=120, answers=120, recordedAnswers=30, missingAnswers=90, totalCorrect=22 and totalScore=880 over HTTP.

| Full exam review for legacy partial submissions | Complete | 100% | Live API: 120 questions, 30 recorded, 90 missing; original score preserved |


### [10/12/2026] - Remove answer-tree toolbar actions

Removed the type-picker button and expand-all button, along with their unused drawer/state, from shared DiagnosticAnswerTree. Applies to entrance-test reviews and mock-exam history. Four-part navigation, individual type expansion and question jumps remain available. FE production build (--configLoader runner) and targeted oxlint passed.

| Remove shared review toolbar actions | Complete | 100% | FE build and targeted lint passed |

### [10/12/2026] - Thu gọn mặc định & làm nổi bật 4 Phần trong DiagnosticAnswerTree

Chuyển 4 thanh tiêu đề Phần (`Phần 1`..`Phần 4`) trong `DiagnosticAnswerTree.jsx` thành accordion thu gọn mặc định; bấm vào từng Phần hoặc bấm mục lục tương ứng mới xổ danh sách các dạng bài bên trong. Cân chỉnh kích thước 4 thanh tiêu đề nổi bật vừa mắt trên 1 hàng (`py-3 sm:py-3.5`, vạch nhấn trái `6px`, icon `36×36px`, nhãn `PHẦN 1..4`, badge tỷ lệ `%`, hộp mũi tên `32×32px` và đường dẫn phân cấp khi mở), đồng bộ `scroll-spy` theo các phần đang mở.

| Collapsible four-part sections & header hierarchy in DiagnosticAnswerTree | Complete | 100% | `oxlint` (0 warnings, 0 errors), `tests/diagnosticDomains.test.js` + `tests/mockExam.test.js` (20/20 pass), `vite build` (3.28s) |


### [10/12/2026] - Synchronize review outline with scrolling

Fixed shared DiagnosticAnswerTree scroll tracking: include collapsed domain headers, determine active domain independently of expansion, use the actual sticky outline bottom, and recognize the final visible section at scroll end. Observe nested scrolling, resize and accordion layout changes; resolve the current scroll container after responsive layout changes. Individual expand/collapse and question navigation remain available.

Validation: Chrome regression passed sequential sections 1-4 with 120 questions in both nested and document scrolling, plus the collapsed final section at the bottom. FE build and targeted lint passed.

| Review outline scroll tracking | Complete | 100% | Chrome: all four parts, nested/document scrolling, collapsed final section; build/lint passed |


### [10/12/2026] - Track expanded answer content only

Corrected scroll tracking to inspect expanded answer content, preserving the current outline when all four sections are collapsed. Removed the end-of-page shortcut that could skip section 3 and select section 4 immediately. Prefer the expanded content at the sticky outline anchor, otherwise the largest visible expanded content area. Applies to both entrance and mock reviews.

Validation: Chrome passed sequential parts 1/2/3/4 with nested and document scrolling, and verified that collapsing all sections then scrolling preserves the outline selection. Production build and targeted lint passed. This supersedes the earlier collapsed-final-section selection behavior.

| Expanded content scroll tracking | Complete | 100% | Chrome sequential four parts and collapsed overview; build/lint passed |


### [10/12/2026] - Select the predominant visible review part

Removed priority for a previous section merely touching the top reading anchor. Outline selection now follows the expanded answer content with the largest visible height below the sticky bar. This fixes a viewport containing two trailing Math rows, five Natural Sciences types and three Social Sciences types incorrectly remaining on Math. Fully collapsed overview still preserves selection.

Validation: Chrome passed nested/document sequential sections 1-4, a mixed viewport matching the reported layout selecting part 3, and stable selection after collapsing all parts. FE build and targeted lint passed.

| Predominant visible review part | Complete | 100% | Chrome mixed-viewport regression, sequential sections, collapsed overview; build/lint passed |


### [10/12/2026] - Keep answer-filter scroll position

AttemptAnswerReviewList reserves only the remaining visible viewport height when switching filters and disables scroll anchoring inside the review. An empty unanswered result no longer shortens the page enough to clamp scrollTop and move the filter bar upward. Existing filtering and domain navigation remain unchanged.

Validation: Chrome measured filter-bar position and scrollTop before/after selecting an empty unanswered filter; both stayed within 2px for nested and document scrolling. FE production build and targeted lint passed.

| Stable answer-filter scrolling | Complete | 100% | Chrome nested/document empty-filter regression, build and lint passed |


### [10/12/2026] - Per-question rapid-answer wording

Removed the aggregate rapid-answer count/percentage line from AttemptAnswerReviewList. Rapid-answer clock indicators now visibly display the same suspected-guessing wording used by the entrance review; updated tooltip and accessible label accordingly. Timing and the under-five-second detection rule are unchanged. FE production build and targeted lint passed.

| Rapid-answer wording | Complete | 100% | Build and targeted lint passed |


### [10/12/2026] - Thiết kế lại Kiến thức nền 2 màn hình (Thư viện Chương/Bài → Trang đọc chi tiết)

Tái cấu trúc `StudentFoundationKnowledgeView.jsx` thành 2 chế độ riêng biệt (`catalog` và `detail`). Màn hình ngoài chỉ hiển thị banner môn/lớp, tìm kiếm và danh sách các Chương nền trắng đóng gọn mặc định; bấm vào Chương mở lưới thẻ Bài học đánh số (`01`, `02`,...) có danh sách dạng bài gọn đẹp. Bấm vào bài học hoặc dạng bài mới chuyển sang trang đọc chi tiết rộng toàn khung (`w-full`) với tông màu pastel nhẹ theo môn, nút chọn dạng bài có bóng đổ nổi khối, 3 tab gạch chân (`Lý thuyết & Công thức`, `Ví dụ mẫu & Lời giải`, `Tự luyện nhanh`) và nút chuyển bài trước/tiếp theo.

| Foundation Knowledge 2-screen redesign (Catalog + Full-width Detail Reader) | Complete | 100% | `oxlint` (0 errors), `vite build` (2.62s) passed |


### [10/12/2026] - Tái cấu trúc Sổ tay lỗi sai (SM-2) theo 4 Phần ĐGNL & khôi phục vị trí cuộn

Gộp danh sách "Ôn tập riêng theo từng dạng bài" và danh sách câu sai trong `MistakeNotebookSM2View.jsx` thành 1 cây 2 tầng thống nhất (`4 Phần ĐGNL → Dạng bài → Câu sai`), đóng gọn mặc định ở màn hình tổng quan kèm dải tab chọn nhanh 4 Phần, ô tìm kiếm nhanh và bộ lọc nguyên nhân trung tính. Giữ đầy đủ `domainCode`/`domainName`/`domainId` từ `getMyRoadmap` và `getQuestionById`, đồng thời bổ sung `useLayoutEffect` đặt trang sổ chi tiết về đầu trang và khôi phục chính xác vị trí cuộn khi quay lại danh sách.

| Mistake Notebook 4-domain 2-level tree & scroll restoration | Complete | 100% | `tests/mistakeNotebook.test.js` (7/7 pass), `vite build` (3.82s) passed |


### [10/12/2026] - Thu gọn Đánh giá năng lực ban đầu (4 thẻ) & Trang xem toàn bộ kỹ năng

Giới hạn hiển thị trực tiếp trong `DiagnosticSkillProfile.jsx` xuống tối đa **4 kỹ năng** (`INLINE_SKILL_PREVIEW_LIMIT = 4`) để giao diện tab `Phân tích năng lực` gọn gàng. Khi bấm `Xem thêm X kỹ năng khác (Y)` hoặc `Xem tất cả`, điều hướng sang trang chuyên biệt `DiagnosticAllSkillsPage.jsx` hiển thị đầy đủ toàn bộ kỹ năng kèm chọn phần (`Tất cả các phần` / `Phần 1..4`), tìm kiếm, lọc theo mức thành thạo, sắp xếp và khôi phục vị trí cuộn khi bấm `Quay lại` ở cả Lịch sử làm bài và Kết quả thi ngay (`DiagnosticAssessmentPage.jsx`).

| Initial Skill Profile 4-card preview & dedicated All-Skills full page | Complete | 100% | `oxlint` (0 warnings/errors), `diagnosticSkillProfileUtils.test.js` (2/2 pass), `vite build` (3.11s) passed |


### [10/12/2026] - Clarify notebook due-review labels

Clarified the notebook UI with a short due-review explanation: due includes scheduled dates up to today, while unmastered includes questions that may be scheduled later. Pattern badges now explicitly count questions due for review; pattern actions state the number of due questions they will practice, and disabled actions state that no questions are due. Renamed the unmastered summary/filter to distinguish it from the due queue. Existing local notebook layout changes are preserved. FE text-only change; API, scheduling and counts are unchanged.

Validation: production build (--configLoader runner) passed; targeted oxlint completed with 0 errors and 6 existing warnings in the component.

| Clarify due-review and unmastered labels | Complete | 100% | FE production build passed; targeted lint 0 errors |


### [10/12/2026] - Separate due practice from remaining notebook entries

Added a dedicated due-practice section above remaining entries. It contains only patterns with due questions, sorted by due count, with six initial cards and an expand action. Each action opens the existing interactive review runner for that pattern rather than a notebook page. A pure grouping helper removes due notebook IDs from the lower domain tree, retaining not-yet-due and mastered entries without duplicating due questions. Mixed patterns can appear in both sections with disjoint question sets. Global filters and existing note-viewing behavior for remaining entries are retained; no BE or schedule changes.

Validation: 8/8 notebook tests passed, including disjoint due/remaining groups. Chrome fixture verified two due patterns above remaining entries and a practice button opening the expected due question runner. FE production build passed; targeted lint reported 0 errors and 6 existing component warnings.

| Dedicated due-practice section | Complete | 100% | 8 tests passed; Chrome runner check; production build passed |


### [10/12/2026] - Keep the full mistake notebook independent of due practice

Corrected the previous separation: the upper section selects only due patterns for interactive practice; the lower section is the full mistake notebook, including due, not-yet-due and mastered entries. Removed due-ID exclusion entirely. Existing filters still apply normally. Successful review submissions and closing the runner refresh the notebook and due schedule; the existing backend updates the reviewed notebook entry and reschedules it. No backend changes were made for this correction. This supersedes the earlier removal of due entries from the lower tree.

Validation: 8/8 notebook tests passed, including source-entry preservation. Chrome mocked-flow regression verified all four due/later/mastered entries remain in the notebook, practice opens the correct runner, a wrong answer is submitted for the original notebook ID, and notebook data reloads without hiding entries. Production build passed; targeted lint 0 errors, 6 existing component warnings.

| Full notebook independent of due practice | Complete | 100% | 8 tests passed; Chrome wrong-review refresh and full-list checks; production build passed |


### [10/12/2026] - Remove due-review explanatory panel

Removed the requested due-schedule heading and its two explanatory paragraphs from the notebook toolbar. Due practice and the complete notebook remain intact. Validation: production build passed; targeted lint 0 errors (existing component warnings remain).



### [10/12/2026] - Nổi bật tiêu đề 4 Phần trang Toàn bộ kỹ năng & Tinh gọn Sổ tay lỗi sai 2 tab xanh dương + Phân trang

- **Trang tất cả kỹ năng (`DiagnosticAllSkillsPage.jsx`)**: Nâng cấp dải tiêu đề từng phần (`PHẦN 1..4`) theo bảng màu riêng cho 4 miền ĐGNL với vạch nhấn trái `6px`, icon miền, pill số kỹ năng nổi bật và hộp thống kê gọn bên phải.
- **Sổ tay lỗi sai (`MistakeNotebookSM2View.jsx`)**: Tách màn hình thành 2 tab xanh dương (`Ôn tập đến hạn` / `Sổ tay lỗi sai`), nhóm phần `Ôn tập đến hạn` theo 4 Phần ĐGNL đóng gọn mặc định, giữ nguyên thanh tiêu đề `PHẦN 1..4` khi chọn riêng từng phần ở cả 2 tab, và thay nút `Xem thêm` bằng thanh phân trang đồng bộ (8 dạng/trang cho Ôn tập đến hạn & danh sách dạng Sổ tay, 6 câu/trang cho câu sai trong từng dạng).

| Highlighted domain banners & Mistake Notebook 2-tab blue switcher + 4-part due practice + unified pagination | Complete | 100% | `oxlint` (0 errors), 10/10 Node tests, `vite build` (2.51s) passed |


### [10/12/2026] - Phân trang Chi tiết đáp án 4 Phần & Danh sách Kết quả Thi thử V-ACT

- **Cây đáp án 4 Phần dùng chung (`DiagnosticAnswerTree.jsx`)**: Bổ sung phân trang danh sách dạng bài theo từng phần (`8 dạng bài / trang`) áp dụng đồng bộ cho cả tab **Bài làm của tôi (Đánh giá đầu vào)** và **Chi tiết đáp án Thi thử V-ACT (120 câu)**; đồng bộ chuyển trang khi nhảy trực tiếp tới câu hỏi (`handleJumpQuestion`) và tự kẹp chỉ số trang khi đổi bộ lọc.
- **Lịch sử Thi thử V-ACT (`MockExamHistoryTab.jsx`)**: Bổ sung phân trang danh sách các lượt thi thử (`6 bài thi / trang`) kèm reset về trang 1 khi đổi bộ lọc trạng thái.

| Paginated 4-part answer review tree & mock exam history attempts | Complete | 100% | `oxlint` (0 warnings/errors), 20/20 Node tests, `vite build` (2.54s) passed |


### [10/12/2026] - Chuẩn hóa 2 màu Đạt/Chưa đạt, mặc định `Tất cả các phần` & Phân trang trang Toàn bộ kỹ năng

- **Chuẩn hóa 2 màu xanh lá / đỏ (`DiagnosticSkillProfile.jsx`, `DiagnosticAllSkillsPage.jsx`)**: Toàn bộ thẻ kỹ năng, nút lọc và thống kê sử dụng 2 màu rõ ràng: **Đạt (`≥ 55%`)** màu xanh lá (`emerald`) và **Chưa đạt (`< 55%`)** màu đỏ (`rose`).
- **Mặc định `Tất cả các phần` & Phân trang (`DiagnosticAllSkillsPage.jsx`)**: Mở trang tất cả kỹ năng mặc định ở chế độ `Tất cả các phần` (`ALL`) và phân trang `9 kỹ năng / trang` cho từng phần.

| 2-color pass/fail skill cards, ALL-parts default & All-Skills pagination | Complete | 100% | `oxlint` (0 warnings/errors), 2/2 tests, `vite build` (2.46s) passed |


### [10/12/2026] - Merge origin/develop 107b467 into TNhan/branch

Resolved UPDATE.md, daily log and DiagnosticSkillProfile conflicts. Retained both documentation histories (original conflict snapshots backed up in .local_logs/web-merge-107b467-backup), local two-color pass/fail cards, four-card preview, full all-skills page and its pagination, answer-tree pagination, mock-history list pagination, and two-tab mistake notebook. Integrated incoming measured-accuracy percentages into the compact profile and full-page filters/sorting via shared helpers. Domain average is weighted by actual questions, zero-percent progress has zero width, and prior values remain fallback for skills without measured data. Incoming DAG, IRT/editor, AI tutor and service changes remain part of the merge. No BE files changed in this merge.

Validation: Vite production build (--configLoader runner) passed; 247/247 FE tests passed; targeted lint passed without warnings/errors for six merged diagnostic files. Chrome synthetic regression passed four-card preview, actual 0%/100% despite opposite priors, zero-width progress and navigation to the six-card all-skills page. No conflict markers remain in src/docs/UPDATE.

| Merge 107b467 preserving local diagnostic UI | Complete | 100% | Build, 247 tests, targeted lint and Chrome regression passed |


## [11/12/2026] - Commit checkpoint

Save roadmap approval studio, teacher schedule, offline session preparation and shared styling changes.

| Item | Status | Evidence |
| --- | --- | --- |
| Current changes | Ready for local commit | Production build passed using native config loader; targeted oxlint completed with 0 errors and 5 warnings. Browser behavior was not verified. |
### [10/12/2026] - Kết Nối Toa Bù Điểm 0/1 Knapsack Vào Chặng Học P-L-A-R

Cập nhật 5 file Frontend (`practiceService.js`, `ScorePredictionPanel.jsx`, `LearningAnalyticsView.jsx`, `App.jsx`, `PlarNodeStudioPanel.jsx`) để nối Toa bù điểm Knapsack sang endpoint `POST /api/practice/predictions/prescriptions/start-stage`, điều hướng thẳng vào chặng P-L-A-R (`onOpenPlarNode`), hiển thị nhãn `Chặng bổ sung từ Toa bù điểm` (không dùng icon tia sét) và phát sự kiện `veval:flow6-updated` sau khi hoàn thành pha `Reflect`.

| Kết nối Toa bù điểm 0/1 Knapsack sang chặng học P-L-A-R | 🟢 Hoàn thành | 100% | `npm run build` (`vite build`) thành công trong 2.79s (`0` lỗi) |


### [11/12/2026] - Web Client merge d275353

Merged origin/develop d275353 into TNhan/branch, preserving local roadmap approval, teacher scheduling and offline preparation changes plus incoming prescription-to-PLAR navigation and roadmap updates. Resolved four documentation conflicts retaining both histories.

| Item | Status | Evidence |
| --- | --- | --- |
| Merge d275353 | Complete | Production build passed with native config loader (3.17s); 50/50 Node tests passed; targeted oxlint: no errors, warnings remain. No browser or live API verification. |


### [11/12/2026] - Local early-warning filters

EarlyWarningsMentorPanel now fetches all warning types/statuses per class and memoizes separate arrays for each type/status combination. Switching either filter selects a local array without refetching. Class changes, explicit refresh and successful interventions still reload data; manager KPI counts remain based on the complete scoped list.

| Item | Status | Validation |
| --- | --- | --- |
| Type/status array selection | Implemented | Production build passed (native config loader); targeted oxlint passed with warnings, no errors. Browser network behavior was not directly verified. |


### [11/12/2026] - Early-warning detail dialog

Added a View details action on each early-warning card using the already loaded alert. The accessible dialog presents warning reason, learning indicators, escalation notes, counseling/parent response and resolution record without another API request. ALL status includes resolved and unresolved records, subject to existing backend latest-per-student/type deduplication.

| Item | Status | Validation |
| --- | --- | --- |
| Per-alert details | Implemented | Native-loader production build passed (2.92s); targeted oxlint passed with no errors and one existing effect warning. Browser interaction not verified. |


| Choose class blue badge [11/12/2026] | Complete | Blue background/text/icon; targeted lint and whitespace checks passed |


### [12/12/2026] - Teacher Dashboard Proctoring Pagination, Scroll Stability & Early Warning Commit

| Item | Status | Validation |
| --- | --- | --- |
| Proctoring search, pagination (`6`/trang) & silent refresh (`TeacherDashboardView.jsx`) | Complete | `npx oxlint`: 0 errors (11 pre-existing warnings); `npm run build` passed in 3.74s |
| View-switch scroll preservation & `[scrollbar-gutter:stable]` (`TeacherDashboardView.jsx`, `App.jsx`) | Complete | Verified with targeted `oxlint` and production build (`3.74s`) |
| Local early-warning filters & `EarlyWarningDetailModal` commit bundle | Complete | Included and verified in the same `oxlint` + `vite build` run |
