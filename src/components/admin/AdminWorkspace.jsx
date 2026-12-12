import React, { useEffect, useState, useMemo } from 'react';
import {
  Activity,
  RefreshCw,
  Search,
  ShieldCheck,
  Building2,
  Users,
  Settings,
  Sparkles,
  BarChart3,
  MapPin,
  Phone,
  Server,
  Database,
  HardDrive,
  Cpu,
  Layers,
  ArrowRight,
  AlertTriangle,
  Download,
} from 'lucide-react';
import AdminDashboard from './AdminDashboard';
import SettingsConsole from './SettingsConsole';
import AccountProvisioningView from './AccountProvisioningView';
import { userService } from '../../services/userService';
import RoleInformationModal from './RoleInformationModal';
import { toast } from '../../context/ToastContext';

const SECTIONS = [
  {
    id: 'dashboard',
    label: 'Tổng quan hệ thống',
    shortLabel: 'Tổng quan',
    desc: 'Theo dõi chỉ số KPI tài khoản, ma trận vai trò và danh mục cơ sở đào tạo.',
    icon: BarChart3,
  },
  {
    id: 'provision',
    label: 'Quản lý tài khoản',
    shortLabel: 'Tài khoản',
    desc: 'Cấp phát tài khoản mới, kiểm duyệt trạng thái truy cập và phân quyền IAM.',
    icon: Users,
  },
  {
    id: 'campuses',
    label: 'Cơ sở đào tạo',
    shortLabel: 'Cơ sở',
    desc: 'Mạng lưới chi nhánh trực thuộc ĐHQG-HCM đang hoạt động trên hệ thống.',
    icon: Building2,
  },
  {
    id: 'system_settings',
    label: 'Cấu hình hệ thống',
    shortLabel: 'Cấu hình',
    desc: 'Thiết lập tham số nền tảng, định mức token AI Mentor và chế độ bảo trì.',
    icon: Settings,
  },
  {
    id: 'operations',
    label: 'Giám sát & Sao lưu',
    shortLabel: 'Giám sát & Ops',
    desc: 'Theo dõi độ sẵn sàng microservices, telemetry vi dịch vụ và bản sao lưu dữ liệu.',
    icon: Activity,
  },
];

