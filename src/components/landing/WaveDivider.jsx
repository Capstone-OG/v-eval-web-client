import React from 'react';

/**
 * Dải sóng SVG nối liền mạch giữa 2 section kế tiếp (tạo dòng chảy hữu cơ thay cho đường kẻ ngang cứng).
 * topColor: màu nền section phía trên
 * bottomColor: màu nền section phía dưới
 * accentColor: dải sóng phụ mờ tạo chiều sâu 2 tầng (tuỳ chọn)
 * variant: 'swell' | 'dip' | 'sweep' | 'reverse'
 */
export default function WaveDivider({
  topColor = '#FFFFFF',
  bottomColor = '#F4F8FF',
  accentColor = '#DBEAFE',
  variant = 'swell',
  heightClass = 'h-12 sm:h-16 lg:h-20'
}) {
  const paths = {
    swell: {
      back: 'M0,56 C240,18 520,104 820,58 C1080,18 1280,44 1440,66 L1440,120 L0,120 Z',
      front: 'M0,68 C260,110 560,22 880,62 C1140,94 1320,50 1440,38 L1440,120 L0,120 Z'
    },
    dip: {
      back: 'M0,38 C320,96 640,16 980,68 C1190,100 1340,62 1440,46 L1440,120 L0,120 Z',
      front: 'M0,26 C360,102 720,96 1080,46 C1260,22 1370,34 1440,52 L1440,120 L0,120 Z'
    },
    sweep: {
      back: 'M0,84 C340,22 720,14 1080,62 C1250,84 1360,72 1440,56 L1440,120 L0,120 Z',
      front: 'M0,96 C380,34 780,34 1140,78 C1280,94 1380,82 1440,70 L1440,120 L0,120 Z'
    },
    reverse: {
      back: 'M0,48 C280,8 620,96 960,54 C1180,26 1340,46 1440,74 L1440,120 L0,120 Z',
      front: 'M0,36 C320,74 660,106 1020,48 C1220,16 1350,32 1440,56 L1440,120 L0,120 Z'
    }
  };

  const shape = paths[variant] || paths.swell;

  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-hidden leading-none select-none -my-px"
      style={{ backgroundColor: topColor }}
    >
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className={`block w-full ${heightClass}`}
      >
        {accentColor && (
          <path d={shape.back} fill={accentColor} fillOpacity="0.65" />
        )}
        <path d={shape.front} fill={bottomColor} />
      </svg>
    </div>
  );
}
