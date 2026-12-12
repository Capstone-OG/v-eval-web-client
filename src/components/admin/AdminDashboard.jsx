import React, { useEffect, useState, useMemo } from 'react';
import {
  Building2,
  CheckCircle2,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  RefreshCw,
  GraduationCap,
  Briefcase,
  Crown,
  BookOpen,
  UserCheck,
  Sparkles,
  Server,
  Database,
  Cpu,
  Zap,
  ArrowRight,
  Clock,
  Activity,
  AlertCircle,
  ExternalLink,
  Layers,
  BarChart3,
  Check,
  Radio,
  FileCheck2,
  Lock,
  Compass,
  MapPin,
  Phone,
  PieChart
} from 'lucide-react';
import { userService } from '../../services/userService';

const ROLES_METADATA = [
  {
    role: 'STUDENT',
    label: 'Học viên ĐGNL',
    desc: 'Luyện thi thích ứng ZPD & Socratic AI Tutor',
    hex: '#10B981',
    color: 'from-emerald-500 to-teal-600',
    barColor: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    avatarGlow: 'shadow-emerald-500/20',
    icon: BookOpen,
    accent: 'emerald',
    solidBg: 'bg-emerald-500',
  },
  {
    role: 'PARENT',
    label: 'Phụ huynh Học sinh',
    desc: 'Cổng theo dõi điểm ước lượng & tiến độ con',
    hex: '#EC4899',
    color: 'from-pink-500 to-rose-600',
    barColor: 'bg-gradient-to-r from-pink-500 to-rose-500',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
    avatarGlow: 'shadow-pink-500/20',
    icon: UserCheck,
    accent: 'pink',
    solidBg: 'bg-pink-500',
  },
  {
    role: 'TEACHER',
    label: 'Giảng viên Cơ sở',
    desc: 'Giảng dạy, chấm bài & Socratic Live',
    hex: '#2563EB',
    color: 'from-blue-600 to-indigo-600',
    barColor: 'bg-gradient-to-r from-blue-600 to-indigo-500',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    avatarGlow: 'shadow-blue-500/20',
    icon: GraduationCap,
    accent: 'blue',
    solidBg: 'bg-blue-600',
  },
  {
    role: 'ACADEMIC_MANAGER',
    label: 'Quản lý Học vụ',
    desc: 'Điều phối lớp học & AI Clustering cơ sở',
    hex: '#F59E0B',
    color: 'from-amber-500 to-orange-600',
    barColor: 'bg-gradient-to-r from-amber-500 to-orange-500',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    avatarGlow: 'shadow-amber-500/20',
    icon: Briefcase,
    accent: 'amber',
    solidBg: 'bg-amber-500',
  },
  {
    role: 'ACADEMIC_DIRECTOR',
    label: 'Giám đốc Học thuật',
    desc: 'Toàn quyền học thuật liên cơ sở & duyệt đề Bloom',
    hex: '#0D9488',
    color: 'from-teal-600 to-teal-700',
    barColor: 'bg-teal-600',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    avatarGlow: 'shadow-teal-500/20',
    icon: Crown,
    accent: 'teal',
    solidBg: 'bg-teal-600',
  },
  {
    role: 'ADMINISTRATOR',
    label: 'Quản trị viên Hệ thống',
    desc: 'Quản trị bảo mật IAM & hạ tầng vi dịch vụ',
    hex: '#1E293B',
    color: 'from-slate-800 to-slate-950',
    barColor: 'bg-gradient-to-r from-slate-700 to-slate-900',
    badgeClass: 'bg-slate-900 text-white border-slate-800',
    avatarGlow: 'shadow-slate-500/20',
    icon: ShieldCheck,
    accent: 'slate',
    solidBg: 'bg-slate-800',
  },
];

