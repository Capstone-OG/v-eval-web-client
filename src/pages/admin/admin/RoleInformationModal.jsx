import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Crown, Briefcase, GraduationCap, UserCheck, BookOpen, ArrowRight, Check, X } from 'lucide-react';
import { ROLE_LABELS, ROLE_MENUS } from '../../../config/roles.js';

const ROLE_DETAILS = {
  administrator: {
    tier: 'Cấp 1 — Quản trị Cấp cao',
    title: 'Quản trị viên Hệ thống (IAM Admin)',
    scope: 'Toàn quyền cấu hình, bảo mật IAM, cấp phát tài khoản toàn trường, kiểm soát danh mục cơ sở và hạ tầng vi dịch vụ.',
    icon: ShieldCheck,
    color: 'from-slate-800 to-slate-950',
    badgeClass: 'bg-slate-900 text-white border-slate-800',
    dataScope: 'Toàn hệ thống (Global Scope - Tất cả cơ sở)',
    capabilities: [
      'Cấp phát tài khoản Giảng viên, Quản lý, Giám đốc học thuật và Phụ huynh',
      'Khóa / Mở khóa tài khoản người dùng theo thời gian thực',
      'Quản lý mạng lưới cơ sở đào tạo ĐHQG-HCM',
      'Cấu hình tham số AI Engine, hạn ngạch token và bảo trì hệ thống',
      'Theo dõi telemetry sức khỏe 5 microservices và lịch sử sao lưu',
    ],
  },
  director: {
    tier: 'Cấp 2 — Lãnh đạo Chuyên môn',
    title: 'Giám đốc Học thuật (Academic Director)',
    scope: 'Toàn quyền học thuật liên cơ sở, phê duyệt ngân hàng câu hỏi Bloom, thẩm định khung năng lực ĐGNL và chất lượng Gia sư AI.',
    icon: Crown,
    color: 'from-purple-600 to-indigo-700',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    dataScope: 'Liên cơ sở toàn quốc (All Campuses Academic Data)',
    capabilities: [
      'Quản lý Đồ thị Tri thức DAG 4 tầng ĐGNL V-ACT 2026',
      'Duyệt đề thi chuẩn hóa và câu hỏi phân tích bằng AI Bloom',
      'Kiểm duyệt hội thoại Gia sư AI Socratic và chất lượng lời giải',
      'Đối sánh báo cáo chất lượng đào tạo đa cơ sở',
      'Xem ma trận học tập và phân cụm năng lực toàn trường',
    ],
  },
  manager: {
    tier: 'Cấp 3 — Quản lý Vận hành',
    title: 'Quản lý Học vụ Cơ sở (Academic Manager)',
    scope: 'Điều phối lớp học, phân công giáo viên giảng dạy, giám sát ma trận lớp học và phân cụm học viên AI Clustering tại cơ sở.',
    icon: Briefcase,
    color: 'from-amber-500 to-orange-600',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dataScope: 'Giới hạn trong Cơ sở được phân công (Campus Scoped)',
    capabilities: [
      'Quản lý danh sách lớp học, phòng học và thời khóa biểu tuần',
      'Phân công giáo viên chủ nhiệm và giáo viên bộ môn',
      'Giám sát ma trận năng lực học sinh theo 4 miền ĐGNL',
      'Kích hoạt thuật toán phân cụm AI Clustering hỗ trợ học sinh yếu',
      'Kiểm duyệt cảnh báo sớm học sinh có nguy cơ hổng kiến thức',
    ],
  },
  teacher: {
    tier: 'Cấp 4 — Giảng dạy Trực tiếp',
    title: 'Giảng viên Chuyên môn (Teacher)',
    scope: 'Giảng dạy chuyên đề, theo dõi tiến độ từng học sinh trong lớp phụ trách, chấm bài tự luận và đồng hành cùng AI Socratic Live.',
    icon: GraduationCap,
    color: 'from-blue-600 to-indigo-600',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dataScope: 'Giới hạn các Lớp học được phân công giảng dạy',
    capabilities: [
      'Xem danh sách và điểm danh học sinh từng buổi',
      'Soạn bài giảng, giao bài tập thích ứng theo từng chuyên đề',
      'Theo dõi tiến độ nắm vững kỹ năng 4 miền của học sinh',
      'Xem lịch sử hội thoại của học sinh với Gia sư AI Socratic',
      'Hỗ trợ giải đáp thắc mắc chuyên sâu cho học sinh',
    ],
  },
  parent: {
    tier: 'Cấp 5 — Đồng hành Gia đình',
    title: 'Phụ huynh Học sinh (Parent)',
    scope: 'Liên kết hồ sơ học sinh, theo dõi điểm ước lượng ĐGNL thời gian thực, giám sát chuyên cần và thanh toán các gói học phần.',
    icon: UserCheck,
    color: 'from-pink-500 to-rose-600',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
    dataScope: 'Chỉ xem dữ liệu của Con em được liên kết bảo mật',
    capabilities: [
      'Liên kết tài khoản con qua mã bảo mật học sinh',
      'Theo dõi điểm ước lượng kỳ thi ĐGNL V-ACT theo thời gian thực',
      'Nhận báo cáo tiến độ và cảnh báo học tập định kỳ',
      'Xem lịch học, thời khóa biểu và lịch thi thử của con',
      'Quản lý gói học phần và lịch sử thanh toán học phí',
    ],
  },
  student: {
    tier: 'Cấp 6 — Người học Trung tâm',
    title: 'Học viên Luyện thi (Student)',
    scope: 'Luyện thi thích ứng ZPD, làm bài thi thử ĐGNL, tương tác với Gia sư AI Socratic cá nhân hóa và theo dõi lộ trình kỹ năng.',
    icon: BookOpen,
    color: 'from-emerald-500 to-teal-600',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dataScope: 'Dữ liệu cá nhân của bản thân học sinh',
    capabilities: [
      'Thi chẩn đoán đầu vào ước lượng điểm ban đầu',
      'Luyện tập thích ứng theo thuật toán CAT & IRT 3PL',
      'Trò chuyện học tập không giới hạn với Gia sư AI Socratic',
      'Luyện đề thi thử ĐGNL V-ACT có tính giờ và phân tích lỗi sai',
      'Xem lộ trình tri thức cá nhân hóa theo từng chủ đề',
    ],
  },
};

