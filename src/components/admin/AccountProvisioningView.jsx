import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Mail,
  Key,
  Sparkles,
  Search,
  CheckCircle2,
  AlertCircle,
  Copy,
  RefreshCw,
  GraduationCap,
  BookOpen,
  UserCheck,
  Briefcase,
  Crown,
  X,
  Check,
  Loader2,
  Archive,
  RotateCcw,
  UserX,
  AlertTriangle,
  ChevronDown,
  ArrowRight
} from 'lucide-react';
import { fetchAllAccounts, groupAccounts, filterAccounts } from '../../utils/accountDirectory';
import AccountPagination from './AccountPagination';
import { userService } from '../../services/userService';
import { PROVISIONING_FIELDS, validateProvisioningFields, getProvisioningApiFieldErrors } from '../../utils/provisioningFields';
import { getAccountRoles, accountRoleLabel } from '../../utils/accountRoles';
import { authService } from '../../services/authService';
import { validateEmailComprehensive } from '../../utils/emailValidator';
import { toast } from '../../context/ToastContext';

const ROLE_CONFIG = {
  TEACHER: {
    label: 'Giảng viên Cơ sở',
    code: 'TEACHER',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    avatarClass: 'from-blue-600 to-indigo-600 shadow-blue-500/20',
    icon: GraduationCap,
    desc: 'Giảng dạy, luyện thi chuyên sâu, chấm bài & hướng dẫn Socratic Live'
  },
  ACADEMIC_MANAGER: {
    label: 'Quản lý Học thuật Cơ sở',
    code: 'ACADEMIC_MANAGER',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
    avatarClass: 'from-amber-500 to-orange-600 shadow-amber-500/20',
    icon: Briefcase,
    desc: 'Điều phối lớp học, phân cụm học viên AI Clustering & quản trị cơ sở'
  },
  ACADEMIC_DIRECTOR: {
    label: 'Giám đốc Học thuật',
    code: 'ACADEMIC_DIRECTOR',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200/80',
    avatarClass: 'from-purple-600 to-indigo-700 shadow-purple-500/20',
    icon: Crown,
    desc: 'Toàn quyền học thuật liên cơ sở, phê duyệt ngân hàng câu hỏi & lộ trình'
  },
  ADMINISTRATOR: {
    label: 'Quản trị viên Hệ thống',
    code: 'ADMINISTRATOR',
    badgeClass: 'bg-slate-900 text-white border-slate-800',
    avatarClass: 'from-slate-700 to-slate-900 shadow-slate-500/20',
    icon: ShieldCheck,
    desc: 'Quản trị hệ thống, cấp phát tài khoản toàn quyền & bảo mật IAM'
  },
  PARENT: {
    label: 'Phụ huynh Học sinh',
    code: 'PARENT',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200/80',
    avatarClass: 'from-pink-500 to-rose-600 shadow-pink-500/20',
    icon: UserCheck,
    desc: 'Cổng theo dõi điểm ước lượng ĐGNL, tiến độ & cảnh báo AI'
  },
  STUDENT: {
    label: 'Học viên ĐGNL',
    code: 'STUDENT',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    avatarClass: 'from-emerald-500 to-teal-600 shadow-emerald-500/20',
    icon: BookOpen,
    desc: 'Luyện thi thích ứng ZPD, đề thi chẩn đoán & Socratic AI Tutor'
  }
};

const SPECIALTY_OPTIONS = [
  'Toán học',
  'Tư duy Logic & Phân tích số liệu',
  'Ngôn ngữ - Tiếng Việt',
  'Ngôn ngữ - Tiếng Anh',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Địa lý',
  'Giáo dục Kinh tế & Pháp luật',
];

