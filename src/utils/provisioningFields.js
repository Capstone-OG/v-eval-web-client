import { normalizePhone, isVietnamesePhone, isEmail } from './formValidation.js';

export const PROVISIONING_FIELDS = {
  TEACHER: { campus: true, specialty: true, nameLabel: 'Họ và tên giáo viên', campusLabel: 'Cơ sở công tác' },
  ACADEMIC_MANAGER: { campus: true, specialty: false, nameLabel: 'Họ và tên quản lý', campusLabel: 'Cơ sở phụ trách' },
  STUDENT: { campus: true, specialty: false, nameLabel: 'Họ và tên học sinh', campusLabel: 'Cơ sở theo học' },
  PARENT: { campus: false, specialty: false, nameLabel: 'Họ và tên phụ huynh', note: 'Phụ huynh liên kết với học sinh sau khi được cấp tài khoản; không cần chọn cơ sở hay bộ môn.' },
  ACADEMIC_DIRECTOR: { campus: false, specialty: false, nameLabel: 'Họ và tên giám đốc học thuật', note: 'Vai trò quản lý chuyên môn toàn hệ thống, không gắn với một cơ sở hoặc bộ môn giảng dạy.' },
  ADMINISTRATOR: { campus: false, specialty: false, nameLabel: 'Họ và tên quản trị viên', note: 'Vai trò quản trị toàn hệ thống, không cần chọn cơ sở hoặc bộ môn.' },
};

export function validateProvisioningFields(data) {
  const errors = {};
  const fields = PROVISIONING_FIELDS[String(data.roleName || '').trim().toUpperCase()];
  if (!fields) errors.roleName = 'Vui lòng chọn vai trò hợp lệ.';
  if (!String(data.fullName || '').trim()) errors.fullName = 'Họ và tên không được để trống.';
  else if (data.fullName.trim().length > 150) errors.fullName = 'Họ và tên không được vượt quá 150 ký tự.';
  if (!String(data.email || '').trim()) errors.email = 'Email không được để trống.';
  else if (!isEmail(data.email)) errors.email = 'Địa chỉ email không hợp lệ.';
  if (!normalizePhone(data.phone)) errors.phone = 'Số điện thoại không được để trống.';
  else if (!isVietnamesePhone(data.phone)) errors.phone = 'Số điện thoại không hợp lệ. Nhập số Việt Nam dạng 0912345678 hoặc +84912345678.';
  if (!String(data.password || '').trim()) errors.password = 'Mật khẩu không được để trống.';
  else if (data.password !== data.password.trim()) errors.password = 'Mật khẩu không được có khoảng trắng ở đầu hoặc cuối.';
  else if (data.password.length < 8 || !/[A-Z]/.test(data.password) || !/[a-z]/.test(data.password) || !/[0-9]/.test(data.password)) errors.password = 'Mật khẩu cần ít nhất 8 ký tự, có chữ hoa, chữ thường và chữ số.';
  if (fields?.campus && !String(data.campusId || '').trim()) errors.campusId = 'Vui lòng chọn cơ sở cho vai trò này.';
  if (fields?.specialty && !String(data.specialty || '').trim()) errors.specialty = 'Vui lòng chọn bộ môn / chuyên môn cho giáo viên.';
  return errors;
}

export function getProvisioningApiFieldErrors(error) {
  const data = error?.data || error?.response?.data || {};
  const result = {};
  const fields = ['fullName', 'email', 'phone', 'password', 'campusId', 'specialty', 'roleName'];
  const matchField = name => fields.find(field => field.toLowerCase() === String(name).split('.').pop().toLowerCase());
  if (data.errors && !Array.isArray(data.errors)) {
    for (const [name, messages] of Object.entries(data.errors)) {
      const field = matchField(name);
      if (field) result[field] = Array.isArray(messages) ? messages.join(' ') : String(messages);
    }
  }
  const entries = Array.isArray(data.errors) ? data.errors : [data.error];
  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const code = String(item.code || '').toLowerCase();
    const field = matchField(item.propertyName || item.field || '') ||
      (code.includes('email') ? 'email' : code.includes('password') ? 'password' :
        code.includes('campus') ? 'campusId' : code.includes('specialty') ? 'specialty' :
          code.includes('role') ? 'roleName' : null);
    if (field) result[field] = item.description || item.message || 'Thông tin chưa hợp lệ.';
  }
  return result;
}

export function buildProvisioningPayload(data) {
  const roleName = String(data.roleName || '').trim().toUpperCase();
  const fields = PROVISIONING_FIELDS[roleName];
  if (!fields) throw new Error('Vui lòng chọn vai trò hợp lệ.');
  const errors = validateProvisioningFields(data);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  return {
    fullName: data.fullName.trim(), email: data.email.trim().toLowerCase(), phone: normalizePhone(data.phone),
    password: data.password, roleName,
    campusId: fields.campus ? data.campusId.trim() : null,
    specialty: fields.specialty ? data.specialty.trim() : null,
  };
}
