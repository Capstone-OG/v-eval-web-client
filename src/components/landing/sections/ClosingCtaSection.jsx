import React from 'react';
import { motion } from 'framer-motion';
import { CAMPUSES } from '../landingData';

const EASE = [0.22, 1, 0.36, 1];
const CAMPUS_ACCENTS = [
  { bar: 'bg-[#0284C7]', badge: 'bg-sky-50 text-[#0369A1] border-sky-200' },
  { bar: 'bg-[#059669]', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
];

export default function ClosingCtaSection({ onStartAssessment, onOpenRegister }) {
  return (
    <section id="bat-dau" className="relative veval-paper-grid py-20 lg:py-28 overflow-hidden">
      {/* Soft Pastel Clouds Blending Gently Over Student Squared-Paper Canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-12 w-[340px] h-[260px] bg-gradient-to-br from-sky-100/70 to-teal-100/50"
        style={{ borderRadius: '60% 40% 48% 52% / 48% 58% 42% 52%' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-12 w-[360px] h-[270px] bg-gradient-to-tl from-orange-100/65 to-sky-100/55"
        style={{ borderRadius: '44% 56% 62% 38% / 52% 40% 60% 48%' }}
      />

      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: EASE }}
          className="relative rounded-[10px] border-2 border-zinc-900 bg-white px-6 py-14 sm:px-12 sm:py-20 lg:px-16 lg:py-20 text-center overflow-hidden shadow-[10px_10px_0px_0px_rgba(234,88,12,0.16)]"
        >
          <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#EA580C]" />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-12 -bottom-14 w-56 h-44 bg-sky-100/85"
            style={{ borderRadius: '62% 38% 46% 54% / 58% 42% 58% 42%' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 w-52 h-40 bg-orange-100/75"
            style={{ borderRadius: '44% 56% 64% 36% / 52% 42% 58% 48%' }}
          />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#2563EB] mb-4">
              <span className="w-6 h-[2px] bg-[#2563EB]" />
              <span>BẮT ĐẦU NGAY HÔM NAY</span>
              <span className="w-6 h-[2px] bg-[#2563EB]" />
            </div>

            <h2 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.04em] leading-[1.12] text-zinc-950 max-w-4xl mx-auto pb-1">
              45 phút hôm nay để biết rõ
              <br />
              <span className="italic font-semibold text-[#2563EB]">con đường ngắn nhất</span> tới ngày thi.
            </h2>

            <p className="mt-5 text-base sm:text-lg text-zinc-600 leading-relaxed max-w-[48ch] mx-auto">
              Làm bài đánh giá đầu vào ngay trên trình duyệt, nhận ngay kết quả phân tích từng môn và lộ trình ôn luyện phù hợp.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onStartAssessment}
                className="inline-flex items-center rounded-[8px] bg-[#2563EB] hover:bg-zinc-950 text-white px-7 py-4 text-sm font-extrabold whitespace-nowrap transition-colors duration-300 active:scale-[0.98] shadow-[6px_6px_0px_0px_rgba(9,9,11,0.9)] cursor-pointer"
              >
                Đánh giá năng lực
              </button>

              {onOpenRegister && (
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex items-center rounded-[8px] border-2 border-zinc-900 bg-white hover:bg-zinc-100 px-6 py-4 text-sm font-extrabold text-zinc-900 whitespace-nowrap transition-colors duration-300 active:scale-[0.98] cursor-pointer"
                >
                  Tạo tài khoản miễn phí
                </button>
              )}
            </div>
            <p className="font-hand text-sm sm:text-base font-semibold text-zinc-500 mt-6">
              Không cần ôn trước · Nhận ngay kết quả phân tích từng môn
            </p>
          </div>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {CAMPUSES.map((campus, idx) => {
            const accent = CAMPUS_ACCENTS[idx % CAMPUS_ACCENTS.length];
            return (
              <div
                key={campus.code}
                className="relative rounded-[8px] border-2 border-zinc-200 hover:border-zinc-900 bg-white pl-7 pr-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_12px_28px_-18px_rgba(15,23,42,0.14)] transition-colors duration-300 overflow-hidden"
              >
                <span aria-hidden="true" className={`absolute left-0 inset-y-0 w-1.5 ${accent.bar}`} />

                <div className="space-y-1.5">
                  <span className={`inline-block rounded-[5px] border px-2 py-0.5 text-[11px] font-extrabold ${accent.badge}`}>
                    {campus.code}
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">
                    {campus.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600">
                    {campus.address}
                  </p>
                </div>

                <div className="rounded-[6px] bg-slate-50 border border-zinc-200 px-3.5 py-2 text-xs font-extrabold text-zinc-900 whitespace-nowrap self-start sm:self-center shrink-0 tabular-nums">
                  ĐT: {campus.phone}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
