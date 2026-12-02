import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import heroStudyPhoto from '../../../assets/landing_hero_study_photo.webp';

const EASE = [0.22, 1, 0.36, 1];

export default function HeroSection({ onStartAssessment }) {
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start']
  });

  const photoY = useTransform(scrollYProgress, [0, 1], [0, 26]);

  const scrollToMethod = () => {
    const el = document.getElementById('phuong-phap');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-[96dvh] flex items-center pt-24 pb-16 lg:pt-24 lg:pb-16 overflow-hidden bg-white"
    >
      {/* DESKTOP ORGANIC HALF-CLOUD / S-WAVE SPLIT */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
      >
        <defs>
          <linearGradient id="vevalHeroWave" x1="0%" y1="15%" x2="95%" y2="85%">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="52%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#3730A3" />
          </linearGradient>
        </defs>
        <path
          d="M 0,0 L 840,0 C 878,145 752,285 660,445 C 580,585 575,750 470,900 L 0,900 Z"
          fill="url(#vevalHeroWave)"
        />
        <path
          d="M 0,0 L 870,0 C 905,160 782,305 690,465 C 610,605 605,765 505,900 L 470,900 C 575,750 580,585 660,445 C 752,285 878,145 840,0 Z"
          fill="#38BDF8"
          fillOpacity="0.22"
        />
      </svg>

      {/* MOBILE / TABLET ORGANIC WAVE TOP BACKDROP */}
      <div
        aria-hidden="true"
        className="lg:hidden pointer-events-none absolute inset-x-0 top-0 h-[54%] bg-gradient-to-br from-[#0EA5E9] via-[#2563EB] to-[#3730A3] z-0"
        style={{ borderBottomLeftRadius: '38% 12%', borderBottomRightRadius: '62% 18%' }}
      />

      {/* Irregular Floating Amorphous Cloud Accents on Pure White Right Side */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute right-[2%] top-[12%] w-48 h-40 bg-teal-100/75 z-0"
        style={{ borderRadius: '26% 18% 30% 16% / 18% 28% 16% 26%' }}
      />
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute right-[32%] bottom-[10%] w-32 h-24 bg-sky-100/85 z-0"
        style={{ borderRadius: '20% 30% 18% 28% / 26% 16% 28% 18%' }}
      />

      <div className="relative z-10 w-full max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* LEFT EDITORIAL COLUMN OVER THE BLUE WAVE (6 cols) */}
          <div className="lg:col-span-6 flex flex-col items-start text-white">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="inline-flex items-center gap-2 rounded-[6px] bg-white/15 border border-white/25 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase text-white mb-6"
            >
              <span className="w-2 h-2 rounded-[2px] bg-[#FACC15]" />
              <span>Luyện thi Đánh giá năng lực ĐHQG TP.HCM</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: EASE }}
              className="text-4xl sm:text-5xl lg:text-[3.55rem] xl:text-[4rem] font-extrabold tracking-[-0.035em] leading-[1.12] text-white pb-1"
            >
              Ôn Đánh giá năng lực
              <br />
              <span className="italic font-semibold text-[#FDE047]">đúng chỗ hổng,</span>{' '}
              vững điểm số.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.16, ease: EASE }}
              className="mt-5 text-base sm:text-lg text-sky-50/95 leading-relaxed max-w-[42ch] font-normal"
            >
              Biết rõ học sinh đang yếu phần nào sau 45 phút, tự động xếp lộ trình riêng và đồng hành sát sao đến ngày thi.
            </motion.p>

            {/* Crisp Sharp-Edged (rounded-[8px]) Contrasting Text-Only CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.24, ease: EASE }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={onStartAssessment}
                className="inline-flex items-center rounded-[8px] bg-zinc-950 hover:bg-zinc-900 text-white px-7 py-3.5 text-sm font-extrabold whitespace-nowrap transition-all duration-300 active:scale-[0.98] shadow-[6px_6px_0px_0px_rgba(9,9,11,0.28)] cursor-pointer"
              >
                Đánh giá năng lực
              </button>

              <button
                type="button"
                onClick={scrollToMethod}
                className="inline-flex items-center rounded-[8px] bg-white/15 hover:bg-white/25 border border-white/40 text-white px-6 py-3.5 text-sm font-bold whitespace-nowrap transition-all duration-300 active:scale-[0.98] cursor-pointer"
              >
                Xem cách học
              </button>
            </motion.div>
          </div>

          {/* RIGHT PURE-WHITE STAGE — Square-Leaning Organic Cloud-Bubble Photo Cutout (Gần vuông, bong bóng bất đối xứng, không tròn quá) */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
            className="lg:col-span-6 flex flex-col items-center lg:items-end lg:pl-12"
          >
            <motion.div style={{ y: photoY }} className="relative w-full max-w-[550px]">
              {/* Offset Square-Cloud Silhouette Behind Photo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 translate-x-4 translate-y-4 bg-gradient-to-tr from-[#2DD4BF]/35 via-[#38BDF8]/30 to-[#2563EB]/25"
                style={{ borderRadius: '18% 12% 22% 14% / 14% 22% 14% 20%' }}
              />
              {/* Square-Leaning Organic Bubble Photo Frame (clearly wide & near-square, gently asymmetric organic corners) */}
              <div
                className="relative overflow-hidden bg-white shadow-[0_24px_52px_-18px_rgba(15,23,42,0.22)] ring-4 ring-white"
                style={{ borderRadius: '14% 22% 13% 20% / 18% 13% 22% 14%' }}
              >
                <img
                  src={heroStudyPhoto}
                  alt="Học sinh lớp 12 tập trung ghi chép bài học bên bàn học đầy nắng cùng V-Eval"
                  width={1080}
                  height={806}
                  fetchPriority="high"
                  className="w-full aspect-[4/3] object-cover object-center select-none block"
                />
              </div>

              {/* Subtle Vietnamese Handwritten Margin Note Beneath Photo */}
              <p className="font-hand text-sm sm:text-[15px] text-zinc-500 mt-5 text-right pr-2 rotate-[-0.8deg] select-none">
                “Mỗi ngày một chặng nhỏ, vững tâm bước vào phòng thi.”
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
