import React, { useState } from 'react';
import { motion } from 'framer-motion';
import familyStudioPhoto from '../../../assets/landing_family_studio.webp';
import coachingPhoto from '../../../assets/landing_coaching_photo.webp';

const EASE = [0.22, 1, 0.36, 1];

const SAMPLE_SKILL_BARS = [
  { name: 'Tiếng Việt & Đọc hiểu', pct: 84, note: 'Vững nền', color: 'bg-[#059669]' },
  { name: 'Toán học', pct: 58, note: 'Cần bổ sung', color: 'bg-[#2563EB]' },
  { name: 'Tư duy logic & Số liệu', pct: 46, note: 'Ưu tiên trước', color: 'bg-[#EA580C]' },
  { name: 'Khoa học tự nhiên & Xã hội', pct: 74, note: 'Đang tiến bộ', color: 'bg-[#0284C7]' }
];

export default function MethodBentoSection() {
  const [hintRevealed, setHintRevealed] = useState(false);

  return (
    <section id="phuong-phap" className="relative bg-white py-20 lg:py-28 overflow-hidden">
      {/* SWEEPING DIAGONAL AQUA-MINT / CYAN S-WAVE CUTTING BEHIND STAGGERED CARDS (Cắt xẻ hữu cơ trên nền trắng) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 980"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      >
        <defs>
          <linearGradient id="vevalMethodMintRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#99F6E4" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="vevalMethodTopLip" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>

        {/* Top-left vibrant emerald-cyan crest accent */}
        <path
          d="M 0,0 L 680,0 C 560,62 390,44 210,72 C 110,88 45,100 0,94 Z"
          fill="url(#vevalMethodTopLip)"
          fillOpacity="0.88"
        />

        {/* Sweeping organic diagonal ribbon from top-left slicing through right-center & lower-right */}
        <path
          d="M 0,88 C 110,275 305,315 510,415 C 725,520 790,620 1075,625 C 1245,628 1365,675 1440,740 L 1440,0 L 0,0 Z"
          fill="url(#vevalMethodMintRibbon)"
        />
      </svg>

      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* TOP ROW: Editorial Heading on Left + Organic Blob-Cut Classroom Coaching Photograph on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center mb-14 lg:mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="lg:col-span-6 pt-4"
          >
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0F766E] mb-3">
              <span className="w-6 h-[2px] bg-[#0F766E]" />
              <span>TRẢI NGHIỆM HỌC TẬP THỰC TẾ</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.035em] leading-[1.12] text-zinc-950">
              Học trực quan, có người kèm sát
              <br />
              <span className="italic font-semibold text-[#2563EB]">từ bàn học đến phòng thi.</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-zinc-700 leading-relaxed max-w-[46ch]">
              Kết hợp tự luyện đúng phần yếu tại nhà cùng gia sư AI gợi mở và các buổi kèm nhóm nhỏ trực tiếp với thầy cô.
            </p>
          </motion.div>

          {/* Organic Rounded Blob-Cut Classroom Photo Floating Over Wave Crest */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, ease: EASE }}
            className="lg:col-span-6 flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-[430px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2.5 -translate-x-3 translate-y-3 bg-gradient-to-br from-[#14B8A6]/35 to-[#2563EB]/25"
                style={{ borderRadius: '56% 44% 48% 52% / 44% 58% 42% 56%' }}
              />
              <div
                className="relative overflow-hidden bg-white shadow-[0_22px_48px_-18px_rgba(15,23,42,0.22)] ring-4 ring-white"
                style={{ borderRadius: '48% 52% 44% 56% / 56% 42% 58% 44%' }}
              >
                <img
                  src={coachingPhoto}
                  alt="Cô giáo hướng dẫn bài tập hình học trực tiếp cho nhóm học sinh lớp 12 tại lớp học"
                  loading="lazy"
                  width={1000}
                  height={747}
                  className="w-full aspect-[4/3] object-cover object-center block select-none"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* STAGGERED ASYMMETRIC "CẮT XẺ" CARDS FLOATING OVER DIAGONAL WAVE (3 Step Columns!) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
          {/* COLUMN 1 (4 cols): Top Vibrant Focal Card + Bottom Crisp White Card */}
          <div className="lg:col-span-4 space-y-6">
            {/* Vibrant Solid Gradient Focal Card (Gia sư AI gợi mở) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: EASE }}
              className="rounded-[10px] bg-gradient-to-br from-[#0D9488] via-[#0284C7] to-[#2563EB] text-white p-7 shadow-[0_22px_44px_-16px_rgba(13,148,136,0.45)] flex flex-col justify-between gap-5"
            >
              <div>
                <div className="text-[11px] font-extrabold text-[#FDE047] tracking-[0.1em] uppercase mb-2.5">
                  Gia sư đồng hành
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] leading-snug">
                  Gia sư AI gợi mở, không chép đáp án hộ
                </h3>
                <p className="mt-2.5 text-sm text-sky-50/95 leading-relaxed">
                  Gặp câu khó chỉ cần kéo sang gia sư để được hỏi ngược từng bước, tự hiểu bản chất và nhớ lâu.
                </p>
              </div>

              <div className="rounded-[8px] bg-white/14 border border-white/25 p-4 space-y-2.5">
                <p className="text-xs sm:text-sm font-semibold leading-relaxed text-white">
                  {hintRevealed
                    ? '“Em chia bài toán thành 2 bước: bước 1 chọn nhóm trước, bước 2 mới đếm số cách sắp xếp. Thử tính bước 1 xem ra bao nhiêu nhé?”'
                    : '“Mình tách câu xác suất này thành từng bước nhỏ thay vì thế công thức ngay nhé.”'}
                </p>
                <button
                  type="button"
                  onClick={() => setHintRevealed((v) => !v)}
                  className="inline-flex items-center rounded-[6px] bg-white text-[#0F766E] hover:bg-teal-50 px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  {hintRevealed ? 'Ẩn gợi ý mẫu' : 'Xem cách gia sư gợi mở'}
                </button>
              </div>
            </motion.div>

            {/* Bottom Crisp White Card (Phòng thi thử 120 câu) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
              className="relative rounded-[10px] border-2 border-zinc-200 hover:border-zinc-900 bg-white p-7 shadow-[0_20px_42px_-22px_rgba(15,23,42,0.16)] transition-colors duration-300 overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1.5 bg-[#EA580C]" />
              <div className="text-[11px] font-extrabold text-[#EA580C] tracking-[0.1em] uppercase mb-2.5 pt-1">
                Kèm cặp & Thi thử
              </div>
              <h3 className="text-xl font-extrabold tracking-[-0.025em] text-zinc-950 leading-snug">
                Thi thử nghiêm túc như phòng thi thật
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Rèn sức bền 150 phút bấm giờ liên tục và kèm thêm nhóm 3–5 bạn phần còn yếu ngay tại lớp.
              </p>
              <div className="mt-5 pt-4 border-t border-zinc-100 flex items-baseline gap-4 text-xs font-extrabold text-zinc-700">
                <span><strong className="text-2xl text-zinc-950 tabular-nums">120</strong> câu hỏi</span>
                <span className="text-zinc-300">|</span>
                <span><strong className="text-2xl text-[#EA580C] tabular-nums">150</strong> phút chuẩn</span>
              </div>
            </motion.div>
          </div>

          {/* COLUMN 2 (4 cols — Staggered Downward Over the Wave Cutout!) */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.1, ease: EASE }}
            className="lg:col-span-4 lg:mt-16 relative rounded-[10px] border-2 border-zinc-200 hover:border-sky-500 bg-white p-7 shadow-[0_24px_48px_-22px_rgba(15,23,42,0.18)] transition-colors duration-300 overflow-hidden"
          >
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#0EA5E9] to-[#2563EB]" />
            <div className="text-[11px] font-extrabold text-[#0284C7] tracking-[0.1em] uppercase mb-2.5 pt-1">
              Đánh giá chính xác
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-zinc-950 leading-snug">
              Nhìn thấu năng lực từng môn sau 45 phút
            </h3>
            <p className="mt-2.5 text-sm text-zinc-600 leading-relaxed">
              Chỉ ra chính xác phần kiến thức đã vững và dạng bài đang làm rơi điểm nhiều nhất thay vì chấm chung chung.
            </p>

            <div className="mt-6 space-y-3.5">
              {SAMPLE_SKILL_BARS.map((bar, i) => (
                <div key={bar.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-zinc-800">{bar.name}</span>
                    <span className="font-bold text-zinc-500 tabular-nums">
                      {bar.note} · {bar.pct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-[4px] bg-zinc-100 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.85, delay: 0.12 + i * 0.08, ease: EASE }}
                      style={{ width: `${bar.pct}%`, transformOrigin: 'left' }}
                      className={`h-full rounded-[4px] ${bar.color}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* COLUMN 3 (4 cols — Staggered Editorial White-Space Corner + Organic Blob-Cut Family Photo!) */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.16, ease: EASE }}
            className="lg:col-span-4 lg:mt-24 flex flex-col gap-6"
          >
            {/* Organic Rounded Pebble-Cut Family Photo */}
            <div className="relative w-full max-w-[340px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 translate-x-2.5 translate-y-2.5 bg-emerald-200/65"
                style={{ borderRadius: '60% 40% 52% 48% / 44% 56% 44% 56%' }}
              />
              <div
                className="relative overflow-hidden bg-white shadow-[0_20px_42px_-18px_rgba(5,150,105,0.22)] ring-4 ring-white"
                style={{ borderRadius: '54% 46% 42% 58% / 46% 54% 46% 54%' }}
              >
                <img
                  src={familyStudioPhoto}
                  alt="Phụ huynh và học sinh cùng xem tiến độ học tập trên máy tính bảng"
                  loading="lazy"
                  width={1200}
                  height={800}
                  className="w-full aspect-[4/3] object-cover object-center block select-none"
                />
              </div>
            </div>

            {/* Open Pure-White Editorial Copy Breathing Directly on Canvas (Exactly like right column of reference!) */}
            <div className="pl-1">
              <div className="text-[11px] font-extrabold text-[#059669] tracking-[0.1em] uppercase mb-2">
                Gia đình đồng hành
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-zinc-950 leading-snug">
                Phụ huynh luôn nắm rõ tiến độ của con
              </h3>
              <p className="mt-2.5 text-sm text-zinc-600 leading-relaxed max-w-[38ch]">
                Thấy rõ số giờ học mỗi tuần, điểm thi thử tăng hay chững lại và nhận trao đổi kịp thời từ giáo viên phụ trách mà không cần hỏi dồn gây áp lực.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-[#059669]">
                <span className="w-5 h-[2px] bg-[#059669]" />
                <span>Minh bạch · Đồng hành nhẹ nhàng</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