function ModalRoundedSelect({
  label,
  required = false,
  icon: Icon,
  placeholder,
  value,
  options,
  onSelect,
  isOpen,
  onToggle,
  onClose,
  placement = 'down',
  ariaLabel,
  triggerProps = {},
  errorNode = null,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isOpen, onClose]);

  const selectedOption = options.find((opt) => opt.value === value) || null;

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <button
        type="button"
        {...triggerProps}
        aria-label={ariaLabel || label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`w-full min-w-0 flex items-center justify-between gap-2.5 cursor-pointer rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all focus:outline-none ${isOpen
          ? 'border-blue-400 bg-white text-slate-900 ring-4 ring-blue-500/10 shadow-xs'
          : 'border-slate-200/90 bg-slate-50/80 hover:bg-white hover:border-slate-300 text-slate-800'
          }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {Icon && <Icon className={`h-4 w-4 shrink-0 ${value ? 'text-blue-600' : 'text-slate-400'}`} />}
          <span className={`truncate ${selectedOption ? 'text-slate-900' : 'text-slate-400 font-medium'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={ariaLabel || label}
          className={`absolute left-0 right-0 z-40 rounded-2xl border border-slate-200/90 bg-white p-1.5 max-h-56 overflow-y-auto animate-fade-in ${placement === 'up'
            ? 'bottom-full mb-1.5 shadow-[0_-14px_34px_-8px_rgba(15,23,42,0.18),0_-4px_10px_-2px_rgba(15,23,42,0.06)]'
            : 'top-full mt-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.18),0_4px_10px_-2px_rgba(15,23,42,0.06)]'
            }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelect(opt.value);
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${isSelected
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                  }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
              </button>
            );
          })}
        </div>
      )}
      {errorNode}
    </div>
  );
}

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const getUnitDisplay = (user, primaryRole) => {
  const rawCampus = user.campusName || '';
  const shortCampus = rawCampus
    .replace('Cơ sở 1 - Khu đô thị ĐHQG-HCM, TP. Thủ Đức', 'Cơ sở 1 — ĐHQG TP. Thủ Đức')
    .replace('Cơ sở 2 - Quận 10, TP.HCM', 'Cơ sở 2 — Quận 10, TP.HCM');

  if (primaryRole === 'ACADEMIC_DIRECTOR') {
    return {
      title: 'Hội đồng Học thuật Toàn trường',
      subtitle: 'Điều phối đào tạo liên cơ sở',
      subtitleColor: 'text-purple-600'
    };
  }
  if (primaryRole === 'ADMINISTRATOR') {
    return {
      title: 'Trung tâm Quản trị Hệ thống (IAM)',
      subtitle: 'Toàn quyền cấu hình & bảo mật',
      subtitleColor: 'text-slate-500'
    };
  }
  if (primaryRole === 'PARENT') {
    return {
      title: 'Cổng Phụ huynh Đồng hành',
      subtitle: 'Theo dõi lộ trình & điểm số học viên',
      subtitleColor: 'text-pink-600'
    };
  }
  if (primaryRole === 'TEACHER') {
    return {
      title: shortCampus || 'Cơ sở 1 — ĐHQG TP. Thủ Đức',
      subtitle: user.specialty ? `Chuyên môn: ${user.specialty}` : 'Giảng viên luyện thi ĐGNL',
      subtitleColor: 'text-indigo-600'
    };
  }
  if (primaryRole === 'ACADEMIC_MANAGER') {
    return {
      title: shortCampus || 'Cơ sở 1 — ĐHQG TP. Thủ Đức',
      subtitle: 'Quản lý vận hành & ma trận lớp học',
      subtitleColor: 'text-amber-600'
    };
  }
  return {
    title: shortCampus || 'Cơ sở 1 — ĐHQG TP. Thủ Đức',
    subtitle: 'Học viên luyện thi V-ACT 2026',
    subtitleColor: 'text-emerald-600'
  };
};

export default function AccountProvisioningView({ currentUser, onShowRoleInformation, initialFilters }) {
  const [allUsers, setAllUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [campusFilter, setCampusFilter] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loadError, setLoadError] = useState('');
  const requestVersion = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [campuses, setCampuses] = useState([]);

  // Status & Role Filters
  const [selectedRole, setSelectedRole] = useState(initialFilters?.role || 'ALL');
  const [statusTab, setStatusTab] = useState(initialFilters?.status || 'ACTIVE'); // 'ACTIVE' | 'INACTIVE' | 'ALL'
  const [searchQuery, setSearchQuery] = useState('');


  // Status Action Modals (Soft Delete / Reactivate)
  const [deactivateModalUser, setDeactivateModalUser] = useState(null);
  const [reactivateModalUser, setReactivateModalUser] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    roleName: 'TEACHER',
    fullName: '',
    email: '',
    phone: '',
    campusId: '',
    specialty: '',
    password: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalCampusMenuOpen, setModalCampusMenuOpen] = useState(false);
  const [modalSpecialtyMenuOpen, setModalSpecialtyMenuOpen] = useState(false);
  useEffect(() => {
    if (!showModal && !deactivateModalUser && !reactivateModalUser) return;
    const handleEscape = (event) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      if (showModal) {
        if (modalCampusMenuOpen) {
          setModalCampusMenuOpen(false);
          return;
        }
        if (modalSpecialtyMenuOpen) {
          setModalSpecialtyMenuOpen(false);
          return;
        }
        if (!isSubmitting) setShowModal(false);
      } else if (!isUpdatingStatus) {
        if (reactivateModalUser) setReactivateModalUser(null);
        else setDeactivateModalUser(null);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [showModal, deactivateModalUser, reactivateModalUser, isSubmitting, isUpdatingStatus, modalCampusMenuOpen, modalSpecialtyMenuOpen]);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const provisionFormRef = useRef(null);
  const emailCheckVersion = useRef(0);
  const focusFieldError = (errors) => {
    const field = ['campusId', 'fullName', 'email', 'phone', 'specialty', 'password', 'roleName'].find(name => errors[name]);
    requestAnimationFrame(() => provisionFormRef.current?.querySelector(`[name="${field}"]`)?.focus());
  };
  const fieldError = (name) => fieldErrors[name] ? (
    <p id={`provision-${name}-error`} role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors[name]}</p>
  ) : null;
  const fieldProps = (name) => ({
    name,
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': fieldErrors[name] ? `provision-${name}-error` : undefined,
    style: fieldErrors[name] ? { borderColor: '#f43f5e' } : undefined,
  });
  const [successInfo, setSuccessInfo] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedEmailId, setCopiedEmailId] = useState(null);
  const [campusMenuOpen, setCampusMenuOpen] = useState(false);
  const campusMenuRef = useRef(null);

  useEffect(() => {
    if (!campusMenuOpen) return;
    const handlePointerDown = (event) => {
      if (campusMenuRef.current && !campusMenuRef.current.contains(event.target)) {
        setCampusMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCampusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [campusMenuOpen]);

  // Multi-layer Email Validation State
  const [emailValidationStatus, setEmailValidationStatus] = useState('idle'); // 'idle' | 'checking' | 'valid' | 'invalid'
  const [emailValidationMsg, setEmailValidationMsg] = useState('');
  const [emailSuggestedFix, setEmailSuggestedFix] = useState(null);

  const handleEmailBlur = async (rawEmail) => {
    const version = ++emailCheckVersion.current;
    const trimmed = (rawEmail || '').trim().toLowerCase();
    if (!trimmed) {
      setEmailValidationStatus('idle');
      setEmailValidationMsg('');
      setEmailSuggestedFix(null);
      return;
    }

    setEmailValidationStatus('checking');
    setEmailValidationMsg('');
    setEmailSuggestedFix(null);

    try {
      const res = await validateEmailComprehensive(trimmed, (em) =>
        authService.validateEmail(em)
      );
      if (version !== emailCheckVersion.current) return;

      if (res.isValid) {
        setEmailValidationStatus('valid');
        setEmailValidationMsg(res.message || 'Email hợp lệ (Máy chủ thư MX hoạt động).');
        setEmailSuggestedFix(null);
        setFieldErrors(previous => ({ ...previous, email: undefined }));
      } else {
        setEmailValidationStatus('invalid');
        setEmailValidationMsg(res.message || 'Email không hợp lệ.');
        setEmailSuggestedFix(res.suggestedEmail || null);
        setFieldErrors(previous => ({ ...previous, email: res.message || 'Email không hợp lệ.' }));
      }
    } catch {
      if (version !== emailCheckVersion.current) return;
      setEmailValidationStatus('idle');
    }
  };

  // Load Campuses & Users
  useEffect(() => {
    loadCampuses();
  }, []);

  useEffect(() => {
    loadUsers();
  }, []);


  const loadCampuses = async () => {
    try {
      const data = await userService.getCampuses();
      setCampuses(data || []);

    } catch (err) {
      console.warn('Lỗi tải cơ sở:', err);
      toast.error('Không tải được danh sách cơ sở. Vui lòng thử lại.');
    }
  };

  const loadUsers = async () => {
    const version = ++requestVersion.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const accounts = await fetchAllAccounts(params => userService.getUsers(params));
      if (version !== requestVersion.current) return;
      setAllUsers(accounts);
    } catch (err) {
      if (version !== requestVersion.current) return;
      setAllUsers([]);
      setLoadError('Không tải được danh sách tài khoản. Vui lòng thử lại.');
      console.warn('Lỗi tải danh sách người dùng:', err);
      toast.error('Không tải được danh sách tài khoản. Vui lòng thử lại.');
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchQuery.trim());
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let pass = 'Aa1@';
    for (let i = 0; i < 8; i++) {
      pass += chars.charAt(crypto.getRandomValues(new Uint32Array(1))[0] % chars.length);
    }
    setFormData(prev => ({ ...prev, password: pass }));
    setFieldErrors(previous => ({ ...previous, password: undefined }));
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateModalUser) return;
    if (deactivateModalUser.userId === (currentUser?.userId || currentUser?.id)) return;
    setIsUpdatingStatus(true);
    try {
      await userService.toggleUserStatus(deactivateModalUser.userId, false);
      toast.success(`Đã ngừng hoạt động và ẩn tài khoản ${deactivateModalUser.fullName || deactivateModalUser.email} khỏi danh sách chính!`);
      setDeactivateModalUser(null);
      await loadUsers();
    } catch (err) {
      const msg = err.response?.data?.error?.description || err.message || 'Lỗi khi ngừng hoạt động tài khoản';
      toast.error(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleConfirmReactivate = async () => {
    if (!reactivateModalUser) return;
    setIsUpdatingStatus(true);
    try {
      await userService.toggleUserStatus(reactivateModalUser.userId, true);
      toast.success(`Đã khôi phục tài khoản ${reactivateModalUser.fullName || reactivateModalUser.email} thành công!`);
      setReactivateModalUser(null);
      await loadUsers();
    } catch (err) {
      const msg = err.response?.data?.error?.description || err.message || 'Lỗi khi khôi phục tài khoản';
      toast.error(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSubmitProvision = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (isSubmitting) return;
    const errors = validateProvisioningFields(formData);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      focusFieldError(errors);
      return;
    }
    const trimmedEmail = formData.email.trim().toLowerCase();
    emailCheckVersion.current += 1;

    setIsSubmitting(true);

    try {
      // 1. Kiểm tra toàn diện tính hợp lệ của Email trước khi cấp
      const emailCheck = await validateEmailComprehensive(trimmedEmail, (em) =>
        authService.validateEmail(em)
      );

      if (!emailCheck.isValid) {
        setEmailValidationStatus('invalid');
        setEmailValidationMsg(emailCheck.message || 'Email không hợp lệ.');
        setEmailSuggestedFix(emailCheck.suggestedEmail || null);
        const errors = { email: emailCheck.message || 'Email không hợp lệ.' };
        setFieldErrors(errors);
        focusFieldError(errors);
        setIsSubmitting(false);
        return;
      }

      setEmailValidationStatus('valid');
      setEmailValidationMsg(emailCheck.message || 'Email hợp lệ.');

      // 2. Thực hiện gọi API cấp tài khoản
      const created = await userService.provisionUser({
        ...formData,
        email: trimmedEmail
      });

      setSuccessInfo({
        ...created,
        tempPassword: formData.password
      });

      // Refresh list
      loadUsers();
      setShowModal(false);
      toast.success(`Cấp phát tài khoản thành công cho ${created.fullName || trimmedEmail}!`);

      // Reset form
      setFormData({
        roleName: 'TEACHER',
        fullName: '',
        email: '',
        phone: '',
        campusId: '',
        specialty: '',
        password: ''
      });
      setEmailValidationStatus('idle');
      setEmailValidationMsg('');
      setEmailSuggestedFix(null);
    } catch (err) {
      const errors = getProvisioningApiFieldErrors(err);
      if (Object.keys(errors).length) {
        setFieldErrors(errors);
        focusFieldError(errors);
      } else {
        setErrorMsg(err.message || 'Không thể tạo tài khoản. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!successInfo) return;
    const text = `THÔNG TIN TÀI KHOẢN NỘI BỘ V-EVAL:\n- Họ tên: ${successInfo.fullName}\n- Email: ${successInfo.email}\n- Mật khẩu tạm thời: ${successInfo.tempPassword}\n- Vai trò: ${successInfo.roles?.join(', ')}\n- Cơ sở: ${successInfo.campusName || 'Hệ thống V-Eval'}\n- Cổng đăng nhập: http://localhost:5173/`;
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 3000);
  };

  const handleCopyEmail = (user) => {
    if (!user?.email) return;
    navigator.clipboard.writeText(user.email);
    setCopiedEmailId(user.userId);
    toast.success(`Đã sao chép email ${user.email}`);
    setTimeout(() => {
      setCopiedEmailId(prev => (prev === user.userId ? null : prev));
    }, 2000);
  };

  // Keep totals independent of the selected role and visible table page.
  const directory = useMemo(() => groupAccounts(allUsers), [allUsers]);
  const scopedUsers = useMemo(() => filterAccounts(allUsers, {
    status: statusTab, campusId: campusFilter, search: appliedSearch,
  }), [allUsers, statusTab, campusFilter, appliedSearch]);
  const roleGroups = useMemo(() => groupAccounts(scopedUsers), [scopedUsers]);
  const staffUsers = scopedUsers.filter(user => getAccountRoles(user).some(role =>
    ['TEACHER', 'ACADEMIC_MANAGER', 'ACADEMIC_DIRECTOR', 'ADMINISTRATOR'].includes(role)));
  const matchingUsers = selectedRole === 'STAFF' ? staffUsers : (roleGroups[selectedRole] || []);
  const totalCount = matchingUsers.length;
  const pageCount = Math.max(1, Math.ceil(totalCount / 50));
  const visiblePage = Math.min(page, pageCount);
  const users = matchingUsers.slice((visiblePage - 1) * 50, visiblePage * 50);
  const activeCount = allUsers.filter(user => user.isActive).length;
  const inactiveCount = allUsers.length - activeCount;
  const teacherCount = directory.TEACHER?.length || 0;
  const managerCount = new Set([
    ...(directory.ACADEMIC_MANAGER || []), ...(directory.ACADEMIC_DIRECTOR || []),
  ].map(user => user.userId)).size;

  const currentUserId = currentUser?.userId || currentUser?.id;
  const startItemIndex = totalCount === 0 ? 0 : (visiblePage - 1) * 50 + 1;
  const endItemIndex = Math.min(visiblePage * 50, totalCount);
  const selectedCampus = campuses.find(c => c.campusId === campusFilter) || null;
  const selectedCampusLabel = selectedCampus ? selectedCampus.name : 'Tất cả cơ sở';
  const statBarWidth = (count) => (
    allUsers.length > 0 && count > 0
      ? `${Math.max(8, Math.min(100, Math.round((count / allUsers.length) * 100)))}%`
      : '0%'
  );

  useEffect(() => {
    if (page !== visiblePage) setPage(visiblePage);
  }, [page, visiblePage]);

  return (
    <div className="space-y-6 animate-fade-in w-full pb-12">

      {/* Top Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 lg:p-8 text-white border border-indigo-900/60 shadow-2xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute right-56 -bottom-20 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 top-1/2 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full text-xs font-bold tracking-wide backdrop-blur-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Phân Hệ Quản Trị Cán Bộ & Cấp Phát Quyền (IAM)</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white flex flex-wrap items-center gap-3">
              <span>Cấp Phát Tài Khoản Nội Bộ Đa Vai Trò</span>
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold">
                Quản lý truy cập
              </span>
            </h1>
            <p className="text-slate-300 text-xs lg:text-sm max-w-2xl leading-relaxed">
              Khởi tạo trực tiếp tài khoản Giảng viên, Quản lý học thuật cơ sở và Giám đốc đào tạo. Tài khoản kích hoạt ngay lập tức mà không cần xác thực OTP email.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {onShowRoleInformation && (
              <button type="button" onClick={onShowRoleInformation} className="px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-2xl border border-slate-700 cursor-pointer">
                Thông tin vai trò
              </button>
            )}
            <button
              onClick={() => {
                setErrorMsg('');
                setFieldErrors({});
                setModalCampusMenuOpen(false);
                setModalSpecialtyMenuOpen(false);
                emailCheckVersion.current += 1;
                setEmailValidationStatus('idle');
                setEmailValidationMsg('');
                setEmailSuggestedFix(null);
                setShowModal(true);
                setFormData(prev => ({ ...prev, password: '' }));
              }}
              className="px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Cấp Tài Khoản Mới</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => { setStatusTab('ACTIVE'); setPage(1); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusTab('ACTIVE');
              setPage(1);
            }
          }}
          className={`group relative cursor-pointer overflow-hidden rounded-3xl border p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 ${statusTab === 'ACTIVE'
            ? 'border-emerald-300/90 bg-gradient-to-br from-emerald-50/75 via-white to-teal-50/45 shadow-[0_14px_32px_-10px_rgba(16,185,129,0.34),inset_0_1px_0_rgba(255,255,255,0.95)]'
            : 'border-slate-200/80 bg-gradient-to-br from-white via-white to-emerald-50/30 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] hover:border-emerald-300/80 hover:shadow-[0_14px_30px_-10px_rgba(16,185,129,0.24)]'
            }`}
          title="Bấm để lọc danh sách tài khoản đang hoạt động"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-500" />
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-400/20 blur-2xl transition-all duration-300 group-hover:bg-emerald-400/30" />
          <CheckCircle2
            size={72}
            className="pointer-events-none absolute -right-2 -bottom-3 text-emerald-500/[0.045] transition-all duration-500 group-hover:scale-110 group-hover:text-emerald-500/[0.08]"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 group-hover:text-emerald-700 transition-colors">
                Đang hoạt động
              </div>
              <div className="mt-1.5 text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {activeCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30 ring-4 ring-emerald-500/10 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="relative mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 shadow-[0_0_8px_rgba(16,185,129,0.45)] transition-all duration-500"
              style={{ width: statBarWidth(activeCount) }}
            />
          </div>
          <div className="relative mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/90 border border-emerald-200/70 px-2.5 py-0.5 font-bold text-emerald-700 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sẵn sàng truy cập</span>
            </span>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-indigo-50/35 p-4 sm:p-5 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300/80 hover:shadow-[0_14px_30px_-10px_rgba(79,70,229,0.24)]">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-400/20 blur-2xl transition-all duration-300 group-hover:bg-indigo-400/30" />
          <GraduationCap
            size={72}
            className="pointer-events-none absolute -right-2 -bottom-3 text-indigo-500/[0.045] transition-all duration-500 group-hover:scale-110 group-hover:text-indigo-500/[0.08]"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 group-hover:text-indigo-700 transition-colors">
                Giảng viên Cơ sở
              </div>
              <div className="mt-1.5 text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {teacherCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/30 ring-4 ring-indigo-500/10 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <GraduationCap size={20} />
            </div>
          </div>
          <div className="relative mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.45)] transition-all duration-500"
              style={{ width: statBarWidth(teacherCount) }}
            />
          </div>
          <div className="relative mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center rounded-full bg-indigo-50/90 border border-indigo-200/70 px-2.5 py-0.5 font-semibold text-indigo-700 shadow-2xs">
              Phụ trách các lớp luyện thi
            </span>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-amber-50/40 p-4 sm:p-5 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-300/80 hover:shadow-[0_14px_30px_-10px_rgba(245,158,11,0.26)]">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500" />
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-amber-400/20 blur-2xl transition-all duration-300 group-hover:bg-amber-400/30" />
          <Briefcase
            size={72}
            className="pointer-events-none absolute -right-2 -bottom-3 text-amber-500/[0.045] transition-all duration-500 group-hover:scale-110 group-hover:text-amber-500/[0.08]"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 group-hover:text-amber-700 transition-colors">
                Quản lý / Giám đốc
              </div>
              <div className="mt-1.5 text-2xl sm:text-[28px] leading-none font-black tracking-tight text-slate-900 font-mono tabular-nums">
                {managerCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/30 ring-4 ring-amber-500/10 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Briefcase size={20} />
            </div>
          </div>
          <div className="relative mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_8px_rgba(245,158,11,0.45)] transition-all duration-500"
              style={{ width: statBarWidth(managerCount) }}
            />
          </div>
          <div className="relative mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center rounded-full bg-amber-50/90 border border-amber-200/70 px-2.5 py-0.5 font-semibold text-amber-700 shadow-2xs">
              Học thuật & điều phối
            </span>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => { setStatusTab('INACTIVE'); setPage(1); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStatusTab('INACTIVE');
              setPage(1);
            }
          }}
          className={`group relative cursor-pointer overflow-hidden rounded-3xl border p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 ${statusTab === 'INACTIVE'
            ? 'border-rose-300/90 bg-gradient-to-br from-rose-50/75 via-white to-red-50/45 shadow-[0_14px_32px_-10px_rgba(244,63,94,0.34),inset_0_1px_0_rgba(255,255,255,0.95)]'
            : 'border-slate-200/80 bg-gradient-to-br from-white via-white to-rose-50/30 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] hover:border-rose-300/80 hover:shadow-[0_14px_30px_-10px_rgba(244,63,94,0.24)]'
            }`}
          title="Bấm để xem danh sách tài khoản đã ngừng hoạt động (đã ẩn)"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-400 via-red-500 to-rose-500" />
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-rose-400/20 blur-2xl transition-all duration-300 group-hover:bg-rose-400/30" />
          <Archive
            size={72}
            className="pointer-events-none absolute -right-2 -bottom-3 text-rose-500/[0.045] transition-all duration-500 group-hover:scale-110 group-hover:text-rose-500/[0.08]"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 group-hover:text-rose-700 transition-colors">
                Đã ngừng hoạt động
              </div>
              <div className="mt-1.5 text-2xl sm:text-[28px] leading-none font-black tracking-tight text-rose-700 font-mono tabular-nums">
                {inactiveCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-500 to-red-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/30 ring-4 ring-rose-500/10 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Archive size={20} />
            </div>
          </div>
          <div className="relative mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-400 to-red-500 shadow-[0_0_8px_rgba(244,63,94,0.45)] transition-all duration-500"
              style={{ width: statBarWidth(inactiveCount) }}
            />
          </div>
          <div className="relative mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center rounded-full bg-slate-100/90 border border-slate-200/70 px-2 py-0.5 font-medium text-slate-500">
              Bị ẩn
            </span>
            <span className="font-bold text-rose-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              Xem danh sách <ArrowRight size={12} />
            </span>
          </div>
        </div>
      </div>

      {/* Success Notification Banner after provision */}
      {successInfo && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
              <Check className="w-5 h-5 stroke-[3]" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-emerald-950 flex items-center gap-2">
                <span>Cấp phát tài khoản thành công cho:</span>
                <span className="text-emerald-700 underline font-mono">{successInfo.fullName}</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md">
                  {successInfo.roles?.join(', ')}
                </span>
              </div>
              <p className="text-xs text-emerald-800 mt-1">
                Email: <strong>{successInfo.email}</strong> • Mật khẩu tạm: <code className="bg-emerald-100/80 px-1.5 py-0.5 rounded font-mono font-bold">{successInfo.tempPassword}</code> • Cơ sở: <strong>{successInfo.campusName || 'Hệ thống V-Eval'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyCredentials}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey ? 'Đã sao chép!' : 'Sao chép thông tin bàn giao'}</span>
            </button>
            <button
              onClick={() => setSuccessInfo(null)}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Unified Command Toolbar: Status Switcher + Search + Role Filter Pills */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.05)] space-y-3.5">

        {/* Top Row: Segmented Status Switcher + Campus + Search Box */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-slate-100/85 rounded-2xl border border-slate-200/70 max-w-full overflow-x-auto no-scrollbar self-start">
            <button
              type="button"
              onClick={() => { setStatusTab('ACTIVE'); setPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${statusTab === 'ACTIVE'
                ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-900/5'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Đang hoạt động</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10.5px] bg-emerald-100/90 text-emerald-800 font-extrabold tabular-nums">
                {activeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setStatusTab('INACTIVE'); setPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${statusTab === 'INACTIVE'
                ? 'bg-white text-rose-700 shadow-sm ring-1 ring-slate-900/5'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Archive className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>Đã ngừng hoạt động (Ẩn)</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10.5px] bg-rose-100/90 text-rose-800 font-extrabold tabular-nums">
                {inactiveCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setStatusTab('ALL'); setPage(1); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${statusTab === 'ALL'
                ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5'
                : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Tất cả ({activeCount + inactiveCount})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 xl:flex-1 xl:justify-end">
            <div ref={campusMenuRef} className="relative w-full sm:w-44 shrink-0">
              <button
                type="button"
                aria-label="Lọc tài khoản theo cơ sở"
                aria-haspopup="listbox"
                aria-expanded={campusMenuOpen}
                onClick={() => setCampusMenuOpen(prev => !prev)}
                className={`w-full min-w-0 flex items-center justify-between gap-2 cursor-pointer rounded-2xl border py-2 pl-3 pr-2.5 text-xs font-semibold shadow-2xs transition-all ${campusMenuOpen || campusFilter
                  ? 'border-blue-400 bg-white text-slate-900 ring-3 ring-blue-500/15'
                  : 'border-slate-200/90 bg-slate-50/80 hover:bg-white text-slate-700 hover:border-slate-300'
                  }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Building2 className={`h-3.5 w-3.5 shrink-0 ${campusFilter ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span className="truncate">{selectedCampusLabel}</span>
                </span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 ${campusMenuOpen ? 'rotate-180 text-blue-600' : ''}`} />
              </button>

              {campusMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Danh sách cơ sở"
                  className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-30 w-full sm:w-76 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.16),0_4px_10px_-2px_rgba(15,23,42,0.06)] animate-fade-in"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={campusFilter === ''}
                    onClick={() => {
                      setCampusFilter('');
                      setPage(1);
                      setCampusMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${campusFilter === ''
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                  >
                    <span className="truncate">Tất cả cơ sở</span>
                    {campusFilter === '' && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                  </button>
                  {campuses.map((c) => {
                    const isSelected = campusFilter === c.campusId;
                    return (
                      <button
                        type="button"
                        key={c.campusId}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setCampusFilter(c.campusId);
                          setPage(1);
                          setCampusMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${isSelected
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                          }`}
                      >
                        <span className="truncate">{c.name}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Search & Refresh Actions */}
            <form onSubmit={handleSearchSubmit} className="flex min-w-0 flex-1 items-center gap-2 xl:max-w-[330px]">
              <div className="relative min-w-0 flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm Tên, Email, SĐT..."
                  className={`w-full pl-8.5 ${searchQuery ? 'pr-7' : 'pr-3'} py-2 text-xs bg-slate-50/80 border border-slate-200/90 rounded-xl font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-3 focus:ring-blue-500/15 focus:border-blue-500 focus:bg-white transition-all`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setAppliedSearch('');
                      setPage(1);
                    }}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="px-3.5 py-2 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Tìm kiếm
              </button>
              <button
                type="button"
                onClick={loadUsers}
                className="p-2 text-slate-500 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl shadow-2xs transition-all cursor-pointer shrink-0"
                title="Làm mới danh sách"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Row: Role Filter Pills (Wrap cleanly so no pill is cut off) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => { setSelectedRole('ALL'); setPage(1); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${selectedRole === 'ALL'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20 border border-transparent'
              : 'bg-slate-50/90 text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
              }`}
          >
            <span>Tất cả vai trò</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-extrabold tabular-nums ${selectedRole === 'ALL'
              ? 'bg-white/20 text-white'
              : 'bg-white text-slate-600 border border-slate-200/70'
              }`}>
              {scopedUsers.length}
            </span>
          </button>
          <button type="button" onClick={() => { setSelectedRole('STAFF'); setPage(1); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border cursor-pointer ${selectedRole === 'STAFF' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
            Cán bộ & Chuyên môn ({staffUsers.length})
          </button>
          {Object.entries(ROLE_CONFIG).map(([roleKey, conf]) => {
            const Icon = conf.icon;
            const isSelected = selectedRole === roleKey;
            const count = roleGroups[roleKey]?.length || 0;
            return (
              <button
                type="button"
                key={roleKey}
                onClick={() => { setSelectedRole(roleKey); setPage(1); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${isSelected
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20 border border-transparent'
                  : 'bg-slate-50/90 text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{conf.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-extrabold tabular-nums ${isSelected
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-slate-600 border border-slate-200/70'
                  }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {statusTab === 'INACTIVE' && (
          <div className="text-[11px] text-rose-700 font-medium flex items-center gap-2 px-3.5 py-2 bg-rose-50/80 rounded-xl border border-rose-200/70">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500" />
            <span>
              <strong>Kho lưu trữ tài khoản đã ngừng hoạt động:</strong> Các tài khoản tại đây đang bị vô hiệu hóa đăng nhập và tự động ẩn khỏi danh sách chính. Toàn bộ lịch sử bài thi và dữ liệu học tập được bảo toàn 100%.
            </span>
          </div>
        )}
      </div>

      {/* Main Users Data Table (Desktop/Tablet) + Card List (Mobile) */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_4px_24px_-6px_rgba(15,23,42,0.06)] overflow-hidden">
        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="p-4 space-y-3 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-32 rounded-md bg-slate-200/80" />
                    <div className="h-3 w-48 rounded-md bg-slate-100" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="h-6 w-28 rounded-full bg-slate-100" />
                  <div className="h-6 w-20 rounded-full bg-slate-100" />
                </div>
                <div className="h-9 w-full rounded-xl bg-slate-100" />
              </div>
            ))
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              {statusTab === 'INACTIVE' ? (
                <div className="space-y-1.5">
                  <Archive className="w-9 h-9 mx-auto text-slate-300 stroke-[1.5]" />
                  <div className="font-bold text-slate-700 text-sm">Không có tài khoản ngừng hoạt động phù hợp bộ lọc.</div>
                  <div className="text-xs text-slate-400">Thử thay đổi vai trò, cơ sở hoặc từ khóa tìm kiếm.</div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Users className="w-9 h-9 mx-auto text-slate-300 stroke-[1.5]" />
                  <div className="font-bold text-slate-700 text-sm">Không tìm thấy tài khoản nào phù hợp bộ lọc.</div>
                  <div className="text-xs text-slate-400">Thử thay đổi từ khóa tìm kiếm hoặc vai trò.</div>
                </div>
              )}
            </div>
          ) : (
            users.map((user) => {
              const primaryRole = getAccountRoles(user)[0] || '';
              const roleConf = ROLE_CONFIG[primaryRole] || {
                label: primaryRole || 'Chưa có thông tin vai trò',
                badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
                avatarClass: 'from-slate-600 to-slate-800',
                icon: Users
              };
              const RoleIcon = roleConf.icon;
              const unitInfo = getUnitDisplay(user, primaryRole);
              const isSelf = user.userId === currentUserId;
              const isEmailCopied = copiedEmailId === user.userId;

              return (
                <div key={user.userId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleConf.avatarClass || 'from-blue-600 to-indigo-600'} text-white font-black text-xs flex items-center justify-center shadow-xs ring-1 ring-inset ring-black/10`}>
                          {getInitials(user.fullName)}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${user.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 text-[13.5px] leading-snug flex items-center gap-1.5 truncate">
                          <span className="truncate">{user.fullName}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70 text-[10px] font-bold shrink-0">
                              Bạn
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-slate-500 flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className="truncate">{user.email}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyEmail(user)}
                            aria-label={`Sao chép email ${user.email}`}
                            className="p-0.5 text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
                          >
                            {isEmailCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {user.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50/90 text-emerald-700 border border-emerald-200/80 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Hoạt động</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50/90 text-rose-700 border border-rose-200/80 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>Ngừng</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${roleConf.badgeClass}`}>
                      <RoleIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{roleConf.label}</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium tabular-nums">
                      Tạo: {new Date(user.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </span>
                  </div>

                  <div className="text-xs bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-100">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{unitInfo.title}</span>
                    </div>
                    <div className={`text-[11px] font-semibold mt-0.5 pl-5 ${unitInfo.subtitleColor}`}>
                      {unitInfo.subtitle}
                    </div>
                  </div>

                  {user.isActive ? (
                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => setDeactivateModalUser(user)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border font-bold text-xs transition-all ${isSelf
                        ? 'border-slate-200/70 bg-slate-50 text-slate-400 cursor-not-allowed'
                        : 'border-slate-200/90 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 cursor-pointer'
                        }`}
                    >
                      <UserX className="w-3.5 h-3.5 shrink-0" />
                      <span>Ngừng hoạt động</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReactivateModalUser(user)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-700 font-bold text-xs transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Khôi phục tài khoản</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Desktop & Tablet Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/90 text-[11px] font-bold uppercase tracking-[0.05em] text-slate-500">
                <th className="py-3.5 pl-5 pr-3 whitespace-nowrap">Tài Khoản / Họ Tên</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Vai Trò (RBAC)</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Đơn Vị / Chuyên Môn</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Trạng Thái</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Ngày Tạo</th>
                <th className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap sticky right-0 bg-slate-50/95 backdrop-blur-xs xl:static xl:bg-transparent">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 pl-5 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
                        <div className="space-y-2">
                          <div className="h-3.5 w-28 rounded-md bg-slate-200/80" />
                          <div className="h-3 w-40 rounded-md bg-slate-100" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3"><div className="h-6 w-24 rounded-full bg-slate-100" /></td>
                    <td className="py-4 px-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-36 rounded-md bg-slate-200/70" />
                        <div className="h-3 w-24 rounded-md bg-slate-100" />
                      </div>
                    </td>
                    <td className="py-4 px-3"><div className="h-6 w-20 rounded-full bg-slate-100" /></td>
                    <td className="py-4 px-3"><div className="h-3.5 w-18 rounded-md bg-slate-100" /></td>
                    <td className="py-4 pl-3 pr-5 text-right"><div className="h-8 w-28 rounded-xl bg-slate-100 ml-auto" /></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    {statusTab === 'INACTIVE' ? (
                      <div className="space-y-1.5 py-4">
                        <Archive className="w-9 h-9 mx-auto text-slate-300 stroke-[1.5]" />
                        <div className="font-bold text-slate-700 text-sm">Không có tài khoản ngừng hoạt động phù hợp bộ lọc.</div>
                        <div className="text-xs text-slate-400">Thử thay đổi vai trò, cơ sở hoặc từ khóa tìm kiếm.</div>
                      </div>
                    ) : (
                      <div className="space-y-1.5 py-4">
                        <Users className="w-9 h-9 mx-auto text-slate-300 stroke-[1.5]" />
                        <div className="font-bold text-slate-700 text-sm">Không tìm thấy tài khoản nào phù hợp bộ lọc.</div>
                        <div className="text-xs text-slate-400">Thử thay đổi từ khóa tìm kiếm hoặc vai trò.</div>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const primaryRole = getAccountRoles(user)[0] || '';
                  const roleConf = ROLE_CONFIG[primaryRole] || {
                    label: primaryRole || 'Chưa có thông tin vai trò',
                    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
                    avatarClass: 'from-slate-600 to-slate-800',
                    icon: Users
                  };
                  const RoleIcon = roleConf.icon;
                  const unitInfo = getUnitDisplay(user, primaryRole);
                  const isSelf = user.userId === currentUserId;
                  const isEmailCopied = copiedEmailId === user.userId;

                  return (
                    <tr key={user.userId} className="hover:bg-slate-50/85 transition-colors duration-150 group">
                      {/* Column 1: Name, Avatar & Contact */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleConf.avatarClass || 'from-blue-600 to-indigo-600'} text-white font-black text-xs flex items-center justify-center shadow-xs ring-1 ring-inset ring-black/10`}>
                              {getInitials(user.fullName)}
                            </div>
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${user.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-slate-900 text-[13px] leading-snug flex items-center gap-1.5">
                              <span className="truncate max-w-[180px] xl:max-w-[220px]" title={user.fullName}>{user.fullName}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70 text-[10px] font-bold shrink-0">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 min-w-0">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[140px] xl:max-w-[170px]" title={user.email}>{user.email}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyEmail(user)}
                                title="Sao chép email"
                                aria-label={`Sao chép email ${user.email}`}
                                className={`p-0.5 rounded transition-all cursor-pointer shrink-0 ${isEmailCopied
                                  ? 'text-emerald-600 opacity-100'
                                  : 'text-slate-400 hover:text-slate-700 opacity-0 group-hover:opacity-100 focus:opacity-100'
                                  }`}
                              >
                                {isEmailCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              </button>
                              {user.phone && user.phone !== '0900000000' && (
                                <span className="text-slate-400 tabular-nums whitespace-nowrap hidden xl:inline">
                                  • {user.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Role Pill (Single-line strict) */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${roleConf.badgeClass}`}>
                          <RoleIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{roleConf.label}</span>
                        </span>
                      </td>

                      {/* Column 3: Unit / Campus & Specialty */}
                      <td className="py-3.5 px-3">
                        <div className="max-w-[180px] xl:max-w-[215px]">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5 text-xs" title={user.campusName || unitInfo.title}>
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{unitInfo.title}</span>
                          </div>
                          <div className={`text-[11px] font-semibold mt-0.5 pl-5 truncate ${unitInfo.subtitleColor}`} title={unitInfo.subtitle}>
                            {unitInfo.subtitle}
                          </div>
                        </div>
                      </td>

                      {/* Column 4: Active Status Badge (Single-line strict) */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {user.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50/90 text-emerald-700 border border-emerald-200/80 whitespace-nowrap shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                            <span>Hoạt động</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50/90 text-rose-700 border border-rose-200/80 whitespace-nowrap shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                            <span>Ngừng hoạt động</span>
                          </span>
                        )}
                      </td>

                      {/* Column 5: Created Date */}
                      <td className="py-3.5 px-3 text-xs text-slate-500 font-medium tabular-nums whitespace-nowrap">
                        {new Date(user.createdAt).toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric'
                        })}
                      </td>

                      {/* Column 6: Action Button (Sticky on narrow tablet, static on wide desktop) */}
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50 shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.08)] xl:static xl:bg-transparent xl:group-hover:bg-transparent xl:shadow-none">
                        {user.isActive ? (
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeactivateModalUser(user)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border font-bold text-[11.5px] transition-all whitespace-nowrap shrink-0 ${isSelf
                              ? 'border-slate-200/70 bg-slate-50 text-slate-400 cursor-not-allowed'
                              : 'border-slate-200/90 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 cursor-pointer shadow-2xs'
                              }`}
                            title={isSelf ? 'Không thể ngừng hoạt động tài khoản đang đăng nhập' : 'Ngừng hoạt động (Ẩn tài khoản khỏi hệ thống)'}
                          >
                            <UserX className="w-3.5 h-3.5 shrink-0" />
                            <span>Ngừng hoạt động</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReactivateModalUser(user)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-700 font-bold text-[11.5px] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                            title="Khôi phục tài khoản về trạng thái hoạt động"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>Khôi phục</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Integrated Table Footer: Result Count + Numbered Pagination */}
        <div className="border-t border-slate-200/80 bg-slate-50/60 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums">
              {totalCount > 0 ? (
                <>
                  Hiển thị <strong className="font-bold text-slate-700">{startItemIndex}–{endItemIndex}</strong> / <strong className="font-bold text-slate-700">{totalCount}</strong> tài khoản
                </>
              ) : (
                '0 tài khoản'
              )}
            </span>
          </div>

          <AccountPagination page={visiblePage} pageCount={pageCount} disabled={isLoading} onChange={setPage} />
        </div>
      </div>

      {loadError && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{loadError}</p>}

      {/* Provision New Account Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[calc(100dvh-2rem)] flex flex-col shadow-2xl border border-slate-200/80 overflow-hidden">

            {/* Modal Header */}
            <div className="shrink-0 flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-blue-50/40 to-white px-6 pt-5 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/25 ring-4 ring-blue-500/10">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Cấp Tài Khoản Mới
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tài khoản được kích hoạt ngay sau khi cấp thành công.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng form cấp tài khoản"
                disabled={isSubmitting}
                onClick={() => { if (!isSubmitting) setShowModal(false); }}
                className="p-2 text-slate-400 hover:text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/70 rounded-2xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form ref={provisionFormRef} noValidate data-inline-validation="true" onSubmit={handleSubmitProvision}
              onBlurCapture={(event) => {
                const name = event.target.name;
                if (name && name !== 'roleName' && event.target.tagName !== 'BUTTON') {
                  const errors = validateProvisioningFields({ ...formData, [name]: event.target.value });
                  setFieldErrors(previous => ({ ...previous, [name]: errors[name] }));
                }
              }}
              onChangeCapture={(event) => {
                const name = event.target.name;
                if (name === 'email') emailCheckVersion.current += 1;
                if (name && fieldErrors[name]) {
                  const errors = validateProvisioningFields({ ...formData, [name]: event.target.value });
                  setFieldErrors(previous => ({ ...previous, [name]: errors[name] }));
                }
              }} className="flex flex-col flex-1 min-h-0">
              <fieldset disabled={isSubmitting} className="contents">
              <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Role Selector Grid */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-2">
                    1. Chọn vai trò chức danh <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {['TEACHER', 'ACADEMIC_MANAGER', 'ACADEMIC_DIRECTOR'].map((roleKey) => {
                      const conf = ROLE_CONFIG[roleKey];
                      const isSelected = formData.roleName === roleKey;
                      const Icon = conf.icon;
                      return (
                        <button
                          type="button"
                          key={roleKey}
                          name="roleName"
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev, roleName: roleKey,
                              campusId: PROVISIONING_FIELDS[roleKey].campus ? prev.campusId : '',
                              specialty: ''
                            }));
                            setModalCampusMenuOpen(false);
                            setModalSpecialtyMenuOpen(false);
                            setFieldErrors(previous => ({ ...previous, roleName: undefined, campusId: undefined, specialty: undefined }));
                            setErrorMsg('');
                          }}
                          className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isSelected
                            ? 'bg-gradient-to-r from-blue-50 via-indigo-50/60 to-white border-blue-500 ring-2 ring-blue-500/15 shadow-xs'
                            : 'bg-slate-50/80 border-slate-200/90 hover:bg-white hover:border-slate-300'
                            }`}
                        >
                          <span className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isSelected
                            ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-xs'
                            : 'bg-white text-slate-500 border border-slate-200/80'
                            }`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <div className={`text-[11.5px] font-extrabold leading-tight ${isSelected ? 'text-blue-950' : 'text-slate-700'}`}>
                            {conf.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {fieldError('roleName')}
                {PROVISIONING_FIELDS[formData.roleName].note && (
                  <p className="rounded-2xl bg-blue-50/90 border border-blue-100 px-3.5 py-2.5 text-xs text-blue-800">
                    {PROVISIONING_FIELDS[formData.roleName].note}
                  </p>
                )}

                {/* Campus Selector (Custom Rounded Dropdown) */}
                {PROVISIONING_FIELDS[formData.roleName].campus && (
                  <ModalRoundedSelect
                    label={PROVISIONING_FIELDS[formData.roleName].campusLabel}
                    required
                    icon={Building2}
                    placeholder="Chọn cơ sở"
                    value={formData.campusId}
                    options={campuses.map(c => ({
                      value: c.campusId,
                      label: `${c.name} (${c.code})`,
                    }))}
                    isOpen={modalCampusMenuOpen}
                    onToggle={() => {
                      setModalSpecialtyMenuOpen(false);
                      setModalCampusMenuOpen(prev => !prev);
                    }}
                    onClose={() => setModalCampusMenuOpen(false)}
                    onSelect={(campusId) => {
                      setFormData(prev => ({ ...prev, campusId }));
                      setFieldErrors(previous => ({ ...previous, campusId: undefined }));
                      setErrorMsg('');
                    }}
                    triggerProps={fieldProps('campusId')}
                    errorNode={fieldError('campusId')}
                    ariaLabel={PROVISIONING_FIELDS[formData.roleName].campusLabel}
                  />
                )}

                {/* Full Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      {PROVISIONING_FIELDS[formData.roleName].nameLabel} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      {...fieldProps('fullName')}
                      value={formData.fullName}
                      onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                      placeholder="Ví dụ: Nguyễn Văn An"
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200/90 rounded-2xl font-semibold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:bg-white focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                      required
                    />
                    {fieldError('fullName')}
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      Email đăng nhập <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        {...fieldProps('email')}
                        value={formData.email}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, email: e.target.value }));
                          if (emailValidationStatus !== 'idle') setEmailValidationStatus('idle');
                          setEmailValidationMsg('');
                          setEmailSuggestedFix(null);
                          setErrorMsg('');
                        }}
                        onBlur={() => handleEmailBlur(formData.email)}
                        placeholder="hoten@example.com"
                        className={`w-full pl-3.5 pr-9 py-2.5 text-xs bg-slate-50/80 border rounded-2xl font-semibold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none transition-all ${emailValidationStatus === 'invalid'
                          ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:ring-4 focus:ring-rose-400/15'
                          : emailValidationStatus === 'valid'
                            ? 'border-emerald-500 bg-emerald-50/40 text-slate-900 focus:ring-4 focus:ring-emerald-500/15'
                            : 'border-slate-200/90 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10'
                          }`}
                        required
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {emailValidationStatus === 'checking' && (
                          <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                        )}
                        {emailValidationStatus === 'valid' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                        {emailValidationStatus === 'invalid' && (
                          <AlertCircle className="w-4 h-4 text-rose-600" />
                        )}
                      </div>
                      {fieldError('email')}
                    </div>

                    {/* Realtime Email Validation Feedback */}
                    {emailValidationStatus === 'checking' && (
                      <p className="text-[10.5px] font-bold text-blue-600 mt-1 flex items-center gap-1 animate-fade">
                        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                        <span>Đang kiểm tra email...</span>
                      </p>
                    )}
                    {emailValidationStatus === 'valid' && (
                      <p className="text-[10.5px] font-bold text-emerald-600 mt-1 flex items-center gap-1 animate-fade">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>{emailValidationMsg || 'Email hợp lệ (Máy chủ thư MX hoạt động)'}</span>
                      </p>
                    )}
                    {emailValidationStatus === 'invalid' && (
                      <div className="mt-1 space-y-1 animate-fade">
                        {emailSuggestedFix && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, email: emailSuggestedFix }));
                              handleEmailBlur(emailSuggestedFix);
                            }}
                            className="text-[10.5px] font-extrabold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-0.5 rounded-full transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <span>Sửa thành: <strong>{emailSuggestedFix}</strong></span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Phone & Specialty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                      Số điện thoại liên lạc <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      {...fieldProps('phone')}
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="0912345678"
                      className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200/90 rounded-2xl font-semibold text-slate-800 placeholder:font-medium placeholder:text-slate-400 focus:bg-white focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                    {fieldError('phone')}
                  </div>

                  {PROVISIONING_FIELDS[formData.roleName].specialty && (
                    <ModalRoundedSelect
                      label="Bộ môn / Chuyên môn"
                      required
                      icon={GraduationCap}
                      placeholder="Chọn bộ môn / chuyên môn"
                      value={formData.specialty}
                      options={SPECIALTY_OPTIONS.map(name => ({ value: name, label: name }))}
                      isOpen={modalSpecialtyMenuOpen}
                      onToggle={() => {
                        setModalCampusMenuOpen(false);
                        setModalSpecialtyMenuOpen(prev => !prev);
                      }}
                      onClose={() => setModalSpecialtyMenuOpen(false)}
                      onSelect={(specialty) => {
                        setFormData(prev => ({ ...prev, specialty }));
                        setFieldErrors(previous => ({ ...previous, specialty: undefined }));
                        setErrorMsg('');
                      }}
                      placement="up"
                      triggerProps={fieldProps('specialty')}
                      errorNode={fieldError('specialty')}
                      ariaLabel="Bộ môn / Chuyên môn"
                    />
                  )}
                </div>

                {/* Password Initial Setup */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-extrabold text-slate-700">
                      Mật khẩu khởi tạo <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="text-[11px] font-bold text-blue-700 bg-blue-50/90 hover:bg-blue-100 border border-blue-200/70 px-2.5 py-1 rounded-full flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Sinh mật khẩu mạnh</span>
                    </button>
                  </div>
                  <div className="relative">
                    <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      {...fieldProps('password')}
                      value={formData.password}
                      autoComplete="new-password"
                      minLength={8}
                      placeholder="Nhập mật khẩu khởi tạo"
                      onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200/90 rounded-2xl font-mono font-bold text-slate-800 placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:bg-white focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                      required
                    />
                  </div>
                  {fieldError('password')}
                  <p className="mt-1.5 text-[11px] text-slate-500">Ít nhất 8 ký tự, có chữ hoa, chữ thường và chữ số. Không có khoảng trắng ở đầu/cuối.</p>
                </div>

                {/* Notice */}
                <div className="flex items-start gap-2.5 px-3.5 py-2.5 bg-gradient-to-r from-blue-50/90 to-indigo-50/50 border border-blue-200/60 rounded-2xl text-[11px] text-blue-800 font-medium leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Kích hoạt trực tiếp:</strong> Tài khoản được cấp theo vai trò đã chọn và có thể đăng nhập ngay sau khi tạo thành công.
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              </fieldset>
              <div className="shrink-0 flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-slate-100 bg-slate-50/80">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => { if (!isSubmitting) setShowModal(false); }}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200/80 rounded-2xl transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang tạo tài khoản...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Xác Nhận Cấp Tài Khoản</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal xác nhận Ngừng hoạt động (Soft Delete / Inactive) */}
      {deactivateModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <UserX className="w-6 h-6 stroke-[2.5]" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">
                Xác Nhận Ngừng Hoạt Động Tài Khoản
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Tài khoản sẽ bị vô hiệu hóa đăng nhập và tự động ẩn khỏi danh sách hoạt động chính.
              </p>
            </div>

            {/* User summary card */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1.5 text-left">
              <div className="font-extrabold text-sm text-slate-900">{deactivateModalUser.fullName}</div>
              <div className="text-xs text-slate-600 font-mono flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{deactivateModalUser.email}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Vai trò: <span className="font-bold text-slate-700">{accountRoleLabel(deactivateModalUser)}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200/80 text-[11px] text-amber-800 leading-relaxed flex items-start gap-2.5 text-left">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Bảo toàn dữ liệu 100%:</strong> Không có dữ liệu nào bị xóa vĩnh viễn. Toàn bộ điểm thi, bài làm và lịch sử học tập được giữ nguyên. Bạn có thể khôi phục tài khoản bất kỳ lúc nào tại tab <em>"Đã ngừng hoạt động"</em>.
              </span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => setDeactivateModalUser(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={handleConfirmDeactivate}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-rose-600/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isUpdatingStatus ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang cập nhật...</span>
                  </>
                ) : (
                  <>
                    <UserX className="w-4 h-4" />
                    <span>Xác Nhận Ngừng</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal xác nhận Khôi phục hoạt động */}
      {reactivateModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <RotateCcw className="w-6 h-6 stroke-[2.5]" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">
                Khôi Phục Trạng Thái Hoạt Động
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Kích hoạt lại tài khoản và đưa người dùng trở về danh sách hoạt động chính.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1.5 text-left">
              <div className="font-extrabold text-sm text-slate-900">{reactivateModalUser.fullName}</div>
              <div className="text-xs text-slate-600 font-mono flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{reactivateModalUser.email}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Vai trò: <span className="font-bold text-slate-700">{accountRoleLabel(reactivateModalUser)}</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200/80 text-[11px] text-emerald-800 leading-relaxed flex items-start gap-2.5 text-left">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Sau khi khôi phục, tài khoản có thể đăng nhập lại ngay lập tức và hiển thị trong danh sách <em>"Tài Khoản Đang Hoạt Động"</em>.
              </span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => setReactivateModalUser(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={handleConfirmReactivate}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isUpdatingStatus ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang khôi phục...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    <span>Khôi Phục Ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
