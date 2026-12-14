export function accountRoleLabel(role, user) {
  const roles = (user?.roles || []).map((value) => String(value).toUpperCase());
  if (role === 'director' || roles.some((r) => r.includes('DIRECTOR'))) {
    return 'Giám đốc học thuật';
  }
  return (
    {
      student: 'Học viên',
      parent: 'Phụ huynh',
      teacher: 'Thầy/cô',
      manager: 'Quản lý học thuật cơ sở',
      director: 'Giám đốc học thuật',
      admin: 'Quản trị viên'
    }[role] || 'Thành viên'
  );
}

export function accountGreeting(role, user) {
  const name = user?.fullName?.trim();
  const label = accountRoleLabel(role, user).toLocaleLowerCase('vi');
  return name ? `Chào ${label} ${name}!` : `Chào ${label}!`;
}

export function accountInitials(name, role, user) {
  const displayName = (typeof name === 'string' && name.trim())
    || user?.fullName?.trim()
    || accountRoleLabel(role, user);
  return avatarInitials(displayName);
}

export function avatarInitials(name, fallback = 'VE') {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return fallback;
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('').toLocaleUpperCase('vi');
  return (Array.from(words[0])[0] + Array.from(words[words.length - 1])[0]).toLocaleUpperCase('vi');
}
