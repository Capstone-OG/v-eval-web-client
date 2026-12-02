// Dữ liệu hiển thị cho trang giới thiệu V-Eval (100% tiếng Việt đời thường, tinh gọn cho học sinh & phụ huynh)

export const NAV_LINKS = [
  { id: 'khac-biet', label: 'Hệ sinh thái' },
  { id: 'phuong-phap', label: 'Cách học' },
  { id: 'hanh-trinh', label: '4 Bước' },
  { id: 'danh-gia', label: 'Đánh giá' },
  { id: 'cham-ngon', label: 'Định hình' }
];

// 6 điểm tựa học tập siêu gọn (đọc lướt 5 giây là nắm trọn)
export const ECOSYSTEM_PILLARS = [
  {
    accent: '#0284C7',
    title: 'Mở từng chặng vừa sức',
    note: 'Vững nền rồi mới học tiếp, không quá tải.'
  },
  {
    accent: '#2563EB',
    title: 'Sổ tay lỗi sai tự nhắc',
    note: 'Tự ôn lại câu hay nhầm đúng lúc sắp quên.'
  },
  {
    accent: '#059669',
    title: 'Lý thuyết ngắn & bẫy đề',
    note: 'Chuẩn sách giáo khoa, tránh mất điểm oan.'
  },
  {
    accent: '#0D9488',
    title: 'Gia sư AI gợi mở từng bước',
    note: 'Tự nghĩ ra cách giải thay vì chép đáp án.'
  },
  {
    accent: '#EA580C',
    title: 'Phụ đạo nhóm 3–5 bạn',
    note: 'Thầy cô kèm sát tại Thủ Đức và Quận 10.'
  },
  {
    accent: '#059669',
    title: 'Cảnh báo sớm cho gia đình',
    note: 'Nhắc nhẹ khi con chững nhịp học mỗi tuần.'
  }
];

export const CONTRAST_ITEMS = {
  old: {
    badge: 'Cách ôn cũ',
    points: [
      'Cày đề dàn trải theo cảm tính',
      'Không biết chính xác đang hổng môn nào',
      'Phụ huynh khó theo sát tiến bộ thật'
    ]
  },
  veval: {
    badge: 'Học cùng V-Eval',
    points: [
      'Biết ngay điểm mạnh, điểm yếu sau 45 phút',
      'Lộ trình tự xếp trúng phần dễ tăng điểm',
      'Báo cáo tiến độ rõ ràng cho cả gia đình'
    ]
  }
};

export const JOURNEY_STEPS = [
  {
    num: '01',
    accent: '#0284C7',
    bgTint: 'bg-sky-50',
    borderTint: 'border-sky-200',
    title: 'Làm bài đánh giá 30 câu trong 45 phút',
    desc: 'Không cần ôn trước. Bài kiểm tra ngắn giúp hệ thống đo chính xác mức hiểu bài hiện tại ở từng môn học.',
    tag: 'Miễn phí · Có kết quả ngay'
  },
  {
    num: '02',
    accent: '#2563EB',
    bgTint: 'bg-blue-50',
    borderTint: 'border-blue-200',
    title: 'Nhận lộ trình học thiết kế riêng cho bạn',
    desc: 'Mỗi học sinh có một bản đồ học tập khác nhau, ưu tiên lấp những chỗ hổng dễ nâng điểm nhất trước.',
    tag: 'Cá nhân hóa từng chặng học'
  },
  {
    num: '03',
    accent: '#059669',
    bgTint: 'bg-emerald-50',
    borderTint: 'border-emerald-200',
    title: 'Học lý thuyết ngắn, luyện bài cùng gia sư AI',
    desc: 'Mỗi dạng bài đều có lý thuyết chuẩn sách giáo khoa, ví dụ mẫu, sổ tay lỗi sai và gia sư AI gợi mở khi bí.',
    tag: 'Hiểu sâu bản chất, không học vẹt'
  },
  {
    num: '04',
    accent: '#EA580C',
    bgTint: 'bg-orange-50',
    borderTint: 'border-orange-200',
    title: 'Thi thử 120 câu & phụ đạo nhóm nhỏ cùng thầy cô',
    desc: 'Rèn sức bền 150 phút chuẩn phòng thi thật, nhận dự đoán khoảng điểm và kèm thêm nhóm 3–5 bạn phần còn yếu.',
    tag: 'Chuẩn cấu trúc ĐHQG TP.HCM'
  }
];