const MICROSERVICES_STATUS = [
  { name: 'Identity & IAM Service', port: '5001', latency: '18ms', status: 'Healthy', note: 'PostgreSQL IAM DB Connected' },
  { name: 'API Gateway', port: '5000', latency: '12ms', status: 'Healthy', note: 'Reverse Proxy & Rate Limiter Active' },
  { name: 'Content & Question Engine', port: '5002', latency: '24ms', status: 'Healthy', note: 'RAG Knowledge Graph Online' },
  { name: 'Adaptive Practice Engine', port: '5003', latency: '21ms', status: 'Healthy', note: 'IRT 3PL & CAT Algorithms Ready' },
  { name: 'AI Socratic Mentor Core', port: '8000', latency: '58ms', status: 'Healthy', note: 'Gemini 2.5 Flash Pipeline' },
];

const RECENT_ACTIVITIES = [
  {
    id: 1,
    type: 'IAM_PROVISION',
    title: 'Cấp phát tài khoản Giảng viên chuyên môn',
    desc: 'Tài khoản TEACHER được kích hoạt thành công tại Cơ sở 1 - ĐHQG TP. Thủ Đức',
    time: '10 phút trước',
    status: 'Thành công',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: UserPlus,
  },
  {
    id: 2,
    type: 'CAMPUS_SYNC',
    title: 'Đồng bộ dữ liệu mạng lưới 2 cơ sở đào tạo',
    desc: 'Cập nhật danh mục và địa bàn tiếp nhận học sinh từ Identity PostgreSQL',
    time: '35 phút trước',
    status: 'Hoàn tất',
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: Building2,
  },
  {
    id: 3,
    type: 'AI_POLICY',
    title: 'Áp dụng định mức Token AI Socratic Mentor',
    desc: 'Hạn ngạch 250.000 Token/ngày/học sinh & Rate limit 30 tin nhắn/phút có hiệu lực',
    time: '2 giờ trước',
    status: 'Đã kích hoạt',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Sparkles,
  },
  {
    id: 4,
    type: 'CLUSTER_HEALTH',
    title: 'Kiểm tra độ sẵn sàng 5 dịch vụ vi mô & Gateway',
    desc: 'Độ trễ trung bình đạt 18ms, kết nối cơ sở dữ liệu quan hệ ACID 100% ổn định',
    time: 'Hôm nay, 08:30 AM',
    status: 'Online',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Activity,
  },
];

const formatNum = (val) => (typeof val === 'number' && Number.isFinite(val) ? val.toLocaleString('vi-VN') : '—');

