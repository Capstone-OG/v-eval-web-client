import React from 'react';
import { motion } from 'framer-motion';
import { CONTRAST_ITEMS, ECOSYSTEM_PILLARS } from '../landingData';

const EASE = [0.22, 1, 0.36, 1];

export default function ContrastSection() {
  return (
    <section id="khac-biet" className="relative veval-paper-grid py-20 lg:py-28 overflow-hidden">
      {/* ORGANIC MINT & EMERALD-TEAL CORNER WAVES OVER STUDENT SQUARED-PAPER CANVAS */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 820"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      >
        <defs>
          <linearGradient id="vevalEcoCornerWave" x1="15%" y1="95%" x2="95%" y2="10%">
            <stop offset="0%" stopColor="#3B6291" />
            <stop offset="40%" stopColor="#0D9488" />
            <stop offset="76%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#6EE7B7" />
          </linearGradient>
        </defs>

        {/* Soft translucent mint mist hugging top-left corner so student paper grid still shows subtly through */}
        <path
          d="M 0,0 L 360,0 C 275,140 295,295 405,435 C 505,565 620,655 775,645 C 885,638 945,715 995,820 L 0,820 Z"
          fill="#CCFBF1"
          fillOpacity="0.42"
        />
        {/* Sweeping vibrant emerald-teal bottom-right corner wave */}
        <path
          d="M 560,820 C 665,735 735,630 865,565 C 1010,492 1110,410 1215,305 C 1295,222 1372,185 1440,208 L 1440,820 Z"
          fill="url(#vevalEcoCornerWave)"
          fillOpacity="0.82"
        />
        {/* Seamless pure-white bottom wave carve flowing into Method section below */}
        <path
          d="M 0,782 C 360,746 740,816 1120,774 C 1275,756 1375,766 1440,782 L 1440,820 L 0,820 Z"
          fill="#FFFFFF"
        />
      </svg>

      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Crisp Editorial Heading + Vietnamese Handwritten Highlight Note */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: EASE }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-12"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0D9488] mb-2.5">
              <span className="w-6 h-[2px] bg-[#0D9488]" />
              <span>HỆ SINH THÁI HỌC ĐÚNG CÁCH</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.035em] leading-[1.12] text-zinc-950">
              Ít lan man hơn,{' '}
              <span className="relative inline-block italic font-semibold text-[#0F766E]">
                vững nền mỗi tuần
                {/* Hand-drawn pen highlighter underline */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 14"
                  className="absolute -bottom-2 left-0 w-full h-3 text-[#FDE047]"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 4,10 C 62,3 148,4 216,9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
          </div>

          <p className="font-hand text-base sm:text-lg font-semibold text-[#0F766E] rotate-[-1.2deg] self-start lg:self-end">
            ~ Góc ghi chú học tập gọn gàng cho học sinh lớp 12 ~
          </p>
        </motion.div>

        {/* AIRY 2-PART NOTEBOOK SHEET LAYOUT (Cut >60% words, super scannable!) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT (7 cols): Authentic Lined Vietnamese Student Notebook Page with 6 Concise Study Notes */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="lg:col-span-7 relative rounded-[10px] border-2 border-zinc-900 veval-paper-lined pl-14 sm:pl-16 pr-6 sm:pr-9 py-8 sm:py-10 shadow-[10px_10px_0px_0px_rgba(13,148,136,0.18)]"
          >
            {/* Subtle Masking Tape Accent at Top Center */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-28 h-6 bg-amber-200/80 border border-amber-300/70 rotate-[-1.5deg] rounded-[2px]"
            />

            {/* Notebook Punched Holes Along Left Margin */}
            <div aria-hidden="true" className="pointer-events-none absolute left-3.5 inset-y-8 flex flex-col justify-between">
              {[0, 1, 2, 3, 4].map((dot) => (
                <span key={dot} className="w-3 h-3 rounded-full bg-slate-100 border border-zinc-300/90" />
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 mb-6 pb-3 border-b border-blue-100">
              <span className="font-hand text-lg sm:text-xl font-bold text-[#1D4ED8]">
                6 điểm tựa học cùng V-Eval
              </span>
              <span className="font-hand text-xs sm:text-sm font-semibold text-zinc-500">
                Gọn · Đúng chỗ yếu
              </span>
            </div>

            {/* Clean 2x3 Short Handwritten-Style Study Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-6">
              {ECOSYSTEM_PILLARS.map((item) => (
                <div key={item.title} className="relative pl-4">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1 w-1 rounded-[2px]"
                    style={{ backgroundColor: item.accent }}
                  />
                  <h3 className="text-[15px] sm:text-base font-extrabold text-zinc-950 leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-[13px] text-zinc-600 leading-relaxed">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* RIGHT (5 cols): 2 Taped Comparison Sticky Sheets (Ultra-Short Contrast!) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Sheet 1: Old Way — Soft Tilted Muted Paper Note */}
            <motion.div
              initial={{ opacity: 0, x: 18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="relative rounded-[8px] border-2 border-zinc-300 bg-zinc-50/95 p-6 lg:-rotate-1 hover:rotate-0 transition-transform duration-300 shadow-[0_14px_28px_-18px_rgba(15,23,42,0.14)]"
            >
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <span className="rounded-[5px] bg-zinc-200/80 px-2.5 py-0.5 text-xs font-extrabold text-zinc-700">
                  {CONTRAST_ITEMS.old.badge}
                </span>
                <span className="font-hand text-xs font-semibold text-zinc-400">
                  dễ mất thời gian
                </span>
              </div>
              <ul className="space-y-2.5">
                {CONTRAST_ITEMS.old.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5 text-sm text-zinc-500 line-through decoration-zinc-400/70">
                    <span aria-hidden="true" className="text-zinc-400 font-bold no-underline">—</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Sheet 2: V-Eval Way — Crisp Highlighted Taped Study Note */}
            <motion.div
              initial={{ opacity: 0, x: 18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
              className="relative rounded-[8px] border-2 border-zinc-900 bg-white p-6 sm:p-7 lg:rotate-1 hover:rotate-0 transition-transform duration-300 shadow-[8px_8px_0px_0px_rgba(37,99,235,0.2)]"
            >
              {/* Translucent Sky Masking Tape on Corner */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 right-8 w-20 h-5 bg-sky-200/85 border border-sky-300/70 rotate-[3deg] rounded-[2px]"
              />

              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-2 rounded-[5px] bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-extrabold text-[#1D4ED8]">
                  <span className="w-2 h-2 rounded-[2px] bg-[#2563EB]" />
                  <span>{CONTRAST_ITEMS.veval.badge}</span>
                </span>
                <span className="font-hand text-sm font-bold text-[#059669]">
                  Đúng trọng tâm!
                </span>
              </div>

              <ul className="space-y-3">
                {CONTRAST_ITEMS.veval.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-3 text-sm sm:text-[15px] font-bold text-zinc-900 leading-snug">
                    <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-[#2563EB] mt-1.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
