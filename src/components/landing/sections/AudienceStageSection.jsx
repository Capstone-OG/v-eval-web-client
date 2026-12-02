import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AUDIENCE_TABS } from '../landingData';

const EASE = [0.22, 1, 0.36, 1];

export default function AudienceStageSection() {
  const [activeId, setActiveId] = useState(AUDIENCE_TABS[0].id);
  const activeTab = AUDIENCE_TABS.find((t) => t.id === activeId) || AUDIENCE_TABS[0];

  return (
    <section id="danh-cho-ai" className="relative veval-paper-grid py-20 lg:py-28 overflow-hidden">
      {/* Irregular Organic Cloud Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-20 w-[360px] h-[290px] bg-gradient-to-tr from-sky-100/75 to-emerald-100/60"
        style={{ borderRadius: '58% 42% 38% 62% / 48% 58% 42% 52%' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-14 w-[320px] h-[250px] bg-gradient-to-tl from-orange-100/65 to-sky-100/55"
        style={{ borderRadius: '44% 56% 62% 38% / 52% 42% 58% 48%' }}
      />

      <div className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#059669] mb-3">
            <span className="w-6 h-[2px] bg-[#059669]" />
            <span>DÀNH CHO AI</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.035em] leading-[1.12] text-zinc-950">
            Thiết kế cho cả <span className="italic font-semibold text-[#2563EB]">ba góc nhìn</span>
          </h2>

          {/* Crisp 8px Tab Switcher */}
          <div className="mt-8 inline-flex flex-wrap justify-center gap-1.5 rounded-[8px] bg-zinc-100 p-1.5 border border-zinc-200">
            {AUDIENCE_TABS.map((tab) => {
              const selected = tab.id === activeId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveId(tab.id)}
                  style={selected ? { backgroundColor: tab.accent } : undefined}
                  className={`rounded-[6px] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all duration-300 cursor-pointer ${selected
                    ? 'text-white shadow-xs'
                    : 'text-zinc-700 hover:text-zinc-950 hover:bg-white'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Sharp 10px Color-Framed Notebook-Sheet Stage */}
        <div
          className="rounded-[10px] border-2 veval-paper-lined pl-14 sm:pl-16 pr-7 sm:pr-10 lg:pr-14 py-8 sm:py-10 lg:py-12 max-w-5xl mx-auto transition-all duration-400 relative"
          style={{
            borderColor: activeTab.accent,
            boxShadow: `10px 10px 0px 0px ${activeTab.accent}22`
          }}
        >
          {/* Masking Tape Accent at Top */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-28 h-6 bg-amber-200/80 border border-amber-300/70 rotate-[1.2deg] rounded-[2px]"
          />
          <div
            className="absolute top-0 inset-x-0 h-1.5 rounded-t-[8px] transition-colors duration-300"
            style={{ backgroundColor: activeTab.accent }}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
            >
              <div className="lg:col-span-5 lg:border-r lg:border-zinc-200 lg:pr-10">
                <div
                  className="text-5xl sm:text-6xl font-extrabold tracking-[-0.045em] leading-none"
                  style={{ color: activeTab.accent }}
                >
                  {activeTab.statValue}
                </div>
                <p className="mt-3 text-sm font-semibold text-zinc-600 leading-relaxed max-w-[28ch]">
                  {activeTab.statLabel}
                </p>
              </div>

              <div className="lg:col-span-7">
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-zinc-950 leading-tight">
                  {activeTab.headline}
                </h3>
                <p className="mt-3 text-sm sm:text-base text-zinc-600 leading-relaxed">
                  {activeTab.summary}
                </p>

                <ul className="mt-7 space-y-3.5">
                  {activeTab.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm sm:text-[15px] text-zinc-800 leading-relaxed font-medium">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-[2px] mt-2 shrink-0"
                        style={{ backgroundColor: activeTab.accent }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
