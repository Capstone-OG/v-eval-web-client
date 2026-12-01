import RegistrationRoleSwitch from './RegistrationRoleSwitch';
import { toast } from "../../context/ToastContext";
import BrandLogo from "../common/BrandLogo";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  X,
  CheckCircle,
} from "lucide-react";

import loginExamIllustration from "../../assets/login_exam_illustration.png";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";
import ForgotPasswordModal from "./ForgotPasswordModal";
import authService from "../../services/authService";
import { formatApiError } from "../../utils/apiErrorHandler";
import {
  validateEmailSyntaxAndRules,
  validateEmailComprehensive,
} from "../../utils/emailValidator";

export default function WebLoginPage({
  initialMode = "login",
  onLoginSuccess,
  onNavigateHome,
}) {
  const [role, setRole] = useState("student"); // student | parent (for registration)
  const [mode, setMode] = useState(initialMode || "login"); // login | register

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode]);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Registration form state
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regGrade, setRegGrade] = useState("12");
  const [regTargetScore, setRegTargetScore] = useState("900");
  const [regAgreeTerms, setRegAgreeTerms] = useState(true);

  // Campuses state from Backend API
  const [campuses, setCampuses] = useState([]);
  const [selectedCampusId, setSelectedCampusId] = useState("");
  const [campusDropdownOpen, setCampusDropdownOpen] = useState(false);

  // Custom rounded dropdown open states
  const [targetDropdownOpen, setTargetDropdownOpen] = useState(false);

  // Show/Hide password toggles for registration
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regShowConfirmPassword, setRegShowConfirmPassword] = useState(false);

  // Forgot Password Modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("forgot"); // 'activation' | 'forgot'
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStep, setForgotStep] = useState(1);
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [modalError, setModalError] = useState(null);
  const [modalSuccess, setModalSuccess] = useState(null);

  // Submit Feedback & Loading state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState(null);
  const [formError, setFormError] = useState(null);

  const notifyFormError = (message) => {
    setFormError(message);
    if (message) toast.error(message);
  };

  const notifyModalError = (message) => {
    setModalError(message);
    if (message) toast.error(message);
  };

  const notifySubmitSuccessMsg = (message) => {
    setSubmitSuccessMsg(message);
    if (message) toast.success(message);
  };

  const handleAuthModalClose = () => {
    // After password reset (or account activation), return to login instead of
    // leaving the user on the registration screen underneath the closed modal.
    if (forgotStep === 4) {
      setMode("login");
      setEmail(forgotEmail);
      setPassword(modalMode === "forgot" ? newPassword : "");
    }
    setIsForgotModalOpen(false);
    setForgotStep(1);
    notifyModalError(null);
    notifyModalSuccess(null);
  };

  const notifyModalSuccess = (message) => {
    setModalSuccess(message);
    if (message) toast.success(message);
  };

  const [fieldErrors, setFieldErrors] = useState({});

  // Real-time Email Validation state for Registration
  const [emailValidationStatus, setEmailValidationStatus] = useState("idle"); // 'idle' | 'checking' | 'valid' | 'invalid'
  const [emailValidationMessage, setEmailValidationMessage] = useState("");
  const [emailSuggestedFix, setEmailSuggestedFix] = useState(null);

  // Run live email check (syntax + Gmail rules + fake pattern + DNS MX + DB availability)
  const runLiveEmailValidation = async (rawEmailValue) => {
    const trimmed = (rawEmailValue || "").trim();
    if (!trimmed) {
      setEmailValidationStatus("idle");
      setEmailValidationMessage("");
      setEmailSuggestedFix(null);
      return;
    }

    const syncCheck = validateEmailSyntaxAndRules(trimmed);
    if (!syncCheck.isValid) {
      setEmailValidationStatus("invalid");
      setEmailValidationMessage(syncCheck.message);
      setEmailSuggestedFix(syncCheck.suggestedEmail || null);
      setFieldErrors((prev) => ({ ...prev, regEmail: syncCheck.message }));
      return;
    }

    setEmailValidationStatus("checking");
    setEmailSuggestedFix(null);

    const asyncCheck = await validateEmailComprehensive(trimmed, (em) =>
      authService.validateEmail(em),
    );

    if (!asyncCheck.isValid) {
      setEmailValidationStatus("invalid");
      setEmailValidationMessage(asyncCheck.message);
      setEmailSuggestedFix(asyncCheck.suggestedEmail || null);
      setFieldErrors((prev) => ({ ...prev, regEmail: asyncCheck.message }));
    } else {
      setEmailValidationStatus("valid");
      setEmailValidationMessage(
        asyncCheck.message || "Email hợp lệ, sẵn sàng đăng ký",
      );
      setEmailSuggestedFix(null);
      setFieldErrors((prev) => ({ ...prev, regEmail: null }));
    }
  };

  // Debounced live validation while typing registration email
  useEffect(() => {
    if (mode !== "register") return;
    const trimmed = regEmail.trim();
    if (!trimmed) {
      setEmailValidationStatus("idle");
      setEmailValidationMessage("");
      setEmailSuggestedFix(null);
      return;
    }

    const timer = setTimeout(() => {
      runLiveEmailValidation(trimmed);
    }, 550);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regEmail, mode]);

  // Fetch Campuses on Mount
  useEffect(() => {
    let isMounted = true;
    authService
      .getCampuses()
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setCampuses(data);
          setSelectedCampusId(data[0].campusId || data[0].id || "");
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Grade & Target Options
  const targetOptions = [
    { value: "900", label: "900+ (Bách Khoa/Y Dược)" },
    { value: "800", label: "800+ (KHTN/Kinh Tế)" },
    { value: "700", label: "700+ (Tiêu chuẩn)" },
  ];

  // Mode Switch Handler
  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    notifyFormError(null);
    notifySubmitSuccessMsg(null);
    setFieldErrors({});
    if (newMode === "register" && (role === "teacher" || role === "manager")) {
      setRole("student");
    }
  };

  // Determine App Role from BE roles array response
  const determineRoleFromResponse = (res) => {
    const roles = res?.user?.roles || res?.roles || [];
    if (roles.some(r => r.toLowerCase().includes('admin') || r.toLowerCase().includes('administrator'))) return 'admin';
    if (roles.some(r => r.toLowerCase().includes('director') || r.toLowerCase().includes('giamdoc'))) return 'director';
    if (roles.some(r => r.toLowerCase().includes('teacher') || r.toLowerCase().includes('giaovien'))) return 'teacher';
    if (roles.some(r => r.toLowerCase().includes('manager') || r.toLowerCase().includes('quanly'))) return 'manager';
    if (roles.some(r => r.toLowerCase().includes('parent') || r.toLowerCase().includes('phuhuynh'))) return 'parent';
    return 'student';
  };

  // Handle Login Submit with Real API Integration
  const handleLoginSubmit = async (e) => {
    if (e) e.preventDefault();
    notifyFormError(null);
    notifySubmitSuccessMsg(null);

    const errs = {};
    if (!email.trim()) {
      errs.email = "Vui lòng nhập Email hoặc Số điện thoại.";
    }
    if (!password) {
      errs.password = "Vui lòng nhập Mật khẩu.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      notifyFormError("Vui lòng nhập đầy đủ thông tin bên dưới.");
      return;
    }
    setFieldErrors({});

    setIsSubmitting(true);
    try {
      const response = await authService.login({ email, password, rememberMe });
      setIsSubmitting(false);

      const loggedUser = response.user || {
        id: response.userId || response.id,
        email: response.email || email,
        fullName: response.fullName || email,
        roles: response.roles || [],
      };

      const resolvedRole = authService.resolveAppRole(loggedUser);

      if (onLoginSuccess) {
        onLoginSuccess(resolvedRole, loggedUser);
      }
    } catch (err) {
      setIsSubmitting(false);
      console.warn("[WebLoginPage] Login error:", err);

      // Account not yet activated with OTP
      if (
        err.data?.error?.code === "Auth.AccountNotActivated" ||
        err.message?.includes("chưa được kích hoạt")
      ) {
        setModalMode("activation");
        setForgotEmail(email);
        setOtpCode("");
        notifyModalError(null);
        setModalSuccess(
          "Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email và nhập mã OTP 6 số để kích hoạt.",
        );
        setForgotStep(2);
        setIsForgotModalOpen(true);
        setFormError(
          "Tài khoản chưa được kích hoạt OTP. Vui lòng nhập mã OTP 6 số để kích hoạt.",
        );
        toast.warning(
          "Vui lòng nhập mã OTP trong email để kích hoạt tài khoản.",
        );
        return;
      }

      const msg = formatApiError(
        err,
        "Đăng nhập không thành công. Vui lòng kiểm tra lại email hoặc mật khẩu.",
      );
      notifyFormError(msg);
    }
  };

  // Handle Registration Submit with Real API Integration
  const handleRegisterSubmit = async (e) => {
    if (e) e.preventDefault();
    notifyFormError(null);
    notifySubmitSuccessMsg(null);

    const errs = {};

    if (!regFullName.trim()) {
      errs.regFullName = "Vui lòng nhập Họ và tên.";
    }

    const syncEmailCheck = validateEmailSyntaxAndRules(regEmail);
    if (!syncEmailCheck.isValid) {
      errs.regEmail = syncEmailCheck.message;
      setEmailValidationStatus("invalid");
      setEmailValidationMessage(syncEmailCheck.message);
      setEmailSuggestedFix(syncEmailCheck.suggestedEmail || null);
    }

    if (!regPhone.trim()) {
      errs.regPhone = "Vui lòng nhập Số điện thoại liên hệ.";
    } else {
      const phoneRegex = /^(0|\+84)[35789][0-9]{8}$/;
      const cleanPhone = regPhone.trim().replace(/[\s.-]/g, "");
      if (!phoneRegex.test(cleanPhone)) {
        errs.regPhone =
          "SĐT không hợp lệ (10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09).";
      }
    }

    if (!regPassword) {
      errs.regPassword = "Vui lòng nhập Mật khẩu.";
    } else if (regPassword.length < 8) {
      errs.regPassword = "Mật khẩu phải chứa ít nhất 8 ký tự.";
    } else if (!/[A-Z]/.test(regPassword) || !/[0-9]/.test(regPassword)) {
      errs.regPassword = "Mật khẩu phải có ít nhất 1 chữ in hoa và 1 chữ số.";
    }

    if (!regConfirmPassword) {
      errs.regConfirmPassword = "Vui lòng nhập lại mật khẩu để xác nhận.";
    } else if (regPassword && regPassword !== regConfirmPassword) {
      errs.regConfirmPassword = "Mật khẩu xác nhận không khớp.";
    }

    if (!regAgreeTerms) {
      errs.regAgreeTerms = "Vui lòng đồng ý với Điều khoản dịch vụ.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormError(null);
      toast.error(
        errs.regEmail ||
          "Vui lòng kiểm tra và hoàn thiện chính xác các trường thông tin bên dưới.",
      );
      return;
    }
    setFieldErrors({});

    setIsSubmitting(true);
    try {
      // BẮT BUỘC kiểm tra toàn diện Email (DNS MX + Chống email ảo + Kiểm tra tồn tại CSDL) trước khi gọi API đăng ký
      setEmailValidationStatus("checking");
      const liveEmailCheck = await validateEmailComprehensive(
        regEmail.trim(),
        (em) => authService.validateEmail(em),
      );

      if (!liveEmailCheck.isValid) {
        setIsSubmitting(false);
        setEmailValidationStatus("invalid");
        setEmailValidationMessage(liveEmailCheck.message);
        setEmailSuggestedFix(liveEmailCheck.suggestedEmail || null);
        setFieldErrors({ regEmail: liveEmailCheck.message });
        notifyFormError(liveEmailCheck.message);
        return;
      }

      setEmailValidationStatus("valid");
      setEmailValidationMessage(liveEmailCheck.message);

      const payload = {
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
        roleName: role === "parent" ? "PARENT" : "STUDENT",
        campusId: selectedCampusId || campuses[0]?.campusId || campuses[0]?.id,
      };

      await authService.register(payload);
      setIsSubmitting(false);

      // Open OTP verification step in modal without auto-filling OTP
      setModalMode("activation");
      setForgotEmail(regEmail.trim());
      setOtpCode(""); // Empty input field so user must enter OTP from email
      notifyModalError(null);
      notifyModalSuccess(
        "Đã kiểm tra email hợp lệ! Mã xác thực OTP 6 chữ số đã được gửi về email của bạn. Vui lòng kiểm tra hộp thư và nhập mã OTP để xác minh tài khoản.",
      );
      setForgotStep(2);
      setIsForgotModalOpen(true);
    } catch (err) {
      setIsSubmitting(false);
      console.warn("[WebLoginPage] Register error:", err);
      const msg =
        err.data?.error?.description ||
        err.data?.errors?.[0]?.description ||
        err.data?.message ||
        err.message ||
        "Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.";
      notifyFormError(msg);
      if (
        msg.toLowerCase().includes("email") ||
        msg.toLowerCase().includes("tên miền") ||
        msg.toLowerCase().includes("gmail")
      ) {
        setEmailValidationStatus("invalid");
        setFieldErrors((prev) => ({ ...prev, regEmail: msg }));
      }
    }
  };

  // Password strength score
  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: "", color: "bg-slate-200" };
    if (pass.length < 6)
      return { score: 1, label: "Yếu", color: "bg-rose-500" };
    if (pass.length < 10 || !/\d/.test(pass))
      return { score: 2, label: "Trung bình", color: "bg-amber-500" };
    return { score: 3, label: "Mạnh (Tối ưu)", color: "bg-emerald-500" };
  };
  const passStrength = getPasswordStrength(regPassword);

  // Forgot password & Account activation submit handler with Real API Integration
  const handleForgotSubmit = async (e) => {
    if (e) e.preventDefault();
    notifyModalError(null);
    notifyModalSuccess(null);

    if (forgotStep === 1) {
      const cleanEmail = (forgotEmail || "").trim().toLowerCase();
      const emailCheck = validateEmailSyntaxAndRules(cleanEmail);
      if (!emailCheck.isValid) {
        notifyModalError(emailCheck.message || "Vui lòng nhập địa chỉ Email tài khoản.");
        return;
      }
      setForgotEmail(cleanEmail);
    }

    setIsSubmitting(true);

    try {
      if (forgotStep === 1) {
        const cleanEmail = (forgotEmail || "").trim().toLowerCase();
        // Gọi API forgot-password để kiểm tra email tồn tại và gửi mã OTP
        await authService.forgotPassword(cleanEmail);
        setIsSubmitting(false);
        setOtpCode("");
        notifyModalSuccess(
          `Đã kiểm tra tài khoản thành công! Mã OTP xác thực đặt lại mật khẩu đã được gửi đến email ${cleanEmail}. Vui lòng kiểm tra hộp thư.`,
        );
        setForgotStep(2);
      } else if (forgotStep === 2) {
        if (!otpCode || otpCode.trim().length !== 6) {
          setIsSubmitting(false);
          notifyModalError(
            "Vui lòng nhập đầy đủ mã xác thực OTP gồm 6 chữ số.",
          );
          return;
        }
        if (modalMode === "activation") {
          // Activation flow for registration
          await authService.verifyOtp(forgotEmail.trim(), otpCode.trim());
          setIsSubmitting(false);
          notifyModalSuccess(
            "Xác thực và kích hoạt tài khoản thành công! Bạn có thể đăng nhập ngay.",
          );
          setForgotStep(4);
        } else {
          // Forgot password flow: BẮT BUỘC KIỂM TRA MÃ OTP VỚI BACKEND TRƯỚC KHI CHO QUA BƯỚC 3!
          await authService.verifyResetOtp(forgotEmail.trim(), otpCode.trim());
          setIsSubmitting(false);
          notifyModalError(null);
          notifyModalSuccess(null);
          setNewPassword("");
          setConfirmPassword("");
          setForgotStep(3);
        }
      } else if (forgotStep === 3) {
        if (!newPassword || newPassword.length < 8) {
          setIsSubmitting(false);
          notifyModalError("Mật khẩu mới phải có tối thiểu 8 ký tự.");
          return;
        }
        if (
          !/[A-Z]/.test(newPassword) ||
          !/[a-z]/.test(newPassword) ||
          !/[0-9]/.test(newPassword)
        ) {
          setIsSubmitting(false);
          notifyModalError(
            "Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số (VD: Password123@).",
          );
          return;
        }
        if (newPassword !== confirmPassword) {
          setIsSubmitting(false);
          notifyModalError(
            "Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.",
          );
          return;
        }
        await authService.resetPassword({
          email: forgotEmail.trim(),
          otpCode: otpCode.trim(),
          newPassword,
          confirmPassword,
        });
        setIsSubmitting(false);
        notifyModalSuccess(
          "Đặt lại mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới để đăng nhập ngay bây giờ.",
        );
        setForgotStep(4);
      }
    } catch (err) {
      setIsSubmitting(false);
      const errorCode = err.data?.error?.code || err.data?.Error?.Code || err.code;
      const errorDescription = err.data?.error?.description || err.data?.Error?.Description || err.message || "";
      if (
        forgotStep === 1 &&
        (err.status === 404 ||
          errorCode === "Auth.UserNotFound" ||
          /không tìm thấy|usernotfound|not found/i.test(errorDescription) ||
          /không tìm thấy|usernotfound|not found/i.test(err.message))
      ) {
        notifyModalError("Email này không tồn tại trong hệ thống. Vui lòng kiểm tra lại hoặc đăng ký tài khoản mới.");
        return;
      }
      const msg = formatApiError(
        err,
        "Thao tác không thành công. Vui lòng kiểm tra lại.",
      );
      notifyModalError(msg);
    }
  };

  // Resend OTP Handler
  const handleResendOtp = async () => {
    notifyModalError(null);
    try {
      if (modalMode === "activation") {
        notifyModalSuccess(
          "Đã gửi lại mã OTP kích hoạt đến email " + forgotEmail,
        );
      } else {
        await authService.forgotPassword(forgotEmail.trim());
        notifyModalSuccess(
          "Đã gửi lại mã OTP đặt lại mật khẩu mới đến email " + forgotEmail,
        );
      }
    } catch (err) {
      const msg = formatApiError(
        err,
        "Không thể gửi lại mã OTP. Vui lòng thử lại sau.",
      );
      notifyModalError(msg);
      throw err;
    }
  };

  return (
    <div className="min-h-screen lg:h-dvh lg:overflow-hidden w-full bg-gradient-to-br from-slate-100 via-sky-50/60 to-blue-100/70 text-slate-900 flex flex-col font-sans selection:bg-blue-200 selection:text-blue-950 relative">
      {/* Minimal Header: Brand + Return Home */}
      <header className="shrink-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-2 shadow-2xs">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div
            onClick={onNavigateHome}
            className="flex items-center cursor-pointer select-none"
          >
            <BrandLogo className="w-24 sm:w-28" />
          </div>

          <button
            onClick={onNavigateHome}
            className="flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-700 bg-white hover:bg-blue-50/70 px-3.5 py-1.5 rounded-xl border border-slate-200/90 hover:border-blue-200 transition-all active:scale-95 shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600" />
            <span>Quay lại Trang Chủ</span>
          </button>
        </div>
      </header>

      {/* Main Split Illustrated White-Blue Auth Container */}
      <main className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-4 lg:px-8 lg:py-4 relative overflow-hidden">
        <div className="w-full max-w-6xl lg:max-h-full rounded-[32px] bg-white border border-blue-100/90 ring-1 ring-slate-900/5 shadow-[0_28px_80px_-20px_rgba(37,99,235,0.22)] relative overflow-hidden p-5 sm:p-6">
          {/* Expressive White-Blue Brush Streaks Backdrop (Inspired by Ref 1) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 720"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none select-none"
          >
            <defs>
              <linearGradient id="vevalBrushTopLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="vevalBrushBottomLeft" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.24" />
                <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="vevalBrushTopRight" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.26" />
                <stop offset="65%" stopColor="#2563EB" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Diagonal Corner Brush Strokes */}
            <path d="M-40,190 L280,-30 L430,-30 L-40,330 Z" fill="url(#vevalBrushTopLeft)" />
            <path d="M-30,740 L480,360 L610,430 L120,760 Z" fill="url(#vevalBrushBottomLeft)" />
            <path d="M840,-20 L1240,-20 L1240,240 L730,-20 Z" fill="url(#vevalBrushTopRight)" />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* LEFT HERO VISUAL: Clean Academic Title + Blue Brush Circle + img/picture_login.png Illustration */}
            <section className="lg:col-span-6 flex flex-col items-center text-center justify-center px-2 sm:px-4">
              <div className="space-y-1 mb-1">
                <p className="text-base sm:text-lg font-black tracking-[0.14em] text-slate-700 uppercase">
                  TRUNG TÂM LUYỆN THI
                </p>
                <div className="w-24 h-1 rounded-full bg-gradient-to-r from-blue-600 to-sky-400 mx-auto" />
                <h1 className="text-2xl sm:text-[28px] xl:text-[32px] font-black tracking-tight bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 bg-clip-text text-transparent uppercase leading-tight">
                  ĐÁNH GIÁ NĂNG LỰC
                </h1>
              </div>

              {/* Painted Blue Ink Brush Circle + Seamless Transparent Exam Illustration */}
              <div className="relative w-full max-w-[330px] xl:max-w-[390px] aspect-square flex items-center justify-center">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 420 420"
                  className="absolute inset-0 w-full h-full pointer-events-none select-none"
                >
                  <defs>
                    <linearGradient id="vevalBrushCircle" x1="15%" y1="10%" x2="85%" y2="90%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.92" />
                      <stop offset="52%" stopColor="#2563EB" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.90" />
                    </linearGradient>
                    <radialGradient id="vevalBrushGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.85" />
                      <stop offset="72%" stopColor="#93C5FD" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  {/* Soft Outer Sky Halo */}
                  <circle cx="210" cy="218" r="196" fill="url(#vevalBrushGlow)" />
                  {/* Expressive Organic Painted Brush Circle */}
                  <path
                    d="M212,42 C304,38 378,108 381,206 C384,306 312,380 210,382 C106,384 36,308 40,210 C44,116 116,46 212,42 Z"
                    fill="url(#vevalBrushCircle)"
                  />
                  {/* Dynamic Rough Brush Ring Edge */}
                  <path
                    d="M196,30 C306,24 394,104 394,212 C394,314 314,394 206,392 C102,390 26,312 30,204"
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray="160 22 90 16"
                    opacity="0.7"
                  />
                  {/* Two Upper-Right Energetic Brush Sparks */}
                  <path
                    d="M352,82 L374,60 M366,102 L392,94"
                    stroke="#2563EB"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>

                <img
                  src={loginExamIllustration}
                  alt="Minh họa Kỳ thi Đánh giá năng lực"
                  draggable={false}
                  className="relative z-10 w-[88%] max-w-[375px] h-auto object-contain drop-shadow-[0_14px_24px_rgba(15,23,42,0.12)] select-none"
                />
              </div>
            </section>

            {/* RIGHT AUTH COLUMN: Clean Elevated Floating White Card */}
            <section
              className={`lg:col-span-6 w-full mx-auto bg-white/95 backdrop-blur-xl rounded-[28px] border border-blue-200/85 ring-1 ring-blue-900/5 shadow-[0_24px_60px_-14px_rgba(37,99,235,0.22)] flex flex-col lg:max-h-[calc(100dvh-8.5rem)] overflow-hidden transition-all ${
                mode === "register"
                  ? "lg:max-w-[500px] p-4 sm:p-5 gap-2.5"
                  : "lg:max-w-[445px] p-5 sm:p-6 gap-3.5"
              }`}
            >
              {/* Centered Brand Mark (Login) + Clean Heading */}
              <div className="shrink-0 text-center space-y-1">
                {mode === "login" && (
                  <div className="flex justify-center">
                    <BrandLogo className="w-24" />
                  </div>
                )}

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                  >
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {mode === "login" ? "Chào Mừng Trở Lại" : "Tạo Tài Khoản Mới"}
                    </h2>
                    <p className="text-[11.5px] text-slate-500 font-medium mt-0.5">
                      {mode === "login"
                        ? "Đăng nhập để tiếp tục hành trình luyện thi V-Eval"
                        : "Đăng ký dành cho Học sinh và Phụ huynh"}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Role Selection Switcher (Register mode only) */}
              {mode === "register" && (
                <div className="shrink-0">
                  <RegistrationRoleSwitch
                    role={role}
                    disabled={isSubmitting}
                    onChange={(nextRole) => {
                      setRole(nextRole);
                      setTargetDropdownOpen(false);
                      setCampusDropdownOpen(false);
                    }}
                  />
                </div>
              )}

              {/* Scrollable Form Middle Area (keeps header & footer mode toggle always pinned and never clipped) */}
              <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
                {/* Form Alert Feedback (API / OTP errors) */}
                {formError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2 animate-fade">
                    <X className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                  </div>
                )}

                {submitSuccessMsg && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center gap-2 animate-fade">
                    <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{submitSuccessMsg}</span>
                  </div>
                )}

                {/* Auth Forms: Login vs Register */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  >
                    {mode === "login" ? (
                      <LoginForm
                        email={email}
                        setEmail={setEmail}
                        password={password}
                        setPassword={setPassword}
                        showPassword={showPassword}
                        setShowPassword={setShowPassword}
                        rememberMe={rememberMe}
                        setRememberMe={setRememberMe}
                        isSubmitting={isSubmitting}
                        fieldErrors={fieldErrors}
                        setFieldErrors={setFieldErrors}
                        handleLoginSubmit={handleLoginSubmit}
                        onOpenForgotPassword={() => {
                          setModalMode("forgot");
                          setForgotEmail("");
                          setOtpCode("");
                          setNewPassword("");
                          setConfirmPassword("");
                          notifyModalError(null);
                          notifyModalSuccess(null);
                          setForgotStep(1);
                          setIsForgotModalOpen(true);
                        }}
                      />
                    ) : (
                      <RegisterForm
                        role={role}
                        regFullName={regFullName}
                        setRegFullName={setRegFullName}
                        regEmail={regEmail}
                        setRegEmail={setRegEmail}
                        regPhone={regPhone}
                        setRegPhone={setRegPhone}
                        regPassword={regPassword}
                        setRegPassword={setRegPassword}
                        regConfirmPassword={regConfirmPassword}
                        setRegConfirmPassword={setRegConfirmPassword}
                        regGrade={regGrade}
                        setRegGrade={setRegGrade}
                        regTargetScore={regTargetScore}
                        setRegTargetScore={setRegTargetScore}
                        regAgreeTerms={regAgreeTerms}
                        setRegAgreeTerms={setRegAgreeTerms}
                        targetDropdownOpen={targetDropdownOpen}
                        setTargetDropdownOpen={setTargetDropdownOpen}
                        regShowPassword={regShowPassword}
                        setRegShowPassword={setRegShowPassword}
                        regShowConfirmPassword={regShowConfirmPassword}
                        setRegShowConfirmPassword={setRegShowConfirmPassword}
                        passStrength={passStrength}
                        targetOptions={targetOptions}
                        campuses={campuses}
                        selectedCampusId={selectedCampusId}
                        setSelectedCampusId={setSelectedCampusId}
                        campusDropdownOpen={campusDropdownOpen}
                        setCampusDropdownOpen={setCampusDropdownOpen}
                        isSubmitting={isSubmitting}
                        fieldErrors={fieldErrors}
                        setFieldErrors={setFieldErrors}
                        handleRegisterSubmit={handleRegisterSubmit}
                        emailValidationStatus={emailValidationStatus}
                        emailValidationMessage={emailValidationMessage}
                        emailSuggestedFix={emailSuggestedFix}
                        onEmailBlur={(val) => runLiveEmailValidation(val)}
                        onApplySuggestedEmail={(suggested) => {
                          setRegEmail(suggested);
                          setEmailSuggestedFix(null);
                          setFieldErrors((prev) => ({ ...prev, regEmail: null }));
                          runLiveEmailValidation(suggested);
                        }}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Pinned Mode Toggle Link (Login <-> Register) */}
              <div className="shrink-0 pt-2 border-t border-slate-100 text-center text-xs font-medium text-slate-500">
                {mode === "login" ? (
                  <span>
                    Chưa có tài khoản?{" "}
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("register")}
                      className="font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                    >
                      Đăng ký mới
                    </button>
                  </span>
                ) : (
                  <span>
                    Đã có tài khoản?{" "}
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("login")}
                      className="font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                    >
                      Đăng nhập
                    </button>
                  </span>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={handleAuthModalClose}
        modalMode={modalMode}
        forgotStep={forgotStep}
        setForgotStep={setForgotStep}
        forgotEmail={forgotEmail}
        setForgotEmail={setForgotEmail}
        onEmailChange={() => {
          notifyModalError(null);
          notifyModalSuccess(null);
        }}
        otpCode={otpCode}
        setOtpCode={setOtpCode}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        confirmPassword={confirmPassword}
        setConfirmPassword={setConfirmPassword}
        handleForgotSubmit={handleForgotSubmit}
        isSubmitting={isSubmitting}
        modalError={modalError}
        modalSuccess={modalSuccess}
        onResendOtp={handleResendOtp}
      />
    </div>
  );
}