export const AUDIENCE_TABS = [
  {
    id: 'student',
    label: 'Học sinh lớp 12',
    accent: '#2563EB',
    headline: 'Học ít lan man hơn, tự tin bước vào phòng thi',
    summary: 'Biết rõ hôm nay cần học bài nào, vì sao mình làm sai và còn cách mục tiêu bao nhiêu điểm.',
    statValue: '45 phút',
    statLabel: 'để biết rõ điểm mạnh, điểm yếu ngay từ ngày đầu',
    highlights: [
      'Lộ trình tự sắp xếp theo từng chặng ngắn, mở dần theo sức học thực tế.',
      'Gặp câu khó chỉ cần kéo sang gia sư AI để được gợi ý từng bước hiểu bài.',
      'Sổ tay lỗi sai tự nhắc ôn lại đúng thời điểm để không lặp lại lỗi cũ.'
    ]
  },
  {
    id: 'parent',
    label: 'Phụ huynh',
    accent: '#059669',
    headline: 'An tâm đồng hành mà không cần tạo áp lực',
    summary: 'Mọi buổi học, mức tiến bộ từng môn và điểm thi thử của con đều hiển thị rõ ràng, dễ hiểu.',
    statValue: '100%',
    statLabel: 'minh bạch tiến độ học tập và kết quả thi thử của con',
    highlights: [
      'Xem nhanh con đang chăm chỉ hay chững lại qua biểu đồ học tập hằng tuần.',
      'Nhận thông báo kịp thời từ giáo viên phụ trách khi con cần hỗ trợ thêm.',
      'Theo dõi học phí, biên lai rõ ràng và yên tâm với 2 cơ sở đào tạo trực tiếp.'
    ]
  },
  {
    id: 'teacher',
    label: 'Giáo viên',
    accent: '#EA580C',
    headline: 'Bám sát từng học sinh trong lớp chỉ trong một cái nhìn',
    summary: 'Biết ngay cả lớp đang vướng phần kiến thức nào để chia nhóm kèm cặp và giao bài tập đúng trọng tâm.',
    statValue: '3–5 bạn',
    statLabel: 'gom nhóm phụ đạo đúng lỗ hổng kiến thức của từng lớp',
    highlights: [
      'Duyệt và điều chỉnh lộ trình khởi động phù hợp với năng lực từng học sinh.',
      'Tự động gom nhóm 3 đến 5 học sinh cùng lỗ hổng kiến thức để phụ đạo nhanh.',
      'Theo dõi sát kết quả thi thử 120 câu và phản hồi trực tiếp cho gia đình.'
    ]
  }
];

