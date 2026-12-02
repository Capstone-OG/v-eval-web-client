import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { JOURNEY_STEPS } from '../landingData';

const EASE = [0.22, 1, 0.36, 1];

export default function JourneySection({ onStartAssessment }) {
  const [activeStep, setActiveStep] = useState(0);
  const stepRefs = useRef([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step-index'));
            if (!Number.isNaN(idx)) setActiveStep(idx);
          }
        });
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: 0.1 }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const currentStep = JOURNEY_STEPS[activeStep] || JOURNEY_STEPS[0];

  return (
    <section id="hanh-trinh" className="relative bg-[#F4F8FF] py-20 lg:py-28">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* LEFT STICKY INDEX (5 cols) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="inline-flex items-center gap-2 rounded-[6px] bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-extrabold text-[#1D4ED8] mb-5">
              <span>HÀNH TRÌNH 4 BƯỚC</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.035em] leading-[1.12] text-zinc-950">
              Từ ngày đầu tiên
              <br />
              đến <span className="italic font-semibold text-[#2563EB]">điểm số mơ ước.</span>
            </h2>

            <p className="mt-5 text-sm sm:text-base text-zinc-600 leading-relaxed max-w-[40ch]">
              Rõ ràng từng chặng một. Học sinh không bị ngợp, phụ huynh dễ dàng dõi theo.
            </p>

            {/* Monumental Live Colored Step Indicator */}
            <div className="hidden lg:flex items-center gap-5 mt-10 p-5 rounded-[8px] bg-white border-2 border-zinc-200 shadow-xs">
              <div
                className="text-5xl font-extrabold tracking-[-0.05em] tabular-nums leading-none transition-colors duration-300"
                style={{ color: currentStep.accent }}
              >
                {currentStep.num}
              </div>
              <div className="space-y-1 border-l border-zinc-200 pl-5">
                <div className="text-xs font-bold text-zinc-400">
                  Bước {activeStep + 1} / {JOURNEY_STEPS.length}
                </div>
                <div className="text-sm font-extrabold text-zinc-950 max-w-[26ch]">
                  {currentStep.title}
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={onStartAssessment}
                className="inline-flex items-center rounded-[8px] bg-zinc-950 hover:bg-[#2563EB] text-white px-6 py-3.5 text-sm font-extrabold whitespace-nowrap transition-all duration-300 active:scale-[0.98] shadow-[6px_6px_0px_0px_rgba(37,99,235,0.22)] cursor-pointer"
              >
                Bắt đầu từ bước 01
              </button>
            </div>
          </div>

          {/* RIGHT CRISP 8px STEP CARDS WITH COLOR ACCENT BARS (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {JOURNEY_STEPS.map((step, idx) => {
              const isActive = activeStep === idx;
              return (
                <motion.div
                  key={step.num}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step-index={idx}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.6, ease: EASE }}
                  style={{
                    borderColor: isActive ? step.accent : undefined,
                    boxShadow: isActive ? `8px 8px 0px 0px ${step.accent}24` : undefined
                  }}
                  className={`rounded-[8px] border-2 bg-white p-7 sm:p-8 transition-all duration-400 relative overflow-hidden ${
                    isActive ? '' : 'border-zinc-200'
                  }`}
                >
                  <div
                    className="absolute top-0 left-0 bottom-0 w-1.5"
                    style={{ backgroundColor: step.accent }}
                  />

                  <div className="pl-2">
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <span
                        className="text-2xl sm:text-3xl font-extrabold tracking-[-0.04em] tabular-nums"
                        style={{ color: step.accent }}
                      >
                        {step.num}
                      </span>
                      <span className={`rounded-[6px] border px-3 py-1 text-xs font-bold text-zinc-700 ${step.bgTint} ${step.borderTint}`}>
                        {step.tag}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-zinc-950 leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-[15px] text-zinc-600 leading-relaxed max-w-[54ch]">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
