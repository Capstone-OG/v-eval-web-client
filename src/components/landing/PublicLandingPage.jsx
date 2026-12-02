import React, { useEffect, useRef, useState } from 'react';
import PublicHeader from './PublicHeader';
import PublicFooter from './PublicFooter';
import WaveDivider from './WaveDivider';
import HeroSection from './sections/HeroSection';
import ContrastSection from './sections/ContrastSection';
import MethodBentoSection from './sections/MethodBentoSection';
import JourneySection from './sections/JourneySection';
import AudienceStageSection from './sections/AudienceStageSection';
import TestimonialsSection from './sections/TestimonialsSection';
import PhilosophySection from './sections/PhilosophySection';
import ClosingCtaSection from './sections/ClosingCtaSection';

const SECTION_IDS = [
  'hero',
  'khac-biet',
  'phuong-phap',
  'hanh-trinh',
  'danh-cho-ai',
  'danh-gia',
  'cham-ngon',
  'bat-dau'
];

export default function PublicLandingPage({
  currentUser,
  onOpenLogin,
  onOpenRegister,
  onOpenDiagnostic,
  onOpenDashboard
}) {
  const topSentinelRef = useRef(null);
  const [activeSection, setActiveSection] = useState('hero');
  const [isScrolled, setIsScrolled] = useState(false);

  // Đổi nền thanh điều hướng mượt bằng IntersectionObserver
  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsScrolled(!entry.isIntersecting);
      },
      { threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Scroll-spy chuẩn hiệu năng bằng IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target.id) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: 0.05 }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative min-h-[100dvh] bg-white text-zinc-950 font-sans selection:bg-[#2563EB]/15 selection:text-[#2563EB]">
      <div
        ref={topSentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-16"
      />

      <PublicHeader
        currentUser={currentUser}
        onOpenLogin={onOpenLogin}
        onOpenRegister={onOpenRegister}
        onOpenDashboard={onOpenDashboard}
        onOpenDiagnostic={onOpenDiagnostic}
        activeSection={activeSection}
        isScrolled={isScrolled}
      />

      <main>
        {/* Hero — Sóng chia nửa xanh lam & ảnh học tập thực tế trên nền trắng */}
        <HeroSection onStartAssessment={onOpenDiagnostic} />

        {/* Sóng chuyển tiếp nối mượt sang Hệ sinh thái học đúng cách */}
        <WaveDivider topColor="#FFFFFF" bottomColor="#FFFFFF" accentColor="#DCFCF2" variant="swell" />

        {/* Hệ sinh thái học đúng cách — nền sóng ngọc-bạc hà hữu cơ tự bo trắng mượt xuống phần dưới */}
        <ContrastSection />

        {/* Trải nghiệm học tập thực tế */}
        <MethodBentoSection />

        <WaveDivider topColor="#FFFFFF" bottomColor="#F4F8FF" accentColor="#DBEAFE" variant="sweep" />

        {/* Hành trình 4 bước cuộn ghim */}
        <JourneySection onStartAssessment={onOpenDiagnostic} />

        <WaveDivider topColor="#F4F8FF" bottomColor="#FCFDFE" accentColor="#D1FAE5" variant="reverse" />

        {/* Ba góc nhìn: Học sinh · Phụ huynh · Giáo viên (nền giấy ô li + trang vở kẻ ngang) */}
        <AudienceStageSection />

        <WaveDivider topColor="#FCFDFE" bottomColor="#F4F8FF" accentColor="#FFEDD5" variant="swell" />

        {/* Cảm nhận thực tế gọn + lớp thẻ mờ đằng sau & hai bên */}
        <TestimonialsSection />

        <WaveDivider topColor="#F4F8FF" bottomColor="#FFFFFF" accentColor="#DBEAFE" variant="dip" />

        {/* Châm ngôn & Định hình hệ thống V-Eval */}
        <PhilosophySection />

        <WaveDivider topColor="#FFFFFF" bottomColor="#FCFDFE" accentColor="#E0F2FE" variant="sweep" />

        {/* Lời mời đánh giá đầu vào & 2 cơ sở đào tạo (nền giấy ô li học sinh) */}
        <ClosingCtaSection
          onStartAssessment={onOpenDiagnostic}
          onOpenRegister={onOpenRegister || (() => onOpenLogin && onOpenLogin('register'))}
        />

        <WaveDivider topColor="#FCFDFE" bottomColor="#FFFFFF" accentColor="#DBEAFE" variant="reverse" heightClass="h-10 sm:h-12" />
      </main>

      <PublicFooter
        onOpenLogin={onOpenLogin}
        onOpenDiagnostic={onOpenDiagnostic}
      />
    </div>
  );
}
