import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BrandLogo from '../common/BrandLogo';
import { authService } from '../../services/authService';
import { NAV_LINKS } from './landingData';

const EASE = [0.22, 1, 0.36, 1];

export default function PublicHeader({
  currentUser,
  onOpenLogin,
  onOpenRegister,
  onOpenDashboard,
  onOpenDiagnostic,
  activeSection = 'hero',
  isScrolled = false
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollToSection = (e, id) => {
    e.preventDefault();
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 82;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const isLoggedIn = Boolean(currentUser && authService.isAuthenticated());
  const overWave = !isScrolled && !mobileOpen;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 h-[72px] transition-all duration-300 ${
          overWave
            ? 'bg-transparent'
            : 'bg-white/95 backdrop-blur-lg border-b border-zinc-200/90 shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)]'
        }`}
      >
        <div className="max-w-[1380px] mx-auto h-full px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-4">
          <a
            href="#hero"
            onClick={(e) => scrollToSection(e, 'hero')}
            className="flex items-center shrink-0"
            aria-label="V-Eval Trang chủ"
          >
            <BrandLogo className="w-28 sm:w-32" inverted={overWave} />
          </a>

          <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-1 lg:mr-auto lg:ml-8 xl:ml-12">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => scrollToSection(e, item.id)}
                  className={`px-3.5 py-2 rounded-[6px] text-xs font-bold whitespace-nowrap transition-all duration-250 ${
                    overWave
                      ? isActive
                        ? 'bg-white/20 text-white'
                        : 'text-white/90 hover:text-white hover:bg-white/15'
                      : isActive
                        ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200/80'
                        : 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center rounded-[8px] bg-zinc-950 hover:bg-[#2563EB] text-white px-4 py-2.5 text-xs font-extrabold whitespace-nowrap transition-colors duration-300 active:scale-[0.98] cursor-pointer"
              >
                Vào góc học tập
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLogin && onOpenLogin('login')}
                  className={`hidden sm:inline-flex items-center rounded-[8px] px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    overWave
                      ? 'text-white lg:text-zinc-800 hover:bg-white/15 lg:hover:bg-zinc-100'
                      : 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100'
                  }`}
                >
                  Đăng nhập
                </button>

                <button
                  type="button"
                  onClick={onOpenDiagnostic}
                  className="hidden sm:inline-flex items-center rounded-[8px] bg-zinc-950 hover:bg-[#2563EB] text-white px-4 py-2.5 text-xs font-extrabold whitespace-nowrap transition-colors duration-300 active:scale-[0.98] cursor-pointer shadow-xs"
                >
                  Đánh giá năng lực
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Đóng trình đơn' : 'Mở trình đơn'}
              aria-expanded={mobileOpen}
              className={`lg:hidden relative w-10 h-10 rounded-[8px] flex items-center justify-center cursor-pointer transition-colors ${
                overWave ? 'bg-white/20 border border-white/30' : 'bg-zinc-100 border border-zinc-200'
              }`}
            >
              <span
                className={`absolute w-4 h-[2px] rounded-full transition-transform duration-300 ${
                  overWave ? 'bg-white' : 'bg-zinc-900'
                } ${mobileOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'}`}
              />
              <span
                className={`absolute w-4 h-[2px] rounded-full transition-transform duration-300 ${
                  overWave ? 'bg-white' : 'bg-zinc-900'
                } ${mobileOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'}`}
              />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="fixed inset-0 z-30 bg-white pt-24 pb-10 px-6 flex flex-col justify-between lg:hidden"
          >
            <nav className="flex flex-col gap-2">
              {NAV_LINKS.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => scrollToSection(e, item.id)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.04 + idx * 0.05, ease: EASE }}
                  className="py-3.5 border-b border-zinc-200 text-xl font-extrabold text-zinc-950 hover:text-[#2563EB] flex items-center justify-between"
                >
                  <span>{item.label}</span>
                </motion.a>
              ))}
            </nav>

            <div className="flex flex-col gap-3">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenDashboard && onOpenDashboard();
                  }}
                  className="w-full rounded-[8px] bg-zinc-950 text-white py-3.5 text-sm font-extrabold cursor-pointer"
                >
                  Vào góc học tập
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenDiagnostic && onOpenDiagnostic();
                    }}
                    className="w-full rounded-[8px] bg-[#2563EB] text-white py-3.5 text-sm font-extrabold cursor-pointer"
                  >
                    Đánh giá năng lực
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenLogin && onOpenLogin('login');
                      }}
                      className="rounded-[8px] border-2 border-zinc-300 py-3 text-sm font-bold text-zinc-900 cursor-pointer"
                    >
                      Đăng nhập
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenRegister ? onOpenRegister() : onOpenLogin && onOpenLogin('register');
                      }}
                      className="rounded-[8px] border-2 border-zinc-300 py-3 text-sm font-bold text-zinc-900 cursor-pointer"
                    >
                      Tạo tài khoản
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
