import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchAllAccounts, groupAccounts, filterAccounts } from '../src/utils/accountDirectory.js';

const accounts = Array.from({ length: 153 }, (_, i) => ({
  userId: String(i), fullName: `Account ${i}`, email: `user${i}@example.com`,
  roles: [i >= 133 ? 'TEACHER' : 'STUDENT'], isActive: i < 148, campusId: i % 2 ? 'a' : 'b',
}));

test('loads all accounts without role filters, honoring server-capped pages', async () => {
  const calls = [];
  const result = await fetchAllAccounts(async params => {
    calls.push(params);
    return { items: accounts.slice((params.page - 1) * 50, params.page * 50), totalCount: 153, pageSize: 50 };
  });
  assert.equal(result.length, 153);
  assert.deepEqual(calls, [{ page: 1, pageSize: 1000 }, { page: 2, pageSize: 50 }, { page: 3, pageSize: 50 }, { page: 4, pageSize: 50 }]);
});
test('uses one request for a complete response and handles an empty directory', async () => {
  let calls = 0;
  assert.equal((await fetchAllAccounts(async () => { calls++; return { items: accounts, totalCount: 153 }; })).length, 153);
  assert.equal(calls, 1);
  assert.deepEqual(await fetchAllAccounts(async () => ({ items: [], totalCount: 0 })), []);
});
test('rejects incomplete and repeated pages rather than displaying partial totals', async () => {
  await assert.rejects(fetchAllAccounts(async () => ({ items: [], totalCount: 153 })), /Incomplete/);
  await assert.rejects(fetchAllAccounts(async () => ({ items: accounts.slice(0, 50), totalCount: 153 })), /Incomplete/);
});
test('groups the entire directory before local pagination and status filtering', () => {
  const groups = groupAccounts(accounts);
  assert.equal(groups.TEACHER.length, 20);
  const active = groupAccounts(filterAccounts(accounts, { status: 'ACTIVE' }));
  assert.equal(active.ALL.length, 148);
  assert.equal(active.TEACHER.length, 15);
  assert.equal(active.ALL.slice(0, 50).filter(u => u.roles.includes('TEACHER')).length, 0);
  assert.equal(groups.TEACHER.length, 20);
});
test('combines status, campus and contact search without mutating the directory', () => {
  const result = filterAccounts(accounts, { status: 'INACTIVE', campusId: 'b', search: 'USER150@EXAMPLE.COM' });
  assert.deepEqual(result.map(u => u.userId), ['150']);
  assert.equal(accounts.length, 153);
});
test('indexes multiple roles without duplicating a member within a role', () => {
  const groups = groupAccounts([{ userId: 'multi', roles: ['TEACHER', 'ACADEMIC_MANAGER', 'TEACHER'] }]);
  assert.equal(groups.ALL.length, 1);
  assert.equal(groups.TEACHER.length, 1);
  assert.equal(groups.ACADEMIC_MANAGER.length, 1);
});