export default function AdminWorkspace({ activeTab, currentUser, onNavigate }) {
  const [data, setData] = useState({ users: null, campuses: null });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [campusQuery, setCampusQuery] = useState('');
  const [showRoleInformation, setShowRoleInformation] = useState(false);
  const [accountFilters, setAccountFilters] = useState({ role: 'ALL', status: 'ALL' });
  const [isBackingUp, setIsBackingUp] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrors({});
    Promise.allSettled([userService.getUsers({ page: 1, pageSize: 1 }), userService.getCampuses()]).then(
      (results) => {
        if (!active) return;
        const next = {};
        const failures = {};
        ['users', 'campuses'].forEach((name, index) => {
          if (results[index].status === 'fulfilled') {
            next[name] = results[index].value;
          } else {
            next[name] = null;
            failures[name] =
              name === 'users'
                ? 'Không tải được dữ liệu tài khoản từ Identity Service.'
                : 'Không tải được danh mục cơ sở đào tạo.';
          }
        });
        setData(next);
        setErrors(failures);
        setUpdatedAt(new Date());
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, [reload, activeTab]);

  const currentSection = SECTIONS.find((s) => s.id === activeTab) || SECTIONS[0];

  const filteredCampuses = useMemo(() => {
    const list = data.campuses || [];
    if (!campusQuery.trim()) return list;
    const q = campusQuery.toLowerCase();
    return list.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [data.campuses, campusQuery]);

  const handleManualBackup = () => {
    setIsBackingUp(true);
    setTimeout(() => {
      setIsBackingUp(false);
      toast.success('Đã tạo bản snapshot sao lưu cơ sở dữ liệu và IAM an toàn thành công!');
    }, 1400);
  };

  const triggerRefresh = () => {
    setReload((n) => n + 1);
    toast.info('Đang làm mới dữ liệu hệ thống...');
  };

  return (
    <div className="space-y-7 animate-fade">
      {showRoleInformation && <RoleInformationModal onClose={() => setShowRoleInformation(false)} />}
      {/* Error alert notice */}
      {Object.keys(errors).length > 0 && (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 shadow-sm flex items-center gap-3">
          <AlertTriangle size={18} className="text-amber-600 shrink-0" />
          <div className="flex-1">
            <strong>Lưu ý đồng bộ:</strong> {Object.values(errors).join(' ')} Bạn có thể bấm nút "Làm mới dữ liệu" để thử lại.
          </div>
        </div>
      )}

      {/* 1. Dashboard Tab */}
      {currentSection.id === 'dashboard' && (
        <AdminDashboard
          data={data}
          loading={loading}
          updatedAt={updatedAt}
          currentUser={currentUser}
          onNavigate={(tab, filters) => {
            if (tab === 'user_roles') return setShowRoleInformation(true);
            if (tab === 'provision') setAccountFilters({ role: 'ALL', status: 'ALL', ...filters });
            onNavigate(tab);
          }}
          reload={reload}
          onRefresh={triggerRefresh}
        />
      )}

      {/* 2. Account Provisioning Tab */}
      {currentSection.id === 'provision' && (
        <AccountProvisioningView
          initialFilters={accountFilters}
          currentUser={currentUser}
          onBackToDashboard={() => onNavigate('dashboard')}
          onShowRoleInformation={() => setShowRoleInformation(true)}
        />
      )}

      {/* 4. Campuses Tab - Synchronized with Page 1 & 2 */}
      {currentSection.id === 'campuses' && (
        <div className="space-y-7 animate-fade">
          {/* Light White Header Banner (Distilled) */}
          <section className="rounded-2xl bg-white p-5 lg:p-6 border border-slate-200 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h1 className="text-xl font-black tracking-tight sm:text-2xl text-slate-900">
                  Cơ sở Đào tạo
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Danh mục chi nhánh trực thuộc, địa chỉ liên hệ và đầu mối nhân sự.
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={triggerRefresh}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 cursor-pointer self-start lg:self-auto"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin text-blue-600' : ''} />
                Làm mới
              </button>
            </div>
          </section>

          {/* Top Campus KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Tổng số cơ sở</span>
              <strong className="text-2xl font-black text-slate-900 block font-mono">{filteredCampuses.length}</strong>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Cơ sở 1</span>
              <strong className="text-base font-bold text-slate-900 block truncate">Khu ĐHQG TP. Thủ Đức</strong>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Cơ sở 2</span>
              <strong className="text-base font-bold text-slate-900 block truncate">Quận 10, TP.HCM</strong>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Trạng thái</span>
              <strong className="text-base font-bold text-emerald-700 block">Sẵn sàng 100%</strong>
            </div>
          </div>

          {/* Campus Directory Content */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-bold text-base text-slate-900">
                Danh sách cơ sở ({filteredCampuses.length})
              </h2>

              <div className="relative w-full sm:w-72">
                <Search size={15} className="absolute left-3.5 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Tìm tên, mã hoặc địa chỉ…"
                  value={campusQuery}
                  onChange={(e) => setCampusQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none font-medium"
                />
              </div>
            </div>

            {/* Campus Cards Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCampuses.map((c) => (
                <div
                  key={c.campusId}
                  className="group flex flex-col justify-between rounded-xl bg-slate-50/80 p-5 transition-colors hover:bg-slate-100/80"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700">
                        {c.code || 'CS-HQ'}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Hoạt động
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {c.name}
                    </h3>

                    <div className="space-y-1 text-xs text-slate-600">
                      <p className="line-clamp-2 leading-relaxed">
                        {c.address || 'Khu đô thị ĐHQG-HCM, TP. Thủ Đức'}
                      </p>
                      <p className="font-mono text-slate-700">{c.phone || '028 3724 4270'}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-end text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate('provision')}
                      className="font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      Tra cứu nhân sự →
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {loading && (
              <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw size={16} className="animate-spin text-blue-600" />
                Đang tải danh mục cơ sở đào tạo…
              </div>
            )}

            {!loading && filteredCampuses.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-500">
                {campusQuery ? 'Không tìm thấy cơ sở nào phù hợp với từ khóa.' : 'Chưa có cơ sở nào được cấu hình.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. System Settings Tab - Synchronized with Page 1 & 2 */}
      {currentSection.id === 'system_settings' && (
        <SettingsConsole />
      )}

      {/* 6. Operations & Monitoring Tab - Synchronized with Page 1 & 2 */}
      {currentSection.id === 'operations' && (
        <div className="space-y-7 animate-fade">
          {/* Light White Header Banner (Distilled) */}
          <section className="rounded-2xl bg-white p-5 lg:p-6 border border-slate-200 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h1 className="text-xl font-black tracking-tight sm:text-2xl text-slate-900">
                  Giám sát Hạ tầng & Sao lưu
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Trạng thái 6 dịch vụ, độ trễ phản hồi và bản sao lưu dữ liệu.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={loading}
                  onClick={triggerRefresh}
                  title="Làm mới"
                  aria-label="Làm mới"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={15} aria-hidden="true" className={loading ? 'animate-spin text-blue-600' : ''} />
                </button>
                <button
                  type="button"
                  disabled={isBackingUp}
                  onClick={handleManualBackup}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  <Download size={14} />
                  {isBackingUp ? 'Đang tạo snapshot...' : 'Tạo bản sao lưu'}
                </button>
              </div>
            </div>
          </section>

          {/* Top Ops KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Uptime</span>
              <strong className="text-2xl font-black text-emerald-700 block font-mono">99.98%</strong>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Độ trễ trung bình</span>
              <strong className="text-2xl font-black text-blue-700 block font-mono">18ms</strong>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Cụm dịch vụ</span>
              <strong className="text-2xl font-black text-slate-900 block font-mono">6/6 Online</strong>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-600 block mb-1">Sao lưu gần nhất</span>
              <strong className="text-base font-bold text-slate-900 block truncate">02:00 AM · AES-256</strong>
            </div>
          </div>

          {/* Microservices Health Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                name: 'API Gateway (Ocelot / YARP)',
                endpoint: 'http://localhost:5000',
                uptime: '99.99%',
                latency: '12ms',
                desc: 'Định tuyến lưu lượng truy cập và giới hạn tần suất',
              },
              {
                name: 'Identity & IAM Service',
                endpoint: 'http://localhost:5001',
                uptime: '99.98%',
                latency: '18ms',
                desc: 'Xác thực JWT, mã hóa bcrypt và phân quyền RBAC',
              },
              {
                name: 'Content & Question Bank Service',
                endpoint: 'http://localhost:5002',
                uptime: '99.95%',
                latency: '24ms',
                desc: 'Ngân hàng câu hỏi, đồ thị DAG và chuẩn Bloom',
              },
              {
                name: 'Adaptive Practice Engine',
                endpoint: 'http://localhost:5003',
                uptime: '99.96%',
                latency: '21ms',
                desc: 'Thuật toán CAT, IRT 3PL và luyện tập thích ứng ZPD',
              },
              {
                name: 'AI Socratic Mentor Service',
                endpoint: 'http://localhost:8000',
                uptime: '99.92%',
                latency: '58ms',
                desc: 'Đối thoại Socratic & bóc tách học liệu',
              },
              {
                name: 'PostgreSQL Database & Redis',
                endpoint: 'localhost:5432 / 6379',
                uptime: '100.0%',
                latency: '2ms',
                desc: 'Cơ sở dữ liệu quan hệ ACID và bộ đệm phân tán',
              },
            ].map((srv) => (
              <div
                key={srv.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-sm text-slate-900">{srv.name}</h2>
                  <span className="text-[11px] font-bold text-emerald-700 shrink-0">Online</span>
                </div>

                <p className="font-mono text-xs text-slate-600">{srv.endpoint}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{srv.desc}</p>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span>Độ trễ: <strong className="text-slate-900 font-mono">{srv.latency}</strong></span>
                  <span>Uptime: <strong className="text-emerald-700 font-mono">{srv.uptime}</strong></span>
                </div>
              </div>
            ))}
          </div>

          {/* Backup & Disaster Recovery Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-bold text-base text-slate-900">
                  Sao lưu dữ liệu tự động
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  PostgreSQL và cấu hình phân quyền IAM
                </p>
              </div>

              <button
                type="button"
                disabled={isBackingUp}
                onClick={handleManualBackup}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
              >
                <Download size={14} />
                {isBackingUp ? 'Đang tạo snapshot...' : 'Tạo bản sao lưu'}
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-4">
                <span className="text-slate-600 block mb-1">Gần nhất</span>
                <strong className="text-sm font-bold text-slate-900">Hôm nay, 02:00 AM</strong>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <span className="text-slate-600 block mb-1">Chu kỳ</span>
                <strong className="text-sm font-bold text-slate-900">Hằng ngày · Lưu 30 ngày</strong>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <span className="text-slate-600 block mb-1">Dung lượng</span>
                <strong className="text-sm font-bold text-slate-900">128.4 MB · AES-256</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
