import { getAccountRoles } from './accountRoles.js';

// Load every server page before exposing a complete local directory.
export async function fetchAllAccounts(getUsers) {
  const accounts = new Map();
  let page = 1;
  let pageSize = 1000;
  while (true) {
    const result = await getUsers({ page, pageSize });
    const items = result.items || [];
    const previousSize = accounts.size;
    for (const user of items) accounts.set(user.userId, user);
    if (accounts.size >= result.totalCount) return [...accounts.values()];
    if (!items.length || accounts.size === previousSize) throw new Error('Incomplete account directory');
    // Honor the effective server page size if it applies a cap.
    pageSize = result.pageSize > 0 ? result.pageSize : items.length;
    page += 1;
  }
}

export function groupAccounts(accounts) {
  const groups = { ALL: accounts };
  for (const user of accounts) {
    for (const role of getAccountRoles(user)) (groups[role] ||= []).push(user);
  }
  return groups;
}

export function filterAccounts(accounts, { status = 'ALL', campusId = '', search = '' } = {}) {
  const keyword = search.trim().toLocaleLowerCase('vi-VN');
  return accounts.filter(user => {
    if (status === 'ACTIVE' && !user.isActive) return false;
    if (status === 'INACTIVE' && user.isActive) return false;
    if (campusId && user.campusId !== campusId) return false;
    return !keyword || [user.fullName, user.email, user.phone].some(value => String(value || '').toLocaleLowerCase('vi-VN').includes(keyword));
  });
}
