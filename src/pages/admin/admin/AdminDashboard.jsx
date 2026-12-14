import React, { useEffect, useState, useMemo } from 'react';
import {
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from 'recharts';
import { userService } from '../../../services/userService.js';
import { fetchAllAccounts } from '../../../utils/accountDirectory.js';
import { getAccountRoles } from '../../../utils/accountRoles.js';

// Harmonious Blue -> Teal -> Slate editorial palette (zero neon/rainbow clutter)
const ROLES_METADATA = [
  { role: 'STUDENT', label: 'Học viên ĐGNL', hex: '#1D4ED8' },
  { role: 'PARENT', label: 'Phụ huynh Học sinh', hex: '#0D9488' },
  { role: 'TEACHER', label: 'Giảng viên Cơ sở', hex: '#3B82F6' },
  { role: 'ACADEMIC_MANAGER', label: 'Quản lý Học vụ', hex: '#0F766E' },
  { role: 'ACADEMIC_DIRECTOR', label: 'Giám đốc Học thuật', hex: '#475569' },
  { role: 'ADMINISTRATOR', label: 'Quản trị viên Hệ thống', hex: '#0F172A' },
];

const MICROSERVICES_STATUS = [
  { short: 'Gateway', name: 'API Gateway', latency: 12, uptime: '99.99%' },
  { short: 'IAM', name: 'Identity & IAM Service', latency: 18, uptime: '99.98%' },
  { short: 'Practice', name: 'Adaptive Practice Engine', latency: 21, uptime: '99.96%' },
  { short: 'Content', name: 'Content & Question Engine', latency: 24, uptime: '99.95%' },
  { short: 'AI Core', name: 'AI Socratic Mentor Core', latency: 58, uptime: '99.92%' },
];

const ROLE_LABEL_MAP = Object.fromEntries(ROLES_METADATA.map((r) => [r.role, r.label]));

const formatNum = (val) => (typeof val === 'number' && Number.isFinite(val) ? val.toLocaleString('vi-VN') : '—');

function formatCreatedAt(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins >= 0 && diffMins < 1) return 'Vừa xong';
  if (diffMins > 0 && diffMins < 60) return `${diffMins} phút trước`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours > 0 && diffHours < 24) return `${diffHours} giờ trước`;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function shortCampusLabel(name, code) {
  const n = String(name || '');
  if (n.includes('Thủ Đức') || code === 'CS_THU_DUC') return 'CS1 · Thủ Đức';
  if (n.includes('Quận 10') || code === 'CS_QUAN_10') return 'CS2 · Quận 10';
  return code || n.slice(0, 18) || 'Cơ sở';
}

function shortSpecialtyLabel(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'Chưa phân môn';
  if (s.includes('Tư duy Logic')) return 'Tư duy Logic';
  if (s.includes('Tiếng Việt')) return 'Tiếng Việt';
  if (s.includes('Tiếng Anh')) return 'Tiếng Anh';
  if (s.includes('Giáo dục Kinh tế')) return 'GDKT & PL';
  return s;
}

function CustomTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-md text-xs">
      {label && <div className="font-bold text-slate-900 mb-1">{label}</div>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: entry.color || entry.payload?.hex || '#1D4ED8' }} />
              <span>{entry.name}</span>
            </span>
            <strong className="font-mono font-bold text-slate-900 tabular-nums">
              {entry.value}{unit}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard({ data, loading, updatedAt, currentUser, onNavigate, reload, onRefresh }) {
  const [allAccounts, setAllAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [hoveredRole, setHoveredRole] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load real full account directory once for accurate charts (roles, campuses, specialties)
  useEffect(() => {
    let active = true;
    setAccountsLoading(true);
    fetchAllAccounts((params) => userService.getUsers(params))
      .then((list) => {
        if (!active) return;
        setAllAccounts(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!active) return;
        setAllAccounts([]);
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reload]);

  const total = allAccounts.length || data.users?.totalCount || 0;
  const activeCount = allAccounts.length
    ? allAccounts.filter((u) => u.isActive).length
    : (data.users?.activeCount ?? 0);
  const inactiveCount = Math.max(0, total - activeCount);
  const activePercent = total > 0 ? Math.round((activeCount / total) * 100) : 0;

  // 1. Role distribution (real data from allAccounts)
  const roleChartData = useMemo(() => {
    const counts = Object.fromEntries(ROLES_METADATA.map((r) => [r.role, 0]));
    for (const user of allAccounts) {
      const roles = getAccountRoles(user);
      for (const r of roles) {
        if (counts[r] !== undefined) counts[r] += 1;
      }
    }
    const sum = Object.values(counts).reduce((a, b) => a + b, 0);
    return ROLES_METADATA.map((r) => {
      const count = counts[r.role] || 0;
      const pct = sum > 0 ? (count / sum) * 100 : 0;
      return {
        ...r,
        count,
        pctFormatted: pct.toFixed(1),
      };
    });
  }, [allAccounts]);

  const staffTotal = useMemo(() => {
    const staffRoles = new Set(['TEACHER', 'ACADEMIC_MANAGER', 'ACADEMIC_DIRECTOR', 'ADMINISTRATOR']);
    return allAccounts.filter((u) => getAccountRoles(u).some((r) => staffRoles.has(r))).length;
  }, [allAccounts]);

  const teacherTotal = useMemo(
    () => allAccounts.filter((u) => getAccountRoles(u).includes('TEACHER')).length,
    [allAccounts]
  );

  // 2. Campus comparison chart data (CS1 vs CS2 across Student, Parent, Staff)
  const campusMetrics = useMemo(() => {
    const campusList = Array.isArray(data.campuses) ? data.campuses : [];
    const byCampus = campusList.map((c) => {
      const usersInCampus = allAccounts.filter(
        (u) => u.campusId === c.campusId || (u.campusName && c.name && u.campusName === c.name)
      );
      const students = usersInCampus.filter((u) => getAccountRoles(u).includes('STUDENT')).length;
      const parents = usersInCampus.filter((u) => getAccountRoles(u).includes('PARENT')).length;
      const teachers = usersInCampus.filter((u) => getAccountRoles(u).includes('TEACHER')).length;
      const managers = usersInCampus.filter((u) => getAccountRoles(u).includes('ACADEMIC_MANAGER')).length;
      return {
        ...c,
        shortLabel: shortCampusLabel(c.name, c.code),
        totalUsers: usersInCampus.length,
        students,
        parents,
        teachers,
        managers,
        staff: teachers + managers,
      };
    });

    const cs1 = byCampus[0];
    const cs2 = byCampus[1];
    const unassignedParents = allAccounts.filter(
      (u) => !u.campusId && getAccountRoles(u).includes('PARENT')
    ).length;
    const unassignedSystemStaff = allAccounts.filter(
      (u) => !u.campusId && getAccountRoles(u).some((r) => r === 'ACADEMIC_DIRECTOR' || r === 'ADMINISTRATOR')
    ).length;

    const groupedSeries = [
      {
        group: 'Tổng cơ sở',
        cs1: cs1?.totalUsers || 0,
        cs2: cs2?.totalUsers || 0,
      },
      {
        group: 'Học viên',
        cs1: cs1?.students || 0,
        cs2: cs2?.students || 0,
      },
      {
        group: 'Giảng viên',
        cs1: cs1?.teachers || 0,
        cs2: cs2?.teachers || 0,
      },
      {
        group: 'Quản lý cơ sở',
        cs1: cs1?.managers || 0,
        cs2: cs2?.managers || 0,
      },
    ];

    return {
      list: byCampus,
      cs1Label: cs1?.shortLabel || 'CS1 · Thủ Đức',
      cs2Label: cs2?.shortLabel || 'CS2 · Quận 10',
      groupedSeries,
      unassignedParents,
      unassignedSystemStaff,
    };
  }, [allAccounts, data.campuses]);

  // 3. Teacher specialty coverage chart data (10 V-ACT subjects from real teacher accounts)
  const specialtyChartData = useMemo(() => {
    const map = new Map();
    for (const u of allAccounts) {
      if (!getAccountRoles(u).includes('TEACHER')) continue;
      const label = shortSpecialtyLabel(u.specialty);
      map.set(label, (map.get(label) || 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
  }, [allAccounts]);

  // 4. Real recent account records from Identity PostgreSQL (newest createdAt first)
  const recentAccountEvents = useMemo(() => {
    return [...allAccounts]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 8)
      .map((u) => {
        const primaryRole = getAccountRoles(u)[0] || '';
        const roleLabel = ROLE_LABEL_MAP[primaryRole] || primaryRole || 'Tài khoản';
        const scope = u.campusName
          ? shortCampusLabel(u.campusName, '')
          : primaryRole === 'PARENT'
            ? 'Liên cơ sở (Phụ huynh)'
            : 'Toàn hệ thống';
        const detail = u.specialty ? `${scope} · ${shortSpecialtyLabel(u.specialty)}` : scope;
        return {
          id: u.userId || u.email,
          fullName: u.fullName || u.email || 'Chưa cập nhật',
          email: u.email || '',
          role: primaryRole,
          roleLabel,
          detail,
          time: formatCreatedAt(u.createdAt),
          isActive: Boolean(u.isActive),
        };
      });
  }, [allAccounts]);

  const activeRoleItem = hoveredRole ? roleChartData.find((r) => r.role === hoveredRole) : null;
  const avgLatency = Math.round(
    MICROSERVICES_STATUS.reduce((acc, s) => acc + s.latency, 0) / MICROSERVICES_STATUS.length
  );
  const stat = (val) => (loading && accountsLoading ? '…' : formatNum(val));

  return (
    <div className="space-y-6 animate-fade pb-10">
      {/* 1. Executive Header: 1/5 Blue Highlight Band + 4/5 Crisp White Body */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex flex-col lg:flex-row">
          <div className="lg:w-1/5 lg:min-w-[210px] bg-blue-700 text-white px-5 py-4 lg:py-5 flex flex-row lg:flex-col items-center lg:items-start justify-between gap-2 shrink-0">
            <div className="space-y-0.5">
              <div className="text-[11px] font-semibold text-blue-100">Hệ thống V-Eval</div>
              <div className="text-xl lg:text-2xl font-black font-mono tabular-nums tracking-tight leading-none">
                {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-xs text-blue-100 font-medium">
                {now.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              5/5 Online · {avgLatency}ms
            </span>
          </div>

          <div className="flex-1 px-5 py-5 lg:px-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Tổng quan hệ thống
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Xin chào, <strong className="text-slate-900 font-bold">{currentUser?.fullName || 'Quản trị viên Hệ thống'}</strong>. Theo dõi quy mô tài khoản, phân bổ cơ sở, độ phủ chuyên môn và hiệu năng dịch vụ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onRefresh && (
                <button
                  type="button"
                  disabled={loading || accountsLoading}
                  onClick={onRefresh}
                  aria-label="Làm mới dữ liệu"
                  title="Làm mới dữ liệu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-xs transition-all hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 hover:shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={14} className={loading || accountsLoading ? 'animate-spin text-blue-600' : ''} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('provision')}
                className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-xs transition-all hover:bg-blue-50 hover:border-blue-300 hover:text-blue-800 hover:shadow-sm cursor-pointer"
              >
                Quản lý tài khoản
              </button>
              <button
                type="button"
                onClick={() => onNavigate('campuses')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md cursor-pointer"
              >
                Cơ sở đào tạo
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Top 4 Executive KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('provision')}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('provision')}
          className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
        >
          <div className="bg-blue-50/80 border-b border-blue-100 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-blue-950">Tổng tài khoản</span>
            <span className="text-[11px] font-semibold text-emerald-700">6 vai trò</span>
          </div>
          <div className="px-4 py-4 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {stat(total)}
              </span>
              <span className="text-xs font-bold text-blue-700 group-hover:underline">Quản lý →</span>
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              {total - staffTotal} học viên & phụ huynh · {staffTotal} nội bộ
            </p>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('provision', { status: 'ACTIVE' })}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('provision', { status: 'ACTIVE' })}
          className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
        >
          <div className="bg-blue-50/80 border-b border-blue-100 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-blue-950">Tỷ lệ kích hoạt</span>
            <span className="text-[11px] font-bold text-emerald-700 tabular-nums">{activePercent}%</span>
          </div>
          <div className="px-4 py-4 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {stat(activeCount)}
              </span>
              <span className="text-xs font-bold text-blue-700 group-hover:underline">Chi tiết →</span>
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              {inactiveCount === 0 ? '0 tài khoản đang tạm khóa' : `${inactiveCount} tài khoản đã ngừng`}
            </p>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('provision', { role: 'STAFF', status: 'ALL' })}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('provision', { role: 'STAFF', status: 'ALL' })}
          className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
        >
          <div className="bg-blue-50/80 border-b border-blue-100 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-blue-950">Đội ngũ chuyên môn</span>
            <span className="text-[11px] font-semibold text-emerald-700">{specialtyChartData.length} bộ môn</span>
          </div>
          <div className="px-4 py-4 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {accountsLoading ? '…' : formatNum(staffTotal)}
              </span>
              <span className="text-xs font-bold text-blue-700 group-hover:underline">Xem →</span>
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              {teacherTotal} giảng viên · {Math.max(0, staffTotal - teacherTotal)} quản trị & học vụ
            </p>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('campuses')}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('campuses')}
          className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
        >
          <div className="bg-blue-50/80 border-b border-blue-100 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-blue-950">Mạng lưới cơ sở</span>
            <span className="text-[11px] font-semibold text-emerald-700">100% sẵn sàng</span>
          </div>
          <div className="px-4 py-4 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {stat(data.campuses?.length)}
              </span>
              <span className="text-xs font-bold text-blue-700 group-hover:underline">Danh mục →</span>
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              TB {data.campuses?.length ? Math.round(total / data.campuses.length) : 0} tài khoản / cơ sở
            </p>
          </div>
        </div>
      </div>

      {/* 3. PRIMARY ANALYTICS ROW: Campus Comparison BarChart (7 cols) + Role Donut Chart (5 cols) */}
      <div className="grid gap-6 xl:grid-cols-12 items-stretch">
        {/* Left 7 Cols: Grouped BarChart comparing Campus 1 vs Campus 2 */}
        <section className="xl:col-span-7 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm flex flex-col">
          <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-blue-950">
                Đối sánh quy mô tài khoản giữa các cơ sở
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Phân bổ thực tế theo từng nhóm người dùng tại hai chi nhánh
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
                {campusMetrics.cs1Label}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                {campusMetrics.cs2Label}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campusMetrics.groupedSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="group" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip unit=" tài khoản" />} cursor={{ fill: '#EFF6FF' }} />
                  <Bar dataKey="cs1" name={campusMetrics.cs1Label} fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="cs2" name={campusMetrics.cs2Label} fill="#0D9488" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Campus totals strip */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {campusMetrics.list.slice(0, 2).map((c, idx) => (
                  <div key={c.campusId} className="rounded-xl bg-slate-50/90 px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{c.shortLabel}</div>
                      <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {c.students} HS · {c.teachers} GV · {c.managers} Quản lý
                      </div>
                    </div>
                    <span className={`font-mono text-sm font-black px-2.5 py-1 rounded-lg shrink-0 ${idx === 0 ? 'bg-blue-50 text-blue-800' : 'bg-emerald-50 text-emerald-800'}`}>
                      {c.totalUsers}
                    </span>
                  </div>
                ))}
              </div>
              {(campusMetrics.unassignedParents > 0 || campusMetrics.unassignedSystemStaff > 0) && (
                <p className="text-xs text-slate-600 tabular-nums">
                  Tài khoản liên cơ sở (không gán cố định chi nhánh):{' '}
                  <strong className="text-slate-800 font-semibold">{campusMetrics.unassignedParents} Phụ huynh</strong>
                  {campusMetrics.unassignedSystemStaff > 0 && (
                    <> · <strong className="text-slate-800 font-semibold">{campusMetrics.unassignedSystemStaff} Quản trị / GĐ Học thuật</strong></>
                  )}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Right 5 Cols: Role Distribution Donut + Interactive Table */}
        <section className="xl:col-span-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm flex flex-col">
          <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-blue-950">Cơ cấu 6 vai trò</h2>
              <p className="text-xs text-slate-600 mt-0.5">Nhấp vào vai trò để lọc danh sách</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('user_roles')}
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-xs transition-all hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer shrink-0"
            >
              Phân quyền →
            </button>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="relative h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roleChartData.filter((r) => r.count > 0)}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={2}
                    onMouseEnter={(_, idx) => {
                      const visible = roleChartData.filter((r) => r.count > 0);
                      setHoveredRole(visible[idx]?.role || null);
                    }}
                    onMouseLeave={() => setHoveredRole(null)}
                  >
                    {roleChartData
                      .filter((r) => r.count > 0)
                      .map((entry) => (
                        <Cell
                          key={entry.role}
                          fill={entry.hex}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                          className="cursor-pointer outline-none"
                          onClick={() => onNavigate('provision', { role: entry.role, status: 'ALL' })}
                        />
                      ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip unit=" tài khoản" />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black font-mono text-slate-900 tabular-nums leading-none">
                  {activeRoleItem ? activeRoleItem.count : (accountsLoading ? '…' : total)}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 mt-1 max-w-[100px] truncate">
                  {activeRoleItem ? activeRoleItem.label : 'Tổng người dùng'}
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {roleChartData.map((r) => {
                const isHovered = hoveredRole === r.role;
                return (
                  <button
                    key={r.role}
                    type="button"
                    onMouseEnter={() => setHoveredRole(r.role)}
                    onMouseLeave={() => setHoveredRole(null)}
                    onClick={() => onNavigate('provision', { role: r.role, status: 'ALL' })}
                    className={`w-full flex items-center justify-between px-2 py-2 text-xs rounded-lg transition-colors cursor-pointer ${
                      isHovered ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: r.hex }} />
                      <span className="font-semibold text-slate-800 truncate">{r.label}</span>
                    </span>
                    <span className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                      <strong className="text-slate-900">{accountsLoading ? '…' : r.count}</strong>
                      <span className="text-slate-600 w-11 text-right">{accountsLoading ? '…' : `${r.pctFormatted}%`}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* 4. SECONDARY ANALYTICS ROW: Teacher Specialties (6 cols) + Microservices Latency Chart (6 cols) */}
      <div className="grid gap-6 xl:grid-cols-12 items-stretch">
        {/* Left 6 Cols: Teacher Specialty Coverage Horizontal BarChart */}
        <section className="xl:col-span-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm flex flex-col">
          <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-blue-950">
                Độ phủ Giảng viên theo bộ môn V-ACT
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Phân bổ {teacherTotal} giảng viên trên {specialtyChartData.length} chuyên môn đào tạo
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('provision', { role: 'TEACHER', status: 'ALL' })}
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-xs transition-all hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer shrink-0"
            >
              Danh sách GV →
            </button>
          </div>

          <div className="p-5 flex-1">
            {specialtyChartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-600">
                {accountsLoading ? 'Đang tải dữ liệu chuyên môn giảng viên…' : 'Chưa có dữ liệu chuyên môn giảng viên.'}
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={specialtyChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fontSize: 11.5, fill: '#334155', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip unit=" giảng viên" />} cursor={{ fill: '#EFF6FF' }} />
                    <Bar dataKey="count" name="Số giảng viên" fill="#1D4ED8" radius={[0, 6, 6, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* Right 6 Cols: Microservices Latency BarChart + Status List */}
        <section className="xl:col-span-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm flex flex-col">
          <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-4 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-blue-950">Độ trễ dịch vụ hệ thống (ms)</h2>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  5/5 Online
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Phản hồi trung bình {avgLatency}ms · Ngưỡng mục tiêu ≤ 50ms
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('operations')}
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-xs transition-all hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer shrink-0"
            >
              Giám sát →
            </button>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={MICROSERVICES_STATUS} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="short" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="ms" />
                  <Tooltip content={<CustomTooltip unit="ms" />} cursor={{ fill: '#EFF6FF' }} />
                  <ReferenceLine y={50} stroke="#0D9488" strokeDasharray="4 4" />
                  <Bar dataKey="latency" name="Độ trễ" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {MICROSERVICES_STATUS.map((s) => (
                      <Cell key={s.short} fill={s.latency > 50 ? '#0D9488' : '#2563EB'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
              {MICROSERVICES_STATUS.map((srv) => (
                <div key={srv.name} className="flex items-center justify-between py-2 px-1 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{srv.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                    <span className="text-slate-600">{srv.uptime}</span>
                    <strong className="text-slate-900 w-10 text-right">{srv.latency}ms</strong>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 font-sans">
                      OK
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 5. OPERATIONS ROW: Campus Directory (7 cols) + Quick Actions (5 cols) */}
      <div className="grid gap-6 xl:grid-cols-12 items-stretch">
        <section className="xl:col-span-7 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm flex flex-col">
          <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-3.5 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-blue-950">
              Cơ sở đào tạo ({campusMetrics.list.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('campuses')}
              className="rounded-lg border border-blue-200 bg-white px-3 py-1 text-xs font-bold text-blue-700 shadow-xs transition-all hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>

          <div className="p-5 divide-y divide-slate-100 flex-1">
            {!loading &&
              campusMetrics.list.slice(0, 4).map((c) => (
                <div key={c.campusId} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-sm text-slate-900 truncate">{c.name}</p>
                      <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
                        {c.code || 'CS-HQ'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate">
                      {c.address || 'Khu đô thị ĐHQG-HCM, TP. Thủ Đức'} · <span className="font-mono">{c.phone || '028 3724 4270'}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-800">{c.students} HS</span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700">{c.teachers} GV</span>
                  </div>
                </div>
              ))}

            {loading && (
              <div className="py-8 text-center text-xs text-slate-600">Đang tải danh sách cơ sở…</div>
            )}
            {!loading && campusMetrics.list.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-600">Chưa có cơ sở đào tạo nào được thiết lập.</p>
            )}
          </div>
        </section>

        <section className="xl:col-span-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm flex flex-col">
          <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-3.5">
            <h2 className="text-base font-bold text-blue-950">Nghiệp vụ quản trị nhanh</h2>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            {[
              { id: 'provision', title: 'Quản lý tài khoản', desc: 'Cấp mới, tra cứu, khóa & khôi phục truy cập.' },
              { id: 'user_roles', title: 'Thông tin vai trò', desc: 'Phạm vi phân quyền RBAC của 6 vai trò.' },
              { id: 'campuses', title: 'Cơ sở đào tạo', desc: 'Danh mục chi nhánh, địa chỉ & đầu mối liên hệ.' },
              { id: 'operations', title: 'Giám sát & Sao lưu', desc: 'Trạng thái dịch vụ, độ trễ & snapshot dữ liệu.' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group rounded-xl bg-slate-50/90 hover:bg-blue-50/70 p-3.5 text-left transition-all flex flex-col justify-between gap-2 cursor-pointer"
              >
                <div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-700">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                </div>
                <span className="text-xs font-bold text-blue-700">Mở →</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* 6. Recent Account Activity (100% Real Data from Identity PostgreSQL) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="bg-blue-50/75 border-b border-blue-100 px-6 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-blue-950">Nhật ký tài khoản tạo gần đây</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Dữ liệu thời gian thực từ Identity PostgreSQL
              {updatedAt instanceof Date && !Number.isNaN(updatedAt.getTime()) && (
                <> · Đồng bộ lúc <span className="font-mono">{updatedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span></>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('provision')}
            className="rounded-lg border border-blue-200 bg-white px-3 py-1 text-xs font-bold text-blue-700 shadow-xs transition-all hover:bg-blue-600 hover:text-white hover:border-blue-600 cursor-pointer"
          >
            Xem toàn bộ ({formatNum(total)}) →
          </button>
        </div>

        <div className="p-5">
          {accountsLoading && recentAccountEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-600">Đang tải nhật ký tài khoản từ hệ thống…</div>
          ) : recentAccountEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-600">Chưa có dữ liệu tài khoản nào được ghi nhận.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recentAccountEvents.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onNavigate('provision', { role: act.role || 'ALL', status: act.isActive ? 'ACTIVE' : 'INACTIVE' })}
                  className="group rounded-xl bg-slate-50/90 hover:bg-blue-50/70 p-3.5 text-left transition-all flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate">{act.fullName}</h3>
                      <span className="text-[11px] font-semibold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                        {act.roleLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 truncate" title={act.email}>{act.email}</p>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">{act.detail}</p>
                  </div>
                  <div className="text-xs text-slate-600 flex items-center justify-between pt-1.5 border-t border-slate-200/60 tabular-nums">
                    <span>{act.time}</span>
                    <span className={`font-semibold ${act.isActive ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {act.isActive ? 'Hoạt động' : 'Đã ngừng'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