export default function RoleInformationModal({ onClose }) {
  const dialogRef = useRef(null);
  const [selectedRole, setSelectedRole] = useState('administrator');
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);
  return (
    <dialog ref={dialogRef} aria-labelledby="role-information-title" onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto h-[min(900px,calc(100dvh_-_2rem))] w-[calc(100%_-_2rem)] max-w-6xl max-h-[calc(100dvh_-_2rem)] overflow-hidden rounded-3xl bg-slate-50 p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 open:flex open:flex-col">
      <div className="shrink-0 flex items-center justify-between gap-4 border-b border-slate-200 bg-white p-5">
        <div>
          <h2 id="role-information-title" className="text-xl font-black">Thông tin vai trò</h2>
          <p className="mt-1 text-sm text-slate-500">Tra cứu trách nhiệm, phạm vi dữ liệu và chức năng của 6 vai trò.</p>
        </div>
        <button type="button" autoFocus onClick={onClose} aria-label="Đóng thông tin vai trò" className="rounded-full p-2 hover:bg-slate-100 cursor-pointer"><X size={22} /></button>
      </div>
      <div className="min-h-0 flex-1 p-4 sm:p-6">
          <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-4 lg:grid-cols-12 lg:grid-rows-1 lg:gap-6">
            {/* Left: Role List (4 Cols) */}
            <div className="grid grid-cols-2 content-start gap-2 lg:col-span-4 lg:grid-cols-1">
              <h3 className="col-span-full text-xs font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
                Danh sách Vai trò Hệ thống
              </h3>
              {Object.keys(ROLE_DETAILS).map((roleKey) => {
                const roleInfo = ROLE_DETAILS[roleKey];
                const Icon = roleInfo.icon;
                const isSelected = selectedRole === roleKey;
                return (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => setSelectedRole(roleKey)}
                    className={`w-full flex items-center justify-between rounded-2xl border p-2 lg:p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-white shadow-md ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-10 w-10 rounded-xl bg-gradient-to-tr ${roleInfo.color} flex items-center justify-center text-white shrink-0 shadow-sm`}>
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-slate-900 truncate">
                          {ROLE_LABELS[roleKey] || roleKey}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {roleInfo.tier}
                        </div>
                      </div>
                    </div>
                    <ArrowRight size={16} className={`shrink-0 transition-transform ${isSelected ? 'text-blue-600 translate-x-1' : 'text-slate-300'}`} />
                  </button>
                );
              })}
            </div>

            {/* Right: Role Dossier (8 Cols) */}
            <div key={selectedRole} tabIndex={0} role="region" aria-label="Chi tiết vai trò" className="min-h-0 overflow-y-auto overscroll-contain rounded-2xl lg:col-span-8">
              {(() => {
                const currentRoleInfo = ROLE_DETAILS[selectedRole] || ROLE_DETAILS.administrator;
                const CurrentIcon = currentRoleInfo.icon;
                return (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                      <div className="flex items-center gap-3.5">
                        <div className={`h-12 w-12 rounded-2xl bg-gradient-to-tr ${currentRoleInfo.color} flex items-center justify-center text-white shadow-md`}>
                          <CurrentIcon size={24} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-lg font-black text-slate-900">
                              {currentRoleInfo.title}
                            </h2>
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${currentRoleInfo.badgeClass}`}>
                              {selectedRole.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {currentRoleInfo.tier}
                          </p>
                        </div>
                      </div>


                    </div>

                    {/* Mission & Scope */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Phạm vi Nghiệp vụ & Trách nhiệm Cốt lõi
                      </h4>
                      <p className="text-xs leading-relaxed text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100">
                        {currentRoleInfo.scope}
                      </p>
                    </div>

                    {/* Data Boundary Scope */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Ranh giới Dữ liệu (Data Boundary Policy)
                      </h4>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 bg-blue-50/60 border border-blue-100 p-3 rounded-xl">
                        <ShieldCheck size={16} className="text-blue-600" />
                        <span>{currentRoleInfo.dataScope}</span>
                      </div>
                    </div>

                    {/* Capabilities Checklist */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                        Đặc quyền & Tính năng Phụ trách
                      </h4>
                      <ul className="space-y-2.5">
                        {currentRoleInfo.capabilities.map((cap, idx) => (
                          <li
                            key={idx}
                            className="flex items-center gap-3 text-xs text-slate-700 rounded-lg p-2 hover:bg-slate-50 transition-colors"
                          >
                            <span className="flex h-5 w-5 rounded-full bg-emerald-100 items-center justify-center text-emerald-700 shrink-0">
                              <Check size={13} />
                            </span>
                            <span className="font-medium">{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Navigation Menu Links */}
                    <div className="pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                        Thực đơn Điều hướng Mặc định khi Đăng nhập
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {(ROLE_MENUS[selectedRole] || []).map(([tabKey, tabLabel]) => (
                          <span
                            key={tabKey}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                            {tabLabel}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
      </div>
    </dialog>
  );
}
