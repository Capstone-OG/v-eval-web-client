import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProvisioningPayload, validateProvisioningFields, getProvisioningApiFieldErrors } from '../src/utils/provisioningFields.js';

const base = { fullName: ' Nguyen Van An ', email: ' USER@example.com ', phone: '0912 345 678', password: 'Password123@', campusId: ' campus-a ', specialty: ' Toán ' };

test('empty teacher form reports all required fields together', () => {
  const errors = validateProvisioningFields({ roleName: 'TEACHER' });
  assert.deepEqual(Object.keys(errors).sort(), ['campusId', 'email', 'fullName', 'password', 'phone', 'specialty']);
});

test('field errors follow role requirements and disappear after correction', () => {
  assert.deepEqual(validateProvisioningFields({ ...base, roleName: 'TEACHER' }), {});
  const managerErrors = validateProvisioningFields({ ...base, roleName: 'ACADEMIC_MANAGER', specialty: '', campusId: '' });
  assert.deepEqual(Object.keys(managerErrors), ['campusId']);
  assert.deepEqual(validateProvisioningFields({ ...base, roleName: 'ACADEMIC_DIRECTOR', specialty: '', campusId: '' }), {});
  const errors = validateProvisioningFields({ ...base, roleName: 'TEACHER', fullName: 'a'.repeat(151), email: 'bad', phone: '123', password: 'password' });
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'fullName', 'password', 'phone']);
});

test('backend duplicate email and validation dictionaries map to the correct inputs', () => {
  assert.deepEqual(getProvisioningApiFieldErrors({ data: { error: { code: 'User.EmailExists', description: 'Email đã tồn tại.' } } }), { email: 'Email đã tồn tại.' });
  assert.deepEqual(getProvisioningApiFieldErrors({ response: { data: { errors: { FullName: ['Nhập họ tên.'], Password: ['Mật khẩu yếu.'] } } } }), { fullName: 'Nhập họ tên.', password: 'Mật khẩu yếu.' });
  assert.deepEqual(getProvisioningApiFieldErrors({ data: { errors: [{ propertyName: 'Phone', message: 'Sai số điện thoại.' }, { code: 'User.InvalidEmail', description: 'Sai email.' }] } }), { phone: 'Sai số điện thoại.', email: 'Sai email.' });
  assert.deepEqual(getProvisioningApiFieldErrors(new Error('Network error')), {});
});
test('parent and system-wide roles discard stale teacher and campus fields', () => {
  for (const roleName of ['PARENT', 'ADMINISTRATOR', 'ACADEMIC_DIRECTOR']) {
    const payload = buildProvisioningPayload({ ...base, roleName });
    assert.equal(payload.campusId, null);
    assert.equal(payload.specialty, null);
    assert.equal(payload.fullName, 'Nguyen Van An');
    assert.equal(payload.email, 'user@example.com');
    assert.equal(payload.phone, '0912345678');
    assert.equal(payload.password, base.password);
  }
});
test('teacher requires campus and specialty; manager and student require campus only', () => {
  assert.throws(() => buildProvisioningPayload({ ...base, roleName: 'TEACHER', specialty: '  ' }));
  for (const roleName of ['TEACHER', 'ACADEMIC_MANAGER', 'STUDENT']) {
    assert.throws(() => buildProvisioningPayload({ ...base, roleName, campusId: '' }));
    const payload = buildProvisioningPayload({ ...base, roleName });
    assert.equal(payload.campusId, 'campus-a');
    assert.equal(payload.specialty, roleName === 'TEACHER' ? 'Toán' : null);
  }
  assert.throws(() => buildProvisioningPayload({ ...base, roleName: 'UNKNOWN' }));
});

test('provisioning rejects blank and weak passwords before submission', () => {
  for (const password of ['', '   ', 'Short1', 'lowercase1', 'UPPERCASE1', 'NoNumbersHere', ' Password123@', 'Password123@ ']) {
    assert.throws(() => buildProvisioningPayload({ ...base, roleName: 'PARENT', password }));
  }
  assert.equal(buildProvisioningPayload({ ...base, roleName: 'PARENT' }).password, base.password);
});
