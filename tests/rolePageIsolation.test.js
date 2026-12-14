import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePortalTab } from '../src/pages/portalNavigation.js';

const pages = fileURLToPath(new URL('../src/pages/', import.meta.url));
const roles = ['student', 'parent', 'teacher', 'manager', 'director', 'admin'];

test('role navigation rejects a saved tab belonging to another portal', () => {
  assert.equal(resolvePortalTab('parent', 'exam-studio', [{ id: 'dashboard' }]), 'dashboard');
  assert.equal(resolvePortalTab('teacher', 'textbook-studio'), 'textbook-studio');
  assert.equal(resolvePortalTab('student', 'adaptive-practice'), 'adaptive-practice');
  assert.equal(resolvePortalTab('manager', 'classes_schedule', [{ id: 'classes_schedule' }]), 'classes_schedule');
  for (const role of roles) assert.equal(resolvePortalTab(role, 'settings'), 'settings');
  assert.equal(resolvePortalTab('unknown', 'settings'), 'dashboard');
});

test('each role exports actual local page implementations', () => {
  const pageOwners = new Map();
  for (const role of roles) {
    const directory = path.join(pages, role);
    const index = readFileSync(path.join(directory, 'index.js'), 'utf8');
    for (const [, name, spec] of index.matchAll(/default as (\w+) \} from '([^']+)'/g)) {
      const file = path.resolve(directory, spec);
      assert.ok(file.startsWith(directory + path.sep));
      const source = readFileSync(file, 'utf8');
      assert.match(source, /export default/);
      assert.ok(!pageOwners.has(file), `${name} is shared by two roles`);
      pageOwners.set(file, role);
    }
    for (const entry of readdirSync(directory, { recursive: true })) {
      if (!entry.endsWith('.jsx')) continue;
      const source = readFileSync(path.join(directory, entry), 'utf8');
      assert.doesNotMatch(source, /from ['"][^'"]*components\/(?:dashboard|admin|settings|payment|curriculum|diagnostic|roadmap|mock)\/[^'"]+\.jsx['"]/,
        `${role}/${entry} imports a shared business page`);
      assert.doesNotMatch(source, /from ['"][^'"]*pages\/(?:student|parent|teacher|manager|director|admin)\//);
    }
  }
});

test('teacher review sidebar target passes navigation and uses its own page', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const teacherPortal = app.slice(app.indexOf('  teacher: {'), app.indexOf('  manager: {'));
  const menu = [...teacherPortal.matchAll(/\{ id: '([^']+)'/g)].map(([, id]) => ({ id }));
  assert.equal(resolvePortalTab('teacher', 'roadmap_approval', menu), 'roadmap_approval');
  assert.equal(resolvePortalTab('parent', 'roadmap_approval', [{ id: 'dashboard' }]), 'dashboard');
  const teacherIndex = readFileSync(path.join(pages, 'teacher/index.js'), 'utf8');
  assert.match(teacherIndex, /RoadmapApprovalStudioView.*TeacherRoadmapApprovalStudioView\.jsx/);
  const teacherPage = readFileSync(path.join(pages, 'teacher/dashboard/TeacherRoadmapApprovalStudioView.jsx'), 'utf8');
  assert.match(teacherPage, /submitTeacherRoadmapReview/);
  assert.doesNotMatch(teacherPage, /from ['"][^'"]*(?:manager|director)\//);
});

test('all teacher route components are registered in its independent page bundle', () => {
  const index = readFileSync(path.join(pages, 'teacher/index.js'), 'utf8');
  const registry = readFileSync(path.join(pages, 'rolePages.js'), 'utf8');
  const registered = JSON.parse(registry.match(/teacher: (\[[^\n]+\])/)[1]);
  const required = ['TeacherDashboardView', 'TeacherScheduleView', 'TeacherSubmissionHistoryView',
    'RoadmapApprovalStudioView', 'CurriculumExplorerView', 'TextbookStandardView',
    'ExamBankView', 'AiTutorModerationView', 'AccountSettingsPage'];
  for (const component of required) {
    assert.ok(registered.includes(component), `Teacher bundle missing ${component}`);
    assert.match(index, new RegExp(`default as ${component} \\}`));
  }
  for (const tab of ['teacher_heatmap', 'proctoring', 'analytics']) {
    assert.equal(resolvePortalTab('teacher', tab), tab);
  }
});
