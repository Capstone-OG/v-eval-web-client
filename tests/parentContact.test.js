import test from 'node:test';
import assert from 'node:assert/strict';
import { linkedParentContact } from '../src/utils/parentContact.js';

test('linked account exposes actual contact fields without inventing a relationship', () => {
  assert.deepEqual(linkedParentContact({ fullName: 'Hai', phone: '0901234567', email: 'hai@example.com' }), {
    parentRelation: '', parentName: 'Hai', parentPhone: '0901234567', parentEmail: 'hai@example.com'
  });
});

test('switching linked accounts displays each accounts own contact details', () => {
  const first = linkedParentContact({ fullName: 'Hai', phone: '0901234567', email: 'hai@example.com' });
  const second = linkedParentContact({ fullName: 'Lan', phone: '0907654321', email: 'lan@example.com' });
  assert.equal(second.parentName, 'Lan');
  assert.equal(second.parentPhone, '0907654321');
  assert.equal(second.parentEmail, 'lan@example.com');
  assert.notEqual(first.parentEmail, second.parentEmail);
  assert.deepEqual(linkedParentContact(null), { parentRelation: '', parentName: '', parentPhone: '', parentEmail: '' });
});
