import test from 'node:test';
import assert from 'node:assert/strict';
import { savePortalLocation } from '../src/utils/portalRecovery.js';
import { resolvePortalTab } from '../src/pages/portalNavigation.js';

test('saves the target tab and study node before the next page renders', () => {
  const entries = new Map();
  const storage = { setItem: (key, value) => entries.set(key, value), removeItem: (key) => entries.delete(key) };
  savePortalLocation(storage, { userId: 'one' }, 'student', 'adaptive-practice', 'node-13');
  assert.equal(entries.get('veval_active_tab_student_one'), 'adaptive-practice');
  assert.equal(entries.get('veval_plar_node_one'), 'node-13');
  savePortalLocation(storage, { userId: 'two' }, 'admin', 'operations');
  assert.equal(entries.get('veval_active_tab_student_one'), 'adaptive-practice');
  assert.equal(entries.get('veval_active_tab_admin_two'), 'operations');
  savePortalLocation(storage, { userId: 'one' }, 'student', 'roadmap', null);
  assert.equal(entries.has('veval_plar_node_one'), false);
});

test('missing identity and blocked storage do not break navigation', () => {
  const storage = { setItem: () => { throw new Error('blocked'); } };
  assert.doesNotThrow(() => savePortalLocation(storage, null, 'student', 'roadmap'));
  assert.doesNotThrow(() => savePortalLocation(storage, { id: 'one' }, 'teacher', 'schedule'));
});

test('restored tabs are still checked against the current role', () => {
  assert.equal(resolvePortalTab('student', 'operations', []), 'dashboard');
  assert.equal(resolvePortalTab('teacher', 'schedule', [{ id: 'schedule' }]), 'schedule');
});
