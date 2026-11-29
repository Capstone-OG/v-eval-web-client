import BrandLogo from '../common/BrandLogo';
import React from 'react';
import { Mail, Phone, MapPin, ExternalLink, ShieldCheck, Lock } from 'lucide-react';

export default function PublicFooter({ onOpenLogin, onOpenDiagnostic }) {
  return (
    <footer className="bg-slate-950 text-slate-300 py-16 px-6 lg:px-14 border-t border-slate-900 relative overflow-hidden font-sans">
      {/* Subtle Background Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 rounded-full bg-blue-600/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-96 h-96 rounded-full bg-indigo-600/5 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-12 relative z-10">
        
        {/* Main 4-Column Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 text-xs">
          
          {/* Column 1: Brand & Academic Mission (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo className="w-40" inverted />

            <p className="text-slate-400 leading-relaxed text-xs pr-4">
              Hệ thống cá nhân hóa lộ trình học và luyện thi Đánh giá năng lực ĐHQG-HCM trên nền tảng Tâm trắc học hiện đại (IRT 2PL) và gia sư AI Socratic định hướng tư duy.
            </p>

            <div className="pt-2 flex items-center gap-3 text-[11px] text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>RBAC 4 vai trò</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>Bảo mật chuẩn TLS/HTTPS</span>
              </span>
            </div>
          </div>

          {/* Column 2: Khảo thí & Ôn luyện (3 cols) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-slate-100 font-bold text-xs uppercase tracking-wider">
              Khảo thí & Luyện thi
            </h4>
            <ul className="space-y-2.5 text-slate-400 font-medium text-xs">
              <li>
                <button
                  type="button"
                  onClick={onOpenDiagnostic}
                  className="hover:text-blue-400 transition-colors text-left text-slate-400 hover:underline underline-offset-4 cursor-pointer"
                >
                  Bài chẩn đoán năng lực (30 câu, 45 phút)
                </button>
              </li>
              <li>
                <a href="#hero-stats" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  26 Bộ đề thi chuẩn ma trận ĐHQG-HCM
                </a>
              </li>
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  6.368 Câu hỏi định chuẩn tham số IRT
                </a>
              </li>
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  1.877 Kỹ năng vi mô cây tri thức DAG
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  Phòng thi thử trực tuyến có giám sát
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Khoa học & Công nghệ (2 cols) */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-slate-100 font-bold text-xs uppercase tracking-wider">
              Công nghệ & Khoa học
            </h4>
            <ul className="space-y-2.5 text-slate-400 font-medium text-xs">
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  Tâm trắc học IRT 2PL
                </a>
              </li>
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  Lộ trình thích ứng ZPD
                </a>
              </li>
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  Gia sư AI Socratic
                </a>
              </li>
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  Toa thuốc bù điểm Knapsack
                </a>
              </li>
              <li>
                <a href="#tech-grid" className="hover:text-blue-400 transition-colors hover:underline underline-offset-4">
                  Dự báo điểm & Sai số chuẩn SEM
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Cơ sở đào tạo & Liên hệ (3 cols) */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-slate-100 font-bold text-xs uppercase tracking-wider">
              Cơ sở đào tạo & Liên hệ
            </h4>
            <div className="space-y-3 text-slate-400 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <div className="text-slate-200 font-semibold">Cơ sở 1: Khu đô thị ĐHQG-HCM</div>
                  <div className="text-slate-400 text-[11px]">P. Linh Trung, TP. Thủ Đức, TP.HCM</div>
                  <div className="text-slate-400 text-[11px] font-mono mt-0.5">Hotline: 028 3724 2160</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <div className="text-slate-200 font-semibold">Cơ sở 2: Quận 10</div>
                  <div className="text-slate-400 text-[11px]">268 Lý Thường Kiệt, P. 14, Quận 10, TP.HCM</div>
                  <div className="text-slate-400 text-[11px] font-mono mt-0.5">Hotline: 028 3865 1670</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1 text-[11px]">
                <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Email học vụ: <span className="text-slate-300 font-mono">contact@veval.edu.vn</span></span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Academic Legal & Copyright Bar */}
        <div className="border-t border-slate-900 pt-8 flex flex-col md:flex-row items-center justify-between text-slate-500 text-[11px] gap-4">
          <div className="space-y-1 text-center md:text-left">
            <div>
              © 2026 V-Eval — Đồ án tốt nghiệp Kỹ thuật Phần mềm (FA26SE090), Trường Đại học FPT TP.HCM.
            </div>
            <div className="text-slate-600 text-[10px]">
              Đề tài: Nghiên cứu ứng dụng Mô hình IRT 2PL và AI Socratic trong xây dựng lộ trình ôn thi ĐGNL ĐHQG-HCM. Hệ thống độc lập phục vụ mục đích học thuật.
            </div>
          </div>

          <div className="flex items-center gap-5 text-slate-400 shrink-0">
            <a href="#hero" className="hover:text-slate-200 transition-colors">Bảo mật thông tin</a>
            <span>•</span>
            <a href="#hero" className="hover:text-slate-200 transition-colors">Điều khoản học vụ</a>
            <span>•</span>
            <a href="#hero" className="hover:text-slate-200 transition-colors">Quy chế thi</a>
          </div>
        </div>

      </div>
    </footer>
  );
}
