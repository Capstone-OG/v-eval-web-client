import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TESTIMONIALS } from '../landingData';

const EASE = [0.22, 1, 0.36, 1];
const PAGE_SIZE = 3;

function ReviewCard({ item, muted = false }) {
  return (
    <article
      className={`relative rounded-[8px] border-2 bg-white p-5 flex flex-col justify-between gap-4 overflow-hidden transition-all duration-300 ${muted
        ? 'border-zinc-200/80 shadow-none'
        : 'border-zinc-200 hover:border-zinc-900 shadow-[0_14px_30px_-20px_rgba(15,23,42,0.16)] hover:-translate-y-0.5'
        }`}
    >
      <div className={`absolute top-0 inset-x-0 h-1 ${item.accentBar}`} />

      <div>
        <div className="flex items-center justify-between gap-2 mb-3 pt-0.5">
          <span className="text-xs tracking-[0.14em] text-amber-500 select-none" aria-label="Đánh giá 5 trên 5 sao">
            ★★★★★
          </span>
          <span className={`rounded-[5px] border px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${item.badgeCls}`}>
            {item.badge}
          </span>
        </div>

        <blockquote className="text-[13px] sm:text-sm text-zinc-800 leading-relaxed font-medium line-clamp-3">
          {item.quote}
        </blockquote>
      </div>

      <div className="pt-3 border-t border-zinc-100">
        <div className="text-xs sm:text-sm font-extrabold text-zinc-950 truncate">{item.name}</div>
        <div className="text-[11px] font-medium text-zinc-500 truncate">{item.role}</div>
      </div>
    </article>
  );
}

export default function TestimonialsSection() {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(TESTIMONIALS.length / PAGE_SIZE);
  const activeBatch = TESTIMONIALS.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const backgroundBatch = TESTIMONIALS.filter((t) => !activeBatch.includes(t)).slice(0, PAGE_SIZE);

  const goPrev = () => setPage((p) => (p - 1 + totalPages) % totalPages);
  const goNext = () => setPage((p) => (p + 1) % totalPages);

  return (
    <section id="danh-gia" className="relative bg-[#F4F8FF] py-16 lg:py-22 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 top-8 w-[300px] h-[220px] bg-gradient-to-tl from-orange-100/80 via-amber-50/70 to-sky-100/60"
        style={{ borderRadius: '46% 54% 62% 38% / 58% 40% 60% 42%' }}
      />

      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="max-w-xl"
          >
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#EA580C] mb-2.5">
              <span className="w-6 h-[2px] bg-[#EA580C]" />
              <span>CẢM NHẬN THỰC TẾ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.035em] leading-[1.15] text-zinc-950">
              Học sinh & phụ huynh <span className="italic font-semibold text-[#2563EB]">nói gì về V-Eval?</span>
            </h2>
          </motion.div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-bold text-zinc-500 mr-1 tabular-nums">
              Nhóm {page + 1}/{totalPages}
            </span>
            <button
              type="button"
              onClick={goPrev}
              className="h-9 px-3 rounded-[6px] border-2 border-zinc-200 hover:border-zinc-900 bg-white text-xs font-bold text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Trước
            </button>
            <button
              type="button"
              onClick={goNext}
              className="h-9 px-4 rounded-[6px] border-2 border-zinc-900 bg-zinc-950 hover:bg-[#2563EB] hover:border-[#2563EB] text-white text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
            >
              Xem thêm
            </button>
          </div>
        </div>

        {/* Active Compact Cards + Faded Background Depth Layers */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden xl:block pointer-events-none select-none absolute -left-56 top-4 w-[310px] opacity-35 blur-[1.5px] scale-[0.92] z-0"
          >
            <ReviewCard item={backgroundBatch[0] || TESTIMONIALS[3]} muted />
          </div>
          <div
            aria-hidden="true"
            className="hidden xl:block pointer-events-none select-none absolute -right-56 top-4 w-[310px] opacity-35 blur-[1.5px] scale-[0.92] z-0"
          >
            <ReviewCard item={backgroundBatch[2] || TESTIMONIALS[5]} muted />
          </div>

          <div className="relative z-20">
            <AnimatePresence mode="wait">
              <motion.div
                key={page}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="grid grid-cols-1 md:grid-cols-3 gap-5"
              >
                {activeBatch.map((item) => (
                  <ReviewCard key={item.id} item={item} />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          <div
            aria-hidden="true"
            className="relative z-10 -mt-5 pt-2 h-[96px] sm:h-[104px] overflow-hidden pointer-events-none select-none"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 px-2 sm:px-4 opacity-50 blur-[1.2px] scale-[0.97] origin-top">
              {backgroundBatch.map((item) => (
                <ReviewCard key={`bg-${item.id}`} item={item} muted />
              ))}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#F4F8FF]/10 via-[#F4F8FF]/78 to-[#F4F8FF] flex items-end justify-center pb-1">
              <span className="font-hand text-sm font-semibold text-zinc-500">
                và nhiều câu chuyện tiến bộ khác mỗi học kỳ...
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
