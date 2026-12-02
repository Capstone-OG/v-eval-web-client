import React from 'react';
import { motion } from 'framer-motion';
import { SYSTEM_PHILOSOPHY } from '../landingData';

const EASE = [0.22, 1, 0.36, 1];

export default function PhilosophySection() {
  return (
    <section
      id="cham-ngon"
      className="relative bg-white py-20 lg:py-28 overflow-hidden"
    >
      {/* Subtle Irregular Organic Cloud Accent on Outer White Canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-16 w-[320px] h-[250px] bg-sky-100/60"
        style={{ borderRadius: '64% 36% 52% 48% / 44% 58% 42% 56%' }}
      />

      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* Bold Half-Cloud / Sweeping Wave Split Manifesto Container — Strictly Non-Overlapping Columns */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: EASE }}
          className="relative rounded-[10px] border-2 border-zinc-900 bg-white overflow-hidden shadow-[10px_10px_0px_0px_rgba(37,99,235,0.16)]"
        >
          {/* Desktop Half-Cloud Sweeping Wave strictly bounded within x <= 575/1200 (47.9%) so right column text at >= 50% NEVER overlaps blue */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 620"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
          >
            <defs>
              <linearGradient id="vevalPhilosophyWave" x1="0%" y1="10%" x2="90%" y2="95%">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="50%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#3730A3" />
              </linearGradient>
            </defs>
            <path
              d="M 0,0 L 548,0 C 578,135 552,250 524,355 C 498,455 538,545 504,620 L 0,620 Z"
              fill="url(#vevalPhilosophyWave)"
            />
            <path
              d="M 0,0 L 568,0 C 598,140 572,258 544,365 C 518,465 556,550 526,620 L 504,620 C 538,545 498,455 524,355 C 552,250 578,135 548,0 Z"
              fill="#38BDF8"
              fillOpacity="0.26"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT HALF-WAVE (5 cols = 0..41.6%, 100% safely inside blue wave with generous right padding!) */}
            <div className="lg:col-span-5 bg-gradient-to-br from-[#0EA5E9] via-[#2563EB] to-[#3730A3] lg:bg-none p-8 sm:p-10 lg:py-12 lg:pl-12 lg:pr-10 text-white flex flex-col justify-between gap-8">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FDE047] mb-5">
                  <span className="w-6 h-[2px] bg-[#FDE047]" />
                  <span>CHÂM NGÔN & ĐỊNH HÌNH</span>
                </div>

                <div
                  aria-hidden="true"
                  className="text-5xl font-black leading-none text-[#FDE047]/80 select-none mb-2"
                >
                  “
                </div>

                <blockquote className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] leading-[1.2] text-white">
                  {SYSTEM_PHILOSOPHY.motto}
                </blockquote>

                <p className="mt-5 text-sm sm:text-[15px] text-sky-50/95 leading-relaxed">
                  {SYSTEM_PHILOSOPHY.positioning}
                </p>
              </div>

              <div className="pt-5 border-t border-white/25 flex flex-col gap-2">
                <span className="inline-flex items-center gap-2 self-start rounded-[6px] bg-white/15 border border-white/25 px-3 py-1.5 text-xs font-bold text-white">
                  <span className="w-2 h-2 rounded-[2px] bg-[#FDE047]" />
                  <span>Định hình hệ thống V-Eval</span>
                </span>
                <span className="text-xs font-semibold text-sky-100/90">
                  Học sinh · Phụ huynh · Giáo viên
                </span>
              </div>
            </div>

            {/* RIGHT PURE-WHITE STAGE (7 cols = 41.6%..100%, padded cleanly past the 47.9% wave edge!) */}
            <div className="lg:col-span-7 p-8 sm:p-10 lg:py-12 lg:pl-20 lg:pr-12 bg-white lg:bg-transparent flex flex-col justify-center">
              <div className="mb-6">
                <div className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#2563EB]">
                  Ba nguyên tắc cốt lõi
                </div>
                <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-zinc-950">
                  Điều tạo nên sự bền vững khi ôn thi cùng V-Eval
                </h2>
              </div>

              <div className="space-y-4">
                {SYSTEM_PHILOSOPHY.pillars.map((pillar, idx) => (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, x: 18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE }}
                    className="relative rounded-[8px] border-2 border-zinc-200 hover:border-zinc-900 bg-white pl-6 pr-5 py-4 transition-all duration-300 shadow-[0_8px_22px_-16px_rgba(15,23,42,0.16)] overflow-hidden"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 inset-y-0 w-1.5 ${pillar.line}`}
                    />
                    <h3 className="text-base font-extrabold text-zinc-950">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