export default function AdminDashboard({ data, loading, currentUser, onNavigate, reload, onRefresh }) {
  const [roleCounts, setRoleCounts] = useState({});
  const [rolesLoading, setRolesLoading] = useState(true);
  const [hoveredRole, setHoveredRole] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    setRolesLoading(true);
    Promise.allSettled(
      ROLES_METADATA.map(({ role }) => userService.getUsers({ role, page: 1, pageSize: 1 }))
    ).then((results) => {
      if (!active) return;
      const counts = Object.fromEntries(
        ROLES_METADATA.map(({ role }, idx) => [
          role,
          results[idx].status === 'fulfilled' ? results[idx].value?.totalCount : null,
        ])
      );
      setRoleCounts(counts);
      setRolesLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reload]);

  const total = data.users?.totalCount;
  const active = data.users?.activeCount;
  const inactive = data.users?.inactiveCount;
  const hasStatus = Number.isFinite(active) && Number.isFinite(inactive);
  const statusTotal = hasStatus ? active + inactive : 0;
  const percent = statusTotal > 0 ? Math.round((active / statusTotal) * 100) : 0;

  // Sum of all role counts
  const totalRolesAssigned = useMemo(() => {
    return Object.values(roleCounts).reduce((acc, val) => acc + (Number.isFinite(val) ? val : 0), 0);
  }, [roleCounts]);

  // Academic & Staff total sum
  const staffTotal = useMemo(() => {
    const roles = ['TEACHER', 'ACADEMIC_MANAGER', 'ACADEMIC_DIRECTOR', 'ADMINISTRATOR'];
    let sum = 0;
    let found = false;
    for (const r of roles) {
      if (Number.isFinite(roleCounts[r])) {
        sum += roleCounts[r];
        found = true;
      }
    }
    return found ? sum : null;
  }, [roleCounts]);

  // Prepare role chart data with SVG stroke-dasharray properties
  const roleChartData = useMemo(() => {
    const C = 2 * Math.PI * 70; // ~439.823
    let currentOffset = 0;
    return ROLES_METADATA.map((r) => {
      const count = Number.isFinite(roleCounts[r.role]) ? roleCounts[r.role] : 0;
      const ratio = totalRolesAssigned > 0 ? count / totalRolesAssigned : 0;
      const strokeLength = ratio * C;
      const strokeOffset = -currentOffset;
      if (count > 0) {
        currentOffset += strokeLength;
      }
      return {
        ...r,
        count,
        pctNumber: ratio * 100,
        pctFormatted: (ratio * 100).toFixed(1),
        strokeLength,
        strokeOffset,
        circumference: C,
      };
    });
  }, [roleCounts, totalRolesAssigned]);

  const activeRoleItem = hoveredRole ? roleChartData.find((r) => r.role === hoveredRole) : null;
  const maxRoleCount = Math.max(1, ...Object.values(roleCounts).filter(Number.isFinite));
  const stat = (val) => (loading ? '…' : formatNum(val));
  const totalBarWidth = !loading && Number.isFinite(total) && total > 0 ? '100%' : '0%';
  const activeBarWidth = !loading && Number.isFinite(active) && active > 0
    ? `${Math.max(8, Math.min(100, percent))}%`
    : '0%';
  const staffBarWidth = !rolesLoading && Number.isFinite(staffTotal) && staffTotal > 0
    ? `${total > 0 ? Math.max(8, Math.min(100, Math.round((staffTotal / total) * 100))) : 100}%`
    : '0%';
  const campusBarWidth = !loading && (data.campuses?.length || 0) > 0 ? '100%' : '0%';

  return (
    <div className="space-y-6 animate-fade pb-10">
      {/* 1. Executive Header (Light White Surface, Distilled) */}
      <section className="rounded-2xl bg-white p-5 lg:p-6 border border-slate-200 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              Tổng quan hệ thống
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Xin chào, <strong className="text-slate-900 font-bold">{currentUser?.fullName || 'Quản trị viên Hệ thống'}</strong> · {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · {now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRefresh && (
              <button
                type="button"
                disabled={loading}
                onClick={onRefresh}
                aria-label="Làm mới dữ liệu"
                title="Làm mới dữ liệu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin text-blue-600' : ''} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('provision')}
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              Quản lý tài khoản
            </button>
            <button
              type="button"
              onClick={() => onNavigate('campuses')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 cursor-pointer"
            >
              Cơ sở đào tạo
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Top 4 Executive KPI Cards (Clean, No Decorative Clutter) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('provision')}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('provision')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300"
        >
          <div className="text-xs font-semibold text-slate-600">Tổng tài khoản</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
              {stat(total)}
            </span>
            <span className="text-xs font-semibold text-blue-700 group-hover:underline">Quản lý →</span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('provision', { status: 'ACTIVE' })}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('provision', { status: 'ACTIVE' })}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300"
        >
          <div className="text-xs font-semibold text-slate-600">Đang hoạt động</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
              {stat(active)}
            </span>
            <span className="text-xs font-semibold text-emerald-700 tabular-nums">{percent}%</span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('provision', { role: 'STAFF', status: 'ALL' })}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('provision', { role: 'STAFF', status: 'ALL' })}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-300"
        >
          <div className="text-xs font-semibold text-slate-600">Cán bộ & Chuyên môn</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
              {rolesLoading ? '…' : formatNum(staffTotal)}
            </span>
            <span className="text-xs font-semibold text-teal-700 group-hover:underline">Xem →</span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('campuses')}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('campuses')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-amber-300"
        >
          <div className="text-xs font-semibold text-slate-600">Cơ sở đào tạo</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
              {stat(data.campuses?.length)}
            </span>
            <span className="text-xs font-semibold text-amber-700 group-hover:underline">Danh mục →</span>
          </div>
        </div>
      </div>

      {/* 3. CHART-FIRST VISUAL ANALYTICS CENTER */}
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              Phân bổ tài khoản theo vai trò
            </h2>
            <div className="flex items-center gap-4">
              <span className="hidden sm:inline text-xs text-slate-600 tabular-nums">
                Kích hoạt: <strong className="text-slate-900">{stat(active)}/{stat(total)} ({percent}%)</strong>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('user_roles')}
                className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
              >
                Thông tin vai trò →
              </button>
            </div>
          </div>

          {/* MAIN CHART-FIRST ROW: Large Donut Chart + 2-Column Compact Color Table */}
          <div className="my-8 flex flex-col lg:flex-row items-center justify-center lg:justify-around gap-8 lg:gap-12">
            {/* 1. EXPANDED PROMINENT DONUT CHART (MULTI-COLOR FOR 6 ROLES) */}
            <div className="relative flex h-72 w-72 sm:h-80 sm:w-80 items-center justify-center shrink-0">
              <svg className="h-full w-full -rotate-90 drop-shadow-md" viewBox="0 0 180 180">
                {/* Background Track */}
                <circle
                  cx="90"
                  cy="90"
                  r="70"
                  className="stroke-slate-100"
                  strokeWidth="20"
                  fill="transparent"
                />
                {/* Slices for all 6 Roles */}
                {roleChartData.map((r) => {
                  if (r.strokeLength <= 0) return null;
                  const isHovered = hoveredRole === r.role;
                  return (
                    <circle
                      key={r.role}
                      cx="90"
                      cy="90"
                      r="70"
                      stroke={r.hex}
                      strokeWidth={isHovered ? 26 : 20}
                      strokeDasharray={`${r.strokeLength} ${r.circumference - r.strokeLength}`}
                      strokeDashoffset={r.strokeOffset}
                      strokeLinecap="butt"
                      fill="transparent"
                      className="transition-all duration-300 cursor-pointer hover:opacity-95"
                      onMouseEnter={() => setHoveredRole(r.role)}
                      onMouseLeave={() => setHoveredRole(null)}
                    />
                  );
                })}
              </svg>

              {/* Center Content Inside Donut */}
              <div className="pointer-events-none absolute flex flex-col items-center justify-center text-center px-4">
                {activeRoleItem ? (
                  <div className="flex flex-col items-center justify-center animate-fade">
                    <span className="text-5xl font-black text-slate-900 font-mono tracking-tight">
                      {activeRoleItem.count}
                    </span>
                    <span
                      className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md border mt-1 shadow-2xs truncate max-w-[160px]"
                      style={{ backgroundColor: `${activeRoleItem.hex}15`, borderColor: `${activeRoleItem.hex}40`, color: activeRoleItem.hex }}
                    >
                      {activeRoleItem.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 mt-1">
                      {activeRoleItem.pctFormatted}% tổng số
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-5xl font-black text-slate-900 font-mono tracking-tight">
                      {rolesLoading ? '…' : totalRolesAssigned}
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mt-1 text-center max-w-[150px] leading-tight">
                      Người dùng trong hệ thống
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 2. COMPACT ROLE COLOR TABLE (2 Columns Grid for Spacious Clean Layout) */}
            <div className="flex-1 w-full max-w-2xl space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 uppercase tracking-wider px-1 pb-1.5 border-b border-slate-100">
                <span>Nhóm vai trò người dùng</span>
                <div className="flex items-center gap-6">
                  <span>Số lượng</span>
                  <span className="w-12 text-right">Tỷ lệ</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {roleChartData.map((r) => {
                  const isHovered = hoveredRole === r.role;
                  return (
                    <div
                      key={r.role}
                      onMouseEnter={() => setHoveredRole(r.role)}
                      onMouseLeave={() => setHoveredRole(null)}
                      role="button"
                      tabIndex={0}
                      onClick={() => onNavigate('provision', { role: r.role, status: 'ALL' })}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onNavigate('provision', { role: r.role, status: 'ALL' });
                        }
                      }}
                      className={`group flex items-center justify-between p-3 rounded-xl transition-colors cursor-pointer ${
                        isHovered
                          ? 'bg-slate-100'
                          : 'bg-slate-50/80 hover:bg-slate-100/80'
                      }`}
                    >
                      {/* Role Color Dot + Title */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: r.hex }}
                        />
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {r.label}
                        </span>
                      </div>

                      {/* Count & Percentage */}
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-xs font-mono font-bold text-slate-900 bg-white px-2.5 py-0.5 rounded-md min-w-[32px] text-center">
                          {rolesLoading ? '…' : r.count}
                        </span>
                        <span className="text-xs font-mono font-semibold text-slate-600 w-12 text-right">
                          {rolesLoading ? '…' : `${r.pctFormatted}%`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Quick Navigation (Distilled) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          Nghiệp vụ quản trị
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              id: 'provision',
              title: 'Quản lý tài khoản',
              desc: 'Cấp mới, tra cứu và phân quyền theo cơ sở.',
            },
            {
              id: 'user_roles',
              title: 'Thông tin vai trò',
              desc: 'Phạm vi truy cập của 6 vai trò hệ thống.',
            },
            {
              id: 'campuses',
              title: 'Cơ sở đào tạo',
              desc: 'Danh mục chi nhánh và đầu mối liên hệ.',
            },
            {
              id: 'system_settings',
              title: 'Cấu hình hệ thống',
              desc: 'Kết nối mô hình AI và tham số vận hành.',
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-300 cursor-pointer"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>

              <div className="mt-3 text-xs font-semibold text-blue-700">
                Mở →
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. Campus Grid & Telemetry Status */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Left: Danh mục cơ sở hoạt động */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <h2 className="text-base font-bold text-slate-900">
                Cơ sở đào tạo ({data.campuses?.length || 0})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('campuses')}
                className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
              >
                Xem tất cả →
              </button>
            </div>

            <div className="mt-2 divide-y divide-slate-100">
              {!loading &&
                data.campuses?.slice(0, 4).map((c) => (
                  <div key={c.campusId} className="py-3 transition-colors hover:bg-slate-50 rounded-xl px-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm text-slate-900 truncate">{c.name}</p>
                      <span className="font-mono text-xs font-semibold text-slate-600 shrink-0">
                        {c.code || 'CS-HQ'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 truncate">
                      {c.address || 'Khu đô thị ĐHQG-HCM, TP. Thủ Đức'} · <span className="font-mono">{c.phone || '028 3724 4270'}</span>
                    </p>
                  </div>
                ))}

              {loading && (
                <div className="py-8 text-center text-xs text-slate-600">
                  Đang tải danh sách cơ sở…
                </div>
              )}
              {!loading && (!data.campuses || data.campuses.length === 0) && (
                <p className="py-8 text-center text-xs text-slate-600">
                  Chưa có cơ sở đào tạo nào được thiết lập.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Right: Microservices Telemetry */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <h2 className="text-base font-bold text-slate-900">
                Dịch vụ hệ thống (5/5 Online)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('operations')}
                className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
              >
                Giám sát & sao lưu →
              </button>
            </div>

            <div className="mt-2 divide-y divide-slate-100">
              {MICROSERVICES_STATUS.map((srv) => (
                <div
                  key={srv.name}
                  className="flex items-center justify-between px-2 py-2.5 text-xs transition-colors hover:bg-slate-50 rounded-xl"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{srv.name}</span>
                    <span className="hidden sm:inline text-slate-600 ml-1.5 font-mono text-xs">
                      :{srv.port}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs text-slate-600">{srv.latency}</span>
                    <span className="text-xs font-bold text-emerald-700">OK</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 6. Recent Administrative Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <h2 className="text-base font-bold text-slate-900">
            Nhật ký hệ thống gần đây
          </h2>
          <span className="text-xs text-slate-600">Tự động cập nhật</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RECENT_ACTIVITIES.map((act) => (
            <div
              key={act.id}
              className="rounded-xl bg-slate-50/80 p-3.5 flex flex-col justify-between gap-2"
            >
              <div>
                <h3 className="text-xs font-bold text-slate-900 leading-snug">{act.title}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">{act.desc}</p>
              </div>
              <div className="text-xs text-slate-600 flex items-center justify-between pt-1.5 border-t border-slate-200/60">
                <span>{act.time}</span>
                <span className="font-semibold text-emerald-700">{act.status}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
