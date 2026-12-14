import React from 'react';

/**
 * Hand-drawn 2B graphite pencil SVG stationery elements for the Student Study Desk.
 * Pure decorative craft — every SVG carries aria-hidden="true".
 */

export function Pencil2BDoodle({ className = 'w-28 h-8' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 148 36"
      fill="none"
      className={className}
    >
      {/* Soft blush eraser */}
      <path
        d="M8 10.5C5.2 10.5 3.5 12.6 3.5 15.5V20.5C3.5 23.4 5.2 25.5 8 25.5H19V10.5H8Z"
        fill="#F2A9B1"
        stroke="#6B645A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Metal ferrule */}
      <rect
        x="19"
        y="10.2"
        width="10"
        height="15.6"
        fill="#DCE0E4"
        stroke="#6B645A"
        strokeWidth="1.6"
      />
      <path d="M22.5 10.5V25.5M25.5 10.5V25.5" stroke="#6B645A" strokeWidth="1" />
      {/* Warm honey-yellow 2B wood shaft */}
      <path
        d="M29 10.2H112L115 18L112 25.8H29V10.2Z"
        fill="#F6D574"
        stroke="#6B645A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M29 15.3H112.5" stroke="#6B645A" strokeWidth="1.1" strokeOpacity="0.4" />
      <path d="M29 20.8H112.5" stroke="#6B645A" strokeWidth="1.1" strokeOpacity="0.4" />
      {/* 2B stamp */}
      <text
        x="52"
        y="19.8"
        fill="#595248"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        2B
      </text>
      {/* Sharpened wood cone */}
      <path
        d="M112 10.2L139 18L112 25.8C114 23 114 20.5 112 18C114 15.5 114 13 112 10.2Z"
        fill="#F4E2C5"
        stroke="#6B645A"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Graphite tip */}
      <path d="M130 15.4L139 18L130 20.6Z" fill="#595248" />
      {/* Delicate graphite trail */}
      <path
        d="M141 19C143 17.5 145 20 146.5 18.5"
        stroke="#7D756A"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2 2.5"
      />
    </svg>
  );
}

