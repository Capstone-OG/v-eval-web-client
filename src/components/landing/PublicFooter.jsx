import React from 'react';
import BrandLogo from '../common/BrandLogo';
import { CAMPUSES, NAV_LINKS } from './landingData';

export default function PublicFooter({ onOpenLogin, onOpenDiagnostic }) {
  return (
    <footer className="bg-white text-zinc-600">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-zinc-200/80">
          {/* Column 1: Brand & Plain Vietnamese Mission (5 cols) */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo className="w-32" />
            <p className="text-sm text-zinc-600 leading-relaxed max-w-[38ch]">
              Nền tảng ôn luyện Đánh giá năng lực ĐHQG TP.HCM giúp học sinh học đúng điểm yếu và giúp phụ huynh theo sát tiến độ mỗi tuần.
            </p>
            <div className="text-xs font-semibold text-zinc-700 pt-1">
              Email: <span className="text-[#1D4ED8] font-bold">contact@veval.edu.vn</span>
            </div>
          </div>

          {/* Column 2: Quick Navigation (3 cols) */}
          <div className="md:col-span-3 space-y-3.5">
            <h4 className="text-xs font-extrabold text-zinc-950">
              Khám phá
            </h4>
            <ul className="space-y-2.5 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    className="text-zinc-600 hover:text-[#1D4ED8] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onOpenDiagnostic}
                  className="text-zinc-600 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  Đánh giá năng lực
                </button>
              </li>
              {onOpenLogin && (
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('login')}
                    className="text-zinc-600 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                  >
                    Đăng nhập tài khoản
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3: Campuses (4 cols) */}
          <div className="md:col-span-4 space-y-3.5">
            <h4 className="text-xs font-extrabold text-zinc-950">
              Hệ thống cơ sở đào tạo
            </h4>
            <div className="space-y-4 text-sm">
              {CAMPUSES.map((campus) => (
                <div key={campus.code} className="border-l-2 border-[#2563EB] pl-3.5">
                  <div className="font-bold text-zinc-900">{campus.name}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{campus.address}</div>
                  <div className="text-xs font-semibold text-zinc-700 mt-0.5 tabular-nums">
                    Điện thoại: {campus.phone}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Minimal Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div>
            © 2026 V-Eval · Nền tảng luyện thi Đánh giá năng lực ĐHQG TP.HCM
          </div>
          <div className="flex items-center gap-5">
            <a href="#hero" className="hover:text-zinc-950 transition-colors">Bảo mật thông tin</a>
            <a href="#hero" className="hover:text-zinc-950 transition-colors">Điều khoản sử dụng</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