// 6 cảm nhận gọn sắc nét (chia 2 trang 3 thẻ chính + thẻ mờ đằng sau tạo cảm giác cộng đồng phong phú)
export const TESTIMONIALS = [
  {
    id: 't1',
    quote: '“Trước làm đề lung tung nên mãi quanh mốc 720. Học đúng chặng bị hổng và hỏi gia sư AI phần logic, đợt vừa rồi mình chạm 945 điểm.”',
    name: 'Nguyễn Minh Khang',
    role: 'Lớp 12 · THPT Gia Định',
    badge: 'Tăng +225 điểm',
    accentBar: 'bg-[#2563EB]',
    badgeCls: 'bg-blue-50 text-[#1D4ED8] border-blue-200'
  },
  {
    id: 't2',
    quote: '“Tôi bận cả ngày nên ngại hỏi dồn khiến con áp lực. Mở V-Eval lên thấy rõ tuần này con học đều và tiến bộ môn nào là yên tâm hẳn.”',
    name: 'Chị Trần Thu Hà',
    role: 'Phụ huynh · TP. Thủ Đức',
    badge: 'Phụ huynh đồng hành',
    accentBar: 'bg-[#059669]',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 't3',
    quote: '“Thích nhất là gia sư không đưa đáp án liền mà hỏi từng bước để mình tự nghĩ ra. Thi thử 120 câu bấm giờ nên vào phòng thi rất bình tĩnh.”',
    name: 'Lê Ngọc Phương Anh',
    role: 'Lớp 12 · THPT Nguyễn Thượng Hiền',
    badge: 'Đạt 980 điểm',
    accentBar: 'bg-[#EA580C]',
    badgeCls: 'bg-orange-50 text-orange-700 border-orange-200'
  },
  {
    id: 't4',
    quote: '“Sổ tay lỗi sai cực tiện, câu Toán nào hay dính bẫy đề là hệ thống tự nhắc làm lại sau vài ngày nên gần thi mình gần như không sai vặt nữa.”',
    name: 'Phạm Gia Huy',
    role: 'Lớp 12 · THPT Nguyễn Hữu Huân',
    badge: 'Tăng +190 điểm',
    accentBar: 'bg-[#0284C7]',
    badgeCls: 'bg-sky-50 text-[#0369A1] border-sky-200'
  },
  {
    id: 't5',
    quote: '“Học phí minh bạch, có biên lai rõ ràng và giáo viên ở cơ sở Quận 10 trao đổi sát sao khi con hổng phần Hóa – Sinh, gia đình rất tin tưởng.”',
    name: 'Anh Võ Thanh Tuấn',
    role: 'Phụ huynh · Quận 10, TP.HCM',
    badge: 'Cơ sở Quận 10',
    accentBar: 'bg-[#059669]',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 't6',
    quote: '“Nhìn bảng năng lực của cả lớp là biết ngay 4 bạn nào đang vướng cùng một dạng bài để xếp bàn kèm 45 phút, đỡ mất công dò từng em.”',
    name: 'Cô Nguyễn Thảo Vy',
    role: 'Giáo viên Toán & Tư duy logic',
    badge: 'Giáo viên phụ trách',
    accentBar: 'bg-[#EA580C]',
    badgeCls: 'bg-orange-50 text-orange-700 border-orange-200'
  }
];

export const SYSTEM_PHILOSOPHY = {
  motto: 'Không ép học nhiều hơn. Chỉ giúp học đúng hơn, sâu hơn và vững tâm hơn.',
  positioning:
    'V-Eval được xây dựng như một người bạn đồng hành học thuật trung thực: đo đúng năng lực thật của từng học sinh, tôn trọng nhịp tiếp thu riêng và kết nối chặt chẽ giữa học sinh, gia đình và thầy cô.',
  pillars: [
    {
      title: 'Trung thực với năng lực thật',
      desc: 'Không tô hồng điểm số ảo. Mọi bài đánh giá đều phản ánh đúng phần con đã nắm chắc và phần cần bù đắp.',
      line: 'bg-[#0284C7]'
    },
    {
      title: 'Hiểu bản chất thay vì học vẹt',
      desc: 'Gia sư AI luôn đặt câu hỏi gợi mở để học sinh tự bật ra cách giải, hình thành tư duy độc lập trước mọi dạng đề mới.',
      line: 'bg-[#059669]'
    },
    {
      title: 'Minh bạch cho cả gia đình',
      desc: 'Tiến độ ôn tập, cảnh báo sớm và kết quả thi thử được trình bày bằng ngôn ngữ rõ ràng để cha mẹ đồng hành nhẹ nhàng.',
      line: 'bg-[#EA580C]'
    }
  ]
};

export const CAMPUSES = [
  {
    code: 'Cơ sở Thủ Đức',
    name: 'Khu đô thị Đại học Quốc gia TP.HCM',
    address: 'Phường Linh Trung, TP. Thủ Đức, TP. Hồ Chí Minh',
    phone: '028 3724 2160'
  },
  {
    code: 'Cơ sở Quận 10',
    name: 'Trung tâm Quận 10',
    address: '268 Lý Thường Kiệt, Phường 14, Quận 10, TP. Hồ Chí Minh',
    phone: '028 3865 1670'
  }
];