export function PaperclipDoodle({ className = 'w-6 h-11' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 52"
      fill="none"
      className={className}
    >
      <path
        d="M18.5 14V37C18.5 41.2 15.1 44.5 11 44.5C6.9 44.5 3.5 41.2 3.5 37V11.5C3.5 6.8 7.3 3 12 3C16.7 3 20.5 6.8 20.5 11.5V35.5C20.5 38.3 18.3 40.5 15.5 40.5C12.7 40.5 10.5 38.3 10.5 35.5V15.5"
        stroke="#7A7266"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M17.5 14V37C17.5 40.2 14.8 43 11.3 43C7.9 43 5 40.2 5 37V11.5C5 7.7 8.1 4.5 12 4.5"
        stroke="#B8B0A2"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WashiTape({ tone = 'cream', className = 'w-20 h-5' }) {
  const fills = {
    cream: { bg: 'rgba(250, 224, 138, 0.85)', stripe: 'rgba(196, 152, 48, 0.28)', border: '#C9A54A' },
    mint: { bg: 'rgba(176, 224, 196, 0.85)', stripe: 'rgba(53, 122, 90, 0.24)', border: '#6EB08E' },
    peach: { bg: 'rgba(247, 198, 178, 0.85)', stripe: 'rgba(196, 90, 76, 0.24)', border: '#D68976' },
    blue: { bg: 'rgba(179, 214, 244, 0.85)', stripe: 'rgba(47, 111, 168, 0.24)', border: '#6EA3D2' }
  };
  const palette = fills[tone] || fills.cream;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 24"
      fill="none"
      className={className}
    >
      <path
        d="M4 2L92 1.5L95 7L92.5 12L95 17.5L92 22.5L4.5 22L1.5 17L4 12L1.5 7L4 2Z"
        fill={palette.bg}
        stroke={palette.border}
        strokeWidth="1.2"
        strokeOpacity="0.65"
        strokeLinejoin="round"
      />
      <path
        d="M14 2L8 22M26 2L20 22M38 2L32 22M50 2L44 22M62 2L56 22M74 2L68 22M86 2L80 22"
        stroke={palette.stripe}
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function RedPenCircle({ className = 'w-full h-full' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 130 64"
      fill="none"
      preserveAspectRatio="none"
      className={className}
    >
      <path
        d="M18 14C42 4 102 3 118 20C132 35 112 57 68 58C26 59 5 46 8 28C11 12 46 7 82 9"
        stroke="#C95A4B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
    </svg>
  );
}

export function PencilSquiggle({ color = '#7C9A89', className = 'w-36 h-3' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 14"
      fill="none"
      preserveAspectRatio="none"
      className={className}
    >
      <path
        d="M2 8.5C24 4.5 46 11.5 72 6.5C98 2.5 124 10.5 158 5.5"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d="M10 11.5C45 8.5 92 12 148 9"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.38"
      />
    </svg>
  );
}

export function NotebookBinderHoles({ count = 3, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`hidden sm:flex flex-col justify-between items-center pointer-events-none select-none ${className}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <span
          key={idx}
          className="w-3.5 h-3.5 rounded-full bg-[#FEFCF5] border-[1.5px] border-[#A39A8B] shadow-[inset_1px_1px_0_rgba(110,102,90,0.2)]"
        />
      ))}
    </div>
  );
}

export function SpiralWireHooks({ count = 5, className = '' }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-around px-4 ${className}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex flex-col items-center">
          <span className="w-2.5 h-4.5 -mt-2.5 rounded-full border-2 border-[#7A7266] bg-[#FEFCF5]" />
          <span className="w-2.5 h-2.5 -mt-1.5 rounded-full bg-[#FEFCF5] border-[1.5px] border-[#7A7266]" />
        </div>
      ))}
    </div>
  );
}

export function PencilArrowDoodle({ className = 'w-12 h-7' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 60 32"
      fill="none"
      className={className}
    >
      <path
        d="M4 22C16 10 34 10 52 17"
        stroke="#7A7266"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M45 10.5L53.5 17.5L43.5 21.5"
        stroke="#7A7266"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChalkStarDoodle({ color = '#F6E6A0', className = 'w-5 h-5' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M12 2.5L14.5 8.8L21.2 9.4L16 13.7L17.6 20.5L12 16.8L6.4 20.5L8 13.7L2.8 9.4L9.5 8.8L12 2.5Z"
        fill={color}
        stroke="#7A7266"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Interactive A / B / C / D option badge with animated hand-drawn red ballpoint pen circle
 * when selected (or botanical green / red cross when graded).
 */
export function AnswerLetterCircle({
  letter,
  state = 'idle',
  size = 'md',
  className = ''
}) {
  const isSelected = state === 'selected';
  const isCorrect = state === 'correct';
  const isWrong = state === 'wrong';
  const isMissed = state === 'missed';
  const showCircle = isSelected || isCorrect || isWrong;

  const sizeClass =
    size === 'sm'
      ? 'w-7 h-7 text-xs'
      : size === 'lg'
        ? 'w-9 h-9 text-sm'
        : 'w-8 h-8 text-[13px]';

  const circleColor = isCorrect ? '#2A7A54' : '#D1342A';

  const badgeTone = isSelected
    ? 'border-[#F0C6BC] bg-[#FFF8F6] text-[#B92E26] font-extrabold'
    : isCorrect
      ? 'border-[#96CBB0] bg-[#ECF6F0] text-[#226143] font-extrabold'
      : isWrong
        ? 'border-[#E8B1A8] bg-[#FFF2EF] text-[#B92E26] font-extrabold'
        : isMissed
          ? 'border-dashed border-[#69A889] bg-[#F3FAF6] text-[#286649] font-extrabold'
          : 'border-[#CFC7B7] bg-white text-[#4A433A] font-bold group-hover:border-[#A89F8E] group-hover:bg-[#FFFDF7]';

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
    >
      <span
        className={`w-full h-full rounded-full border flex items-center justify-center leading-none transition-colors duration-150 ${badgeTone}`}
      >
        {letter}
      </span>

      {showCircle && (
        <svg
          key={`${letter}-${state}`}
          aria-hidden="true"
          viewBox="0 0 44 44"
          fill="none"
          className="pointer-events-none absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] overflow-visible"
        >
          <path
            d="M 28.5 6.4 C 16.8 3.6, 5.8 11.2, 5.2 22.2 C 4.6 33.4, 14.2 39.8, 24.8 38.8 C 35.4 37.8, 40.6 28.6, 38.8 17.8 C 37.0 8.2, 27.6 4.4, 17.4 7.8"
            pathLength="100"
            stroke={circleColor}
            strokeWidth="2.55"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="student-pen-circle-path"
          />
          {isWrong && (
            <path
              d="M 11 33 L 33 11"
              pathLength="50"
              stroke="#D1342A"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeOpacity="0.82"
              className="student-pen-cross-path"
            />
          )}
        </svg>
      )}
    </span>
  );
}
